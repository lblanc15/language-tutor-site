CREATE TABLE `enrollment_requests_new` (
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
	`tuition_rate` integer NOT NULL,
	`payment_method` text NOT NULL,
	`lead_source` text NOT NULL,
	`contact_method` text NOT NULL,
	`notes` text,
	`status` text DEFAULT 'NEW' NOT NULL,
	`created_at` integer NOT NULL,
	`updated_at` integer NOT NULL
);
--> statement-breakpoint
INSERT INTO `enrollment_requests_new` (
	`id`,
	`full_name`,
	`email`,
	`mobile`,
	`province`,
	`city_municipality`,
	`facebook`,
	`current_status`,
	`other_status_details`,
	`occupation`,
	`school`,
	`proficiency`,
	`learning_goal`,
	`studied_spanish`,
	`study_details`,
	`schedule`,
	`tuition_plan`,
	`tuition_rate`,
	`payment_method`,
	`lead_source`,
	`contact_method`,
	`notes`,
	`status`,
	`created_at`,
	`updated_at`
)
SELECT
	`id`,
	`full_name`,
	`email`,
	`mobile`,
	`province`,
	`city_municipality`,
	`facebook`,
	`current_status`,
	`other_status_details`,
	`occupation`,
	`school`,
	`proficiency`,
	`learning_goal`,
	`studied_spanish`,
	`study_details`,
	`schedule`,
	`tuition_plan`,
	CASE `tuition_plan`
		WHEN 'regular-full' THEN 6499
		WHEN 'regular-installment' THEN 7499
		WHEN 'christmas-promo' THEN 5999
		ELSE NULL
	END,
	`payment_method`,
	`lead_source`,
	`contact_method`,
	`notes`,
	`status`,
	`created_at`,
	`updated_at`
FROM `enrollment_requests`;
--> statement-breakpoint
DROP TABLE `enrollment_requests`;
--> statement-breakpoint
ALTER TABLE `enrollment_requests_new` RENAME TO `enrollment_requests`;
--> statement-breakpoint
CREATE INDEX `enrollment_requests_created_at_idx` ON `enrollment_requests` (`created_at`);
--> statement-breakpoint
CREATE INDEX `enrollment_requests_status_idx` ON `enrollment_requests` (`status`);
