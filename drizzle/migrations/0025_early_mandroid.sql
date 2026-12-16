ALTER TABLE `enrollment_batches` ADD `start_date` text;--> statement-breakpoint
ALTER TABLE `enrollment_learning_reasons` ADD `start_date` text;--> statement-breakpoint
ALTER TABLE `enrollment_proficiency_options` ADD `start_date` text;--> statement-breakpoint
ALTER TABLE `enrollment_schedules` DROP COLUMN `start_date`;