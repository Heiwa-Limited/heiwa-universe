import * as Option from "effect/Option";
import { PRODUCT_DATA_DIRECTORY } from "@heiwa/shared/product";

export type JoinPath = (first: string, ...segments: string[]) => string;

function normalizeConfiguredBaseDir(heiwaHome: Option.Option<string>): Option.Option<string> {
  if (Option.isNone(heiwaHome)) {
    return Option.none();
  }
  const trimmed = heiwaHome.value.trim();
  return trimmed.length > 0 ? Option.some(trimmed) : Option.none();
}

export function resolveDesktopBaseDir(input: {
  readonly homeDirectory: string;
  readonly joinPath: JoinPath;
  readonly heiwaHome: Option.Option<string>;
}): string {
  return Option.getOrElse(normalizeConfiguredBaseDir(input.heiwaHome), () =>
    input.joinPath(input.homeDirectory, PRODUCT_DATA_DIRECTORY),
  );
}

export function resolveDesktopStateDir(input: {
  readonly baseDir: string;
  readonly isDevelopment: boolean;
  readonly joinPath: JoinPath;
  readonly heiwaHome: Option.Option<string>;
}): string {
  const useDevSubdir =
    input.isDevelopment && Option.isNone(normalizeConfiguredBaseDir(input.heiwaHome));
  return input.joinPath(input.baseDir, useDevSubdir ? "dev" : "userdata");
}
