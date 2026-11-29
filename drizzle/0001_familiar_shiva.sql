CREATE TABLE `security_attempts` (
	`key` text PRIMARY KEY NOT NULL,
	`count` integer DEFAULT 0 NOT NULL,
	`reset_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `audit_records` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`appointment_id` text,
	`action` text NOT NULL,
	`actor` text NOT NULL,
	`created_at` text NOT NULL,
	`note` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE `management_sessions` (
	`token_hash` text PRIMARY KEY NOT NULL,
	`user_id` text NOT NULL,
	`salon_id` text NOT NULL,
	`expires_at` integer NOT NULL,
	`last_seen` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `salon_members` (
	`user_id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`role` text DEFAULT 'operator' NOT NULL,
	`staff_id` text,
	`joined_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `members_salon` ON `salon_members` (`salon_id`);--> statement-breakpoint
CREATE TABLE `salon_settings` (
	`salon_id` text PRIMARY KEY NOT NULL,
	`settings` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `schedule_blocks` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`staff_id` text,
	`date` text NOT NULL,
	`start` integer NOT NULL,
	`end` integer NOT NULL,
	`reason` text NOT NULL
);
--> statement-breakpoint
CREATE TABLE `team_invites` (
	`hash` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`role` text NOT NULL,
	`staff_id` text,
	`expires_at` integer NOT NULL,
	`used_by` text
);
--> statement-breakpoint
CREATE TABLE `payment_records` (
	`id` text PRIMARY KEY NOT NULL,
	`salon_id` text NOT NULL,
	`appointment_id` text NOT NULL,
	`amount` integer NOT NULL,
	`method` text NOT NULL,
	`created_at` text NOT NULL,
	`actor` text NOT NULL,
	`note` text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE INDEX `payments_salon_date` ON `payment_records` (`salon_id`,`created_at`);--> statement-breakpoint
ALTER TABLE `appointments` ADD `lifecycle` text DEFAULT 'booked' NOT NULL;--> statement-breakpoint
ALTER TABLE `appointments` ADD `contact` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `appointments` ADD `guardian` text DEFAULT '' NOT NULL;--> statement-breakpoint
ALTER TABLE `appointments` ADD `cancel_reason` text DEFAULT '' NOT NULL;