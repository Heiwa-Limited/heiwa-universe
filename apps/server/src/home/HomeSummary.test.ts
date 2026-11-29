// Synthetic fixtures only: no real names, events or balances.
import { assert, it } from "@effect/vitest";
import {
  HOME_ITEM_LIMIT,
  type HomeSnapshot,
  type NativeApp,
  type NativeReadInput,
  type NativeRecord,
  NativeWorkflowError,
} from "@t3tools/contracts";
import * as Effect from "effect/Effect";
import * as Stream from "effect/Stream";

import {
  type FeederFailure,
  type FeederView,
  type HomeSources,
  collect,
  financesSection,
  makeWith,
  messagesSection,
  projectForScope,
  remindersSection,
  sameContent,
} from "./HomeSummary.ts";

const NOW = Date.parse("2027-01-15T15:00:00Z");

const record = (
  fields: Partial<NativeRecord> & Pick<NativeRecord, "app" | "id">,
): NativeRecord => ({
  resourceId: "list-1",
  title: "Fixture item",
  body: "fixture body that must never reach Home",
  start: null,
  end: null,
  completed: false,
  modifiedAt: null,
  revision: "r1",
  ...fields,
});

const loops = {
  view: "loops",
  asOf: NOW / 1000,
  bodies: false,
  messages: [
    { who: "Fixture Person A", ageHours: 2, triage: "meeting" },
    { who: "Fixture Person B", ageHours: 30, triage: null },
  ],
  mail: [{ who: "Fixture Sender", subject: "Fixture subject", ageHours: 50, flagged: false }],
};
const day = (collectorAgeMinutes: number | null) => ({
  view: "day",
  date: "2027-01-15",
  asOf: NOW / 1000,
  bodies: false,
  messages: { in: 3, out: 1, topSenders: [] },
  notifications: [],
  focus: [],
  ai: [],
  openDecisions: 0,
  collectorAgeMinutes,
});
const money = {
  view: "money",
  asOf: NOW / 1000 - 3600,
  bodies: false,
  currency: "CAD",
  netWorth: 12345.6,
  positions: 4,
};

const sources = (options: {
  readonly granted?: ReadonlyArray<NativeApp>;
  readonly native?: (
    input: NativeReadInput,
  ) => Effect.Effect<
    { records: ReadonlyArray<NativeRecord>; truncated: boolean },
    NativeWorkflowError
  >;
  readonly feeder?: Partial<Record<FeederView, unknown | FeederFailure>>;
  readonly reads?: Array<string>;
}): HomeSources => ({
  grantedApps: Effect.succeed(new Set(options.granted ?? [])),
  readNative: (input) => {
    options.reads?.push(input.app);
    return options.native?.(input) ?? Effect.succeed({ records: [], truncated: false });
  },
  feeder: (view) => {
    const value = options.feeder?.[view] ?? "not-running";
    return typeof value === "string" ? Effect.fail(value as FeederFailure) : Effect.succeed(value);
  },
  nativeChanges: Stream.never,
});

const byId = (snapshot: HomeSnapshot) => new Map(snapshot.sections.map((s) => [s.id, s]));

it.effect("reads no Apple app the owner has not granted, and says how to connect it", () =>
  Effect.gen(function* () {
    const reads: Array<string> = [];
    const snapshot = yield* collect(sources({ granted: ["reminders"], reads }));
    assert.deepStrictEqual(reads, ["reminders"]);
    const sections = byId(snapshot);
    assert.strictEqual(sections.get("calendar")?.state, "off");
    assert.include(sections.get("calendar")?.reason ?? "", "Settings → Apple apps");
    assert.strictEqual(sections.get("notes")?.state, "off");
    assert.strictEqual(sections.get("reminders")?.state, "ready");
  }),
);

it.effect("keeps titles and times, never bodies, and bounds every section", () =>
  Effect.gen(function* () {
    const records = Array.from({ length: 20 }, (_, i) =>
      record({
        app: "notes",
        id: `n${i}`,
        title: `Idea ${i}`,
        modifiedAt: `2027-01-1${i % 5}T10:00:00Z`,
      }),
    );
    const snapshot = yield* collect(
      sources({
        granted: ["notes"],
        native: () => Effect.succeed({ records, truncated: false }),
      }),
    );
    const notes = byId(snapshot).get("notes")!;
    assert.strictEqual(notes.items.length, HOME_ITEM_LIMIT);
    assert.strictEqual(notes.count, 20);
    assert.isTrue(notes.truncated);
    assert.notInclude(JSON.stringify(snapshot), "fixture body");
  }),
);

it.effect("maps source failures to fixed reasons without copying error text", () =>
  Effect.gen(function* () {
    const snapshot = yield* collect(
      sources({
        granted: ["calendar", "reminders"],
        native: (input) =>
          Effect.fail(
            new NativeWorkflowError({
              code: input.app === "calendar" ? "permission" : "failed",
              detail: "secret record title in an error",
            }),
          ),
      }),
    );
    const sections = byId(snapshot);
    assert.strictEqual(sections.get("calendar")?.state, "off");
    assert.strictEqual(sections.get("reminders")?.state, "unavailable");
    assert.notInclude(JSON.stringify(snapshot), "secret record title");
    assert.strictEqual(sections.get("messages")?.state, "unavailable");
    assert.include(sections.get("messages")?.reason ?? "", "isn't running");
    assert.include(sections.get("finances")?.reason ?? "", "isn't running");
  }),
);

it.effect("reads messages and finances from the feeder with source times", () =>
  Effect.gen(function* () {
    const snapshot = yield* collect(sources({ feeder: { loops, day: day(3), money } }));
    const sections = byId(snapshot);
    const messages = sections.get("messages")!;
    assert.strictEqual(messages.state, "ready");
    assert.strictEqual(messages.count, 3);
    assert.strictEqual(messages.items[0]?.title, "Fixture Sender"); // longest waiting first
    assert.strictEqual(messages.items.at(-1)?.detail, "Plan");
    const finances = sections.get("finances")!;
    assert.strictEqual(finances.state, "ready");
    assert.strictEqual(finances.metric?.label, "Net worth");
    assert.isNotNull(finances.sourceAt);
  }),
);

it("marks a stopped collector and an old finance summary stale", () => {
  const messages = messagesSection(loops as never, 90, NOW);
  assert.strictEqual(messages.state, "stale");
  assert.include(messages.reason ?? "", "90 minutes");
  const finances = financesSection({ ...money, asOf: NOW / 1000 - 3 * 86400 } as never, NOW);
  assert.strictEqual(finances.state, "stale");
  const unset = financesSection({ ...money, netWorth: null } as never, NOW);
  assert.strictEqual(unset.state, "off");
  assert.isNull(unset.metric);
});

it.effect("unpublished feeder views are unavailable, not errors", () =>
  Effect.gen(function* () {
    const snapshot = yield* collect(
      sources({ feeder: { loops, day: day(1), money: "not-published" } }),
    );
    const finances = byId(snapshot).get("finances")!;
    assert.strictEqual(finances.state, "unavailable");
    assert.include(finances.reason ?? "", "doesn't publish");
  }),
);

it("orders open reminders by due date and counts the overdue", () => {
  const section = remindersSection(
    [
      record({ app: "reminders", id: "a", title: "Later", due: "2027-01-20T09:00:00Z" }),
      record({ app: "reminders", id: "b", title: "Past", due: "2027-01-10T09:00:00Z" }),
      record({ app: "reminders", id: "c", title: "Done", completed: true }),
      record({ app: "reminders", id: "d", title: "Someday" }),
    ],
    false,
    NOW,
  );
  assert.deepStrictEqual(
    section.items.map((i) => i.title),
    ["Past", "Later", "Someday"],
  );
  assert.deepStrictEqual(section.metric, { label: "Overdue", value: "1" });
});

it("paired devices get states, counts and times, never titles or amounts", () => {
  const owner: HomeSnapshot = {
    scope: "owner-desktop",
    sections: [financesSection(money as never, NOW), messagesSection(loops as never, 2, NOW)],
  };
  const paired = projectForScope(owner, "paired");
  assert.strictEqual(paired.scope, "paired");
  for (const section of paired.sections) assert.deepStrictEqual(section.items, []);
  assert.isNull(paired.sections[0]!.metric);
  assert.strictEqual(paired.sections[1]!.count, 3);
  const text = JSON.stringify(paired);
  assert.notInclude(text, "Fixture");
  assert.notInclude(text, "12,346");
});

it("treats snapshots that differ only in check time as the same", () => {
  const a = messagesSection(loops as never, 2, NOW);
  const b = messagesSection(loops as never, 2, NOW + 30_000);
  const snap = (s: typeof a): HomeSnapshot => ({ scope: "owner-desktop", sections: [s] });
  // Item times move with `now`; same `now` but a different checkedAt must compare equal.
  assert.isTrue(sameContent(snap(a), snap({ ...a, checkedAt: b.checkedAt })));
  assert.isFalse(sameContent(snap(a), snap({ ...a, count: 4 })));
});

it.effect("streams the projected snapshot for the viewer's scope", () =>
  Effect.gen(function* () {
    const home = yield* makeWith(sources({ feeder: { loops, day: day(1), money } }));
    const [first] = yield* home.subscribe("paired").pipe(Stream.take(1), Stream.runCollect);
    assert.strictEqual(first?.scope, "paired");
    assert.isTrue(first!.sections.every((s) => s.items.length === 0));
  }),
);
