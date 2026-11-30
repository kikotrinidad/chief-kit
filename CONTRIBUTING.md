# Contributing

Bug reports and ideas are welcome, from anyone. You don't need to know how the code works.

## Report a bug

Open an issue on [GitHub](https://github.com/kikotrinidad/chief-kit/issues) and include:

- what you did, what you expected, and what happened instead (a screenshot helps);
- your Claude Code version (`claude --version`) and the terminal or the desktop app;
- the chief-kit version (`claude plugin list`);
- macOS, Linux or Windows, and whether the session runs on another machine.

## Report a security problem

Please don't open a public issue. Use **Report a vulnerability** on the repository's **Security** tab, so it can be
fixed before it is widely known. Say what an attacker needs (for example, a message from another session or a
cloned repo) and what they can do.

## Suggest an idea

Open an issue that says what you were trying to do. The problem matters more than the solution.

## Change the code

[docs/DEVELOPING.md](docs/DEVELOPING.md) explains how the plugin is built and tested. In short:

- Run the tests with `claude plugin test chief-kit`.
- Raise the version in `chief-kit/.claude-plugin/plugin.json`, or installs won't pick up the change.
- Add a line to [CHANGELOG.md](CHANGELOG.md).
- Keep the words plain: say what a button does for the person using it.
- Keep everything generic: nothing tied to one project, company or machine.
- Treat anything from another session, a cloned repo or Claude's own output as untrusted: check it before it
  names a file, reaches Claude or ends up in a file header.
