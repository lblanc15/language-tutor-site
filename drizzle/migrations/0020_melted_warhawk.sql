CREATE TABLE `enrollment_down_payment_settings` (
	`id` integer PRIMARY KEY NOT NULL,
	`amount` integer DEFAULT 0 NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE `payment_method_qrs` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`payment_method_id` integer NOT NULL,
	`tuition_plan_id` integer,
	`kind` text NOT NULL,
	`sequence` integer DEFAULT 1 NOT NULL,
	`amount` integer DEFAULT 0 NOT NULL,
	`qr_code_key` text NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL,
	FOREIGN KEY (`payment_method_id`) REFERENCES `payment_methods`(`id`) ON UPDATE no action ON DELETE cascade,
	FOREIGN KEY (`tuition_plan_id`) REFERENCES `enrollment_tuition_plans`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE INDEX `payment_method_qrs_method_idx` ON `payment_method_qrs` (`payment_method_id`);--> statement-breakpoint
CREATE INDEX `payment_method_qrs_plan_idx` ON `payment_method_qrs` (`tuition_plan_id`);