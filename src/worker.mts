import { run, runMigrations, type TaskList } from "graphile-worker";
import { executeWebsiteChangeJob } from "@/server/jobs/website-change-worker";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required to start the worker.");
const options = { connectionString, taskList: { "website-change": (payload: unknown) => executeWebsiteChangeJob(payload) } satisfies TaskList, concurrency: 1 };
async function main() {
  if (process.argv.includes("--migrate")) await runMigrations(options);
  else await run(options);
}
void main().catch((error: unknown) => { console.error(error); process.exitCode = 1; });
