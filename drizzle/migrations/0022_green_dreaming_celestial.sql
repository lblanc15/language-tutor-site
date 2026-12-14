CREATE TABLE `enrollment_payment_links` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`enrollment_request_id` integer NOT NULL,
	`reference_id` text NOT NULL,
	`kind` text NOT NULL,
	`sequence` integer DEFAULT 1 NOT NULL,
	`amount` integer DEFAULT 0 NOT NULL,
	`email_sent_at` integer,
	`is_paid` integer DEFAULT false NOT NULL,
	`paid_at` integer,
	`created_at` integer NOT NULL,
	FOREIGN KEY (`enrollment_request_id`) REFERENCES `enrollment_requests`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_payment_links_ref_idx` ON `enrollment_payment_links` (`reference_id`);--> statement-breakpoint
CREATE INDEX `enrollment_payment_links_req_idx` ON `enrollment_payment_links` (`enrollment_request_id`);