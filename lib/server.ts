import { env } from 'cloudflare:workers';
import { getChatGPTUser } from '../app/chatgpt-auth';
import { HttpError, managementSession, rateLimit } from './security';
export async function context(request: Request, maxBytes = 16384) { const user = await getChatGPTUser(); if (!user)
    throw new HttpError('Entre na sua conta para continuar.', 401); if (request.method !== 'GET') {
    const origin = request.headers.get('origin');
    if ((origin && origin !== new URL(request.url).origin) || request.headers.get('sec-fetch-site') === 'cross-site')
        throw new HttpError('Origem não permitida.', 403);
    if (!request.headers.get('content-type')?.includes('application/json'))
        throw new HttpError('Envie os dados em JSON.');
    if (Number(request.headers.get('content-length') || 0) > maxBytes)
        throw new HttpError('Dados muito grandes.', 413);
} if (!env.DB)
    throw new HttpError('Agenda temporariamente indisponível.', 503); const db = env.DB; await db.prepare("INSERT OR IGNORE INTO salon_members(user_id,salon_id,role,joined_at) VALUES(?,?,'owner',?)").bind(user.userId, user.userId, Date.now()).run(); const member = await db.prepare('SELECT salon_id,role,staff_id FROM salon_members WHERE user_id=?').bind(user.userId).first<{
    salon_id: string;
    role: string;
    staff_id: string | null;
}>(); if (!member)
    throw new HttpError('Acesso não autorizado.', 403); if (member.role === 'professional' && !member.staff_id) throw new HttpError('Peça ao responsável para vincular sua conta a um profissional.', 403); if(!['GET','HEAD'].includes(request.method)&&!['/api/appointments','/api/management','/api/team','/api/ocr','/api/backup','/api/privacy'].includes(new URL(request.url).pathname)){await rateLimit(db,'operations:'+user.userId,600,60000);await rateLimit(db,'operations-salon:'+member.salon_id,1800,60000);} const admin = member.role === 'owner' && await managementSession(db, request, user.userId, member.salon_id); return { db, owner: member.salon_id, actor: user.userId, role: member.role, staffScope: member.role === 'professional' ? member.staff_id : null, admin }; }
export function requireAdmin(c: {
    admin: boolean;
    role: string;
}) { if (c.role !== 'owner') throw new HttpError('Somente o responsável pelo salão pode acessar a gestão.', 403, 'FORBIDDEN'); if (!c.admin)
    throw new HttpError('Desbloqueie a gestão para continuar.', 403, 'MANAGEMENT_REQUIRED'); }
export function reply(value: unknown, status = 200, headers: Record<string, string> = {}) { return Response.json(value, { status, headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin', ...headers } }); }
export function fail(e: unknown) { if (e instanceof Error && e.message.includes('CORE_INTEGRITY:')) return reply({error:'Os dados ou a disponibilidade mudaram. Atualize a agenda e confira o profissional, o horário e os valores.',code:'INTEGRITY_CONFLICT'},409); if (e instanceof HttpError) return reply({ error: e.message, code: e.code }, e.status); const errorId = crypto.randomUUID(); console.error(JSON.stringify({event:'request_failed',errorId,kind:e instanceof Error?e.name:'unknown'})); return reply({ error: 'Não foi possível concluir. Atualize a agenda e tente novamente.', code:'INTERNAL_ERROR', errorId }, 500); }
export async function body(request: Request, max = 16384) { const reader = request.body?.getReader(); if (!reader)
    throw new HttpError('Envie os dados em JSON.'); let text = ''; let size = 0; const decoder = new TextDecoder(); try {
    while (true) {
        const { done, value } = await reader.read();
        if (done)
            break;
        size += value.byteLength;
        if (size > max) {
            await reader.cancel();
            throw new HttpError('Dados muito grandes.', 413);
        }
        text += decoder.decode(value, { stream: true });
    }
}
finally {
    reader.releaseLock();
} text += decoder.decode(); try {
    const value=JSON.parse(text);if(!value||typeof value!=='object'||Array.isArray(value))throw new Error();return value;
}
catch {
    throw new HttpError('Envie os dados em JSON válido.');
} }
export function auditStatement(c: {
    db: D1Database;
    owner: string;
    actor: string;
}, action: string, id: string | null, note = '', conditional = false) { return c.db.prepare('INSERT INTO audit_records(id,salon_id,appointment_id,action,actor,created_at,note) SELECT ?,?,?,?,?,?,?' + (conditional ? ' WHERE changes()>0' : '')).bind(crypto.randomUUID(), c.owner, id, action, c.actor, new Date().toISOString(), note.slice(0, 2000)); }
export async function audit(c: Parameters<typeof auditStatement>[0], action: string, id: string | null, note = '') { await auditStatement(c,action,id,note).run(); }
export async function executeAudited(c: Parameters<typeof auditStatement>[0], statement: D1PreparedStatement, action: string, id: string | null, note = '') { const results = await c.db.batch([statement,auditStatement(c,action,id,note,true)]); return results[0]; }
export async function operationalVersion(db: D1Database, owner: string) { const row=await db.prepare('SELECT version FROM salon_versions WHERE salon_id=?').bind(owner).first<{version:number}>();return row?.version||0; }
