import { z } from "zod";
import type { ApprovalPolicy } from "@/server/domain";

export interface ToolDefinition<TInput extends z.ZodType, TOutput> {
  name: string; description: string; input: TInput; approvalPolicy: ApprovalPolicy; execute(input: z.infer<TInput>): Promise<TOutput>;
}
export const createWebsiteChangeInput = z.object({ request: z.string().trim().min(1).max(10_000) });
export const getWebsiteChangeStatusInput = z.object({ taskId: z.string().uuid() });
export const unsupportedToolNames = ["createInvoice", "sendInvoice", "createEvent", "updateEvent", "getEvent", "searchEvents", "createPullRequest", "getPullRequest"] as const;
