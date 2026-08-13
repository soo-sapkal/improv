# Phase 2 — Riverpod Providers & State

All application state flows through Riverpod providers.
UI widgets only call providers — never repositories directly.

---

## 3.1 Auth Provider

`lib/features/auth/domain/auth_provider.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';

// The raw Supabase client
final supabaseClientProvider = Provider<SupabaseClient>((ref) {
  return Supabase.instance.client;
});

// Current user — null means logged out
final currentUserProvider = Provider<User?>((ref) {
  return ref.watch(supabaseClientProvider).auth.currentUser;
});

// Auth state stream — reacts to login/logout events
final authStateProvider = StreamProvider<AuthState>((ref) {
  return ref.watch(supabaseClientProvider).auth.onAuthStateChange;
});

// User ID — throws if not logged in (screens that need auth should be guarded)
final userIdProvider = Provider<String>((ref) {
  final user = ref.watch(currentUserProvider);
  if (user == null) throw Exception('Not authenticated');
  return user.id;
});
```

---

## 3.2 Commitments Provider

`lib/features/commitments/domain/commitments_provider.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/commitment_repository.dart';
import '../../../shared/models/commitment.dart';

// Live stream of active commitments
final commitmentsProvider = StreamProvider<List<Commitment>>((ref) {
  return ref.watch(commitmentRepositoryProvider).watchActiveCommitments();
});

// Notifier for commitment mutations
class CommitmentsNotifier extends Notifier<AsyncValue<void>> {
  @override
  AsyncValue<void> build() => const AsyncValue.data(null);

  CommitmentRepository get _repo => ref.read(commitmentRepositoryProvider);
  String get _userId => ref.read(userIdProvider);

  Future<void> create({
    required String name,
    String? description,
    required String emoji,
    required int colorIndex,
    int weeklyTargetMinutes = 0,
  }) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repo.createCommitment(
          userId: _userId,
          name: name,
          description: description,
          emoji: emoji,
          colorIndex: colorIndex,
          weeklyTargetMinutes: weeklyTargetMinutes,
        ));
  }

  Future<void> update(Commitment commitment) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repo.updateCommitment(commitment));
  }

  Future<void> deactivate(String id) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repo.deactivate(id));
  }
}

final commitmentsNotifierProvider =
    NotifierProvider<CommitmentsNotifier, AsyncValue<void>>(
        CommitmentsNotifier.new);
```

---

## 3.3 Tasks Provider

`lib/features/tasks/domain/tasks_provider.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/task_repository.dart';
import '../../../shared/models/task.dart';

// Tasks for a specific commitment — family provider
final tasksForCommitmentProvider =
    StreamProvider.family<List<Task>, String>((ref, commitmentId) {
  return ref.watch(taskRepositoryProvider).watchTasksForCommitment(commitmentId);
});

final archivedTasksProvider =
    StreamProvider.family<List<Task>, String>((ref, commitmentId) {
  return ref.watch(taskRepositoryProvider).watchArchivedTasks(commitmentId);
});

class TasksNotifier extends Notifier<AsyncValue<void>> {
  @override
  AsyncValue<void> build() => const AsyncValue.data(null);

  TaskRepository get _repo => ref.read(taskRepositoryProvider);
  String get _userId => ref.read(userIdProvider);

  Future<void> create({
    required String commitmentId,
    required String title,
    String? notes,
    DateTime? dueDate,
  }) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repo.createTask(
          userId: _userId,
          commitmentId: commitmentId,
          title: title,
          notes: notes,
          dueDate: dueDate,
        ));
  }

  Future<void> update(Task task) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repo.updateTask(task));
  }

  Future<void> markComplete(String taskId) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repo.markComplete(taskId));
  }

  Future<void> moveTo(String taskId, String newCommitmentId) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(
        () => _repo.moveToCommitment(taskId, newCommitmentId));
  }

  Future<void> archive(String taskId) async {
    state = const AsyncValue.loading();
    state = await AsyncValue.guard(() => _repo.archive(taskId));
  }
}

final tasksNotifierProvider =
    NotifierProvider<TasksNotifier, AsyncValue<void>>(TasksNotifier.new);
```

---

## 3.4 Active Session Provider (The Timer)

`lib/features/timer/domain/timer_provider.dart`:

```dart
import 'dart:async';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/work_session_repository.dart';
import '../../../shared/models/work_session.dart';

// Holds the current active session (null = not working)
class ActiveSessionNotifier extends AsyncNotifier<WorkSession?> {
  Timer? _ticker;

  @override
  Future<WorkSession?> build() async {
    // On startup, recover any active session from SQLite
    final session = await ref.read(workSessionRepositoryProvider).getActiveSession();
    if (session != null) {
      _startTicker();
    }
    ref.onDispose(_ticker?.cancel);
    return session;
  }

  WorkSessionRepository get _repo => ref.read(workSessionRepositoryProvider);
  String get _userId => ref.read(userIdProvider);

  Future<void> startSession({
    required String commitmentId,
    String? taskId,
  }) async {
    state = const AsyncValue.loading();
    final session = await _repo.startSession(
      userId: _userId,
      commitmentId: commitmentId,
      taskId: taskId,
    );
    state = AsyncValue.data(session);
    _startTicker();
  }

  Future<void> stopSession() async {
    final current = state.valueOrNull;
    if (current == null) return;

    _ticker?.cancel();
    _ticker = null;

    state = const AsyncValue.loading();
    await _repo.stopSession(current.id);
    state = const AsyncValue.data(null);
  }

  Future<void> cancelSession() async {
    final current = state.valueOrNull;
    if (current == null) return;
    _ticker?.cancel();
    _ticker = null;
    await _repo.cancelSession(current.id);
    state = const AsyncValue.data(null);
  }

  void _startTicker() {
    _ticker?.cancel();
    // Rebuild the state every second so timer display updates
    _ticker = Timer.periodic(const Duration(seconds: 1), (_) {
      // Force a state refresh with same session (triggers rebuild)
      state = AsyncValue.data(state.valueOrNull);
    });
  }
}

final activeSessionProvider =
    AsyncNotifierProvider<ActiveSessionNotifier, WorkSession?>(
        ActiveSessionNotifier.new);

// Convenience: just the elapsed duration for display
final elapsedProvider = Provider<Duration>((ref) {
  final session = ref.watch(activeSessionProvider).valueOrNull;
  if (session == null) return Duration.zero;
  return session.elapsed;
});
```

---

## 3.5 Analytics Provider

`lib/features/analytics/domain/analytics_provider.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../data/analytics_service.dart';
import '../../timer/data/work_session_repository.dart';
import '../../commitments/data/commitment_repository.dart';
import '../../../shared/models/analytics.dart';
import '../../../core/extensions/datetime_extensions.dart';

class DateRange {
  final DateTime from;
  final DateTime to;
  const DateRange({required this.from, required this.to});
}

// Currently selected date range
final selectedRangeProvider = StateProvider<DateRange>((ref) {
  final now = DateTime.now();
  return DateRange(
    from: now.startOfWeek,
    to: now.endOfWeek,
  );
});

// The actual analytics summary
final rangeSummaryProvider = FutureProvider<RangeSummary>((ref) async {
  final range = ref.watch(selectedRangeProvider);
  final sessionRepo = ref.read(workSessionRepositoryProvider);
  final commitmentRepo = ref.read(commitmentRepositoryProvider);
  final analyticsService = ref.read(analyticsServiceProvider);

  final sessions = await sessionRepo.getSessionsInRange(range.from, range.to);
  final commitments = await commitmentRepo.getAllCommitments();

  return analyticsService.buildSummary(
    sessions: sessions,
    commitments: commitments,
    from: range.from,
    to: range.to,
  );
});

// Today's summary — used on dashboard
final todaySummaryProvider = FutureProvider<RangeSummary>((ref) async {
  final today = DateTime.now().dateOnly;
  final sessionRepo = ref.read(workSessionRepositoryProvider);
  final commitmentRepo = ref.read(commitmentRepositoryProvider);
  final analyticsService = ref.read(analyticsServiceProvider);

  final sessions = await sessionRepo.getSessionsForDay(today);
  final commitments = await commitmentRepo.getAllCommitments();

  return analyticsService.buildSummary(
    sessions: sessions,
    commitments: commitments,
    from: today,
    to: today,
  );
});
```

---

## 3.6 Connectivity Provider

`lib/shared/providers/connectivity_provider.dart`:

```dart
import 'package:connectivity_plus/connectivity_plus.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

enum AppConnectivity { online, offline }

final connectivityProvider = StreamProvider<AppConnectivity>((ref) {
  return Connectivity().onConnectivityChanged.map((result) {
    if (result == ConnectivityResult.none) {
      return AppConnectivity.offline;
    }
    return AppConnectivity.online;
  });
});

// Simple bool — use this in most places
final isOnlineProvider = Provider<bool>((ref) {
  return ref.watch(connectivityProvider).valueOrNull == AppConnectivity.online;
});
```

> **Important:** `isOnline == true` only means the device has a network interface.
> The actual API request is the only real connectivity test. Always handle
> network errors even when `isOnline` is true.

---

## 3.7 History Provider

`lib/features/history/domain/history_provider.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../timer/data/work_session_repository.dart';
import '../../../shared/models/work_session.dart';
import '../../../core/extensions/datetime_extensions.dart';

final selectedHistoryDayProvider = StateProvider<DateTime>((ref) {
  return DateTime.now().dateOnly;
});

final historySessionsProvider =
    FutureProvider.family<List<WorkSession>, DateTime>((ref, day) async {
  return ref.read(workSessionRepositoryProvider).getSessionsForDay(day);
});
```

---

## 3.8 Provider Dependency Graph

```
databaseProvider
    │
    ├── commitmentRepositoryProvider
    │       └── commitmentsProvider (stream)
    │       └── commitmentsNotifierProvider
    │
    ├── taskRepositoryProvider
    │       └── tasksForCommitmentProvider (stream, family)
    │       └── tasksNotifierProvider
    │
    └── workSessionRepositoryProvider
            └── activeSessionProvider  ← core timer state
            └── elapsedProvider        ← derived, updates every second
            └── historySessionsProvider (family)
            └── rangeSummaryProvider
            └── todaySummaryProvider
```

---

## 3.9 Checklist — Providers Complete

- [ ] `activeSessionProvider` returns null on fresh install
- [ ] After `startSession()`, `activeSessionProvider` returns active session
- [ ] After app restart, `activeSessionProvider.build()` recovers session from SQLite
- [ ] `_ticker` updates elapsed display every second
- [ ] `stopSession()` clears state and cancels ticker
- [ ] `todaySummaryProvider` returns correct totals for today
- [ ] `selectedRangeProvider` defaults to current week (Mon–Sun)
- [ ] `connectivityProvider` emits `offline` when airplane mode is on
