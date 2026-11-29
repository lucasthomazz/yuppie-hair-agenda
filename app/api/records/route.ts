import { context, reply, fail, requireAdmin } from '../../../lib/server';
import { HttpError } from '../../../lib/security';
export async function GET(request: Request) { try {
    const c = await context(request);
    requireAdmin(c);
    const id = new URL(request.url).searchParams.get('id');
    if (!id)
        throw new HttpError('Selecione o atendimento.');
    const [payments, events] = await c.db.batch([c.db.prepare('SELECT id,amount,method,created_at AS createdAt,note FROM payment_records WHERE appointment_id=? AND salon_id=? ORDER BY created_at DESC').bind(id, c.owner), c.db.prepare('SELECT action,created_at AS createdAt,note,actor FROM audit_records WHERE appointment_id=? AND salon_id=? ORDER BY created_at DESC LIMIT 100').bind(id, c.owner)]);
    return reply({ payments: payments.results, events: events.results });
}
catch (e) {
    return fail(e);
} }
