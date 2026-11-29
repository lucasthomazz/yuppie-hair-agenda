import assert from 'node:assert/strict';
let cookies = '__sites_local_auth=1';
async function api(path, method = 'GET', value) {
    const response = await fetch('http://127.0.0.1:5173/api/' + path, {
        method, headers: { cookie: cookies, 'Content-Type': 'application/json' },
        body: value === undefined ? undefined : JSON.stringify(value),
    });
    for (const header of response.headers.getSetCookie()) {
        const pair = header.split(';')[0];
        cookies = cookies.split('; ').filter(value => value.split('=')[0] !== pair.split('=')[0]).concat(pair).join('; ');
    }
    return { status: response.status, body: await response.json(), headers: response.headers };
}
const clock = await api('clock');
assert.equal(clock.status, 200); assert.equal(clock.body.timeZone, 'America/Sao_Paulo');
assert.match(clock.headers.get('cache-control'), /no-store/);
assert.ok(Math.abs(Date.parse(clock.body.now) - Date.now()) < 5000);
const date = new Intl.DateTimeFormat('en-CA', { timeZone:'America/Sao_Paulo',year:'numeric',month:'2-digit',day:'2-digit' }).format(new Date(clock.body.now));
assert.equal((await api('management','POST',{pin:'482619'})).status,200);
async function create(label) {
    const staffId=crypto.randomUUID(), id=crypto.randomUUID();
    assert.equal((await api('catalog','POST',{kind:'staff',id:staffId,name:'TESTE — Relógio '+label,specialty:'Local',color:'#50148c'})).status,200);
    assert.equal((await api('appointments','POST',{id,date,time:'00:00',duration:5,client:'TESTE — '+label,description:'Relógio local',staffId,priceCents:5000,override:true})).status,201);
    return {id,staffId};
}
const state=(id,version,state)=>api('appointments','PATCH',{id,version,action:'state',state});
const unpaid=await create('Pendente');
assert.equal((await state(unpaid.id,1,'completed')).status,409);
const paid=await create('Total recebido');
assert.equal((await api('appointments','PATCH',{id:paid.id,version:1,action:'pay',payment:'pix',amountCents:5000,paymentId:crypto.randomUUID()})).status,200);
assert.equal((await state(paid.id,2,'completed')).status,200);
const delayed=await create('Atrasado');
assert.equal((await state(delayed.id,1,'delayed')).status,200);
assert.equal((await state(delayed.id,2,'completed')).status,400);
const exported=await api('backup?from='+date+'&to='+date);
assert.equal(exported.status,200);
assert.ok(exported.body.appointments.some(row=>row.id===delayed.id&&row.lifecycle==='delayed'));
assert.equal((await api('backup','POST',{action:'preview',backup:exported.body})).status,200);
await api('management','DELETE',{});
let agenda=await api(`data?from=${date}&to=${date}&date=${date}`);
assert.ok(agenda.body.appointments.some(row=>row.id===delayed.id&&row.lifecycle==='delayed'));
assert.equal((await state(delayed.id,2,'ongoing')).status,200);
assert.equal((await state(delayed.id,3,'completed')).status,409);
const absent=await create('Não compareceu').catch(()=>null);
assert.equal(absent,null); // Operator cannot create staff after management was locked.
assert.equal((await api('management','POST',{pin:'482619'})).status,200);
const noShow=await create('Falta');
assert.equal((await state(noShow.id,1,'no_show')).status,200);
agenda=await api(`data?from=${date}&to=${date}&date=${date}`);
assert.ok(!agenda.body.appointments.some(row=>row.id===noShow.id));
console.log('PASS: relógio sem cache, conclusão por horário com pagamento total, atraso, chegada, falta, backup e permissões. Somente dados locais.');
