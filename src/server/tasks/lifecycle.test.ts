import { describe, expect, it } from "vitest";
import { canTransitionTask } from "./lifecycle";
import { futureTools } from "@/server/tools/future";
describe("task lifecycle", () => { it("permits only valid task progression", () => { expect(canTransitionTask("queued", "running")).toBe(true); expect(canTransitionTask("completed", "running")).toBe(false); }); it("marks financial and irreversible actions explicit", () => { expect(futureTools.sendInvoice.approvalPolicy).toBe("explicit"); expect(futureTools.createPullRequest.approvalPolicy).toBe("review"); }); });
