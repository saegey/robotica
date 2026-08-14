import { routeIntent } from "./router";
import { websiteChangeToolForConversation } from "@/server/tools/website-change";
import type { AgentTaskRecord } from "@/server/domain";

export type AgentResponse = { kind: "task"; task: AgentTaskRecord } | { kind: "message"; content: string };
export async function runPvrAgent(conversationId: string, message: string): Promise<AgentResponse> {
  const [{ drizzleTaskRepository }, { graphileJobQueue }] = await Promise.all([import("@/server/tasks/drizzle-repository"), import("@/server/jobs/graphile-queue")]);
  const awaitingInput = await drizzleTaskRepository.findAwaitingInput(conversationId);
  if (awaitingInput) {
    const task = await drizzleTaskRepository.update(awaitingInput.id, { status: "queued", result: { ...awaitingInput.result!, clarificationAnswer: message } });
    await graphileJobQueue.enqueueWebsiteChange({ taskId: task.id, clarificationAnswer: message });
    return { kind: "task", task };
  }
  if (routeIntent(message) !== "website_change") return { kind: "message", content: "I can currently delegate website changes. Invoice, event, and GitHub tools are intentionally not implemented yet." };
  const tool = await websiteChangeToolForConversation(conversationId);
  return { kind: "task", task: await tool.execute({ request: message }) };
}
