import { describe, expect, it } from "vite-plus/test";

import {
  HEIWA_MCP_TOOL_NAMES,
  resolveHeiwaMcpSummaryAction,
  resolveHeiwaMcpToolDefinition,
  resolveHeiwaMcpToolPresentation,
} from "./heiwaMcpToolPresentation.ts";

describe("resolveHeiwaMcpToolPresentation", () => {
  it("recognizes every Heiwa tool across provider prefixes and completion suffixes", () => {
    for (const tool of HEIWA_MCP_TOOL_NAMES) {
      const presentation = resolveHeiwaMcpToolPresentation(tool);
      for (const prefix of [
        "mcp__heiwa__",
        "heiwa.",
        "heiwa/",
        "heiwa:",
        "mcp_heiwa_",
        "Heiwa ",
        "heiwa · ",
      ]) {
        expect(resolveHeiwaMcpToolPresentation(`${prefix}${tool} completed`), tool).toEqual(
          presentation,
        );
      }
      expect(resolveHeiwaMcpToolPresentation(`mcp__another-server__${tool}`), tool).toBeNull();
    }
  });

  it("matches OpenCode 2's per-thread server names, whose thread ids hold underscores", () => {
    expect(
      resolveHeiwaMcpToolPresentation("heiwa-thread_opencode2-adapter_delegate_task")?.displayName,
    ).toBe("Delegate a child task");
    expect(resolveHeiwaMcpToolPresentation("heiwa-thread_opencode2-adapter_not_a_tool")).toBeNull();
  });
});

describe("resolveHeiwaMcpToolDefinition", () => {
  it("labels an action tool call as the action it ran", () => {
    expect(
      resolveHeiwaMcpToolDefinition("mcp__heiwa__preview_act", { action: "type" })?.labels,
    ).toEqual(resolveHeiwaMcpToolDefinition("preview_type")?.labels);
    expect(
      resolveHeiwaMcpToolDefinition("heiwa_thread_transfer", { action: "fork" })?.displayName,
    ).toBe(resolveHeiwaMcpToolDefinition("heiwa_thread_fork")?.displayName);
    expect(resolveHeiwaMcpToolDefinition("preview_act", { action: "unknown" })?.labels[2]).toBe(
      "Used",
    );
  });
});

describe("resolveHeiwaMcpSummaryAction", () => {
  it("summarizes an action tool by the action each call ran", () => {
    expect(resolveHeiwaMcpSummaryAction("mcp__heiwa__heiwa_queue", { action: "list" })).toBe(
      "queue-list",
    );
    expect(resolveHeiwaMcpSummaryAction("heiwa_queue", { action: "edit" })).toBe("queue-edit");
    expect(resolveHeiwaMcpSummaryAction("heiwa_thread_transfer", { action: "status" })).toBe(
      "thread-transfers",
    );
    expect(resolveHeiwaMcpSummaryAction("heiwa_thread_configure", {})).toBe("thread-configuration");
    expect(resolveHeiwaMcpSummaryAction("schedule_task", { scheduledTaskId: "task-1" })).toBe(
      "schedule-update",
    );
    expect(resolveHeiwaMcpSummaryAction("delegate_task", { task: "x" })).toBe("delegate");
  });
});
