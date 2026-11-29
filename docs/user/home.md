# Home

Home is your day on this Mac in one place: **Finances**, **AI usage**, **Development**, **Ideas &
notes**, **Messages**, **Reminders** and **Calendar**. Open it from **Home** at the bottom of the
sidebar. Pick a section on the left to see its detail on the right.

## Where each section comes from

| Section       | Source                                               | Shown                                       |
| ------------- | ---------------------------------------------------- | ------------------------------------------- |
| Finances      | This Mac's feeder (`/api/life?view=money`, loopback) | Net worth and number of positions           |
| AI usage      | The same data as **Usage**, past 24 hours            | Cost and tokens, by provider                |
| Development   | The same data as **Activity** and **Approvals**      | Running agents, items waiting on you        |
| Ideas & notes | Apple Notes folders you granted                      | Recent note titles                          |
| Messages      | This Mac's feeder (`/api/life?view=loops`, loopback) | Who is waiting on a reply, and for how long |
| Reminders     | Apple Reminders lists you granted                    | Open reminders by due date, overdue count   |
| Calendar      | Apple Calendar calendars you granted                 | Events in the next 24 hours                 |

Home reads only what you already connected. An Apple app you have not granted in
**Settings → Apple apps** shows as _Not connected_, and Home does not read it. Home never shows
note or message text: only titles, names, times and counts, at most eight items per section.

Nothing in Home runs a model or calls a remote service. Finances are totals the feeder already
computed; Home does not fetch prices.

## Freshness

Every section says when its source last updated:

- **Up to date**: read just now from a source that is current.
- **Out of date**: read just now, but the source has stopped refreshing (the collector has not run
  for 15 minutes, or the finance summary is more than a day and a half old).
- **Unavailable**: the source could not be read, for example the feeder is not running or this is
  not a Mac.
- **Not connected**: you have not connected the source.

Home updates when a source changes. It redraws at most once per frame while it is on screen, and
does no work while the window is hidden; the newest data appears when you come back.

## Paired devices

Home's private sections need the owner's access. On a paired device with that access, Home shows
each section's state, counts and times, but names, titles and amounts stay on the owner's desktop.
Devices without owner access see AI usage and development only.

Home's data is not available to agents or MCP tools, and Home adds no HTTP endpoint. For what agents
can see of your day, see [Life signals](./life-signals.md).
