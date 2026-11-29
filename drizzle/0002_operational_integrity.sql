CREATE TABLE `operation_guards` (
	`id` text PRIMARY KEY NOT NULL,
	`passed` integer NOT NULL,
	CONSTRAINT "operation_valid" CHECK("operation_guards"."passed"=1)
);
--> statement-breakpoint
CREATE TABLE `salon_versions` (
	`salon_id` text PRIMARY KEY NOT NULL,
	`version` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `audit_salon_date` ON `audit_records` (`salon_id`,`created_at`);--> statement-breakpoint
CREATE INDEX `blocks_schedule` ON `schedule_blocks` (`salon_id`,`date`,`staff_id`);--> statement-breakpoint
CREATE INDEX `payments_appointment` ON `payment_records` (`salon_id`,`appointment_id`);--> statement-breakpoint
CREATE TRIGGER audit_operational_version AFTER INSERT ON audit_records BEGIN INSERT INTO salon_versions(salon_id,version) VALUES(NEW.salon_id,1) ON CONFLICT(salon_id) DO UPDATE SET version=version+1; END;
