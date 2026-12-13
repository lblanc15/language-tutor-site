ALTER TABLE `enrollment_requests` ADD `uuid` text NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_requests_uuid_idx` ON `enrollment_requests` (`uuid`);