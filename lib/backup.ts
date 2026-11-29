import { z } from 'zod';
import { minutes, validDate, validateBooking } from './domain.mjs';
import { validateHours } from './operations';
import { HttpError } from './security';
import {normalizeBackupTimestamp} from './backup-review.mjs';
export const MAX_BACKUP_FILE_BYTES = 12 * 1024 * 1024;
// The request also carries the restore options and JSON envelope.
export const MAX_BACKUP_BYTES = 14 * 1024 * 1024;
const id=z.string().regex(/^[-a-zA-Z0-9_]{8,80}$/),date=z.string().refine(validDate),timestamp=z.string().max(50).refine(s=>!Number.isNaN(Date.parse(s))).transform(normalizeBackupTimestamp);
const staff=z.object({id,name:z.string().trim().min(1).max(80),specialty:z.string().max(80),color:z.string().regex(/^#[a-f0-9]{6}$/i),active:z.union([z.literal(0),z.literal(1)])});
const appointment=z.object({id,date,time:z.string(),duration:z.number().int(),description:z.string(),client:z.string().max(100),staff_id:id,staff_name:z.string().max(80),price_cents:z.number().int(),status:z.enum(['scheduled','paid','cancelled']),lifecycle:z.enum(['booked','confirmed','ongoing','delayed','completed','no_show']),version:z.number().int().min(1),created_at:timestamp,closed_at:timestamp.nullable().optional(),payment:z.enum(['debit','credit','cash','pix']).nullable().optional(),contact:z.string().max(30).default(''),guardian:z.string().max(100).default(''),cancel_reason:z.string().max(300).default('')}).superRefine((a,ctx)=>{const error=validateBooking({id:a.id,date:a.date,time:a.time,duration:a.duration,description:a.description,client:a.client||'Cliente não informado',staffId:a.staff_id,priceCents:a.price_cents});if(error)ctx.addIssue({code:'custom',message:error});});
const payment=z.object({id,appointment_id:id,amount:z.number().int().min(-100000000).max(100000000).refine(x=>x!==0),method:z.enum(['debit','credit','cash','pix']),created_at:timestamp,note:z.string().max(300).default('')});
const block=z.object({id,staff_id:id.nullable(),date,start:z.number().int().min(0).max(1439),end:z.number().int().min(1).max(1440),reason:z.string().trim().min(1).max(200)}).refine(b=>b.start<b.end);
const event=z.object({id,appointment_id:id.nullable(),action:z.string().min(1).max(80),actor:z.string().max(160),created_at:timestamp,note:z.string().max(2000).default('')});
const schema=z.object({format:z.union([z.literal(2),z.literal(3)]),salonId:z.string(),scope:z.enum(['operational','period']).optional(),range:z.object({from:date,to:date}).refine(r=>r.from<=r.to).optional(),staff:z.array(staff),appointments:z.array(appointment),payments:z.array(payment),blocks:z.array(block).default([]),settings:z.array(z.object({settings:z.string().max(200000)})).max(1).default([]),events:z.array(event).default([])});
export type Backup=z.infer<typeof schema>;
export function parseBackup(value:unknown,owner:string):Backup{
 if(new TextEncoder().encode(JSON.stringify(value)).byteLength>MAX_BACKUP_FILE_BYTES)throw new HttpError('A cópia deve ter até 12 MB. Use arquivos de períodos menores.',413);
 const result=schema.safeParse(value);if(!result.success)throw new HttpError('A cópia contém dados inválidos ou ultrapassa o limite de importação. Use uma cópia deste salão de até 12 MB.');const data=result.data;
 if(data.scope==='period'&&(!data.range||data.appointments.some(a=>a.date<data.range!.from||a.date>data.range!.to)))throw new HttpError('O período da cópia não corresponde aos atendimentos.');
 if(data.salonId!==owner)throw new HttpError('Esta cópia pertence a outro salão.');
 for(const rows of [data.staff,data.appointments,data.payments,data.blocks,data.events])if(new Set(rows.map(r=>r.id)).size!==rows.length)throw new HttpError('A cópia contém identificadores duplicados.');
 const staffIds=new Set(data.staff.map(s=>s.id)),appointmentIds=new Set(data.appointments.map(a=>a.id));
 if(data.appointments.some(a=>!staffIds.has(a.staff_id))||data.blocks.some(b=>b.staff_id&&!staffIds.has(b.staff_id))||data.payments.some(p=>!appointmentIds.has(p.appointment_id)))throw new HttpError('A cópia tem referências a registros ausentes.');
 for(const row of data.settings){try{const h=JSON.parse(row.settings);if(!validateHours(h)||!h.staff||typeof h.staff!=='object'||Array.isArray(h.staff)||Object.entries(h.staff).some(([key,value])=>!staffIds.has(key)||!validateHours(value as Parameters<typeof validateHours>[0])))throw Error();}catch{throw new HttpError('O expediente da cópia é inválido.');}}
 const sums=new Map<string,number>();for(const p of data.payments)sums.set(p.appointment_id,(sums.get(p.appointment_id)||0)+p.amount);
 if(data.appointments.some(a=>{const paid=(a.status==='paid'?a.price_cents:0)+(sums.get(a.id)||0);return paid<0||paid>a.price_cents;}))throw new HttpError('Saldo inválido na cópia.');return data;
}
export function normalizeAppointments(rows:Backup['appointments']){return rows.map(a=>({...a,start:minutes(a.time)!,end:minutes(a.time)!+a.duration,client:a.client||'Cliente não informado',closed_at:a.closed_at??null,payment:a.payment??null}));}
export function jsonChunks<T>(rows:T[]){const chunks:string[]=[];let part:T[]=[];let bytes=2;for(const row of rows){const size=new TextEncoder().encode(JSON.stringify(row)).length+1;if(part.length&&(part.length>=1000||bytes+size>180000)){chunks.push(JSON.stringify(part));part=[];bytes=2;}part.push(row);bytes+=size;}if(part.length)chunks.push(JSON.stringify(part));return chunks;}
