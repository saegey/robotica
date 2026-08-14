import type { AgentTaskLog, AgentTaskRecord, TaskStatus, WebsiteChangeResult } from "@/server/domain";

export interface TaskRepository {
  create(input: Pick<AgentTaskRecord, "conversationId" | "type" | "status" | "request">): Promise<AgentTaskRecord>;
  update(id: string, patch: { status: TaskStatus; result?: WebsiteChangeResult | null; externalUrl?: string | null }): Promise<AgentTaskRecord>;
  findById(id: string): Promise<AgentTaskRecord | null>;
  findAwaitingInput(conversationId: string): Promise<AgentTaskRecord | null>;
  appendLog(taskId: string, log: Omit<AgentTaskLog, "id" | "taskId" | "sequence" | "createdAt">): Promise<void>;
  listLogs(taskId: string): Promise<AgentTaskLog[]>;
}
