import {
  HEIWA_PROJECT_FILE_NAME,
  type EnvironmentId,
  type HeiwaProjectFile,
  type HeiwaProjectFileScript,
} from "@heiwa/contracts";
import { parseHeiwaProjectFile } from "@heiwa/shared/heiwaProjectFile";

import { useProjectFileQuery } from "~/components/files/projectFilesQueryState";

const NO_SCRIPTS: ReadonlyArray<HeiwaProjectFileScript> = [];

export interface HeiwaProjectFileState {
  status: "loading" | "missing" | "invalid" | "valid";
  file: HeiwaProjectFile | null;
  scripts: ReadonlyArray<HeiwaProjectFileScript>;
}

export function useHeiwaProjectFileState(
  environmentId: EnvironmentId,
  cwd: string | null,
): HeiwaProjectFileState {
  const query = useProjectFileQuery(
    environmentId,
    cwd ?? "",
    HEIWA_PROJECT_FILE_NAME,
    cwd !== null,
  );
  const contents = query.data && !query.data.truncated ? query.data.contents : null;
  const isPending = query.isPending;
  if (contents === null) {
    return {
      status: isPending ? "loading" : "missing",
      file: null,
      scripts: NO_SCRIPTS,
    } as const;
  }
  const file = parseHeiwaProjectFile(contents);
  if (file === null) {
    return { status: "invalid", file: null, scripts: NO_SCRIPTS } as const;
  }
  return { status: "valid", file, scripts: file.scripts ?? NO_SCRIPTS } as const;
}

export function useHeiwaProjectFileScripts(
  environmentId: EnvironmentId,
  cwd: string | null,
): ReadonlyArray<HeiwaProjectFileScript> {
  return useHeiwaProjectFileState(environmentId, cwd).scripts;
}
