import { makeWorkerUtils, type WorkerUtils } from "graphile-worker";
import type { JobQueue, WebsiteChangeJob } from "./contracts";

let workerUtils: Promise<WorkerUtils> | undefined;
async function getWorkerUtils() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required to queue background work.");
  workerUtils ??= makeWorkerUtils({ connectionString }).then(async (utils) => { await utils.migrate(); return utils; });
  return workerUtils;
}
export const graphileJobQueue: JobQueue = {
  async enqueueWebsiteChange(job: WebsiteChangeJob) {
    await (await getWorkerUtils()).addJob("website-change", job, { maxAttempts: 3, jobKey: `website-change:${job.taskId}`, jobKeyMode: "unsafe_dedupe" });
  }
};
