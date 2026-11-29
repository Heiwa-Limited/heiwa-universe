import * as Context from "effect/Context";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Layer from "effect/Layer";
import * as Option from "effect/Option";
import * as Path from "effect/Path";
import * as Schema from "effect/Schema";

import { HEIWA_PROJECT_FILE_NAME, type HeiwaProjectFile } from "@heiwa/contracts";
import { HeiwaProjectFileFromJson } from "@heiwa/shared/heiwaProjectFile";

const decodeHeiwaProjectFileJson = Schema.decodeEffect(HeiwaProjectFileFromJson);

export class HeiwaProjectFileLoadError extends Schema.TaggedError<HeiwaProjectFileLoadError>()(
  "HeiwaProjectFileLoadError",
  {
    operation: Schema.Literals(["read", "decode"]),
    workspaceRoot: Schema.String,
    filePath: Schema.String,
    cause: Schema.Defect(),
  },
) {
  override get message(): string {
    return `Failed to ${this.operation} ${HEIWA_PROJECT_FILE_NAME} at ${this.filePath}.`;
  }
}

export class HeiwaProjectFileLoader extends Context.Service<
  HeiwaProjectFileLoader,
  {
    /** Never fails; missing/unreadable/invalid files return none, with warnings for invalid files. */
    readonly load: (workspaceRoot: string) => Effect.Effect<Option.Option<HeiwaProjectFile>>;
  }
>()("heiwa/project/HeiwaProjectFileLoader") {}

const logHeiwaProjectFileLoadError = (error: HeiwaProjectFileLoadError) =>
  Effect.logWarning(error).pipe(
    Effect.annotateLogs({
      operation: error.operation,
      workspaceRoot: error.workspaceRoot,
      filePath: error.filePath,
      errorTag: error._tag,
    }),
  );

/** @public */
export const make = Effect.gen(function* () {
  const fileSystem = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const load: HeiwaProjectFileLoader["Service"]["load"] = Effect.fn("HeiwaProjectFileLoader.load")(
    function* (workspaceRoot) {
      const filePath = path.join(workspaceRoot, HEIWA_PROJECT_FILE_NAME);
      const raw = yield* fileSystem.readFileString(filePath).pipe(
        Effect.asSome,
        Effect.catchTags({
          PlatformError: (error) =>
            error.reason._tag === "NotFound"
              ? Effect.succeed(Option.none<string>())
              : logHeiwaProjectFileLoadError(
                  new HeiwaProjectFileLoadError({
                    operation: "read",
                    workspaceRoot,
                    filePath,
                    cause: error,
                  }),
                ).pipe(Effect.as(Option.none<string>())),
        }),
      );
      if (Option.isNone(raw)) {
        return Option.none<HeiwaProjectFile>();
      }
      return yield* decodeHeiwaProjectFileJson(raw.value).pipe(
        Effect.asSome,
        Effect.catchTags({
          SchemaError: (error) =>
            logHeiwaProjectFileLoadError(
              new HeiwaProjectFileLoadError({
                operation: "decode",
                workspaceRoot,
                filePath,
                cause: error,
              }),
            ).pipe(Effect.as(Option.none<HeiwaProjectFile>())),
        }),
      );
    },
  );

  return HeiwaProjectFileLoader.of({ load });
});

export const layer = Layer.effect(HeiwaProjectFileLoader, make);
