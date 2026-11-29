import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const base='http://127.0.0.1:5173/api/';let cookie='__sites_local_auth=1';
async function api(path,method='GET',data){const r=await fetch(base+path,{method,headers:{cookie,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});for(const h of r.headers.getSetCookie()){const pair=h.split(';')[0];cookie=cookie.split('; ').filter(x=>!x.startsWith(pair.split('=')[0]+'=')).concat(pair).join('; ');}return {status:r.status,body:await r.json()};}
const sql=q=>JSON.parse(execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--json','--command',q],{cwd:new URL('../',import.meta.url),windowsHide:true,encoding:'utf8'}));
await api('management');const member=sql("SELECT * FROM salon_members WHERE user_id='local_seedy'")[0].results[0];
assert.equal((await api('management','POST',{pin:'482619'})).status,200);
const first=crypto.randomUUID(),second=crypto.randomUUID(),pending=crypto.randomUUID(),scopedOwn=crypto.randomUUID(),other=crypto.randomUUID(),finished=crypto.randomUUID(),foreign=crypto.randomUUID(),prefix='Acesso-'+crypto.randomUUID();
for(const id of [first,second])assert.equal((await api('catalog','POST',{kind:'staff',id,name:'TESTE — Acesso Agenda',specialty:'Somente local',color:'#50148c'})).status,200);
const foreignStaff=crypto.randomUUID(),foreignOwner='foreign-'+prefix;
sql(`INSERT INTO staff(id,owner,name,specialty,color,active) VALUES('${foreignStaff}','${foreignOwner}','TESTE — Profissional externo','Somente local','#50148c',1)`);
const row=(id,staff,owner,lifecycle='booked')=>`('${id}','${owner}','2002-01-03','10:00',600,630,30,'Consulta local','${prefix}','${staff}','TESTE Acesso',5000,'scheduled','2002-01-03T13:00:00Z','${lifecycle}')`;
sql('INSERT INTO appointments(id,owner,date,time,start,end,duration,description,client,staff_id,staff_name,price_cents,status,created_at,lifecycle) VALUES '+[row(pending,first,member.salon_id),row(scopedOwn,first,member.salon_id),row(other,second,member.salon_id),row(finished,first,member.salon_id,'completed'),row(foreign,foreignStaff,foreignOwner)].join(','));
await api('management','DELETE',{});
const query='data?mode=agenda&from=2002-01-03&to=2002-01-03&date=2002-01-03&q='+prefix;
const agenda=await api(query);assert.equal(agenda.status,200,'Agenda passada não pede senha');assert.equal(agenda.body.admin,false);assert.equal(agenda.body.appointments.length,3);assert.ok(agenda.body.appointments.every(b=>![finished,foreign].includes(b.id)));
assert.equal((await api('availability?date=2002-01-03&staff='+first)).status,200);
for(const path of ['data?mode=history&from=2002-01-03&to=2002-01-03','settings','backup','records?id='+pending])assert.equal((await api(path)).status,403,'Histórico e Salão continuam protegidos: '+path);
assert.equal((await api('appointments','PATCH',{id:pending,version:1,action:'pay',payment:'pix',amountCents:1000,paymentId:crypto.randomUUID()})).status,200);
assert.equal((await api('appointments','PATCH',{id:pending,version:2,action:'cancel',reason:'Teste local'})).status,200,'Cancelar na Agenda não exige desbloqueio');
assert.equal(sql(`SELECT status FROM appointments WHERE id='${pending}'`)[0].results[0].status,'cancelled');
assert.equal(sql(`SELECT SUM(amount) AS total FROM payment_records WHERE appointment_id='${pending}'`)[0].results[0].total,1000,'Cancelar preserva o recebimento sem estorno automático');
try{
 sql(`UPDATE salon_members SET role='professional',staff_id='${first}' WHERE user_id='local_seedy'`);
 const scoped=await api(query);assert.equal(scoped.status,200);assert.equal(scoped.body.appointments.length,1);assert.equal(scoped.body.appointments[0].id,scopedOwn);assert.ok(scoped.body.appointments.every(b=>b.staffId===first));
 assert.equal((await api('availability?date=2002-01-03&staff='+second)).status,403);
 for(const id of [other,foreign])assert.equal((await api('appointments','PATCH',{id,version:1,action:'cancel'})).status,404);
 assert.equal((await api('settings')).status,403);
}finally{sql(`UPDATE salon_members SET role='${member.role}',staff_id=${member.staff_id?"'"+member.staff_id+"'":'NULL'} WHERE user_id='local_seedy'`);}
assert.equal((await fetch(base+query)).status,401);
console.log('PASS: dias anteriores sem PIN, cancelamento operacional e escopos preservados; Histórico e Salão protegidos.');
