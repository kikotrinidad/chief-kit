# Developing chief-kit

Notes for anyone changing chief-kit.

## How it fits together

- **chief-kit** (`chief-kit/`) is the whole plugin: the team pane, the band above the prompt, `/chief-kit`, the team
  lead, and teams across machines. Its state types are in `chief-kit/types/index.d.ts`.
- Sessions share status through small files in `~/.claude/chief-kit/sessions/`, one per session.
- Team mates on other machines trade status messages instead (`chief-kit/hooks/remote.ts`), through
  `$.session.send`. The receiving chief-kit takes them in a `session.receive` hook, so the model never reads them,
  and writes each one beside the local files as `remote-<id>.json`. Answers go to the address in the message's
  frame: a session's listed name can't be used, since the `[ref]` after it differs per machine.
- A session elsewhere is trusted (`ChiefKitContact.trusted`) only after an invite token comes back, the person
  joins its invite, or presses **Accept**. Only trusted contacts get status, appear in the Teams list or can lead; they
  and the team mates they pass on are written as `remote-<id>.json`. Untrusted senders are rate-limited
  (`mayTake`). Contacts and tokens live in `$.store`, shared by every session on the
  machine.

## Design rules

- chief-kit is off in every session until `/chief-kit` switches it on there. While off it counts nothing and shows
  no pane; it only keeps invites from other sessions.
- It makes no model calls of its own. In a team it adds one short role line to the prompt, and holds a member
  once after a commit to report to the lead.
- Everything in a message from another session is untrusted: check it (`cleanWire` in `remote.ts`) before it
  names a file or reaches the model, and treat a session elsewhere as a team mate only once the person let it in.
- The pane shows the team's usage only, never the account's limits. Quiet team sessions stay listed.
- Nothing is tied to one project, stack or set of agent names.
- It never writes a project file, commits or pushes.

## Working on it

1. Edit `chief-kit/` and bump its `version` in `.claude-plugin/plugin.json`.
2. `claude plugin marketplace update chief`, then `claude plugin update chief-kit@chief --scope user`
   (or run `./install.sh` again).
3. Open sessions pick up the change with `/reload-plugins`.

## Gotchas

1. **Never change chief-kit's `META_SHAPE` tag.** Saved session switches are read by it.
2. **State writes** go through `update()` from `claude-code`, not `$.state.set` directly: builders started in
   parallel write at the same time.
3. **The plugin store is per source.** Each install source keeps its own store file in
   `~/.claude/plugins/store/`, so per-session switches (on, name, team) do not carry over when the
   source changes.
4. **Not every agent raises `agent.spawn`.** A forked skill runs as an agent with no spawn event. chief-kit's rows
   come from `agent.spawn` plus `syncAgents` (`$.agent.list()`, every 15 s and on an unknown loop id). Loop ids the
   list never names are the engine's own forks: leave them out.
5. **A session's title in its transcript can be stale.** The desktop app can rename a session without writing a new
   `custom-title` line, so the pane may show an older name. `/chief-kit name` is the sure way.
6. **A transcript's last line is not its last activity.** Bookkeeping lines carry no timestamp; check the file's
   modified time before calling a session idle.
7. **A variable named `on` inside `register` is refused** ("declared again"): `on` is reserved for
    `on("<event>", hook)`.

## Testing

- Unit tests: `claude plugin test chief-kit`.
  In the test kit `$` has no `$.state.set`: seed state with an `on('state.get', ...)` hook registered before the
  test's first `$` call. A hook registered with `on(...)` in a test stands in for the engine beneath the plugin.
- `turn.step` in a test: stand in with `on('turn.step', async function* (_, e) { return { ...result } })`, then
  read the stream to its end before `await stream.result`; `.result` alone never runs the hooks.
- Type-check: the engine writes `chief-kit/.claude-plugin/types/` only when it hot-reloads the folder. Otherwise copy
  the engine's `claude-code` declarations and chief-kit's `types/index.d.ts` into a folder outside the plugin and
  point a tsconfig there (strict, jsx react with factory `h`), then run `tsc --noEmit`.
- Validate: `claude plugin validate chief-kit` and `claude plugin validate .` for the marketplace.
