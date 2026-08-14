import { z } from "zod";

export const websiteChangeJobSchema = z.object({ taskId: z.string().uuid(), clarificationAnswer: z.string().trim().min(1).max(10_000).optional() });
export type WebsiteChangeJob = z.infer<typeof websiteChangeJobSchema>;
export interface JobQueue { enqueueWebsiteChange(job: WebsiteChangeJob): Promise<void>; }
