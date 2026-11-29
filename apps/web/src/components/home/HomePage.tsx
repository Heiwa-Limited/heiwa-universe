import { useAtomValue } from "@effect/atom-react";
import {
  AuthSettingsWriteScope,
  type EnvironmentId,
  type HomeSection,
  type HomeSectionId,
  type HomeSnapshot,
} from "@t3tools/contracts";
import { buildAgentRunEntries } from "@t3tools/client-runtime/state/activity";
import { scopedThreadKey } from "@t3tools/client-runtime/environment";
import { formatTokens, formatUsd, makeWindow } from "@t3tools/shared/usageFormat";
import { useNavigate } from "@tanstack/react-router";
import { ArrowLeftIcon, ChevronRightIcon } from "lucide-react";
import { AsyncResult } from "effect/reactivity";
import { useState } from "react";

import { cn } from "../../lib/utils";
import { useQuietThreadShells, useProjects } from "../../state/entities";
import { usePrimaryEnvironment, usePullRequestsSupported } from "../../state/environments";
import { homeLive } from "../../state/home";
import { useEnvironmentsWithScope } from "../../state/session";
import { useUsage } from "../../state/usage";
import { AppRouteModal, AppRouteModalClose } from "../AppRouteModal";
import { useApprovals } from "../approvals/useApprovals";
import { useProjectLookups } from "../CommandPaletteLookups";
import { PROVIDER_PRESENTATION } from "../usage/usageProviders";
import { Button } from "../ui/button";
import { ScrollArea } from "../ui/scroll-area";
import {
  type HomeCard,
  type HomeCardId,
  HOME_CARD_IDS,
  HOME_CARD_LABEL,
  aiCard,
  cardFromSection,
  developmentCard,
  formatAge,
  placeholderCard,
  scopeNote,
} from "./home.logic";
import { useCoalescedValue } from "./homeUpdates";
import { useNowMinute } from "../../hooks/useNowMinute";

const SERVER_SECTIONS: ReadonlyArray<HomeSectionId> = [
  "finances",
  "messages",
  "calendar",
  "reminders",
  "notes",
];

const STATE_DOT: Record<HomeCard["state"], string> = {
  ready: "bg-success",
  stale: "bg-warning",
  unavailable: "bg-muted-foreground/50",
  off: "bg-muted-foreground/30",
};

/**
 * The owner's day on this machine: a sidebar of sections and the selected section's detail.
 * Private sections come from the primary environment's owner-scoped Home stream, which is open
 * only while this page is; AI usage and development reuse Usage, Activity and Approvals state.
 */
interface HomePageProps {
  readonly section: HomeCardId | undefined;
  readonly onSelect: (section: HomeCardId | undefined) => void;
}

interface ServerHome {
  readonly scope: HomeSnapshot["scope"] | null;
  readonly sections: ReadonlyMap<HomeSectionId, HomeSection>;
  readonly missingReason: string;
}

const PENDING_REASON = "Loading from this Mac…";
const FAILED_REASON = "Home couldn't load from this Mac. It will retry when you reopen Home.";
const NO_OWNER_REASON = "Home's private sections need the owner's access on this environment.";

export function HomePage(props: HomePageProps) {
  const primary = usePrimaryEnvironment();
  const owned = useEnvironmentsWithScope(primary ? [primary] : [], AuthSettingsWriteScope);
  // The private stream opens only for the owner, on the connected primary environment.
  if (
    primary !== null &&
    primary.connection.phase === "connected" &&
    owned.has(primary.environmentId)
  ) {
    return <HomeWithServer {...props} environmentId={primary.environmentId} />;
  }
  return (
    <HomeView
      {...props}
      server={{
        scope: null,
        sections: new Map(),
        missingReason: primary === null ? PENDING_REASON : NO_OWNER_REASON,
      }}
    />
  );
}

function HomeWithServer(props: HomePageProps & { readonly environmentId: EnvironmentId }) {
  const result = useAtomValue(homeLive({ environmentId: props.environmentId, input: {} }));
  const snapshot = useCoalescedValue(AsyncResult.getOrElse(result, () => null));
  return (
    <HomeView
      {...props}
      server={{
        scope: snapshot?.scope ?? null,
        sections: new Map(snapshot?.sections.map((section) => [section.id, section]) ?? []),
        missingReason: result._tag === "Failure" ? FAILED_REASON : PENDING_REASON,
      }}
    />
  );
}

function HomeView(props: HomePageProps & { readonly server: ServerHome }) {
  const { server } = props;
  const ai = useAiCard();
  const nowIso = useNowMinute();
  const development = useDevelopmentCard(nowIso);
  const cards = new Map<HomeCardId, HomeCard>([
    ["ai", ai],
    ["development", development],
    ...SERVER_SECTIONS.map((id): [HomeCardId, HomeCard] => {
      const section = server.sections.get(id);
      return [id, section ? cardFromSection(section) : placeholderCard(id, server.missingReason)];
    }),
  ]);
  const selected = props.section ? cards.get(props.section) : undefined;
  const note = scopeNote(server.scope);
  const now = Date.parse(nowIso);

  return (
    <AppRouteModal label="Home">
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <header className="flex min-h-12 shrink-0 items-center gap-1 border-b ps-5 pe-2">
          {selected ? (
            <Button
              size="icon-sm"
              variant="ghost"
              className="-ms-2 md:hidden"
              aria-label="All sections"
              onClick={() => props.onSelect(undefined)}
            >
              <ArrowLeftIcon />
            </Button>
          ) : null}
          <h1 className="min-w-0 flex-1 truncate text-sm font-medium">
            {selected ? <span className="md:hidden">{HOME_CARD_LABEL[selected.id]}</span> : null}
            <span className={cn(selected && "max-md:hidden")}>Home</span>
          </h1>
          <AppRouteModalClose />
        </header>
        <div className="flex min-h-0 flex-1">
          <nav
            aria-label="Home sections"
            className={cn(
              "flex w-full shrink-0 flex-col border-e md:w-64",
              selected && "max-md:hidden",
            )}
          >
            <ScrollArea className="min-h-0 flex-1">
              <ul className="flex flex-col gap-0.5 p-2">
                {HOME_CARD_IDS.map((id) => {
                  const card = cards.get(id)!;
                  const active = selected?.id === id;
                  return (
                    <li key={id}>
                      <button
                        type="button"
                        aria-current={active ? "page" : undefined}
                        onClick={() => props.onSelect(id)}
                        className={cn(
                          "flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-start hover:bg-accent",
                          active && "bg-accent",
                        )}
                      >
                        <span
                          aria-hidden
                          className={cn("size-2 shrink-0 rounded-full", STATE_DOT[card.state])}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">
                            {HOME_CARD_LABEL[id]}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">
                            {card.summary}
                          </span>
                        </span>
                        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground md:hidden" />
                      </button>
                    </li>
                  );
                })}
              </ul>
              {note ? <p className="px-4 pb-4 text-xs text-muted-foreground">{note}</p> : null}
            </ScrollArea>
          </nav>
          <section
            aria-label={selected ? HOME_CARD_LABEL[selected.id] : "Overview"}
            className={cn("min-w-0 flex-1", !selected && "max-md:hidden")}
          >
            <ScrollArea className="h-full">
              <div className="mx-auto max-w-2xl p-5">
                {selected ? (
                  <CardDetail card={selected} now={now} paired={server.scope === "paired"} />
                ) : (
                  <Overview cards={cards} onSelect={props.onSelect} />
                )}
              </div>
            </ScrollArea>
          </section>
        </div>
      </div>
    </AppRouteModal>
  );
}

function Overview(props: {
  readonly cards: ReadonlyMap<HomeCardId, HomeCard>;
  readonly onSelect: (section: HomeCardId) => void;
}) {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {HOME_CARD_IDS.map((id) => {
        const card = props.cards.get(id)!;
        return (
          <button
            key={id}
            type="button"
            onClick={() => props.onSelect(id)}
            className="flex flex-col gap-1 rounded-lg border p-4 text-start hover:bg-accent"
          >
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              <span aria-hidden className={cn("size-2 rounded-full", STATE_DOT[card.state])} />
              {HOME_CARD_LABEL[id]}
            </span>
            <span className="text-base font-medium">
              {card.metric ? card.metric.value : card.summary}
            </span>
            {card.metric ? (
              <span className="text-xs text-muted-foreground">{card.summary}</span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

function CardDetail(props: {
  readonly card: HomeCard;
  readonly now: number;
  readonly paired: boolean;
}) {
  const { card, now } = props;
  const navigate = useNavigate();
  const sourceAge = formatAge(card.sourceAt, now);
  const checkedAge = formatAge(card.checkedAt, now);
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-lg font-semibold">{HOME_CARD_LABEL[card.id]}</h2>
        {card.metric ? (
          <p className="mt-1 text-2xl font-semibold tabular-nums">
            {card.metric.value}
            <span className="ms-2 text-sm font-normal text-muted-foreground">
              {card.metric.label}
            </span>
          </p>
        ) : null}
        <p className="mt-1 text-sm text-muted-foreground">{card.summary}</p>
        {card.reason ? <p className="mt-2 text-sm">{card.reason}</p> : null}
        <p className="mt-2 text-xs text-muted-foreground">
          {sourceAge ? `Source updated ${sourceAge}` : "Source time unknown"}
          {checkedAge && card.checkedAt !== card.sourceAt ? ` · checked ${checkedAge}` : ""}
        </p>
      </div>
      {card.items.length > 0 ? (
        <ul className="divide-y rounded-lg border">
          {card.items.map((item) => (
            <li key={item.id} className="flex items-baseline gap-3 px-4 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm">{item.title}</span>
                {item.detail ? (
                  <span className="block truncate text-xs text-muted-foreground">
                    {item.detail}
                  </span>
                ) : null}
              </span>
              {item.at ? (
                <time dateTime={item.at} className="shrink-0 text-xs text-muted-foreground">
                  {formatItemTime(item.at, now)}
                </time>
              ) : null}
            </li>
          ))}
        </ul>
      ) : props.paired &&
        card.state === "ready" &&
        card.id !== "ai" &&
        card.id !== "development" ? (
        <p className="text-sm text-muted-foreground">Details stay on the owner's desktop.</p>
      ) : null}
      {card.truncated ? (
        <p className="text-xs text-muted-foreground">Showing the first {card.items.length}.</p>
      ) : null}
      {card.links.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {card.links.map((link) => (
            <Button
              key={link.to}
              size="sm"
              variant="outline"
              onClick={() => void navigate({ to: link.to })}
            >
              {link.label}
            </Button>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function formatItemTime(at: string, now: number): string {
  const date = new Date(at);
  if (Number.isNaN(date.getTime())) return "";
  if (date.getTime() <= now) return formatAge(at, now) ?? "";
  return date.toLocaleString(undefined, {
    weekday: "short",
    hour: "numeric",
    minute: "2-digit",
  });
}

function useAiCard(): HomeCard {
  const [window] = useState(() => makeWindow(1, undefined, "hour"));
  const { shown, isPending, selectedEnvironments } = useUsage(window);
  const merged = shown?.merged ?? null;
  // The newest time any environment read its usage: the source time for this card.
  const readAt =
    selectedEnvironments
      .map((environment) => environment.summary?.readAt ?? null)
      .filter((at): at is string => at !== null)
      .sort()
      .at(-1) ?? null;
  return aiCard({
    answered: merged !== null,
    pending: isPending,
    readAt: merged === null ? null : readAt,
    costUsd: merged === null ? "" : formatUsd(merged.costUsd),
    tokens: merged === null ? "" : formatTokens(merged.totalTokens),
    providers: (merged?.providers ?? []).map((provider) => ({
      label: PROVIDER_PRESENTATION[provider.provider]?.label ?? provider.provider,
      detail: `${formatUsd(provider.costUsd)} · ${formatTokens(provider.totalTokens)} tokens`,
    })),
  });
}

function useDevelopmentCard(nowIso: string): HomeCard {
  const threads = useQuietThreadShells();
  const { projectByKey } = useProjectLookups();
  const runs = buildAgentRunEntries({ threads, projectTitleByKey: projectByKey });
  const { count } = useApprovals();
  const projects = useProjects();
  const pullRequestsSupported = usePullRequestsSupported();
  return developmentCard(
    {
      runs: runs.map((run) => ({
        id: scopedThreadKey(run.threadRef),
        title: run.projectTitle ? `${run.threadTitle} · ${run.projectTitle}` : run.threadTitle,
        state: run.state,
      })),
      waiting: count,
      projects: projects.length,
      pullRequestsSupported,
    },
    nowIso,
  );
}
