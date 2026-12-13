CREATE TABLE `enrollment_schedule_days` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`schedule_id` integer NOT NULL,
	`day_id` integer NOT NULL,
	FOREIGN KEY (`schedule_id`) REFERENCES `enrollment_schedules`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_schedule_days_schedule_day_idx` ON `enrollment_schedule_days` (`schedule_id`,`day_id`);--> statement-breakpoint
CREATE INDEX `enrollment_schedule_days_schedule_id_idx` ON `enrollment_schedule_days` (`schedule_id`);--> statement-breakpoint
INSERT INTO `enrollment_schedule_days` (`schedule_id`, `day_id`)
SELECT `id`, 0 FROM `enrollment_schedules` WHERE (`days` & 64) != 0;--> statement-breakpoint
INSERT INTO `enrollment_schedule_days` (`schedule_id`, `day_id`)
SELECT `id`, 1 FROM `enrollment_schedules` WHERE (`days` & 1) != 0;--> statement-breakpoint
INSERT INTO `enrollment_schedule_days` (`schedule_id`, `day_id`)
SELECT `id`, 2 FROM `enrollment_schedules` WHERE (`days` & 2) != 0;--> statement-breakpoint
INSERT INTO `enrollment_schedule_days` (`schedule_id`, `day_id`)
SELECT `id`, 3 FROM `enrollment_schedules` WHERE (`days` & 4) != 0;--> statement-breakpoint
INSERT INTO `enrollment_schedule_days` (`schedule_id`, `day_id`)
SELECT `id`, 4 FROM `enrollment_schedules` WHERE (`days` & 8) != 0;--> statement-breakpoint
INSERT INTO `enrollment_schedule_days` (`schedule_id`, `day_id`)
SELECT `id`, 5 FROM `enrollment_schedules` WHERE (`days` & 16) != 0;--> statement-breakpoint
INSERT INTO `enrollment_schedule_days` (`schedule_id`, `day_id`)
SELECT `id`, 6 FROM `enrollment_schedules` WHERE (`days` & 32) != 0;--> statement-breakpoint
ALTER TABLE `enrollment_schedules` DROP COLUMN `days`;