import { z } from "zod";
import { drizzleTaskRepository } from "@/server/tasks/drizzle-repository";

export async function GET(_: Request, { params }: { params: Promise<{ taskId: string }> }) {
  const parsed = z.string().uuid().safeParse((await params).taskId);
  if (!parsed.success) return Response.json({ error: "Invalid task id." }, { status: 400 });
  const task = await drizzleTaskRepository.findById(parsed.data);
  return task ? Response.json(task) : Response.json({ error: "Task not found." }, { status: 404 });
}
