import test from 'node:test';
import assert from 'node:assert/strict';
import {suggestionCutoff,canRestoreOriginal,requiresStartedReset,foldSearch,formatBrasiliaTimestamp} from '../lib/ui-policy.mjs';
test('sugestões usam somente relógio sincronizado, incluindo virada do dia',()=>{
 const clock=Date.parse('2026-10-26T00:05:00Z')/60000;
 assert.equal(suggestionCutoff('2026-10-26',clock),5);
 assert.equal(suggestionCutoff('2026-10-25',clock),1440);
 assert.equal(suggestionCutoff('2026-10-27',clock),-1);
 assert.equal(suggestionCutoff('2026-10-26',null),1440);
});
test('recuperação original permite futuro, sem oferecer passado ou relógio desconhecido',()=>{
 const clock=Date.parse('2026-10-25T13:00:00Z')/60000;
 assert.equal(canRestoreOriginal({date:'2026-10-25',time:'13:01'},clock),true);
 assert.equal(canRestoreOriginal({date:'2026-10-25',time:'12:59'},clock),false);
 assert.equal(canRestoreOriginal({date:'2026-10-25',time:'13:00'},null),false);
});
test('remarcação de iniciado distingue horário/profissional de alteração de texto',()=>{
 const b={lifecycle:'ongoing',date:'2026-10-25',time:'13:00',staffId:'a'};
 assert.equal(requiresStartedReset(b,{...b,description:'Nova descrição'}),false);
 for(const patch of [{date:'2026-10-26'},{time:'14:00'},{staffId:'b'}])assert.equal(requiresStartedReset(b,{...b,...patch}),true);
 assert.equal(requiresStartedReset({...b,lifecycle:'booked'},{...b,date:'2026-10-26'}),false);
});
test('busca ignora acentos e horários de eventos sempre usam Brasília',()=>{
 assert.equal(foldSearch('JOÃO ÇÁSSIA'),foldSearch('joao cassia'));
 assert.match(formatBrasiliaTimestamp('2026-10-26T02:30:00Z'),/25\/10\/2026.*23:30/);
 assert.equal(formatBrasiliaTimestamp('inválida'),'Data não informada');
});
