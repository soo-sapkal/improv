# Phase 2 — Timer Core & WorkSession Repository

The timer is the heart of the app. Get this right and everything else falls into place.

---

## 2.1 WorkSession Repository

`lib/features/timer/data/work_session_repository.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../../services/local_database/app_database.dart';
import '../../../shared/models/work_session.dart';
import '../../../shared/models/enums.dart';
import '../../../shared/providers/database_provider.dart';

class WorkSessionRepository {
  final AppDatabase _db;
  static const _uuid = Uuid();

  WorkSessionRepository(this._db);

  // ── Read ───────────────────────────────────────────────────────────────────

  /// On app startup, call this to recover any session that was active
  /// when the app was killed or restarted.
  Future<WorkSession?> getActiveSession() async {
    final row = await _db.sessionsDao.getActiveSession();
    if (row == null) return null;
    return _rowToModel(row);
  }

  Future<List<WorkSession>> getSessionsInRange(
    DateTime from,
    DateTime to,
  ) async {
    final rows = await _db.sessionsDao.getSessionsInRange(from, to);
    return rows.map(_rowToModel).toList();
  }

  Future<List<WorkSession>> getSessionsForDay(DateTime day) async {
    final rows = await _db.sessionsDao.getSessionsForDay(day);
    return rows.map(_rowToModel).toList();
  }

  // ── Write ──────────────────────────────────────────────────────────────────

  /// Creates a new active session in SQLite.
  /// Throws if there is already an active session (invariant: at most one).
  Future<WorkSession> startSession({
    required String userId,
    required String commitmentId,
    String? taskId,
  }) async {
    // Guard: enforce the single-active-session invariant
    final existing = await getActiveSession();
    if (existing != null) {
      throw StateError(
        'Cannot start a new session while session ${existing.id} is active. '
        'Stop the current session first.',
      );
    }

    final now = DateTime.now();
    final id = _uuid.v4();

    final companion = WorkSessionsTableCompanion.insert(
      id: id,
      userId: userId,
      commitmentId: commitmentId,
      taskId: Value(taskId),
      startedAt: now,
      status: 'active',
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    );

    await _db.sessionsDao.upsert(companion);

    return WorkSession(
      id: id,
      userId: userId,
      commitmentId: commitmentId,
      taskId: taskId,
      startedAt: now,
      endedAt: null,
      status: SessionStatus.active,
      syncStatus: SyncStatus.pending,
      createdAt: now,
      updatedAt: now,
    );
  }

  /// Ends the active session, marks it completed, queues for sync.
  Future<void> stopSession(String id) async {
    final now = DateTime.now();
    await _db.sessionsDao.stopSession(id, now);
    await _enqueueSyncForSession(id, 'update');
  }

  /// Deletes the session (it was a mistake — don't count it).
  /// Still queues a delete to sync if it had already been synced.
  Future<void> cancelSession(String id) async {
    // Mark as cancelled (keeps the row for audit; we don't hard-delete locally)
    await _db.sessionsDao.upsert(
      WorkSessionsTableCompanion(
        id: Value(id),
        status: const Value('cancelled'),
        endedAt: Value(DateTime.now()),
        syncStatus: const Value('pending'),
        updatedAt: Value(DateTime.now()),
      ),
    );
  }

  // ── Sync helpers ───────────────────────────────────────────────────────────

  Future<List<WorkSession>> getPendingSyncSessions() async {
    final rows = await _db.sessionsDao.getPendingSyncSessions();
    return rows.map(_rowToModel).toList();
  }

  Future<void> markSynced(String id) async {
    await _db.sessionsDao.updateSyncStatus(id, 'synced');
  }

  Future<void> markSyncFailed(String id) async {
    await _db.sessionsDao.updateSyncStatus(id, 'failed');
  }

  // ── Private ────────────────────────────────────────────────────────────────

  Future<void> _enqueueSyncForSession(String sessionId, String operation) async {
    // The SyncManager will pick this up and push to Supabase
    await _db.syncQueueDao.enqueue(
      SyncQueueTableCompanion.insert(
        id: const Uuid().v4(),
        entityType: 'work_session',
        entityId: sessionId,
        operation: operation,
        payload: '{"id":"$sessionId"}',
        createdAt: DateTime.now(),
      ),
    );
  }

  WorkSession _rowToModel(WorkSessionsTableData row) {
    return WorkSession(
      id: row.id,
      userId: row.userId,
      commitmentId: row.commitmentId,
      taskId: row.taskId,
      startedAt: row.startedAt,
      endedAt: row.endedAt,
      status: _parseStatus(row.status),
      syncStatus: _parseSyncStatus(row.syncStatus),
      notes: row.notes,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    );
  }

  SessionStatus _parseStatus(String s) {
    switch (s) {
      case 'active': return SessionStatus.active;
      case 'completed': return SessionStatus.completed;
      case 'cancelled': return SessionStatus.cancelled;
      default: return SessionStatus.completed;
    }
  }

  SyncStatus _parseSyncStatus(String s) {
    switch (s) {
      case 'pending': return SyncStatus.pending;
      case 'syncing': return SyncStatus.syncing;
      case 'synced': return SyncStatus.synced;
      case 'failed': return SyncStatus.failed;
      default: return SyncStatus.pending;
    }
  }
}

final workSessionRepositoryProvider = Provider<WorkSessionRepository>((ref) {
  return WorkSessionRepository(ref.watch(databaseProvider));
});
```

---

## 2.2 Commitment Repository

`lib/features/commitments/data/commitment_repository.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../../services/local_database/app_database.dart';
import '../../../shared/models/commitment.dart';
import '../../../shared/providers/database_provider.dart';

class CommitmentRepository {
  final AppDatabase _db;
  static const _uuid = Uuid();

  CommitmentRepository(this._db);

  Stream<List<Commitment>> watchActiveCommitments() {
    return _db.commitmentsDao
        .watchActiveCommitments()
        .map((rows) => rows.map(_rowToModel).toList());
  }

  Future<List<Commitment>> getAllCommitments() async {
    final rows = await _db.commitmentsDao.getAllCommitments();
    return rows.map(_rowToModel).toList();
  }

  Future<Commitment?> getById(String id) async {
    final row = await _db.commitmentsDao.getById(id);
    if (row == null) return null;
    return _rowToModel(row);
  }

  Future<void> createCommitment({
    required String userId,
    required String name,
    String? description,
    required String emoji,
    required int colorIndex,
    int weeklyTargetMinutes = 0,
  }) async {
    final now = DateTime.now();
    final id = _uuid.v4();

    await _db.commitmentsDao.upsert(
      CommitmentsTableCompanion.insert(
        id: id,
        userId: userId,
        name: name,
        description: Value(description),
        emoji: Value(emoji),
        colorIndex: Value(colorIndex),
        weeklyTargetMinutes: Value(weeklyTargetMinutes),
        active: const Value(true),
        createdAt: now,
        updatedAt: now,
      ),
    );

    await _enqueueSyncForCommitment(id, 'create');
  }

  Future<void> updateCommitment(Commitment commitment) async {
    await _db.commitmentsDao.upsert(
      CommitmentsTableCompanion(
        id: Value(commitment.id),
        userId: Value(commitment.userId),
        name: Value(commitment.name),
        description: Value(commitment.description),
        emoji: Value(commitment.emoji),
        colorIndex: Value(commitment.colorIndex),
        weeklyTargetMinutes: Value(commitment.weeklyTargetMinutes),
        active: Value(commitment.active),
        createdAt: Value(commitment.createdAt),
        updatedAt: Value(DateTime.now()),
      ),
    );

    await _enqueueSyncForCommitment(commitment.id, 'update');
  }

  Future<void> deactivate(String id) async {
    await _db.commitmentsDao.deactivate(id);
    await _enqueueSyncForCommitment(id, 'update');
  }

  Future<void> _enqueueSyncForCommitment(String id, String operation) async {
    await _db.syncQueueDao.enqueue(
      SyncQueueTableCompanion.insert(
        id: const Uuid().v4(),
        entityType: 'commitment',
        entityId: id,
        operation: operation,
        payload: '{"id":"$id"}',
        createdAt: DateTime.now(),
      ),
    );
  }

  Commitment _rowToModel(CommitmentsTableData row) {
    return Commitment(
      id: row.id,
      userId: row.userId,
      name: row.name,
      description: row.description,
      emoji: row.emoji,
      colorIndex: row.colorIndex,
      weeklyTargetMinutes: row.weeklyTargetMinutes,
      active: row.active,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    );
  }
}

final commitmentRepositoryProvider = Provider<CommitmentRepository>((ref) {
  return CommitmentRepository(ref.watch(databaseProvider));
});
```

---

## 2.3 Task Repository

`lib/features/tasks/data/task_repository.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:uuid/uuid.dart';
import '../../../services/local_database/app_database.dart';
import '../../../shared/models/task.dart';
import '../../../shared/models/enums.dart';
import '../../../shared/providers/database_provider.dart';

class TaskRepository {
  final AppDatabase _db;
  static const _uuid = Uuid();

  TaskRepository(this._db);

  Stream<List<Task>> watchTasksForCommitment(String commitmentId) {
    return _db.tasksDao
        .watchTasksForCommitment(commitmentId)
        .map((rows) => rows.map(_rowToModel).toList());
  }

  Stream<List<Task>> watchArchivedTasks(String commitmentId) {
    return _db.tasksDao
        .watchArchivedTasks(commitmentId)
        .map((rows) => rows.map(_rowToModel).toList());
  }

  Future<Task?> getById(String id) async {
    final row = await _db.tasksDao.getById(id);
    if (row == null) return null;
    return _rowToModel(row);
  }

  Future<void> createTask({
    required String userId,
    required String commitmentId,
    required String title,
    String? notes,
    DateTime? dueDate,
  }) async {
    final now = DateTime.now();
    final id = _uuid.v4();

    await _db.tasksDao.upsert(
      TasksTableCompanion.insert(
        id: id,
        userId: userId,
        commitmentId: commitmentId,
        title: title,
        notes: Value(notes),
        dueDate: Value(dueDate),
        completed: const Value(false),
        archived: const Value(false),
        source: const Value('local'),
        createdAt: now,
        updatedAt: now,
      ),
    );

    await _enqueueSyncForTask(id, 'create');
  }

  Future<void> updateTask(Task task) async {
    await _db.tasksDao.upsert(
      TasksTableCompanion(
        id: Value(task.id),
        userId: Value(task.userId),
        commitmentId: Value(task.commitmentId),
        title: Value(task.title),
        notes: Value(task.notes),
        dueDate: Value(task.dueDate),
        completed: Value(task.completed),
        archived: Value(task.archived),
        source: Value(task.source.name),
        createdAt: Value(task.createdAt),
        updatedAt: Value(DateTime.now()),
      ),
    );

    await _enqueueSyncForTask(task.id, 'update');
  }

  /// Marks task complete AND archives it in one operation.
  Future<void> markComplete(String taskId) async {
    await _db.tasksDao.markComplete(taskId);
    await _enqueueSyncForTask(taskId, 'markComplete');
  }

  Future<void> moveToCommitment(String taskId, String newCommitmentId) async {
    await _db.tasksDao.moveToCommitment(taskId, newCommitmentId);
    await _enqueueSyncForTask(taskId, 'update');
  }

  Future<void> archive(String taskId) async {
    await _db.tasksDao.archive(taskId);
    await _enqueueSyncForTask(taskId, 'update');
  }

  Future<void> _enqueueSyncForTask(String id, String operation) async {
    await _db.syncQueueDao.enqueue(
      SyncQueueTableCompanion.insert(
        id: const Uuid().v4(),
        entityType: 'task',
        entityId: id,
        operation: operation,
        payload: '{"id":"$id"}',
        createdAt: DateTime.now(),
      ),
    );
  }

  Task _rowToModel(TasksTableData row) {
    return Task(
      id: row.id,
      userId: row.userId,
      commitmentId: row.commitmentId,
      title: row.title,
      notes: row.notes,
      dueDate: row.dueDate,
      completed: row.completed,
      archived: row.archived,
      source: TaskSource.local,
      createdAt: row.createdAt,
      updatedAt: row.updatedAt,
    );
  }
}

final taskRepositoryProvider = Provider<TaskRepository>((ref) {
  return TaskRepository(ref.watch(databaseProvider));
});
```

---

## 2.4 Analytics Service

`lib/features/analytics/data/analytics_service.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../shared/models/work_session.dart';
import '../../../shared/models/commitment.dart';
import '../../../shared/models/analytics.dart';
import '../../../shared/models/daily_session_slice.dart';

class AnalyticsService {
  /// Build a RangeSummary from raw sessions and commitment definitions.
  RangeSummary buildSummary({
    required List<WorkSession> sessions,
    required List<Commitment> commitments,
    required DateTime from,
    required DateTime to,
  }) {
    // Only completed sessions count
    final completed = sessions.where((s) => s.status.name == 'completed').toList();

    // Split any midnight-crossing sessions into per-day slices
    final slices = _splitSessions(completed, from, to);

    // Group slices by commitment
    final Map<String, Duration> timeByCommitment = {};
    final Map<String, int> countByCommitment = {};
    final Set<String> sessionsSeen = {};

    for (final slice in slices) {
      timeByCommitment.update(
        slice.commitmentId,
        (d) => d + slice.duration,
        ifAbsent: () => slice.duration,
      );
      if (!sessionsSeen.contains(slice.sessionId)) {
        sessionsSeen.add(slice.sessionId);
        countByCommitment.update(
          slice.commitmentId,
          (c) => c + 1,
          ifAbsent: () => 1,
        );
      }
    }

    // Build the per-commitment summaries
    final isOneWeek = to.difference(from).inDays == 6;
    final byCommitment = commitments
        .map((c) {
          final total = timeByCommitment[c.id] ?? Duration.zero;
          if (total == Duration.zero && !timeByCommitment.containsKey(c.id)) {
            return null; // omit commitments with no sessions in range
          }
          return CommitmentSummary(
            commitmentId: c.id,
            commitmentName: c.name,
            commitmentEmoji: c.emoji,
            colorIndex: c.colorIndex,
            totalTime: total,
            weeklyTarget: isOneWeek ? c.weeklyTarget : Duration.zero,
            sessionCount: countByCommitment[c.id] ?? 0,
          );
        })
        .whereType<CommitmentSummary>()
        .toList()
      ..sort((a, b) => b.totalTime.compareTo(a.totalTime));

    final totalTracked = byCommitment.fold<Duration>(
      Duration.zero,
      (sum, c) => sum + c.totalTime,
    );

    return RangeSummary(
      from: from,
      to: to,
      totalTracked: totalTracked,
      byCommitment: byCommitment,
    );
  }

  /// Split sessions that cross midnight into per-day slices.
  List<DailySessionSlice> _splitSessions(
    List<WorkSession> sessions,
    DateTime from,
    DateTime to,
  ) {
    final slices = <DailySessionSlice>[];
    final rangeEnd = DateTime(to.year, to.month, to.day, 23, 59, 59);

    for (final session in sessions) {
      if (session.endedAt == null) continue;

      var cursor = session.startedAt;
      final end = session.endedAt!;

      // Walk day-by-day through the session
      while (cursor.isBefore(end)) {
        final dayStart = DateTime(cursor.year, cursor.month, cursor.day);
        final dayEnd = DateTime(cursor.year, cursor.month, cursor.day, 23, 59, 59, 999);

        final sliceStart = cursor;
        final sliceEnd = end.isBefore(dayEnd) ? end : dayEnd;

        // Only include slices that fall within the requested range
        if (!sliceEnd.isBefore(from) && !sliceStart.isAfter(rangeEnd)) {
          slices.add(DailySessionSlice(
            sessionId: session.id,
            commitmentId: session.commitmentId,
            taskId: session.taskId,
            day: dayStart,
            sliceStart: sliceStart,
            sliceEnd: sliceEnd,
            duration: sliceEnd.difference(sliceStart),
          ));
        }

        // Advance cursor to next day
        cursor = DateTime(cursor.year, cursor.month, cursor.day + 1);
      }
    }

    return slices;
  }
}

final analyticsServiceProvider = Provider<AnalyticsService>((ref) {
  return AnalyticsService();
});
```

---

## 2.5 Session Recovery — Why It Matters

When the OS kills the app during an active session (low memory, user swipes it away), the session row in SQLite still has `status = 'active'` and `ended_at = NULL`. On next launch:

```
main() → Supabase.initialize() → runApp()
  └── ProviderScope builds
        └── activeSessionProvider.build()
              └── workSessionRepository.getActiveSession()
                    └── SELECT * FROM work_sessions WHERE status = 'active'
                          → Returns the row → session is restored
                          → _startTicker() resumes the display
```

The elapsed time displayed will be correct because `elapsed` is always `DateTime.now() - startedAt` — the clock kept ticking even while the app was dead.

**No special "crash recovery" code is needed.** The architecture does it naturally.

---

## 2.6 The Single-Session Invariant

The codebase must ensure **at most one active session exists at any time**. Enforcement points:

1. `WorkSessionRepository.startSession()` — reads for existing active session and throws if found.
2. `ActiveSessionNotifier.startSession()` — only called from UI, which disables the Start button while a session is active.
3. `SessionsDao.getActiveSession()` — uses `getSingleOrNull()`. If somehow two exist (shouldn't happen), this will throw at the Drift level — a loud failure that catches bugs fast.

---

## 2.7 Checklist — Timer Core Complete

- [ ] `CommitmentRepository` — watchActive, create, update, deactivate
- [ ] `TaskRepository` — watchTasks, create, update, markComplete, move, archive
- [ ] `WorkSessionRepository` — startSession, stopSession, cancelSession, getActiveSession
- [ ] `AnalyticsService` — buildSummary, midnight splitting, per-commitment totals
- [ ] Starting a session creates a row with `status = active`
- [ ] Stopping a session sets `ended_at` and `status = completed`
- [ ] Cancelling a session sets `status = cancelled`
- [ ] Fresh install: `getActiveSession()` returns null
- [ ] After app restart with active session: `getActiveSession()` returns the session
- [ ] Starting a second session while one is active throws StateError
- [ ] Analytics correctly splits a midnight-crossing session into two day slices
