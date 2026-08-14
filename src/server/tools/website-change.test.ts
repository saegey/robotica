import { describe, expect, it } from "vitest";
import { createWebsiteChangeInput } from "./contracts";
import { createWebsiteChangeTool } from "./website-change";
import { MemoryTaskRepository } from "@/server/tasks/memory-repository";
import { parseCodingResult } from "@/server/coding-agent/codex";
import { executeWebsiteChangeJob } from "@/server/jobs/website-change-worker";
describe("createWebsiteChange", () => {
  it("validates input", () => expect(() => createWebsiteChangeInput.parse({ request: " " })).toThrow());
  it("persists a queued task and enqueues it", async () => {
    const tasks = new MemoryTaskRepository(); const jobs = { enqueueWebsiteChange: async () => {} };
    const tool = createWebsiteChangeTool({ tasks, jobs, conversationId: "conversation" });
    const task = await tool.execute({ request: "Add Inner Signals" });
    expect(task.status).toBe("queued");
  });
  it("has the worker complete a queued task", async () => {
    const tasks = new MemoryTaskRepository(); const task = await tasks.create({ conversationId: "conversation", type: "website_change", status: "queued", request: "Add Inner Signals" });
    await executeWebsiteChangeJob({ taskId: task.id }, { tasks, repositoryPath: "/tmp/pvr-site", codingAgent: { execute: async () => ({ summary: "Updated event page.", testsPassed: true }) }, worktrees: { create: async () => ({ path: "/tmp/worktree", branchName: "pvr-assistant/example", changedFiles: async () => ["src/event.ts"] }) } });
    expect(await tasks.findById(task.id)).toMatchObject({ status: "completed", result: { branchName: "pvr-assistant/example", changedFiles: ["src/event.ts"] } });
  });
  it("preserves structured Codex metadata when returned", () => {
    expect(parseCodingResult('{"summary":"Done","branchName":"codex/event","testsPassed":true}')).toEqual({ summary: "Done", branchName: "codex/event", testsPassed: true });
  });
});
