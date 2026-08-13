# Phase 5 — Testing

Tests live in `test/`. Mirror the `lib/` structure exactly.

---

## 17.1 Test Dependencies

Add to `pubspec.yaml` under `dev_dependencies`:

```yaml
dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.0
  build_runner: ^2.4.9
  drift_dev: ^2.18.0
  riverpod_generator: ^2.4.0
  mocktail: ^1.0.4
  fake_async: ^1.3.1
```

Run `flutter pub get` after adding.

---

## 17.2 In-Memory Database for Tests

All repository tests use an in-memory Drift database instead of the real SQLite file. Create a shared test helper:

`test/helpers/test_database.dart`:

```dart
import 'package:drift/native.dart';
import 'package:personal_time_os/services/local_database/app_database.dart';

/// Returns a fresh in-memory AppDatabase for testing.
/// It is isolated — no file on disk — and discarded after each test.
AppDatabase openTestDatabase() {
  return AppDatabase.forTesting(NativeDatabase.memory());
}
```

`lib/services/local_database/app_database.dart` — add a named constructor:

```dart
// Add below the default constructor:
AppDatabase.forTesting(QueryExecutor executor) : super(executor);
```

---

## 17.3 Domain Model Tests

`test/shared/models/work_session_test.dart`:

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_time_os/shared/models/work_session.dart';
import 'package:personal_time_os/shared/models/enums.dart';

void main() {
  group('WorkSession', () {
    final baseSession = WorkSession(
      id: 'test-id',
      userId: 'user-1',
      commitmentId: 'commitment-1',
      startedAt: DateTime(2024, 6, 1, 10, 0, 0),
      status: SessionStatus.active,
      syncStatus: SyncStatus.pending,
      createdAt: DateTime(2024, 6, 1, 10, 0, 0),
      updatedAt: DateTime(2024, 6, 1, 10, 0, 0),
    );

    test('duration is null while session is active', () {
      expect(baseSession.duration, isNull);
    });

    test('duration is computed from timestamps when ended', () {
      final ended = baseSession.copyWith(
        endedAt: DateTime(2024, 6, 1, 12, 30, 0),
        status: SessionStatus.completed,
      );
      expect(ended.duration, const Duration(hours: 2, minutes: 30));
    });

    test('elapsed is always DateTime.now() - startedAt for active session', () {
      // We can't perfectly test wall-clock time, but we can assert it's positive
      expect(baseSession.elapsed.inSeconds, greaterThanOrEqualTo(0));
    });

    test('isActive returns true only for active status', () {
      expect(baseSession.isActive, isTrue);
      final completed = baseSession.copyWith(status: SessionStatus.completed);
      expect(completed.isActive, isFalse);
    });

    test('copyWith preserves fields not specified', () {
      final updated = baseSession.copyWith(
        endedAt: DateTime(2024, 6, 1, 11, 0),
      );
      expect(updated.id, baseSession.id);
      expect(updated.commitmentId, baseSession.commitmentId);
    });
  });
}
```

`test/shared/models/analytics_test.dart`:

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_time_os/shared/models/analytics.dart';

void main() {
  group('CommitmentSummary', () {
    test('targetPercentage returns 0 when weeklyTarget is zero', () {
      final summary = CommitmentSummary(
        commitmentId: 'c1',
        commitmentName: 'TARSR',
        commitmentEmoji: '🚀',
        colorIndex: 0,
        totalTime: const Duration(hours: 5),
        weeklyTarget: Duration.zero,
        sessionCount: 3,
      );
      expect(summary.targetPercentage, 0.0);
    });

    test('targetPercentage is correct when target is set', () {
      final summary = CommitmentSummary(
        commitmentId: 'c1',
        commitmentName: 'College',
        commitmentEmoji: '🎓',
        colorIndex: 1,
        totalTime: const Duration(hours: 7, minutes: 30),
        weeklyTarget: const Duration(hours: 10),
        sessionCount: 5,
      );
      expect(summary.targetPercentage, closeTo(0.75, 0.001));
    });

    test('targetDifference is negative when short of target', () {
      final summary = CommitmentSummary(
        commitmentId: 'c1',
        commitmentName: 'College',
        commitmentEmoji: '🎓',
        colorIndex: 1,
        totalTime: const Duration(hours: 4),
        weeklyTarget: const Duration(hours: 10),
        sessionCount: 2,
      );
      expect(summary.targetDifference.isNegative, isTrue);
      expect(summary.targetDifference, const Duration(hours: -6));
    });
  });
}
```

---

## 17.4 Extension Tests

`test/core/extensions/duration_extensions_test.dart`:

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_time_os/core/extensions/duration_extensions.dart';

void main() {
  group('DurationFormatting.toHoursMinutes', () {
    test('zero duration', () {
      expect(Duration.zero.toHoursMinutes(), '0m');
    });

    test('minutes only', () {
      expect(const Duration(minutes: 45).toHoursMinutes(), '45m');
    });

    test('hours only', () {
      expect(const Duration(hours: 3).toHoursMinutes(), '3h');
    });

    test('hours and minutes', () {
      expect(const Duration(hours: 2, minutes: 41).toHoursMinutes(), '2h 41m');
    });
  });

  group('DurationFormatting.toTimerDisplay', () {
    test('zero duration shows 00:00:00', () {
      expect(Duration.zero.toTimerDisplay(), '00:00:00');
    });

    test('formats correctly with padding', () {
      expect(
        const Duration(hours: 1, minutes: 5, seconds: 3).toTimerDisplay(),
        '01:05:03',
      );
    });

    test('hours greater than 9 are not padded to more than 2 digits', () {
      expect(
        const Duration(hours: 12, minutes: 0, seconds: 0).toTimerDisplay(),
        '12:00:00',
      );
    });
  });
}
```

`test/core/extensions/datetime_extensions_test.dart`:

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_time_os/core/extensions/datetime_extensions.dart';

void main() {
  group('DateTimeUtils', () {
    test('dateOnly strips time', () {
      final dt = DateTime(2024, 6, 15, 14, 30, 45);
      expect(dt.dateOnly, DateTime(2024, 6, 15));
    });

    test('isSameDay returns true for same date', () {
      final a = DateTime(2024, 6, 15, 8, 0);
      final b = DateTime(2024, 6, 15, 23, 59);
      expect(a.isSameDay(b), isTrue);
    });

    test('isSameDay returns false for different dates', () {
      final a = DateTime(2024, 6, 15);
      final b = DateTime(2024, 6, 16);
      expect(a.isSameDay(b), isFalse);
    });

    test('startOfWeek returns Monday', () {
      // Wednesday, 19 June 2024
      final wednesday = DateTime(2024, 6, 19);
      final monday = DateTime(2024, 6, 17);
      expect(wednesday.startOfWeek, monday);
    });

    test('startOfWeek when already Monday returns same day', () {
      final monday = DateTime(2024, 6, 17);
      expect(monday.startOfWeek, monday);
    });

    test('endOfWeek returns Sunday', () {
      final monday = DateTime(2024, 6, 17);
      final sunday = DateTime(2024, 6, 23);
      expect(monday.endOfWeek, sunday);
    });
  });
}
```

---

## 17.5 Analytics Service Tests

`test/features/analytics/analytics_service_test.dart`:

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_time_os/features/analytics/data/analytics_service.dart';
import 'package:personal_time_os/shared/models/work_session.dart';
import 'package:personal_time_os/shared/models/commitment.dart';
import 'package:personal_time_os/shared/models/enums.dart';

void main() {
  late AnalyticsService service;

  setUp(() {
    service = AnalyticsService();
  });

  // Helpers
  Commitment makeCommitment(String id, {int weeklyTargetMinutes = 0}) {
    return Commitment(
      id: id,
      userId: 'u1',
      name: 'Test $id',
      emoji: '📌',
      colorIndex: 0,
      weeklyTargetMinutes: weeklyTargetMinutes,
      active: true,
      createdAt: DateTime(2024),
      updatedAt: DateTime(2024),
    );
  }

  WorkSession makeSession({
    required String commitmentId,
    required DateTime start,
    required DateTime end,
  }) {
    return WorkSession(
      id: 'session-${start.millisecondsSinceEpoch}',
      userId: 'u1',
      commitmentId: commitmentId,
      startedAt: start,
      endedAt: end,
      status: SessionStatus.completed,
      syncStatus: SyncStatus.synced,
      createdAt: start,
      updatedAt: end,
    );
  }

  group('AnalyticsService.buildSummary', () {
    test('empty sessions returns zero totals', () {
      final summary = service.buildSummary(
        sessions: [],
        commitments: [makeCommitment('c1')],
        from: DateTime(2024, 6, 17),
        to: DateTime(2024, 6, 23),
      );
      expect(summary.totalTracked, Duration.zero);
      expect(summary.byCommitment, isEmpty);
    });

    test('single session totals correctly', () {
      final session = makeSession(
        commitmentId: 'c1',
        start: DateTime(2024, 6, 17, 9, 0),
        end: DateTime(2024, 6, 17, 11, 30),
      );
      final summary = service.buildSummary(
        sessions: [session],
        commitments: [makeCommitment('c1')],
        from: DateTime(2024, 6, 17),
        to: DateTime(2024, 6, 23),
      );

      expect(summary.totalTracked, const Duration(hours: 2, minutes: 30));
      expect(summary.byCommitment.length, 1);
      expect(summary.byCommitment.first.totalTime,
          const Duration(hours: 2, minutes: 30));
    });

    test('midnight-crossing session is split correctly', () {
      // Session starts at 23:00 and ends at 01:00 next day
      final session = makeSession(
        commitmentId: 'c1',
        start: DateTime(2024, 6, 17, 23, 0),
        end: DateTime(2024, 6, 18, 1, 0),
      );

      final summaryDay1 = service.buildSummary(
        sessions: [session],
        commitments: [makeCommitment('c1')],
        from: DateTime(2024, 6, 17),
        to: DateTime(2024, 6, 17),
      );

      final summaryDay2 = service.buildSummary(
        sessions: [session],
        commitments: [makeCommitment('c1')],
        from: DateTime(2024, 6, 18),
        to: DateTime(2024, 6, 18),
      );

      // Day 1 gets 1 hour (23:00 → midnight)
      expect(summaryDay1.totalTracked.inMinutes, closeTo(60, 1));

      // Day 2 gets 1 hour (midnight → 01:00)
      expect(summaryDay2.totalTracked.inMinutes, closeTo(60, 1));
    });

    test('sessions from multiple commitments are grouped separately', () {
      final sessions = [
        makeSession(
          commitmentId: 'c1',
          start: DateTime(2024, 6, 17, 9, 0),
          end: DateTime(2024, 6, 17, 11, 0),
        ),
        makeSession(
          commitmentId: 'c2',
          start: DateTime(2024, 6, 17, 13, 0),
          end: DateTime(2024, 6, 17, 14, 30),
        ),
      ];

      final summary = service.buildSummary(
        sessions: sessions,
        commitments: [makeCommitment('c1'), makeCommitment('c2')],
        from: DateTime(2024, 6, 17),
        to: DateTime(2024, 6, 23),
      );

      expect(summary.byCommitment.length, 2);
      expect(summary.totalTracked,
          const Duration(hours: 3, minutes: 30));
    });

    test('cancelled sessions are excluded from totals', () {
      final cancelled = WorkSession(
        id: 'cancelled-1',
        userId: 'u1',
        commitmentId: 'c1',
        startedAt: DateTime(2024, 6, 17, 9, 0),
        endedAt: DateTime(2024, 6, 17, 10, 0),
        status: SessionStatus.cancelled,
        syncStatus: SyncStatus.synced,
        createdAt: DateTime(2024, 6, 17),
        updatedAt: DateTime(2024, 6, 17),
      );

      final summary = service.buildSummary(
        sessions: [cancelled],
        commitments: [makeCommitment('c1')],
        from: DateTime(2024, 6, 17),
        to: DateTime(2024, 6, 17),
      );

      expect(summary.totalTracked, Duration.zero);
    });

    test('weekly target percentage appears when range is exactly one week', () {
      final session = makeSession(
        commitmentId: 'c1',
        start: DateTime(2024, 6, 17, 9, 0),
        end: DateTime(2024, 6, 17, 15, 0), // 6 hours
      );
      final commitment = makeCommitment('c1', weeklyTargetMinutes: 600); // 10h

      final summary = service.buildSummary(
        sessions: [session],
        commitments: [commitment],
        from: DateTime(2024, 6, 17), // Monday
        to: DateTime(2024, 6, 23),   // Sunday — exactly 6 days difference
      );

      expect(summary.byCommitment.first.weeklyTarget,
          const Duration(hours: 10));
      expect(summary.byCommitment.first.targetPercentage, closeTo(0.6, 0.01));
    });
  });
}
```

---

## 17.6 Repository Tests

`test/features/timer/work_session_repository_test.dart`:

```dart
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_time_os/features/timer/data/work_session_repository.dart';
import 'package:personal_time_os/shared/models/enums.dart';
import '../../helpers/test_database.dart';

void main() {
  late WorkSessionRepository repo;

  setUp(() async {
    final db = openTestDatabase();
    repo = WorkSessionRepository(db);
  });

  group('WorkSessionRepository', () {
    test('getActiveSession returns null on fresh database', () async {
      final session = await repo.getActiveSession();
      expect(session, isNull);
    });

    test('startSession creates an active session', () async {
      await repo.startSession(
        userId: 'user-1',
        commitmentId: 'commitment-1',
      );

      final session = await repo.getActiveSession();
      expect(session, isNotNull);
      expect(session!.status, SessionStatus.active);
      expect(session.endedAt, isNull);
    });

    test('stopSession marks session as completed', () async {
      final started = await repo.startSession(
        userId: 'user-1',
        commitmentId: 'commitment-1',
      );

      await repo.stopSession(started.id);

      final active = await repo.getActiveSession();
      expect(active, isNull); // no more active sessions
    });

    test('startSession throws if a session is already active', () async {
      await repo.startSession(
        userId: 'user-1',
        commitmentId: 'commitment-1',
      );

      expect(
        () => repo.startSession(
          userId: 'user-1',
          commitmentId: 'commitment-2',
        ),
        throwsA(isA<StateError>()),
      );
    });

    test('cancelSession removes the active session', () async {
      final started = await repo.startSession(
        userId: 'user-1',
        commitmentId: 'commitment-1',
      );

      await repo.cancelSession(started.id);

      final active = await repo.getActiveSession();
      expect(active, isNull);
    });

    test('getSessionsForDay returns sessions in that day', () async {
      final session = await repo.startSession(
        userId: 'user-1',
        commitmentId: 'commitment-1',
      );
      await repo.stopSession(session.id);

      final today = DateTime.now();
      final sessions = await repo.getSessionsForDay(today);
      expect(sessions, isNotEmpty);
    });
  });
}
```

---

## 17.7 Widget Tests

`test/features/dashboard/widgets/duration_text_test.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:personal_time_os/shared/widgets/duration_text.dart';

void main() {
  testWidgets('DurationText renders hours and minutes format', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: DurationText(
            duration: Duration(hours: 2, minutes: 30),
          ),
        ),
      ),
    );

    expect(find.text('2h 30m'), findsOneWidget);
  });

  testWidgets('DurationText renders timer format', (tester) async {
    await tester.pumpWidget(
      const MaterialApp(
        home: Scaffold(
          body: DurationText(
            duration: Duration(hours: 1, minutes: 5, seconds: 3),
            timerFormat: true,
          ),
        ),
      ),
    );

    expect(find.text('01:05:03'), findsOneWidget);
  });
}
```

---

## 17.8 Running Tests

```bash
# Run all tests
flutter test

# Run a specific file
flutter test test/features/analytics/analytics_service_test.dart

# Run with coverage
flutter test --coverage
genhtml coverage/lcov.info -o coverage/html
open coverage/html/index.html

# Run only unit tests (no widget tests) — faster
flutter test test/shared/ test/core/ test/features/analytics/
```

---

## 17.9 What NOT to Test (in MVP)

Skip these for now; add them if bugs emerge:

- Sync engine (requires Supabase mock — complex setup)
- Login screen (requires Supabase auth mock)
- Full integration tests (need running device/emulator)

Focus testing effort where it gives the most value:

| Priority | Area | Reason |
|---|---|---|
| High | `AnalyticsService` | Complex logic, easy to get wrong |
| High | `WorkSessionRepository` | Invariant-critical |
| High | Duration/DateTime extensions | Used everywhere |
| Medium | `CommitmentSummary` math | Target calculations |
| Low | Widget rendering | Usually caught visually |

---

## 17.10 Checklist — Testing Complete

- [ ] `test/helpers/test_database.dart` created
- [ ] `AppDatabase.forTesting()` constructor added
- [ ] `WorkSession` model tests pass
- [ ] Duration extension tests pass
- [ ] DateTime extension tests pass
- [ ] `AnalyticsService` tests pass — including midnight split
- [ ] `WorkSessionRepository` tests pass — including single-session invariant
- [ ] `flutter test` runs with 0 failures
