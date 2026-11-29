import test from 'node:test';
import assert from 'node:assert/strict';
import {contentSecurityPolicy,secureHeaders} from '../lib/response-security.mjs';
test('CSP permite bootstrap por nonce sem liberar scripts arbitrários e preserva embed autorizado',()=>{
 const policy=contentSecurityPolicy('nonce-test');
 assert.match(policy,/script-src 'self' 'nonce-nonce-test' 'strict-dynamic'/);
 assert.doesNotMatch(policy,/unsafe-eval|script-src[^;]*unsafe-inline/);
 assert.match(policy,/object-src 'none'/);assert.match(policy,/frame-ancestors[^;]*https:\/\/chatgpt.com/);
 assert.notEqual(policy,contentSecurityPolicy('another-nonce'));
});
test('cabeçalhos preservam cache/cookies e protegem sem bloquear câmera da comanda',()=>{
 const headers=secureHeaders({'Cache-Control':'no-store','Set-Cookie':'example=value'},'test-policy');
 assert.equal(headers.get('Cache-Control'),'no-store');assert.equal(headers.get('Set-Cookie'),'example=value');
 assert.equal(headers.get('X-Content-Type-Options'),'nosniff');assert.match(headers.get('Permissions-Policy'),/camera=\(self\)/);
 assert.equal(headers.get('Content-Security-Policy'),'test-policy');assert.equal(secureHeaders({},undefined,false).has('Strict-Transport-Security'),false);
});
