ALTER TABLE `enrollment_schedules` ADD `days` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
ALTER TABLE `enrollment_schedules` ADD `start_time` text;
--> statement-breakpoint
ALTER TABLE `enrollment_schedules` ADD `end_time` text;
--> statement-breakpoint
UPDATE `enrollment_schedules`
SET `days` =
  (CASE WHEN lower(`name` || ' ' || `dates`) LIKE '%monday%' OR lower(`name` || ' ' || `dates`) LIKE '%mondays%' THEN 1 ELSE 0 END) |
  (CASE WHEN lower(`name` || ' ' || `dates`) LIKE '%tuesday%' OR lower(`name` || ' ' || `dates`) LIKE '%tuesdays%' THEN 2 ELSE 0 END) |
  (CASE WHEN lower(`name` || ' ' || `dates`) LIKE '%wednesday%' OR lower(`name` || ' ' || `dates`) LIKE '%wednesdays%' THEN 4 ELSE 0 END) |
  (CASE WHEN lower(`name` || ' ' || `dates`) LIKE '%thursday%' OR lower(`name` || ' ' || `dates`) LIKE '%thursdays%' THEN 8 ELSE 0 END) |
  (CASE WHEN lower(`name` || ' ' || `dates`) LIKE '%friday%' OR lower(`name` || ' ' || `dates`) LIKE '%fridays%' THEN 16 ELSE 0 END) |
  (CASE WHEN lower(`name` || ' ' || `dates`) LIKE '%saturday%' OR lower(`name` || ' ' || `dates`) LIKE '%saturdays%' THEN 32 ELSE 0 END) |
  (CASE WHEN lower(`name` || ' ' || `dates`) LIKE '%sunday%' OR lower(`name` || ' ' || `dates`) LIKE '%sundays%' THEN 64 ELSE 0 END);
--> statement-breakpoint
UPDATE `enrollment_schedules`
SET `start_time` = '18:00', `end_time` = '20:00'
WHERE lower(`name`) LIKE '%tuesday%'
  AND lower(`name`) LIKE '%thursday%'
  AND lower(`dates`) LIKE '%6:00 pm%'
  AND lower(`dates`) LIKE '%8:00 pm%';
--> statement-breakpoint
UPDATE `enrollment_schedules`
SET `active` = false
WHERE `days` = 0 OR `start_time` IS NULL OR `end_time` IS NULL;
--> statement-breakpoint
ALTER TABLE `enrollment_schedules` DROP COLUMN `dates`;
