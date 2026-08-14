export interface CodingAgentRequest { request: string; repositoryPath: string; taskId: string; onLog?: (log: { level: "info" | "error"; eventType: string; content: string }) => Promise<void>; }
export interface CodingAgentResult { summary: string; branchName?: string; worktreePath?: string; changedFiles?: string[]; pullRequestUrl?: string; testsPassed?: boolean; clarificationQuestion?: string; }
export interface CodingAgent { execute(request: CodingAgentRequest): Promise<CodingAgentResult>; }
