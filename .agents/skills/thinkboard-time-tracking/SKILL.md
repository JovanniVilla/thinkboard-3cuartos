---
name: thinkboard-time-tracking
description: >-
  Documents invariants and procedures for MERN Thinkboard's dual GLOBAL/NOTE time
  tracking system, multi-tab BroadcastChannel sync, idle detection, midnight UTC
  partitioning cron, and admin reports. Use this skill when modifying time tracking
  controllers, models, cron jobs, TimeTrackingContext, or timer widgets.
---

# ThinkBoard Time Tracking System

## 1. Architecture & Key Files

- **Models**: `backend/src/models/TimeEntry.js`, `TimeEntryAudit.js`, `UserDailyGoal.js`, and `Note.timeSpent` (hours).
- **Routes & Controllers**:
  - User timers: `backend/src/routes/timeRoutes.js` → `timeController.js` (mounted at `/api/time`).
  - Admin reports/audits/goals: `backend/src/routes/timeAdminRoutes.js` → `timeAdminController.js` (mounted at `/api/admin/time`).
- **Sync Helper**: `backend/src/utils/timeSync.js` (`syncNoteTimeSpent(noteId)`).
- **Cron Jobs**: `backend/src/cron/timeTrackingReconcile.js` (initialized in `backend/src/server.js` after `connectDB()`).
- **Frontend State**: `frontend/src/lib/TimeTrackingContext.jsx` + `GlobalTimerWidget.jsx`, `NoteTimerWidget.jsx`, `IdleModal.jsx`, `TimeTrackingAdminView.jsx`.

## 2. Critical Invariants

- **Dual Timer Types**: A user can track a `GLOBAL` session and a `NOTE` session simultaneously. Always inspect `entry.type` (`"GLOBAL"` or `"NOTE"`) before updating or closing entries.
- **Syncing `Note.timeSpent`**: After closing, editing, partitioning, or deleting any completed `NOTE` `TimeEntry`, call `syncNoteTimeSpent(noteId)`. Note that `syncNoteTimeSpent` intentionally keeps `Math.max(hoursFromEntries, currentNoteHours)` to preserve manually recorded legacy hours on the note.
- **Timeout & Noise Filtering**: `reconcileAbandonedTimers()` closes `RUNNING` entries whose `lastPingAt` is older than 5 minutes (tolerating background-tab throttling) with `status: "CLOSED_BY_TIMEOUT"`. Entries shorter than 3 seconds are deleted as accidental clicks/noise.
- **Midnight UTC Partitioning**: `partitionMidnightTimers()` splits `RUNNING` entries that started before `00:00:00.000 UTC` into a `PAUSED` block ending at `23:59:59.999 UTC` of the previous day and a new continuous block starting at today's midnight UTC. Preserve this when modifying queries or reports so daily totals remain accurate.
- **Multi-Tab Sync**: On the frontend, broadcast timer mutations over `new BroadcastChannel("time_tracker_channel")` using the existing message types (`REFRESH_TIMERS`, `GLOBAL_STARTED`, `GLOBAL_PAUSED`, `NOTE_STARTED`, `NOTE_PAUSED`).
- **Avoiding Double-Pause**: Use refs (`pausingNoteRef`, `pausingGlobalRef`, `globalEntryRef`, `activeNoteEntryRef`) inside async callbacks/effects in `TimeTrackingContext.jsx` to avoid stale closures and duplicate pause requests.
- **Audit Trail**: Administrative edits to time entries must record a corresponding entry in `TimeEntryAudit`.

## 3. Verification

1. Run syntax and frontend checks via [verify.sh](../thinkboard-verify-and-deploy/scripts/verify.sh).
2. Confirm any modified cron or `timeSync` paths handle `null`/`undefined` `noteId` cleanly and always call `syncNoteTimeSpent` for `NOTE` entries.
