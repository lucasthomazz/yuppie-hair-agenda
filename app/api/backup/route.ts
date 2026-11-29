import { context, body, reply, fail, requireAdmin, auditStatement, operationalVersion, audit } from '../../../lib/server';
import { HttpError, rateLimit } from '../../../lib/security';
import { MAX_BACKUP_BYTES, parseBackup, normalizeAppointments, jsonChunks } from '../../../lib/backup';
import { today } from '../../../lib/operations';
import { serializeBackup } from '../../../lib/backup-export';
import { backupWarnings, importedAuditEvent } from '../../../lib/backup-review.mjs';

export async function GET(request:Request){try{const c=await context(request);requireAdmin(c);await rateLimit(c.db,'backup-export:'+c.actor,60,60000);const params=new URL(request.url).searchParams;const document=await serializeBackup(c,params);await audit(c,'backup-exported',null,JSON.stringify({from:params.get('from'),to:params.get('to')}));return new Response(document,{headers:{'Content-Type':'application/json; charset=utf-8','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});}catch(e){return fail(e);}}

export async function POST(request:Request) {
  try{
    const c=await context(request,MAX_BACKUP_BYTES);requireAdmin(c);
    await rateLimit(c.db,'backup-import:'+c.actor,60,60000);
    const b=await body(request,MAX_BACKUP_BYTES);
    if(!b||!['preview','restore'].includes(b.action))throw new HttpError('Escolha conferir ou restaurar a cópia.');
    const data=parseBackup(b.backup,c.owner), restoreConfiguration=b.restoreConfiguration===true;
    const version=await operationalVersion(c.db,c.owner);
    const [appointments,payments,blocks,allStaff,events]=await c.db.batch<Record<string,unknown>>([
      c.db.prepare('SELECT id,date,staff_id,status,lifecycle,start,end,price_cents FROM appointments WHERE owner=?').bind(c.owner),
      c.db.prepare('SELECT id,appointment_id,amount,method FROM payment_records WHERE salon_id=?').bind(c.owner),
      c.db.prepare('SELECT * FROM schedule_blocks WHERE salon_id=?').bind(c.owner),
      c.db.prepare('SELECT id,active FROM staff WHERE owner=?').bind(c.owner),
      c.db.prepare('SELECT id FROM audit_records WHERE salon_id=?').bind(c.owner)
    ]);
    const existing=new Map(appointments.results.map(a=>[String(a.id),a]));
    const existingPayments=new Map(payments.results.map(p=>[String(p.id),p]));
    const existingBlocks=new Set(blocks.results.map(x=>String(x.id))), existingStaff=new Set(allStaff.results.map(x=>String(x.id))), existingEvents=new Set(events.results.map(x=>String(x.id)));
    const fresh=normalizeAppointments(data.appointments.filter(a=>!existing.has(a.id)));
    const freshPayments=data.payments.filter(p=>!existingPayments.has(p.id));
    for(const p of data.payments){const old=existingPayments.get(p.id);if(old&&(old.appointment_id!==p.appointment_id||old.amount!==p.amount||old.method!==p.method))throw new HttpError('Há um pagamento diferente com o mesmo identificador. Nenhum registro foi restaurado.',409);}
    const importedBlocks=restoreConfiguration?data.blocks.filter(x=>!existingBlocks.has(x.id)):[];
    const futureBlocks=[...blocks.results,...importedBlocks];
    const allAppointments=[...appointments.results,...fresh];
    const schedule=new Map<string,typeof allAppointments>();
    for(const a of allAppointments){if(a.status==='cancelled'||a.lifecycle==='no_show')continue;const key=a.date+':'+a.staff_id;const group=schedule.get(key)||[];group.push(a);schedule.set(key,group);}
    for(const a of fresh){
      if(a.status==='cancelled'||a.lifecycle==='no_show')continue;
      if(schedule.get(a.date+':'+a.staff_id)?.some(x=>x.id!==a.id&&Number(x.start)<a.end&&Number(x.end)>a.start))throw new HttpError('A cópia contém horários conflitantes. Nenhum registro foi restaurado.',409);
      if(a.date>=today()&&futureBlocks.some(x=>x.date===a.date&&(!x.staff_id||x.staff_id===a.staff_id)&&Number(x.start)<a.end&&Number(x.end)>a.start))throw new HttpError('Há uma ausência no horário de um atendimento da cópia. Nenhum registro foi restaurado.',409);
      if(a.date>=today()&&allStaff.results.some(s=>s.id===a.staff_id&&s.active===0))throw new HttpError('Reative o profissional antes de restaurar seus agendamentos futuros.');
    }
    for(const block of importedBlocks)if(block.date>=today()&&allAppointments.some(a=>a.date===block.date&&(!block.staff_id||a.staff_id===block.staff_id)&&a.status!=='cancelled'&&!['completed','no_show'].includes(String(a.lifecycle))&&Number(a.start)<block.end&&Number(a.end)>block.start))throw new HttpError('Uma ausência da cópia conflita com um atendimento. Nenhum registro foi restaurado.',409);
    const totals=new Map<string,number>();for(const p of [...payments.results,...freshPayments])totals.set(String(p.appointment_id),(totals.get(String(p.appointment_id))||0)+Number(p.amount));
    for(const a of allAppointments){const paid=(a.status==='paid'?Number(a.price_cents):0)+(totals.get(String(a.id))||0);if(paid<0||paid>Number(a.price_cents))throw new HttpError('A restauração geraria um saldo inválido. Nenhum registro foi restaurado.',409);}
    for(const [table,key,ids] of [['staff','owner',data.staff.map(x=>x.id)],['appointments','owner',data.appointments.map(x=>x.id)],['payment_records','salon_id',data.payments.map(x=>x.id)],['schedule_blocks','salon_id',importedBlocks.map(x=>x.id)],['audit_records','salon_id',data.events.map(x=>x.id)]] as [string,string,string[]][]){for(const chunk of jsonChunks(ids)){if(await c.db.prepare(`SELECT id FROM ${table} WHERE ${key}<>? AND id IN (SELECT value FROM json_each(?)) LIMIT 1`).bind(c.owner,chunk).first())throw new HttpError('A cópia contém identificadores incompatíveis com este salão.');}}
    const freshEvents=data.events.filter(x=>!existingEvents.has(x.id));
    const warnings=backupWarnings(data);
    const preview={warnings,period:data.scope==='period'?data.range:null,staff:data.staff.filter(s=>!existingStaff.has(s.id)).length,appointments:fresh.length,duplicates:data.appointments.length-fresh.length,payments:freshPayments.length,blocks:importedBlocks.length,settings:restoreConfiguration?data.settings.length:0,events:freshEvents.length};
    if(b.action==='preview')return reply(preview);
    if(warnings.length&&b.acknowledgeWarnings!==true)throw new HttpError('Confira os avisos da cópia e confirme que deseja recuperar estes registros.',409,'BACKUP_WARNING_ACK_REQUIRED');
    const guard=crypto.randomUUID();
    const statements:D1PreparedStatement[]=[c.db.prepare('INSERT INTO operation_guards(id,passed) SELECT ?,CASE WHEN COALESCE((SELECT version FROM salon_versions WHERE salon_id=?),0)=? THEN 1 ELSE 0 END').bind(guard,c.owner,version)];
    const insert=(rows:unknown[],sql:string)=>{for(const chunk of jsonChunks(rows))statements.push(c.db.prepare(sql).bind(c.owner,chunk));};
    insert(data.staff,"INSERT INTO staff(id,owner,name,specialty,color,active) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.name'),json_extract(value,'$.specialty'),json_extract(value,'$.color'),json_extract(value,'$.active') FROM json_each(?) WHERE 1 ON CONFLICT(id) DO NOTHING");
    insert(fresh,"INSERT INTO appointments(id,owner,date,time,start,end,duration,description,client,staff_id,staff_name,price_cents,status,created_at,closed_at,version,lifecycle,contact,guardian,cancel_reason,payment) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.date'),json_extract(value,'$.time'),json_extract(value,'$.start'),json_extract(value,'$.end'),json_extract(value,'$.duration'),json_extract(value,'$.description'),json_extract(value,'$.client'),json_extract(value,'$.staff_id'),json_extract(value,'$.staff_name'),json_extract(value,'$.price_cents'),json_extract(value,'$.status'),json_extract(value,'$.created_at'),json_extract(value,'$.closed_at'),json_extract(value,'$.version'),json_extract(value,'$.lifecycle'),json_extract(value,'$.contact'),json_extract(value,'$.guardian'),json_extract(value,'$.cancel_reason'),json_extract(value,'$.payment') FROM json_each(?) WHERE 1 ON CONFLICT(id) DO NOTHING");
    insert(freshPayments.map(p=>({...p,actor:c.actor})),"INSERT INTO payment_records(id,salon_id,appointment_id,amount,method,created_at,actor,note) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.appointment_id'),json_extract(value,'$.amount'),json_extract(value,'$.method'),json_extract(value,'$.created_at'),json_extract(value,'$.actor'),json_extract(value,'$.note') FROM json_each(?) WHERE 1 ON CONFLICT(id) DO NOTHING");
    for(const chunk of jsonChunks([...new Set(freshPayments.map(p=>p.appointment_id))].filter(id=>existing.has(id))))statements.push(c.db.prepare('UPDATE appointments SET version=version+1 WHERE owner=? AND id IN (SELECT value FROM json_each(?))').bind(c.owner,chunk));
    insert(importedBlocks,"INSERT INTO schedule_blocks(id,salon_id,staff_id,date,start,end,reason) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.staff_id'),json_extract(value,'$.date'),json_extract(value,'$.start'),json_extract(value,'$.end'),json_extract(value,'$.reason') FROM json_each(?) WHERE 1 ON CONFLICT(id) DO NOTHING");
    if(restoreConfiguration&&data.settings.length)statements.push(c.db.prepare('INSERT INTO salon_settings(salon_id,settings) VALUES(?,?) ON CONFLICT(salon_id) DO UPDATE SET settings=excluded.settings').bind(c.owner,data.settings[0].settings));
    insert(freshEvents.map(event=>importedAuditEvent(event,c.actor,new Date().toISOString())),"INSERT INTO audit_records(id,salon_id,appointment_id,action,actor,created_at,note) SELECT json_extract(value,'$.id'),?,json_extract(value,'$.appointment_id'),json_extract(value,'$.action'),json_extract(value,'$.actor'),json_extract(value,'$.created_at'),json_extract(value,'$.note') FROM json_each(?) WHERE 1 ON CONFLICT(id) DO NOTHING");
    statements.push(auditStatement(c,'backup-restored',null,JSON.stringify(preview)),c.db.prepare('DELETE FROM operation_guards WHERE id=?').bind(guard));
    try{await c.db.batch(statements);}catch(e){if(await operationalVersion(c.db,c.owner)!==version)throw new HttpError('A agenda mudou durante a recuperação. Confira a cópia novamente.',409);throw e;}
    return reply({ok:true,...preview});
  }catch(e){return fail(e);}
}
