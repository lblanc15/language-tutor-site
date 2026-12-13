ALTER TABLE `enrollment_requests` ADD `uuid` text DEFAULT '' NOT NULL;--> statement-breakpoint
UPDATE `enrollment_requests` SET `uuid` = lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)), 2) || '-' || substr('89ab', abs(random()) % 4 + 1, 1) || substr(hex(randomblob(2)), 2) || '-' || hex(randomblob(6))) WHERE `uuid` = '';--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_requests_uuid_idx` ON `enrollment_requests` (`uuid`);
