CREATE TABLE `appointments` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`date` text NOT NULL,
	`time` text NOT NULL,
	`start` integer NOT NULL,
	`end` integer NOT NULL,
	`duration` integer NOT NULL,
	`description` text NOT NULL,
	`client` text NOT NULL,
	`staff_id` text NOT NULL,
	`staff_name` text NOT NULL,
	`price_cents` integer NOT NULL,
	`status` text DEFAULT 'scheduled' NOT NULL,
	`payment` text,
	`created_at` text NOT NULL,
	`closed_at` text,
	`version` integer DEFAULT 1 NOT NULL,
	CONSTRAINT "appointment_status" CHECK("appointments"."status" in ('scheduled','paid','cancelled'))
);
--> statement-breakpoint
CREATE INDEX `appointments_schedule` ON `appointments` (`owner`,`date`,`staff_id`,`status`);--> statement-breakpoint
CREATE TABLE `services` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`duration` integer NOT NULL,
	`price_cents` integer NOT NULL,
	`active` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `services_owner` ON `services` (`owner`);--> statement-breakpoint
CREATE TABLE `staff` (
	`id` text PRIMARY KEY NOT NULL,
	`owner` text NOT NULL,
	`name` text NOT NULL,
	`specialty` text NOT NULL,
	`color` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `staff_owner` ON `staff` (`owner`);