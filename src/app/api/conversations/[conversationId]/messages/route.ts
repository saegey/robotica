import { getDb } from "@/server/db";
import { conversations, messages } from "@/server/db/schema";
import { runPvrAgent } from "@/server/agent/pvr-agent";
import { z } from "zod";
import { eq } from "drizzle-orm";

const bodySchema = z.object({ content: z.string().trim().min(1).max(10_000) });
export async function POST(request: Request, { params }: { params: Promise<{ conversationId: string }> }) {
  const { conversationId } = await params;
  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) return Response.json({ error: "Message content is required." }, { status: 400 });
  const db = getDb();
  await db.insert(messages).values({ conversationId, role: "user", content: parsed.data.content });
  try {
    const reply = await runPvrAgent(conversationId, parsed.data.content);
    const content = reply.kind === "task" ? `Website change ${reply.task.status}: ${reply.task.result?.summary ?? "Delegated to Codex."}` : reply.content;
    await db.insert(messages).values({ conversationId, role: reply.kind === "task" ? "tool" : "assistant", content });
    await db.update(conversations).set({ updatedAt: new Date() }).where(eq(conversations.id, conversationId));
    return Response.json(reply);
  } catch (error) {
    const content = error instanceof Error ? error.message : "Unable to run the agent.";
    await db.insert(messages).values({ conversationId, role: "assistant", content });
    return Response.json({ kind: "message", content }, { status: 500 });
  }
}
