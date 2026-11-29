import {execFileSync,spawnSync} from 'node:child_process';
import assert from 'node:assert/strict';
const cwd=new URL('../',import.meta.url),base='http://127.0.0.1:5173';
const sql=query=>JSON.parse(execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--json','--command',query],{cwd,windowsHide:true,encoding:'utf8'}))[0].results;
const quote=value=>value===null?'NULL':"'"+String(value).replaceAll("'","''")+"'";
const localHeaders={'cookie':'__sites_local_auth=1','Content-Type':'application/json'};
// Every writer runs sequentially in a disposable local salon. Never production.
await fetch(base+'/api/management',{headers:localHeaders});
const original=sql("SELECT * FROM salon_members WHERE user_id='local_seedy'")[0];
assert.ok(original,'Inicie a prévia local com a identidade fictícia antes dos testes.');
const salon='suite_'+crypto.randomUUID().replaceAll('-','');
const attempts=sql("SELECT * FROM security_attempts WHERE key LIKE '%local_seedy%'");
try{
 sql(`UPDATE salon_members SET salon_id=${quote(salon)},role='owner',staff_id=NULL WHERE user_id='local_seedy'`);
 const setup=await fetch(base+'/api/management',{method:'POST',headers:localHeaders,body:JSON.stringify({setup:true,pin:'482619',confirmPin:'482619'})});
 assert.equal(setup.status,200,'A configuração deve ocorrer somente no salão de teste.');
 const files=['completion-payment.integration.mjs','agenda-access.integration.mjs','schedule-clock.integration.mjs','history-records.integration.mjs','ocr-input.integration.mjs','integrity.integration.mjs','backup-recovery.integration.mjs','backend-regressions.integration.mjs','access-recovery.integration.mjs','cash-calendar.integration.mjs','privacy.integration.mjs'];
 for(const file of files){
  console.log('\nTestando '+file);
  const result=spawnSync(process.execPath,['tests/'+file],{cwd,stdio:'inherit',windowsHide:true});
  if(result.error)throw result.error;
  assert.equal(result.status,0,'Falha em '+file+'; as próximas suites não foram executadas.');
 }
 console.log('\nTodas as integrações passaram em sequência.');
}finally{
 sql(`UPDATE salon_members SET salon_id=${quote(original.salon_id)},role=${quote(original.role)},staff_id=${quote(original.staff_id)} WHERE user_id='local_seedy'`);
 for(const [table,column] of [['payment_records','salon_id'],['audit_records','salon_id'],['appointments','owner'],['schedule_blocks','salon_id'],['staff','owner'],['salon_settings','salon_id'],['team_invites','salon_id'],['management_sessions','salon_id'],['management_recovery','salon_id'],['management_credentials','salon_id'],['salon_versions','salon_id']])sql(`DELETE FROM ${table} WHERE ${column}=${quote(salon)}`);
 sql("DELETE FROM security_attempts WHERE key LIKE '%local_seedy%'");
 for(const row of attempts)sql(`INSERT INTO security_attempts(key,count,reset_at) VALUES(${quote(row.key)},${Number(row.count)},${Number(row.reset_at)})`);
 console.log('Identidade local restaurada; salão descartável removido.');
}
