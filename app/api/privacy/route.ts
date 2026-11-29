import {context,body,reply,fail,requireAdmin,audit,auditStatement} from '../../../lib/server';
import {HttpError,rateLimit} from '../../../lib/security';
import {privacyIds,privacySelection,canAnonymize,anonymizeSelectedStatement} from '../../../lib/privacy-policy.mjs';
const terminal="(status IN ('paid','cancelled') OR lifecycle IN ('completed','no_show'))";
const MAX_EXPORT=12*1024*1024;
type Context=Awaited<ReturnType<typeof context>>;
async function privateContext(request:Request){const c=await context(request);requireAdmin(c);await rateLimit(c.db,'privacy:'+c.actor,20,60000);return c;}
async function selectedAppointments(c:Context,ids:string[]){const rows=await c.db.prepare('SELECT * FROM appointments WHERE owner=? AND id IN (SELECT value FROM json_each(?)) ORDER BY date,time,id').bind(c.owner,JSON.stringify(ids)).all<Record<string,unknown>>();if(rows.results.length!==ids.length)throw new HttpError('Um dos atendimentos não está disponível neste salão. Atualize a seleção.',404);return rows.results;}
// Names are sent in the JSON body, never in query strings or audit notes.
export async function POST(request:Request){try{
 const c=await privateContext(request),b=await body(request);
 if(b.action==='search'){
  if(typeof b.query!=='string'||b.query.trim().length<2||b.query.trim().length>100||!Number.isInteger(b.page??0)||(b.page??0)<0||(b.page??0)>10000)throw new HttpError('Informe pelo menos duas letras do nome e uma página válida.');
  const query=b.query.trim(),page=b.page??0;
  const fold=(sql:string)=>Array.from('ÁÀÂÃÉÊÍÓÔÕÚÜÇ').reduce((s,letter)=>`replace(${s},'${letter}','${letter.toLocaleLowerCase('pt-BR')}')`,`lower(${sql})`);
  const filter=b.exact===true?'a.client=?':`instr(${fold('a.client')},?)>0`;
  const rows=await c.db.prepare(`SELECT a.id,a.date,a.time,a.client,a.lifecycle,a.status,a.version,EXISTS(SELECT 1 FROM audit_records r WHERE r.salon_id=a.owner AND r.appointment_id=a.id AND r.action='anonymized') AS anonymized FROM appointments a WHERE a.owner=? AND ${filter} ORDER BY a.date DESC,a.time,a.id LIMIT 21 OFFSET ?`).bind(c.owner,b.exact===true?query:query.toLocaleLowerCase('pt-BR'),page*20).all<{id:string;date:string;time:string;client:string;lifecycle:string;status:string;version:number;anonymized:number}>();
  return reply({records:rows.results.slice(0,20).map(row=>({...row,anonymized:Boolean(row.anonymized),canAnonymize:!row.anonymized&&canAnonymize(row)})),page,hasMore:rows.results.length>20});
 }
 if(b.action!=='anonymize')throw new HttpError('Escolha buscar ou anonimizar registros.');
 const selection=privacySelection(b.records);
 if(!selection||b.confirmation!=='ANONIMIZAR')throw new HttpError('Selecione até 20 registros e digite ANONIMIZAR para confirmar.');
 const ids=selection.map(row=>row.id),rows=await selectedAppointments(c,ids);
 if(rows.some(row=>!canAnonymize({status:String(row.status),lifecycle:String(row.lifecycle)})))throw new HttpError('Somente atendimentos encerrados, cancelamentos ou faltas podem ser anonimizados.',409);
 const guard=crypto.randomUUID(),json=JSON.stringify(selection),idJson=JSON.stringify(ids);
 const statements=[c.db.prepare(`INSERT INTO operation_guards(id,passed) SELECT ?,CASE WHEN (SELECT COUNT(*) FROM appointments a JOIN json_each(?) selected ON a.id=json_extract(selected.value,'$.id') WHERE a.owner=? AND a.version=json_extract(selected.value,'$.version') AND ${terminal})=? THEN 1 ELSE 0 END`).bind(guard,json,c.owner,selection.length),...selection.map(row=>c.db.prepare(anonymizeSelectedStatement()).bind(row.id,c.owner,row.version)),c.db.prepare('UPDATE payment_records SET note=\'\' WHERE salon_id=? AND appointment_id IN (SELECT value FROM json_each(?))').bind(c.owner,idJson),c.db.prepare('UPDATE audit_records SET note=\'\' WHERE salon_id=? AND appointment_id IN (SELECT value FROM json_each(?))').bind(c.owner,idJson),...selection.map(row=>auditStatement(c,'anonymized',row.id,'Dados pessoais removidos; dados financeiros preservados.')),c.db.prepare('DELETE FROM operation_guards WHERE id=?').bind(guard)];
 try{await c.db.batch(statements);}catch(e){if(e instanceof Error&&e.message.includes('operation_valid'))throw new HttpError('Um atendimento mudou durante a operação. Busque novamente antes de confirmar.',409);throw e;}
 return reply({ok:true,count:selection.length});
}catch(e){return fail(e);}}

export async function GET(request:Request){try{
 const c=await privateContext(request),params=new URL(request.url).searchParams;
 const ids=privacyIds(params.get('ids')?.split(','));if(!ids)throw new HttpError('Selecione de um a 20 atendimentos para exportar.');
 const appointments=await selectedAppointments(c,ids),json=JSON.stringify(ids);
 let bytes=new TextEncoder().encode(JSON.stringify(appointments)).byteLength;
 if(bytes>MAX_EXPORT-2048)throw new HttpError('Esta seleção ultrapassa 12 MB. Selecione menos atendimentos para exportar.',413);
 async function collect(table:'payment_records'|'audit_records'){
  const records:Record<string,unknown>[]=[];let cursor='';
  while(true){const page=await c.db.prepare(`SELECT * FROM ${table} WHERE salon_id=? AND appointment_id IN (SELECT value FROM json_each(?)) AND id>? ORDER BY id LIMIT 250`).bind(c.owner,json,cursor).all<Record<string,unknown>>();for(const row of page.results){bytes+=new TextEncoder().encode(JSON.stringify(row)).byteLength+1;if(bytes>MAX_EXPORT-2048)throw new HttpError('Esta seleção ultrapassa 12 MB. Selecione menos atendimentos para exportar.',413);records.push(row);cursor=String(row.id);}if(page.results.length<250)return records;}
 }
 const payments=await collect('payment_records'),events=await collect('audit_records');
 const current=await selectedAppointments(c,ids);if(current.some(row=>appointments.find(a=>a.id===row.id)?.version!==row.version))throw new HttpError('Os registros mudaram durante a exportação. Atualize e tente novamente.',409);
 const document=JSON.stringify({format:'yuppie-client-records-1',exportedAt:new Date().toISOString(),appointments,payments,events});
 await audit(c,'privacy-exported',null,`Registros selecionados: ${ids.length}.`);
 return new Response(document,{headers:{'Content-Type':'application/json; charset=utf-8','Content-Disposition':'attachment; filename="registros-selecionados.json"','Cache-Control':'no-store','X-Content-Type-Options':'nosniff'}});
}catch(e){return fail(e);}}
