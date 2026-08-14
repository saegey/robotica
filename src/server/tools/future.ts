import { z } from "zod";
import type { ApprovalPolicy } from "@/server/domain";
import type { ToolDefinition } from "./contracts";

/** Explicit contracts for intentionally unsupported future capabilities. */
function unsupported(name: string, approvalPolicy: ApprovalPolicy): ToolDefinition<z.ZodObject<{}>, never> {
  return { name, description: `${name} is not implemented in the initial PVR Assistant release.`, input: z.object({}), approvalPolicy, async execute() { throw new Error(`${name} is unsupported.`); } };
}
export const futureTools = {
  createInvoice: unsupported("createInvoice", "automatic"), sendInvoice: unsupported("sendInvoice", "explicit"),
  createEvent: unsupported("createEvent", "automatic"), updateEvent: unsupported("updateEvent", "automatic"),
  getEvent: unsupported("getEvent", "automatic"), searchEvents: unsupported("searchEvents", "automatic"),
  createPullRequest: unsupported("createPullRequest", "review"), getPullRequest: unsupported("getPullRequest", "automatic")
} as const;
