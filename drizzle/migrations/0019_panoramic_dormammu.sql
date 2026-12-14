ALTER TABLE `enrollment_requests` ADD `is_fully_paid` integer DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE `enrollment_requests` ADD `paid_verified_at` integer;--> statement-breakpoint
ALTER TABLE `enrollment_requests` ADD `paid_verified_by` text;