# Development

## First checkout

Install `vp` using the [root README](../../README.md#install-vp). It provides the Node version
pinned in `package.json` (Node 26), so no separate Node install is needed. From the repository root:

```sh
vp i
vp run dev
```

Open the pairing URL printed by the dev runner. The bare origin does not authenticate
a new browser.

Prefer a container? See [Dev container](../internals/devcontainer.md) for VS Code and Codespaces setup.

## GitCafe mirror (optional)

GitHub is the source of truth. [git.cafe/Heiwa-Limited/heiwa-universe](https://git.cafe/Heiwa-Limited/heiwa-universe) is a
two-way synced mirror with much higher API rate limits, which helps when many agents work at once.
You never need it to contribute.

Pushes, PRs, comments, reviews, labels, and issue edits made on GitCafe sync to GitHub within
about a minute, and PR and issue numbers match. CI runs on GitHub, and its checks show up on
GitCafe.

```sh
git remote set-url origin https://git.cafe/Heiwa-Limited/heiwa-universe.git
git remote add github https://github.com/Heiwa-Limited/heiwa-universe.git
gh repo set-default Heiwa-Limited/heiwa-universe   # `gh` is still used for merging
bun install -g @gitcafe/cli@latest   # `cafe` needs Bun 1.2 or newer
cafe auth login && cafe auth http setup
cafe skills install --global  # optional: cafe-* skills for coding agents
```

With `origin` on git.cafe, work through GitCafe and leave GitHub's API alone:

- Push to `origin`, open PRs with `cafe pr create` (`--head owner/repo:branch` from a fork) or
  `cafe stack submit`, and use `cafe` for everything after that. Link the git.cafe PR URL, not the
  github.com one, wherever a tool tracks the PR, so polling stays on GitCafe.
- Read checks with `cafe pr status <n>`, and GitHub Actions logs with `cafe ci logs <run>` (run ids
  from `cafe ci list --pr <n>`). `cafe ci rerun <run>` reruns one. These need `cafe` 0.11 or newer.
- Write closing references as `Fixes Heiwa-Limited/heiwa-universe#<n>`. GitCafe turns a bare `#<n>` in text it
  syncs to GitHub into a git.cafe link, and GitHub does not close issues from those.
- Merge with `gh pr merge <n> --match-head-commit <sha>`, because `cafe pr merge` cannot pin the
  commit you reviewed.
- `cafe` commands differ from `gh`: `cafe issue comments <n>` not `--comments`, `cafe pr status`
  not `pr checks`.

## Choosing a dev process

Use `vp run dev` for server and web, or `vp run dev:desktop` for the Electron client.
`dev:server` and `dev:web` start those processes separately.
See the [mobile README](../../apps/mobile/README.md) for native builds and Metro.

Flags go directly after the task name, for example `vp run dev --home-dir /tmp/heiwa-dev`.
Add `--browser` to open a browser automatically.

### State and ports

Linked worktrees default to their own `.heiwa/userdata`, even when `HEIWA_HOME` is set.
The main checkout defaults to `~/.heiwa/dev`. An explicit `--home-dir` wins in both cases.
The first start in a worktree seeds its empty database from a read-only copy of
`~/.heiwa/userdata/statev2.sqlite` if the source is at most 500 MiB. Larger sources warn
and dev starts with an empty database. `--no-seed` or `HEIWA_DEV_SEED=0` skips seeding.
To copy a larger source, run `vp run migrate-dev-db` with dev stopped. It may use
substantial disk space before pruning.
Never run a development server against the live `~/.heiwa/userdata`.
See [test data](../../AGENTS.md#test-data) for copying a consistent database snapshot.

Read ports from the `[dev-runner]` output. Worktrees derive stable preferences from their paths,
but occupied ports can shift them. `HEIWA_PORT_OFFSET` or `HEIWA_DEV_INSTANCE` can select a
different preference when needed.

### Replay provider

`vp run dev` registers `Replay (dev)`, a local ACP agent at
[dev-replay-agent.ts](../../apps/server/scripts/dev-replay-agent.ts). It plays recorded
ACP transcripts with simulated streaming, so the real adapter, orchestration, and UI run
without a paid model. Each scenario is a model, and each prompt plays the next recorded turn.
Bundled servers, including desktop dev, skip it because they have no agent script.
Dev servers add it back on start, so turn it off in Settings instead of removing it.
To add a scenario, point a `SCENARIOS` entry at a generic ACP replay fixture
(`registry_transcript.ndjson`) or a file in [dev-replay](../../apps/server/scripts/dev-replay).
The agent replays session updates, permission requests, and questions. It drops session setup
and vendor frames, so Grok and fx recordings lose their vendor-only behavior.

### Sharing and remote debugging

`vp run dev --share` publishes the web port over the machine's tailnet and prints a pairing URL
for that origin. Give the tester the complete URL, including its token. The dev runner removes
its mapping on exit.

Leave `VITE_HTTP_URL` and `VITE_WS_URL` unset. Vite proxies the backend through the browser's
origin so the same build works over localhost and remote connections.

Shared runs enable bundled dev to avoid a network round trip for each import level.
`HEIWA_BUNDLED_DEV=0` opts out when debugging bundler differences. Two reload traps matter
when changing this setup:

- The web entry must dynamically import the app so React refresh initializes before application
  chunks. Static imports can work on first load and fail after a route split.
- Bundled dev rebuilds Tailwind through watched files. Its ordinary Vite hot-update hook expects
  a server/module graph that Rolldown does not provide.
- The app and its routes are lazy chunks, built on first request. A plugin pre-bundles the
  startup chain when the server starts. Renaming or moving a startup route or the app entry
  silently drops it from that list.

The workarounds live in the [web entry](../../apps/web/src/bootstrap.ts),
[Tailwind plugin](../../apps/web/vite/tailwind.ts), and
[startup warmup](../../apps/web/vite/warmBundledDev.ts).

`vp run dev --share --built` skips the Vite dev server. It runs `vp build --watch` for the web
app, and the backend serves `apps/web/dist` on the same tailnet URL and pairing flow. Use it when
someone tests over a slow link or only needs to use the app: loads are production size, and the
first load does not wait for dev bundling. There is no HMR. After an edit, wait for the
`built in` line (about 6 s), then reload. Until the first build exists, the URL shows a page that
reloads by itself. The license manifest is not generated in this mode. `--built` requires
`--share` and the `dev` mode.

#### Reusable dev credential

Use this only on a hostname where you trust every service. Browsers send cookies to all ports
on that hostname. Any service you visit there can receive the reusable admin credential,
including services unrelated to Heiwa. If you run untrusted services on that hostname, keep
normal per-environment pairing instead.

To use one browser profile across web dev worktrees on the same hostname, generate one fixed
value once:

```sh
openssl rand -hex 32
```

Put that value in the main checkout's gitignored `.env`:

```dotenv
HEIWA_DEV_AUTH_TOKEN=<the value generated above>
```

The `heiwa.json` Setup Worktree action links that file to each worktree's `.env`. The dev runner reads repository env files at startup. `.env.local` and inherited process
environment values override `.env`, so no per-worktree export is needed after setup.

For a manual worktree or launcher without that link, export the same fixed value instead:

```sh
export HEIWA_DEV_AUTH_TOKEN="<the value generated above>"
```

Do not generate a new value at startup. Start or restart `vp run dev --share` after configuration,
then open its printed startup pairing URL once per browser profile on that hostname. Later web dev
servers on the same hostname accept the shared cookie across ports. The cookie expires after 30
days. Reload an old tab if its URL now serves a replacement environment.

The token and startup pairing URLs are reusable administrative secrets. Never put them in a
commit, pull request, or public output. Every server still seeds its own auth database record at
startup and keeps its own SQLite data, signing key, and revocation state. Desktop and non-dev
servers ignore the value. See [environment authentication](../internals/environment-auth.md#reusable-dev-credential)
for the security model.

## Checks

`vp run check:changed` runs CI's fast checks for your branch's changes: format and lint of the
changed files, `knip:check` when code or a manifest changes, the generated GraphQL checks, typecheck
of the affected packages and their dependents, and the test files beside the changed files. It also
runs the checks that read other files: the agent context budget when the server is affected, and
React Compiler coverage for only the changed web and mobile files. It maps
files to packages with [ci-changes.cjs](../../.github/scripts/ci-changes.cjs), as CI does. It
compares against the closest merge base with any remote's `main`, so a fork whose `main` lags
upstream still compares against upstream, or with a ref you pass. CI still runs the full
test suites and the jobs the summary lists, so a local pass does not promise a green CI run.

The steps run side by side, as many at once as the machine allows: one per two cores and per 6 GiB
of available memory. On a large machine a run takes about as long as its slowest step, usually
knip's exports pass at about 10 s. Pass `--concurrency <n>` or set `CHECK_CHANGED_CONCURRENCY` to
change the limit (`1` runs the steps one by one). A step that runs past `--timeout <seconds>` or
`CHECK_CHANGED_TIMEOUT` (default 900) is killed with every process it started and reported as
`TIMEOUT`, not as a failing check. When the files are exactly those of the last passing run, it prints that
run's summary instead of running again. Any change to a file, the install, or a generated file runs
the checks again.

While you iterate, run single checks:

```sh
vp test run <files>
vp lint <files>
vp run --filter <package> typecheck
```

In `apps/web`, a test that renders React or touches the DOM is named `*.browser.test.{ts,tsx}`
and runs in headless Chromium with the React Compiler on, like the app. There is no jsdom; other
`*.test.ts` files run in Node.

TypeScript workspaces typecheck with `tsc`. The `typescript` catalog entry is
`@tsc-rs/typescript`, the tsc-rs drop-in, with Effect diagnostics, quick fixes, and
refactors built in. VS Code uses it through `js/ts.tsdk.path` in `.vscode/settings.json`.

Use `vp run lint:mobile` for native mobile changes. CI owns the full suite; see
[ci.yml](../../.github/workflows/ci.yml) for its current jobs.
The [manual Windows lane](../../.github/workflows/windows-tests.yml) is available for focused
Windows investigation while that suite is not a required gate.

### Unused code

`vp run knip:check` checks unused files and dependencies across the repo, then
unused runtime exports in `apps/server`, `apps/desktop`, `apps/web`, and every internal package under
`packages/`. CI enforces both checks.
Exported types and Effect schemas are allowed without consumers. The schema preprocessor
recognizes schema types, including aliases and schema classes; functions that create or decode
schemas remain checked. Canonical Effect service construction APIs stay exported with an explicit
`@public` annotation, which Knip recognizes. Completely unused files remain checked too.
Named exports in web UI component modules are kept as complete component sets. Knip ignores
unused exports in `apps/web/src/components/ui/*.tsx`, while still reporting an entire unused file.
Use `vp run knip --workspace apps/web` to audit one workspace, including exports,
or `vp run knip:production --workspace apps/web` to find code kept alive only by tests.
The full export audit still has findings and is not a repo-wide CI gate. Extend the
export check's workspace selectors as more workspaces become clean. Review callers before
deleting code; production mode can also report development scripts and test fixtures.
Runtime-discovered entrypoints and dependency exceptions belong in [knip.jsonc](../../knip.jsonc).

## Desktop artifacts

Local artifact builds are unsigned by default and write to `release/`:

```sh
vp run dist:desktop:dmg
vp run dist:desktop:linux
vp run dist:desktop:win
```

DMGs default to the host architecture. Use `--arch` to choose another target and `--keep-stage`
to retain packaging files for inspection. Run `vp run dist:desktop:artifact --help` for other
options.

### Linux AppImage prerequisites

Build on Linux because the browser-secret helper links against the host's libsecret. Install
Rust, C/C++ build tools, libsecret development headers, pkg-config, and ImageMagick.

Ubuntu and Debian:

```sh
sudo apt-get update
sudo apt-get install cargo rustc build-essential libsecret-1-dev pkg-config imagemagick
```

Fedora:

```sh
sudo dnf install rust cargo gcc gcc-c++ make libsecret-devel pkgconf-pkg-config ImageMagick
```

Arch Linux:

```sh
sudo pacman -S rust base-devel libsecret pkgconf imagemagick
```

The C toolchain, pkg-config, and libsecret headers are also needed for Linux desktop development.

### macOS DMG prerequisites

Install the Xcode Command Line Tools with `xcode-select --install` and install Rust.
For a cross-architecture or universal build, add the requested Rust targets:

```sh
rustup target add aarch64-apple-darwin x86_64-apple-darwin
```

### Windows installer prerequisites

Install Rust, Python 3, and Visual Studio Build Tools with **Desktop development with C++**.
Include the Windows SDK and the MSVC build tools and Spectre-mitigated libraries for the target
architecture. Add its Rust target:

```powershell
rustup target add x86_64-pc-windows-msvc
# For an ARM64 installer:
rustup target add aarch64-pc-windows-msvc
```

NSIS is downloaded by electron-builder. WSL support additionally needs the Linux CLI archive
passed as `--wsl-runtime`; see the
[release runbook](./release.md#windows-payload-topology-and-update-validation).

### Installing the dev or main channel

Managed macOS previews expose **Settings → About → App updates**: choose Development
(`dev`) or Stable (`main`), check GitHub, then **Update & Restart**. The selection becomes
this machine's followed channel only after a successful install. Both the UI and CLI use
the same installer. The UI always fetches the selected branch tip; it never installs a stale
channel cache or restores an older database automatically.

The first installation of a build containing these controls must use the CLI below. It
registers the local Node executable, source checkout and build PATH in
`~/.heiwa/userdata/desktop-source-updater.json`. Keep that checkout and toolchain available.
The detached helper survives app shutdown and leaves `app-operation.json` plus
`app-update.log` in the registered build cache. A development window or another data profile
cannot replace the canonical installed app. These are source-build controls, not a
published binary release feed.

Heiwa has no release feed yet. On the owner's Mac, `/Applications/Heiwa.app` is built from the
tip of `origin/dev` or `origin/main` with:

```sh
vp run desktop:channel status         # installed channel, commit, version; whether origin moved
vp run desktop:channel install        # build and install the tip of the tracked channel (dev by default)
vp run desktop:channel switch main    # track main and install it, reusing its cached build if any
vp run desktop:channel rollback       # swap back to the previously installed app
```

Builds run in a detached worktree at `~/.cache/heiwa-desktop-channels/checkout` at the exact
remote commit, never the current checkout. The last build of each channel, the one-generation
rollback copy, and `state.json` (the tracked channel) live beside it. Each bundle is signed with
`scripts/sign-macos-local.sh` and carries `Contents/Resources/heiwa-channel.json`; About shows the
channel next to the commit. The bundle id and data directory do not change, so privacy grants and
data carry across. Without the local identity the command stops; `--allow-adhoc-signature`
continues, at the cost of every privacy grant on each install.

A running Heiwa at the install path is asked to quit (SIGTERM, handled like Cmd-Q) before the
swap. Both channels share `~/.heiwa`. Before a build that would migrate the database runs, the
command snapshots `userdata/statev2.sqlite` into `~/heiwa-backups/heiwa-desktop/snapshots`. A
build that does not know every migration the database records is refused;
`--restore-db-snapshot` installs it with the newest snapshot it can read and sets the newer
database aside under `displaced/`, so work done since that snapshot is not in the restored
database. Only the database is protected: settings, secrets, attachments, worktrees and provider
state are shared as they are.

Pass `--app`, `--data-dir`, `--cache-dir` and `--backup-dir` to exercise the flow against
temporary directories.

### Promoting dev to main

`main` only ever receives a `dev` commit that was installed with `desktop:channel install` and run.
Both branches require a pull request and an up-to-date head, and each promotion leaves a merge
commit on `main` that `dev` does not have, so promote through a temporary branch instead of
merging `main` back into `dev`:

```sh
git fetch origin
git switch -c promote/<date> origin/dev
git merge origin/main        # must change no files; stop and investigate if it does
git diff --quiet origin/dev  # confirms the tree is exactly dev's
git push -u origin promote/<date>
```

Open a pull request from that branch into `main`, merge it with a merge commit once `Check` is
green, and delete the branch. Then run `vp run desktop:channel status` to confirm `origin/main`
is the commit you promoted.

### Signing and passkeys

Add `--signed` after configuring the platform credentials in the
[release runbook](./release.md). macOS passkeys need a signed, provisioned app; follow the
[Connect setup](./connect-setup.md#desktop-passkeys) for local signing and renderer HMR.
