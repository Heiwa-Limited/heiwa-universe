import {
  HEIWA_PROJECT_FILE_NAME,
  type EnvironmentId,
  type HeiwaProjectFile,
} from "@heiwa/contracts";
import { parseHeiwaProjectFile } from "@heiwa/shared/heiwaProjectFile";
import { executeAtomQuery } from "@heiwa/client-runtime/state/runtime";

import {
  getProjectFileQueryAtom,
  resolveProjectFileQueryData,
} from "~/components/files/projectFilesQueryState";
import { appAtomRegistry } from "~/rpc/atomRegistry";

export async function readHeiwaProjectFile(
  environmentId: EnvironmentId,
  workspaceRoot: string,
): Promise<HeiwaProjectFile | null> {
  const result = await executeAtomQuery(
    appAtomRegistry,
    getProjectFileQueryAtom(environmentId, workspaceRoot, HEIWA_PROJECT_FILE_NAME),
    { reportDefect: false, reportFailure: false },
  );
  const data = resolveProjectFileQueryData(
    environmentId,
    workspaceRoot,
    HEIWA_PROJECT_FILE_NAME,
    result._tag === "Success" ? result.value : null,
  );
  if (data === null || data.exists === false || data.truncated) return null;
  return parseHeiwaProjectFile(data.contents);
}
