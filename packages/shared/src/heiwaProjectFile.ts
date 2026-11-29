import * as Exit from "effect/Exit";
import * as Schema from "effect/Schema";

import { HeiwaProjectFile, HEIWA_PROJECT_FILE_SCHEMA_URL } from "@heiwa/contracts";

import { fromLenientJson } from "./schemaJson.ts";

export const HeiwaProjectFileFromJson = fromLenientJson(HeiwaProjectFile);

const decodeHeiwaProjectFile = Schema.decodeExit(HeiwaProjectFileFromJson);

export function parseHeiwaProjectFile(contents: string): HeiwaProjectFile | null {
  const decoded = decodeHeiwaProjectFile(contents);
  return Exit.isSuccess(decoded) ? decoded.value : null;
}

export function buildHeiwaProjectFileJsonSchema(): Record<string, unknown> {
  const document = Schema.toJsonSchemaDocument(HeiwaProjectFile, { onExcessProperty: "error" });
  const jsonSchema: Record<string, unknown> = {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    $id: HEIWA_PROJECT_FILE_SCHEMA_URL,
    ...document.schema,
  };
  if (document.definitions && Object.keys(document.definitions).length > 0) {
    jsonSchema.$defs = document.definitions;
  }
  return jsonSchema;
}
