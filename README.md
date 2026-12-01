# chief-kit

[![License: MIT](https://img.shields.io/badge/license-MIT-green)](LICENSE)
[![chief-kit 1.9.0](https://img.shields.io/badge/chief--kit-1.9.0-blue)](CHANGELOG.md)
[![Status: beta](https://img.shields.io/badge/status-beta-orange)](CHANGELOG.md)
[![Video: what chief-kit is](https://img.shields.io/badge/video-what%20it%20is%20(1%3A40)-red?logo=youtube)](https://youtube.com/shorts/0cWVIhrLfh4)

**See what your Claude Code helpers and sessions are doing, and what they cost.** A pane beside the chat shows
each helper (subagent) live: its model, its tokens and ≈ $, how full its context is, and the step it's on now. It
warns when one goes quiet or its context grows large, and shows what your other sessions are doing, on this
machine or another.

## What you get

For when you run several Claude sessions at once. A pane beside the chat shows what each helper is doing, which
model it uses and what it costs, plus your other sessions.

**Make a team from the sessions you already have open, on any of your machines.** Opened or forked a session
to ask something, or have one running on a server? Add it to the team and give it a targeted job. No tmux, no
config files, no new windows: it works in the terminal and the desktop app.

1. In the session that should lead: `/chief-kit team alpha`, then `/chief-kit lead`.
2. Add the others:
   - **On the same machine:** type `/chief-kit team alpha` in each one.
   - **On another machine:** in the lead's pane, open **Teams** and press **Find sessions**. It lists the
     sessions your account can reach, including ones on your other machines (a server over SSH, your other
     laptop). Press **Invite**. A pop-up in that session says it's invited; press **Join** in its chief-kit
     pane (type `/chief-kit` there first if the pane isn't open).

A session on another machine needs chief-kit installed there and Remote Control switched on. It counts as a team
mate only once you've let it in by inviting it, joining its invite, or pressing **Accept** when it asks. In the
pane it shows as `on <machine name>`.

The lead sees each session's last report and how many commits it has made since. Ask the lead to give a session a
task, and it sends it there, on this machine or another. A team mate is reminded to report to the lead after Claude
commits in it; for work without a commit, ask for a report in the task. Hand the lead to another session any time by
typing `/chief-kit lead` there.

The [user guide](docs/USER-GUIDE.md) walks through all of it, step by step.

Off until you switch it on in a session.

<!-- screenshot: the pane with a team, one mate "on" another machine -->

## Words you'll see

- **Session:** one Claude Code conversation, in a terminal or a desktop app tab.
- **Helper:** an extra Claude worker with one job that a session hands work to. Claude Code calls these agents or
  subagents. While one is working, the pane lists it under **Builders**.
- **Team:** sessions that joined the same name with `/chief-kit team <name>`. A session on another machine also
  needs to be let in: by an invite, or **Accept**.
- **Lead:** the one session in a team that the others report to and that hands out tasks.
- **Remote Control:** Claude Code's switch that lets your account see a session from elsewhere. It's how a lead
  finds sessions on your other machines.

## Requirements

- [Claude Code](https://claude.com/claude-code), in the terminal or the desktop app. Built and tested on 2.1.331 and 2.1.332;
  older versions may lack the plugin features it uses.
- macOS or Linux, with `bash` and `git`. `python3` is used for one optional install step and is usually already
  there. Windows hasn't been tested: try Git Bash or WSL.
- For teams across machines: chief-kit installed on each machine, the same Claude account, and Remote Control on.

## Install

```bash
git clone https://github.com/kikotrinidad/chief-kit.git
cd chief-kit
./install.sh
```

Choose every project or just one, then start a new Claude Code session (or type `/reload-plugins` in an open
one) and type `/chief-kit`.

To update: `git pull`, then `./install.sh` again. `./install.sh --dry-run` shows what it would do.

## Is it safe?

- **It never writes to your project, commits or pushes.** It makes no model calls of its own: it counts what
  Claude Code already reports.
- **What costs tokens:** in a team, each session is told its role in one short line, and team mates send the
  lead a short report after they commit. Tasks and reports cost what any message does. The pane's own status
  messages between team sessions are hidden from Claude, so they cost nothing.
- **Only the sessions you let in.** A session on another machine joins your team only when you let it in, and
  chief-kit checks every status message before using it. Reports and tasks between team mates are ordinary
  messages Claude reads, so only let in your own sessions. A status message carries the session's name, machine,
  folder, task list, last recap and the first line of its last answer, any question it's waiting on, what its
  helpers are doing (including the first line of a command), and its token and cost figures. `/chief-kit forget`
  drops every session elsewhere.
- **What the installer changes:** it runs Claude Code's own `claude plugin` commands, and adds one line
  to your Claude settings that switches off the copy the desktop app makes when it opens a session on another
  machine. That copy arrives without its code (a known Claude Code issue), and would hide the real one.

## If something looks wrong

- **The commands don't show up after installing.** Start a new session, or type `/reload-plugins`.
- **A session the desktop app opened on another machine has no `/chief-kit`.** Run `./install.sh` on that machine
  too. It switches off the empty copy the app brings along.
- **A session on another machine isn't in Find sessions.** Turn on Remote Control in it, and check that it uses the
  same Claude account.
- **"… says it is in team …" in your pane.** A session elsewhere claims your team. Press **Accept** if it's one
  of yours, **Ignore** if not.
- **An invite or a report never arrives.** Messages between sessions in different permission modes can be held
  for approval and expire. Put team sessions in the same mode.

## Uninstall

```bash
claude plugin uninstall chief-kit@chief
claude plugin marketplace remove chief
```

Add `--scope project` to the uninstall, and run it in that project's folder, if you installed for one project
only. The `chief-kit@inline` line the installer added under `enabledPlugins` in your Claude settings does nothing
once the plugin is gone, and you can delete it. The pane's status files are in `~/.claude/chief-kit/`.

## More

- [The user guide](docs/USER-GUIDE.md): everything, step by step, in plain words.
- [chief-kit pane](chief-kit/README.md): the details.
- [CHANGELOG.md](CHANGELOG.md): what changed in each version.
- [CONTRIBUTING.md](CONTRIBUTING.md): report a bug or suggest an idea. You don't need to know the code.
- [docs/DEVELOPING.md](docs/DEVELOPING.md): change or extend it.

MIT licensed.
