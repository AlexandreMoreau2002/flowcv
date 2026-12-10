CREATE TABLE `exports` (
	`id` text PRIMARY KEY NOT NULL,
	`revision_id` text NOT NULL,
	`cv_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`path` text NOT NULL,
	`sha256` text NOT NULL,
	`size` integer NOT NULL,
	`page_count` integer NOT NULL,
	`text` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`revision_id`) REFERENCES `revisions`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `exports_revision_id_unique` ON `exports` (`revision_id`);