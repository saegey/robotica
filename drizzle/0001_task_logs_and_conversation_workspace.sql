ALTER TABLE "conversations" ADD COLUMN "worktree_path" text;
ALTER TABLE "conversations" ADD COLUMN "branch_name" text;
CREATE TABLE "agent_task_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "task_id" uuid NOT NULL REFERENCES "agent_tasks"("id") ON DELETE cascade,
  "sequence" integer NOT NULL,
  "level" text NOT NULL,
  "event_type" text NOT NULL,
  "content" text NOT NULL,
  "created_at" timestamp with time zone DEFAULT now() NOT NULL
);
