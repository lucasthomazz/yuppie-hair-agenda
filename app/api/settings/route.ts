import { context, body, reply, fail, requireAdmin, executeAudited, auditStatement } from '../../../lib/server';
import { settings, validateHours, today } from '../../../lib/operations';
import { minutes, validDate } from '../../../lib/domain.mjs';
import { HttpError } from '../../../lib/security';
export async function GET(request: Request) { try {
    const c = await context(request);
    requireAdmin(c);
    const members = await c.db.prepare('SELECT user_id AS userId,role,staff_id AS staffId,joined_at AS joinedAt FROM salon_members WHERE salon_id=?').bind(c.owner).all();
    const url=new URL(request.url);
    const blocksFrom=url.searchParams.get('blocksFrom')||today();
    const defaultEnd=new Date(blocksFrom+'T12:00:00Z');defaultEnd.setUTCDate(defaultEnd.getUTCDate()+366);
    const blocksTo=url.searchParams.get('blocksTo')||(Number.isFinite(defaultEnd.getTime())?defaultEnd.toISOString().slice(0,10):'');
    const blocksPage=Number(url.searchParams.get('blocksPage')||0);
    if(!validDate(blocksFrom)||!validDate(blocksTo)||blocksFrom>blocksTo||(Date.parse(blocksTo)-Date.parse(blocksFrom))/86400000>366||!Number.isInteger(blocksPage)||blocksPage<0||blocksPage>10000)throw new HttpError('Escolha um período válido de até um ano e uma página de ausências válida.');
    const blocks=await c.db.prepare('SELECT id,staff_id AS staffId,date,start,end,reason FROM schedule_blocks WHERE salon_id=? AND date BETWEEN ? AND ? ORDER BY date,start,id LIMIT 101 OFFSET ?').bind(c.owner,blocksFrom,blocksTo,blocksPage*100).all();
    return reply({settings:await settings(c.db,c.owner),members:members.results,actor:c.actor,blocks:blocks.results.slice(0,100),blocksHasMore:blocks.results.length>100,blocksPage,blocksFrom,blocksTo});
}
catch (e) {
    return fail(e);
} }
export async function POST(request: Request) {
    try {
        const c = await context(request);
        requireAdmin(c);
        const b = await body(request);
        if (b.action === 'hours'||b.action==='previewHours') {
            if (!validateHours(b.settings) || !b.settings.staff || typeof b.settings.staff !== 'object' || Array.isArray(b.settings.staff) || Object.values(b.settings.staff).some(h => !validateHours(h as Parameters<typeof validateHours>[0])))
                throw new HttpError('Revise dias, expediente e intervalo.');
            const preview=await hoursConflicts(c,b.settings);
            if(b.action==='previewHours')return reply(preview);
            if(preview.conflictCount&&b.confirmConflicts!==true)return reply({error:'Há atendimentos futuros fora do novo expediente. Confira e confirme para salvar sem cancelar as reservas.',code:'HOURS_CONFLICTS',...preview},409);
            await executeAudited(c,c.db.prepare('INSERT INTO salon_settings(salon_id,settings) VALUES(?,?) ON CONFLICT(salon_id) DO UPDATE SET settings=excluded.settings').bind(c.owner, JSON.stringify(b.settings)),'hours',null);
        }
        else if (b.action === 'block') {
            const start = minutes(b.time), end = minutes(b.endTime);
            if (!validDate(b.date) || start === null || end === null || start >= end || typeof b.reason !== 'string' || !b.reason.trim())
                throw new HttpError('Informe data, início, fim e motivo da ausência.');
            if (b.staffId && !await c.db.prepare('SELECT id FROM staff WHERE id=? AND owner=? AND active=1').bind(b.staffId, c.owner).first())
                throw new HttpError('Profissional inválido.');
            const conflict = await c.db.prepare("SELECT id FROM appointments WHERE owner=? AND date=? AND (? IS NULL OR staff_id=?) AND status<>'cancelled' AND lifecycle NOT IN ('no_show','completed') AND start<? AND end>?").bind(c.owner, b.date, b.staffId || null, b.staffId || null, end, start).first();
            if (conflict)
                throw new HttpError('Remarque os atendimentos desse período antes de bloquear.', 409);
            const inserted = await executeAudited(c,c.db.prepare("INSERT INTO schedule_blocks(id,salon_id,staff_id,date,start,end,reason) SELECT ?,?,?,?,?,?,? WHERE NOT EXISTS(SELECT 1 FROM appointments WHERE owner=? AND date=? AND (? IS NULL OR staff_id=?) AND status<>'cancelled' AND lifecycle NOT IN ('no_show','completed') AND start<? AND end>?)").bind(crypto.randomUUID(), c.owner, b.staffId || null, b.date, start, end, b.reason.trim().slice(0, 200), c.owner, b.date, b.staffId || null, b.staffId || null, end, start),'block',null);
            if (!inserted.meta.changes)
                throw new HttpError('Há um atendimento nesse horário. Remarque antes de bloquear.', 409);
        }
        else if (b.action === 'unblock') {
            if(typeof b.id!=='string'||!/^[-a-zA-Z0-9_]{8,80}$/.test(b.id))throw new HttpError('Selecione uma ausência válida.');
            await executeAudited(c,c.db.prepare('DELETE FROM schedule_blocks WHERE id=? AND salon_id=?').bind(b.id, c.owner),'unblock',null);
        }
        else if (b.action === 'removeMember') {
            if(typeof b.userId!=='string'||!b.userId||b.userId.length>160)throw new HttpError('Selecione um membro válido.');
            if (b.userId === c.actor)
                throw new HttpError('Você não pode remover seu próprio acesso.');
            const member = await c.db.prepare('SELECT role FROM salon_members WHERE user_id=? AND salon_id=?').bind(b.userId, c.owner).first<{
                role: string;
            }>();
            if (member?.role === 'owner')
                throw new HttpError('O responsável pelo salão não pode ser removido.');
            await c.db.batch([c.db.prepare('DELETE FROM salon_members WHERE user_id=? AND salon_id=?').bind(b.userId, c.owner), c.db.prepare('DELETE FROM management_sessions WHERE user_id=? AND salon_id=?').bind(b.userId, c.owner),auditStatement(c,'removeMember',null)]);
        }
        else
            throw new HttpError('Ação inválida.');
        return reply({ ok: true });
    }
    catch (e) {
        return fail(e);
    }
}

async function hoursConflicts(c:Awaited<ReturnType<typeof context>>,next:unknown){
    const json=JSON.stringify(next);
    const minute=(field:string)=>`(CAST(substr(json_extract(hours,'$.${field}'),1,2) AS INTEGER)*60+CAST(substr(json_extract(hours,'$.${field}'),4,2) AS INTEGER))`;
    const result=await c.db.prepare(`WITH candidates AS (
        SELECT a.id,a.date,a.time,a.client,a.staff_id AS staffId,a.staff_name AS staffName,a.start,a.end,
        COALESCE((SELECT value FROM json_each(?, '$.staff') WHERE key=a.staff_id),?) AS hours
        FROM appointments a WHERE a.owner=? AND a.date>=? AND a.status='scheduled' AND a.lifecycle NOT IN ('completed','no_show')
    ), conflicts AS (
        SELECT id,date,time,client,staffId,staffName FROM candidates
        WHERE NOT EXISTS(SELECT 1 FROM json_each(hours,'$.days') WHERE value=CAST(strftime('%w',date) AS INTEGER))
        OR start<${minute('open')} OR end>${minute('close')}
        OR (COALESCE(json_extract(hours,'$.breakStart'),'')<>'' AND COALESCE(json_extract(hours,'$.breakEnd'),'')<>'' AND start<${minute('breakEnd')} AND end>${minute('breakStart')})
    ) SELECT *,COUNT(*) OVER() AS total FROM conflicts ORDER BY date,time,id LIMIT 100`).bind(json,json,c.owner,today()).all<{id:string;date:string;time:string;client:string;staffId:string;staffName:string;total:number}>();
    return {conflicts:result.results.map(row=>({id:row.id,date:row.date,time:row.time,client:row.client,staffId:row.staffId,staffName:row.staffName})),conflictCount:result.results[0]?.total||0,requiresConfirmation:result.results.length>0};
}
