import { and, asc, desc, eq, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import { agentTaskLogs, agentTasks } from "@/server/db/schema";
import type { AgentTaskRecord, WebsiteChangeResult } from "@/server/domain";
import type { TaskRepository } from "./repository";

function map(row: typeof agentTasks.$inferSelect): AgentTaskRecord {
  return { ...row, result: row.result ? JSON.parse(row.result) as WebsiteChangeResult : null };
}
export const drizzleTaskRepository: TaskRepository = {
  async create(input) { const [row] = await getDb().insert(agentTasks).values(input).returning(); return map(row); },
  async update(id, patch) {
    const [row] = await getDb().update(agentTasks).set({ status: patch.status, result: patch.result === undefined ? undefined : JSON.stringify(patch.result), externalUrl: patch.externalUrl, updatedAt: new Date() }).where(eq(agentTasks.id, id)).returning();
    if (!row) throw new Error(`Task ${id} was not found.`); return map(row);
  },
  async findById(id) { const [row] = await getDb().select().from(agentTasks).where(eq(agentTasks.id, id)); return row ? map(row) : null; }
  ,async findAwaitingInput(conversationId) { const [row] = await getDb().select().from(agentTasks).where(and(eq(agentTasks.conversationId, conversationId), eq(agentTasks.status, "awaiting_input"))).orderBy(desc(agentTasks.updatedAt)).limit(1); return row ? map(row) : null; }
  ,async appendLog(taskId, log) { const db = getDb(); const [{ count }] = await db.select({ count: sql<number>`count(*)` }).from(agentTaskLogs).where(eq(agentTaskLogs.taskId, taskId)); await db.insert(agentTaskLogs).values({ taskId, sequence: Number(count) + 1, ...log, content: redact(log.content).slice(0, 100_000) }); }
  ,async listLogs(taskId) { return (await getDb().select().from(agentTaskLogs).where(eq(agentTaskLogs.taskId, taskId)).orderBy(asc(agentTaskLogs.sequence))).map((log) => ({ ...log, level: log.level as "info" | "error" })); }
};
function redact(content: string) { return content.replace(/(?:gh[psu]_[A-Za-z0-9_]{20,}|sk-[A-Za-z0-9_-]{20,}|Bearer\s+[A-Za-z0-9._-]+)/g, "[REDACTED]"); }
