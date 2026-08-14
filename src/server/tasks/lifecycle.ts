import type { TaskStatus } from "@/server/domain";
const transitions: Record<TaskStatus, readonly TaskStatus[]> = { queued: ["running"], running: ["awaiting_input", "completed", "failed", "awaiting_review"], awaiting_input: ["queued"], completed: [], failed: [], awaiting_review: [] };
export function canTransitionTask(from: TaskStatus, to: TaskStatus) { return transitions[from].includes(to); }
