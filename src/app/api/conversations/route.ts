import { getDb } from "@/server/db";
import { conversations } from "@/server/db/schema";
import { desc } from "drizzle-orm";
export async function GET() {
  return Response.json(await getDb().select().from(conversations).orderBy(desc(conversations.updatedAt)).limit(20));
}
export async function POST() {
  const [conversation] = await getDb().insert(conversations).values({}).returning();
  return Response.json(conversation, { status: 201 });
}
