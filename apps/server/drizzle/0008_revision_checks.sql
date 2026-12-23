CREATE TABLE `revision_checks` (
	`revision_id` text PRIMARY KEY NOT NULL,
	`version` integer NOT NULL,
	`measure` text NOT NULL,
	`readability` text NOT NULL,
	`match` text,
	`match_key` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`revision_id`) REFERENCES `revisions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `exports` ADD `reviewed_at` text;--> statement-breakpoint
UPDATE `exports` SET `reviewed_at` = `created_at`;
