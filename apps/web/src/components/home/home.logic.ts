import {
  HOME_ITEM_LIMIT,
  type HomeItem,
  type HomeMetric,
  type HomeSection,
  type HomeSectionId,
  type HomeSectionState,
  type HomeViewerScope,
} from "@t3tools/contracts";

/** Home's sidebar order. Server sections plus the two the client builds from state it has. */
export const HOME_CARD_IDS = [
  "finances",
  "ai",
  "development",
  "notes",
  "messages",
  "reminders",
  "calendar",
] as const;
export type HomeCardId = (typeof HOME_CARD_IDS)[number];

export const HOME_CARD_LABEL: Record<HomeCardId, string> = {
  finances: "Finances",
  ai: "AI usage",
  development: "Development",
  notes: "Ideas & notes",
  messages: "Messages",
  reminders: "Reminders",
  calendar: "Calendar",
};

export interface HomeLink {
  readonly label: string;
  readonly to: "/usage" | "/activity" | "/approvals" | "/pull-requests" | "/settings/apple-apps";
}

export interface HomeCard {
  readonly id: HomeCardId;
  readonly state: HomeSectionState;
  /** One line for the sidebar: a metric, a count, or why the card is empty. */
  readonly summary: string;
  readonly reason: string | null;
  readonly sourceAt: string | null;
  readonly checkedAt: string | null;
  readonly metric: HomeMetric | null;
  readonly items: ReadonlyArray<HomeItem>;
  readonly truncated: boolean;
  readonly links: ReadonlyArray<HomeLink>;
}

export function isHomeCardId(value: unknown): value is HomeCardId {
  return typeof value === "string" && (HOME_CARD_IDS as ReadonlyArray<string>).includes(value);
}

const COUNT_NOUN: Record<HomeSectionId, [string, string]> = {
  finances: ["position", "positions"],
  messages: ["awaiting a reply", "awaiting a reply"],
  calendar: ["event in the next day", "events in the next day"],
  reminders: ["open", "open"],
  notes: ["recent note", "recent notes"],
};

const STATE_SUMMARY: Record<Exclude<HomeSectionState, "ready">, string> = {
  stale: "Out of date",
  unavailable: "Unavailable",
  off: "Not connected",
};

const SECTION_LINKS: Partial<Record<HomeSectionId, ReadonlyArray<HomeLink>>> = {
  calendar: [{ label: "Apple apps", to: "/settings/apple-apps" }],
  reminders: [{ label: "Apple apps", to: "/settings/apple-apps" }],
  notes: [{ label: "Apple apps", to: "/settings/apple-apps" }],
  messages: [{ label: "Approvals", to: "/approvals" }],
};

function countLine(id: HomeSectionId, count: number | null): string | null {
  if (count === null) return null;
  const [one, many] = COUNT_NOUN[id];
  return `${count} ${count === 1 ? one : many}`;
}

export function cardFromSection(section: HomeSection): HomeCard {
  const metricLine = section.metric ? `${section.metric.label} ${section.metric.value}` : null;
  const summary =
    section.state === "ready"
      ? (metricLine ?? countLine(section.id, section.count) ?? "Up to date")
      : section.state === "stale"
        ? `${metricLine ?? countLine(section.id, section.count) ?? "No data"} · ${STATE_SUMMARY.stale.toLowerCase()}`
        : STATE_SUMMARY[section.state];
  return {
    id: section.id,
    state: section.state,
    summary,
    reason: section.reason,
    sourceAt: section.sourceAt,
    checkedAt: section.checkedAt,
    metric: section.metric,
    items: section.items,
    truncated: section.truncated,
    links: SECTION_LINKS[section.id] ?? [],
  };
}

/** A server section the client has not heard about yet: owner scope missing or still loading. */
export function placeholderCard(id: HomeSectionId, reason: string): HomeCard {
  return {
    id,
    state: "unavailable",
    summary: STATE_SUMMARY.unavailable,
    reason,
    sourceAt: null,
    checkedAt: null,
    metric: null,
    items: [],
    truncated: false,
    links: SECTION_LINKS[id] ?? [],
  };
}

export interface AiUsageInput {
  readonly answered: boolean;
  readonly pending: boolean;
  readonly readAt: string | null;
  readonly costUsd: string;
  readonly tokens: string;
  readonly providers: ReadonlyArray<{ readonly label: string; readonly detail: string }>;
}

export function aiCard(input: AiUsageInput): HomeCard {
  const items = input.providers.slice(0, HOME_ITEM_LIMIT).map((provider, index): HomeItem => ({
    id: `provider:${index}`,
    title: provider.label,
    detail: provider.detail,
    at: null,
  }));
  return {
    id: "ai",
    state: input.answered ? "ready" : "unavailable",
    summary: input.answered
      ? `${input.costUsd} · ${input.tokens} tokens`
      : input.pending
        ? "Loading…"
        : STATE_SUMMARY.unavailable,
    reason: input.answered
      ? null
      : input.pending
        ? null
        : "No connected environment reports usage to this session.",
    sourceAt: input.readAt,
    checkedAt: input.readAt,
    metric: input.answered ? { label: "Past 24 hours", value: input.costUsd } : null,
    items,
    truncated: input.providers.length > HOME_ITEM_LIMIT,
    links: [{ label: "Usage", to: "/usage" }],
  };
}

export interface DevelopmentInput {
  readonly runs: ReadonlyArray<{
    readonly id: string;
    readonly title: string;
    readonly state: string;
  }>;
  readonly waiting: number;
  readonly projects: number;
  readonly pullRequestsSupported: boolean;
}

export function developmentCard(input: DevelopmentInput, now: string): HomeCard {
  const items = input.runs
    .slice(0, HOME_ITEM_LIMIT)
    .map((run): HomeItem => ({ id: run.id, title: run.title, detail: run.state, at: null }));
  const parts = [
    input.runs.length > 0 ? `${input.runs.length} running` : null,
    input.waiting > 0 ? `${input.waiting} waiting on you` : null,
  ].filter((part): part is string => part !== null);
  return {
    id: "development",
    state: "ready",
    summary:
      parts.length > 0
        ? parts.join(" · ")
        : `${input.projects} ${input.projects === 1 ? "project" : "projects"}, nothing running`,
    reason: null,
    sourceAt: now,
    checkedAt: now,
    metric: input.waiting > 0 ? { label: "Waiting on you", value: String(input.waiting) } : null,
    items,
    truncated: input.runs.length > HOME_ITEM_LIMIT,
    links: [
      { label: "Activity", to: "/activity" },
      { label: "Approvals", to: "/approvals" },
      ...(input.pullRequestsSupported
        ? [{ label: "Pull requests", to: "/pull-requests" } as const]
        : []),
    ],
  };
}

export function scopeNote(scope: HomeViewerScope | null): string | null {
  return scope === "paired"
    ? "This device is paired: Home shows states, counts and times here. Names, titles and amounts stay on the owner's desktop."
    : null;
}

/** "3 min ago" style age for a source time; null when the source gave none. */
export function formatAge(at: string | null, now: number): string | null {
  if (at === null) return null;
  const ms = now - Date.parse(at);
  if (!Number.isFinite(ms)) return null;
  if (ms < 60_000) return "just now";
  const minutes = Math.round(ms / 60_000);
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 48) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}
