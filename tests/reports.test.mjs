import test from 'node:test';
import assert from 'node:assert/strict';
import { collectReport, reportCsv } from '../lib/reports.mjs';
test('relatório inclui todas as páginas e detecta repetição', async()=>{
 const calls=[];const rows=await collectReport(async page=>{calls.push(page);return {appointments:Array.from({length:page===2?5:100},(_,i)=>({id:String(page*100+i)})),hasMore:page<2};});
 assert.equal(rows.length,205);assert.deepEqual(calls,[0,1,2]);
 await assert.rejects(collectReport(async()=>({appointments:[{id:'repeated'}],hasMore:true})),/mudaram|repetid/);
});
test('CSV preserva acentos, aspas e protege fórmulas',()=>{
 const csv=reportCsv([{client:'  =SOMA(1)',date:'2026-10-24',time:'13:00',staffName:'João',description:'Corte; "especial"',priceCents:5000,paidCents:2000,status:'scheduled',lifecycle:'completed'}]);
 assert.ok(csv.startsWith('\uFEFF'));assert.ok(csv.includes('"\'  =SOMA(1)"'));assert.ok(csv.includes('Corte; ""especial""'));assert.ok(csv.includes('"50,00";"20,00";"30,00"'));assert.ok(csv.includes('Concluído'));
});
