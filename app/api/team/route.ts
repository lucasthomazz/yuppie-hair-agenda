import {joinMembershipSql,consumeInviteSql} from '../../../lib/team-statements.mjs';
import { context, body, reply, fail, requireAdmin, executeAudited, auditStatement } from '../../../lib/server';
import { randomToken, hash, HttpError, rateLimit } from '../../../lib/security';
export async function GET(request:Request){try{
    const c=await context(request);requireAdmin(c);
    const invites=await c.db.prepare('SELECT hash AS id,role,staff_id AS staffId,expires_at AS expiresAt FROM team_invites WHERE salon_id=? AND used_by IS NULL AND expires_at>? ORDER BY expires_at DESC LIMIT 250').bind(c.owner,Date.now()).all();
    return reply({invites:invites.results});
}catch(e){return fail(e);}}
export async function POST(request: Request) { try {
    const c = await context(request);
    const b = await body(request);
    if(b.action==='revoke'){
        requireAdmin(c);
        if(typeof b.id!=='string'||!/^[a-f0-9]{64}$/.test(b.id))throw new HttpError('Selecione um convite válido.');
        await executeAudited(c,c.db.prepare('DELETE FROM team_invites WHERE hash=? AND salon_id=? AND used_by IS NULL').bind(b.id,c.owner),'invite-revoked',null);
        return reply({ok:true});
    }
    if (b.action === 'invite') {
        requireAdmin(c);
        await rateLimit(c.db, 'invite:' + c.actor, 10, 3600000);
        if (!['operator', 'professional'].includes(b.role))
            throw new HttpError('Escolha o tipo de acesso.');
        if (b.role === 'professional' && (typeof b.staffId!=='string'||!/^[-a-zA-Z0-9_]{8,80}$/.test(b.staffId)||!await c.db.prepare('SELECT id FROM staff WHERE id=? AND owner=? AND active=1').bind(b.staffId, c.owner).first()))
            throw new HttpError('Selecione o profissional.');
        const token = randomToken();
        await executeAudited(c,c.db.prepare('INSERT INTO team_invites(hash,salon_id,role,staff_id,expires_at) VALUES(?,?,?,?,?)').bind(await hash(token), c.owner, b.role, b.role === 'professional' ? b.staffId : null, Date.now() + 86400000),'invite-created',null);
        return reply({ code: token, expiresHours: 24 });
    }
    if (b.action === 'join') {
        await rateLimit(c.db, 'join:' + c.actor, 5, 900000);
        if (typeof b.code !== 'string' || !/^[a-f0-9]{64}$/.test(b.code))
            throw new HttpError('Convite inválido ou expirado.');
        const token = await hash(b.code);
        const invite = await c.db.prepare('SELECT salon_id,role,staff_id FROM team_invites WHERE hash=? AND used_by IS NULL AND expires_at>?').bind(token, Date.now()).first<{
            salon_id: string;
            role: string;
            staff_id: string | null;
        }>();
        if (!invite)
            throw new HttpError('Convite inválido ou expirado.');
        if(invite.role==='professional'&&!await c.db.prepare('SELECT id FROM staff WHERE id=? AND owner=? AND active=1').bind(invite.staff_id,invite.salon_id).first())throw new HttpError('Este convite precisa ser refeito pelo responsável: o profissional está inativo.');
        const own = await c.db.prepare('SELECT id FROM appointments WHERE owner=? UNION SELECT id FROM staff WHERE owner=? LIMIT 1').bind(c.actor, c.actor).first();
        if (own || c.owner !== c.actor)
            throw new HttpError('Use uma conta sem registros próprios e sem outro salão para aceitar o convite.');
        const now=Date.now();
        const r=await c.db.batch([
            c.db.prepare(joinMembershipSql).bind(invite.salon_id,invite.role,invite.staff_id,c.actor,c.actor,c.actor,c.actor,token,now,invite.salon_id,invite.role,invite.staff_id,invite.staff_id,invite.staff_id,invite.salon_id),
            c.db.prepare(consumeInviteSql).bind(c.actor,token,now),
            auditStatement({...c,owner:invite.salon_id},'member-joined',null,'',true),
            c.db.prepare('DELETE FROM management_sessions WHERE user_id=? AND EXISTS(SELECT 1 FROM team_invites WHERE hash=? AND used_by=?)').bind(c.actor,token,c.actor)
        ]);
        if(!r[0].meta.changes||!r[1].meta.changes)throw new HttpError('Sua conta ou o convite mudou. Atualize e confira se a conta continua sem registros e sem outro salão.',409);
        return reply({ ok: true });
    }
    throw new HttpError('Ação inválida.');
}
catch (e) {
    return fail(e);
} }
