import type { AgentTaskRecord } from "@/server/domain";
import type { JobQueue } from "@/server/jobs/contracts";
import type { TaskRepository } from "@/server/tasks/repository";
import { createWebsiteChangeInput, getWebsiteChangeStatusInput, type ToolDefinition } from "./contracts";

export function createWebsiteChangeTool(deps: { tasks: TaskRepository; jobs: JobQueue; conversationId: string }): ToolDefinition<typeof createWebsiteChangeInput, AgentTaskRecord> {
  return { name: "createWebsiteChange", description: "Queue a requested PVR website change for the coding agent.", input: createWebsiteChangeInput, approvalPolicy: "automatic",
    async execute(raw) {
      const input = createWebsiteChangeInput.parse(raw);
      const task = await deps.tasks.create({ conversationId: deps.conversationId, type: "website_change", status: "queued", request: input.request });
      try {
        await deps.jobs.enqueueWebsiteChange({ taskId: task.id });
        return task;
      } catch (error) {
        return deps.tasks.update(task.id, { status: "failed", result: { summary: error instanceof Error ? error.message : "Coding agent failed." } });
      }
    }
  };
}
export function getWebsiteChangeStatusTool(tasks: TaskRepository): ToolDefinition<typeof getWebsiteChangeStatusInput, AgentTaskRecord | null> {
  return { name: "getWebsiteChangeStatus", description: "Get a website-change task.", input: getWebsiteChangeStatusInput, approvalPolicy: "automatic", execute: ({ taskId }) => tasks.findById(taskId) };
}
export async function websiteChangeToolForConversation(conversationId: string) {
  const [{ drizzleTaskRepository }, { graphileJobQueue }] = await Promise.all([
    import("@/server/tasks/drizzle-repository"), import("@/server/jobs/graphile-queue")
  ]);
  return createWebsiteChangeTool({ tasks: drizzleTaskRepository, jobs: graphileJobQueue, conversationId });
}
