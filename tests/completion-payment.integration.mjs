import assert from 'node:assert/strict';

const base = 'http://127.0.0.1:5173';
let cookies = '__sites_local_auth=1';
async function api(path, method = 'GET', data) {
    const response = await fetch(base + '/api/' + path, {
        method, headers: { cookie: cookies, 'Content-Type': 'application/json' },
        body: data === undefined ? undefined : JSON.stringify(data),
    });
    for (const header of response.headers.getSetCookie()) {
        const pair = header.split(';')[0];
        cookies = cookies.split('; ').filter(value => value.split('=')[0] !== pair.split('=')[0]).concat(pair).join('; ');
    }
    return { status: response.status, body: await response.json() };
}
// Local Sites mock identity and pre-existing synthetic PIN only. No production requests.
assert.equal((await api('management', 'POST', { pin: '482619' })).status, 200);
const staffId = crypto.randomUUID();
assert.equal((await api('catalog', 'POST', { kind: 'staff', id: staffId, name: 'TESTE — Regra de finalização', specialty: 'Local', color: '#50148c' })).status, 200);
async function booking(time, priceCents = 5000) {
    const id = crypto.randomUUID();
    assert.equal((await api('appointments', 'POST', { id, date: '2094-10-26', time, duration: 30, client: 'TESTE — Finalização', description: 'Teste local', staffId, priceCents, override: true })).status, 201);
    assert.equal((await api('appointments', 'PATCH', { id, version: 1, action: 'state', state: 'ongoing' })).status, 200);
    return id;
}
const complete = (id, version, extra = {}) => api('appointments', 'PATCH', { id, version, action: 'state', state: 'completed', ...extra });
const pay = (id, version, amountCents, extra = {}) => api('appointments', 'PATCH', { id, version, action: 'pay', payment: 'pix', amountCents, paymentId: crypto.randomUUID(), ...extra });
const id = await booking('10:00');
assert.equal((await complete(id, 2)).status, 409, 'Sem recebimento não finaliza');
assert.equal((await complete(id, 2, { payment: 'pix', paidCents: 5000 })).status, 409, 'Valores enviados pelo cliente não substituem registro de pagamento');
assert.equal((await pay(id, 2, 2000)).status, 200);
assert.equal((await complete(id, 3)).status, 409, 'Pagamento parcial não finaliza');
assert.equal((await pay(id, 3, 3000, { payment: 'invalid' })).status, 400);
assert.equal((await pay(id, 3, 3000)).status, 200);
assert.equal((await complete(id, 3)).status, 409, 'Versão anterior ao recebimento não finaliza');
assert.equal((await complete(id, 4)).status, 200, 'Total recebido libera finalização');
const refunded = await booking('11:00');
assert.equal((await pay(refunded, 2, 5000)).status, 200);
assert.equal((await api('appointments', 'PATCH', { id: refunded, version: 3, action: 'refund', payment: 'pix', amountCents: 1000, paymentId: crypto.randomUUID(), note: 'Estorno de teste local' })).status, 200);
assert.equal((await complete(refunded, 4)).status, 409, 'Estorno que reabre saldo bloqueia finalização');
const free = await booking('12:00', 0);
assert.equal((await complete(free, 2)).status, 200, 'Serviço sem cobrança não exige pagamento fictício');
const unlockedPayment = await booking('13:00');
assert.equal((await api('management', 'DELETE')).status, 200);
const anonymous = await fetch(base + '/api/appointments', { method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: unlockedPayment, version: 2, action: 'pay', payment: 'pix', amountCents: 2000, paymentId: crypto.randomUUID() }) });
assert.equal(anonymous.status, 401, 'Pagamento continua exigindo conta autenticada');
assert.equal((await pay(crypto.randomUUID(), 2, 2000)).status, 404, 'Pagamento exige atendimento acessível nesta conta');
assert.equal((await pay(unlockedPayment, 2, 2000)).status, 200, 'Registrar pagamento não exige senha de gestão');
assert.equal((await complete(unlockedPayment, 3)).status, 409, 'Sem gestão, pagamento parcial também não libera finalização');
assert.equal((await api('appointments', 'PATCH', { id: unlockedPayment, version: 3, action: 'refund', payment: 'pix', amountCents: 1000, paymentId: crypto.randomUUID(), note: 'Teste local' })).status, 403, 'Estorno continua protegido pela gestão');
assert.equal((await pay(unlockedPayment, 3, 3001)).status, 400, 'Sem gestão, não pode ultrapassar o saldo');
const receiptId = crypto.randomUUID();
assert.equal((await pay(unlockedPayment, 3, 3000, { paymentId: receiptId })).status, 200);
assert.equal((await pay(unlockedPayment, 3, 3000, { paymentId: receiptId })).status, 200, 'Reenvio não duplica pagamento');
assert.equal((await complete(unlockedPayment, 4)).status, 200, 'Total recebido permite finalizar sem gestão');
assert.equal((await api('management', 'POST', { pin: '482619' })).status, 200);
const data = await api('data?from=2094-10-26&to=2094-10-26&mode=history');
assert.equal(data.body.appointments.find(record => record.id === id)?.lifecycle, 'completed');
console.log('PASS: pagamento sem PIN, estorno protegido, saldo, idempotencia e finalizacao.');
