// Sequential local integration test. Temporarily isolates local_seedy in a
// synthetic salon and restores its original membership in finally.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url),base='http://127.0.0.1:5173';
const sql=q=>JSON.parse(execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--json','--command',q],{cwd:root,windowsHide:true,encoding:'utf8'}))[0].results;
const quote=v=>"'"+String(v).replaceAll("'","''")+"'";
let cookies='__sites_local_auth=1';
async function api(path,method='GET',value){const r=await fetch(base+'/api/'+path,{method,headers:{cookie:cookies,'Content-Type':'application/json'},body:value===undefined?undefined:JSON.stringify(value)});for(const h of r.headers.getSetCookie()){const pair=h.split(';')[0];cookies=cookies.split('; ').filter(x=>!x.startsWith(pair.split('=')[0]+'=')).concat(pair).join('; ');}return {status:r.status,body:await r.json()};}
await api('management');
const original=sql("SELECT * FROM salon_members WHERE user_id='local_seedy'")[0];assert.ok(original);
const owner='test_backend_'+crypto.randomUUID(),staffId=crypto.randomUUID(),id=crypto.randomUUID(),second=crypto.randomUUID(),imported=crypto.randomUUID(),event=crypto.randomUUID();
try{
 sql(`UPDATE salon_members SET salon_id=${quote(owner)},role='owner',staff_id=NULL WHERE user_id='local_seedy'`);
 assert.equal((await api('management','POST',{setup:true,pin:'482619',confirmPin:'482619'})).status,200);
 assert.equal((await api('settings','POST',{action:'hours',settings:{open:'09:00',close:'19:00',days:[0,1,2,3,4,5,6],breakStart:'',breakEnd:'',staff:{}}})).status,200);
 assert.equal((await api('catalog','POST',{kind:'staff',id:staffId,name:'AUDITORIA — regressão',specialty:'Teste',color:'#50148c'})).status,200);
 const draft={id,date:'2098-10-26',time:'10:00',duration:30,description:'Serviço sintético',client:'Cliente sintético',staffId,priceCents:1000};
 assert.equal((await api('appointments','POST',draft)).status,201);
 assert.equal((await api('appointments','PATCH',{id,version:1,action:'state',state:'ongoing'})).status,200);
 assert.equal((await api('appointments','PATCH',{id,version:2,action:'pay',payment:'pix',amountCents:1000,paymentId:crypto.randomUUID()})).status,200);
 assert.equal((await api('appointments','PATCH',{...draft,version:3,action:'edit',description:'Apenas texto alterado'})).status,200);
 assert.equal(sql(`SELECT lifecycle FROM appointments WHERE id=${quote(id)}`)[0].lifecycle,'ongoing');
 const moved={...draft,date:'2098-10-27',version:4,action:'edit'};
 const refused=await api('appointments','PATCH',moved);assert.equal(refused.status,409);assert.equal(refused.body.code,'START_RESET_REQUIRED');
 assert.equal((await api('appointments','PATCH',{...moved,resetStarted:true})).status,200);
 const row=sql(`SELECT lifecycle,version FROM appointments WHERE id=${quote(id)}`)[0];assert.equal(row.lifecycle,'booked');assert.equal(row.version,5);
 assert.equal(sql(`SELECT SUM(amount) AS total FROM payment_records WHERE appointment_id=${quote(id)}`)[0].total,1000);
 assert.equal((await api('appointments','PATCH',{id,version:5,action:'state',state:'completed'})).status,409);
 const edits=sql(`SELECT note FROM audit_records WHERE salon_id=${quote(owner)} AND appointment_id=${quote(id)} AND action='edit' ORDER BY created_at`);
 const change=JSON.parse(edits.at(-1).note);assert.equal(change.kind,'booking-edit');assert.equal(change.before.lifecycle,'ongoing');assert.equal(change.after.lifecycle,'booked');assert.equal(change.after.date,'2098-10-27');assert.ok(!edits.at(-1).note.includes('Cliente sintético'));
 console.log('PASS remarcar iniciado exige confirmação, preserva recebimento e não permite conclusão futura; auditoria registra antes/depois');
 assert.equal((await api('appointments','POST',{...draft,id:second,date:'2098-11-10'})).status,201);
 assert.equal((await api('appointments','PATCH',{id:second,version:1,action:'cancel'})).status,200);
 assert.equal((await api('settings','POST',{action:'block',date:'2098-11-10',time:'10:00',endTime:'11:00',staffId,reason:'Ausência sintética'})).status,200);
 assert.equal((await api('appointments','PATCH',{id:second,version:2,action:'restore'})).status,409);
 const blocked=sql(`SELECT id FROM schedule_blocks WHERE salon_id=${quote(owner)}`)[0];assert.equal((await api('settings','POST',{action:'unblock',id:blocked.id})).status,200);
 assert.equal((await api('appointments','PATCH',{id:second,version:2,action:'restore'})).status,200);
 console.log('PASS recuperação respeita ausência e volta a funcionar quando o horário é liberado');
 const stamp=new Date().toISOString(),backup={format:3,salonId:owner,scope:'operational',staff:[{id:staffId,name:'AUDITORIA — regressão',specialty:'Teste',color:'#50148c',active:1}],appointments:[{id:imported,date:'2098-12-10',time:'14:00',duration:30,description:'Registro legado',client:'Cliente sintético legado',staff_id:staffId,staff_name:'AUDITORIA — regressão',price_cents:1000,status:'scheduled',lifecycle:'completed',version:1,created_at:stamp,closed_at:stamp,payment:null,contact:'',guardian:'',cancel_reason:''}],payments:[],blocks:[],settings:[],events:[{id:event,appointment_id:imported,action:'pay',actor:'ator-declarado',created_at:'2000-01-01T00:00:00Z',note:'Informação declarada'}]};
 const preview=await api('backup','POST',{action:'preview',backup});assert.equal(preview.status,200);assert.equal(preview.body.warnings.length,2);
 const withoutAck=await api('backup','POST',{action:'restore',backup});assert.equal(withoutAck.status,409);assert.equal(withoutAck.body.code,'BACKUP_WARNING_ACK_REQUIRED');assert.equal(sql(`SELECT id FROM appointments WHERE id=${quote(imported)}`).length,0);
 const restored=await api('backup','POST',{action:'restore',backup,acknowledgeWarnings:true});assert.equal(restored.status,200);
 const provenance=sql(`SELECT action,actor,created_at,note FROM audit_records WHERE id=${quote(event)}`)[0];assert.equal(provenance.action,'imported:pay');assert.equal(provenance.actor,'local_seedy');assert.notEqual(provenance.created_at,'2000-01-01T00:00:00Z');assert.equal(JSON.parse(provenance.note).sourceActor,'ator-declarado');assert.equal(sql(`SELECT id FROM payment_records WHERE appointment_id=${quote(imported)}`).length,0);
 assert.equal((await api('backup')).status,200);assert.ok(sql(`SELECT id FROM audit_records WHERE salon_id=${quote(owner)} AND action='backup-exported'`).length);
 console.log('PASS backup exige ciência dos avisos, preserva legado, identifica origem e não inventa recebimento; exportação auditada');
}finally{
 sql(`UPDATE salon_members SET salon_id=${quote(original.salon_id)},role=${quote(original.role)},staff_id=${original.staff_id?quote(original.staff_id):'NULL'} WHERE user_id='local_seedy'; DELETE FROM payment_records WHERE salon_id=${quote(owner)}; DELETE FROM appointments WHERE owner=${quote(owner)}; DELETE FROM schedule_blocks WHERE salon_id=${quote(owner)}; DELETE FROM staff WHERE owner=${quote(owner)}; DELETE FROM audit_records WHERE salon_id=${quote(owner)}; DELETE FROM salon_settings WHERE salon_id=${quote(owner)}; DELETE FROM management_credentials WHERE salon_id=${quote(owner)}; DELETE FROM management_sessions WHERE salon_id=${quote(owner)}; DELETE FROM salon_versions WHERE salon_id=${quote(owner)}`);
}
