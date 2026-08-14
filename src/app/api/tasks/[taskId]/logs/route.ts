import { z } from "zod";
import { drizzleTaskRepository } from "@/server/tasks/drizzle-repository";
export async function GET(_: Request, { params }: { params: Promise<{ taskId: string }> }) { const taskId = z.string().uuid().safeParse((await params).taskId); if (!taskId.success) return Response.json({ error: "Invalid task id." }, { status: 400 }); return Response.json(await drizzleTaskRepository.listLogs(taskId.data)); }
