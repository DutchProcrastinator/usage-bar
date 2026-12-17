# HANDOFF.md

## Completed
- Built the mod (0.5.1): one line with chat context (tokens and percentage), 5-hour limit (percentage, start, reset) and weekly limit (`hooks/register.tsx`, `types/index.d.ts`, `tests/usage-bar.test.tsx`).
- Colors: context by tokens (150K/175K/200K), limits by percentage (70%/90%).
- Created the project docs and the public repo: https://github.com/DutchProcrastinator/usage-bar.

## Current State
- All 4 tests pass, validation and type-check pass, everything is pushed to `main`.
- Installed at user scope from the GitHub repo, so new sessions load it. After a pushed version bump, run `claude plugin marketplace update usage-bar`, then `claude plugin update usage-bar@usage-bar`.
- The one-line layout passes its tests but has not been confirmed on screen in the desktop app.

## Next Step
- Check the line in a new desktop session, narrow window included. If it is cut off, shorten the items in `hooks/register.tsx`.
