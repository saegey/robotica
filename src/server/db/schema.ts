import { integer, pgEnum, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";

export const messageRole = pgEnum("message_role", ["user", "assistant", "tool"]);
export const agentTaskType = pgEnum("agent_task_type", ["website_change"]);
export const agentTaskStatus = pgEnum("agent_task_status", ["queued", "running", "awaiting_input", "completed", "failed", "awaiting_review"]);

export const conversations = pgTable("conversations", {
  id: uuid("id").defaultRandom().primaryKey(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  worktreePath: text("worktree_path"),
  branchName: text("branch_name")
});
export const messages = pgTable("messages", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id").references(() => conversations.id, { onDelete: "cascade" }).notNull(),
  role: messageRole("role").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});
export const agentTasks = pgTable("agent_tasks", {
  id: uuid("id").defaultRandom().primaryKey(),
  conversationId: uuid("conversation_id").references(() => conversations.id, { onDelete: "cascade" }).notNull(),
  type: agentTaskType("type").notNull(),
  status: agentTaskStatus("status").notNull(),
  request: text("request").notNull(),
  result: text("result"),
  externalUrl: text("external_url"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull()
});
export const agentTaskLogs = pgTable("agent_task_logs", {
  id: uuid("id").defaultRandom().primaryKey(),
  taskId: uuid("task_id").references(() => agentTasks.id, { onDelete: "cascade" }).notNull(),
  sequence: integer("sequence").notNull(),
  level: text("level").notNull(),
  eventType: text("event_type").notNull(),
  content: text("content").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull()
});
