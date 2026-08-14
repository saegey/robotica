import { extractGroovenetSearchQuery, routeIntent } from "./router";
import { websiteChangeToolForConversation } from "@/server/tools/website-change";
import { formatGroovenetTrackSearch, searchGroovenetTracksTool } from "@/server/tools/groovenet";
import { groovenetClientFromEnvironment } from "@/server/groovenet/client";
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
  const intent = routeIntent(message);
  if (intent === "groovenet_track_search") {
    const query = extractGroovenetSearchQuery(message);
    if (!query) return { kind: "message", content: "What would you like to search for in Groovenet?" };
    const tool = searchGroovenetTracksTool(groovenetClientFromEnvironment());
    return { kind: "message", content: formatGroovenetTrackSearch(await tool.execute({ query, limit: 10 })) };
  }
  if (intent !== "website_change") return { kind: "message", content: "I can currently delegate website changes and search Groovenet tracks. Invoice, event, and GitHub tools are intentionally not implemented yet." };
  const tool = await websiteChangeToolForConversation(conversationId);
  return { kind: "task", task: await tool.execute({ request: message }) };
}
