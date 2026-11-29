import test from 'node:test';
import assert from 'node:assert/strict';
import { brasiliaMinute, elapsedServerMinute, scheduleState, canFinishService } from '../lib/schedule-state.mjs';

const booking = { date: '2026-10-24', time: '13:00', duration: 30, status: 'scheduled', lifecycle: 'booked' };
const clock = iso => brasiliaMinute(Date.parse(iso));
test('relógio continua pela âncora do servidor, inclusive depois de ficar em segundo plano', () => {
    const epoch = Date.parse('2026-10-24T15:54:59.500Z');
    assert.equal(scheduleState(booking, elapsedServerMinute(epoch, 1000, 1000)), 'booked');
    assert.equal(scheduleState(booking, elapsedServerMinute(epoch, 1000, 1500)), 'soon');
    assert.equal(scheduleState(booking, elapsedServerMinute(epoch, 1000, 301500)), 'ongoing');
    assert.equal(scheduleState(booking, elapsedServerMinute(epoch, 1000, 2101500)), 'awaiting_completion');
});
test('cinco minutos antes, início e término usam Brasília e limites exatos', () => {
    for (const [iso, expected] of [
        ['2026-10-24T15:54:59.999Z','booked'],
        ['2026-10-24T15:55:00Z','soon'],
        ['2026-10-24T15:59:59Z','soon'],
        ['2026-10-24T16:00:00Z','ongoing'],
        ['2026-10-24T16:29:59Z','ongoing'],
        ['2026-10-24T16:30:00Z','awaiting_completion'],
        ['2026-10-25T16:00:00Z','awaiting_completion'],
    ]) assert.equal(scheduleState(booking, clock(iso)), expected, iso);
});
test('confirmação de presença não substitui a situação pelo horário', () => {
    assert.equal(scheduleState({...booking,lifecycle:'confirmed'}, clock('2026-10-24T15:00:00Z')), 'booked');
    assert.equal(scheduleState({...booking,lifecycle:'confirmed'}, clock('2026-10-24T16:05:00Z')), 'ongoing');
});
test('cancelamento, falta, atraso e conclusão têm precedência sobre o relógio', () => {
    const now = clock('2026-10-24T16:10:00Z');
    for (const lifecycle of ['no_show','delayed','completed']) assert.equal(scheduleState({...booking,lifecycle}, now), lifecycle);
    assert.equal(scheduleState({...booking,status:'cancelled'}, now), 'cancelled');
    assert.equal(scheduleState({...booking,status:'paid'}, now), 'completed');
});
test('sem horário sincronizado não inventa estado automático', () => {
    assert.equal(scheduleState(booking, null), 'syncing');
    assert.equal(scheduleState({...booking,lifecycle:'completed'}, null), 'completed');
});
test('início manual antecipado é respeitado; término ainda pede finalização', () => {
    assert.equal(scheduleState({...booking,lifecycle:'ongoing'}, clock('2026-10-24T15:00:00Z')), 'ongoing');
    assert.equal(scheduleState({...booking,lifecycle:'ongoing'}, clock('2026-10-24T16:30:00Z')), 'awaiting_completion');
});
test('virada do dia usa a data de Brasília, inclusive nos cinco minutos anteriores', () => {
    const midnight = {...booking,date:'2026-10-25',time:'00:02'};
    assert.equal(scheduleState(midnight, clock('2026-10-25T02:56:59Z')), 'booked');
    assert.equal(scheduleState(midnight, clock('2026-10-25T02:57:00Z')), 'soon');
    assert.equal(scheduleState(midnight, clock('2026-10-25T03:02:00Z')), 'ongoing');
});
test('só permite concluir depois do início previsto ou manual, sem ignorar atraso', () => {
    assert.equal(canFinishService(booking, clock('2026-10-24T15:59:00Z')), false);
    assert.equal(canFinishService(booking, clock('2026-10-24T16:00:00Z')), true);
    assert.equal(canFinishService({...booking,lifecycle:'ongoing'}, null), true);
    assert.equal(canFinishService({...booking,lifecycle:'delayed'}, clock('2026-10-24T17:00:00Z')), false);
    assert.equal(canFinishService({...booking,status:'cancelled'}, clock('2026-10-24T17:00:00Z')), false);
});
