import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdir,writeFile} from 'node:fs/promises';
const root=new URL('../',import.meta.url),owner='backup_test_'+crypto.randomUUID().replaceAll('-',''),staff=crypto.randomUUID();
const sql=q=>JSON.parse(execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--json','--command',q],{cwd:root,encoding:'utf8',windowsHide:true}))[0].results;
let cookie='__sites_local_auth=1';const checks=[];
const pass=name=>{checks.push(name);console.log('PASS '+name);};
async function api(path,method='GET',data){const r=await fetch('http://127.0.0.1:5173/api/'+path,{method,headers:{cookie,'Content-Type':'application/json'},body:method==='GET'?undefined:JSON.stringify(data)});for(const h of r.headers.getSetCookie()){const pair=h.split(';')[0];cookie=cookie.split('; ').filter(x=>!x.startsWith(pair.split('=')[0]+'=')).concat(pair).join('; ');}return {status:r.status,body:await r.json()};}
await api('management');const original=sql("SELECT * FROM salon_members WHERE user_id='local_seedy'")[0];
const clearFixture=()=>{for(const table of ['payment_records','appointments','staff','audit_records','salon_settings','schedule_blocks'])sql(`DELETE FROM ${table} WHERE ${['appointments','staff'].includes(table)?'owner':'salon_id'}='${owner}'`);};
const count=()=>sql(`SELECT count(*) AS n FROM appointments WHERE owner='${owner}'`)[0].n;
try{
 sql(`UPDATE salon_members SET salon_id='${owner}',role='owner',staff_id=NULL WHERE user_id='local_seedy'`);
 assert.equal((await api('management','POST',{setup:true,pin:'482619',confirmPin:'482619'})).status,200);
 assert.equal((await api('catalog','POST',{kind:'staff',id:staff,name:'Recuperação de teste',specialty:'',color:'#50148c'})).status,200);
 assert.equal((await api('settings','POST',{action:'hours',settings:{open:'09:00',close:'19:00',days:[0,1,2,3,4,5,6],breakStart:'',breakEnd:'',staff:{}}})).status,200);
 const booking={id:crypto.randomUUID(),date:'2093-06-20',time:'10:00',duration:30,description:'Teste de recuperação',client:'Cliente fictício',staffId:staff,priceCents:10000};
 for(const time of [['10:00'],{},1000,null,true])assert.equal((await api('appointments','POST',{...booking,time})).status,400);
 pass('Tipos inválidos de horário retornam 400 sem erro interno');
 assert.equal((await api('appointments','POST',booking)).status,201);
 assert.equal((await api('appointments','POST',booking)).status,200);
 assert.equal((await api('appointments','POST',{...booking,client:'Outro conteúdo'})).status,409);
 pass('Reserva continua idempotente e conteúdo divergente retorna conflito');
 sql("DELETE FROM security_attempts WHERE key='ocr:local_seedy'");
 for(const value of [null,[],42,'texto',{}]){const r=await api('ocr','POST',value);assert.equal(r.status,400);assert.equal(r.body.errorId,undefined);}
 pass('Corpos OCR inválidos retornam validação sem chamar fornecedor');
 sql(`INSERT INTO appointments(id,owner,date,time,start,end,duration,description,client,staff_id,staff_name,price_cents,status,created_at,lifecycle) WITH RECURSIVE counter(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM counter WHERE n<10001) SELECT '${owner}_h_'||n,'${owner}','2000-01-01','10:00',600,630,30,'Histórico fictício','Cliente fictício','${staff}','Recuperação de teste',10000,'cancelled','2000-01-01T10:00:00Z','booked' FROM counter`);
 const paid=owner+'_h_1';
 sql(`INSERT INTO payment_records(id,salon_id,appointment_id,amount,method,created_at,actor,note) VALUES('${owner}_pay','${owner}','${paid}',2500,'pix','2026-10-24T12:00:00Z','test','Sinal'),('${owner}_refund','${owner}','${paid}',-500,'pix','2026-10-24T13:00:00Z','test','Estorno')`);
 const exported=await api('backup');assert.equal(exported.status,200);assert.equal(exported.body.appointments.length,10002);assert.equal(exported.body.payments.length,2);
 const preview=await api('backup','POST',{action:'preview',backup:exported.body});assert.equal(preview.status,200);assert.equal(preview.body.duplicates,10002);assert.deepEqual(preview.body.warnings,[],'Reservas canceladas e sinal/estorno correspondentes não exigem aceite de avisos');
 pass('Cópia acima de 10.000 reservas passa pela prévia');
 clearFixture();assert.equal(count(),0);
 const emptyPreview=await api('backup','POST',{action:'preview',backup:exported.body,restoreConfiguration:true});assert.equal(emptyPreview.status,200);assert.deepEqual(emptyPreview.body.warnings,[],'Recuperação em banco vazio deve validar a mesma cópia íntegra');
 assert.equal((await api('backup','POST',{action:'restore',backup:exported.body,restoreConfiguration:true})).status,200);assert.equal(count(),10002);
 assert.equal(sql(`SELECT sum(amount) AS n FROM payment_records WHERE salon_id='${owner}'`)[0].n,2000);
 pass('Cópia grande reconstrói banco vazio preservando sinal e estorno');
 const again=await api('backup','POST',{action:'preview',backup:exported.body});assert.equal(again.body.appointments,0);assert.equal(again.body.payments,0);
 pass('Repetir cópia grande não duplica reservas nem pagamentos');
 const period=await api('backup?from=2000-01-01&to=2000-01-01');assert.equal(period.status,200);assert.equal(period.body.appointments.length,10001);assert.equal(period.body.payments.length,2);assert.equal(period.body.scope,'period');
 const periodPreview=await api('backup','POST',{action:'preview',backup:period.body});assert.equal(periodPreview.status,200);assert.deepEqual(periodPreview.body.period,{from:'2000-01-01',to:'2000-01-01'});
 pass('Período inclui todos os pagamentos do serviço, mesmo recebidos em outra data');
 for(const path of ['backup?from=2026-10-25&to=2026-10-24','backup?from=2026-10-24'])assert.equal((await api(path)).status,400);
 pass('Períodos inválidos são recusados antes da exportação');
 sql(`UPDATE appointments SET description='${'X'.repeat(1800)}',date=CASE WHEN date='2000-01-01' THEN CASE WHEN rowid%2=0 THEN '2000-01-01' ELSE '2000-01-02' END ELSE date END WHERE owner='${owner}'`);
 const oversized=await api('backup');assert.equal(oversized.status,413);assert.match(oversized.body.error,/períodos menores/);
 pass('Exportação acima de 12 MB retorna erro claro antes de baixar arquivo parcial');
 const parts=[];
 for(const date of ['2000-01-01','2000-01-02','2093-06-20']){const part=await api('backup?from='+date+'&to='+date);assert.equal(part.status,200);assert.ok(Buffer.byteLength(JSON.stringify(part.body))<=12*1024*1024);assert.equal((await api('backup','POST',{action:'preview',backup:part.body})).status,200);parts.push(part.body);}
 pass('Histórico acima de 12 MB pode ser exportado em arquivos menores recuperáveis');
 clearFixture();
 for(const part of parts){const reviewed=await api('backup','POST',{action:'preview',backup:part,restoreConfiguration:true});assert.equal(reviewed.status,200);assert.deepEqual(reviewed.body.warnings,[],'Cada período íntegro deve ser conferido antes da restauração sem aceite genérico');assert.equal((await api('backup','POST',{action:'restore',backup:part,restoreConfiguration:true})).status,200);}
 assert.equal(count(),10002);assert.equal(sql(`SELECT sum(amount) AS n FROM payment_records WHERE salon_id='${owner}'`)[0].n,2000);
 pass('Restauração dos períodos recompõe histórico inteiro com saldo correto');
 const tooLarge={...parts[0],padding:'x'.repeat(12*1024*1024)};
 assert.equal((await api('backup','POST',{action:'preview',backup:tooLarge})).status,413);
 pass('Importação acima do tamanho permitido continua protegida');
}finally{
 sql(`UPDATE salon_members SET salon_id='${original.salon_id}',role='${original.role}',staff_id=${original.staff_id?"'"+original.staff_id+"'":'NULL'} WHERE user_id='local_seedy'`);
 await mkdir(new URL('../outputs/fixes-round2/',import.meta.url),{recursive:true});await writeFile(new URL('../outputs/fixes-round2/recovery.json',import.meta.url),JSON.stringify({passed:checks.length,checks},null,2));
}
