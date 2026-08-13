# Phase 1 — Domain Models

These are pure Dart classes. No Flutter, no database imports.
They live in `lib/shared/models/`.

---

## Enums

`lib/shared/models/enums.dart`:

```dart
enum SessionStatus { active, completed, cancelled }

enum SyncStatus { pending, syncing, synced, failed }

enum TaskSource { local }
// microsoft_todo can be added later as: microsoftTodo

// For the sync queue
enum SyncOperation { create, update, delete, markComplete }

enum SyncEntityType { commitment, task, workSession }
```

---

## Commitment

`lib/shared/models/commitment.dart`:

```dart
import 'package:flutter/material.dart';

class Commitment {
  final String id;           // Client-generated UUID
  final String userId;
  final String name;
  final String? description;
  final String emoji;        // e.g. "🚀"
  final int colorIndex;      // Index into AppTheme.commitmentColors
  final int weeklyTargetMinutes;
  final bool active;
  final DateTime createdAt;
  final DateTime updatedAt;

  const Commitment({
    required this.id,
    required this.userId,
    required this.name,
    this.description,
    required this.emoji,
    required this.colorIndex,
    required this.weeklyTargetMinutes,
    required this.active,
    required this.createdAt,
    required this.updatedAt,
  });

  Commitment copyWith({
    String? name,
    String? description,
    String? emoji,
    int? colorIndex,
    int? weeklyTargetMinutes,
    bool? active,
    DateTime? updatedAt,
  }) {
    return Commitment(
      id: id,
      userId: userId,
      name: name ?? this.name,
      description: description ?? this.description,
      emoji: emoji ?? this.emoji,
      colorIndex: colorIndex ?? this.colorIndex,
      weeklyTargetMinutes: weeklyTargetMinutes ?? this.weeklyTargetMinutes,
      active: active ?? this.active,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }

  // Weekly target as Duration
  Duration get weeklyTarget => Duration(minutes: weeklyTargetMinutes);
}
```

---

## Task

`lib/shared/models/task.dart`:

```dart
class Task {
  final String id;           // Client-generated UUID
  final String userId;
  final String commitmentId;
  final String title;
  final String? notes;
  final DateTime? dueDate;
  final bool completed;
  final bool archived;       // Completed tasks are archived, never deleted
  final TaskSource source;
  final DateTime createdAt;
  final DateTime updatedAt;

  const Task({
    required this.id,
    required this.userId,
    required this.commitmentId,
    required this.title,
    this.notes,
    this.dueDate,
    required this.completed,
    required this.archived,
    required this.source,
    required this.createdAt,
    required this.updatedAt,
  });

  Task copyWith({
    String? commitmentId,   // Allows moving task between commitments
    String? title,
    String? notes,
    DateTime? dueDate,
    bool? completed,
    bool? archived,
    DateTime? updatedAt,
  }) {
    return Task(
      id: id,
      userId: userId,
      commitmentId: commitmentId ?? this.commitmentId,
      title: title ?? this.title,
      notes: notes ?? this.notes,
      dueDate: dueDate ?? this.dueDate,
      completed: completed ?? this.completed,
      archived: archived ?? this.archived,
      source: source,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }
}
```

---

## WorkSession

`lib/shared/models/work_session.dart`:

```dart
class WorkSession {
  final String id;            // Client-generated UUID
  final String userId;
  final String commitmentId;
  final String? taskId;       // Optional — session may not be tied to a task
  final DateTime startedAt;
  final DateTime? endedAt;    // null while ACTIVE
  final SessionStatus status;
  final SyncStatus syncStatus;
  final String? notes;
  final DateTime createdAt;
  final DateTime updatedAt;

  const WorkSession({
    required this.id,
    required this.userId,
    required this.commitmentId,
    this.taskId,
    required this.startedAt,
    this.endedAt,
    required this.status,
    required this.syncStatus,
    this.notes,
    required this.createdAt,
    required this.updatedAt,
  });

  // Duration is ALWAYS computed — never stored
  Duration? get duration {
    if (endedAt == null) return null;
    return endedAt!.difference(startedAt);
  }

  // For live display of an active timer
  Duration get elapsed => DateTime.now().difference(startedAt);

  bool get isActive => status == SessionStatus.active;

  WorkSession copyWith({
    DateTime? endedAt,
    SessionStatus? status,
    SyncStatus? syncStatus,
    String? notes,
    DateTime? updatedAt,
  }) {
    return WorkSession(
      id: id,
      userId: userId,
      commitmentId: commitmentId,
      taskId: taskId,
      startedAt: startedAt,
      endedAt: endedAt ?? this.endedAt,
      status: status ?? this.status,
      syncStatus: syncStatus ?? this.syncStatus,
      notes: notes ?? this.notes,
      createdAt: createdAt,
      updatedAt: updatedAt ?? this.updatedAt,
    );
  }
}
```

---

## DailySessionSlice

Used when splitting midnight-crossing sessions for analytics display.

`lib/shared/models/daily_session_slice.dart`:

```dart
/// Represents a session's contribution to a single calendar day.
/// A session crossing midnight produces two slices — one per day.
class DailySessionSlice {
  final String sessionId;
  final String commitmentId;
  final String? taskId;
  final DateTime day;          // The calendar day (date only, time zeroed)
  final DateTime sliceStart;   // Actual start within this day
  final DateTime sliceEnd;     // Actual end within this day
  final Duration duration;

  const DailySessionSlice({
    required this.sessionId,
    required this.commitmentId,
    this.taskId,
    required this.day,
    required this.sliceStart,
    required this.sliceEnd,
    required this.duration,
  });
}
```

---

## SyncQueueItem

`lib/shared/models/sync_queue_item.dart`:

```dart
class SyncQueueItem {
  final String id;
  final SyncEntityType entityType;
  final String entityId;
  final SyncOperation operation;
  final Map<String, dynamic> payload;
  final DateTime createdAt;
  final int retryCount;
  final SyncStatus status;
  final String? lastError;

  const SyncQueueItem({
    required this.id,
    required this.entityType,
    required this.entityId,
    required this.operation,
    required this.payload,
    required this.createdAt,
    required this.retryCount,
    required this.status,
    this.lastError,
  });
}
```

---

## Analytics Models

`lib/shared/models/analytics.dart`:

```dart
/// Summary for one commitment over a time range
class CommitmentSummary {
  final String commitmentId;
  final String commitmentName;
  final String commitmentEmoji;
  final int colorIndex;
  final Duration totalTime;
  final Duration weeklyTarget;   // 0 if no range is exactly one week
  final int sessionCount;

  const CommitmentSummary({
    required this.commitmentId,
    required this.commitmentName,
    required this.commitmentEmoji,
    required this.colorIndex,
    required this.totalTime,
    required this.weeklyTarget,
    required this.sessionCount,
  });

  double get targetPercentage {
    if (weeklyTarget.inSeconds == 0) return 0;
    return totalTime.inSeconds / weeklyTarget.inSeconds;
  }

  Duration get targetDifference => totalTime - weeklyTarget;
}

/// Full summary for a date range
class RangeSummary {
  final DateTime from;
  final DateTime to;
  final Duration totalTracked;
  final List<CommitmentSummary> byCommitment;

  const RangeSummary({
    required this.from,
    required this.to,
    required this.totalTracked,
    required this.byCommitment,
  });
}
```

---

## Extensions

`lib/core/extensions/duration_extensions.dart`:

```dart
extension DurationFormatting on Duration {
  /// "2h 41m"
  String toHoursMinutes() {
    final h = inHours;
    final m = inMinutes.remainder(60);
    if (h == 0) return '${m}m';
    if (m == 0) return '${h}h';
    return '${h}h ${m}m';
  }

  /// "02:41:18"
  String toTimerDisplay() {
    final h = inHours.toString().padLeft(2, '0');
    final m = inMinutes.remainder(60).toString().padLeft(2, '0');
    final s = inSeconds.remainder(60).toString().padLeft(2, '0');
    return '$h:$m:$s';
  }
}
```

`lib/core/extensions/datetime_extensions.dart`:

```dart
extension DateTimeUtils on DateTime {
  /// Strip time component — returns midnight on that date
  DateTime get dateOnly => DateTime(year, month, day);

  bool isSameDay(DateTime other) =>
      year == other.year && month == other.month && day == other.day;

  /// Monday of the week containing this date
  DateTime get startOfWeek {
    final daysFromMonday = weekday - 1;
    return subtract(Duration(days: daysFromMonday)).dateOnly;
  }

  DateTime get endOfWeek => startOfWeek.add(const Duration(days: 6));
}
```

`lib/core/utils/time_formatter.dart`:

```dart
import 'package:intl/intl.dart';

class TimeFormatter {
  static final _dayFormat = DateFormat('EEE, d MMM');
  static final _timeFormat = DateFormat('h:mm a');
  static final _dateShort = DateFormat('d MMM');

  static String formatDay(DateTime dt) => _dayFormat.format(dt);
  static String formatTime(DateTime dt) => _timeFormat.format(dt);
  static String formatShort(DateTime dt) => _dateShort.format(dt);

  static String formatDateRange(DateTime from, DateTime to) {
    if (from.isSameDay(to)) return formatDay(from);
    return '${formatShort(from)} – ${formatShort(to)}';
  }
}
```

---

## Checklist — Domain Models Complete

- [ ] All enums defined
- [ ] `Commitment` model with `copyWith`
- [ ] `Task` model with archive support and `copyWith`
- [ ] `WorkSession` model — duration computed, never stored
- [ ] `DailySessionSlice` for midnight-crossing splits
- [ ] `SyncQueueItem` model
- [ ] `CommitmentSummary` and `RangeSummary` analytics models
- [ ] Duration and DateTime extensions
- [ ] TimeFormatter utility
