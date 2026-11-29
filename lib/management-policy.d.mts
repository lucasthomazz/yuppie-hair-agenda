export function normalizeRecoveryKey(value:unknown):string|null;
export function validNewPin(pin:unknown,confirmation:unknown):pin is string;
export function sessionIsActive(session:{expires_at:number;last_seen:number}|null,now:number,idle:number,lifetime:number):boolean;
