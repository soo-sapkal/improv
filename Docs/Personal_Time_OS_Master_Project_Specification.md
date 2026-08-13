# Personal Time OS — Master Project Specification

**Project Type:** Android Mobile Application  
**Primary Framework:** Flutter  
**Language:** Dart  
**Backend:** Supabase / PostgreSQL  
**Local Database:** SQLite  
**External Integration:** Microsoft Graph API / Microsoft To Do  
**State Management:** Riverpod  
**Navigation:** GoRouter  
**Architecture:** Offline-first, feature-oriented, repository-based  
**Status:** Architecture / Development Specification  
**Version:** 1.0  
**Date:** 2026-08-14

---

# 1. Executive Summary

Personal Time OS is an Android application designed to help a user understand and deliberately manage how their limited time is distributed across multiple commitments.

The user has several simultaneous commitments, including:

- TARSR / Team Anantam Rocketry & Space Research
- College
- Internship
- Personal projects
- Learning
- Other future commitments

The application is not intended to replace Microsoft To Do.

Instead, the two systems have distinct responsibilities:

> **Microsoft To Do answers: "What do I need to do?"**

> **Personal Time OS answers: "How much time am I actually spending on it?"**

The user should be able to open the application, choose a commitment and optionally a Microsoft To Do task, start working, and later stop the session. The application records the actual time spent.

Over days and weeks, the application aggregates these sessions and presents:

- Daily time allocation
- Weekly time allocation
- Custom date-range analysis
- Commitment targets vs actual time
- Trends
- Under-invested commitments
- Task-level time spent
- Untracked time
- Historical workload patterns

The application must be **offline-first**. Core time tracking must continue working without an internet connection. Local SQLite storage is therefore the source of truth for active/offline operations, while Supabase provides cloud synchronization and backup.

Microsoft To Do integration is deliberately conservative:

1. Microsoft To Do data is refreshed only when the user explicitly presses a **Refresh** button.
2. The application does not continuously poll Microsoft Graph.
3. The application does not automatically modify Microsoft To Do during ordinary use.
4. When the user explicitly marks an imported task complete inside Personal Time OS, the application sends the completion update to Microsoft To Do.
5. If the user is offline when completing the task, the action is queued and synchronized when connectivity returns.

---

# 2. Core Product Philosophy

The application should not become another task manager.

Its purpose is **time awareness and allocation**.

The central loop is:

```text
What should I do?
        ↓
Microsoft To Do
        ↓
What am I actually doing?
        ↓
Start Work Session
        ↓
Actual Time Data
        ↓
How am I allocating my time?
        ↓
Daily / Weekly / Long-Term Analytics
        ↓
What should change?
        ↓
Next week
```

The application should encourage informed decisions rather than maximizing raw hours.

A high number of hours is not automatically good.

The important question is whether the user's available time is being allocated intentionally across commitments.

---

# 3. Problem Statement

The user has many concurrent responsibilities.

Typical commitments include:

- College
- TARSR
- Internship
- Personal development
- Projects
- Learning
- Personal obligations

Because these commitments overlap, it becomes difficult to answer basic questions such as:

- How much time did I actually spend on TARSR this week?
- Did I spend enough time on my internship?
- How much time did college consume?
- Which commitment has been consistently neglected?
- How much time did I spend on a particular task?
- How much time is unaccounted for?
- Is my current workload realistic given my available time?
- How has my time allocation changed over the last month?
- Am I spending more time on some commitments while unintentionally neglecting others?

The application solves this through automatic session-based time tracking and historical analytics.

---

# 4. Product Goals

## 4.1 Primary Goals

1. Track actual time spent on commitments.
2. Make starting and stopping work extremely fast.
3. Work without internet for core functionality.
4. Synchronize data to the cloud when connectivity is available.
5. Integrate with Microsoft To Do without becoming dependent on it.
6. Show daily, weekly, and custom-range summaries.
7. Compare target time against actual time.
8. Identify consistently under-invested commitments.
9. Preserve reliable historical records.
10. Teach and demonstrate real mobile application architecture.

## 4.2 Secondary Goals

1. Provide task-level time tracking.
2. Provide long-term trends.
3. Provide workload/accounting insights.
4. Support future calendar integration.
5. Support future notifications.
6. Eventually support an analytical web dashboard using the same backend.

---

# 5. Non-Goals

The initial application should NOT attempt to:

- Replace Microsoft To Do.
- Become a complete project management system.
- Automatically create large numbers of tasks.
- Continuously poll Microsoft Graph.
- Automatically modify task titles.
- Automatically delete Microsoft To Do tasks.
- Automatically mark tasks complete merely because time was recorded.
- Build a social productivity network.
- Rank the user's worth based on productivity.
- Create an arbitrary "productivity score" that hides the underlying data.

---

# 6. Target Platform

## Primary

Android.

The first version should be developed and optimized for Android.

## Future

Potential future targets:

- iOS
- Web dashboard
- Desktop

These should not influence V1 architecture unnecessarily.

---

# 7. Technology Stack

## Application

Flutter

## Language

Dart

## State Management

Riverpod

## Navigation

GoRouter

## Local Database

SQLite

A Flutter SQLite package should be selected based on current ecosystem stability when implementation begins.

Possible choices include:

- `drift`
- `sqflite`

For a structured application with migrations and typed queries, Drift is preferred.

## Backend

Supabase

Components:

- PostgreSQL
- Authentication
- Row Level Security
- REST / client APIs
- Optional realtime features

## External API

Microsoft Graph API

## Authentication

Supabase authentication for the application's user account.

Microsoft authentication for Microsoft Graph access.

## Secure Storage

Use platform-secure storage for sensitive tokens/secrets.

Potential package:

- `flutter_secure_storage`

## Connectivity

A connectivity package may be used to detect network state, but connectivity detection must never be treated as proof that the internet/API is reachable.

## Analytics

Use a Flutter-compatible charting library only after the core data model is stable.

---

# 8. High-Level Architecture

```text
                         ANDROID APP
                      Flutter + Dart
                            │
              ┌─────────────┼─────────────┐
              │             │             │
              ▼             ▼             ▼
        Presentation   Application      Data
           Layer          Layer         Layer
              │             │             │
              ▼             ▼             ▼
         Flutter UI      Riverpod     Repositories
                                          │
                         ┌────────────────┼────────────────┐
                         │                │                │
                         ▼                ▼                ▼
                      SQLite          Supabase       Microsoft Graph
                      Local DB         Cloud DB             │
                         │                                 ▼
                         │                           Microsoft To Do
                         │
                         ▼
                    Sync Queue
                         │
                         ▼
                  Sync Manager
```

The core dependency direction should be:

```text
UI
 ↓
State / Controllers
 ↓
Repositories
 ↓
Data Sources
```

The UI must not directly manipulate SQLite or Microsoft Graph.

---

# 9. Architectural Principle: Local-First

The application should remain useful when offline.

For core operations:

```text
User
 ↓
Flutter
 ↓
Riverpod
 ↓
Repository
 ↓
SQLite
```

Cloud synchronization occurs separately:

```text
SQLite
 ↓
Sync Queue
 ↓
Supabase
```

Microsoft To Do is an external integration:

```text
Manual Refresh
 ↓
Microsoft Graph
 ↓
SQLite
```

or:

```text
Mark Task Complete
 ↓
Local State
 ↓
Microsoft Graph
 ↓
Microsoft To Do
```

---

# 10. Source of Truth

There are multiple types of data, so "source of truth" must be defined per entity.

## Work Sessions

Local SQLite is the immediate operational source of truth.

Supabase is the cloud synchronized copy.

## Commitments

Supabase is the long-term cloud source of truth.

SQLite maintains the local cache.

## Microsoft Tasks

Microsoft To Do remains the external source of truth for Microsoft task content.

The application stores a local representation for offline use.

## Task Completion

When the user marks a Microsoft task complete inside the app:

1. Update local state.
2. Queue the external completion operation.
3. Attempt Microsoft Graph update if online.
4. Mark the operation synchronized after success.

---

# 11. Project Structure

Recommended project structure:

```text
lib/
│
├── main.dart
│
├── app/
│   ├── app.dart
│   ├── router.dart
│   └── theme.dart
│
├── core/
│   ├── constants/
│   ├── errors/
│   ├── extensions/
│   ├── network/
│   ├── utils/
│   └── widgets/
│
├── features/
│   │
│   ├── auth/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── dashboard/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── timer/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── commitments/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── tasks/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── history/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   └── analytics/
│       ├── data/
│       ├── domain/
│       └── presentation/
│
├── services/
│   ├── local_database/
│   ├── supabase/
│   ├── microsoft_graph/
│   └── sync/
│
└── shared/
    ├── models/
    ├── providers/
    └── widgets/
```

Feature-specific code should remain close to the feature that owns it.

---

# 12. Core Domain Concepts

The application revolves around five primary concepts:

```text
User
  ↓
Commitment
  ↓
Task
  ↓
Work Session
  ↓
Analytics
```

A separate synchronization system connects these entities to external services.

---

# 13. Commitment

A commitment represents a major area of responsibility.

Examples:

- TARSR
- College
- Internship
- Personal Projects
- Learning

A commitment should contain:

```text
id
user_id
name
description
icon
weekly_target_minutes
active
created_at
updated_at
```

Example:

```text
TARSR
Weekly target: 900 minutes
Active: true
```

---

# 14. Task

A task represents a specific piece of work.

A task may originate from:

- Microsoft To Do
- Local application

Fields:

```text
id
user_id
commitment_id
title
source
external_task_id
external_list_id
completed
due_date
created_at
updated_at
```

`source` should support at least:

```text
microsoft_todo
local
```

The Microsoft task identifiers must be stored exactly as returned by Microsoft.

---

# 15. Work Session

A work session is the fundamental time record.

Fields:

```text
id
user_id
commitment_id
task_id
started_at
ended_at
duration_seconds
status
sync_status
created_at
updated_at
```

Possible status values:

```text
ACTIVE
COMPLETED
CANCELLED
```

Possible synchronization values:

```text
PENDING
SYNCING
SYNCED
FAILED
```

---

# 16. Timer Architecture

The timer must NOT depend on continuously incrementing a counter.

Bad approach:

```text
elapsed++
every second
```

This is fragile when:

- app is backgrounded
- phone is locked
- Android suspends execution
- app is killed

Preferred approach:

```text
started_at = timestamp
```

When displaying the timer:

```text
elapsed = current_time - started_at
```

When stopping:

```text
ended_at = current_time

duration =
    ended_at - started_at
```

This allows:

```text
START
 ↓
Phone locked
 ↓
App backgrounded
 ↓
Phone reopened
 ↓
STOP
```

to produce the correct duration.

---

# 17. Active Session

There should be at most one active session per user in V1.

An active session has:

```text
started_at != null
ended_at = null
status = ACTIVE
```

The application must recover the active session when restarted.

On app startup:

```text
Find ACTIVE session
 ↓
If found:
    restore timer
Else:
    show normal dashboard
```

---

# 18. Start Work Flow

```text
User opens Home
        ↓
Presses START WORK
        ↓
Select Commitment
        ↓
Optional: Select Task
        ↓
Create Work Session
        ↓
Save to SQLite
        ↓
Set status = ACTIVE
        ↓
Show active timer
```

The session must be persisted before the UI assumes it is permanently created.

---

# 19. Stop Work Flow

```text
User presses STOP
        ↓
Confirm / optionally request note
        ↓
Set ended_at
        ↓
Calculate duration
        ↓
Set status = COMPLETED
        ↓
Persist SQLite
        ↓
Add sync operation
        ↓
Update dashboard
```

---

# 20. Session Editing

V1 should allow editing a completed session.

Examples:

- Correct start time
- Correct end time
- Change commitment
- Change task
- Add note

Any edit must trigger local recalculation.

The application should not silently corrupt historical data.

---

# 21. Session Deletion

If deletion is supported:

1. Require explicit confirmation.
2. Remove/soft-delete locally.
3. Synchronize the deletion with Supabase.
4. Do not automatically delete anything from Microsoft To Do.

Deleting a work session must never delete a task.

---

# 22. Daily Accounting

For each day:

```text
Total tracked time =
sum of completed session durations
```

Group by commitment:

```text
TARSR
College
Internship
Personal
```

The system should account for sessions crossing midnight.

Example:

```text
23:30 → 01:30
```

should become:

```text
Day 1: 30 minutes
Day 2: 60 minutes
```

This is important for accurate daily analytics.

---

# 23. Weekly Accounting

A week should have a defined timezone and week-start convention.

Default:

- User timezone
- Monday as first day

Weekly aggregation:

```text
week_total =
sum(all session duration
    whose local date belongs to that week)
```

---

# 24. Custom Date Ranges

Analytics must support:

- Today
- Yesterday
- Last 7 days
- This week
- Last week
- Last 30 days
- Last 90 days
- Custom start/end dates

Date boundaries should be interpreted in the user's local timezone.

---

# 25. Planned vs Actual

Each commitment can have a weekly target.

Example:

```text
TARSR
Target = 15 hours
Actual = 11h 45m
Difference = -3h 15m
```

Percentage:

```text
actual / target * 100
```

Example:

```text
11.75 / 15 * 100
= 78.3%
```

The UI should display both the raw time and percentage.

---

# 26. Avoid a Single Productivity Score

Do not create a simplistic score such as:

```text
Productivity = 72/100
```

Instead show meaningful dimensions:

- Time allocation
- Target coverage
- Consistency
- Focused time
- Untracked time
- Commitment balance

The underlying numbers must remain visible.

---

# 27. Untracked Time

The application should distinguish between tracked work and the rest of the day.

Example:

```text
24h
 ├── Sleep       7h
 ├── College     7h
 ├── TARSR       2h
 ├── Internship  2h
 ├── Personal    1h
 └── Untracked   5h
```

V1 may not automatically know what all untracked time represents.

Therefore it should be labeled honestly as:

**Untracked**

not automatically classified as wasted time.

---

# 28. Dashboard

The home dashboard should prioritize immediate information.

Primary elements:

1. Greeting
2. Today's tracked time
3. Current active session
4. Commitment breakdown
5. Start Work button
6. Sync/connectivity status

Example conceptual layout:

```text
Good evening

TODAY
9h 24m focused

TARSR
2h 41m

College
5h 03m

Internship
1h 40m

[ START WORK ]
```

If a session is active:

```text
TARSR

02:41:18

Test telemetry

[ STOP WORK ]
```

---

# 29. Tasks Screen

The Tasks screen represents Microsoft To Do data cached locally.

Example:

```text
Tasks                         ↻

TARSR
-----------------------------
○ Test telemetry
○ Flight software
○ Sponsor outreach

College
-----------------------------
○ DBMS assignment
○ SPM presentation

Last synced:
14 Aug, 12:35 PM
```

The refresh button must be explicit.

---

# 30. Microsoft To Do Synchronization Policy

This is a strict project requirement.

## No background polling

Do not continuously call Microsoft Graph to check tasks.

## Manual refresh

The only routine read operation is:

```text
User presses Refresh
        ↓
Graph API
        ↓
Fetch task lists/tasks
        ↓
Reconcile local database
        ↓
Update UI
```

## Task completion

The only routine automatic write operation is:

```text
User explicitly marks task complete
        ↓
Update local task
        ↓
Microsoft Graph completion request
```

No other automatic writes in V1.

---

# 31. Microsoft Refresh Flow

```text
User presses Refresh
        ↓
Check authentication
        ↓
Check network
        ↓
Request Microsoft Graph data
        ↓
Fetch relevant To Do lists
        ↓
Fetch tasks
        ↓
Map external IDs
        ↓
Reconcile with SQLite
        ↓
Update last_synced_at
        ↓
Refresh UI
```

If the request fails:

```text
Do not destroy local data.
Keep cached tasks.
Show:
"Unable to refresh. Showing last synced data."
```

---

# 32. Microsoft Task Mapping

Each external task must have:

```text
external_task_id
external_list_id
```

Example:

```text
Local Task
-----------
id = 123
title = Test telemetry
source = microsoft_todo

Microsoft
---------
task_id = AAMk...
list_id = AQMk...
```

The external IDs should be unique per user.

---

# 33. Microsoft Task Completion

When the user selects:

**Mark Complete**

Flow:

```text
Tap Mark Complete
        ↓
Local task.completed = true
        ↓
Create sync action:
MARK_MICROSOFT_TASK_COMPLETE
        ↓
Attempt Graph request
```

If successful:

```text
sync_status = SYNCED
```

If offline:

```text
sync_status = PENDING
```

When connectivity returns:

```text
Sync Manager
 ↓
Execute pending operation
 ↓
Graph API
 ↓
Success
 ↓
Remove queue item
```

---

# 34. Microsoft Task Completion Must Be Explicit

Time spent does not automatically mean a task is complete.

Example:

```text
Task:
Prepare PDR

Tracked time:
3h 20m
```

The task may still be incomplete.

Therefore:

```text
Time tracked ≠ Task completed
```

Only an explicit completion action should mark the task complete.

---

# 35. Supabase Architecture

Supabase provides:

- User authentication
- Cloud PostgreSQL database
- Cloud backup
- Cross-device synchronization
- Future web dashboard support

Potential tables:

```text
profiles
commitments
tasks
work_sessions
sync_metadata
```

The local SQLite schema should closely correspond to the server schema where practical.

---

# 36. Supabase Security

Every user-owned table must use Row Level Security.

Conceptually:

```text
user A
 ↓
only user A's data

user B
 ↓
only user B's data
```

Policies should ensure:

```text
auth.uid() = user_id
```

for user-owned records.

Never rely on client-side filtering as the security boundary.

---

# 37. Authentication

There are two distinct authentication concepts.

## Application Authentication

Used to access Personal Time OS.

Potentially:

- Email/password
- Google
- Microsoft

Supabase Auth manages this.

## Microsoft Graph Authorization

Used to access Microsoft To Do.

The application must obtain the necessary Microsoft authorization and securely manage the resulting credentials/tokens.

These should not be confused.

---

# 38. Secure Token Storage

Sensitive tokens must not be stored in:

- plain SQLite
- ordinary preferences
- logs
- source code

Use platform-secure storage.

Avoid printing access tokens to debugging output.

---

# 39. Local Database

The SQLite database should include at minimum:

```text
commitments
tasks
work_sessions
sync_queue
app_metadata
```

Possible `app_metadata` values:

```text
last_microsoft_sync
last_cloud_sync
schema_version
```

---

# 40. Sync Queue

The synchronization queue is critical to offline-first behavior.

Suggested fields:

```text
id
entity_type
entity_id
operation
payload
created_at
retry_count
status
last_error
```

Example:

```text
entity_type = work_session
entity_id = SESSION_123
operation = CREATE
status = PENDING
```

Another:

```text
entity_type = microsoft_task
entity_id = TASK_456
operation = MARK_COMPLETE
status = PENDING
```

---

# 41. Sync Manager

The Sync Manager should be responsible for:

- Detecting pending operations
- Ordering operations
- Retrying failures
- Updating sync state
- Avoiding duplicate writes
- Recording errors

It should not contain UI code.

---

# 42. Idempotency

Synchronization must be designed to avoid duplicate records.

For work sessions, use a stable client-generated UUID.

Example:

```text
session_id =
"0d7f...unique UUID..."
```

The same ID is sent to Supabase.

If an upload is retried, it should not create a second session.

---

# 43. Conflict Handling

Conflicts are possible.

Example:

```text
Device:
Task incomplete

Microsoft To Do:
Task completed
```

V1 should use conservative rules.

For Microsoft tasks:

- A manual refresh retrieves current external state.
- Explicit completion requests should be idempotent.
- The application should not overwrite arbitrary Microsoft task edits.

For local work sessions:

- Latest explicit user edit wins locally.
- Synchronization should preserve stable IDs.

Advanced conflict resolution can be introduced later.

---

# 44. Connectivity

The application should distinguish:

```text
Offline
Online
Syncing
Sync failed
```

However, "online" only means that the device appears connected.

The API request itself is the final test.

Example UI:

```text
Offline
Last cloud sync: 12:34 PM
```

or:

```text
Synced
Just now
```

---

# 45. App Lifecycle

Flutter applications can be:

- foregrounded
- backgrounded
- suspended
- restarted

The active timer must survive these transitions.

Never rely on a Dart timer as the authoritative record.

The authoritative state is:

```text
started_at
```

---

# 46. Android Lock Screen

The first implementation does not require a continuously running background timer.

When the phone is locked:

```text
started_at remains stored
```

When reopened:

```text
current_time - started_at
```

calculates elapsed time.

This avoids unnecessary battery consumption.

---

# 47. Notifications

Not required for MVP.

Potential future features:

- Active session reminder
- "You've been working for 3 hours"
- Weekly target reminder
- End-of-week summary
- Task due reminders

These should be added only after core functionality is stable.

---

# 48. Navigation

Suggested navigation:

```text
Home
Tasks
History
Analytics
```

Settings can be accessed through a profile/settings action.

Detailed routes:

```text
/
 /login
 /home
 /tasks
 /tasks/:id
 /history
 /history/day/:date
 /analytics
 /commitments
 /settings
```

---

# 49. Home User Flow

```text
Open App
 ↓
Home
 ↓
START WORK
 ↓
Choose Commitment
 ↓
Choose Task
 ↓
Active Session
 ↓
STOP
 ↓
Session Saved
 ↓
Dashboard Updated
```

---

# 50. Task User Flow

```text
Tasks
 ↓
Refresh
 ↓
Microsoft Graph
 ↓
Updated tasks
 ↓
Choose task
 ↓
Start work
```

---

# 51. Task Completion User Flow

```text
Tasks
 ↓
Task
 ↓
Mark Complete
 ↓
Confirm
 ↓
Local completion
 ↓
Graph update
 ↓
Synced
```

---

# 52. History User Flow

```text
History
 ↓
Choose date/range
 ↓
Load local sessions
 ↓
Group by commitment
 ↓
Display timeline
 ↓
Display total
```

---

# 53. Analytics User Flow

```text
Analytics
 ↓
Select range
 ↓
Calculate totals
 ↓
Compare targets
 ↓
Display:
    - actual
    - target
    - difference
    - percentage
```

---

# 54. Weekly Summary

Example:

```text
WEEK: Aug 10–16

Total focused time
43h 27m

College
31h 20m / 35h

TARSR
11h 45m / 15h

Internship
18h 10m / 20h

Personal
4h 30m / 8h
```

The summary should identify notable differences without assigning moral judgments.

---

# 55. Long-Term Analytics

Future analytics can include:

- 7-day average
- 30-day average
- Commitment trends
- Target adherence
- Average session length
- Number of sessions
- Deep-work session count
- Time by task
- Time by weekday
- Untracked time

Example insight:

```text
TARSR time has decreased from an average of
14.2h/week to 9.8h/week over the last four weeks.
```

---

# 56. Session Metrics

Useful metrics:

```text
Total duration
Average session duration
Longest session
Number of sessions
Sessions per commitment
```

Potential future metric:

```text
Context switches
```

This should be introduced only after enough data exists.

---

# 57. UI Design Principles

The app should be:

- Minimal
- Fast
- Mobile-first
- Legible
- Low-friction
- Data-driven
- Calm rather than gamified

The user should not need to navigate through several screens to start working.

Target:

```text
Open app → Start Work
```

within a few interactions.

---

# 58. Visual Hierarchy

The most important element is the current state:

```text
NOT WORKING
or
WORKING ON TARSR
```

Then:

```text
Today's total
```

Then:

```text
Commitment breakdown
```

Then:

```text
Secondary information
```

---

# 59. Bottom Navigation

Recommended:

```text
Home
Tasks
History
Analytics
```

The navigation should remain stable.

---

# 60. Commitment Selection

Commitments should be visually distinct but not excessively colorful.

Example:

```text
🚀 TARSR
🎓 College
💼 Internship
💻 Personal
🧠 Learning
```

Icons can be configurable.

---

# 61. MVP Scope

The first usable version should include only:

## Authentication

- Sign in
- Sign out

## Commitments

- Create
- Edit
- Activate/deactivate
- Set weekly target

## Timer

- Start
- Stop
- Resume after app restart
- Save sessions

## Local Storage

- SQLite
- Offline sessions

## History

- Today
- Week
- Custom range

## Dashboard

- Today's total
- Commitment totals

## Supabase

- User data
- Commitment data
- Session synchronization

## Microsoft To Do

- Connect Microsoft account
- Manual refresh
- Import tasks
- Associate tasks with commitments
- Mark task complete
- Queue completion while offline

This is the real MVP.

---

# 62. Features Deliberately Deferred

Do not build initially:

- Calendar integration
- AI assistant
- Automatic productivity score
- Desktop application
- Web dashboard
- Complex notifications
- Social features
- Habit tracking
- Automatic time classification
- Automatic task creation
- Automatic task deletion

---

# 63. V2

Potential V2 features:

- Calendar integration
- Better analytics
- Weekly report
- Task due-date warnings
- Session notes
- Search
- Filters
- Tags
- Recurring commitments
- More sophisticated sync conflict handling
- Push notifications

---

# 64. V3

Potential V3:

- Web dashboard
- Cross-device sync
- Advanced workload forecasting
- Calendar + To Do correlation
- Availability analysis
- Automatic untracked-time classification
- Personal workload recommendations

Example future insight:

```text
Based on your last six weeks, your current planned
workload exceeds your historically available discretionary
time by approximately 8 hours.
```

---

# 65. Future Web Dashboard

The mobile app should own the core experience initially.

A future web dashboard can reuse Supabase.

Architecture:

```text
Android Flutter
      │
      └──────┐
             ▼
          Supabase
             ▲
             │
      React Web Dashboard
```

No need to build the web dashboard during V1.

---

# 66. API Boundaries

The application should isolate external integrations.

Microsoft Graph code should live under:

```text
services/microsoft_graph/
```

Supabase code should live under:

```text
services/supabase/
```

The feature layer should not contain raw HTTP requests.

---

# 67. Repository Pattern

Example conceptual interface:

```text
WorkSessionRepository

startSession()
stopSession()
getActiveSession()
getSessionsForDate()
getSessionsForRange()
updateSession()
deleteSession()
```

The UI calls the repository through application/state logic.

The repository decides whether to use:

- SQLite
- Supabase
- Sync Queue

---

# 68. Task Repository

Conceptual operations:

```text
getTasks()
getTasksByCommitment()
refreshMicrosoftTasks()
markTaskComplete()
createLocalTask()
```

`refreshMicrosoftTasks()` is the only normal read path to Microsoft To Do.

---

# 69. Commitment Repository

Operations:

```text
getCommitments()
createCommitment()
updateCommitment()
archiveCommitment()
setWeeklyTarget()
```

---

# 70. Analytics Repository / Service

Analytics should not be calculated ad hoc inside widgets.

Create a dedicated analytics layer.

Operations:

```text
getDailySummary()
getWeeklySummary()
getRangeSummary()
getCommitmentBreakdown()
getTargetComparison()
getTrend()
```

This makes analytics testable.

---

# 71. Error Handling

Errors should be classified.

## Network Error

```text
Unable to connect.
Your local data is safe.
```

## Authentication Error

```text
Your session has expired.
Please sign in again.
```

## Microsoft Authorization Error

```text
Microsoft To Do access needs to be reconnected.
```

## Database Error

This should be logged and surfaced with a safe user message.

Never expose raw stack traces to users.

---

# 72. Offline Error Philosophy

Offline should not feel like an error.

If the user starts a session without internet:

```text
Tracking offline
```

is sufficient.

The app should continue working.

---

# 73. Sync Error Philosophy

If cloud synchronization fails:

```text
Saved locally
Sync pending
```

The user should not lose their work.

---

# 74. Microsoft Refresh Error

If Microsoft refresh fails:

```text
Could not refresh Microsoft To Do.

Showing cached tasks.
Last successful sync:
12:35 PM
```

Never clear the existing cached tasks merely because a refresh failed.

---

# 75. Testing Strategy

Testing should be introduced throughout development.

## Unit Tests

Test:

- Duration calculation
- Daily aggregation
- Weekly aggregation
- Target comparison
- Date boundary logic
- Session splitting across midnight

## Repository Tests

Test:

- SQLite persistence
- Sync queue
- Retry behavior
- Duplicate prevention

## Integration Tests

Test:

```text
Start → Stop → SQLite → Sync → Supabase
```

and:

```text
Refresh → Graph → SQLite
```

## UI Tests

Test:

- Start Work
- Stop Work
- Task completion
- Navigation
- Offline state

---

# 76. Critical Edge Cases

The application must eventually handle:

## App killed while timer active

Recover from SQLite.

## Phone restarted

Recover active session.

## Midnight crossed

Split session in analytics.

## Internet disappears during sync

Keep operation pending.

## Same sync request retried

Do not duplicate data.

## Microsoft task already completed

Treat completion as idempotent.

## Microsoft task deleted externally

Mark local task as unavailable/deleted rather than creating a replacement.

## User changes task in Microsoft To Do

Refresh should reconcile title/status.

## User changes task locally

V1 should restrict local task editing for Microsoft tasks unless explicitly designed.

---

# 77. Security Requirements

Never:

- hardcode API secrets
- commit secrets to Git
- log OAuth tokens
- store sensitive credentials in plain text
- disable Supabase RLS
- trust client-side user IDs

Use:

- environment configuration
- secure token storage
- RLS
- HTTPS
- least-privilege Microsoft permissions

---

# 78. Git Strategy

Recommended branches:

```text
main
develop
feature/*
fix/*
```

Examples:

```text
feature/flutter-foundation
feature/timer
feature/sqlite
feature/supabase-auth
feature/microsoft-todo
feature/analytics
```

Commit messages should describe meaningful changes.

Example:

```text
feat: add persistent work session timer
fix: restore active session after app restart
feat: add weekly commitment analytics
```

---

# 79. Development Environment

Recommended:

- VS Code or Android Studio
- Flutter SDK
- Dart SDK through Flutter
- Android Studio
- Android SDK
- Android Emulator
- Physical Android phone
- Git
- GitHub
- Supabase account
- Microsoft developer/app registration

A physical Android device should be used regularly because timers, lifecycle behavior, notifications, and storage can behave differently from an emulator.

---

# 80. Development Milestones

## Milestone 0 — Environment

Goal:

```text
Flutter installed
Android emulator/device working
First Flutter app running
Git repository created
```

## Milestone 1 — Flutter Fundamentals

Learn:

- Dart
- Widgets
- StatelessWidget
- StatefulWidget
- Build method
- Layouts
- Navigation
- Forms
- Async programming

## Milestone 2 — UI Prototype

Build:

```text
Home
Tasks
History
Analytics
Settings
```

with dummy data.

## Milestone 3 — Timer

Implement:

```text
Start
Stop
Resume
Active state
Duration calculation
```

## Milestone 4 — SQLite

Implement:

```text
Commitments
Tasks
Work Sessions
```

and active session recovery.

## Milestone 5 — Authentication

Add Supabase authentication.

## Milestone 6 — Cloud Sync

Implement:

```text
SQLite ↔ Supabase
```

with sync queue.

## Milestone 7 — Microsoft Graph

Implement:

```text
Microsoft authentication
↓
Task refresh
↓
Task mapping
↓
Completion updates
```

## Milestone 8 — Analytics

Implement:

- Daily
- Weekly
- Custom ranges
- Target comparisons
- Trends

## Milestone 9 — Hardening

Test:

- Offline
- App restarts
- Sync failures
- API failures
- Timezone boundaries
- Duplicate synchronization

## Milestone 10 — Release

Build:

```text
Android APK/AAB
```

and prepare for Play Store distribution if desired.

---

# 81. Recommended Implementation Sequence

The actual coding sequence should be:

```text
1. Create Flutter project
2. Configure Git
3. Configure theme
4. Create app shell
5. Create navigation
6. Create Home screen
7. Create Commitment model
8. Create commitment UI
9. Create Timer model
10. Implement start/stop
11. Add SQLite
12. Persist sessions
13. Recover active session
14. Build History
15. Build Analytics calculations
16. Add Riverpod architecture
17. Add Supabase Auth
18. Add Supabase database
19. Build sync engine
20. Add Microsoft authentication
21. Add Microsoft Graph
22. Add manual To Do refresh
23. Add task completion sync
24. Add offline queue for Microsoft completion
25. Harden error handling
26. Test extensively
27. Build release APK/AAB
```

---

# 82. First Technical Objective

Do not begin with Microsoft Graph.

Do not begin with Supabase.

Do not begin with analytics.

The first objective is:

> **Build a reliable offline mobile timer.**

Required behavior:

```text
Open app
 ↓
Select TARSR
 ↓
Select task
 ↓
START
 ↓
Lock phone
 ↓
Wait
 ↓
Reopen app
 ↓
STOP
 ↓
Correct duration displayed
 ↓
Session appears in History
```

If this works reliably, the foundation is correct.

---

# 83. First UI Prototype

Initial Home:

```text
┌─────────────────────────────┐
│ Good evening                │
│                             │
│ TODAY                       │
│ 7h 42m                      │
│                             │
│ ─────────────────────────── │
│                             │
│ 🚀 TARSR           2h 41m   │
│ 🎓 College         3h 05m   │
│ 💼 Internship      1h 46m   │
│                             │
│                             │
│       START WORK            │
│                             │
└─────────────────────────────┘
```

Active state:

```text
┌─────────────────────────────┐
│ TARSR                       │
│                             │
│        02:41:18             │
│                             │
│ Test telemetry              │
│                             │
│        STOP WORK             │
│                             │
└─────────────────────────────┘
```

---

# 84. Initial Data Example

Commitments:

```text
TARSR
College
Internship
Personal
Learning
```

Tasks:

```text
TARSR
- Test telemetry
- Flight software
- Sponsor outreach

College
- DBMS assignment
- SPM presentation

Internship
- Implement feature X
- Fix bug Y
```

---

# 85. Example Daily Record

```text
Date: 2026-08-14

College
09:00–12:30 = 3h30m
13:30–15:00 = 1h30m

Internship
17:00–19:00 = 2h

TARSR
20:00–22:45 = 2h45m

Total tracked:
9h45m
```

Analytics:

```text
College      5h
Internship   2h
TARSR        2h45m
```

---

# 86. Example Weekly Record

```text
Week: Aug 10–16

College
Target: 35h
Actual: 31h20m
Difference: -3h40m

TARSR
Target: 15h
Actual: 11h45m
Difference: -3h15m

Internship
Target: 20h
Actual: 18h10m
Difference: -1h50m
```

This gives the user a clear basis for deciding what needs attention.

---

# 87. Design Philosophy for Analytics

Analytics should answer questions.

Not merely display charts.

Examples:

### Question

"How much time did I spend on TARSR?"

Answer:

```text
11h45m
```

### Question

"Am I meeting my target?"

Answer:

```text
78% of weekly target
```

### Question

"Has this changed?"

Answer:

```text
Average last 4 weeks: 13h20m
This week: 11h45m
```

### Question

"Where am I losing time?"

Potential answer:

```text
Untracked time is approximately 12h
higher than your four-week average.
```

---

# 88. Avoid Gamification Initially

Do not add:

- XP
- streaks
- leaderboards
- badges
- arbitrary scores

The application should first establish trustworthy data.

Once the user has enough history, useful feedback can be introduced without turning the system into a game.

---

# 89. Privacy

Time data is personal.

The application should treat it as private user data.

The architecture should support:

- User-isolated database rows
- Secure authentication
- Secure Microsoft tokens
- No unnecessary third-party analytics
- Clear data deletion mechanisms

A future Settings screen should include:

```text
Delete account
Export data
Disconnect Microsoft account
Clear local data
```

---

# 90. Data Export

Future feature:

Export:

```text
CSV
JSON
```

Possible exported session fields:

```text
date
commitment
task
start_time
end_time
duration
notes
```

This gives the user ownership of their data.

---

# 91. Backup Philosophy

The system should have three levels:

```text
Phone SQLite
     ↓
Supabase Cloud
     ↓
Optional user export
```

The application should never assume that a cloud sync failure means the data is lost.

---

# 92. Microsoft Integration Philosophy

Microsoft To Do is an external dependency.

The application must continue working if:

- Microsoft Graph is unavailable
- Microsoft authorization expires
- Microsoft To Do is unavailable
- Internet is unavailable

Only Microsoft-specific functionality should degrade.

Time tracking must continue.

---

# 93. Cloud Dependency Philosophy

Supabase is also not required for immediate time tracking.

If Supabase is unavailable:

```text
Local SQLite continues.
Sync is deferred.
```

This is the fundamental offline-first behavior.

---

# 94. Core Invariants

The following must always remain true:

1. There is at most one active work session.
2. A completed session has an end timestamp.
3. Duration is derived from timestamps.
4. Every work session has a stable unique ID.
5. Offline sessions are never discarded because of network failure.
6. Supabase synchronization is retryable.
7. Microsoft To Do refresh is explicitly initiated.
8. Microsoft task completion is explicitly initiated.
9. Time tracked does not automatically equal task completion.
10. Microsoft task deletion never deletes a local work-session history.
11. User data is isolated through authentication and RLS.
12. Local data remains usable when offline.

---

# 95. Definition of Done — MVP

The MVP is complete when:

- [ ] Flutter Android application launches reliably.
- [ ] User can authenticate.
- [ ] User can create commitments.
- [ ] User can set weekly targets.
- [ ] User can start a work session.
- [ ] User can stop a work session.
- [ ] Timer survives app backgrounding.
- [ ] Active session survives app restart.
- [ ] Sessions are stored in SQLite.
- [ ] History displays sessions.
- [ ] Daily totals are correct.
- [ ] Weekly totals are correct.
- [ ] Custom date ranges work.
- [ ] Supabase authentication works.
- [ ] Sessions synchronize to Supabase.
- [ ] Offline sessions synchronize after reconnecting.
- [ ] Microsoft account can be connected.
- [ ] Microsoft To Do tasks can be refreshed manually.
- [ ] Microsoft tasks are stored locally.
- [ ] Tasks can be associated with commitments.
- [ ] User can explicitly mark a task complete.
- [ ] Completion is sent to Microsoft Graph.
- [ ] Offline completion is queued.
- [ ] Microsoft refresh failures preserve cached data.
- [ ] No unnecessary Microsoft API polling occurs.
- [ ] App can be built as an Android release artifact.

---

# 96. Final Architecture

The complete intended system is:

```text
                           USER
                            │
                            ▼
                    ┌──────────────┐
                    │   FLUTTER    │
                    │ ANDROID APP  │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │   RIVERPOD   │
                    │ STATE / APP   │
                    │    LOGIC     │
                    └──────┬───────┘
                           │
                    ┌──────▼───────┐
                    │ REPOSITORIES │
                    └──────┬───────┘
                           │
             ┌─────────────┼──────────────┐
             │             │              │
             ▼             ▼              ▼
          SQLite        Supabase      Microsoft
          LOCAL          CLOUD          Graph
             │             │              │
             │             │              ▼
             │             │        Microsoft To Do
             │             │
             └──────┬──────┘
                    │
                    ▼
               SYNC QUEUE
                    │
                    ▼
              SYNC MANAGER
```

---

# 97. The Most Important Mental Model

Remember these four distinctions throughout development:

```text
MICROSOFT TO DO
"What should I do?"

PERSONAL TIME OS
"How much time am I spending?"

SQLITE
"What does my phone know right now?"

SUPABASE
"What is backed up in the cloud?"
```

And:

```text
Flutter
= User interface + mobile application

Riverpod
= Application state

SQLite
= Offline persistence

Supabase
= Cloud persistence + authentication

Microsoft Graph
= External To Do integration

Sync Manager
= Keeps local/cloud/external state coordinated
```

---

# 98. Project North Star

The application should eventually answer this question:

> **"Given the commitments I have and the limited time available to me, where am I actually investing my time, and is that allocation consistent with what matters to me?"**

The application is therefore not merely a stopwatch.

It is a **personal time-accounting and decision-support system**.

The first version should remain deliberately simple:

```text
START WORK
    ↓
TRACK TIME
    ↓
STOP WORK
    ↓
STORE LOCALLY
    ↓
SYNC
    ↓
ANALYZE
```

Everything else should be built around making this loop reliable.
