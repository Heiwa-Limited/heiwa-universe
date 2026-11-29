/**
 * Heiwa Home: the owner's day from local sources only (granted Apple resources, the loopback
 * feeder). Bounded projections, one shared cache, emitted only on change, narrowed for paired
 * devices. Never runs a model, calls a remote service, or logs record text.
 */
import {
  HOME_ITEM_LIMIT,
  type HomeItem,
  type HomeSection,
  type HomeSectionId,
  type HomeSnapshot,
  type HomeViewerScope,
  LifeDay,
  LifeLoops,
  type NativeApp,
  type NativeReadInput,
  type NativeRecord,
  NativeWorkflowError,
} from "@heiwa/contracts";
import * as Clock from "effect/Clock";
import * as Context from "effect/Context";
import * as DateTime from "effect/DateTime";
import * as Effect from "effect/Effect";
import * as Layer from "effect/Layer";
import * as Schema from "effect/Schema";
import * as Stream from "effect/Stream";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";

import * as NativeWorkflows from "../native/NativeWorkflows.ts";

const DEFAULT_FEEDER_URL = "http://127.0.0.1:8790";
const POLL = "60 seconds";
const CACHE_TTL = "20 seconds";
const FEEDER_TIMEOUT = "5 seconds";
/** The collector runs every minute; a quarter hour without a run means it stopped. */
const COLLECTOR_STALE_MINUTES = 15;
/** Finance summaries follow daily closes; a day and a half covers weekends' first morning. */
const FINANCE_STALE_HOURS = 36;
const CALENDAR_WINDOW_HOURS = 24;

/** Finance summary the feeder publishes at `/api/life?view=money`. Totals only, no positions. */
export const FeederMoney = Schema.Struct({
  view: Schema.Literal("money"),
  /** When the totals were computed (latest close used), unix seconds. */
  asOf: Schema.Int,
  bodies: Schema.Literal(false),
  currency: Schema.String.check(Schema.isPattern(/^[A-Z]{3}$/)),
  netWorth: Schema.NullOr(Schema.Number),
  positions: Schema.Int,
});
export type FeederMoney = typeof FeederMoney.Type;

export type FeederFailure = "not-running" | "not-published" | "invalid";
export type FeederView = "loops" | "day" | "money";

export interface HomeSources {
  /** Apple apps with at least one granted resource. */
  readonly grantedApps: Effect.Effect<ReadonlySet<NativeApp>>;
  readonly readNative: (
    input: NativeReadInput,
  ) => Effect.Effect<
    { readonly records: ReadonlyArray<NativeRecord>; readonly truncated: boolean },
    NativeWorkflowError
  >;
  readonly feeder: (view: FeederView) => Effect.Effect<unknown, FeederFailure>;
  /** Emits when Apple grants or proposals change, so Home rereads at once. */
  readonly nativeChanges: Stream.Stream<void>;
}

const iso = (ms: number) => DateTime.formatIso(DateTime.makeUnsafe(ms));
const nativeInstant = (ms: number) => `${iso(ms).slice(0, 19)}Z`;
const clip = (text: string, max = 160) => (text.length > max ? `${text.slice(0, max - 1)}…` : text);

const section = (
  id: HomeSectionId,
  checkedAt: string,
  fields: Partial<Omit<HomeSection, "id" | "checkedAt">>,
): HomeSection => ({
  id,
  state: "ready",
  reason: null,
  sourceAt: null,
  checkedAt,
  count: null,
  metric: null,
  items: [],
  truncated: false,
  ...fields,
});

const bounded = (items: ReadonlyArray<HomeItem>, total: number, truncated: boolean) => ({
  items: items.slice(0, HOME_ITEM_LIMIT),
  count: total,
  truncated: truncated || total > HOME_ITEM_LIMIT,
});

const APP_SECTION = { calendar: "calendar", reminders: "reminders", notes: "notes" } as const;
const APP_OFF_REASON = {
  calendar: "Choose the calendars Home can read in Settings → Apple apps.",
  reminders: "Choose the reminder lists Home can read in Settings → Apple apps.",
  notes: "Choose the note folders Home can read in Settings → Apple apps.",
} as const;

/** Fixed reasons only: NativeWorkflowError details are never copied into Home. */
function nativeFailureSection(
  app: keyof typeof APP_SECTION,
  error: NativeWorkflowError,
  checkedAt: string,
): HomeSection {
  if (error.code === "permission")
    return section(APP_SECTION[app], checkedAt, {
      state: "off",
      reason: "Heiwa doesn't have access. Allow it in Settings → Apple apps.",
    });
  return section(APP_SECTION[app], checkedAt, {
    state: "unavailable",
    reason:
      error.code === "unavailable"
        ? "Apple apps can't be read on this machine."
        : "This source couldn't be read. Home will try again.",
  });
}

function calendarSection(
  records: ReadonlyArray<NativeRecord>,
  truncated: boolean,
  now: number,
): HomeSection {
  const items = [...records]
    .filter((record) => record.start !== null)
    .sort((a, b) => Date.parse(a.start!) - Date.parse(b.start!))
    .map((record): HomeItem => ({
      id: clip(record.id, 128),
      title: clip(record.title || "Untitled event"),
      detail: record.allDay ? "All day" : null,
      at: record.start,
    }));
  return section("calendar", iso(now), {
    sourceAt: iso(now),
    ...bounded(items, items.length, truncated),
  });
}

export function remindersSection(
  records: ReadonlyArray<NativeRecord>,
  truncated: boolean,
  now: number,
): HomeSection {
  const open = records.filter((record) => !record.completed);
  const dueAt = (record: NativeRecord) =>
    record.due ? Date.parse(record.due) : Number.POSITIVE_INFINITY;
  const overdue = open.filter((record) => dueAt(record) < now).length;
  const items = [...open]
    .sort((a, b) => dueAt(a) - dueAt(b))
    .map((record): HomeItem => ({
      id: clip(record.id, 128),
      title: clip(record.title || "Untitled reminder"),
      detail: dueAt(record) < now ? "Overdue" : null,
      at: record.due ?? null,
    }));
  return section("reminders", iso(now), {
    sourceAt: iso(now),
    metric: overdue > 0 ? { label: "Overdue", value: String(overdue) } : null,
    ...bounded(items, items.length, truncated),
  });
}

function notesSection(
  records: ReadonlyArray<NativeRecord>,
  truncated: boolean,
  now: number,
): HomeSection {
  const modified = (record: NativeRecord) =>
    record.modifiedAt ? Date.parse(record.modifiedAt) : 0;
  const items = [...records]
    .sort((a, b) => modified(b) - modified(a))
    .map((record): HomeItem => ({
      id: clip(record.id, 128),
      title: clip(record.title || "Untitled note"),
      detail: null,
      at: record.modifiedAt,
    }));
  return section("notes", iso(now), {
    sourceAt: iso(now),
    ...bounded(items, items.length, truncated),
  });
}

const TRIAGE_LABEL: Record<string, string> = {
  meeting: "Plan",
  "needs-clarification": "Needs a plan",
};

const feederFailureSection = (
  id: "messages" | "finances",
  failure: FeederFailure,
  checkedAt: string,
): HomeSection =>
  section(id, checkedAt, {
    state: "unavailable",
    reason:
      failure === "not-running"
        ? "This Mac's feeder isn't running."
        : failure === "not-published"
          ? "This Mac's feeder doesn't publish this yet."
          : "This Mac's feeder sent something Home couldn't read.",
  });

export function messagesSection(
  loops: typeof LifeLoops.Type,
  collectorAgeMinutes: number | null,
  now: number,
): HomeSection {
  const at = (ageHours: number) => iso(now - ageHours * 3_600_000);
  const people = loops.messages.map((m, index) => ({
    ageHours: m.ageHours,
    item: {
      id: `message:${index}`,
      title: clip(m.who),
      detail: m.triage ? (TRIAGE_LABEL[m.triage] ?? null) : null,
      at: at(m.ageHours),
    } satisfies HomeItem,
  }));
  const mail = loops.mail.map((m, index) => ({
    ageHours: m.ageHours,
    item: {
      id: `mail:${index}`,
      title: clip(m.who),
      detail: clip(`Mail · ${m.subject}`),
      at: at(m.ageHours),
    } satisfies HomeItem,
  }));
  // Longest waiting first: that is the reply most overdue.
  const items = [...people, ...mail].sort((a, b) => b.ageHours - a.ageHours).map((x) => x.item);
  const stale = collectorAgeMinutes === null || collectorAgeMinutes > COLLECTOR_STALE_MINUTES;
  return section("messages", iso(now), {
    state: stale ? "stale" : "ready",
    reason: stale
      ? collectorAgeMinutes === null
        ? "The collector hasn't reported when it last ran."
        : `The collector last ran ${Math.round(collectorAgeMinutes)} minutes ago.`
      : null,
    sourceAt: collectorAgeMinutes === null ? null : iso(now - collectorAgeMinutes * 60_000),
    ...bounded(items, items.length, false),
  });
}

export function financesSection(money: FeederMoney, now: number): HomeSection {
  const sourceMs = money.asOf * 1000;
  const stale = now - sourceMs > FINANCE_STALE_HOURS * 3_600_000;
  const value =
    money.netWorth === null
      ? null
      : new Intl.NumberFormat("en-CA", {
          style: "currency",
          currency: money.currency,
          maximumFractionDigits: 0,
        }).format(money.netWorth);
  return section("finances", iso(now), {
    state: value === null ? "off" : stale ? "stale" : "ready",
    reason:
      value === null
        ? "Net worth isn't set up in the feeder."
        : stale
          ? "The finance summary hasn't refreshed in over a day."
          : null,
    sourceAt: iso(sourceMs),
    count: money.positions,
    metric: value === null ? null : { label: "Net worth", value },
  });
}

/** Paired devices see that a section exists, its state, counts and times; not what is in it. */
export function projectForScope(snapshot: HomeSnapshot, scope: HomeViewerScope): HomeSnapshot {
  if (scope === "owner-desktop") return { ...snapshot, scope };
  return {
    scope,
    sections: snapshot.sections.map((s) => ({
      ...s,
      items: [],
      metric: s.id === "finances" ? null : s.metric,
    })),
  };
}

/** Content equality, ignoring when each source was checked: emissions follow changes only. */
export function sameContent(a: HomeSnapshot, b: HomeSnapshot): boolean {
  const strip = (s: HomeSnapshot) =>
    JSON.stringify({ ...s, sections: s.sections.map(({ checkedAt: _c, ...rest }) => rest) });
  return strip(a) === strip(b);
}

const decodeLoops = Schema.decodeUnknownEffect(LifeLoops);
const decodeDay = Schema.decodeUnknownEffect(LifeDay);
const decodeMoney = Schema.decodeUnknownEffect(FeederMoney);

export const collect = Effect.fn("Home.collect")(function* (sources: HomeSources) {
  const now = yield* Clock.currentTimeMillis;
  const checkedAt = iso(now);
  const granted = yield* sources.grantedApps;

  const native = (
    app: keyof typeof APP_SECTION,
    input: NativeReadInput,
    build: (records: ReadonlyArray<NativeRecord>, truncated: boolean, now: number) => HomeSection,
  ): Effect.Effect<HomeSection> =>
    granted.has(app)
      ? sources.readNative(input).pipe(
          Effect.map((result) => build(result.records, result.truncated, now)),
          Effect.catch((error) => Effect.succeed(nativeFailureSection(app, error, checkedAt))),
        )
      : Effect.succeed(
          section(APP_SECTION[app], checkedAt, { state: "off", reason: APP_OFF_REASON[app] }),
        );

  const messages = Effect.gen(function* () {
    const loops = yield* sources
      .feeder("loops")
      .pipe(
        Effect.flatMap((body) => decodeLoops(body).pipe(Effect.mapError(() => "invalid" as const))),
      );
    // Only the collector's age is used from the day view.
    const age = yield* sources.feeder("day").pipe(
      Effect.flatMap((body) => decodeDay(body)),
      Effect.map((day) => day.collectorAgeMinutes),
      Effect.orElseSucceed(() => null),
    );
    return messagesSection(loops, age, now);
  }).pipe(
    Effect.catch((failure) => Effect.succeed(feederFailureSection("messages", failure, checkedAt))),
  );

  const finances = sources.feeder("money").pipe(
    Effect.flatMap((body) => decodeMoney(body).pipe(Effect.mapError(() => "invalid" as const))),
    Effect.map((money) => financesSection(money, now)),
    Effect.catch((failure) => Effect.succeed(feederFailureSection("finances", failure, checkedAt))),
  );

  const sections = yield* Effect.all(
    [
      finances,
      messages,
      native(
        "calendar",
        {
          app: "calendar",
          start: nativeInstant(now),
          end: nativeInstant(now + CALENDAR_WINDOW_HOURS * 3_600_000),
          limit: 50,
        },
        calendarSection,
      ),
      native(
        "reminders",
        { app: "reminders", includeCompleted: false, limit: 100 },
        remindersSection,
      ),
      native("notes", { app: "notes", limit: 25 }, notesSection),
    ],
    { concurrency: "unbounded" },
  );
  return { scope: "owner-desktop", sections } satisfies HomeSnapshot;
});

export const makeWith = Effect.fn("Home.makeWith")(function* (sources: HomeSources) {
  const [snapshot, invalidate] = yield* Effect.cachedInvalidateWithTTL(collect(sources), CACHE_TTL);
  // A grant change rereads at once; otherwise the shared cache is refreshed on the poll.
  const triggers = Stream.merge(
    Stream.tick(POLL),
    sources.nativeChanges.pipe(Stream.tap(() => invalidate)),
  );
  const subscribe = (scope: HomeViewerScope): Stream.Stream<HomeSnapshot> =>
    triggers.pipe(
      Stream.mapEffect(() => snapshot),
      Stream.map((s) => projectForScope(s, scope)),
      Stream.changesWith(sameContent),
    );
  return { subscribe };
});

const make = Effect.fn("Home.make")(function* (
  feederUrl: string = process.env.HEIWA_LIFE_URL ?? DEFAULT_FEEDER_URL,
) {
  const http = yield* HttpClient.HttpClient;
  const native = yield* NativeWorkflows.NativeWorkflows;

  const feeder = Effect.fn("Home.feeder")(
    function* (view: FeederView) {
      const url = new URL("/api/life", feederUrl);
      url.searchParams.set("view", view);
      const response = yield* http
        .execute(HttpClientRequest.get(url.toString()))
        .pipe(Effect.mapError(() => "not-running" as const));
      if (response.status !== 200) return yield* Effect.fail("not-published" as const);
      return yield* response.json.pipe(Effect.mapError(() => "invalid" as const));
    },
    Effect.timeoutOrElse({
      duration: FEEDER_TIMEOUT,
      orElse: () => Effect.fail("not-running" as const),
    }),
  );

  return yield* makeWith({
    grantedApps: native.status.pipe(
      Effect.map(
        (status) =>
          new Set(
            status.grants.filter((grant) => grant.resourceIds.length > 0).map((grant) => grant.app),
          ),
      ),
      Effect.orElseSucceed(() => new Set<NativeApp>()),
    ),
    readNative: native.read,
    feeder,
    nativeChanges: native.subscribeStatus.pipe(
      Stream.drop(1),
      Stream.as(undefined),
      Stream.catch(() => Stream.empty),
    ),
  });
});

export class HomeSummary extends Context.Service<
  HomeSummary,
  Effect.Success<ReturnType<typeof makeWith>>
>()("heiwa/home/HomeSummary") {}

export const layer = Layer.effect(HomeSummary, make()).pipe(Layer.provide(FetchHttpClient.layer));
