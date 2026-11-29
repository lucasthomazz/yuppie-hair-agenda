import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {collectReport,reportCsv} from '../lib/reports.mjs';
const base='http://127.0.0.1:5173/api/';let cookie='__sites_local_auth=1';
async function api(path,method='GET',data){const r=await fetch(base+path,{method,headers:{cookie,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});for(const h of r.headers.getSetCookie()){const pair=h.split(';')[0];cookie=cookie.split('; ').filter(x=>!x.startsWith(pair.split('=')[0]+'=')).concat(pair).join('; ');}return {status:r.status,body:await r.json()};}
await api('management','DELETE',{});
assert.equal((await api('data?mode=history&from=2093-07-20&to=2093-07-20&date=2093-07-20')).status,403);
assert.equal((await api('management','POST',{pin:'482619'})).status,200);
const id=crypto.randomUUID(),prefix=crypto.randomUUID();
assert.equal((await api('catalog','POST',{kind:'staff',id,name:'TESTE — Relatórios completos',specialty:'Apenas local',color:'#50148c'})).status,200);
const sql=`WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<105) INSERT INTO appointments(id,owner,date,time,start,end,duration,description,client,staff_id,staff_name,price_cents,status,created_at,lifecycle) SELECT '${prefix}-'||n,(SELECT owner FROM staff WHERE id='${id}'),'2093-07-20','10:00',600,630,30,'Relatório local','TESTE registro '||n,'${id}','TESTE — Relatórios completos',5000,'cancelled','2093-07-20T13:00:00Z','booked' FROM seq;`;
execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--command',sql],{cwd:new URL('../',import.meta.url),windowsHide:true,stdio:'pipe'});
const params=`mode=history&from=2093-07-20&to=2093-07-20&staff=${id}`;
const daily=await api('data?'+params+'&date=2093-07-20');assert.equal(daily.status,200);assert.equal(daily.body.appointments.length,105);assert.equal(daily.body.hasMore,false);
const next=await api(`data?mode=history&from=2093-07-21&to=2093-07-21&date=2093-07-21&staff=${id}`);assert.equal(next.body.appointments.length,0);
let pages=0;const rows=await collectReport(async page=>{pages++;const r=await api('data?'+params+'&page='+page);assert.equal(r.status,200);return r.body;});assert.equal(pages,2);assert.equal(rows.length,105);assert.equal(reportCsv(rows).split('\r\n').length,106);
const filtered=await api('data?'+params+'&date=2093-07-20&state=completed');assert.equal(filtered.body.appointments.length,0);
await api('management','DELETE',{});assert.equal((await api('data?'+params)).status,403);
console.log('PASS: dia completo com105 registros, navegação diária, filtros, CSV completo e gestão protegida.');
