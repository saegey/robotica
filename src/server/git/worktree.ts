import { access, mkdir } from "node:fs/promises";
import path from "node:path";
import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
export interface CommandRunner { run(command: string, args: string[], cwd: string): Promise<string>; }
const shellRunner: CommandRunner = { async run(command, args, cwd) { const { stdout } = await execFileAsync(command, args, { cwd, maxBuffer: 10 * 1024 * 1024 }); return stdout; } };

export interface Worktree {
  branchName: string;
  path: string;
  changedFiles(): Promise<string[]>;
}

export class GitWorktreeManager {
  constructor(private readonly runner: CommandRunner = shellRunner) {}

  async create(repositoryPath: string, conversationId: string, worktreeRoot = defaultWorktreeRoot(repositoryPath)): Promise<Worktree> {
    await this.assertGitRepository(repositoryPath);
    const branchName = `pvr-assistant/${conversationId.slice(0, 8)}`;
    const worktreePath = path.join(worktreeRoot, conversationId);
    try { await access(worktreePath); return { branchName, path: worktreePath, changedFiles: async () => this.changedFiles(worktreePath) }; } catch (error) { if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error; }
    await mkdir(worktreeRoot, { recursive: true });
    const branchExists = await this.runner.run("git", ["show-ref", "--verify", "--quiet", `refs/heads/${branchName}`], repositoryPath).then(() => true).catch(() => false);
    if (branchExists) throw new Error(`Branch already exists: ${branchName}`);
    await this.runner.run("git", ["worktree", "add", "-b", branchName, worktreePath, "HEAD"], repositoryPath);
    return { branchName, path: worktreePath, changedFiles: async () => {
      return this.changedFiles(worktreePath);
    } };
  }
  private async changedFiles(worktreePath: string) { const output = await this.runner.run("git", ["status", "--short"], worktreePath); return output.split("\n").filter(Boolean).map((line) => line.slice(3)); }

  private async assertGitRepository(repositoryPath: string) {
    const output = await this.runner.run("git", ["rev-parse", "--is-inside-work-tree"], repositoryPath);
    if (output.trim() !== "true") throw new Error(`PVR_WEBSITE_REPO_PATH is not a Git worktree: ${repositoryPath}`);
  }
}
function defaultWorktreeRoot(repositoryPath: string) { return process.env.PVR_WORKTREE_ROOT ?? path.join(path.dirname(repositoryPath), ".pvr-assistant-worktrees"); }
