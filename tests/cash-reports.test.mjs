import test from 'node:test';
import assert from 'node:assert/strict';
import { cashPeriod, cashTotals, cashReportCsv, collectCashReport } from '../lib/reports.mjs';

test('caixa inclui dia inteiro de Brasília mesmo quando UTC muda de dia',()=>{
 assert.deepEqual(cashPeriod('2026-10-25','2026-10-25'),{start:'2026-10-25T03:00:00.000Z',end:'2026-10-26T03:00:00.000Z'});
 assert.deepEqual(cashPeriod('2018-11-05','2018-11-05'),{start:'2018-11-05T02:00:00.000Z',end:'2018-11-06T02:00:00.000Z'});
 assert.deepEqual(cashPeriod('2018-11-04','2018-11-04'),{start:'2018-11-04T03:00:00.000Z',end:'2018-11-05T02:00:00.000Z'});
 assert.throws(()=>cashPeriod('2026-02-30','2026-03-01'),/período/);
 assert.throws(()=>cashPeriod('2026-10-26','2026-10-25'),/período/);
 assert.throws(()=>cashPeriod('2024-01-01','2026-10-25'),/período/);
});

test('totais distinguem entrada, estorno e saldo por forma de pagamento',()=>{
 const totals=cashTotals([{method:'pix',amountCents:5000},{method:'pix',amountCents:-1000},{method:'cash',amountCents:2000},{method:'unknown',amountCents:300}]);
 assert.equal(totals.receivedCents,7300);assert.equal(totals.refundCents,1000);assert.equal(totals.netCents,6300);assert.equal(totals.count,4);
 assert.deepEqual(totals.byMethod.find(row=>row.method==='pix'),{method:'pix',receivedCents:5000,refundCents:1000,netCents:4000,count:2});
});

test('CSV de caixa usa data do pagamento em Brasília, assinala legado e protege fórmulas',()=>{
 const csv=cashReportCsv([{id:'one',appointmentId:'a',createdAt:'2026-10-26T01:00:00Z',serviceDate:'2026-11-01',client:'=1+1',staffName:'João',amountCents:-1500,method:'pix',source:'payment'},{id:'two',appointmentId:'b',createdAt:'2026-10-25T14:00:00Z',serviceDate:'2026-10-25',client:'Lia',staffName:'Ana',amountCents:5000,method:'unknown',source:'legacy'}]);
 assert.ok(csv.startsWith('\uFEFF'));assert.match(csv,/25\/10\/2026, 22:00:00/);assert.match(csv,/2026-11-01/);assert.match(csv,/Estorno/);assert.match(csv,/'=1\+1/);assert.match(csv,/Legado/);assert.match(csv,/"-15,00"/);
});

test('coleta caixa completo e recusa relatório truncado ou alterado',async()=>{
 const result=await collectCashReport(async page=>({movements:page===0?[{id:'a'},{id:'b'}]:[{id:'c'}],hasMore:page===0,totals:{count:3}}));
 assert.equal(result.length,3);
 await assert.rejects(collectCashReport(async()=>({movements:[{id:'a'}],hasMore:false,totals:{count:2}})),/mudaram|completo/);
 await assert.rejects(collectCashReport(async()=>({movements:[{id:'a'}],hasMore:true,totals:{count:2}})),/mudaram|repet/);
});
