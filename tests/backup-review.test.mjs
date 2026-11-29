import test from 'node:test';
import assert from 'node:assert/strict';
import {backupWarnings,importedAuditEvent,normalizeBackupTimestamp} from '../lib/backup-review.mjs';
const appointment={id:'booking-1',status:'scheduled',lifecycle:'completed',price_cents:5000};
test('restauração normaliza instante e não depende do fuso do computador para timestamp sem zona',()=>{
 assert.equal(normalizeBackupTimestamp('2026-10-25T10:00:00-03:00'),'2026-10-25T13:00:00.000Z');
 assert.equal(normalizeBackupTimestamp('2026-10-25 10:00:00'),'2026-10-25T10:00:00.000Z');
 assert.equal(normalizeBackupTimestamp('2026-10-25 10:00:00 UTC'),'2026-10-25T10:00:00.000Z');
});
test('legado concluído sem quitação gera aviso, estorno posterior preservado',()=>{
 assert.equal(backupWarnings({appointments:[appointment],payments:[],events:[]}).length,1);
 assert.equal(backupWarnings({appointments:[appointment],payments:[{appointment_id:'booking-1',amount:5000}],events:[]}).length,0);
 assert.equal(backupWarnings({appointments:[appointment],payments:[{appointment_id:'booking-1',amount:5000},{appointment_id:'booking-1',amount:-1000}],events:[]}).length,1);
 assert.equal(backupWarnings({appointments:[{...appointment,status:'paid',lifecycle:'booked'}],payments:[{appointment_id:'booking-1',amount:-1000}],events:[]}).length,1);
});
test('evento financeiro sem transação correspondente gera aviso sem inventar pagamento',()=>{
 const data={appointments:[{...appointment,lifecycle:'booked'}],payments:[],events:[{appointment_id:'booking-1',action:'pay'}]};
 assert.equal(backupWarnings(data).length,1);assert.equal(data.payments.length,0);
});
test('proveniência usa importador real, separa evento importado e evita prefixos acumulados',()=>{
 const source={id:'event-123',appointment_id:'booking-1',action:'pay',actor:'ator do arquivo',created_at:'2026-10-25T10:00:00Z',note:'declaração'};
 const event=importedAuditEvent(source,'importador-verificado','2026-10-26T10:00:00Z');
 assert.equal(event.actor,'importador-verificado');assert.equal(event.action,'imported:pay');assert.equal(event.created_at,'2026-10-26T10:00:00Z');
 const note=JSON.parse(event.note);assert.equal(note.sourceActor,source.actor);assert.equal(note.sourceCreatedAt,source.created_at);
 const again=importedAuditEvent(event,'novo-importador','2026-10-27T10:00:00Z');
 assert.equal(again.action,'imported:pay');assert.equal(JSON.parse(again.note).sourceActor,source.actor);assert.ok(again.note.length<=2000);
});
