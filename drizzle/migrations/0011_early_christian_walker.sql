CREATE TABLE `enrollment_batches` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`created_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `enrollment_batches_active_idx` ON `enrollment_batches` (`active`);--> statement-breakpoint
ALTER TABLE `enrollment_requests` ADD `batch_id` integer REFERENCES enrollment_batches(id);