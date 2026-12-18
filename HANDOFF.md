# HANDOFF.md

## Completed
- Fixed (0.5.3): after `/clear` the old context came back, because `$.session.usage().context` still reports the old chat's last response and the minute tick and the `session.load` refresh re-read it. The context now comes from `session.measure` only; a `/clear` (`session.end` reason `clear`, or `session.load` with `{ messages: [] }`) empties it and sets `cleared`, which holds until a measurement names `context` as changed.
- Removed the stray `hooks/register.js` and `tests/usage-bar.test.js`.

## Current State
- All 5 tests, validation and `tsc --noEmit` pass. The `/clear` test now keeps the engine reporting stale context, and fails on 0.5.2.
- The `session.load` path is untested: the test kit cannot answer that event.

- Confirmed in the desktop app: after `/clear` and one reply the line showed 53K, which matches that reply's own usage in the transcript (input + cache read + cache write = 53,724). A fresh chat costs about 54K before any work (system prompt, tools, skills list).

## Next Step
- Optional: confirm the line shows "–" in the moment between `/clear` and the first reply.
- Check the line in a narrow window, and the context colors from 150K tokens.
