CREATE TABLE `portfolio_content` (
	`id` integer PRIMARY KEY NOT NULL,
	`revision` integer NOT NULL,
	`content` text NOT NULL,
	`updated_by` text NOT NULL,
	`updated_at` text NOT NULL
);
