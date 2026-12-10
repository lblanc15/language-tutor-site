CREATE TABLE `enrollment_learning_reasons` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_learning_reasons_name_idx` ON `enrollment_learning_reasons` (`name`);--> statement-breakpoint
CREATE INDEX `enrollment_learning_reasons_active_idx` ON `enrollment_learning_reasons` (`active`);--> statement-breakpoint
CREATE TABLE `enrollment_proficiency_options` (
	`id` integer PRIMARY KEY AUTOINCREMENT NOT NULL,
	`name` text NOT NULL,
	`active` integer DEFAULT true NOT NULL,
	`sort_order` integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX `enrollment_proficiency_options_name_idx` ON `enrollment_proficiency_options` (`name`);--> statement-breakpoint
CREATE INDEX `enrollment_proficiency_options_active_idx` ON `enrollment_proficiency_options` (`active`);--> statement-breakpoint
INSERT INTO `enrollment_proficiency_options` (`name`, `active`, `sort_order`) VALUES
	('A0 — Complete Beginner', true, 0),
	('A1 — Elementary', true, 1),
	('A2 — Pre-Intermediate', true, 2),
	('Refresher', true, 3);--> statement-breakpoint
INSERT INTO `enrollment_learning_reasons` (`name`, `active`, `sort_order`) VALUES
	('Career or professional growth', true, 0),
	('Travel', true, 1),
	('Living abroad or communicating with family', true, 2),
	('Personal growth or hobby', true, 3),
	('Other', true, 4);--> statement-breakpoint
UPDATE `enrollment_requests`
SET `proficiency` = CASE `proficiency`
	WHEN 'a0' THEN 'A0 — Complete Beginner'
	WHEN 'a1' THEN 'A1 — Elementary'
	WHEN 'a2' THEN 'A2 — Pre-Intermediate'
	WHEN 'refresher' THEN 'Refresher'
	ELSE `proficiency`
END;--> statement-breakpoint
UPDATE `enrollment_requests`
SET `learning_goal` = CASE `learning_goal`
	WHEN 'career' THEN 'Career or professional growth'
	WHEN 'travel' THEN 'Travel'
	WHEN 'abroad' THEN 'Living abroad or communicating with family'
	WHEN 'hobby' THEN 'Personal growth or hobby'
	WHEN 'other' THEN 'Other'
	ELSE `learning_goal`
END;--> statement-breakpoint
UPDATE `enrollment_submissions`
SET `proficiency` = CASE `proficiency`
	WHEN 'a0' THEN 'A0 — Complete Beginner'
	WHEN 'a1' THEN 'A1 — Elementary'
	WHEN 'a2' THEN 'A2 — Pre-Intermediate'
	WHEN 'refresher' THEN 'Refresher'
	ELSE `proficiency`
END;--> statement-breakpoint
UPDATE `enrollment_submissions`
SET `learning_reason` = CASE `learning_reason`
	WHEN 'career' THEN 'Career or professional growth'
	WHEN 'travel' THEN 'Travel'
	WHEN 'abroad' THEN 'Living abroad or communicating with family'
	WHEN 'hobby' THEN 'Personal growth or hobby'
	WHEN 'other' THEN 'Other'
	ELSE `learning_reason`
END;