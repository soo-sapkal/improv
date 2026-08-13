# Personal Time OS (PWA) — Feature List & Tracking Checklist

**Platform:** Progressive Web App · React + Vite + TypeScript
**Stack:** Dexie (IndexedDB) · Zustand · TanStack Query · Supabase · MSAL.js
**Status:** Planning — PWA version (supersedes Flutter/Android plan)

---

## Legend

- ✅ = MVP scope
- ➖ = V2 (deferred, tracked here for completeness)

---

## A. Time Tracking (core)

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F01 | Start work session (select commitment, optional task) | ✅ | ☐ |
| F02 | Stop session — duration computed from timestamps | ✅ | ☐ |
| F03 | Cancel/discard session (soft-cancel, row kept) | ✅ | ☐ |
| F04 | Live timer display (`02:41:18`), timestamp-derived | ✅ | ☐ |
| F05 | Active-session recovery on load / tab resume / visibility change | ✅ | ☐ |
| F06 | Single-active-session invariant (throw + multi-tab lock) | ✅ | ☐ |
| F07 | Session survives tab close / browser kill / lock screen | ✅ | ☐ |
| F08 | Edit completed session (times, commitment, task, notes) | ➖ | ☐ |

## B. Commitments

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F09 | Create commitment (name, description, emoji, color) | ✅ | ☐ |
| F10 | Set weekly target (hours/week) | ✅ | ☐ |
| F11 | Edit commitment | ✅ | ☐ |
| F12 | Deactivate (soft, not delete) | ✅ | ☐ |
| F13 | Archived commitment list | ➖ | ☐ |

## C. Tasks

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F14 | Create local task (title, notes, due date) | ✅ | ☐ |
| F15 | Task list grouped by commitment (filter tabs) | ✅ | ☐ |
| F16 | Mark complete → auto-archive (never deleted) | ✅ | ☐ |
| F17 | Move task between commitments | ✅ | ☐ |
| F18 | Edit task, archive manually | ✅ | ☐ |
| F19 | View archived tasks | ➖ | ☐ |

## D. History

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F20 | Day view: session list, start→end, duration, colour-coded | ✅ | ☐ |
| F21 | 7-day date strip navigation | ✅ | ☐ |
| F22 | Daily total | ✅ | ☐ |
| F23 | Midnight-crossing sessions split per day | ✅ | ☐ |

## E. Analytics

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F24 | Range presets: Today / Yesterday / This week / Last week / Last 30 days | ✅ | ☐ |
| F25 | Total tracked time for range | ✅ | ☐ |
| F26 | Per-commitment totals, sorted by time | ✅ | ☐ |
| F27 | Target vs actual: %, difference, progress bar (weekly only) | ✅ | ☐ |
| F28 | Custom date range picker | ➖ | ☐ |
| F29 | Trends (7/30-day averages, weekday patterns) | ➖ | ☐ |
| F30 | Untracked-time accounting | ➖ | ☐ |

## F. Offline & PWA

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F31 | Offline-first: full tracking without internet | ✅ | ☐ |
| F32 | Installable PWA (manifest, icons, standalone) | ✅ | ☐ |
| F33 | App boots offline (SW precache of shell) | ✅ | ☐ |
| F34 | Offline banner + sync status badge (Offline/Syncing/Synced/Failed) | ✅ | ☐ |
| F35 | `navigator.storage.persist()` request | ✅ | ☐ |
| F36 | Background sync (Chromium) + focus/online flush (all browsers) | ✅ | ☐ |
| F37 | Web push notifications (session reminders, weekly summary) | ➖ | ☐ |

## G. Cloud — Supabase

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F38 | Email/password auth (PKCE) | ✅ | ☐ |
| F39 | Sign out / session expiry handling | ✅ | ☐ |
| F40 | Sync queue: create/update/delete, retry + backoff | ✅ | ☐ |
| F41 | Idempotent sync (stable UUIDs, `ON CONFLICT`) | ✅ | ☐ |
| F42 | Offline ops flush on reconnect | ✅ | ☐ |
| F43 | RLS user isolation (`auth.uid() = user_id`) | ✅ | ☐ |
| F44 | Cross-device restore (fresh device + login) | ✅ | ☐ |
| F45 | Conflict handling (last-write-wins) | ✅ | ☐ |
| F46 | Multi-device live sync / Realtime | ➖ | ☐ |

## H. Microsoft To Do

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F47 | Connect MS account (MSAL PKCE, `Tasks.ReadWrite`) | ✅ | ☐ |
| F48 | Manual refresh of lists + tasks (zero polling) | ✅ | ☐ |
| F49 | Imported tasks cached locally with external IDs | ✅ | ☐ |
| F50 | Associate MS tasks with commitments | ✅ | ☐ |
| F51 | Explicit mark-complete → syncs to MS To Do | ✅ | ☐ |
| F52 | Offline completion queued + flushed later | ✅ | ☐ |
| F53 | Refresh failure keeps cached data + notice | ✅ | ☐ |
| F54 | Reconnect MS account (expired auth) | ✅ | ☐ |

## I. Settings & Data

| ID | Feature | MVP? | Status |
|----|---------|------|--------|
| F55 | Account info + sign out | ✅ | ☐ |
| F56 | Clear local data | ✅ | ☐ |
| F57 | Export CSV/JSON | ✅ | ☐ |
| F58 | Disconnect Microsoft account | ✅ | ☐ |
| F59 | Delete account (Supabase) | ➖ | ☐ |
| F60 | Theme toggle (dark default) | ➖ | ☐ |

## J. Deliberately Excluded (spec §62 — do not build)

- XP / streaks / badges / leaderboards / productivity score
- Calendar integration
- AI assistant
- Automatic task creation or deletion
- Time-tracked = task-complete (must be explicit)
- Automatic Microsoft To Do writes beyond explicit completion

---

## Summary

- **MVP:** F01–F27, F31–F36, F38–F58 → 45 features
- **V2:** F08, F13, F19, F28–F30, F37, F46, F59, F60 → 15 features
- **Reference docs:** `00_INDEX.md` (index), master spec §61 (MVP scope), §62 (deferred)