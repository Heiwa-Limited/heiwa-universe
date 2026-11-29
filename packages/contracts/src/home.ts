import * as Schema from "effect/Schema";

/**
 * Heiwa Home: the owner's day from local sources, as titles and times (never bodies), at most
 * `HOME_ITEM_LIMIT` items per section. Paired devices get states, counts and times only. AI usage
 * and development come from the client's existing Usage, Activity and Approvals state.
 */
export const HOME_ITEM_LIMIT = 8;

export const HomeSectionId = Schema.Literals([
  "finances",
  "messages",
  "calendar",
  "reminders",
  "notes",
]);
export type HomeSectionId = typeof HomeSectionId.Type;

/**
 * - ready: read now, from a source that is current.
 * - stale: read now, but the source itself has not refreshed within its window.
 * - unavailable: the source could not be read (not running, not this platform, failed).
 * - off: the owner has not connected the source.
 */
export const HomeSectionState = Schema.Literals(["ready", "stale", "unavailable", "off"]);
export type HomeSectionState = typeof HomeSectionState.Type;

/** Who is looking: the owner's desktop session, or a paired device with owner scope. */
export const HomeViewerScope = Schema.Literals(["owner-desktop", "paired"]);
export type HomeViewerScope = typeof HomeViewerScope.Type;

const Short = Schema.String.check(Schema.isMaxLength(160));
const Instant = Schema.String.check(Schema.isMaxLength(40));

export const HomeItem = Schema.Struct({
  id: Schema.String.check(Schema.isMaxLength(128)),
  title: Short,
  detail: Schema.NullOr(Short),
  /** The item's own time (event start, reminder due, note edit, message age), ISO 8601. */
  at: Schema.NullOr(Instant),
});
export type HomeItem = typeof HomeItem.Type;

export const HomeMetric = Schema.Struct({ label: Short, value: Short });
export type HomeMetric = typeof HomeMetric.Type;

export const HomeSection = Schema.Struct({
  id: HomeSectionId,
  state: HomeSectionState,
  /** Why the section is stale, unavailable or off; null when ready. Never contains record text. */
  reason: Schema.NullOr(Short),
  /** When the source produced this data, if it says; ISO 8601. */
  sourceAt: Schema.NullOr(Instant),
  /** When Heiwa read the source; ISO 8601. */
  checkedAt: Instant,
  /** Total items at the source, which may exceed the items shown. */
  count: Schema.NullOr(Schema.Int),
  metric: Schema.NullOr(HomeMetric),
  items: Schema.Array(HomeItem).check(Schema.isMaxLength(HOME_ITEM_LIMIT)),
  truncated: Schema.Boolean,
});
export type HomeSection = typeof HomeSection.Type;

export const HomeSnapshot = Schema.Struct({
  scope: HomeViewerScope,
  sections: Schema.Array(HomeSection),
});
export type HomeSnapshot = typeof HomeSnapshot.Type;

export class HomeError extends Schema.TaggedError<HomeError>()("HomeError", {
  detail: Short,
}) {
  override get message() {
    return this.detail;
  }
}
