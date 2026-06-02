CREATE TABLE `roleplay_sessions` (
	`id` varchar(36) NOT NULL,
	`user_id` varchar(100) NOT NULL,
	`scenario` text NOT NULL,
	`persona` text NOT NULL,
	`status` varchar(30) NOT NULL,
	`metadata` json,
	`started_at` timestamp DEFAULT (now()),
	`ended_at` timestamp,
	CONSTRAINT `roleplay_sessions_id` PRIMARY KEY(`id`)
);
