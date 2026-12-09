CREATE TABLE `enrollment_schedules` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`dates` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `enrollment_schedules_active_idx` ON `enrollment_schedules` (`active`);--> statement-breakpoint
CREATE TABLE `enrollment_tuition_plans` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`rate` integer NOT NULL,
	`number_of_payments` integer DEFAULT 1 NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE INDEX `enrollment_tuition_plans_active_idx` ON `enrollment_tuition_plans` (`active`);

--> statement-breakpoint
INSERT INTO `enrollment_tuition_plans` (`name`, `rate`, `number_of_payments`, `active`, `sort_order`)
VALUES
	('Regular Full Payment', 6499, 1, true, 0),
	('Regular Rate Installment', 7499, 2, true, 1),
	('Christmas PROMO', 5999, 1, true, 2);

--> statement-breakpoint
INSERT INTO `enrollment_schedules` (`name`, `dates`, `active`, `sort_order`)
VALUES
	('Tuesday / Thursday Evening', '["Tuesdays & Thursdays, 6:00 PM–8:00 PM"]', true, 0);