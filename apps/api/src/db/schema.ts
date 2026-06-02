import { mysqlTable, varchar, text, json, timestamp } from "drizzle-orm/mysql-core";

export const roleplaySessions = mysqlTable("roleplay_sessions", {
  id: varchar("id", { length: 36 }).primaryKey(),
  userId: varchar("user_id", { length: 100 }).notNull(),
  scenario: text("scenario").notNull(),
  persona: text("persona").notNull(),
  status: varchar("status", { length: 30 }).notNull(), // 'started' | 'ended'
  metadata: json("metadata"),
  startedAt: timestamp("started_at").defaultNow(),
  endedAt: timestamp("ended_at"),
});
