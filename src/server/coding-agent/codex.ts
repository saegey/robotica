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

const reasoningEffortSchema = z.enum(["minimal", "low", "medium", "high", "xhigh"]);

export function resolveCodexConfiguration(environment: Record<string, string | undefined> = process.env) {
  const model = z.string().trim().min(1).parse(environment.PVR_CODEX_MODEL ?? "gpt-5.2-codex");
  const reasoningEffort = reasoningEffortSchema.parse(environment.PVR_CODEX_REASONING_EFFORT ?? "high");
  return { model, reasoningEffort };
}

function sandboxMode() {
  const parsed = z.enum(["read-only", "workspace-write", "danger-full-access"]).safeParse(process.env.PVR_CODEX_SANDBOX_MODE ?? "workspace-write");
  if (!parsed.success) throw new Error("PVR_CODEX_SANDBOX_MODE must be read-only, workspace-write, or danger-full-access.");
  return parsed.data;
}

/** Local adapter. A remote executor can implement CodingAgent without changing tools. */
export class CodexCodingAgent implements CodingAgent {
  async execute(input: CodingAgentRequest): Promise<CodingAgentResult> {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey) throw new Error("OPENAI_API_KEY is required to run Codex website changes.");
    const configuration = resolveCodexConfiguration();
    await input.onLog?.({ level: "info", eventType: "codex_configuration", content: `Model: ${configuration.model}\nReasoning effort: ${configuration.reasoningEffort}` });
    const codex = new Codex({ apiKey });
    const thread = codex.startThread({ workingDirectory: input.repositoryPath, approvalPolicy: "never", sandboxMode: sandboxMode(), model: configuration.model, modelReasoningEffort: configuration.reasoningEffort });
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
