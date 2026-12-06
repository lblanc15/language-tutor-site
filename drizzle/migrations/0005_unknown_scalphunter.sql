CREATE TABLE `enrollment_requests` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`full_name` text NOT NULL,
	`email` text NOT NULL,
	`mobile` text NOT NULL,
	`province` text NOT NULL,
	`city_municipality` text NOT NULL,
	`facebook` text NOT NULL,
	`current_status` text NOT NULL,
	`other_status_details` text,
	`occupation` text,
	`school` text,
	`proficiency` text NOT NULL,
	`learning_goal` text NOT NULL,
	`studied_spanish` integer NOT NULL,
	`study_details` text,
	`schedule` text NOT NULL,
	`tuition_plan` text NOT NULL,
	`payment_method` text NOT NULL,
	`lead_source` text NOT NULL,
	`contact_method` text NOT NULL,
	`notes` text,
	`status` text DEFAULT 'NEW' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE INDEX `enrollment_requests_created_at_idx` ON `enrollment_requests` (`created_at`);--> statement-breakpoint
CREATE INDEX `enrollment_requests_status_idx` ON `enrollment_requests` (`status`);