# Personal Time OS — Implementation Index

**Stack:** Flutter · Dart · Riverpod · GoRouter · Drift (SQLite) · Supabase  
**Platform:** Android (primary)  
**Architecture:** Offline-first · Feature-oriented · Repository pattern  

---

## Document Map

| File | Phase | What It Covers |
|------|-------|----------------|
| `01_PROJECT_SETUP.md` | Phase 0 | Flutter project creation, dependencies, folder structure, theme |
| `02_DATA_LAYER.md` | Phase 1 | Drift schema, all tables, DAOs, database service |
| `03_DOMAIN_MODELS.md` | Phase 1 | Dart model classes, enums, value objects |
| `04_TIMER_CORE.md` | Phase 2 | WorkSession repository, timer logic, active session recovery |
| `05_RIVERPOD_PROVIDERS.md` | Phase 2 | All providers, state notifiers, dependency wiring |
| `06_UI_SHELL.md` | Phase 3 | App shell, GoRouter, bottom nav, theme |
| `07_HOME_SCREEN.md` | Phase 3 | Dashboard, active timer widget, start/stop flow |
| `08_COMMITMENTS_SCREEN.md` | Phase 3 | Commitment CRUD, weekly target, icon picker |
| `09_TASKS_SCREEN.md` | Phase 3 | Task list, create/edit/archive, move between commitments |
| `10_HISTORY_SCREEN.md` | Phase 3 | Session history, date picker, daily timeline |
| `11_ANALYTICS_SCREEN.md` | Phase 3 | Weekly summary, target vs actual, date ranges |
| `12_SUPABASE_SETUP.md` | Phase 4 | Supabase project, SQL schema, RLS policies |
| `13_AUTH.md` | Phase 4 | Supabase auth, login screen, session persistence |
| `14_SYNC_ENGINE.md` | Phase 4 | Sync queue, SyncManager, retry logic, conflict rules |
| `15_SETTINGS_SCREEN.md` | Phase 4 | Settings, sign out, clear local data, account info |
| `16_EDGE_CASES.md` | Phase 5 | App kill recovery, midnight split, offline behaviour |
| `17_TESTING.md` | Phase 5 | Unit tests, repository tests, widget tests |
| `18_RELEASE.md` | Phase 5 | Build config, signing, APK/AAB, Play Store prep |

---

## Development Phases

```
Phase 0 — Project Setup          (01)
Phase 1 — Data Layer             (02, 03)
Phase 2 — Timer Core             (04, 05)
Phase 3 — Full UI                (06–11)
Phase 4 — Supabase + Sync        (12–15)
Phase 5 — Hardening + Release    (16–18)
```

## Core Invariants (Never Break These)

1. At most one ACTIVE session at any time.
2. Duration is always computed: `ended_at - started_at`. Never stored separately.
3. SQLite is the operational source of truth. Supabase is backup/sync.
4. Sessions are never discarded because of network failure.
5. Completed tasks are archived, never deleted.
6. Offline mode must always work for core time tracking.
7. Every entity has a client-generated UUID (stable across sync).

## Decisions Made

| Topic | Decision |
|-------|----------|
| Microsoft To Do | Dropped from MVP. Own task list instead. |
| Task lists | Commitment = List. One level only. |
| Task richness | Title, commitment, due date, notes, done, archived |
| Duration storage | Computed from timestamps. No `duration_seconds` column. |
| Timezone | Device timezone at query time. No stored timezone field. |
| Midnight crossing | Single session row. Split only at query/display time. |
| Supabase role | Sync/backup only. Not required for core operation. |
