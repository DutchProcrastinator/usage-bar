# HANDOFF.md

## Completed
- Fixed: after `/clear` the line kept the old chat's context until the next minute tick. It now empties at once, and a resume/branch/rewind re-reads it (0.5.2, released to the installed copy).
- Files: `hooks/register.tsx` (`session.end` and `session.load` hooks), `tests/usage-bar.test.tsx` (new `/clear` test), `.claude-plugin/plugin.json`, `AGENTS.md`, `TASKS.md`, `DECISIONS.md`.

## Current State
- All 5 tests, validation and `tsc --noEmit` pass. Committed and pushed to `main`.
- The `session.load` refresh is untested: the test kit cannot answer that event.
- Untracked, not committed: `hooks/register.js` and `tests/usage-bar.test.js` (stray output of an earlier `tsc -p .` without `--noEmit`); safe to delete.
- Not yet checked on screen: `/clear` in the desktop app after a restart, a narrow window, and the context colors from 150K tokens.

## Next Step
- Restart a desktop session, run `/clear` in a chat with context and confirm the Context item shows "–" at once.
- Then check the line in a narrow window; shorten items in `hooks/register.tsx` if it is cut off.
