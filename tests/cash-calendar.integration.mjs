import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {collectCashReport,cashReportCsv} from '../lib/reports.mjs';

// Local-only fixture: never uses a deployed URL, real account PIN or remote D1.
const root=new URL('../',import.meta.url),base='http://127.0.0.1:5173/api/';
const sql=query=>JSON.parse(execFileSync(process.execPath,['--import','./scripts/sites-env.mjs','./node_modules/wrangler/bin/wrangler.js','d1','execute','DB','--local','--config','dist/server/wrangler.json','--persist-to','.wrangler/state','--json','--command',query],{cwd:root,windowsHide:true,encoding:'utf8'}));
const rows=query=>sql(query)[0].results;
let cookies='__sites_local_auth=1';
async function api(path,method='GET',data){
 const response=await fetch(base+path,{method,headers:{cookie:cookies,'Content-Type':'application/json'},body:data===undefined?undefined:JSON.stringify(data)});
 for(const header of response.headers.getSetCookie()){const pair=header.split(';')[0];cookies=cookies.split('; ').filter(item=>!item.startsWith(pair.split('=')[0]+'=')).concat(pair).join('; ');}
 return {status:response.status,body:await response.json()};
}
const uid=()=>crypto.randomUUID(),owner='cash_'+uid().replaceAll('-',''),foreign='cash_foreign_'+uid().replaceAll('-','');
const first=uid(),second=uid(),foreignStaff=uid(),pin='482619';
const payAppointment=uid(),bulkAppointment=uid(),legacyAppointment=uid(),undatedLegacy=uid(),pending=uid(),confirmed=uid(),started=uid(),delayed=uid(),cancelled=uid(),absent=uid(),completed=uid(),foreignAppointment=uid();
const checks=[];const pass=name=>{checks.push(name);console.log('PASS '+name);};
const cashPath=(suffix='')=>'cash-report?from=2026-10-25&to=2026-10-25'+suffix;
const calendarPath=(suffix='')=>'calendar?from=2094-01-20&to=2094-01-26'+suffix;
const agendaPath=(date,suffix='')=>`data?mode=agenda&from=2094-01-20&to=2094-01-26&date=${date}${suffix}`;
await api('management');const original=rows("SELECT * FROM salon_members WHERE user_id='local_seedy'")[0];assert.ok(original);
try{
 sql(`UPDATE salon_members SET salon_id='${owner}',role='owner',staff_id=NULL WHERE user_id='local_seedy'`);
 assert.equal((await api('management','POST',{setup:true,pin,confirmPin:pin})).status,200);
 for(const [id,name] of [[first,'João'],[second,'Ana']])assert.equal((await api('catalog','POST',{kind:'staff',id,name,specialty:'Teste local',color:'#50148c'})).status,200);
 sql(`INSERT INTO staff(id,owner,name,specialty,color,active) VALUES('${foreignStaff}','${foreign}','Profissional externo','Teste local','#50148c',1)`);
 function booking(id,date,staffId=first,status='scheduled',lifecycle='booked',price=5000,closedAt=null,tenant=owner,client='TESTE — Ação nova',method=null){
  const name=staffId===first?'João':staffId===second?'Ana':'Profissional externo';
  return `('${id}','${tenant}','${date}','10:00',600,630,30,'Coloração e hidratação','${client}','${staffId}','${name}',${price},'${status}','2026-10-25T12:00:00Z',${closedAt?"'"+closedAt+"'":'NULL'},'${lifecycle}',${method?"'"+method+"'":'NULL'})`;
 }
 const fixtures=[
  booking(payAppointment,'2094-02-01',first,'cancelled','booked',100000),
  booking(bulkAppointment,'2094-02-02',second,'cancelled','booked',100000),
  booking(legacyAppointment,'2026-10-01',first,'paid','completed',4000,'2026-10-25T14:00:00Z',owner,'TESTE — Legado','debit'),
  booking(undatedLegacy,'2026-10-02',first,'paid','completed',3000,null,owner,'TESTE — Legado sem data','cash'),
  booking(pending,'2094-01-21'),booking(confirmed,'2094-01-22',second,'scheduled','confirmed'),booking(started,'2094-01-23',first,'scheduled','ongoing'),booking(delayed,'2094-01-24',first,'scheduled','delayed'),
  booking(cancelled,'2094-01-25',first,'cancelled'),booking(absent,'2094-01-26',first,'scheduled','no_show'),booking(completed,'2094-01-27',first,'scheduled','completed',0),
  booking(foreignAppointment,'2094-01-20',foreignStaff,'scheduled','booked',5000,null,foreign)
 ];
 sql('INSERT INTO appointments(id,owner,date,time,start,end,duration,description,client,staff_id,staff_name,price_cents,status,created_at,closed_at,lifecycle,payment) VALUES '+fixtures.join(','));
 const firstPayment=uid(),refund=uid(),startBoundary=uid(),endBoundary=uid(),beforeBoundary=uid(),offsetDate=uid(),legacyRefund=uid(),foreignPayment=uid();
 const payment=(id,appointment,amount,method,createdAt,tenant=owner)=>`('${id}','${tenant}','${appointment}',${amount},'${method}','${createdAt}','synthetic-test','Somente teste local')`;
 sql('INSERT INTO payment_records(id,salon_id,appointment_id,amount,method,created_at,actor,note) VALUES '+[
  payment(firstPayment,payAppointment,2500,'pix','2026-10-26T02:30:00Z'),payment(refund,payAppointment,-500,'pix','2026-10-26T02:45:00Z'),
  payment(startBoundary,payAppointment,1200,'cash','2026-10-25T03:00:00Z'),payment(endBoundary,payAppointment,900,'credit','2026-10-26T03:00:00Z'),
  payment(beforeBoundary,payAppointment,800,'debit','2026-10-25T02:59:59Z'),payment(offsetDate,payAppointment,700,'pix','2026-10-25T21:00:00-03:00'),
  payment(legacyRefund,legacyAppointment,-1000,'cash','2026-10-25T15:00:00Z'),payment(foreignPayment,foreignAppointment,4999,'cash','2026-10-25T15:00:00Z',foreign)
 ].join(','));
 sql(`WITH RECURSIVE seq(n) AS (SELECT 1 UNION ALL SELECT n+1 FROM seq WHERE n<105) INSERT INTO payment_records(id,salon_id,appointment_id,amount,method,created_at,actor,note) SELECT '${owner}_bulk_'||n,'${owner}','${bulkAppointment}',1,'cash','2026-10-25T16:00:00Z','synthetic-test','Paginação local' FROM seq`);

 const summary=await api(cashPath());assert.equal(summary.status,200);assert.equal(summary.body.movements.length,100);assert.equal(summary.body.hasMore,true);assert.equal(summary.body.timeZone,'America/Sao_Paulo');
 assert.deepEqual({received:summary.body.totals.receivedCents,refund:summary.body.totals.refundCents,net:summary.body.totals.netCents,count:summary.body.totals.count},{received:8505,refund:1500,net:7005,count:111});
 assert.deepEqual(summary.body.totals.byMethod.find(row=>row.method==='pix'),{method:'pix',receivedCents:3200,refundCents:500,netCents:2700,count:3});
 assert.deepEqual(summary.body.totals.byMethod.find(row=>row.method==='cash'),{method:'cash',receivedCents:1305,refundCents:1000,netCents:305,count:107});
 assert.ok(summary.body.warnings.some(warning=>warning.includes('1 registro')));
 const all=await collectCashReport(async page=>{const result=await api(cashPath('&page='+page));assert.equal(result.status,200);return result.body;});
 assert.equal(all.length,111);assert.equal(new Set(all.map(row=>row.id)).size,111);assert.ok(all.some(row=>row.id==='payment:'+firstPayment));assert.ok(all.some(row=>row.id==='payment:'+startBoundary));
 assert.ok(!all.some(row=>['payment:'+endBoundary,'payment:'+beforeBoundary,'payment:'+foreignPayment].includes(row.id)));
 assert.equal(all.find(row=>row.id==='payment:'+firstPayment).serviceDate,'2094-02-01');
 pass('Caixa usa data financeira em Brasília, inclui limites corretos, métodos, pagamentos de cancelados e exclui outro salão');

 const legacy=all.filter(row=>row.appointmentId===legacyAppointment);assert.equal(legacy.length,2);assert.equal(legacy.filter(row=>row.source==='legacy').length,1);assert.equal(legacy.reduce((total,row)=>total+row.amountCents,0),3000);
 assert.ok(!all.some(row=>row.appointmentId===undatedLegacy));
 pass('Legado com estorno entra uma vez e registros sem data geram aviso sem inventar recebimento');

 const filtered=await api(cashPath('&staff='+second));assert.equal(filtered.status,200);assert.equal(filtered.body.totals.count,105);assert.equal(filtered.body.totals.netCents,105);
 const filteredRows=await collectCashReport(async page=>{const result=await api(cashPath('&staff='+second+'&page='+page));assert.equal(result.status,200);return result.body;});
 assert.equal(filteredRows.length,105);assert.ok(filteredRows.every(row=>row.staffId===second));
 const csv=cashReportCsv(filteredRows);assert.equal(csv.split('\r\n').length,106);assert.ok(csv.startsWith('\uFEFF'));assert.ok(!csv.includes('TESTE — Legado'));
 const firstOnly=await api(cashPath('&staff='+first));assert.equal(firstOnly.body.totals.count,6);assert.equal(firstOnly.body.totals.netCents,6900);
 assert.equal((await api(cashPath('&staff='+foreignStaff))).status,404);
 const tomorrow=await api('cash-report?from=2026-10-26&to=2026-10-26');assert.equal(tomorrow.body.totals.count,1);assert.equal(tomorrow.body.movements[0].id,'payment:'+endBoundary);
 assert.equal((await api('cash-report?from=2024-01-01&to=2026-10-25')).status,400);assert.equal((await api(cashPath('&page=-1'))).status,400);
 pass('Caixa pagina 111 movimentos, filtra 105 por profissional e gera CSV completo do filtro');

 const week=await api(calendarPath());assert.equal(week.status,200);assert.deepEqual(week.body.dates,['2094-01-21','2094-01-22','2094-01-23','2094-01-24']);
 const month=await api('calendar?from=2094-01-01&to=2094-01-31');assert.deepEqual(month.body.dates,week.body.dates);
 const ownCalendar=await api(calendarPath('&staff='+first));assert.deepEqual(ownCalendar.body.dates,['2094-01-21','2094-01-23','2094-01-24']);
 const foreignCalendar=await api(calendarPath('&staff='+foreignStaff));assert.equal(foreignCalendar.status,200);assert.deepEqual(foreignCalendar.body.dates,[]);
 const daily=await api(agendaPath('2094-01-21'));assert.deepEqual(daily.body.calendarDates,week.body.dates);
 assert.equal((await api('calendar?from=2094-01-01&to=2094-04-01')).status,400);
 pass('Calendário semanal e mensal sinaliza reservas ativas, filtra profissional e omite cancelados, faltas, concluídos e outro salão');

 assert.equal((await api('catalog','POST',{kind:'staff',id:first,name:'José',specialty:'Teste local',color:'#50148c'})).status,200);
 const renamed=await api(agendaPath('2094-01-21'));assert.equal(renamed.body.appointments.find(row=>row.id===pending).staffName,'José');
 for(const query of ['jose','JOSÉ','acao','coloracao']){const result=await api(agendaPath('2094-01-21','&q='+encodeURIComponent(query)));assert.equal(result.status,200);assert.ok(result.body.appointments.some(row=>row.id===pending),'Busca normalizada falhou: '+query);}
 const history=await api('data?mode=history&from=2094-01-27&to=2094-01-27&date=2094-01-27');assert.equal(history.status,200);assert.equal(history.body.appointments.find(row=>row.id===completed).staffName,'João');
 pass('Renomear profissional atualiza reservas abertas e busca sem acentos preservando nome histórico');

 sql(`UPDATE salon_members SET role='professional',staff_id='${first}' WHERE user_id='local_seedy'`);
 assert.equal((await api(cashPath())).status,403);assert.deepEqual((await api(calendarPath())).body.dates,['2094-01-21','2094-01-23','2094-01-24']);assert.equal((await api(calendarPath('&staff='+second))).status,403);
 assert.ok((await api(agendaPath('2094-01-21'))).body.appointments.every(row=>row.staffId===first));
 sql("UPDATE salon_members SET role='owner',staff_id=NULL WHERE user_id='local_seedy'");
 await api('management','DELETE',{});assert.equal((await api(cashPath())).status,403);assert.equal((await api('data?mode=history&from=2094-01-27&to=2094-01-27')).status,403);
 assert.equal((await api(calendarPath())).status,200);assert.equal((await api(agendaPath('2094-01-21'))).status,200);
 assert.equal((await fetch(base+cashPath())).status,401);
 pass('Caixa e histórico exigem gestão; agenda e calendário permanecem operacionais; profissional fica restrito à própria agenda');
 console.log(JSON.stringify({passed:checks.length,checks}));
}finally{
 sql(`UPDATE salon_members SET salon_id='${original.salon_id}',role='${original.role}',staff_id=${original.staff_id?"'"+original.staff_id+"'":'NULL'} WHERE user_id='local_seedy'`);
}
