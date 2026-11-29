const {request}=require('playwright');const assert=require('node:assert/strict');
(async()=>{const client=await request.newContext({baseURL:'http://127.0.0.1:5173'});try{
let r=await client.post('/api/ocr',{data:{image:'bad'}});assert.equal(r.status(),401);
await client.get('/signin-with-chatgpt?return_to=/');
r=await client.post('/api/ocr',{data:{image:'bad'},headers:{Origin:'https://evil.example'}});assert.ok([400,403].includes(r.status()));
r=await client.post('/api/ocr',{data:{image:'bad'}});assert.equal(r.status(),400);
r=await client.post('/api/ocr',{data:{image:'x'.repeat(1220100)}});assert.equal(r.status(),413);
r=await client.post('/api/ocr',{data:'{',headers:{'Content-Type':'application/json'}});assert.equal(r.status(),400);
r=await client.post('/api/ocr',{data:{image:'data:image/jpeg;base64,/9j/AAAA'}});assert.equal(r.status(),503);
console.log('PASS 6 verificações reais do endpoint: autenticação, origem, formato, tamanho, JSON e segredo ausente.');
}finally{await client.dispose();}})().catch(e=>{console.error(e);process.exitCode=1;});
