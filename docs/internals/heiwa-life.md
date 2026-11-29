# Heiwa Life: the EA and life systems inside Heiwa

Status: plan, 2026-11-28. Owner: Devon. Follows [Heiwa gateway](heiwa-gateway.md) and
[What Heiwa takes from the foundation](foundation.md).

## Goal

Anyone who installs Heiwa from GitHub gets the executive assistant on their own devices: their
messages, people, calendar, reminders, notes, money and AI work in one local place, with
schedules that run themselves and proposals they approve. Nothing about one person is in the
repository, and nothing depends on a side runtime or on upstream's services.

## Where things are today

| Capability                                                     | Lives in                                                                            | Works for anyone?                      |
| -------------------------------------------------------------- | ----------------------------------------------------------------------------------- | -------------------------------------- |
| Calendar, Reminders, Notes, Mail read/propose/apply            | `apps/server/src/native` (`NativeWorkflows`, `MailIndex`)                           | Yes                                    |
| On-device triage (FoundationModels)                            | `heiwa-model` helper, `heiwa.native.triage`                                         | Yes (macOS 26+)                        |
| Scheduler, webhooks, delivery proof                            | `scheduledTasks`, `scheduling`                                                      | Yes                                    |
| A2UI v1.0 renderer, Decisions cards                            | `apps/web/src/components/a2ui`, `decisions/DecisionsBridge`                         | Renderer yes; asks engine no           |
| Home (finances, AI, dev, notes, messages, reminders, calendar) | `home/HomeSummary`, `/home` (PR #204)                                               | Apple parts yes; messages and money no |
| `heiwa_life` MCP tool (open loops, day)                        | PR #200, behind Labs                                                                | No: reads the feeder                   |
| Message, notification, focus collection                        | `~/heiwa-root` (`collect.py`, `root.db`, launchd, runs in Rex for Full Disk Access) | No                                     |
| Asks engine, signed one-tap answers                            | `~/heiwa-root/asks_server.py` on 127.0.0.1:8790                                     | No                                     |
| Daily brief, drift checks, hygiene                             | `~/heiwa-ea` (`daily.sh`, `brief.py`, `drift.py`), `~/heiwa-root/hygiene.py`        | No                                     |
| Month planning, shift and routine calendars                    | `~/heiwa-ea` (`gen_calendar.py`, `shifts.py`, `routine.py`, AppleScript loaders)    | No: one person's data in code          |
| People, cadence, reconnect suggestions                         | `~/heiwa-ea` (`contacts.py`, `reconnect.py`, `sync.py` with named people)           | No: names hard-coded                   |
| Message archive (per-person history)                           | `chat.db` read ad hoc; ChatGPT exports on disk                                      | No                                     |
| Holdings and net worth                                         | `~/heiwa-ea/markets.json`, `market.py` (Yahoo prices)                               | No                                     |

Everything in the right-hand "No" rows is Python on one Mac, keyed to one person. The work below
moves each into `apps/server` as a service with a contract, tests on synthetic fixtures, an RPC
and MCP surface behind a scope, and a settings page. The Python stays running until its
replacement passes its exit check on this machine, then it is retired.

## Workstreams

### 1. Life store and collectors (`apps/server/src/life`)

A `LifeStore` (new migrations in the server database) and collectors that run in the server:

- **Messages**: read `~/Library/Messages/chat.db` read-only through `nodeSqliteClient`. Decode
  `attributedBody` (typedstream) for macOS 13+ bodies. Store thread, handle, direction, time and a
  body hash; store bodies only when the owner turns on message content.
- **Notifications**: the usernoted database, app and time only by default.
- **Focus**: frontmost-app intervals from the desktop main process (`NSWorkspace` notifications
  through the existing native bridge), not from `knowledgeC.db`.
- **AI usage**: already in `usage`; LifeStore links it, it does not copy it.

Full Disk Access belongs to Heiwa.app, granted once in onboarding. The collector detects a TCC
denial and shows the section as off with the exact System Settings path, the same way Home does.
While a user has not granted it, nothing is read.

Contract: `life.ts` in `packages/contracts` (thread, person, signal; never a body unless the
`life:read-content` scope is present). The `heiwa_life` tool and `HomeSummary` read `LifeStore`
instead of the loopback feeder, which removes `HEIWA_LIFE_URL`.

Done when a fresh macOS user account, with the app installed from a GitHub Release and Full Disk
Access granted, sees Messages on Home and gets open loops from `heiwa_life` in a Claude Code
terminal, with no Python running.

### 2. People and the message archive (`life/people`)

The generalized form of the per-person archive and reconnect work:

- **People** come from Contacts (CNContactStore through the Swift helper), merged with message
  handles. The owner pins close people and sets a cadence per person in the app. No names live in
  code or config files in the repository.
- **Archive**: an append-only per-person history that survives the phone pruning old messages.
  Sources: `chat.db` snapshots, and importers for a ChatGPT `conversations.json` export, Mail
  threads (from `MailIndex`) and WhatsApp text exports. Stored locally; export as Markdown or
  JSONL per person.
- **Cadence**: last contact, typical gap, and "reconnect" suggestions, excluding people the owner
  marks as daily contacts. Suggestions become Decisions cards, never sent messages.
- **Search**: metadata search for agents under `life:read`; content search only under
  `life:read-content`, and only with a local model unless the owner allows a cloud provider.

Done when the owner can open a person, see the full thread history across sources, export it, and
an agent with `life:read` can list who is overdue without seeing message text.

### 3. Scheduling workflows (`scheduledTasks` plus `native`)

Turn the month-plan and routine scripts into a product feature:

- **Plans**: a `CalendarPlan` contract (blocks, recurrence, calendar, alarms, prep time) the owner
  edits in the app or an agent drafts. Heiwa diffs a plan against EventKit and produces
  `NativeWorkflows` proposals; apply reads back and records, so regenerating a plan only touches
  the events it owns (the `[EA]`/title-prefix rule from `heiwa-ea`, kept as a stored owner tag).
- **Templates**: shift blocks, workouts and routines as reusable templates with prep and travel
  buffers (generalizes `shifts.py`, `routine.py`, `capacity.py`).
- **Drift**: a scheduled check comparing the calendar with the plan (generalizes `drift.py`);
  drift raises a Decisions card with the proposed fix.
- **Daily brief**: a built-in scheduled task at a time the owner picks. It renders an A2UI
  surface (schedule, open loops, money, reminders, each dated with its source) into a thread and,
  when paired, pushes to the phone. Replaces `daily.sh` and the 06:00 launchd job.
- **Hygiene**: weekly scheduled task with updates, exposure and disk, as a card with one-tap
  follow-ups. Replaces `hygiene.py`.

Done when the brief and hygiene runs appear as scheduled-task runs with outcomes on every client,
a plan applies to Calendar through proposals with read-back, and the launchd jobs are removed.

### 4. Decisions without the Python asks engine (`decisions`)

Move the asks rules, limits (5 a day, 2 a kind) and signed answers into the server, stored in its
database. `DecisionsBridge` and the 127.0.0.1:8790 dependency go away. Answers still only create
proposals; nothing writes Apple data without review.

### 5. Finances (`life/finance`)

Holdings entered in the app (or imported from a broker CSV export) and stored in the secret store,
never in a file the repository reads. A price provider is an explicit, labeled network setting,
off by default; with it off, Home shows positions and the last manual valuation. Net worth and
positions feed Home's finance section directly, replacing the feeder `view=money` contract.
Heiwa never trades, moves money or signs in to a broker for the user.

### 6. A2UI everywhere

Heiwa already renders A2UI v1.0 for Decisions. Extend it so any agent can use it:

- **`heiwa_ui_render` MCP tool**: an agent sends an A2UI document; the server validates it against
  Heiwa's catalog (the A2UI basic catalog mapped to Heiwa components) and posts it into the
  thread. Button actions come back to the agent as structured user turns, or become Decisions when
  they would change something outside Heiwa.
- **MCP App bundle**: the same renderer packaged as an MCP App resource, so surfaces render in
  Claude and other MCP hosts, not only Heiwa clients.
- **Mobile**: render the same documents in the Expo app (React Native components for the catalog).
- **Discord adapter** (gateway phase 2): a strict subset to embeds and buttons.
- CI validates every built-in surface (brief, hygiene, proposal, finance) against the A2UI schema.

The MCP tool text counts against `agentContextBudget.json`; each addition needs the
`agent-context-increase` label and a measured reason.

### 7. Capabilities from what the user already has

A `CapabilityRegistry` that discovers, lists and gates tools already on the machine, so Heiwa does
not rebuild integrations:

| Source                  | Discovery                                                         | Exposed as                                                           |
| ----------------------- | ----------------------------------------------------------------- | -------------------------------------------------------------------- |
| Apple Shortcuts         | `shortcuts list` (and folders)                                    | A tool per allowed shortcut; any app with App Intents becomes usable |
| MCP servers             | Import from Claude Code, Codex, Cursor and Claude Desktop configs | Proxied MCP tools under Heiwa's scopes                               |
| CLIs on PATH            | Known list (`gh`, `gcloud`, `op`, `brew`, …) plus user-added      | Terminal tools with per-command allowlists                           |
| Scriptable apps         | `sdef` dictionaries of installed apps                             | AppleScript actions, proposal-gated                                  |
| Web apps without an API | The in-app browser (`preview`)                                    | Browser tasks the user signs in to themselves                        |

Every discovered capability starts off. The owner enables it in Settings → Capabilities, chooses
read or write, and write actions from unattended turns are proposals (foundation rule 1). Heiwa
never enters credentials.

### 8. Packaging for any user

- **Onboarding**: one flow for Full Disk Access, Automation, Calendars, Reminders, Contacts and
  notifications, each optional and each showing what it unlocks.
- **Releases**: signed and notarized builds on GitHub Releases under `Heiwa-Limited/heiwa-universe`,
  with the desktop update feed pointed there (`desktopUpdate` from Off to On). Needs a Developer ID
  certificate and notarization credentials in the release workflow.
- **Mobile**: the Expo app now has Heiwa bundle ids and no upstream EAS project; it needs Heiwa's
  own EAS project (`HEIWA_EAS_PROJECT_ID`, `HEIWA_EAS_OWNER`) and Apple team to ship.
- **Labs**: life features ship behind Labs flags until each passes its exit check.
- **No personal data in the repo**: fixtures are synthetic; per-person facts (employer, people,
  holdings) live only in the user's database.

## Upstream removal still open

The identity rename (`@heiwa/*` packages, `HEIWA_*` variables, `heiwa_*` MCP tools, bundle ids,
schemes, the project file `heiwa.json`) is done, and upstream's marketing site is deleted. Left:

1. **T3 Chat account linking and tunnel plans** (`infra/relay/src/t3chat`, web `clerk/T3Chat*`,
   `TunnelUsage`): a link to a separate commercial product. Remove.
2. **Cloud sign-in and managed tunnels** (`cloud`, `relay`, Clerk): Off in Heiwa builds. Either
   delete, or keep `infra/relay` as a self-hosted relay for phone push with Heiwa's own Clerk
   instance. Decide before mobile ships.
3. **`triage`**: clones upstream's repository to triage upstream bugs. Remove with its CLI
   command, RPCs and `.github/triage`.
4. **`infra/task-cache`**: upstream's CI cache service. Remove with `scripts/test-cached.ts`.
5. **Legal pages**: mobile links default to `https://heiwa.ltd/{privacy-policy,…}`, which must be
   published before a store release.

## Order

| Phase | Scope                                                      | Exit check on this Mac                                          |
| ----- | ---------------------------------------------------------- | --------------------------------------------------------------- |
| 0     | Identity rename, Home (#204)                               | Live app runs the renamed build; Home shows Apple sections      |
| 1     | LifeStore and collectors; `heiwa_life` and Home read it    | Messages on Home with the feeder stopped                        |
| 2     | Decisions engine in the server                             | Asks answered in-app with `asks_server.py` stopped              |
| 3     | Daily brief and hygiene as scheduled tasks (A2UI surfaces) | Three days of runs recorded; launchd jobs removed               |
| 4     | Plans and templates; drift                                 | A month plan applied through proposals with read-back           |
| 5     | People and archive; importers                              | Full history for pinned people; export works                    |
| 6     | `heiwa_ui_render`, MCP App bundle, Capabilities registry   | An agent renders a card; a Shortcut runs as an approved tool    |
| 7     | Finance service; upstream cloud and T3 Chat removal        | Home finances without `markets.json`; no `t3chat` code left     |
| 8     | Signed releases and onboarding                             | A second macOS account installs from GitHub and completes setup |

Each phase lands as its own pull request into `dev` with tests on synthetic fixtures and is
installed on this Mac with `node scripts/desktop-channel.ts install` before the next starts.
