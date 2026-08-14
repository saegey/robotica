import { Codex } from "@openai/codex-sdk";
import { z } from "zod";
import type { CodingAgent, CodingAgentRequest, CodingAgentResult } from "./types";

const codingResultSchema = z.object({
  summary: z.string().min(1), branchName: z.string().min(1).optional(),
  pullRequestUrl: z.url().optional(), testsPassed: z.boolean().optional()
  ,clarificationQuestion: z.string().min(1).optional()
});
export function parseCodingResult(finalResponse: string): CodingAgentResult {
  try { const parsed = codingResultSchema.safeParse(JSON.parse(finalResponse)); if (parsed.success) return parsed.data; } catch { /* Codex may return ordinary text on failure. */ }
  return { summary: finalResponse };
}

/** Local adapter. A remote executor can implement CodingAgent without changing tools. */
export class CodexCodingAgent implements CodingAgent {
  async execute(input: CodingAgentRequest): Promise<CodingAgentResult> {
    const codex = new Codex();
    const thread = codex.startThread({ workingDirectory: input.repositoryPath, approvalPolicy: "never", sandboxMode: "workspace-write" });
    const streamed = await thread.runStreamed(`You are working on the Public Vinyl Radio website. Implement this request: ${input.request}\n\nBefore making changes, determine whether essential information is missing. If it is, do not change files. Ask one concise, answerable question and return JSON only: {"summary":"why this is needed","clarificationQuestion":"your question"}. Otherwise inspect the repository, make the focused change, and run relevant tests. Return JSON only: {"summary":"concise summary","branchName":"current branch if known","testsPassed":true|false}. Omit unknown optional fields. Do not create or open a pull request.`);
    let finalResponse = "";
    for await (const event of streamed.events) {
      if (event.type === "item.completed") {
        if (event.item.type === "command_execution") await input.onLog?.({ level: event.item.exit_code === 0 ? "info" : "error", eventType: "command", content: `$ ${event.item.command}\n${event.item.aggregated_output}` });
        if (event.item.type === "agent_message") finalResponse = event.item.text;
        if (event.item.type === "error") await input.onLog?.({ level: "error", eventType: "codex_error", content: event.item.message });
      }
    }
    return parseCodingResult(finalResponse || "Codex did not return a final response.");
  }
}
