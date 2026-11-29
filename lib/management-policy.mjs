export function normalizeRecoveryKey(value) {
  if (typeof value !== 'string') return null;
  const key=value.replace(/[\s-]/g,'').toLowerCase();
  return /^[a-f0-9]{64}$/.test(key)?key:null;
}
export function validNewPin(pin,confirmation) {
  return typeof pin==='string' && /^\d{6}$/.test(pin) && pin===confirmation;
}
export function sessionIsActive(session,now,idle,lifetime) {
  return Boolean(session && session.expires_at>now && session.last_seen>now-idle && session.expires_at<=now+lifetime);
}
