ALTER TABLE `enrollment_requests` ADD `viber_whatsapp` text;--> statement-breakpoint
ALTER TABLE `enrollment_tuition_plans` ADD `featured` integer DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_tuition_plans_single_featured_idx` ON `enrollment_tuition_plans` (`featured`) WHERE "enrollment_tuition_plans"."featured" = 1;