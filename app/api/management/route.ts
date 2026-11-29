import { env } from 'cloudflare:workers';
import {normalizeRecoveryKey,validNewPin} from '../../../lib/management-policy.mjs';
import { context, body, reply, fail,requireAdmin,auditStatement } from '../../../lib/server';
import { hash, randomToken, cookie, rateLimit, verifyPin,encodePin, HttpError, SESSION_LIFETIME, cookieName,managementSessionKey,SESSION_IDLE } from '../../../lib/security';
export async function GET(request: Request) { try {
    const c = await context(request);
    if(c.role!=='owner')return reply({unlocked:false,configured:true,canSetup:false,idleMinutes:15});
    const stored=await c.db.prepare('SELECT salon_id FROM management_credentials WHERE salon_id=?').bind(c.owner).first();
    const legacy=await hasRecords(c);
    const recovery=await c.db.prepare('SELECT salon_id FROM management_recovery WHERE salon_id=?').bind(c.owner).first();
    return reply({ unlocked: c.admin, configured:Boolean(stored||legacy&&legacyHash()),canSetup:!stored&&!legacy,recoveryConfigured:Boolean(recovery), idleMinutes: 15 });
}
catch (e) {
    return fail(e);
} }
export async function POST(request: Request) { try {
    const c = await context(request);
    if (c.role !== 'owner') throw new HttpError('Somente o responsável pelo salão pode acessar a gestão.', 403, 'FORBIDDEN');
    const b = await body(request);
    if(b.action==='heartbeat'){requireAdmin(c);return reply({ok:true});}
    if(b.action==='recovery-generate')return await generateRecovery(c,request);
    if(b.action==='recovery-reset')return await resetWithRecovery(c,request,b);
    const stored=await c.db.prepare('SELECT pin_hash FROM management_credentials WHERE salon_id=?').bind(c.owner).first<{pin_hash:string}>();
    const legacy=await hasRecords(c);
    let config=stored?.pin_hash||(legacy?legacyHash():undefined);
    const attemptKey = 'pin:' + c.actor;
    await rateLimit(c.db, attemptKey, 5, 15 * 60000);
    if(b.setup===true){
        if(stored||legacy)throw new HttpError('Este salão já está configurado. Entre com o código atual.',409);
        if(typeof b.pin!=='string'||!/^\d{6}$/.test(b.pin)||b.pin!==b.confirmPin)throw new HttpError('Crie e confirme um código de seis números.');
        config=await encodePin(b.pin);
        const created=await c.db.prepare('INSERT INTO management_credentials(salon_id,pin_hash,updated_at) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM staff WHERE owner=?) AND NOT EXISTS(SELECT 1 FROM appointments WHERE owner=?) ON CONFLICT(salon_id) DO NOTHING').bind(c.owner,config,Date.now(),c.owner,c.owner).run();
        if(!created.meta.changes)throw new HttpError('A configuração do salão mudou. Atualize e entre novamente.',409);
    }else{
        if(!config)throw new HttpError(legacy?'O responsável precisa configurar o acesso à gestão.':'Crie o código exclusivo do salão antes de continuar.',409,'SETUP_REQUIRED');
        if(typeof b.pin!=='string'||!await verifyPin(b.pin,config))throw new HttpError('Código incorreto. Tente novamente.',401,'INVALID_PIN');
        await c.db.prepare('INSERT INTO management_credentials(salon_id,pin_hash,updated_at) VALUES(?,?,?) ON CONFLICT(salon_id) DO NOTHING').bind(c.owner,config,Date.now()).run();
    }
    await c.db.prepare('DELETE FROM security_attempts WHERE key=?').bind(attemptKey).run();
    await c.db.batch([c.db.prepare('DELETE FROM management_sessions WHERE user_id=? OR expires_at<?').bind(c.actor,Date.now()),c.db.prepare('DELETE FROM team_invites WHERE expires_at<?').bind(Date.now()),c.db.prepare('DELETE FROM security_attempts WHERE reset_at<?').bind(Date.now())]);
    const token = randomToken();
    const granted=await c.db.prepare("INSERT INTO management_sessions(token_hash,user_id,salon_id,expires_at,last_seen) SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM management_credentials WHERE salon_id=? AND pin_hash=?) AND EXISTS(SELECT 1 FROM salon_members WHERE user_id=? AND salon_id=? AND role='owner')").bind(await hash(token), c.actor, c.owner, Date.now() + SESSION_LIFETIME, Date.now(),c.owner,config,c.actor,c.owner).run();
    if(!granted.meta.changes)throw new HttpError('O acesso mudou. Entre novamente com o código atual.',409);
    return reply({ unlocked: true }, 200, { 'Set-Cookie': cookie(request, token) });
}
catch (e) {
    return fail(e);
} }
async function hasRecords(c:{db:D1Database;owner:string}){return Boolean(await c.db.prepare('SELECT id FROM staff WHERE owner=? UNION ALL SELECT id FROM appointments WHERE owner=? LIMIT 1').bind(c.owner,c.owner).first());}
function legacyHash(){return (env as unknown as {MANAGEMENT_PIN_HASH?:string}).MANAGEMENT_PIN_HASH;}
export async function DELETE(request: Request) { try {
    const c = await context(request);
    const token = request.headers.get('cookie')?.split(';').map(s => s.trim()).find(s => s.startsWith(cookieName(request) + '='))?.split('=')[1];
    if (token)
        await c.db.prepare('DELETE FROM management_sessions WHERE token_hash=? AND user_id=?').bind(await hash(token), c.actor).run();
    return reply({ unlocked: false }, 200, { 'Set-Cookie': cookie(request, '', 0) });
}
catch (e) {
    return fail(e);
} }

export async function PATCH(request:Request){try{
    const c=await context(request);requireAdmin(c);const b=await body(request);
    await rateLimit(c.db,'pin-change:'+c.actor,5,900000);
    const stored=await c.db.prepare('SELECT pin_hash FROM management_credentials WHERE salon_id=?').bind(c.owner).first<{pin_hash:string}>();
    if(!stored||typeof b.currentPin!=='string'||!await verifyPin(b.currentPin,stored.pin_hash))throw new HttpError('O código atual está incorreto.',401,'INVALID_PIN');
    if(!validNewPin(b.newPin,b.confirmPin)||b.newPin===b.currentPin)throw new HttpError('Informe e confirme um novo código de seis números, diferente do atual.');
    const encoded=await encodePin(b.newPin),sessionKey=await managementSessionKey(request),now=Date.now();
    const results=await c.db.batch([
        c.db.prepare('UPDATE management_credentials SET pin_hash=?,updated_at=? WHERE salon_id=? AND pin_hash=? AND EXISTS(SELECT 1 FROM management_sessions WHERE token_hash=? AND user_id=? AND salon_id=? AND expires_at>? AND last_seen>?)').bind(encoded,now,c.owner,stored.pin_hash,sessionKey,c.actor,c.owner,now,now-SESSION_IDLE),
        auditStatement(c,'management-code-changed',null,'',true),
        c.db.prepare('DELETE FROM management_sessions WHERE salon_id=? AND EXISTS(SELECT 1 FROM management_credentials WHERE salon_id=? AND pin_hash=?)').bind(c.owner,c.owner,encoded)
    ]);
    if(!results[0].meta.changes)throw new HttpError('O código foi alterado em outro acesso. Atualize e tente novamente.',409);
    return reply({ok:true},200,{'Set-Cookie':cookie(request,'',0)});
}catch(e){return fail(e);}}

type OwnerContext=Awaited<ReturnType<typeof context>>;
async function generateRecovery(c:OwnerContext,request:Request){
    requireAdmin(c);await rateLimit(c.db,'recovery-generate:'+c.actor,5,3600000);
    const stored=await c.db.prepare('SELECT pin_hash FROM management_credentials WHERE salon_id=?').bind(c.owner).first<{pin_hash:string}>();
    if(!stored)throw new HttpError('Configure o código de gestão antes de gerar a chave.',409);
    const previous=await c.db.prepare('SELECT key_hash FROM management_recovery WHERE salon_id=?').bind(c.owner).first<{key_hash:string}>();
    const recoveryKey=randomToken(),encoded=await hash(recoveryKey),sessionKey=await managementSessionKey(request),now=Date.now();
    const results=await c.db.batch([
        c.db.prepare("INSERT INTO management_recovery(salon_id,key_hash,created_at) SELECT ?,?,? WHERE EXISTS(SELECT 1 FROM management_credentials WHERE salon_id=? AND pin_hash=?) AND EXISTS(SELECT 1 FROM salon_members WHERE user_id=? AND salon_id=? AND role='owner') AND EXISTS(SELECT 1 FROM management_sessions WHERE token_hash=? AND user_id=? AND salon_id=? AND expires_at>? AND last_seen>?) ON CONFLICT(salon_id) DO UPDATE SET key_hash=excluded.key_hash,created_at=excluded.created_at WHERE management_recovery.key_hash=?").bind(c.owner,encoded,Date.now(),c.owner,stored.pin_hash,c.actor,c.owner,sessionKey,c.actor,c.owner,now,now-SESSION_IDLE,previous?.key_hash||''),
        auditStatement(c,'management-recovery-created',null,'',true)
    ]);
    if(!results[0].meta.changes)throw new HttpError('O acesso ou a chave mudou em outro dispositivo. Atualize e tente novamente.',409);
    return reply({recoveryKey,oneTime:true},201);
}
async function resetWithRecovery(c:OwnerContext,request:Request,b:Record<string,unknown>){
    await rateLimit(c.db,'recovery-reset:'+c.actor,5,900000);
    const key=normalizeRecoveryKey(b.recoveryKey);
    if(!key||!validNewPin(b.newPin,b.confirmPin))throw new HttpError('Informe a chave de recuperação completa e confirme um novo código de seis números.');
    const keyHash=await hash(key);
    const stored=await c.db.prepare('SELECT m.pin_hash FROM management_credentials m JOIN management_recovery r ON r.salon_id=m.salon_id WHERE m.salon_id=? AND r.key_hash=?').bind(c.owner,keyHash).first<{pin_hash:string}>();
    if(!stored)throw new HttpError('Chave inválida ou já utilizada. Use a chave mais recente emitida para este salão.',401,'INVALID_RECOVERY_KEY');
    const encoded=await encodePin(b.newPin);
    const results=await c.db.batch([
        c.db.prepare("UPDATE management_credentials SET pin_hash=?,updated_at=? WHERE salon_id=? AND pin_hash=? AND EXISTS(SELECT 1 FROM management_recovery WHERE salon_id=? AND key_hash=?) AND EXISTS(SELECT 1 FROM salon_members WHERE user_id=? AND salon_id=? AND role='owner')").bind(encoded,Date.now(),c.owner,stored.pin_hash,c.owner,keyHash,c.actor,c.owner),
        auditStatement(c,'management-code-recovered',null,'',true),
        c.db.prepare('DELETE FROM management_sessions WHERE salon_id=? AND EXISTS(SELECT 1 FROM management_credentials WHERE salon_id=? AND pin_hash=?)').bind(c.owner,c.owner,encoded),
        c.db.prepare('DELETE FROM management_recovery WHERE salon_id=? AND key_hash=? AND EXISTS(SELECT 1 FROM management_credentials WHERE salon_id=? AND pin_hash=?)').bind(c.owner,keyHash,c.owner,encoded)
    ]);
    if(!results[0].meta.changes)throw new HttpError('A chave ou o código já mudou. Use a chave atual ou entre com o novo código.',409);
    await c.db.prepare('DELETE FROM security_attempts WHERE key=?').bind('pin:'+c.actor).run();
    return reply({ok:true,recoveryConsumed:true},200,{'Set-Cookie':cookie(request,'',0)});
}
