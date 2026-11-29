import {sessionIsActive} from './management-policy.mjs';
export const SESSION_IDLE = 15 * 60 * 1000;
export const SESSION_LIFETIME = 60 * 60 * 1000;
export class HttpError extends Error {
    constructor(message: string, public status = 400, public code = status === 409 ? 'CONFLICT' : status === 401 ? 'AUTH_REQUIRED' : status === 403 ? 'FORBIDDEN' : status === 429 ? 'RATE_LIMITED' : status === 413 ? 'PAYLOAD_TOO_LARGE' : 'VALIDATION') { super(message); }
}
export async function hash(value: string) { const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value)); return Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join(''); }
export async function encodePin(pin:string){if(!/^\d{6}$/.test(pin))throw new HttpError('Use um código de seis números.');const salt=randomToken();const key=await crypto.subtle.importKey('raw',new TextEncoder().encode(pin),'PBKDF2',false,['deriveBits']);const bits=await crypto.subtle.deriveBits({name:'PBKDF2',salt:new TextEncoder().encode(salt),iterations:100000,hash:'SHA-256'},key,256);return salt+':'+Array.from(new Uint8Array(bits),x=>x.toString(16).padStart(2,'0')).join('');}
export function randomToken() { return Array.from(crypto.getRandomValues(new Uint8Array(32)), x => x.toString(16).padStart(2, '0')).join(''); }
export function cookieName(request: Request) { return new URL(request.url).protocol === 'https:' ? '__Host-yuppie-management' : 'yuppie-management'; }
export function cookie(request: Request, token: string, seconds = 3600) { return cookieName(request) + '=' + token + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + seconds + (new URL(request.url).protocol === 'https:' ? '; Secure' : ''); }
export async function managementSessionKey(request:Request){const token=request.headers.get('cookie')?.split(';').map(x=>x.trim()).find(x=>x.startsWith(cookieName(request)+'='))?.split('=')[1];return token&&/^[a-f0-9]{64}$/.test(token)?hash(token):null;}
export async function managementSession(db: D1Database, request: Request, userId: string, salonId: string) { const token = request.headers.get('cookie')?.split(';').map(x => x.trim()).find(x => x.startsWith(cookieName(request) + '='))?.split('=')[1]; if (!token || !/^[a-f0-9]{64}$/.test(token))
    return false; const key = await hash(token); const now = Date.now(); const s = await db.prepare('SELECT expires_at,last_seen FROM management_sessions WHERE token_hash=? AND user_id=? AND salon_id=?').bind(key, userId, salonId).first<{
    expires_at: number;
    last_seen: number;
}>(); if (!sessionIsActive(s,now,SESSION_IDLE,SESSION_LIFETIME))
    return false; if(request.method!=='GET' && request.method!=='HEAD')await db.prepare('UPDATE management_sessions SET last_seen=? WHERE token_hash=? AND user_id=? AND salon_id=? AND expires_at>? AND last_seen>?').bind(now,key,userId,salonId,now,now-SESSION_IDLE).run(); return true; }
export async function verifyPin(pin: string, encoded: string) { if (!/^\d{6}$/.test(pin))
    return false; const [salt, expected] = encoded.split(':'); if (!salt || !expected)
    return false; const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(pin), 'PBKDF2', false, ['deriveBits']); const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: new TextEncoder().encode(salt), iterations: 100000, hash: 'SHA-256' }, k, 256); const actual = Array.from(new Uint8Array(bits), x => x.toString(16).padStart(2, '0')).join(''); if (actual.length !== expected.length)
    return false; let diff = 0; for (let i = 0; i < actual.length; i++)
    diff |= actual.charCodeAt(i) ^ expected.charCodeAt(i); return diff === 0; }
export async function rateLimit(db: D1Database, key: string, limit: number, windowMs: number) { const now = Date.now(); const r = await db.prepare('INSERT INTO security_attempts(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN excluded.reset_at ELSE reset_at END RETURNING count,reset_at').bind(key, now + windowMs, now, now).first<{
    count: number;
    reset_at: number;
}>(); if (!r || r.count > limit)
    throw new HttpError('Limite de tentativas atingido. Aguarde ' + Math.max(1, Math.ceil(((r?.reset_at || now + windowMs) - now) / 60000)) + ' minutos.', 429); }
