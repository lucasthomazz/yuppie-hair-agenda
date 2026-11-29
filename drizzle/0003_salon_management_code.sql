CREATE TABLE `management_credentials` (
	`salon_id` text PRIMARY KEY NOT NULL,
	`pin_hash` text NOT NULL,
	`updated_at` integer NOT NULL
);
