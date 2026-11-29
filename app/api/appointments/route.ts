import { brasiliaMinute, canFinishService } from '../../../lib/schedule-state.mjs';
import { context, reply, fail, body, requireAdmin, executeAudited, auditStatement } from '../../../lib/server';
import { validateBooking, minutes } from '../../../lib/domain.mjs';
import type { BookingInput } from '../../../lib/domain.mjs';
import { checkAvailability, received } from '../../../lib/operations';
import { HttpError, rateLimit } from '../../../lib/security';
import { editedLifecycle, bookingAuditNote } from '../../../lib/booking-policy.mjs';
export async function POST(request: Request) { try {
    const c = await context(request);
    await rateLimit(c.db,'appointments:'+c.actor,600,60000);
    await rateLimit(c.db,'appointments-salon:'+c.owner,1800,60000);
    const b = await body(request);
    const error = validateBooking(b);
    if (error)
        throw new HttpError(error);
    if (c.staffScope && c.staffScope !== b.staffId)
        throw new HttpError('Você só pode agendar para seu profissional.', 403);
    const existing = await c.db.prepare('SELECT * FROM appointments WHERE id=? AND owner=?').bind(b.id, c.owner).first();
    if (existing) { assertSameBooking(existing,b);return reply({ok:true,id:b.id}); }
    await checkAvailability(c, b);
    const professional = await c.db.prepare('SELECT name FROM staff WHERE id=? AND owner=? AND active=1').bind(b.staffId, c.owner).first<{
        name: string;
    }>();
    if (!professional)
        throw new HttpError('Selecione um profissional ativo.');
    const start = minutes(b.time)!, end = start + b.duration;
    const result = await executeAudited(c,c.db.prepare("INSERT INTO appointments(id,owner,date,time,start,end,duration,description,client,staff_id,staff_name,price_cents,status,created_at,version,lifecycle,contact,guardian) SELECT ?,?,?,?,?,?,?,?,?,?,?,?,'scheduled',?,1,'booked',?,? WHERE NOT EXISTS(SELECT 1 FROM appointments WHERE owner=? AND date=? AND staff_id=? AND status<>'cancelled' AND lifecycle<>'no_show' AND start<? AND end>?) AND NOT EXISTS(SELECT 1 FROM schedule_blocks WHERE salon_id=? AND date=? AND (staff_id IS NULL OR staff_id=?) AND start<? AND end>?) AND EXISTS(SELECT 1 FROM staff WHERE id=? AND owner=? AND active=1) ON CONFLICT(id) DO NOTHING").bind(b.id, c.owner, b.date, b.time, start, end, b.duration, b.description.trim(), b.client.trim(), b.staffId, professional.name, b.priceCents, new Date().toISOString(), String(b.contact || '').slice(0, 30), String(b.guardian || '').slice(0, 100), c.owner, b.date, b.staffId, end, start, c.owner, b.date, b.staffId, end, start,b.staffId,c.owner),'created',b.id);
    if (!result.meta.changes) { const concurrent=await c.db.prepare('SELECT * FROM appointments WHERE id=? AND owner=?').bind(b.id,c.owner).first();if(concurrent){assertSameBooking(concurrent,b);return reply({ok:true,id:b.id});}throw new HttpError('Este profissional já tem um atendimento nesse horário. Escolha outro horário.',409); }
    return reply({ ok: true, id: b.id }, 201);
}
catch (e) {
    return fail(e);
} }
export async function PATCH(request: Request) {
    try {
        const c = await context(request);
    await rateLimit(c.db,'appointments:'+c.actor,600,60000);
    await rateLimit(c.db,'appointments-salon:'+c.owner,1800,60000);
        const b = await body(request);
        if (!Number.isInteger(b.version) || typeof b.id !== 'string')
            throw new HttpError('Atualize a agenda e tente novamente.');
        const row = await c.db.prepare('SELECT * FROM appointments WHERE id=? AND owner=?').bind(b.id, c.owner).first<{
            staff_id: string;
            status: string;
            lifecycle: string;
            price_cents: number;
            version: number;
            date: string;
            time: string;
            duration: number;
        }>();
        if (!row || c.staffScope && row.staff_id !== c.staffScope)
            throw new HttpError('Atendimento não encontrado.', 404);
        if (b.action === 'pay' || b.action === 'refund') {
            if (b.action === 'refund') requireAdmin(c);
            const method = b.payment;
            const amount = b.amountCents;
            const paymentId = b.paymentId;
            if (!['debit', 'credit', 'cash', 'pix'].includes(method) || !Number.isInteger(amount) || amount <= 0 || !/^[-a-zA-Z0-9_]{8,80}$/.test(paymentId || ''))
                throw new HttpError('Informe valor e forma de pagamento válidos.');
            const old = await c.db.prepare('SELECT appointment_id,amount,method FROM payment_records WHERE id=? AND salon_id=?').bind(paymentId, c.owner).first<{
                appointment_id: string;
                amount: number;
                method: string;
            }>();
            if (b.action === 'refund' && (typeof b.note !== 'string' || !b.note.trim()))
                throw new HttpError('Informe o motivo do estorno.');
            const signed = b.action === 'refund' ? -amount : amount;
            if (old) {
                if (old.appointment_id !== b.id || old.amount !== signed || old.method !== method)
                    throw new HttpError('Identificador de pagamento já utilizado.', 409);
                return reply({ ok: true });
            }
            if (row.version !== b.version)
                throw new HttpError('Este atendimento mudou. Atualize a agenda.', 409);
            const balance = await received(c.db, b.id, c.owner);
            if (signed > 0 && (row.status === 'cancelled' || balance + amount > row.price_cents) || signed < 0 && amount > balance)
                throw new HttpError('O valor excede o saldo permitido.');
            const results = await c.db.batch([c.db.prepare('INSERT INTO payment_records(id,salon_id,appointment_id,amount,method,created_at,actor,note) SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM appointments WHERE id=? AND owner=? AND version=?)').bind(paymentId, c.owner, b.id, signed, method, new Date().toISOString(), c.actor, String(b.note || '').slice(0, 300), b.id, c.owner, b.version), c.db.prepare('UPDATE appointments SET version=version+1 WHERE id=? AND owner=? AND version=? AND EXISTS(SELECT 1 FROM payment_records WHERE id=? AND salon_id=?)').bind(b.id, c.owner, b.version, paymentId, c.owner),auditStatement(c,b.action,b.id,String(b.note||''),true)]);
            if (!results[0].meta.changes)
                throw new HttpError('Este atendimento mudou. Atualize a agenda.', 409);
            return reply({ ok: true });
        }
        if (row.version !== b.version)
            throw new HttpError('Este atendimento já foi alterado. Atualize a agenda.', 409);
        let statement: D1PreparedStatement;
        let auditNote=String(b.reason||b.state||'');
        if (b.action === 'cancel') {
            if (row.status === 'cancelled')
                return reply({ ok: true });
            if (row.status === 'paid' || row.lifecycle === 'completed')
                throw new HttpError('Atendimento concluído não pode ser cancelado. Registre um estorno, se necessário.');
            statement = c.db.prepare("UPDATE appointments SET status='cancelled',cancel_reason=?,closed_at=?,version=version+1 WHERE id=? AND owner=? AND version=?").bind(String(b.reason || '').slice(0, 300), new Date().toISOString(), b.id, c.owner, b.version);
        }
        else if (b.action === 'restore') {
            requireAdmin(c);
            if (row.status !== 'cancelled' && row.lifecycle !== 'no_show')
                throw new HttpError('Somente cancelamentos e faltas podem ser recuperados.');
            const original = await c.db.prepare('SELECT date,time,duration,staff_id AS staffId FROM appointments WHERE id=? AND owner=?').bind(b.id, c.owner).first<{
                date: string;
                time: string;
                duration: number;
                staffId: string;
            }>();
            if (!original)
                throw new HttpError('Atendimento não encontrado.', 404);
            const active = await c.db.prepare('SELECT id FROM staff WHERE id=? AND owner=? AND active=1').bind(original.staffId, c.owner).first();
            if (!active)
                throw new HttpError('O profissional está arquivado. Reative-o antes de recuperar este agendamento.');
            await checkAvailability(c, { ...original, override: Boolean(b.override) });
            const start = minutes(original.time)!;
            statement = c.db.prepare("UPDATE appointments SET status='scheduled',lifecycle='booked',closed_at=NULL,cancel_reason='',version=version+1 WHERE id=? AND owner=? AND version=? AND NOT EXISTS(SELECT 1 FROM appointments WHERE owner=? AND id<>? AND date=? AND staff_id=? AND status<>'cancelled' AND lifecycle<>'no_show' AND start<? AND end>?) AND NOT EXISTS(SELECT 1 FROM schedule_blocks WHERE salon_id=? AND date=? AND (staff_id IS NULL OR staff_id=?) AND start<? AND end>?) AND EXISTS(SELECT 1 FROM staff WHERE id=? AND owner=? AND active=1)").bind(b.id, c.owner, b.version, c.owner, b.id, original.date, original.staffId, start + original.duration, start,c.owner,original.date,original.staffId,start+original.duration,start,original.staffId,c.owner);
        }
        else if (b.action === 'state') {
            const transitions: Record<string, string[]> = { booked: ['confirmed', 'ongoing', 'delayed', 'no_show', 'completed'], confirmed: ['ongoing', 'delayed', 'no_show', 'completed'], delayed: ['confirmed', 'ongoing', 'no_show'], ongoing: ['completed'], completed: [], no_show: [] };
            if (row.status === 'cancelled' || row.status === 'paid' || !transitions[row.lifecycle]?.includes(b.state))
                throw new HttpError('Mudança de situação não permitida.');
            if (b.state === 'completed' && !canFinishService({ ...row, status: row.status, date: row.date, time: row.time, duration: row.duration }, brasiliaMinute(Date.now())))
                throw new HttpError('Aguarde o horário previsto ou registre o início do atendimento antes de finalizar.', 409);
            if (b.state === 'completed' && await received(c.db, b.id, c.owner) < row.price_cents)
                throw new HttpError('Registre o recebimento do valor total antes de finalizar o atendimento.', 409, 'PAYMENT_REQUIRED');
            statement = c.db.prepare('UPDATE appointments SET lifecycle=?,closed_at=?,version=version+1 WHERE id=? AND owner=? AND version=?').bind(b.state, ['completed', 'no_show'].includes(b.state) ? new Date().toISOString() : null, b.id, c.owner, b.version);
        }
        else if (b.action === 'edit') {
            if (row.status !== 'scheduled' || ['completed', 'no_show'].includes(row.lifecycle))
                throw new HttpError('Este atendimento está encerrado.');
            const error = validateBooking(b);
            if (error)
                throw new HttpError(error);
            if (c.staffScope && b.staffId !== c.staffScope)
                throw new HttpError('Profissional não autorizado.', 403);
            if (b.priceCents < await received(c.db, b.id, c.owner))
                throw new HttpError('O valor do serviço não pode ser menor que o já recebido. Registre o estorno primeiro.');
            await checkAvailability(c, b);
            const professional = await c.db.prepare('SELECT name FROM staff WHERE id=? AND owner=? AND active=1').bind(b.staffId, c.owner).first<{
                name: string;
            }>();
            if (!professional)
                throw new HttpError('Selecione um profissional ativo.');
            const nextState=editedLifecycle(row,b);
            if(nextState.confirmationRequired)throw new HttpError('Este atendimento já foi iniciado. Confirme a remarcação para voltar a Agendado, preservando os pagamentos.',409,'START_RESET_REQUIRED');
            auditNote=bookingAuditNote(row,b,nextState.lifecycle);
            const start = minutes(b.time)!, end = start + b.duration;
            statement = c.db.prepare("UPDATE appointments SET date=?,time=?,start=?,end=?,duration=?,description=?,client=?,staff_id=?,staff_name=?,price_cents=?,contact=?,guardian=?,lifecycle=?,version=version+1 WHERE id=? AND owner=? AND status='scheduled' AND version=? AND NOT EXISTS(SELECT 1 FROM appointments WHERE owner=? AND id<>? AND date=? AND staff_id=? AND status<>'cancelled' AND lifecycle<>'no_show' AND start<? AND end>?) AND NOT EXISTS(SELECT 1 FROM schedule_blocks WHERE salon_id=? AND date=? AND (staff_id IS NULL OR staff_id=?) AND start<? AND end>?) AND EXISTS(SELECT 1 FROM staff WHERE id=? AND owner=? AND active=1)").bind(b.date, b.time, start, end, b.duration, b.description.trim(), b.client.trim(), b.staffId, professional.name, b.priceCents, String(b.contact || '').slice(0, 30), String(b.guardian || '').slice(0, 100),nextState.lifecycle, b.id, c.owner, b.version, c.owner, b.id, b.date, b.staffId, end, start, c.owner, b.date, b.staffId, end, start,b.staffId,c.owner);
        }
        else
            throw new HttpError('Ação inválida.');
        const result=await executeAudited(c,statement,b.action,b.id,auditNote);
        if (!result.meta.changes)
            throw new HttpError('Horário ocupado ou atendimento alterado. Atualize a agenda.', 409);
        return reply({ ok: true });
    }
    catch (e) {
        return fail(e);
    }
}

function assertSameBooking(existing:Record<string,unknown>,b:BookingInput & {contact?:unknown;guardian?:unknown}){const expected={date:b.date,time:b.time,duration:b.duration,description:b.description.trim(),client:b.client.trim(),staff_id:b.staffId,price_cents:b.priceCents,contact:String(b.contact||'').slice(0,30),guardian:String(b.guardian||'').slice(0,100)};if(Object.entries(expected).some(([key,value])=>existing[key]!==value))throw new HttpError('Este identificador já pertence a outro agendamento. Atualize a agenda antes de tentar novamente.',409);}
