import { drizzleTaskRepository } from "@/server/tasks/drizzle-repository";
import type { CodingAgent } from "@/server/coding-agent/types";
import type { TaskRepository } from "@/server/tasks/repository";
import { websiteChangeJobSchema } from "./contracts";
import { GitWorktreeManager } from "@/server/git/worktree";

type WorkerDependencies = { tasks: TaskRepository; codingAgent: CodingAgent; repositoryPath: string; worktrees: Pick<GitWorktreeManager, "create"> };
export async function executeWebsiteChangeJob(raw: unknown, providedDeps?: WorkerDependencies) {
  const deps = providedDeps ?? await defaultDependencies();
  const { taskId, clarificationAnswer } = websiteChangeJobSchema.parse(raw);
  if (!deps.repositoryPath) throw new Error("PVR_WEBSITE_REPO_PATH is required for website changes.");
  const task = await deps.tasks.findById(taskId);
  if (!task) throw new Error(`Task ${taskId} was not found.`);
  if (task.status === "completed" || task.status === "awaiting_review") return;
  await deps.tasks.update(task.id, { status: "running" });
  try {
    const worktree = await deps.worktrees.create(deps.repositoryPath, task.conversationId);
    await deps.tasks.update(task.id, { status: "running", result: { summary: "Created isolated coding worktree.", branchName: worktree.branchName, worktreePath: worktree.path } });
    const request = clarificationAnswer ? `${task.request}\n\nThe operator answered your clarification: ${clarificationAnswer}` : task.request;
    const result = await deps.codingAgent.execute({ request, repositoryPath: worktree.path, taskId, onLog: (log) => deps.tasks.appendLog(taskId, log) });
    if (result.clarificationQuestion) {
      await deps.tasks.update(task.id, { status: "awaiting_input", result: { ...result, branchName: worktree.branchName, worktreePath: worktree.path, clarificationQuestion: result.clarificationQuestion, clarificationAnswer } });
      return;
    }
    await deps.tasks.update(task.id, { status: result.pullRequestUrl ? "awaiting_review" : "completed", result: { ...result, branchName: result.branchName ?? worktree.branchName, worktreePath: worktree.path, changedFiles: await worktree.changedFiles() }, externalUrl: result.pullRequestUrl ?? null });
  } catch (error) {
    await deps.tasks.update(task.id, { status: "failed", result: { summary: error instanceof Error ? error.message : "Coding agent failed." } });
    throw error;
  }
}
async function defaultDependencies(): Promise<WorkerDependencies> {
  const { CodexCodingAgent } = await import("@/server/coding-agent/codex");
  return { tasks: drizzleTaskRepository, codingAgent: new CodexCodingAgent(), repositoryPath: process.env.PVR_WEBSITE_REPO_PATH ?? "", worktrees: new GitWorktreeManager() };
}
