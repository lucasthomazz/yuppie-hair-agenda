import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
const root=new URL('../',import.meta.url),base='http://127.0.0.1:5173/api/';
const sql=q=>JSON.parse(execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--json','--command',q],{cwd:root,windowsHide:true,encoding:'utf8'}));
const rows=q=>sql(q)[0].results;
let cookies='__sites_local_auth=1';
async function api(path,method='GET',data){const r=await fetch(base+path,{method,headers:{cookie:cookies,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});for(const h of r.headers.getSetCookie()){const pair=h.split(';')[0];cookies=cookies.split('; ').filter(x=>!x.startsWith(pair.split('=')[0]+'=')).concat(pair).join('; ');}return {status:r.status,body:await r.json()};}
const owner='access_'+crypto.randomUUID().replaceAll('-',''),staff=crypto.randomUUID(),pin='482619',next='739152';
await api('management');const original=rows("SELECT * FROM salon_members WHERE user_id='local_seedy'")[0];assert.ok(original);
try{
 sql(`UPDATE salon_members SET salon_id='${owner}',role='owner',staff_id=NULL WHERE user_id='local_seedy'`);
 assert.equal((await api('management','POST',{setup:true,pin,confirmPin:pin})).status,200);
 const generated=await api('management','POST',{action:'recovery-generate'});assert.equal(generated.status,201);const key=generated.body.recoveryKey;assert.match(key,/^[a-f0-9]{64}$/);
 assert.notEqual(rows(`SELECT key_hash FROM management_recovery WHERE salon_id='${owner}'`)[0].key_hash,key);
 await api('management','DELETE',{});assert.equal((await api('management','POST',{action:'recovery-generate'})).status,403);
 assert.equal((await api('management','POST',{action:'recovery-reset',recoveryKey:key,newPin:next,confirmPin:next})).status,200);
 assert.equal(rows(`SELECT * FROM management_recovery WHERE salon_id='${owner}'`).length,0);
 assert.equal(rows(`SELECT * FROM management_sessions WHERE salon_id='${owner}'`).length,0);
 assert.equal((await api('management','POST',{action:'recovery-reset',recoveryKey:key,newPin:pin,confirmPin:pin})).status,401);
 assert.equal((await api('management','POST',{pin:next})).status,200);
 console.log('PASS recuperação usa chave aleatória com hash, exige gestão para emitir, consome chave e revoga sessões');
 const baseline=Date.now()-10*60000;sql(`UPDATE management_sessions SET last_seen=${baseline} WHERE salon_id='${owner}'`);
 assert.equal((await api('settings')).status,200);assert.equal(rows(`SELECT last_seen FROM management_sessions WHERE salon_id='${owner}'`)[0].last_seen,baseline);
 assert.equal((await api('management','POST',{action:'heartbeat'})).status,200);assert.ok(rows(`SELECT last_seen FROM management_sessions WHERE salon_id='${owner}'`)[0].last_seen>baseline);
 sql(`UPDATE management_sessions SET last_seen=${Date.now()-16*60000} WHERE salon_id='${owner}'`);assert.equal((await api('management','POST',{action:'heartbeat'})).status,403);assert.equal((await api('management','POST',{pin:next})).status,200);
 console.log('PASS polling GET não renova gestão e heartbeat não reanima sessão expirada');
 const invite=await api('team','POST',{action:'invite',role:'operator'});assert.equal(invite.status,200);
 const pending=await api('team');assert.equal(pending.status,200);assert.equal(pending.body.invites.length,1);assert.ok(!JSON.stringify(pending.body).includes(invite.body.code));
 assert.equal((await api('team','POST',{action:'revoke',id:pending.body.invites[0].id})).status,200);assert.equal((await api('team')).body.invites.length,0);
 console.log('PASS convites pendentes podem ser listados sem token e revogados');
 const defaults={open:'09:00',close:'19:00',days:[0,1,2,3,4,5,6],breakStart:'',breakEnd:'',staff:{}};
 assert.equal((await api('settings','POST',{action:'hours',settings:defaults})).status,200);
 assert.equal((await api('catalog','POST',{kind:'staff',id:staff,name:'TESTE — Acesso auditado',specialty:'',color:'#50148c'})).status,200);
 sql(`WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<205) INSERT INTO schedule_blocks(id,salon_id,staff_id,date,start,end,reason) SELECT '${owner}_block_'||n,'${owner}','${staff}','2094-01-20',720,750,'Ausência sintética' FROM seq`);
 const collected=[];for(let page=0;page<3;page++){const r=await api(`settings?blocksFrom=2094-01-20&blocksTo=2094-01-20&blocksPage=${page}`);assert.equal(r.status,200);assert.equal(r.body.blocks.length,page===2?5:100);assert.equal(r.body.blocksHasMore,page!==2);collected.push(...r.body.blocks.map(b=>b.id));}assert.equal(new Set(collected).size,205);
 console.log('PASS todas as 205 ausências podem ser consultadas sem truncamento oculto');
 const booking={id:crypto.randomUUID(),date:'2094-01-21',time:'10:00',duration:30,description:'Teste expediente',client:'TESTE — Prévia',staffId:staff,priceCents:5000};assert.equal((await api('appointments','POST',booking)).status,201);
 const updated={...defaults,open:'11:00'};const preview=await api('settings','POST',{action:'previewHours',settings:updated});assert.equal(preview.status,200);assert.equal(preview.body.conflictCount,1);
 assert.equal((await api('settings','POST',{action:'hours',settings:updated})).status,409);
 assert.equal((await api('settings','POST',{action:'hours',settings:updated,confirmConflicts:true})).status,200);
 assert.equal(rows(`SELECT status FROM appointments WHERE id='${booking.id}'`)[0].status,'scheduled');
 console.log('PASS expediente mostra conflitos, exige confirmação e preserva reservas');
}catch(e){throw e;}finally{
 sql(`UPDATE salon_members SET salon_id='${original.salon_id}',role='${original.role}',staff_id=${original.staff_id?"'"+original.staff_id+"'":'NULL'} WHERE user_id='local_seedy'`);
}
