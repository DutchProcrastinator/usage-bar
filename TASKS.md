# TASKS.md — Project State & Continuity Tracker

## Current Focus
- Confirm how the installed version 0.5.3 looks in the desktop app.

## Immediate Next Steps
1. Check the one-line layout in a narrow window; shorten it if it is cut off.
2. Check the context colors in a chat that passes 150K tokens.

## Active Bugs / Blockers
- None.

## Recently Completed
- [2026-12-18] Confirmed 0.5.3 in the desktop app: after /clear and one reply the line showed 53K, the new chat's real size.
- [2026-12-18] /clear still showed the old context: the engine keeps reporting the last response's tokens, and the minute tick put them back. Context now comes from `session.measure` alone and is ignored after a /clear until the new chat's first response (0.5.3).
- [2026-12-18] After /clear the line kept the old chat's context until the next minute tick; it now empties at once (0.5.2).
- [2026-12-17] Installed at user scope and confirmed in the debug log that a new session loads it.
- [2026-12-17] Show the context's token count beside its percentage (0.5.1).
- [2026-12-17] Built the mod: context, 5-hour and weekly limits, start and reset times, color thresholds.
- [2026-12-17] Initialized project scaffold and repository.
