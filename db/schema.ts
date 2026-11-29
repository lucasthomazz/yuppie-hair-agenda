import { sqliteTable, text, integer, index, check } from 'drizzle-orm/sqlite-core';
import { sql } from 'drizzle-orm';
export const staff = sqliteTable('staff', {
    id: text('id').primaryKey(), owner: text('owner').notNull(), name: text('name').notNull(), specialty: text('specialty').notNull(), color: text('color').notNull(), active: integer('active').notNull().default(1),
}, t => [index('staff_owner').on(t.owner)]);
export const services = sqliteTable('services', {
    id: text('id').primaryKey(), owner: text('owner').notNull(), name: text('name').notNull(), duration: integer('duration').notNull(), priceCents: integer('price_cents').notNull(), active: integer('active').notNull().default(1),
}, t => [index('services_owner').on(t.owner)]);
export const appointments = sqliteTable('appointments', {
    id: text('id').primaryKey(), owner: text('owner').notNull(), date: text('date').notNull(), time: text('time').notNull(), start: integer('start').notNull(), end: integer('end').notNull(), duration: integer('duration').notNull(), description: text('description').notNull(), client: text('client').notNull(), staffId: text('staff_id').notNull(), staffName: text('staff_name').notNull(), priceCents: integer('price_cents').notNull(), status: text('status').notNull().default('scheduled'), payment: text('payment'), createdAt: text('created_at').notNull(), closedAt: text('closed_at'), version: integer('version').notNull().default(1), lifecycle: text('lifecycle').notNull().default('booked'), contact: text('contact').notNull().default(''), guardian: text('guardian').notNull().default(''), cancelReason: text('cancel_reason').notNull().default(''),
}, t => [index('appointments_schedule').on(t.owner, t.date, t.staffId, t.status), check('appointment_status', sql `${t.status} in ('scheduled','paid','cancelled')`)]);
export const salonMembers = sqliteTable('salon_members', { userId: text('user_id').primaryKey(), salonId: text('salon_id').notNull(), role: text('role').notNull().default('operator'), staffId: text('staff_id'), joinedAt: integer('joined_at').notNull() }, t => [index('members_salon').on(t.salonId)]);
export const managementSessions = sqliteTable('management_sessions', { tokenHash: text('token_hash').primaryKey(), userId: text('user_id').notNull(), salonId: text('salon_id').notNull(), expiresAt: integer('expires_at').notNull(), lastSeen: integer('last_seen').notNull() });
export const attempts = sqliteTable('security_attempts', { key: text('key').primaryKey(), count: integer('count').notNull().default(0), resetAt: integer('reset_at').notNull() });
export const salonSettings = sqliteTable('salon_settings', { salonId: text('salon_id').primaryKey(), settings: text('settings').notNull() });
export const scheduleBlocks = sqliteTable('schedule_blocks', { id: text('id').primaryKey(), salonId: text('salon_id').notNull(), staffId: text('staff_id'), date: text('date').notNull(), start: integer('start').notNull(), end: integer('end').notNull(), reason: text('reason').notNull() }, t => [index('blocks_schedule').on(t.salonId,t.date,t.staffId)]);
export const transactions = sqliteTable('payment_records', { id: text('id').primaryKey(), salonId: text('salon_id').notNull(), appointmentId: text('appointment_id').notNull(), amount: integer('amount').notNull(), method: text('method').notNull(), createdAt: text('created_at').notNull(), actor: text('actor').notNull(), note: text('note').notNull().default('') }, t => [index('payments_salon_date').on(t.salonId, t.createdAt),index('payments_appointment').on(t.salonId,t.appointmentId)]);
export const auditRecords = sqliteTable('audit_records', { id: text('id').primaryKey(), salonId: text('salon_id').notNull(), appointmentId: text('appointment_id'), action: text('action').notNull(), actor: text('actor').notNull(), createdAt: text('created_at').notNull(), note: text('note').notNull().default('') }, t => [index('audit_salon_date').on(t.salonId,t.createdAt),index('audit_appointment').on(t.salonId,t.appointmentId,t.createdAt)]);
export const teamInvites = sqliteTable('team_invites', { hash: text('hash').primaryKey(), salonId: text('salon_id').notNull(), role: text('role').notNull(), staffId: text('staff_id'), expiresAt: integer('expires_at').notNull(), usedBy: text('used_by') });

export const salonVersions=sqliteTable('salon_versions',{salonId:text('salon_id').primaryKey(),version:integer('version').notNull().default(0)});
export const managementCredentials=sqliteTable('management_credentials',{salonId:text('salon_id').primaryKey(),pinHash:text('pin_hash').notNull(),updatedAt:integer('updated_at').notNull()});
export const operationGuards=sqliteTable('operation_guards',{id:text('id').primaryKey(),passed:integer('passed').notNull()},t=>[check('operation_valid',sql`${t.passed}=1`)]);

export const managementRecovery=sqliteTable('management_recovery',{salonId:text('salon_id').primaryKey(),keyHash:text('key_hash').notNull(),createdAt:integer('created_at').notNull()});
