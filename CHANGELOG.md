# Changelog

Newest first.

## 1.9.0 (2026-11-30)

First public release.

- **Builders:** each subagent live in the pane, with its model, tokens, ≈ $, how full its context is and the step
  it's on now. One quiet for 3 minutes turns amber; finished ones show ✓ or ✗ with the first line of their report.
- **Usage:** $ and tokens for the session, its builders and its team, split by model, with context fill per
  session.
- **Alerts:** a pop-up and a system notification when a builder finishes, fails, goes quiet for 10 minutes or
  passes 250k tokens of context.
- **Other sessions:** what your other sessions with chief-kit on are doing and waiting on.
- **Teams:** sessions join a team with `/chief-kit team <name>`; one leads, and the others report to it after they
  commit.
- **Teams across machines:** invite sessions on your other machines through Remote Control.
- **Installer:** `./install.sh` installs or updates chief-kit for every project or one, and switches off the empty
  copy the desktop app brings to other machines.
