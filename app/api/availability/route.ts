import { context, reply, fail } from '../../../lib/server';
import { settings } from '../../../lib/operations';
import { validDate } from '../../../lib/domain.mjs';
import { HttpError } from '../../../lib/security';
export async function GET(request: Request) {
    try {
        const c = await context(request);
        const url = new URL(request.url);
        const date = url.searchParams.get('date') || '';
        const professional = url.searchParams.get('staff') || '';
        if (!validDate(date) || !/^[a-zA-Z0-9_-]{8,80}$/.test(professional))
            throw new HttpError('Informe a data e o profissional para consultar horários.');
        if (c.staffScope && c.staffScope !== professional)
            throw new HttpError('Você só pode consultar sua agenda.', 403);
        const active = await c.db.prepare('SELECT id FROM staff WHERE id=? AND owner=? AND active=1').bind(professional, c.owner).first();
        if (!active) throw new HttpError('Selecione um profissional ativo.');
        const [busy, blocks] = await c.db.batch<Record<string, unknown>>([
            c.db.prepare("SELECT id,date,time,duration,staff_id AS staffId FROM appointments WHERE owner=? AND date=? AND staff_id=? AND status<>'cancelled' AND lifecycle<>'no_show' ORDER BY time,id").bind(c.owner, date, professional),
            c.db.prepare('SELECT id,staff_id AS staffId,date,start,end,reason FROM schedule_blocks WHERE salon_id=? AND date=? AND (staff_id IS NULL OR staff_id=?) ORDER BY start,id').bind(c.owner, date, professional)
        ]);
        return reply({ busy: busy.results, blocks: blocks.results, settings: await settings(c.db, c.owner) });
    } catch (e) { return fail(e); }
}
