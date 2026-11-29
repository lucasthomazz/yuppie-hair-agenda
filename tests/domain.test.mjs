import test from 'node:test';
import assert from 'node:assert/strict';
import {moneyToCents,validDate,minutes,validateBooking,parseComanda} from '../lib/domain.mjs';
const staff=[{id:'staff-maria',name:'Maria'},{id:'staff-joao',name:'João'}];
const base={id:'booking-123',date:'2026-10-25',time:'14:00',duration:60,description:'Corte',client:'Ana',staffId:'staff-maria',priceCents:15000};

test('horários recusam tipos incorretos sem lançar erro interno',()=>{for(const value of [['10:00'],{toString:()=> '10:00'},1000,null,undefined,true]){assert.equal(minutes(value),null);assert.equal(typeof validateBooking({...base,time:value}),'string');}});
test('valores brasileiros são convertidos sem perder centavos',()=>{assert.equal(moneyToCents('R$ 1.234,56'),123456);assert.equal(moneyToCents('50,00'),5000);assert.equal(moneyToCents('0'),0);assert.equal(moneyToCents('50.90'),5090);});
test('valores ausentes, negativos ou inválidos são recusados',()=>{for(const v of ['',null,'-1','1,000','abc','1.2.3'])assert.equal(moneyToCents(v),null);});
test('datas impossíveis e sem ano são recusadas',()=>{assert.ok(validDate('2028-02-29'));for(const v of ['2026-02-29','2026-04-31','25/10/2026','2026-13-01',''])assert.equal(validDate(v),false);});
test('horários válidos respeitam limites',()=>{assert.equal(minutes('23:59'),1439);assert.equal(minutes('00:00'),0);assert.equal(minutes('24:00'),null);assert.equal(minutes('14:70'),null);});
test('agendamento completo passa pela validação',()=>assert.equal(validateBooking(base),null));
test('campos obrigatórios e duração são validados',()=>{for(const patch of [{staffId:''},{description:''},{time:''},{duration:0},{duration:721},{priceCents:-1},{priceCents:1.5},{client:1},{date:'2026-02-30'}])assert.equal(typeof validateBooking({...base,...patch}),'string');});
test('serviço não pode atravessar a meia-noite',()=>assert.ok(validateBooking({...base,time:'23:30',duration:60})));
test('extrai comanda completa e associa profissional cadastrado',()=>{const result=parseComanda('COMANDA\nCliente: Ana\nData: 25/10/2026\nHorário: 14:00\nServiço: Corte + escova\nProfissional: João\nValor: R$ 150,00',staff);assert.equal(result.date,'2026-10-25');assert.equal(result.time,'14:00');assert.equal(result.client,'Ana');assert.equal(result.staffId,'staff-joao');assert.equal(result.priceCents,15000);assert.equal(result.duration,30);assert.equal(result.description,'Corte + escova');});
test('não inventa dados ausentes',()=>{const result=parseComanda('COMANDA',staff);assert.equal(result.date,'');assert.equal(result.time,'');assert.equal(result.staffId,'');assert.equal(result.priceCents,null);assert.equal(result.description,'');});
test('nome ambíguo não associa profissional automaticamente',()=>assert.equal(parseComanda('Profissional: Maria',[...staff,{id:'outra-maria',name:'Maria'}]).staffId,''));
test('sinal não é confundido com valor do serviço',()=>{assert.equal(parseComanda('Sinal: R$ 20,00\nValor: R$ 100,00').priceCents,10000);assert.equal(parseComanda('Sinal: R$ 20,00').priceCents,null);});
test('valores concorrentes exigem revisão',()=>assert.equal(parseComanda('Valor: R$ 100,00\nTotal: R$ 80,00').priceCents,null));
test('nomes com acento são associados com segurança',()=>assert.equal(parseComanda('Profissional: Joao',staff).staffId,'staff-joao'));
test('data inválida extraída fica vazia',()=>assert.equal(parseComanda('Data: 31/02/2026').date,''));
test('datas de emissão não são usadas como data do serviço',()=>{assert.equal(parseComanda('Emissão: 21/10/2026').date,'');assert.equal(parseComanda('Emissão: 21/10/2026\nData: 25/10/2026').date,'');assert.equal(parseComanda('Emissão: 21/10/2026\nData do serviço: 25/10/2026').date,'2026-10-25');});
test('descrição de tipo incorreto é rejeitada',()=>assert.ok(validateBooking({...base,description:123})));

test('comanda livre preenche cliente serviço e valor sem rótulos',()=>{const r=parseComanda('LUCAS\nCORTE DE CABELO\nR$: 50,00');assert.equal(r.client,'Lucas');assert.equal(r.description,'CORTE DE CABELO');assert.equal(r.priceCents,5000);assert.equal(r.date,'');assert.equal(r.time,'');assert.equal(r.staffId,'');});
test('cliente com mesmo nome de profissional não é atribuído como funcionário',()=>{const r=parseComanda('Lucas\nCorte de cabelo\nR$ 50,00',[{id:'staff-lucas',name:'Lucas'}]);assert.equal(r.client,'Lucas');assert.equal(r.staffId,'');});
test('valor avulso decimal é lido sem exigir a palavra Valor',()=>assert.equal(parseComanda('Ana\nEscova\n75,00').priceCents,7500));
test('nomes ambíguos e totais concorrentes não são inventados',()=>{const r=parseComanda('Studio Bela\nLucas\nCorte de cabelo\nR$ 50,00\nR$ 40,00');assert.equal(r.priceCents,null);});
test('sinal e horário não são convertidos em valor na comanda livre',()=>{assert.equal(parseComanda('Lucas\nCorte\nSinal: R$ 20,00').priceCents,null);assert.equal(parseComanda('Lucas\nCorte\n14:00').priceCents,null);});

test('descrição personalizada não depende de lista de serviços',()=>{const r=parseComanda('Lucas\nAparar 2 cm das pontas, preservar a franja\nFinalizar com ondas leves e mistura personalizada 7.44\nR$ 125,00');assert.equal(r.client,'Lucas');assert.equal(r.description,'Aparar 2 cm das pontas, preservar a franja\nFinalizar com ondas leves e mistura personalizada 7.44');assert.equal(r.priceCents,12500);});
test('rótulo de descrição aceita texto personalizado em várias linhas',()=>{const r=parseComanda('Cliente: Ana\nDescrição: Mistura sob medida para raiz\nPreservar comprimento e clarear duas mechas\nValor: R$ 240,00\nProfissional: Bia',[{id:'staff-bia',name:'Bia'}]);assert.equal(r.description,'Mistura sob medida para raiz\nPreservar comprimento e clarear duas mechas');assert.equal(r.staffId,'staff-bia');});
test('descrição longa é preservada até dois mil caracteres',()=>assert.equal(validateBooking({...base,description:'Descrição personalizada '.repeat(40)}),null));

test('nome com rótulo Nome é identificado sem catálogo',()=>{const b=parseComanda('Nome: Lucas\nServiço: Corte de cabelo\nValor: 50,00');assert.equal(b.client,'Lucas');assert.equal(b.description,'Corte de cabelo');});
test('cliente de uma palavra pode vir depois da descrição',()=>{const b=parseComanda('Corte de cabelo\nLucas\nR$ 50,00');assert.equal(b.client,'Lucas');assert.equal(b.description,'Corte de cabelo');});
test('data sem ano exige confirmação e não contamina serviço',()=>{const b=parseComanda('Lucas\nCorte de cabelo\n23/10\nR$ 50,00');assert.equal(b.date,'');assert.equal(b.description,'Corte de cabelo');assert.ok(b.warnings.some(x=>x.includes('data')));});
test('texto sem separação não inventa cliente',()=>{const b=parseComanda('Lucas Corte de cabelo R$ 50,00');assert.equal(b.client,'');assert.ok(b.warnings.length);});
