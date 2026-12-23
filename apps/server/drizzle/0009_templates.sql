CREATE TABLE `templates` (
	`id` text PRIMARY KEY NOT NULL,
	`owner_id` text NOT NULL,
	`name` text NOT NULL,
	`layout` text NOT NULL,
	`plan` text NOT NULL,
	`layout_at` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`owner_id`) REFERENCES `users`(`id`) ON UPDATE no action ON DELETE cascade
);
--> statement-breakpoint
ALTER TABLE `cvs` ADD `template_id` text REFERENCES templates(id) ON DELETE set null;--> statement-breakpoint
ALTER TABLE `cvs` ADD `template_layout_at` text;--> statement-breakpoint
-- Le CV de base de chaque compte devient son premier template : sa mise en page et son plan de sections, sans contenu.
INSERT INTO `templates` (`id`, `owner_id`, `name`, `layout`, `plan`, `layout_at`, `created_at`, `updated_at`)
SELECT
	lower(hex(randomblob(16))),
	`cvs`.`owner_id`,
	CASE WHEN `users`.`locale` = 'en' THEN 'Former base CV' ELSE 'Ancien CV de base' END,
	json_extract(`revisions`.`document`, '$.layout'),
	(
		SELECT coalesce(json_group_array(json_object(
			'title', substr(trim(json_extract(`section`.`value`, '$.title')), 1, 80),
			'col', CASE WHEN json_extract(`section`.`value`, '$.col') = 'side' THEN 'side' ELSE 'main' END,
			'vis', json(CASE WHEN json_extract(`section`.`value`, '$.vis') THEN 'true' ELSE 'false' END)
		)), '[]')
		FROM (SELECT `value` FROM json_each(`revisions`.`document`, '$.sections') ORDER BY `key` LIMIT 40) AS `section`
		WHERE trim(json_extract(`section`.`value`, '$.title')) <> ''
	),
	strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
	strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
	strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
FROM `cvs`
JOIN `users` ON `users`.`id` = `cvs`.`owner_id`
JOIN `revisions` ON `revisions`.`id` = `cvs`.`current_revision_id`
WHERE `cvs`.`kind` = 'base'
	AND `cvs`.`id` = (SELECT `first`.`id` FROM `cvs` AS `first` WHERE `first`.`owner_id` = `cvs`.`owner_id` AND `first`.`kind` = 'base' ORDER BY `first`.`created_at`, `first`.`id` LIMIT 1);--> statement-breakpoint
-- Tous les CV du compte viennent de ce CV de base : ils gardent leur mise en page et suivent ce template.
UPDATE `cvs` SET
	`template_id` = (SELECT `id` FROM `templates` WHERE `templates`.`owner_id` = `cvs`.`owner_id`),
	`template_layout_at` = (SELECT `layout_at` FROM `templates` WHERE `templates`.`owner_id` = `cvs`.`owner_id`);
