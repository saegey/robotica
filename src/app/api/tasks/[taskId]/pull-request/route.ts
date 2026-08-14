import { z } from "zod";
import { drizzleTaskRepository } from "@/server/tasks/drizzle-repository";
import { GitHubDraftPullRequestService } from "@/server/github/draft-pull-request";

export async function POST(_: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const parsed = z.string().uuid().safeParse((await params).taskId);
  if (!parsed.success) return Response.json({ error: "Invalid task id." }, { status: 400 });
  try { return Response.json(await new GitHubDraftPullRequestService(drizzleTaskRepository).create(parsed.data)); }
  catch (error) { return Response.json({ error: error instanceof Error ? error.message : "Unable to create draft pull request." }, { status: 400 }); }
}
