// Sequential localhost-only integration. No production data or requests.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url),base='http://127.0.0.1:5173/api/';
const sql=q=>JSON.parse(execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--json','--command',q],{cwd:root,windowsHide:true,encoding:'utf8'}))[0].results;
const quote=v=>"'"+String(v).replaceAll("'","''")+"'";
let cookies='__sites_local_auth=1';
async function api(path,method='GET',value){const r=await fetch(base+path,{method,headers:{cookie:cookies,'Content-Type':'application/json'},body:value===undefined?undefined:JSON.stringify(value)});for(const h of r.headers.getSetCookie()){const pair=h.split(';')[0];cookies=cookies.split('; ').filter(x=>!x.startsWith(pair.split('=')[0]+'=')).concat(pair).join('; ');}return {status:r.status,body:await r.json()};}
await api('management');const original=sql("SELECT * FROM salon_members WHERE user_id='local_seedy'")[0];assert.ok(original);
const owner='privacy_'+crypto.randomUUID(),outsider='privacy_other_'+crypto.randomUUID(),staff=crypto.randomUUID(),otherStaff=crypto.randomUUID(),closed=crypto.randomUUID(),open=crypto.randomUUID(),otherBooking=crypto.randomUUID(),marker='MARCADOR_PII_PRIVADO',pin='482619';
try{
 sql(`UPDATE salon_members SET salon_id=${quote(owner)},role='owner',staff_id=NULL WHERE user_id='local_seedy'`);
 assert.equal((await api('management','POST',{setup:true,pin,confirmPin:pin})).status,200);
 assert.equal((await api('settings','POST',{action:'hours',settings:{open:'09:00',close:'19:00',days:[0,1,2,3,4,5,6],breakStart:'',breakEnd:'',staff:{}}})).status,200);
 assert.equal((await api('catalog','POST',{kind:'staff',id:staff,name:'TESTE — Privacidade',specialty:'',color:'#50148c'})).status,200);
 const booking={date:'2098-10-26',time:'10:00',duration:30,client:marker,description:marker,contact:marker,guardian:marker,staffId:staff,priceCents:1000};
 assert.equal((await api('appointments','POST',{...booking,id:closed})).status,201);
 assert.equal((await api('appointments','POST',{...booking,id:open,time:'11:00',client:'Cliente ativo sintético'})).status,201);
 assert.equal((await api('appointments','PATCH',{id:closed,version:1,action:'pay',amountCents:500,payment:'pix',paymentId:crypto.randomUUID(),note:marker})).status,200);
 assert.equal((await api('appointments','PATCH',{id:closed,version:2,action:'cancel',reason:marker})).status,200);
 sql(`INSERT INTO staff(id,owner,name,specialty,color,active) VALUES(${quote(otherStaff)},${quote(outsider)},'Outro salão sintético','','#50148c',1); INSERT INTO appointments(id,owner,date,time,start,end,duration,description,client,staff_id,staff_name,price_cents,status,created_at,version,lifecycle) VALUES(${quote(otherBooking)},${quote(outsider)},'2098-10-26','10:00',600,630,30,'Outro registro','Outro cliente',${quote(otherStaff)},'Outro salão sintético',1000,'cancelled','2026-10-25T10:00:00Z',1,'booked')`);
 const search=await api('privacy','POST',{action:'search',query:marker,exact:true,page:0});assert.equal(search.status,200);assert.equal(search.body.records.length,1);assert.equal(search.body.records[0].id,closed);assert.equal(search.body.records[0].canAnonymize,true);
 assert.equal((await api('privacy','POST',{action:'search',query:marker,page:-1})).status,400);
 assert.equal((await api('privacy?ids='+closed+','+otherBooking)).status,404);
 assert.equal((await api('privacy','POST',{action:'anonymize',records:[{id:otherBooking,version:1}],confirmation:'ANONIMIZAR'})).status,404);
 const before=await api('privacy?ids='+closed);assert.equal(before.status,200);assert.ok(JSON.stringify(before.body).includes(marker));assert.equal(before.body.payments[0].amount,500);
 console.log('PASS busca usa JSON, seleção verifica todos os IDs do salão e exportação inclui os registros selecionados');
 const anonymize=(records,confirmation='ANONIMIZAR')=>api('privacy','POST',{action:'anonymize',records,confirmation});
 assert.equal((await anonymize([{id:open,version:1}])).status,409);
 assert.equal((await anonymize([{id:closed,version:2}])).status,409);
 assert.equal((await anonymize([{id:closed,version:3}],'')).status,400);
 assert.equal((await anonymize(Array.from({length:21},()=>({id:crypto.randomUUID(),version:1})))).status,400);
 assert.equal(sql(`SELECT client FROM appointments WHERE id=${quote(closed)}`)[0].client,marker);
 assert.equal(sql(`SELECT note FROM payment_records WHERE appointment_id=${quote(closed)}`)[0].note,marker);
 const concurrent=await Promise.all([anonymize([{id:closed,version:3}]),anonymize([{id:closed,version:3}])]);assert.deepEqual(concurrent.map(r=>r.status).sort(),[200,409]);
 const after=await api('privacy?ids='+closed);assert.equal(after.status,200);assert.ok(!JSON.stringify(after.body).includes(marker));
 const appointment=after.body.appointments[0];assert.equal(appointment.client,'Cliente anonimizado');assert.equal(appointment.description,'Serviço anonimizado');assert.equal(appointment.contact,'');assert.equal(appointment.guardian,'');assert.equal(appointment.cancel_reason,'');assert.equal(appointment.price_cents,1000);assert.equal(appointment.date,'2098-10-26');assert.equal(appointment.time,'10:00');assert.equal(appointment.version,4);
 for(const field of ['id','amount','method','created_at','actor'])assert.equal(after.body.payments[0][field],before.body.payments[0][field]);assert.equal(after.body.payments[0].note,'');
 assert.equal(after.body.events.filter(row=>row.action==='anonymized').length,1);assert.ok(after.body.events.every(row=>row.actor==='local_seedy'));
 assert.equal((await anonymize([{id:closed,version:3}])).status,409);
 const oldName=await api('privacy','POST',{action:'search',query:marker,exact:true});assert.equal(oldName.status,200);assert.equal(oldName.body.records.length,0);
 assert.ok(sql(`SELECT id FROM audit_records WHERE salon_id=${quote(owner)} AND action='privacy-exported'`).length>=2);
 console.log('PASS confirmação/limite/estado/versão bloqueiam operação indevida; concorrência anonimiza uma vez e preserva caixa e auditoria');
 sql(`UPDATE salon_members SET role='professional',staff_id=${quote(staff)} WHERE user_id='local_seedy'`);
 assert.equal((await api('privacy','POST',{action:'search',query:marker})).status,403);assert.equal((await api('privacy?ids='+closed)).status,403);
 sql("UPDATE salon_members SET role='operator',staff_id=NULL WHERE user_id='local_seedy'");assert.equal((await api('privacy','POST',{action:'search',query:marker})).status,403);
 const unauthenticated=await fetch(base+'privacy?ids='+closed);assert.equal(unauthenticated.status,401);
 console.log('PASS profissional/recepção não acessam privacidade e usuário sem conta recebe401');
}finally{
 sql(`UPDATE salon_members SET salon_id=${quote(original.salon_id)},role=${quote(original.role)},staff_id=${original.staff_id?quote(original.staff_id):'NULL'} WHERE user_id='local_seedy'; DELETE FROM payment_records WHERE salon_id IN (${quote(owner)},${quote(outsider)}); DELETE FROM appointments WHERE owner IN (${quote(owner)},${quote(outsider)}); DELETE FROM staff WHERE owner IN (${quote(owner)},${quote(outsider)}); DELETE FROM audit_records WHERE salon_id IN (${quote(owner)},${quote(outsider)}); DELETE FROM salon_settings WHERE salon_id=${quote(owner)}; DELETE FROM management_credentials WHERE salon_id=${quote(owner)}; DELETE FROM management_sessions WHERE salon_id=${quote(owner)}; DELETE FROM salon_versions WHERE salon_id IN (${quote(owner)},${quote(outsider)})`);
}
