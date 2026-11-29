import test from 'node:test';import assert from 'node:assert/strict';import {startOfWeek,weekDays,monthDays,shiftMonth} from '../lib/calendar.mjs';
test('semana mantém posições ao selecionar outro dia',()=>{assert.deepEqual(weekDays('2026-10-22'),weekDays('2026-10-23'));assert.equal(startOfWeek('2026-10-22'),'2026-10-19');});
test('virada de mês mantém sete dias ordenados',()=>{assert.deepEqual(weekDays('2026-11-01'),['2026-10-26','2026-10-27','2026-10-28','2026-10-29','2026-10-30','2026-10-31','2026-11-01']);});
test('virada de ano mantém segunda a domingo',()=>{assert.equal(startOfWeek('2027-01-01'),'2026-12-28');assert.equal(weekDays('2027-01-01')[6],'2027-01-03');});
test('ano bissexto preserva 29 de fevereiro',()=>{assert.ok(weekDays('2028-02-29').includes('2028-02-29'));assert.equal(weekDays('2028-02-29').length,7);});

test('mês mantém seis semanas completas começando na segunda',()=>{const dates=monthDays('2026-10');assert.equal(dates.length,42);assert.equal(dates[0],'2026-09-28');assert.equal(dates[41],'2026-11-08');assert.equal(new Set(dates).size,42);});
test('visão mensal inclui fevereiro bissexto e meses adjacentes',()=>{const dates=monthDays('2028-02');assert.ok(dates.includes('2028-02-29'));assert.equal(new Date(dates[0]+'T12:00:00Z').getUTCDay(),1);assert.equal(new Date(dates.at(-1)+'T12:00:00Z').getUTCDay(),0);});
test('navegação mensal atravessa a virada de ano',()=>{assert.equal(shiftMonth('2026-12',1),'2027-01');assert.equal(shiftMonth('2027-01',-1),'2026-12');assert.equal(shiftMonth('2028-02',1),'2028-03');});
