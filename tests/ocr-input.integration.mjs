import test from 'node:test';
import assert from 'node:assert/strict';
test('OCR devolve validação para JSON null sem erro interno',async()=>{
 const response=await fetch('http://127.0.0.1:5173/api/ocr',{method:'POST',headers:{cookie:'__sites_local_auth=1','Content-Type':'application/json'},body:'null'});
 assert.equal(response.status,400);const body=await response.json();assert.equal(body.code,'VALIDATION');assert.equal(body.errorId,undefined);
});
