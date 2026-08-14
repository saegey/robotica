import { describe, expect, it } from "vitest";
import { GitWorktreeManager, type CommandRunner } from "./worktree";

describe("GitWorktreeManager", () => {
  it("creates an isolated task branch from committed HEAD", async () => {
    const calls: string[][] = [];
    const runner: CommandRunner = { run: async (_, args) => { calls.push(args); if (args[0] === "status") return " M src/index.ts\n?? src/new.ts\n"; if (args[0] === "show-ref") throw new Error("not found"); return args[0] === "rev-parse" ? "true\n" : ""; } };
    const worktree = await new GitWorktreeManager(runner).create("/tmp/pvr-site", "12345678-0000-0000-0000-000000000000", "/tmp/pvr-worktrees");
    expect(worktree.branchName).toBe("pvr-assistant/12345678");
    expect(calls).toContainEqual(["worktree", "add", "-b", "pvr-assistant/12345678", "/tmp/pvr-worktrees/12345678-0000-0000-0000-000000000000", "HEAD"]);
    await expect(worktree.changedFiles()).resolves.toEqual(["src/index.ts", "src/new.ts"]);
  });
});
