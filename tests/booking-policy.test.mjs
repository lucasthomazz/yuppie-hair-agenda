import test from 'node:test';
import assert from 'node:assert/strict';
import {editedLifecycle,bookingAuditNote} from '../lib/booking-policy.mjs';
const old={date:'2026-10-25',time:'10:00',staff_id:'staff-123',price_cents:5000,duration:30,lifecycle:'ongoing',version:3};
const draft={date:old.date,time:old.time,staffId:old.staff_id,priceCents:5000,duration:30,client:'Nome privado',description:'Descrição privada'};
test('remarcar iniciado exige confirmação e reinicia o estado, sem alterar recebimentos',()=>{
 for(const change of [{date:'2026-10-26'},{time:'11:00'},{staffId:'staff-456'}]){
  assert.equal(editedLifecycle(old,{...draft,...change}).confirmationRequired,true);
  assert.deepEqual(editedLifecycle(old,{...draft,...change,resetStarted:true}),{lifecycle:'booked',confirmationRequired:false});
 }
});
test('editar texto, valor ou duração mantém início; agendado não pede confirmação',()=>{
 assert.deepEqual(editedLifecycle(old,{...draft,description:'Outro',duration:45}),{lifecycle:'ongoing',confirmationRequired:false});
 assert.deepEqual(editedLifecycle({...old,lifecycle:'booked'},{...draft,date:'2027-01-01'}),{lifecycle:'booked',confirmationRequired:false});
});
test('presença e atraso da reserva anterior não são transferidos ao remarcar',()=>{
 for(const lifecycle of ['confirmed','delayed']){
  assert.deepEqual(editedLifecycle({...old,lifecycle},{...draft,date:'2026-10-26'}),{lifecycle:'booked',confirmationRequired:false});
  assert.deepEqual(editedLifecycle({...old,lifecycle},draft),{lifecycle,confirmationRequired:false});
 }
});
test('auditoria estruturada registra antes/depois sem nome, contato ou serviço',()=>{
 const note=bookingAuditNote(old,{...draft,date:'2026-10-26'},'booked');
 const event=JSON.parse(note);
 assert.equal(event.before.version,3);assert.equal(event.after.version,4);
 assert.equal(event.before.lifecycle,'ongoing');assert.equal(event.after.lifecycle,'booked');
 assert.equal(event.after.date,'2026-10-26');
 assert.ok(note.length<2000);assert.ok(!note.includes('privad'));assert.ok(!('client' in event.after));
});
