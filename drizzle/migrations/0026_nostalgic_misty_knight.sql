CREATE TABLE `enrollment_slot_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`payment_window_hours` integer DEFAULT 48 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
ALTER TABLE `enrollment_payment_links` ADD `expires_at` integer;--> statement-breakpoint
ALTER TABLE `enrollment_payment_links` ADD `expired_at` integer;--> statement-breakpoint
ALTER TABLE `enrollment_requests` ADD `schedule_id` integer REFERENCES enrollment_schedules(id);--> statement-breakpoint
ALTER TABLE `enrollment_requests` ADD `slot_status` text DEFAULT 'HELD' NOT NULL;--> statement-breakpoint
ALTER TABLE `enrollment_requests` ADD `waitlisted_at` integer;--> statement-breakpoint
CREATE INDEX `enrollment_requests_batch_schedule_slot_idx` ON `enrollment_requests` (`batch_id`,`schedule_id`,`slot_status`);--> statement-breakpoint
ALTER TABLE `enrollment_schedules` ADD `max_slots` integer DEFAULT 10 NOT NULL;