# Phase 2 — Timer Core & Repositories

This is the most critical phase. Get this right before touching UI.

---

## 2.1 The Timer Mental Model

```
START pressed
     │
     ▼
WorkSession created in SQLite
  started_at = DateTime.now()
  ended_at   = null
  status     = active
     │
     ▼
Phone locked / app backgrounded — nothing happens in Dart
SQLite record is safe
     │
     ▼
User reopens app
     │
     ▼
SessionsDao.getActiveSession() finds the row
     │
     ▼
Timer display = DateTime.now() - started_at
     │
     ▼
STOP pressed
     │
     ▼
ended_at = DateTime.now()
status   = completed
Duration = ended_at - started_at   ← always computed here
```

The Dart `Timer` widget is only used to **refresh the display every second**.
It does not store elapsed time. It does not matter if it stops.

---

## 2.2 Work Session Repository

`lib/features/timer/data/work_session_repository.dart`:

```dart
import 'dart:convert';
import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';
import '../../../services/local_database/app_database.dart';
import '../../../shared/models/enums.dart';
import '../../../shared/models/work_session.dart';
import '../../../shared/providers/database_provider.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class WorkSessionRepository {
  final AppDatabase _db;
  static const _uuid = Uuid();

  WorkSessionRepository(this._db);

  // ── Read ───────────────────────────────────────────────────────────────────

  Future<WorkSession?> getActiveSession() async {
    final row = await _db.sessionsDao.getActiveSession();
    return row == null ? null : _fromRow(row);
  }

  Future<List<WorkSession>> getSessionsInRange(
    DateTime from,
    DateTime to,
  ) async {
    final rows = await _db.sessionsDao.getSessionsInRange(from, to);
    return rows.map(_fromRow).toList();
  }

  Future<List<WorkSession>> getSessionsForDay(DateTime day) async {
    final rows = await _db.sessionsDao.getSessionsForDay(day);
    return rows.map(_fromRow).toList();
  }

  // ── Write ──────────────────────────────────────────────────────────────────

  Future<WorkSession> startSession({
    required String userId,
    required String commitmentId,
    String? taskId,
  }) async {
    // Invariant: only one active session allowed.
    // Cancel any existing active session first (safety net).
    final existing = await _db.sessionsDao.getActiveSession();
    if (existing != null) {
      await _db.sessionsDao.stopSession(existing.id, DateTime.now());
    }

    final now = DateTime.now();
    final id = _uuid.v4();

    final companion = WorkSessionsTableCompanion.insert(
      id: id,
      userId: userId,
      commitmentId: commitmentId,
      taskId: Value(taskId),
      startedAt: now,
      endedAt: const Value(null),
      status: 'active',
      syncStatus: 'pending',
      createdAt: now,
      updatedAt: now,
    );

    await _db.sessionsDao.upsert(companion);

    // Enqueue for cloud sync
    await _enqueueSyncCreate(id, userId, commitmentId, taskId, now);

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

  Future<WorkSession> stopSession(String sessionId) async {
    final endedAt = DateTime.now();
    await _db.sessionsDao.stopSession(sessionId, endedAt);

    final row = await _db.sessionsDao.getById(sessionId);
    return _fromRow(row!);
  }

  Future<void> updateSessionNotes(String sessionId, String notes) async {
    await _db.sessionsDao.updateNotes(sessionId, notes);
  }

  Future<void> cancelSession(String sessionId) async {
    await _db.sessionsDao.cancelSession(sessionId);
  }

  // ── Sync Helpers ──────────────────────────────────────────────────────────

  Future<void> _enqueueSyncCreate(
    String sessionId,
    String userId,
    String commitmentId,
    String? taskId,
    DateTime startedAt,
  ) async {
    final payload = jsonEncode({
      'id': sessionId,
      'user_id': userId,
      'commitment_id': commitmentId,
      'task_id': taskId,
      'started_at': startedAt.toIso8601String(),
    });

    await _db.syncQueueDao.enqueue(
      SyncQueueTableCompanion.insert(
        id: const Uuid().v4(),
        entityType: 'work_session',
        entityId: sessionId,
        operation: 'create',
        payload: payload,
        createdAt: DateTime.now(),
      ),
    );
  }

  // ── Mappers ───────────────────────────────────────────────────────────────

  WorkSession _fromRow(WorkSessionsTableData row) {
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

  SessionStatus _parseStatus(String s) => switch (s) {
        'active' => SessionStatus.active,
        'cancelled' => SessionStatus.cancelled,
        _ => SessionStatus.completed,
      };

  SyncStatus _parseSyncStatus(String s) => switch (s) {
        'syncing' => SyncStatus.syncing,
        'synced' => SyncStatus.synced,
        'failed' => SyncStatus.failed,
        _ => SyncStatus.pending,
      };
}

final workSessionRepositoryProvider = Provider<WorkSessionRepository>((ref) {
  return WorkSessionRepository(ref.watch(databaseProvider));
});
```

---

## 2.3 Commitment Repository

`lib/features/commitments/data/commitment_repository.dart`:

```dart
import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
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
        .map((rows) => rows.map(_fromRow).toList());
  }

  Future<Commitment?> getById(String id) async {
    final row = await _db.commitmentsDao.getById(id);
    return row == null ? null : _fromRow(row);
  }

  Future<Commitment> createCommitment({
    required String userId,
    required String name,
    String? description,
    required String emoji,
    required int colorIndex,
    required int weeklyTargetMinutes,
  }) async {
    final now = DateTime.now();
    final id = _uuid.v4();

    final companion = CommitmentsTableCompanion.insert(
      id: id,
      userId: userId,
      name: name,
      description: Value(description),
      emoji: Value(emoji),
      colorIndex: Value(colorIndex),
      weeklyTargetMinutes: Value(weeklyTargetMinutes),
      createdAt: now,
      updatedAt: now,
    );

    await _db.commitmentsDao.upsert(companion);
    return _fromRow((await _db.commitmentsDao.getById(id))!);
  }

  Future<void> updateCommitment(Commitment commitment) async {
    final companion = CommitmentsTableCompanion(
      id: Value(commitment.id),
      name: Value(commitment.name),
      description: Value(commitment.description),
      emoji: Value(commitment.emoji),
      colorIndex: Value(commitment.colorIndex),
      weeklyTargetMinutes: Value(commitment.weeklyTargetMinutes),
      active: Value(commitment.active),
      updatedAt: Value(DateTime.now()),
    );
    await _db.commitmentsDao.upsert(companion);
  }

  Future<void> deactivate(String id) async {
    await _db.commitmentsDao.deactivate(id);
  }

  Commitment _fromRow(CommitmentsTableData row) {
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

## 2.4 Task Repository

`lib/features/tasks/data/task_repository.dart`:

```dart
import 'package:drift/drift.dart';
import 'package:uuid/uuid.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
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
        .map((rows) => rows.map(_fromRow).toList());
  }

  Stream<List<Task>> watchArchivedTasks(String commitmentId) {
    return _db.tasksDao
        .watchArchivedTasks(commitmentId)
        .map((rows) => rows.map(_fromRow).toList());
  }

  Future<Task> createTask({
    required String userId,
    required String commitmentId,
    required String title,
    String? notes,
    DateTime? dueDate,
  }) async {
    final now = DateTime.now();
    final id = _uuid.v4();

    final companion = TasksTableCompanion.insert(
      id: id,
      userId: userId,
      commitmentId: commitmentId,
      title: title,
      notes: Value(notes),
      dueDate: Value(dueDate),
      createdAt: now,
      updatedAt: now,
    );

    await _db.tasksDao.upsert(companion);
    return _fromRow((await _db.tasksDao.getById(id))!);
  }

  Future<void> updateTask(Task task) async {
    final companion = TasksTableCompanion(
      id: Value(task.id),
      commitmentId: Value(task.commitmentId),
      title: Value(task.title),
      notes: Value(task.notes),
      dueDate: Value(task.dueDate),
      updatedAt: Value(DateTime.now()),
    );
    await _db.tasksDao.upsert(companion);
  }

  Future<void> markComplete(String taskId) async {
    await _db.tasksDao.markComplete(taskId);
  }

  Future<void> moveToCommitment(String taskId, String commitmentId) async {
    await _db.tasksDao.moveToCommitment(taskId, commitmentId);
  }

  Future<void> archive(String taskId) async {
    await _db.tasksDao.archive(taskId);
  }

  Task _fromRow(TasksTableData row) {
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

## 2.5 Analytics Service

`lib/features/analytics/data/analytics_service.dart`:

```dart
import '../../../shared/models/analytics.dart';
import '../../../shared/models/daily_session_slice.dart';
import '../../../shared/models/work_session.dart';
import '../../../shared/models/commitment.dart';
import '../../../core/extensions/datetime_extensions.dart';

class AnalyticsService {

  /// Split a session across day boundaries.
  /// A 23:30–01:30 session → slice 1 (30m, day 1) + slice 2 (90m, day 2)
  List<DailySessionSlice> splitSessionAcrossDays(WorkSession session) {
    assert(session.endedAt != null, 'Cannot split an active session');

    final slices = <DailySessionSlice>[];
    var cursor = session.startedAt;
    final end = session.endedAt!;

    while (cursor.isBefore(end)) {
      final dayEnd = DateTime(
        cursor.year,
        cursor.month,
        cursor.day,
        23, 59, 59, 999,
      );
      final sliceEnd = dayEnd.isBefore(end) ? dayEnd : end;

      slices.add(DailySessionSlice(
        sessionId: session.id,
        commitmentId: session.commitmentId,
        taskId: session.taskId,
        day: cursor.dateOnly,
        sliceStart: cursor,
        sliceEnd: sliceEnd,
        duration: sliceEnd.difference(cursor),
      ));

      cursor = DateTime(
        cursor.year, cursor.month, cursor.day + 1, 0, 0, 0,
      );
    }

    return slices;
  }

  /// All slices for a list of sessions within a date range
  List<DailySessionSlice> getSlicesForRange(
    List<WorkSession> sessions,
    DateTime from,
    DateTime to,
  ) {
    final rangeStart = from.dateOnly;
    final rangeEnd = DateTime(to.year, to.month, to.day, 23, 59, 59);

    return sessions
        .expand(splitSessionAcrossDays)
        .where((s) =>
            !s.day.isBefore(rangeStart) &&
            !s.day.isAfter(rangeEnd))
        .toList();
  }

  /// Build a RangeSummary from sessions + commitments
  RangeSummary buildSummary({
    required List<WorkSession> sessions,
    required List<Commitment> commitments,
    required DateTime from,
    required DateTime to,
  }) {
    final slices = getSlicesForRange(sessions, from, to);
    final isOneWeek = to.difference(from).inDays <= 7;

    // Group duration by commitment
    final Map<String, Duration> durationMap = {};
    final Map<String, int> sessionCountMap = {};

    for (final slice in slices) {
      durationMap[slice.commitmentId] =
          (durationMap[slice.commitmentId] ?? Duration.zero) + slice.duration;
      sessionCountMap[slice.commitmentId] =
          (sessionCountMap[slice.commitmentId] ?? 0) + 1;
    }

    final summaries = commitments.map((c) {
      return CommitmentSummary(
        commitmentId: c.id,
        commitmentName: c.name,
        commitmentEmoji: c.emoji,
        colorIndex: c.colorIndex,
        totalTime: durationMap[c.id] ?? Duration.zero,
        weeklyTarget: isOneWeek ? c.weeklyTarget : Duration.zero,
        sessionCount: sessionCountMap[c.id] ?? 0,
      );
    }).toList();

    // Sort by most time spent
    summaries.sort((a, b) => b.totalTime.compareTo(a.totalTime));

    final totalTracked = summaries.fold(
      Duration.zero,
      (acc, s) => acc + s.totalTime,
    );

    return RangeSummary(
      from: from,
      to: to,
      totalTracked: totalTracked,
      byCommitment: summaries,
    );
  }
}

import 'package:flutter_riverpod/flutter_riverpod.dart';

final analyticsServiceProvider = Provider<AnalyticsService>((ref) {
  return AnalyticsService();
});
```

---

## 2.6 Checklist — Timer Core Complete

- [ ] `WorkSessionRepository.startSession()` inserts row into SQLite
- [ ] `getActiveSession()` returns that row after app restart
- [ ] `stopSession()` sets `ended_at`, computes nothing (just stores timestamp)
- [ ] `WorkSession.duration` getter returns correct value from timestamps
- [ ] `WorkSession.elapsed` getter returns live value
- [ ] `AnalyticsService.splitSessionAcrossDays()` correctly handles midnight crossing
- [ ] A session started at 23:30 and stopped at 01:30 the next day:
  - Day 1 slice = 30 minutes
  - Day 2 slice = 90 minutes
- [ ] `CommitmentRepository` and `TaskRepository` CRUD works
- [ ] All repositories tested with real SQLite on device
