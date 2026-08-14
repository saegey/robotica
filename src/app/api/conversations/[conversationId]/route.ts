import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { getDb } from "@/server/db";
import { agentTasks, conversations, messages } from "@/server/db/schema";
import type { WebsiteChangeResult } from "@/server/domain";

export async function GET(_: Request, { params }: { params: Promise<{ conversationId: string }> }) {
  const id = z.string().uuid().safeParse((await params).conversationId);
  if (!id.success) return Response.json({ error: "Invalid conversation id." }, { status: 400 });
  const db = getDb(); const [conversation] = await db.select().from(conversations).where(eq(conversations.id, id.data));
  if (!conversation) return Response.json({ error: "Conversation not found." }, { status: 404 });
  const [conversationMessages, tasks] = await Promise.all([
    db.select().from(messages).where(eq(messages.conversationId, id.data)).orderBy(asc(messages.createdAt)),
    db.select().from(agentTasks).where(eq(agentTasks.conversationId, id.data)).orderBy(asc(agentTasks.createdAt))
  ]);
  return Response.json({ conversation, messages: conversationMessages, tasks: tasks.map((task) => ({ ...task, result: task.result ? JSON.parse(task.result) as WebsiteChangeResult : null })) });
}
