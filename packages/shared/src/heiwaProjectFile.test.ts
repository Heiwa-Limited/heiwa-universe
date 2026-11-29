import * as NodeServices from "@effect/platform-node/NodeServices";
import { assert, it as effectIt } from "@effect/vitest";
import * as Effect from "effect/Effect";
import * as FileSystem from "effect/FileSystem";
import * as Schema from "effect/Schema";
import { describe, expect, it } from "vite-plus/test";

import {
  buildHeiwaProjectFileJsonSchema,
  parseHeiwaProjectFile,
  HeiwaProjectFileFromJson,
} from "./heiwaProjectFile.ts";

const decodeJson = Schema.decodeUnknownSync(HeiwaProjectFileFromJson);

describe("HeiwaProjectFileFromJson", () => {
  it("decodes lenient JSONC with comments and trailing commas", () => {
    const decoded = decodeJson(`{
      // team scripts
      "iconPath": "assets/logo.svg",
      "scripts": [
        { "name": "Dev", "command": "pnpm dev", },
      ],
    }`);

    expect(decoded.iconPath).toBe("assets/logo.svg");
    expect(decoded.scripts?.[0]).toEqual({ name: "Dev", command: "pnpm dev" });
  });
});

describe("parseHeiwaProjectFile", () => {
  it("reads project defaults from JSONC with a URL in a block comment", () => {
    expect(
      parseHeiwaProjectFile(`{
        /* See https://raw.githubusercontent.com/Heiwa-Limited/heiwa-universe/main/schemas/heiwa.json */
        "defaultThreadEnvMode": "worktree"
      }`),
    ).toEqual({ defaultThreadEnvMode: "worktree" });
  });
});

effectIt.layer(NodeServices.layer)("schemas/heiwa.json", (it) => {
  // The checked-in schema is what `$schema` in heiwa.json points at; regenerate it from the contract.
  it.effect("matches the project file contract", () =>
    Effect.gen(function* () {
      const fs = yield* FileSystem.FileSystem;
      const published = yield* fs.readFileString(
        new URL("../../../schemas/heiwa.json", import.meta.url).pathname,
      );
      assert.deepStrictEqual(JSON.parse(published), buildHeiwaProjectFileJsonSchema());
    }),
  );
});
