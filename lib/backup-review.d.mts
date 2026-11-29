type AuditEvent={id:string;appointment_id:string|null;action:string;actor:string;created_at:string;note:string};
export function normalizeBackupTimestamp(value:string):string;
export function backupWarnings(data:{appointments:{id:string;status:string;lifecycle:string;price_cents:number}[];payments:{appointment_id:string;amount:number}[];events:{appointment_id:string|null;action:string}[]}):string[];
export function importedAuditEvent(event:AuditEvent,importer:string,importedAt:string):AuditEvent;
