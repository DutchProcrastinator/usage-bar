# usage-bar

A Claude Code mod that keeps your chat context and plan usage in view, in one compact line by the prompt. It uses no tokens.

```
Context 84k (42%)   5-hour 41% started 2h 14m ago · resets 01:00 (2h 46m)   Weekly 36% resets Mon 09:00 (3d 20h)
```

- **Context:** how many tokens the current chat holds, and how full that makes its context window. It turns yellow at 150K tokens, orange at 175K and red at 200K.
- **5-hour and weekly limits:** the percentage used and when each resets. The percentage turns yellow at 70% and red at 90%.
- **5-hour start:** worked out as five hours before the reset, since Claude Code only reports the reset.

The numbers update after each reply, and the countdown every minute. The latest limits are shared between sessions on the same computer. Limits only appear on a Claude subscription.

In the desktop app the line sits under the prompt. Elsewhere it sits above it.

## Install

From a shell:

```bash
claude plugin install usage-bar --marketplace DutchProcrastinator/usage-bar
```

In the desktop app: click + next to the prompt box, then Plugins, Add marketplace with `DutchProcrastinator/usage-bar`, then Add plugin.

## Develop

Written in TypeScript (TSX), with no dependencies or build step.

```bash
claude plugin test .
```

```bash
claude plugin validate .
```

To try a working copy in a terminal session, run `claude --plugin-dir .`.

Project notes are in `AGENTS.md`, `TASKS.md`, `DECISIONS.md` and `HANDOFF.md`.

## License

GPL-3.0-or-later. See [LICENSE](LICENSE).
