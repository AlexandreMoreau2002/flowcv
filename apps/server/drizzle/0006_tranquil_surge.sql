CREATE TABLE `data_files` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`kind` text NOT NULL,
	`name` text NOT NULL,
	`mime` text NOT NULL,
	`size` integer NOT NULL,
	`sha256` text NOT NULL,
	`path` text NOT NULL,
	`read_at` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE TABLE `data_revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`number` integer NOT NULL,
	`document` text NOT NULL,
	`author` text NOT NULL,
	`via` text NOT NULL,
	`label` text NOT NULL,
	`base_revision_id` text,
	`restored_from_id` text,
	`idempotency_key` text,
	`created_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `data_revisions_owner_number_unique` ON `data_revisions` (`owner_id`,`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `data_revisions_owner_idempotency_key_unique` ON `data_revisions` (`owner_id`,`idempotency_key`);