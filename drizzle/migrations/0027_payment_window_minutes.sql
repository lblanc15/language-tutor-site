CREATE TABLE `__new_enrollment_slot_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`payment_window_minutes` integer DEFAULT 2880 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `__new_enrollment_slot_settings` (`id`, `payment_window_minutes`, `updated_at`)
SELECT `id`, `payment_window_hours` * 60, `updated_at` FROM `enrollment_slot_settings`;
--> statement-breakpoint
DROP TABLE `enrollment_slot_settings`;
--> statement-breakpoint
ALTER TABLE `__new_enrollment_slot_settings` RENAME TO `enrollment_slot_settings`;
