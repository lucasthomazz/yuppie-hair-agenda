import { context, reply, fail, requireAdmin, audit } from '../../../lib/server';
import { settings, dateRange } from '../../../lib/operations';
import { validDate } from '../../../lib/domain.mjs';
import { HttpError, rateLimit } from '../../../lib/security';
const currentStaffName = "CASE WHEN a.status='scheduled' AND a.lifecycle NOT IN ('completed','no_show') THEN COALESCE((SELECT s.name FROM staff s WHERE s.id=a.staff_id AND s.owner=a.owner),a.staff_name) ELSE a.staff_name END";
const columns = "a.id,a.date,a.time,a.duration,a.description,a.client,a.staff_id AS staffId," + currentStaffName + " AS staffName,a.price_cents AS priceCents,a.status,a.payment,a.created_at AS createdAt,a.closed_at AS closedAt,a.version,a.lifecycle,a.contact,a.guardian,a.cancel_reason AS cancelReason,(CASE WHEN a.status='paid' THEN a.price_cents ELSE 0 END + COALESCE((SELECT SUM(amount) FROM payment_records WHERE appointment_id=a.id AND salon_id=a.owner),0)) AS paidCents";
// SQLite lower() folds ASCII only; fold Portuguese capitals before searching names.
let searchableText = Array.from('ÁÀÂÃÉÊÍÓÔÕÚÜÇ').reduce((sql, letter) => "replace(" + sql + ",'" + letter + "','" + letter.toLocaleLowerCase('pt-BR') + "')", "lower(a.client || ' ' || a.description || ' ' || (" + currentStaffName + ") || ' ' || COALESCE(a.guardian,''))");
for(const [letters,plain] of [['áàâãä','a'],['éèêë','e'],['íìîï','i'],['óòôõö','o'],['úùûü','u'],['ç','c']])for(const letter of letters)searchableText="replace("+searchableText+",'"+letter+"','"+plain+"')";
export async function GET(request: Request) {
    try {
        const c = await context(request);
        const url = new URL(request.url);
        const { start, end } = dateRange(url);
        const history = url.searchParams.get('mode') === 'history';
        const selected = url.searchParams.get('date') || start;
        const dailyHistory = history && start === end && url.searchParams.get('date') === start;
        if (!validDate(selected) || (!history && (selected < start || selected > end)))
            throw new HttpError('Escolha uma data dentro do período da agenda.');
        if (history) requireAdmin(c);
        const requestedStaff = url.searchParams.get('staff') || 'all';
        if (requestedStaff !== 'all' && !/^[a-zA-Z0-9_-]{8,80}$/.test(requestedStaff))
            throw new HttpError('Selecione um profissional válido.');
        if (c.staffScope && requestedStaff !== 'all' && requestedStaff !== c.staffScope)
            throw new HttpError('Você só pode consultar sua agenda.', 403);
        const staffFilter = c.staffScope || (requestedStaff === 'all' ? null : requestedStaff);
        const query = (url.searchParams.get('q') || '').trim().slice(0, 200);
        const state = url.searchParams.get('state') || 'all';
        if (!['all', 'completed', 'cancelled', 'no_show','outstanding'].includes(state))
            throw new HttpError('Selecione uma situação válida.');
        const pageValue = Number(url.searchParams.get('page')) || 0;
        const page = Math.max(0, Math.min(10000, Math.floor(pageValue)));
        const status = history && state==='outstanding' ? "a.status<>'cancelled'" : history ? "(a.status IN ('paid','cancelled') OR a.lifecycle IN ('completed','no_show'))" : (c.admin ? "a.status<>'cancelled' AND a.lifecycle<>'no_show'" : "a.status='scheduled' AND a.lifecycle IN ('booked','confirmed','ongoing','delayed')");
        let filters = '';
        const filterArgs: (string | number)[] = [];
        if (staffFilter) { filters += ' AND a.staff_id=?'; filterArgs.push(staffFilter); }
        if (query) {
            filters += " AND instr(" + searchableText + ",?)>0";
            filterArgs.push(query.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLocaleLowerCase('pt-BR'));
        }
        if (history && state !== 'all') {
            filters += state==='outstanding'?" AND (CASE WHEN a.status='paid' THEN a.price_cents ELSE 0 END + COALESCE((SELECT SUM(amount) FROM payment_records WHERE appointment_id=a.id AND salon_id=a.owner),0))<a.price_cents" : state === 'cancelled' ? " AND a.status='cancelled'" : state === 'completed' ? " AND a.status<>'cancelled' AND (a.lifecycle='completed' OR a.status='paid')" : " AND a.status<>'cancelled' AND a.lifecycle='no_show'";
        }
        const where = 'a.owner=? AND a.date BETWEEN ? AND ? AND ' + status + filters;
        const args = [c.owner, history ? start : selected, history ? end : selected, ...filterArgs];
        const calendarArgs = [c.owner, start, end, ...(staffFilter ? [staffFilter] : [])];
        const [staff, appointments, blocks, totals, calendar] = await c.db.batch<Record<string, unknown>>([
            c.db.prepare('SELECT id,name,specialty,color,active FROM staff WHERE owner=?' + (c.admin ? '' : ' AND active=1') + (c.staffScope ? ' AND id=?' : '') + ' ORDER BY name').bind(c.owner, ...(c.staffScope ? [c.staffScope] : [])),
            c.db.prepare('SELECT ' + columns + ' FROM appointments a WHERE ' + where + ' ORDER BY a.date ' + (history ? 'DESC' : 'ASC') + ',a.time,a.id' + (history && !dailyHistory ? ' LIMIT 101 OFFSET ?' : '')).bind(...args, ...(history && !dailyHistory ? [page * 100] : [])),
            c.db.prepare('SELECT id,staff_id AS staffId,date,start,end,reason FROM schedule_blocks WHERE salon_id=? AND date BETWEEN ? AND ?' + (staffFilter ? ' AND (staff_id IS NULL OR staff_id=?)' : '')).bind(...calendarArgs),
            c.db.prepare("SELECT COUNT(*) AS visibleCount,COALESCE(SUM(CASE WHEN a.status<>'cancelled' AND a.lifecycle NOT IN ('completed','no_show') THEN 1 ELSE 0 END),0) AS pendingCount,COALESCE(SUM(CASE WHEN a.status<>'cancelled' AND a.lifecycle NOT IN ('completed','no_show') THEN a.price_cents ELSE 0 END),0) AS expectedCents FROM appointments a WHERE " + where).bind(...args),
            c.db.prepare("SELECT DISTINCT a.date FROM appointments a WHERE a.owner=? AND a.date BETWEEN ? AND ? AND a.status='scheduled' AND a.lifecycle IN ('booked','confirmed','ongoing','delayed')" + (staffFilter ? ' AND a.staff_id=?' : '') + ' ORDER BY a.date').bind(...calendarArgs)
        ]);
        const rows = (history && !dailyHistory ? appointments.results.slice(0, 100) : appointments.results).map(r => ({ ...r, lifecycle: r.status === 'paid' ? 'completed' : r.lifecycle }));
        let receipts = 0;
        if (c.admin) {
            const r = await c.db.prepare("SELECT COALESCE((SELECT SUM(amount) FROM payment_records WHERE salon_id=? AND date(created_at,'-3 hours') BETWEEN ? AND ?),0)+COALESCE((SELECT SUM(price_cents) FROM appointments WHERE owner=? AND status='paid' AND date(closed_at,'-3 hours') BETWEEN ? AND ?),0) AS total").bind(c.owner, start, end, c.owner, start, end).first<{ total: number }>();
            receipts = r?.total || 0;
        }
        if(history&&!dailyHistory&&page===0){await rateLimit(c.db,'service-report:'+c.actor,60,60000);await audit(c,'service-report-read',null,JSON.stringify({from:start,to:end,state}));}
        const total = totals.results[0] || {};
        return reply({ staff: staff.results, appointments: rows, blocks: blocks.results, settings: await settings(c.db, c.owner), admin: c.admin, role: c.role, receipts, summary: { pendingCount: Number(total.pendingCount || 0), expectedCents: Number(total.expectedCents || 0), visibleCount: Number(total.visibleCount || 0) }, calendarDates: calendar.results.map(r => String(r.date)), hasMore: history && !dailyHistory && appointments.results.length > 100, updatedAt: new Date().toISOString() });
    } catch (e) { return fail(e); }
}
