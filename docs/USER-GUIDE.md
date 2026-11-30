# chief-kit user guide

This guide walks through everything chief-kit does, step by step, in plain words. You don't need to know how
Claude Code works inside to follow it.

- [1. Before you start](#1-before-you-start)
- [2. Install, update, remove](#2-install-update-remove)
- [3. The chief-kit pane: `/chief-kit`](#3-the-chief-kit-pane-chief-kit)
- [4. Teams of sessions](#4-teams-of-sessions)
- [5. Teams across machines](#5-teams-across-machines)
- [6. Every command](#6-every-command)
- [7. Files chief-kit creates](#7-files-chief-kit-creates)
- [8. Safety and cost](#8-safety-and-cost)
- [9. When something looks wrong](#9-when-something-looks-wrong)

---

## 1. Before you start

**What you need**

- Claude Code, in the terminal or the desktop app. chief-kit is built and tested on versions 2.1.331 and 2.1.332.
- macOS or Linux, with `bash` and `git`. Windows hasn't been tested; Git Bash or WSL may work.
- For teams across machines: chief-kit installed on each machine, the same Claude account, and Remote Control
  switched on in each session.

**Words used in this guide**

| Word | Meaning |
|---|---|
| Session | One Claude Code conversation, in a terminal or a desktop app tab. |
| Helper | An extra Claude worker with one job (a builder, a reviewer, a tester) that a session hands work to. Claude Code calls these agents or subagents. |
| Builder | What the chief-kit pane calls a helper while it's working. |
| Team | Sessions that joined the same team name. |
| Lead | The one session in a team that the others report to. |
| Remote Control | Claude Code's switch that lets your account reach a session from elsewhere. |

---

## 2. Install, update, remove

**Install**

```bash
git clone https://github.com/kikotrinidad/chief-kit.git
cd chief-kit
./install.sh
```

1. Choose **1** to install for every project, or **2** for one project only (it then asks for the folder).
2. Start a new Claude Code session, or type `/reload-plugins` in one that's open.

The installer runs Claude Code's own `claude plugin` commands. It also adds one line to your Claude settings
(`"chief-kit@inline": false`). That line switches off the copy the desktop app brings along when it
opens a session on another machine over SSH: that copy arrives without its code and would hide the real
plugin.

Other ways to run it:

- `./install.sh --dry-run` shows what it would do and changes nothing.
- `./install.sh --all` installs for every project without asking.

**Update**

```bash
git pull
./install.sh
```

**Remove**

```bash
claude plugin uninstall chief-kit@chief
claude plugin marketplace remove chief
```

Add `--scope project` to the uninstall line, and run it in that project's folder, if you installed for one
project. The installer's `"chief-kit@inline": false` line stays in your Claude settings; it does nothing on its own,
and you can delete it. The files chief-kit keeps are listed in [section 7](#7-files-chief-kit-creates).

---

## 3. The chief-kit pane: `/chief-kit`

The pane shows what your session and its helpers are doing, what they cost, and your other sessions. Type
`/chief-kit` to switch it on in a session and open the pane. It stays on in that session after a restart, but
the pane doesn't open by itself then: the band above the prompt comes back once a helper runs or the session is
in a team, and `/chief-kit` opens the pane. `/chief-kit team <name>` also switches it on, with the band only.
`/chief-kit off` switches it off.

chief-kit is off in every session until you switch it on there. While off, it counts nothing and shows no pane;
it still keeps invites from your other sessions, so you can answer them later.

### The sections

Most sections fold: click the heading. The pane remembers which ones you left open.

- **At the top, when there is one:** an invite to a team (**Join** or **No thanks**), or a session on another
  machine that says it's in your team (**Accept** or **Ignore**). See [section 5](#5-teams-across-machines).
- **Team usage:** cost ($) and tokens (⚡) for this session, its builders and its team, with a bar split by
  session. ◧ shows how full each session's context is. Click **Its builders** to see the four biggest, one
  line each. **What do these numbers mean?** explains them in plain words.
- **Builders by model:** how many builders ran on each model, their tokens and estimated cost.
- **This session:** working or idle and how full its context is, and what it's waiting on you for: a question
  on screen, a plan to approve, or a turn that ended on a question (until your next prompt). In the desktop app,
  also its task list and last recap. Team mates show the same "Waiting on you" line, so a lead can see a member
  that is waiting on its person. A permission prompt doesn't count yet, and a turn whose last line asks something
  that isn't for you can count by mistake until your next prompt.
- **Builders:** a summary line (how many are working, quiet or finished), then each builder with what it's
  doing now in plain words (`running a command: npm test · 8s ago`). A builder with no action for 3 minutes turns
  amber. Finished ones show ✓ done or ✗ failed, with the first line of their report. A builder whose command
  Claude Code moved to the background (it does this after about 3 minutes) stays running, with the command "left
  running in the background", until that command ends and the builder finishes; its time and tokens count the
  whole run.
- **Teams:** the live teams with **Join**, and, once you're in a team, **Find sessions** and **Invite**. Once
  you're in a team this section starts folded, unless you opened it yourself: click **Teams** to open or fold it.
- **Team sessions** and **Outside the team** (or **Other sessions** when you're in no team): your other sessions
  that have chief-kit on, with what each is doing and waiting on.
- **Commands:** every `/chief-kit` command.

The band above the prompt shows how many sessions are waiting on you, the team's tokens and cost, and running
builders. Pop-ups (and system notifications) say when a builder finishes or fails, goes quiet for 10 minutes, or
passes 250k tokens of context. Sessions outside your team drop off the pane after 30 minutes quiet.

### Reading the numbers

- **$** is the session's cost, as `/cost` shows it. **≈ $** on a builder is an estimate at list prices.
- **⚡** adds up every token each step sent, so it grows fast: each step re-reads the conversation, mostly from
  cache. "(62k new)" is the part that wasn't re-read from cache. Cache reads cost a small part of new tokens.
- Your account's 5-hour and weekly limits aren't shown: the pane is about the team only.

---

## 4. Teams of sessions

A team lets several sessions work together: one leads, the others report to it. This section covers sessions on
one machine; [section 5](#5-teams-across-machines) adds other machines.

### Make a team

1. In the session that should lead: `/chief-kit team alpha`, then `/chief-kit lead`.
2. In each other session: `/chief-kit team alpha`.

Use a short name in letters and digits (spaces are fine); it's lower-cased, and other marks are left out. Each of these commands also switches chief-kit on in
that session.

### What happens then

- **The lead** shows "Lead" at the top of its pane. Under each team session it shows when that session last
  reported and the report's first line, or, in amber, how many commits it made since.
- **Every other session** shows "Reports to: <lead>" and is told so on its next prompt. After it commits, it's
  held once at the end of its turn to send the lead a short report: what's done first (the line the lead sees in
  its pane), then what was asked, what's not verified, and what's open with whom. Only commits Claude makes in that session count: a helper's commits, or
  ones you make outside Claude, don't, and a commit command that fails still counts. Work without a commit (a
  test run, a check) isn't reported unless you ask for a report in the task.
- **Ask the lead to hand out work.** Tell the lead's Claude to give a session a task; it sends it with Claude
  Code's own messaging between sessions.
- **Change the lead** any time: type `/chief-kit lead` in another session. The newest claim wins.
- **When the lead's session ends,** the others show "No lead: <lead> has left the team" (or "stepped down" after
  `/chief-kit lead off`), until a session types `/chief-kit lead`.
- **Leave:** `/chief-kit team off`. Stop leading: `/chief-kit lead off`.
- **If the lead's session is closed without ending cleanly,** the others show it as quiet for up to 12 hours.
  Type `/chief-kit lead` in another session to take over.
- **After `/compact` or `/clear`:** nothing changes in the team. The session stays in it, a lead stays the lead,
  and the session is told its role again on its next prompt. `/clear` starts the session's ⚡ and $ figures from zero, so the team total
  drops by what it had used.

How a session shows to the others is its title, as your sidebar shows it. To set a different name:
`/chief-kit name Release lead`.

---

## 5. Teams across machines

A team can include sessions on your other machines: your laptop and a server, say.

### Before you start

On each machine: install chief-kit, sign in to the same Claude account, and switch on **Remote Control** in each
session that should be in the team.

### Add a session on another machine

Invite it from the lead:

1. In the lead's pane, open **Teams** and press **Find sessions**. It lists the sessions your account can reach,
   on this machine and others (up to 25; offline ones and sessions already in the team are left out). Sessions
   are listed by their names in Claude Code's session list, which can differ from their chief-kit names. A
   session on another machine is listed only with Remote Control on there.
2. Press **Invite** next to the session.
3. In that session, a pop-up says it's invited. Type `/chief-kit` there if the pane isn't open, then press
   **Join <team>**. **No thanks** turns it down.

An invite lets in one session, once, within a day. Typing the team's name in a session on another machine isn't
enough on its own: the two machines only start talking through an invite.

### Who gets in

A session on another machine counts as a team mate only once you've let it in: you invited it, you joined its
invite, or you pressed **Accept**. Until then it isn't shown in the team, gets nothing from your sessions, and
can't lead them.

**Accept** shows when a session elsewhere that you haven't let in says it's in your team: "<name> (<machine>) says
it is in team …". That happens, for example, after `/chief-kit forget`. Press **Accept** if it's one of your sessions, **Ignore** if you don't recognise it: it isn't asked about
again for a day, unless you invite it. Sessions on the same machine are never asked about: they show from their
own status files.

`/chief-kit team` (with no name) lists this machine's teams, and those of sessions elsewhere you already let in.

To start over with other machines, type `/chief-kit forget`: every session elsewhere is dropped and needs a new
invite, and sessions you chose Ignore for can ask again. Sessions on this machine aren't affected.

### What you see

A team mate elsewhere shows under **Team sessions** like one here, with its machine: `Checkout fix · on
build-server · working`. Team mates on the lead's machine are passed on, so every member sees the whole team.

The lead's Claude is told each remote team mate's address, so it can send one a task. A member on another
machine is told the lead's address for its reports.

### How it works

The panes trade small status messages through Claude Code's own messaging between sessions, when something
changes and every 2 minutes. chief-kit takes each one before Claude sees it, so these cost no tokens. A session
without chief-kit that gets an invite sees one line telling it to ignore it.

A status message carries the session's name, machine, folder, current step, task list, last recap, the first
line of its last answer and of its last report, any question it's waiting on, what each running helper is doing
(including the first line of a command it runs), and its token and cost figures. It goes only to sessions you let
in.

Sessions you haven't let in are also limited: each can be heard at most once every 5 seconds, and at most 20 such
messages are taken in 10 minutes. If more arrive, a pop-up says they're being ignored. Sessions you let in are
never limited.

Sessions in different permission modes may have messages held for approval, and held messages can expire. Team
sessions on different machines work best in the same mode.

---

## 6. Every command

| Command | What it does |
|---|---|
| `/chief-kit` (or `/chief-kit on`) | Switches chief-kit on in this session and opens the pane. |
| `/chief-kit off` | Switches it off in this session. |
| `/chief-kit team` | Switches it on and shows the live teams, to join from the pane. |
| `/chief-kit team <name>` | Switches it on and puts this session in a team. `/chief-kit team off` leaves it. |
| `/chief-kit lead` | Makes this session its team's lead. `/chief-kit lead off` steps down. |
| `/chief-kit name <name>` | How this session shows to your other sessions. |
| `/chief-kit clear` | Removes finished builders from the list (totals are kept). |
| `/chief-kit forget` | Forgets every session on other machines: they need a new invite. |

---

## 7. Files chief-kit creates

**In your project:** nothing. chief-kit writes no project files.

**On your machine:**

- `~/.claude/chief-kit/sessions/`: one small status file per session that has chief-kit on, and
  `remote-<id>.json` for team mates on other machines. Old ones age out.
- Claude Code's plugin store keeps each session's chief-kit switches (on, name, team), and the
  sessions on other machines you let in, shared by every session on this machine.
- Your Claude settings: one `"chief-kit@inline": false` line, added by the installer. With "only one
  project", it goes in that project's `.claude/settings.json`, which is shared through git.

---

## 8. Safety and cost

**What it never does**

- It never commits or pushes, and never writes a file in your project.
- It makes no model calls of its own: it counts what Claude Code already reports.

**Messages from other sessions**

Everything in a message from another session is checked before chief-kit uses it. Names reach Claude as short
plain names, nothing in a message can name a file outside chief-kit's folder, and a session on another machine
joins your team only when you let it in.

Reports and tasks between team mates are ordinary messages that Claude reads, like anything else you paste in.
So let in only your own sessions. Sessions on the same machine share status through files, so every session on
this machine counts as yours.

**What costs tokens**

- In a team, each session is told its role in one short line, and members send the lead a short report after
  they commit. Tasks and reports cost what any message does.
- The panes' status messages to each other cost nothing: Claude never sees them.
- Helpers in general cost more than doing the same work in one session, since each starts with its own context.
  The pane shows what each one costs as it works.

---

## 9. When something looks wrong

| What you see | What to do |
|---|---|
| The commands don't show up after installing | Start a new session, or type `/reload-plugins`. |
| A session the desktop app opened on another machine has no `/chief-kit` | Run `./install.sh` on that machine too. It switches off the empty copy the app brings along. |
| A session on another machine isn't in **Find sessions** | Switch on Remote Control in it, and check it uses the same Claude account. |
| A session on another machine typed the team's name, but isn't in the team | Invite it from the lead's pane (**Teams**, **Find sessions**, **Invite**). |
| "… says it is in team …" for a session you don't know | Press **Ignore**. It gets nothing from your sessions. |
| An invite or a report never arrives | Messages between sessions in different permission modes can be held for approval and expire. Put team sessions in the same mode. |
| The installer says "Skipped: could not read it as plain JSON" | Your Claude settings file has comments or a stray comma. chief-kit is installed; add the line it prints to `enabledPlugins` by hand. |
| The installer says the marketplace "already points at" another folder | Another copy of chief-kit was installed before. Updates come from that folder. To use this one: `claude plugin marketplace remove chief`, then run `./install.sh` again. |
| "The pane could not open here" | Try the command again, or open the session in the desktop app. |
| "Could not read the session list" or "Could not reach …" | Check the other session has Remote Control on and is online, then press **Find sessions again**. |
| The pane went away after `/diff` or after Claude changed a file | Claude Code can show its own panel (the diff, a list of files changed) in the pane's place. Close that panel (type `/diff` again, or the ✕ at its top right) and the pane is there again. |
| The pane shows an old name for a session | Type `/chief-kit name <name>` in that session. |

Still stuck? See [CONTRIBUTING.md](../CONTRIBUTING.md) for how to report it.
