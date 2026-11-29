import test from 'node:test';
import assert from 'node:assert/strict';
import {privacySelection,canAnonymize,anonymizeSelectedStatement} from '../lib/privacy-policy.mjs';
import {DatabaseSync} from 'node:sqlite';
test('seleção limita20 IDs únicos e versões inteiras, sem aceitar identificadores livres',()=>{
 assert.deepEqual(privacySelection([{id:'booking-123',version:2}]),[{id:'booking-123',version:2}]);
 for(const value of [[],[{id:'bad',version:1}],[{id:'booking-123',version:0}],[{id:'booking-123',version:1},{id:'booking-123',version:2}],Array.from({length:21},(_,i)=>({id:'booking-'+i,version:1}))])assert.equal(privacySelection(value),null);
});
test('somente registros encerrados permitem anonimização',()=>{
 assert.equal(canAnonymize({status:'scheduled',lifecycle:'ongoing'}),false);
 for(const row of [{status:'cancelled',lifecycle:'booked'},{status:'paid',lifecycle:'booked'},{status:'scheduled',lifecycle:'completed'},{status:'scheduled',lifecycle:'no_show'}])assert.equal(canAnonymize(row),true);
});
test('remoção de dados pessoais preserva contabilidade e verifica versão',()=>{
 const db=new DatabaseSync(':memory:');try{db.exec("CREATE TABLE appointments(id TEXT,owner TEXT,client TEXT,description TEXT,contact TEXT,guardian TEXT,cancel_reason TEXT,price_cents INTEGER,date TEXT,time TEXT,status TEXT,lifecycle TEXT,version INTEGER); INSERT INTO appointments VALUES('booking-123','salon-one','Nome privado','Serviço privado','Contato','Responsável','Motivo',5000,'2026-10-25','10:00','scheduled','completed',2)");
  const sql=anonymizeSelectedStatement();assert.equal(db.prepare(sql).run('booking-123','salon-one',1).changes,0);assert.equal(db.prepare(sql).run('booking-123','salon-one',2).changes,1);
  const row=db.prepare('SELECT * FROM appointments').get();assert.equal(row.client,'Cliente anonimizado');assert.equal(row.description,'Serviço anonimizado');assert.equal(row.contact,'');assert.equal(row.guardian,'');assert.equal(row.cancel_reason,'');assert.equal(row.price_cents,5000);assert.equal(row.date,'2026-10-25');assert.equal(row.version,3);
 }finally{db.close();}
});
