# DECISIONS.md — Architecture Decision Log

- [2026-12-17] Built as a Claude Code mod — it is the supported way to change the app's interface and costs no tokens.
- [2026-12-17] Draw through `PromptHint` on desktop — the line belongs under the prompt, and `StatusLine` exists only in the terminal.
- [2026-12-17] One compact line of text, no bars — the rows with bars did not fit under the prompt.
- [2026-12-17] Context is colored by tokens (150K yellow, 175K orange, 200K red), limits by percentage (70%, 90%) — the size of a chat matters whatever the model's window.
- [2026-12-17] The 5-hour start is the reset time minus five hours — Claude Code reports only the reset.
- [2026-12-17] Installed from the GitHub repo rather than this folder — a half-finished edit here can't break the bar in every chat.
- [2026-12-18] Empty the context on `session.end` with reason `clear`, and re-read it after `session.load` — a /clear fires no `session.start`.
- [2026-12-18] Take the context from `session.measure` only, and ignore it after a /clear until a measurement says the context changed — `$.session.usage()` keeps the old chat's last response after a /clear.
