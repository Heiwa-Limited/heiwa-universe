export type HeiwaMcpToolLogo = "heiwa";

export interface HeiwaMcpToolPresentation {
  readonly displayName: string;
  readonly logo: HeiwaMcpToolLogo;
}

export type HeiwaMcpToolSummaryAction =
  | "capabilities"
  | "delegate"
  | "task-status"
  | "task-cancel"
  | "schedule-run"
  | "schedule-create"
  | "schedule-list"
  | "schedule-update"
  | "schedule-delete"
  | "thread-create"
  | "thread-list"
  | "thread-read"
  | "thread-send"
  | "thread-wait"
  | "thread-interrupt"
  | "workflow-stop"
  | "background-wait"
  | "thread-configuration"
  | "thread-configure"
  | "thread-fork"
  | "thread-merge"
  | "thread-search"
  | "thread-transfers"
  | "thread-organize"
  | "thread-update"
  | "queue-list"
  | "queue-read"
  | "queue-edit"
  | "queue-cancel"
  | "queue-reorder"
  | "queue-steer"
  | "question-list"
  | "question-read"
  | "question-respond"
  | "secret-request"
  | "worktree-handoff"
  | "worktree-list"
  | "worktree-status"
  | "project-list"
  | "project-read"
  | "project-create"
  | "project-update"
  | "project-delete"
  | "project-clone"
  | "environment-read"
  | "environment-links"
  | "environment-link"
  | "environment-unlink"
  | "environment-update"
  | "attachment-prepare"
  | "attachment-discard"
  | "attachment-send"
  | "link-pr"
  | "unlink-pr"
  | "list-prs"
  | "watch-pr"
  | "unwatch-pr"
  | "write-pr-guides"
  | "read-pr-guide"
  | "browser"
  | "device"
  | "html-preview"
  | "html-render";

export interface HeiwaMcpToolDefinition {
  readonly displayName: string;
  readonly labels: readonly [action: string, running: string, completed: string, detail: string];
  readonly icon: "heiwa" | "browser" | "device" | "pull-request";
  readonly summaryAction: HeiwaMcpToolSummaryAction;
}

function tool(
  labels: HeiwaMcpToolDefinition["labels"],
  summaryAction: HeiwaMcpToolSummaryAction,
  icon: HeiwaMcpToolDefinition["icon"] = "heiwa",
  displayName = `${labels[0]} ${labels[3]}`,
): HeiwaMcpToolDefinition {
  return { displayName, labels, icon, summaryAction };
}

const HEIWA_MCP_SERVER_ALIASES = new Set(["heiwa"]);

const HEIWA_MCP_TOOLS: Readonly<Record<string, HeiwaMcpToolDefinition>> = {
  link_pull_request: tool(
    ["Link", "Linking", "Linked", "a pull request"],
    "link-pr",
    "pull-request",
  ),
  unlink_pull_request: tool(
    ["Unlink", "Unlinking", "Unlinked", "a pull request"],
    "unlink-pr",
    "pull-request",
  ),
  list_thread_pull_requests: tool(
    ["Check", "Checking", "Checked", "linked pull requests"],
    "list-prs",
    "pull-request",
  ),
  watch_pull_request: tool(
    ["Watch", "Watching", "Watching", "a pull request"],
    "watch-pr",
    "pull-request",
  ),
  unwatch_pull_request: tool(
    ["Stop watching", "Unwatching", "Stopped watching", "a pull request"],
    "unwatch-pr",
    "pull-request",
  ),
  write_pull_request_guides: tool(
    ["Write", "Writing", "Started writing", "review guides"],
    "write-pr-guides",
    "pull-request",
  ),
  read_pull_request_guide: tool(
    ["Read", "Reading", "Read", "a review guide"],
    "read-pr-guide",
    "pull-request",
  ),
  orchestrator_capabilities: tool(
    ["Get", "Getting", "Got", "orchestration capabilities"],
    "capabilities",
  ),
  delegate_task: tool(["Delegate", "Delegating", "Delegated", "a child task"], "delegate"),
  task_status: tool(["Get", "Getting", "Got", "delegated task status"], "task-status"),
  task_cancel: tool(
    ["Cancel", "Canceling", "Requested cancellation of", "a delegated task"],
    "task-cancel",
  ),
  schedule_task: tool(
    ["Schedule", "Scheduling", "Scheduled", "a recurring task"],
    "schedule-create",
  ),
  list_scheduled_tasks: tool(["List", "Listing", "Listed", "scheduled tasks"], "schedule-list"),
  update_scheduled_task: tool(
    ["Update", "Updating", "Updated", "a scheduled task"],
    "schedule-update",
  ),
  delete_scheduled_task: tool(
    ["Delete", "Deleting", "Requested deletion of", "a scheduled task"],
    "schedule-delete",
  ),
  request_secret: tool(["Ask for", "Asking for", "Asked for", "a secret"], "secret-request"),
  create_threads: tool(["Create", "Creating", "Created", "Heiwa threads"], "thread-create"),
  heiwa_thread_start: tool(["Start", "Starting", "Started", "a Heiwa thread"], "thread-create"),
  heiwa_thread_list: tool(["List", "Listing", "Listed", "Heiwa threads"], "thread-list"),
  heiwa_thread_read: tool(["Read", "Reading", "Read", "a Heiwa thread"], "thread-read"),
  heiwa_thread_send: tool(["Send", "Sending", "Sent", "to a Heiwa thread"], "thread-send"),
  heiwa_thread_wait: tool(["Wait", "Waiting", "Waited", "for a Heiwa thread"], "thread-wait"),
  heiwa_workflow_stop: tool(
    ["Stop", "Stopping", "Requested a stop for", "a workflow"],
    "workflow-stop",
  ),
  heiwa_background_wait: tool(
    ["Update", "Updating", "Updated", "background waits"],
    "background-wait",
  ),
  heiwa_thread_interrupt: tool(
    ["Interrupt", "Interrupting", "Requested an interrupt of", "a Heiwa thread"],
    "thread-interrupt",
  ),
  heiwa_worktree_handoff: tool(
    ["Hand off", "Handing off", "Handed off", "thread to a git worktree"],
    "worktree-handoff",
  ),
  heiwa_worktree_status: tool(
    ["Get", "Getting", "Got", "thread worktree status"],
    "worktree-status",
  ),
  preview_status: tool(["Get", "Getting", "Got", "preview browser status"], "browser", "browser"),
  preview_open: tool(
    ["Open", "Opening", "Opened", "a page in the preview browser"],
    "browser",
    "browser",
  ),
  preview_navigate: tool(
    ["Navigate", "Navigating", "Navigated", "the preview browser"],
    "browser",
    "browser",
  ),
  preview_dialog: tool(
    ["Respond", "Responding", "Responded", "to a preview browser dialog"],
    "browser",
    "browser",
  ),
  preview_snapshot: tool(
    ["Take a snapshot of", "Taking a snapshot of", "Took a snapshot of", "the preview page"],
    "browser",
    "browser",
    "Snapshot the preview page",
  ),
  preview_act: tool(["Use", "Using", "Used", "the preview browser"], "browser", "browser"),
  preview_click: tool(
    ["Click", "Clicking", "Clicked", "in the preview browser"],
    "browser",
    "browser",
  ),
  preview_press: tool(
    ["Press", "Pressing", "Pressed", "a key in the preview browser"],
    "browser",
    "browser",
  ),
  preview_type: tool(["Type", "Typing", "Typed", "in the preview browser"], "browser", "browser"),
  preview_hover: tool(
    ["Hover", "Hovering", "Hovered", "in the preview browser"],
    "browser",
    "browser",
  ),
  preview_select: tool(
    ["Choose", "Choosing", "Chose", "an option in the preview browser"],
    "browser",
    "browser",
  ),
  preview_drag: tool(
    ["Drag", "Dragging", "Dragged", "in the preview browser"],
    "browser",
    "browser",
  ),
  preview_upload: tool(
    ["Upload", "Uploading", "Uploaded", "files to the preview browser"],
    "browser",
    "browser",
  ),
  preview_scroll: tool(
    ["Scroll", "Scrolling", "Scrolled", "the preview browser"],
    "browser",
    "browser",
  ),
  preview_resize: tool(
    ["Resize", "Resizing", "Resized", "the preview browser"],
    "browser",
    "browser",
  ),
  preview_evaluate: tool(
    ["Evaluate", "Evaluating", "Evaluated", "script in the preview browser"],
    "browser",
    "browser",
  ),
  preview_wait_for: tool(
    ["Wait", "Waiting", "Waited", "for the preview page"],
    "browser",
    "browser",
  ),
  preview_set_appearance: tool(
    ["Set", "Setting", "Set", "preview browser appearance"],
    "browser",
    "browser",
  ),
  preview_recording_start: tool(
    ["Start", "Starting", "Started", "recording the preview browser"],
    "browser",
    "browser",
  ),
  preview_recording_stop: tool(
    ["Stop", "Stopping", "Stopped", "recording the preview browser"],
    "browser",
    "browser",
  ),
  device_list: tool(["List", "Listing", "Listed", "simulators and emulators"], "device", "device"),
  device_open: tool(
    ["Open", "Opening", "Opened", "a device in the Device panel"],
    "device",
    "device",
  ),
  device_screenshot: tool(
    ["Take a screenshot of", "Taking a screenshot of", "Took a screenshot of", "the device"],
    "device",
    "device",
  ),
  device_close: tool(["Close", "Closing", "Closed", "a device"], "device", "device"),
  run_scheduled_task_now: tool(
    ["Run", "Running", "Requested a run of", "a scheduled task"],
    "schedule-run",
  ),
  heiwa_queue: tool(["Manage", "Managing", "Managed", "queued messages"], "queue-edit"),
  heiwa_pending_request: tool(
    ["Handle", "Handling", "Handled", "pending questions"],
    "question-respond",
  ),
  heiwa_queue_list: tool(["List", "Listing", "Listed", "queued messages"], "queue-list"),
  heiwa_queue_read: tool(["Read", "Reading", "Read", "a queued message"], "queue-read"),
  heiwa_queue_edit: tool(["Edit", "Editing", "Edited", "a queued message"], "queue-edit"),
  heiwa_queue_cancel: tool(
    ["Cancel", "Canceling", "Requested cancellation of", "a queued run"],
    "queue-cancel",
  ),
  heiwa_queue_reorder: tool(
    ["Reorder", "Reordering", "Reordered", "a queued run"],
    "queue-reorder",
  ),
  heiwa_queue_promote_to_steer: tool(
    ["Steer with", "Steering with", "Requested steering with", "a queued message"],
    "queue-steer",
  ),
  heiwa_pending_request_list: tool(
    ["List", "Listing", "Listed", "pending questions"],
    "question-list",
  ),
  heiwa_pending_request_read: tool(
    ["Read", "Reading", "Read", "pending questions"],
    "question-read",
  ),
  heiwa_pending_request_respond: tool(
    ["Answer", "Answering", "Answered", "pending questions"],
    "question-respond",
  ),
  heiwa_thread_configuration: tool(
    ["Read", "Reading", "Read", "thread configuration"],
    "thread-configuration",
  ),
  heiwa_thread_configure: tool(
    ["Use", "Using", "Used", "thread model settings"],
    "thread-configure",
  ),
  heiwa_thread_transfer: tool(["Use", "Using", "Used", "thread transfers"], "thread-fork"),
  heiwa_thread_fork: tool(["Fork", "Forking", "Requested a fork of", "this thread"], "thread-fork"),
  heiwa_thread_merge_back: tool(
    ["Merge", "Merging", "Requested a merge of", "thread context"],
    "thread-merge",
  ),
  heiwa_thread_search: tool(["Search", "Searching", "Searched", "thread content"], "thread-search"),
  heiwa_thread_transfers: tool(["Read", "Reading", "Read", "thread transfers"], "thread-transfers"),
  heiwa_thread_organize: tool(
    ["Organize", "Organizing", "Organized", "a thread"],
    "thread-organize",
  ),
  heiwa_thread_update: tool(
    ["Update", "Updating", "Updated", "Heiwa thread metadata"],
    "thread-update",
  ),
  heiwa_worktree_list: tool(["List", "Listing", "Listed", "workspace branches"], "worktree-list"),
  heiwa_preview_list: tool(["List", "Listing", "Listed", "preview tabs"], "browser", "browser"),
  heiwa_preview_close: tool(["Close", "Closing", "Closed", "a preview tab"], "browser", "browser"),
  heiwa_environment_read: tool(
    ["Read", "Reading", "Read", "environment preferences"],
    "environment-read",
  ),
  heiwa_environment_links: tool(
    ["List", "Listing", "Listed", "linked environments"],
    "environment-links",
  ),
  heiwa_environment_link: tool(
    ["Ask to link", "Asking to link", "Asked to link", "an environment"],
    "environment-link",
  ),
  heiwa_environment_unlink: tool(
    ["Forget", "Forgetting", "Forgot", "a linked environment"],
    "environment-unlink",
  ),
  heiwa_environment_preferences_update: tool(
    ["Update", "Updating", "Updated", "environment preferences"],
    "environment-update",
  ),
  heiwa_thread_launch: tool(
    ["Launch", "Launching", "Launched", "a project thread"],
    "thread-create",
  ),
  heiwa_project_list: tool(["List", "Listing", "Listed", "projects"], "project-list"),
  heiwa_project_read: tool(["Read", "Reading", "Read", "a project"], "project-read"),
  heiwa_project_create: tool(
    ["Register", "Registering", "Registered", "a project"],
    "project-create",
  ),
  heiwa_project_update: tool(["Update", "Updating", "Updated", "a project"], "project-update"),
  heiwa_project_delete: tool(["Delete", "Deleting", "Deleted", "a project"], "project-delete"),
  heiwa_project_clone: tool(["Clone", "Cloning", "Cloned", "a repository"], "project-clone"),
  heiwa_attachment_prepare_upload: tool(
    ["Prepare", "Preparing", "Prepared", "an attachment upload"],
    "attachment-prepare",
  ),
  heiwa_attachment_discard: tool(
    ["Discard", "Discarding", "Discarded", "a pending attachment"],
    "attachment-discard",
  ),
  heiwa_thread_send_attachments: tool(
    ["Send", "Sending", "Sent", "attachments"],
    "attachment-send",
  ),
  html_preview: tool(["Preview", "Previewing", "Previewed", "an HTML page"], "html-preview"),
  html_render: tool(["Render", "Rendering", "Rendered", "an HTML page"], "html-render"),
};

export const HEIWA_MCP_TOOL_NAMES: ReadonlySet<string> = new Set(Object.keys(HEIWA_MCP_TOOLS));

function normalizeHeiwaMcpToolLabel(value: string): string {
  return value.replace(/\s+(?:complete|completed)\s*$/i, "").trim();
}

// ACP tool prefixes vary; match loosely but require a known display-name entry.
function resolveHeiwaMcpToolName(value: string): string | null {
  const label = normalizeHeiwaMcpToolLabel(value);
  const mcpMatch = /^mcp__(?<server>.+?)__(?<tool>.+)$/i.exec(label);
  if (mcpMatch?.groups) {
    const { server, tool } = mcpMatch.groups;
    return server !== undefined &&
      tool !== undefined &&
      HEIWA_MCP_SERVER_ALIASES.has(server.toLowerCase())
      ? tool
      : null;
  }

  // Tool names start with `heiwa_` too, so a bare known name wins over a server prefix.
  if (Object.hasOwn(HEIWA_MCP_TOOLS, label)) return label;
  const namespaceMatch = /^(?<server>heiwa)(?:[.:/]|\s*·\s*)(?<tool>.+)$/i.exec(label);
  if (namespaceMatch?.groups) {
    return namespaceMatch.groups.tool ?? null;
  }

  const prefixed = /^(?:mcp[-_]{1,2})?heiwa(?:__|[-_.:/ ])(?<tool>.+)$/i.exec(label);
  const candidate = prefixed?.groups?.tool ?? label;
  if (Object.hasOwn(HEIWA_MCP_TOOLS, candidate)) return candidate;
  // OpenCode 2 thread prefixes can contain underscores; choose the longest known tool-name suffix.
  if (!/^heiwa-/i.test(label)) return null;
  let longest: string | null = null;
  for (const tool of Object.keys(HEIWA_MCP_TOOLS)) {
    if (label.endsWith(`_${tool}`) && tool.length > (longest?.length ?? 0)) longest = tool;
  }
  return longest;
}

export function resolveHeiwaMcpToolId(toolName: string | null | undefined): string | null {
  const name = toolName == null ? null : resolveHeiwaMcpToolName(toolName);
  return name !== null && Object.hasOwn(HEIWA_MCP_TOOLS, name) ? name : null;
}

type SummaryInput = Readonly<Record<string, unknown>>;

const asSummaryInput = (input: unknown): SummaryInput | undefined =>
  typeof input === "object" && input !== null ? (input as SummaryInput) : undefined;

/** Action tools present each call as the single-purpose tool its action replaced. */
const ACTION_TOOLS: Readonly<Record<string, (action: string) => string | undefined>> = {
  preview_act: (action) => `preview_${action}`,
  heiwa_queue: (action) => `heiwa_queue_${action}`,
  heiwa_pending_request: (action) => `heiwa_pending_request_${action}`,
  heiwa_thread_transfer: (action) =>
    ({
      fork: "heiwa_thread_fork",
      merge_back: "heiwa_thread_merge_back",
      status: "heiwa_thread_transfers",
    })[action],
};

/** Pass the call's input so an action tool resolves to the labels and summary of its action. */
export function resolveHeiwaMcpToolDefinition(
  toolName: string | null | undefined,
  input?: unknown,
): HeiwaMcpToolDefinition | null {
  const name = toolName == null ? null : resolveHeiwaMcpToolName(toolName);
  if (name === null || !Object.hasOwn(HEIWA_MCP_TOOLS, name)) return null;
  const action = asSummaryInput(input)?.action;
  const actionTool = typeof action === "string" ? ACTION_TOOLS[name]?.(action) : undefined;
  return actionTool !== undefined && Object.hasOwn(HEIWA_MCP_TOOLS, actionTool)
    ? HEIWA_MCP_TOOLS[actionTool]!
    : HEIWA_MCP_TOOLS[name]!;
}

/** Tools whose summary depends on which fields a call sets. */
const ACTION_SUMMARIES: Readonly<
  Record<string, (input: SummaryInput) => HeiwaMcpToolSummaryAction | undefined>
> = {
  heiwa_thread_configure: ({ modelSelection }) =>
    modelSelection === undefined ? "thread-configuration" : "thread-configure",
  schedule_task: ({ scheduledTaskId }) =>
    scheduledTaskId === undefined ? "schedule-create" : "schedule-update",
};

export function resolveHeiwaMcpSummaryAction(
  toolName: string | null | undefined,
  input: unknown,
): HeiwaMcpToolSummaryAction | null {
  const definition = resolveHeiwaMcpToolDefinition(toolName, input);
  if (definition === null) return null;
  const summarize = ACTION_SUMMARIES[resolveHeiwaMcpToolName(toolName!) ?? ""];
  const fields = asSummaryInput(input);
  return (fields && summarize?.(fields)) ?? definition.summaryAction;
}

export function resolveHeiwaMcpToolPresentation(
  toolName: string | null | undefined,
  input?: unknown,
): HeiwaMcpToolPresentation | null {
  const definition = resolveHeiwaMcpToolDefinition(toolName, input);
  return definition === null ? null : { displayName: definition.displayName, logo: "heiwa" };
}
