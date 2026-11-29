import {
  threadRuntimeCanArchive,
  type ThreadRuntimeSummary,
} from "@heiwa/client-runtime/state/models";

export function threadCanArchive(runtime: ThreadRuntimeSummary | null | undefined): boolean {
  return threadRuntimeCanArchive(runtime);
}
