import { randomUUID } from "node:crypto";
import type { AgentTaskLog, AgentTaskRecord, TaskStatus, WebsiteChangeResult } from "@/server/domain";
import type { TaskRepository } from "./repository";
export class MemoryTaskRepository implements TaskRepository {
  private records = new Map<string, AgentTaskRecord>();
  private logs = new Map<string, AgentTaskLog[]>();
  async create(input: Pick<AgentTaskRecord, "conversationId" | "type" | "status" | "request">) { const now = new Date(); const record: AgentTaskRecord = { ...input, id: randomUUID(), result: null, externalUrl: null, createdAt: now, updatedAt: now }; this.records.set(record.id, record); return record; }
  async update(id: string, patch: { status: TaskStatus; result?: WebsiteChangeResult | null; externalUrl?: string | null }) { const old = this.records.get(id); if (!old) throw new Error(`Task ${id} was not found.`); const record = { ...old, ...patch, result: patch.result === undefined ? old.result : patch.result, externalUrl: patch.externalUrl === undefined ? old.externalUrl : patch.externalUrl, updatedAt: new Date() }; this.records.set(id, record); return record; }
  async findById(id: string) { return this.records.get(id) ?? null; }
  async findAwaitingInput(conversationId: string) { return [...this.records.values()].filter((task) => task.conversationId === conversationId && task.status === "awaiting_input").sort((a, b) => b.updatedAt.getTime() - a.updatedAt.getTime())[0] ?? null; }
  async appendLog(taskId: string, log: Omit<AgentTaskLog, "id" | "taskId" | "sequence" | "createdAt">) { const entries = this.logs.get(taskId) ?? []; entries.push({ id: randomUUID(), taskId, sequence: entries.length + 1, createdAt: new Date(), ...log }); this.logs.set(taskId, entries); }
  async listLogs(taskId: string) { return this.logs.get(taskId) ?? []; }
}
