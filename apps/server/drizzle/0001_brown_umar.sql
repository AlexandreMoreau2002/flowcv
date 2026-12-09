CREATE TABLE `applications` (
	`id` text PRIMARY KEY NOT NULL,
	`cv_id` text NOT NULL,
	`owner_id` text NOT NULL,
	`company` text,
	`role` text,
	`link` text,
	`text` text NOT NULL,
	`created_at` text NOT NULL,
	FOREIGN KEY (`cv_id`) REFERENCES `cvs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `applications_cv_id_unique` ON `applications` (`cv_id`);--> statement-breakpoint
CREATE TABLE `revisions` (
	`id` text PRIMARY KEY NOT NULL,
	`cv_id` text NOT NULL,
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
	FOREIGN KEY (`cv_id`) REFERENCES `cvs`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
CREATE UNIQUE INDEX `revisions_cv_number_unique` ON `revisions` (`cv_id`,`number`);--> statement-breakpoint
CREATE UNIQUE INDEX `revisions_cv_idempotency_key_unique` ON `revisions` (`cv_id`,`idempotency_key`);--> statement-breakpoint
ALTER TABLE `cvs` ADD `source_cv_id` text REFERENCES cvs(id);--> statement-breakpoint
ALTER TABLE `cvs` ADD `current_revision_id` text;--> statement-breakpoint
ALTER TABLE `cvs` ADD `updated_at` text NOT NULL DEFAULT '';--> statement-breakpoint
INSERT INTO `revisions` (`id`, `cv_id`, `owner_id`, `number`, `document`, `author`, `via`, `label`, `created_at`)
SELECT lower(hex(randomblob(16))), `id`, `owner_id`, 1, `document`, 'user', 'Bibliothèque', 'Version initiale', `created_at`
FROM `cvs`;--> statement-breakpoint
UPDATE `cvs`
SET `current_revision_id` = (
  SELECT `id` FROM `revisions`
  WHERE `revisions`.`cv_id` = `cvs`.`id` AND `revisions`.`number` = 1
), `updated_at` = `created_at`;--> statement-breakpoint
ALTER TABLE `cvs` DROP COLUMN `document`;
