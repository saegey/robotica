import { App } from "octokit";
import { chmod, rm, writeFile } from "node:fs/promises";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import path from "node:path";
import os from "node:os";
import type { AgentTaskRecord, WebsiteChangeResult } from "@/server/domain";
import type { TaskRepository } from "@/server/tasks/repository";

const execFileAsync = promisify(execFile);
export interface DraftPullRequestService { create(taskId: string): Promise<AgentTaskRecord>; }

export class GitHubDraftPullRequestService implements DraftPullRequestService {
  constructor(private readonly tasks: TaskRepository) {}
  async create(taskId: string) {
    const task = await this.tasks.findById(taskId);
    if (!task || task.type !== "website_change") throw new Error("Website change task not found.");
    if (task.status !== "completed" || !task.result?.branchName || !task.result.worktreePath) throw new Error("Only completed website changes with an isolated branch can be submitted for review.");
    if (task.externalUrl) return task;
    const repo = parseRepository(required("PVR_WEBSITE_GITHUB_REPO"));
    const app = new App({ appId: required("GITHUB_APP_ID"), privateKey: required("GITHUB_PRIVATE_KEY") });
    const installationOctokit = await app.getInstallationOctokit(Number(required("GITHUB_INSTALLATION_ID")));
    const authentication = await installationOctokit.auth({ type: "installation" }) as { token?: string };
    if (!authentication.token) throw new Error("Could not obtain a GitHub installation token.");
    await commitAndPush(task, authentication.token, repo);
    const title = `PVR: ${task.request.slice(0, 100)}`;
    const pullRequest = await installationOctokit.request("POST /repos/{owner}/{repo}/pulls", { owner: repo.owner, repo: repo.repo, title, head: task.result.branchName, base: await defaultBranch(installationOctokit, repo), body: draftBody(task.result), draft: true }) as { data: { html_url: string } };
    return this.tasks.update(task.id, { status: "awaiting_review", result: { ...task.result, pullRequestUrl: pullRequest.data.html_url }, externalUrl: pullRequest.data.html_url });
  }
}
function required(name: string) { const value = process.env[name]; if (!value) throw new Error(`${name} is required for GitHub pull requests.`); return value.replace(/\\n/g, "\n"); }
function parseRepository(value: string) { const [owner, repo, extra] = value.split("/"); if (!owner || !repo || extra) throw new Error("PVR_WEBSITE_GITHUB_REPO must be in owner/repository format."); return { owner, repo }; }
async function defaultBranch(octokit: Awaited<ReturnType<App["getInstallationOctokit"]>>, repo: { owner: string; repo: string }) { return (await octokit.request("GET /repos/{owner}/{repo}", repo) as { data: { default_branch: string } }).data.default_branch; }
async function commitAndPush(task: AgentTaskRecord, token: string, repo: { owner: string; repo: string }) {
  const result = task.result as WebsiteChangeResult;
  const cwd = result.worktreePath!;
  const status = await git(["status", "--porcelain"], cwd);
  if (status.trim()) {
    await git(["add", "--all"], cwd);
    await git(["-c", "user.name=PVR Assistant", "-c", "user.email=pvr-assistant@users.noreply.github.com", "commit", "-m", `PVR Assistant: ${task.request.slice(0, 72)}`], cwd);
  }
  const askpassPath = path.join(os.tmpdir(), `pvr-git-askpass-${task.id}`);
  await writeFile(askpassPath, "#!/bin/sh\ncase \"$1\" in *Username*) printf '%s' 'x-access-token' ;; *) printf '%s' \"$PVR_GITHUB_TOKEN\" ;; esac\n", { mode: 0o700 }); await chmod(askpassPath, 0o700);
  try { await execFileAsync("git", ["push", `https://x-access-token@github.com/${repo.owner}/${repo.repo}.git`, result.branchName!], { cwd, env: { ...process.env, GIT_ASKPASS: askpassPath, GIT_TERMINAL_PROMPT: "0", PVR_GITHUB_TOKEN: token } }); }
  finally { await rm(askpassPath, { force: true }); }
}
async function git(args: string[], cwd: string) { return (await execFileAsync("git", args, { cwd })).stdout; }
function draftBody(result: WebsiteChangeResult) { return [`Automated website change prepared by PVR Assistant.`, "", result.summary, "", "Changed files:", ...(result.changedFiles?.map((file) => `- ${file}`) ?? ["- Not captured"]), "", `Tests passed: ${result.testsPassed === true ? "yes" : "not reported"}`].join("\n"); }
