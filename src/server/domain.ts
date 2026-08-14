export type ApprovalPolicy = "automatic" | "review" | "explicit";
export type TaskType = "website_change";
export type TaskStatus = "queued" | "running" | "awaiting_input" | "completed" | "failed" | "awaiting_review";

export interface WebsiteChangeResult {
  summary: string;
  branchName?: string;
  worktreePath?: string;
  changedFiles?: string[];
  pullRequestUrl?: string;
  testsPassed?: boolean;
  clarificationQuestion?: string;
  clarificationAnswer?: string;
}

export interface AgentTaskRecord {
  id: string;
  conversationId: string;
  type: TaskType;
  status: TaskStatus;
  request: string;
  result: WebsiteChangeResult | null;
  externalUrl: string | null;
  createdAt: Date;
  updatedAt: Date;
}
export interface AgentTaskLog { id: string; taskId: string; sequence: number; level: "info" | "error"; eventType: string; content: string; createdAt: Date; }
