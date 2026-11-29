import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeRecoveryKey,validNewPin,sessionIsActive} from '../lib/management-policy.mjs';
test('recuperação exige chave aleatória completa, aceita separadores e rejeita dados de conta',()=>{
 const key='ab12'.repeat(16);assert.equal(normalizeRecoveryKey(key.toUpperCase().match(/.{1,8}/g).join('-')),key);
 for(const v of [null,123456,['a'.repeat(64)],'123456','lucas@example.test','a'.repeat(63),'g'.repeat(64)])assert.equal(normalizeRecoveryKey(v),null);
});
test('novo PIN de recuperação exige seis números e confirmação exata',()=>{
 assert.equal(validNewPin('123456','123456'),true);
 for(const args of [['12345','12345'],['123456','654321'],[123456,123456],['abcdef','abcdef']])assert.equal(validNewPin(...args),false);
});
test('atividade não revive sessão expirada nem ultrapassa limite absoluto',()=>{
 const now=10000000,idle=900000,lifetime=3600000;
 assert.equal(sessionIsActive({expires_at:now+1000,last_seen:now-1000},now,idle,lifetime),true);
 assert.equal(sessionIsActive({expires_at:now,last_seen:now},now,idle,lifetime),false);
 assert.equal(sessionIsActive({expires_at:now+1000,last_seen:now-idle},now,idle,lifetime),false);
 assert.equal(sessionIsActive(null,now,idle,lifetime),false);
});
