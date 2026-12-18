# HANDOFF.md

## Completed
- Fixed: after /clear the old chat's context stayed on the line; it now empties at once (0.5.2). The `session.load` refresh (resume, rewind) is untested: the test kit cannot answer that event.
- Built the mod (0.5.1): one line with chat context (tokens and percentage), 5-hour limit (percentage, start, reset) and weekly limit (`hooks/register.tsx`, `types/index.d.ts`, `tests/usage-bar.test.tsx`).
- Colors: context by tokens (150K/175K/200K), limits by percentage (70%/90%).
- Created the public repo and installed the mod at user scope from it, so every new session loads it.
- Added the release steps to `AGENTS.md`.

## Current State
- All 5 tests and validation pass. Everything is committed and pushed to `main`.
- The one-line layout is in use in the desktop app. Not checked on screen: a narrow window, and the context colors from 150K tokens.

## Next Step
- Check the line in a narrow desktop window. If it is cut off, shorten the items in `hooks/register.tsx`.
