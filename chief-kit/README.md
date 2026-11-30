# chief-kit

A status pane for a lead session and the builders
it starts. It works in any project. It shows what each builder is doing and what
it costs, the team's usage, what the other sessions in the team are doing.

It is **off in every session** until you switch it on there. While off it
counts nothing and shows no pane. It still keeps invites from your other
sessions, so you can answer them once you switch it on.

chief-kit makes no model calls of its own: it counts what Claude Code already
reports. In a team it adds one short line to the prompt when a session joins or
the lead changes, and a team mate that commits is asked once to send the lead a
report. That line and those reports cost tokens; the status messages between
panes don't.

## Install

Clone the repository and run the installer. It asks whether to install for every project or just one,
and runs Claude Code's own `claude plugin` commands. It also adds
`"chief-kit@inline": false` to your Claude settings, so the copy the desktop app
brings to another machine (which arrives without its code) stays off:

```bash
git clone https://github.com/kikotrinidad/chief-kit.git
cd chief-kit
./install.sh
```

Run it again any time to update after a `git pull`. `./install.sh --dry-run` shows what it would run and changes
nothing; `./install.sh --all` installs for every project without
asking.

By hand (this skips the desktop-app step):

```bash
claude plugin marketplace add /path/to/chief-kit
claude plugin install chief-kit@chief
```

## Commands

| Command | What it does |
|---|---|
| `/chief-kit` (or `/chief-kit on`) | Switches it on in this session (remembered after a restart) and opens the pane |
| `/chief-kit off` | Switches it off in this session and removes its status file |
| `/chief-kit team` | Switches it on and shows the live teams to join: this machine's, and those of sessions elsewhere you already let in |
| `/chief-kit team alpha` | Switches it on and puts this session in team `alpha` (names are lower-cased); `/chief-kit team off` leaves |
| `/chief-kit lead` | Makes this session its team's lead; `/chief-kit lead off` steps down |
| `/chief-kit forget` | Forgets every session on other machines: they need a new invite to rejoin |
| `/chief-kit name Release lead` | How this session shows to your other sessions (without it, its title as your sidebar shows it) |
| `/chief-kit clear` | Removes finished builders from the list (totals are kept) |

## The team lead

One session in a team can lead it: type `/chief-kit lead` there (after
`/chief-kit team <name>` in it and in each session on the same machine that
should report to it; for other machines, see Teams across machines).
The newest claim wins, so running it in another session hands the lead over.

- **The lead** shows "Lead" at the top of its pane. Under each team session it
  shows when that session last reported and the report's first line, or, in
  amber, how many commits it made since its last report.
- **Every other team session** shows "Reports to: <lead>" and is told so on its
  next prompt (and again after `/compact` or `/clear`). After it commits, it is
  held once at the end of its turn to send the lead a report (any message it
  sends another session counts as one). Only commits Claude makes in that
  session count, not a helper's or yours outside Claude; a commit command that
  fails still counts. Work without a commit
  isn't reported unless you ask for it in the task.
- **When the lead's session ends**, the others show "No lead" with when it was
  last seen, until a session types `/chief-kit lead`.

## Teams across machines

A team can take in sessions on other machines: your laptop and a server, say. Turn on **Remote Control** in each
session (it is how Claude Code reaches sessions on another machine), and install chief-kit on each machine.

- **Invite:** in a team, open **Teams** in the pane and press **Find sessions**. It lists the sessions this one can
  reach (up to 25, leaving out offline ones and team mates), each with an **Invite** button. The invited session
  shows the invitation in its pane and joins only when someone there presses **Join**. This is the way to add a
  session on a new machine.
- **Who gets in:** a session on another machine is a team mate only once you let it in: you invited it, you
  joined its invite, or you pressed **Accept** when it said it was in your team (for example after
  `/chief-kit forget`). Until then it isn't shown in the team, gets nothing from your sessions, and can't lead
  them. An invite lets in one session, once, within a day. `/chief-kit forget` drops every session elsewhere.
- **Join from the list:** `/chief-kit team` lists this machine's live teams, and those of sessions elsewhere you
  already let in.
- **What you see:** a team mate elsewhere shows under Team sessions like one here, with its machine
  (`Checkout fix · on build-server · working`). Team mates on the lead's machine are passed on, so every member sees the
  whole team.
- **Handing out work:** the lead's Claude is told each remote team mate's address, so you can ask it to give one a
  task. A member on another machine is told the lead's address for its reports.

How it works: the sessions trade small status messages through Claude Code's own messaging between sessions, when
something changes and every 2 minutes. chief-kit takes each one before it is queued, so Claude never reads them and
they cost no tokens. A session without chief-kit that gets an invite sees one line telling it to ignore it.
Everything in a message from another session is checked before it is used: names reach Claude as plain names,
and nothing in a message can name a file outside chief-kit's folder.

## The pane

Most sections fold: click the heading. The pane remembers, per session, which
sections you left open.

At the top, when there is one: an invite to answer (**Join** or **No thanks**),
and a session on another machine that says it is in your team (**Accept** or
**Ignore**).

- **Team usage:** $ and ⚡ tokens for this session, its builders and every
  session tagged with the same team, with a bar split by member. Each row shows
  ◧, how full that session's context is (for example `◧ 142k of 1.0M (14%)`).
  Click **Its builders** to see the four biggest builders on one line each, with
  its ◧ coloured amber past 40% and red past 75%. **What do these numbers
  mean?** opens a plain-words legend.
- **Builders by model:** for Haiku, Sonnet, Opus and Fable, how many builders,
  their tokens, ≈ $ and share; tool calls and time as totals.
- **This session:** working or idle, how full its context is, how many shell,
  browser and other calls it made this turn. In the desktop app only, also the
  question it waits on, its task list (folded to the current step) and its last
  recap: these come from the app's own task list and summary box.
- **Builders:** a summary line first (`● 2 working now · …`): how many builders are working,
  how many went quiet, how many finished, and what the main session is doing
  (`idle · its builders are still working, no need to ask`). Each running
  builder has a green ● and a **Now:** line in plain words (`running a
  command: npm test · 8s ago`); after 3 minutes with no action it turns amber
  (`Quiet for 6m … A long command, or stuck.`). Finished builders (✓ done, ✗
  failed or stopped) sit in a **Finished** group with when they ended and the
  first real line of their report (a bare `## Report` heading is skipped).
- **Teams:** the live teams, each with **Join**. In a team: **Find sessions**,
  then **Invite** next to a session.
- **Team sessions / Outside the team** (Other sessions when this one is in no
  team): other sessions that have it on, with
  their context, current step and what they wait on. A session whose builders
  are running counts as working even while it waits, with each builder's
  current step under it. The heading keeps a count
  while folded (`2 working, 1 idle`).
- **Commands:** every `/chief-kit` command, at the bottom.

The band above the prompt shows how many sessions wait on you, the team's
tokens and $, and running builders, with a Status button. A pop-up says when a
builder finishes or fails, goes quiet for 10 minutes, or passes 250k tokens of
context.

## Good to know

- ⚡ counts from when chief-kit was switched on in a session; $ is that
  session's `/cost`, from its start.
- ⚡ adds up every token each step sent, so it grows fast: each step re-reads
  the whole conversation, mostly from cache. "(62k new)" next to it is the part
  that was not re-read from cache; cache reads cost a small part of new tokens
  (a tenth or less).
- ≈ $ on builders is an estimate at list prices, summed step by step on the model each step ran on.
- Your 5-hour and weekly limits are per account and are not shown: the pane is
  about the team only.
- Sessions share status through small files in `~/.claude/chief-kit/sessions/`. Team mates on other machines are
  kept there too, as `remote-<id>.json`.
- Messages between sessions in different permission modes can be held for approval, so team sessions on different
  machines work best in the same mode.
- Remote status files are cleared once they are 12 hours old, at most 50 live ones are kept, and at most 50
  sessions that weren't let in are remembered (100 that were).
- A finished, failed or quiet builder also raises a system notification, not only a pop-up in the pane.
- Sessions outside the team drop off the pane after 30 minutes quiet.
- Sessions on other machines you haven't let in are heard at most once every 5 seconds each, and at most 20 of
  their messages are taken in 10 minutes; a pop-up says when more are being ignored.
