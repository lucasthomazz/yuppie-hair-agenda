import { minutes, validDate } from './domain.mjs';
import { HttpError } from './security';
export type Hours = {
    open: string;
    close: string;
    days: number[];
    breakStart: string;
    breakEnd: string;
};
export type Settings = Hours & {
    staff: Record<string, Hours>;
};
export const defaultSettings: Settings = { open: '09:00', close: '19:00', days: [1, 2, 3, 4, 5, 6], breakStart: '', breakEnd: '', staff: {} };
export const today = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export async function settings(db: D1Database, owner: string): Promise<Settings> { const r = await db.prepare('SELECT settings FROM salon_settings WHERE salon_id=?').bind(owner).first<{
    settings: string;
}>(); return r ? JSON.parse(r.settings) : defaultSettings; }
export function validateHours(h: Hours) { if (!h || !Array.isArray(h.days) || h.days.some(x => !Number.isInteger(x) || x < 0 || x > 6))
    return false; const open = minutes(h.open), close = minutes(h.close); if (open === null || close === null || open >= close)
    return false; if (!h.breakStart && !h.breakEnd)
    return true; const start = minutes(h.breakStart), end = minutes(h.breakEnd); return start !== null && end !== null && start >= open && start < end && end <= close; }
export async function checkAvailability(c: {
    db: D1Database;
    owner: string;
    admin: boolean;
}, b: {
    date: string;
    time: string;
    duration: number;
    staffId: string;
    override?: boolean;
}) { const start = minutes(b.time)!; const end = start + b.duration; const current = today(); const clock = new Intl.DateTimeFormat('pt-BR', { timeZone: 'America/Sao_Paulo', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date()); if (b.date < current || b.date === current && start < minutes(clock)!) {
    if (!(c.admin && b.override))
        throw new HttpError('Este horário já passou. A gestão pode autorizar um registro retroativo.');
} const s = await settings(c.db, c.owner); const h = s.staff[b.staffId] || s; const weekday = new Date(b.date + 'T12:00:00Z').getUTCDay(); const pauseStart = minutes(h.breakStart); const pauseEnd = minutes(h.breakEnd); if (!h.days.includes(weekday) || start < minutes(h.open)! || end > minutes(h.close)! || pauseStart !== null && pauseEnd !== null && start < pauseEnd && end > pauseStart) {
    if (!(c.admin && b.override))
        throw new HttpError('Horário fora da disponibilidade do profissional. Escolha um horário livre.');
} const block = await c.db.prepare('SELECT id FROM schedule_blocks WHERE salon_id=? AND date=? AND (staff_id IS NULL OR staff_id=?) AND start<? AND end>?').bind(c.owner, b.date, b.staffId, end, start).first(); if (block)
    throw new HttpError('Há uma pausa ou ausência nesse horário. Escolha outro horário.', 409); }
export async function received(db: D1Database, id: string, owner: string) { const r = await db.prepare("SELECT a.price_cents,a.status,COALESCE((SELECT SUM(amount) FROM payment_records WHERE appointment_id=a.id AND salon_id=a.owner),0) AS paid FROM appointments a WHERE a.id=? AND a.owner=?").bind(id, owner).first<{
    price_cents: number;
    status: string;
    paid: number;
}>(); return r ? (r.status === 'paid' ? r.price_cents : 0) + r.paid : 0; }
export function dateRange(url: URL) { const start = url.searchParams.get('from') || today(); const end = url.searchParams.get('to') || start; if (!validDate(start) || !validDate(end) || start > end || (Date.parse(end) - Date.parse(start)) / 86400000 > 366)
    throw new HttpError('Escolha um período de até um ano.'); return { start, end }; }
