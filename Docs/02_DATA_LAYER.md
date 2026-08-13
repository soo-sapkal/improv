# Phase 1 — Data Layer (Drift / SQLite)

Drift is a type-safe SQLite wrapper for Dart with code generation.
All database code lives in `lib/services/local_database/`.

---

## 1.1 Why Drift Over sqflite

- Typed queries — compiler catches errors, not runtime
- Migration system built-in
- DAO pattern fits the repository architecture
- Query results as streams — UI reacts to data changes automatically

---

## 1.2 Table Definitions

`lib/services/local_database/app_database.dart`:

```dart
import 'package:drift/drift.dart';
import 'package:drift_flutter/drift_flutter.dart';
import 'daos/commitments_dao.dart';
import 'daos/tasks_dao.dart';
import 'daos/sessions_dao.dart';
import 'daos/sync_queue_dao.dart';

part 'app_database.g.dart';

// ─── Tables ──────────────────────────────────────────────────────────────────

class CommitmentsTable extends Table {
  TextColumn get id => text()();                        // UUID
  TextColumn get userId => text()();
  TextColumn get name => text()();
  TextColumn get description => text().nullable()();
  TextColumn get emoji => text().withDefault(const Constant('📌'))();
  IntColumn get colorIndex => integer().withDefault(const Constant(0))();
  IntColumn get weeklyTargetMinutes => integer().withDefault(const Constant(0))();
  BoolColumn get active => boolean().withDefault(const Constant(true))();
  DateTimeColumn get createdAt => dateTime()();
  DateTimeColumn get updatedAt => dateTime()();

  @override
  Set<Column> get primaryKey => {id};
}

class TasksTable extends Table {
  TextColumn get id => text()();                        // UUID
  TextColumn get userId => text()();
  TextColumn get commitmentId => text().references(CommitmentsTable, #id)();
  TextColumn get title => text()();
  TextColumn get notes => text().nullable()();
  DateTimeColumn get dueDate => dateTime().nullable()();
  BoolColumn get completed => boolean().withDefault(const Constant(false))();
  BoolColumn get archived => boolean().withDefault(const Constant(false))();
  TextColumn get source => text().withDefault(const Constant('local'))();
  DateTimeColumn get createdAt => dateTime()();
  DateTimeColumn get updatedAt => dateTime()();

  @override
  Set<Column> get primaryKey => {id};
}

class WorkSessionsTable extends Table {
  TextColumn get id => text()();                        // UUID
  TextColumn get userId => text()();
  TextColumn get commitmentId => text().references(CommitmentsTable, #id)();
  TextColumn get taskId => text().nullable()();         // No FK — tasks can be deleted
  DateTimeColumn get startedAt => dateTime()();
  DateTimeColumn get endedAt => dateTime().nullable()(); // null = ACTIVE
  TextColumn get status => text()();                    // active|completed|cancelled
  TextColumn get syncStatus => text().withDefault(const Constant('pending'))();
  TextColumn get notes => text().nullable()();
  DateTimeColumn get createdAt => dateTime()();
  DateTimeColumn get updatedAt => dateTime()();

  @override
  Set<Column> get primaryKey => {id};
}

class SyncQueueTable extends Table {
  TextColumn get id => text()();
  TextColumn get entityType => text()();               // commitment|task|work_session
  TextColumn get entityId => text()();
  TextColumn get operation => text()();               // create|update|delete
  TextColumn get payload => text()();                 // JSON string
  DateTimeColumn get createdAt => dateTime()();
  IntColumn get retryCount => integer().withDefault(const Constant(0))();
  TextColumn get status => text().withDefault(const Constant('pending'))();
  TextColumn get lastError => text().nullable()();

  @override
  Set<Column> get primaryKey => {id};
}

class AppMetadataTable extends Table {
  TextColumn get key => text()();
  TextColumn get value => text()();

  @override
  Set<Column> get primaryKey => {key};
}

// ─── Database ─────────────────────────────────────────────────────────────────

@DriftDatabase(
  tables: [
    CommitmentsTable,
    TasksTable,
    WorkSessionsTable,
    SyncQueueTable,
    AppMetadataTable,
  ],
  daos: [
    CommitmentsDao,
    TasksDao,
    SessionsDao,
    SyncQueueDao,
  ],
)
class AppDatabase extends _$AppDatabase {
  AppDatabase() : super(_openConnection());

  @override
  int get schemaVersion => 1;

  @override
  MigrationStrategy get migration {
    return MigrationStrategy(
      onCreate: (m) async {
        await m.createAll();
        // Seed app_metadata defaults
        await into(appMetadataTable).insert(
          AppMetadataTableCompanion.insert(
            key: 'schema_version',
            value: '1',
          ),
        );
      },
      onUpgrade: (m, from, to) async {
        // Future migrations go here
        // Example: if (from < 2) { await m.addColumn(...); }
      },
    );
  }
}

QueryExecutor _openConnection() {
  return driftDatabase(name: 'personal_time_os');
}
```

---

## 1.3 Commitments DAO

`lib/services/local_database/daos/commitments_dao.dart`:

```dart
import 'package:drift/drift.dart';
import '../app_database.dart';

part 'commitments_dao.g.dart';

@DriftAccessor(tables: [CommitmentsTable])
class CommitmentsDao extends DatabaseAccessor<AppDatabase>
    with _$CommitmentsDaoMixin {
  CommitmentsDao(super.db);

  // Watch all active commitments — returns a live stream
  Stream<List<CommitmentsTableData>> watchActiveCommitments() {
    return (select(commitmentsTable)
          ..where((t) => t.active.equals(true))
          ..orderBy([(t) => OrderingTerm.asc(t.name)]))
        .watch();
  }

  Future<List<CommitmentsTableData>> getAllCommitments() {
    return select(commitmentsTable).get();
  }

  Future<CommitmentsTableData?> getById(String id) {
    return (select(commitmentsTable)..where((t) => t.id.equals(id)))
        .getSingleOrNull();
  }

  Future<void> upsert(CommitmentsTableCompanion companion) {
    return into(commitmentsTable).insertOnConflictUpdate(companion);
  }

  Future<void> deactivate(String id) {
    return (update(commitmentsTable)..where((t) => t.id.equals(id))).write(
      CommitmentsTableCompanion(
        active: const Value(false),
        updatedAt: Value(DateTime.now()),
      ),
    );
  }
}
```

---

## 1.4 Tasks DAO

`lib/services/local_database/daos/tasks_dao.dart`:

```dart
import 'package:drift/drift.dart';
import '../app_database.dart';

part 'tasks_dao.g.dart';

@DriftAccessor(tables: [TasksTable])
class TasksDao extends DatabaseAccessor<AppDatabase> with _$TasksDaoMixin {
  TasksDao(super.db);

  // Active (non-archived) tasks for a commitment
  Stream<List<TasksTableData>> watchTasksForCommitment(String commitmentId) {
    return (select(tasksTable)
          ..where((t) =>
              t.commitmentId.equals(commitmentId) &
              t.archived.equals(false))
          ..orderBy([
            (t) => OrderingTerm.asc(t.completed),  // incomplete first
            (t) => OrderingTerm.asc(t.dueDate),
            (t) => OrderingTerm.asc(t.title),
          ]))
        .watch();
  }

  // Archived tasks for a commitment
  Stream<List<TasksTableData>> watchArchivedTasks(String commitmentId) {
    return (select(tasksTable)
          ..where((t) =>
              t.commitmentId.equals(commitmentId) &
              t.archived.equals(true))
          ..orderBy([(t) => OrderingTerm.desc(t.updatedAt)]))
        .watch();
  }

  Future<TasksTableData?> getById(String id) {
    return (select(tasksTable)..where((t) => t.id.equals(id)))
        .getSingleOrNull();
  }

  Future<void> upsert(TasksTableCompanion companion) {
    return into(tasksTable).insertOnConflictUpdate(companion);
  }

  Future<void> markComplete(String id) {
    return (update(tasksTable)..where((t) => t.id.equals(id))).write(
      TasksTableCompanion(
        completed: const Value(true),
        archived: const Value(true),   // Completed → archived automatically
        updatedAt: Value(DateTime.now()),
      ),
    );
  }

  Future<void> moveToCommitment(String taskId, String newCommitmentId) {
    return (update(tasksTable)..where((t) => t.id.equals(taskId))).write(
      TasksTableCompanion(
        commitmentId: Value(newCommitmentId),
        updatedAt: Value(DateTime.now()),
      ),
    );
  }

  Future<void> archive(String id) {
    return (update(tasksTable)..where((t) => t.id.equals(id))).write(
      TasksTableCompanion(
        archived: const Value(true),
        updatedAt: Value(DateTime.now()),
      ),
    );
  }

  Future<void> delete(String id) {
    return (delete(tasksTable)..where((t) => t.id.equals(id))).go();
  }
}
```

---

## 1.5 Sessions DAO

`lib/services/local_database/daos/sessions_dao.dart`:

```dart
import 'package:drift/drift.dart';
import '../app_database.dart';

part 'sessions_dao.g.dart';

@DriftAccessor(tables: [WorkSessionsTable])
class SessionsDao extends DatabaseAccessor<AppDatabase>
    with _$SessionsDaoMixin {
  SessionsDao(super.db);

  // THE most critical query — recover active session on startup
  Future<WorkSessionsTableData?> getActiveSession() {
    return (select(workSessionsTable)
          ..where((t) => t.status.equals('active')))
        .getSingleOrNull();
  }

  // Sessions in a date range — used by analytics and history
  // Note: endedAt is used for placement. Midnight splitting happens
  // in the analytics service, not here.
  Future<List<WorkSessionsTableData>> getSessionsInRange(
    DateTime from,
    DateTime to,
  ) {
    // Include sessions that START within range OR end within range
    // (catches midnight-crossing sessions)
    final rangeEnd = DateTime(to.year, to.month, to.day, 23, 59, 59);
    return (select(workSessionsTable)
          ..where((t) =>
              t.status.equals('completed') &
              (t.startedAt.isBiggerOrEqualValue(from) |
               t.endedAt.isSmallerOrEqualValue(rangeEnd)))
          ..orderBy([(t) => OrderingTerm.asc(t.startedAt)]))
        .get();
  }

  Future<List<WorkSessionsTableData>> getSessionsForDay(DateTime day) {
    final start = DateTime(day.year, day.month, day.day);
    final end = DateTime(day.year, day.month, day.day, 23, 59, 59);
    return getSessionsInRange(start, end);
  }

  // Sessions with pending sync
  Future<List<WorkSessionsTableData>> getPendingSyncSessions() {
    return (select(workSessionsTable)
          ..where((t) => t.syncStatus.equals('pending')))
        .get();
  }

  Future<void> upsert(WorkSessionsTableCompanion companion) {
    return into(workSessionsTable).insertOnConflictUpdate(companion);
  }

  Future<void> updateSyncStatus(String id, String syncStatus) {
    return (update(workSessionsTable)..where((t) => t.id.equals(id))).write(
      WorkSessionsTableCompanion(
        syncStatus: Value(syncStatus),
        updatedAt: Value(DateTime.now()),
      ),
    );
  }

  Future<void> stopSession(String id, DateTime endedAt) {
    return (update(workSessionsTable)..where((t) => t.id.equals(id))).write(
      WorkSessionsTableCompanion(
        endedAt: Value(endedAt),
        status: const Value('completed'),
        syncStatus: const Value('pending'),
        updatedAt: Value(DateTime.now()),
      ),
    );
  }
}
```

---

## 1.6 Sync Queue DAO

`lib/services/local_database/daos/sync_queue_dao.dart`:

```dart
import 'package:drift/drift.dart';
import '../app_database.dart';

part 'sync_queue_dao.g.dart';

@DriftAccessor(tables: [SyncQueueTable])
class SyncQueueDao extends DatabaseAccessor<AppDatabase>
    with _$SyncQueueDaoMixin {
  SyncQueueDao(super.db);

  Future<List<SyncQueueTableData>> getPendingItems() {
    return (select(syncQueueTable)
          ..where((t) => t.status.equals('pending') | t.status.equals('failed'))
          ..orderBy([(t) => OrderingTerm.asc(t.createdAt)]))
        .get();
  }

  Future<void> enqueue(SyncQueueTableCompanion item) {
    return into(syncQueueTable).insert(item);
  }

  Future<void> markSynced(String id) {
    return (delete(syncQueueTable)..where((t) => t.id.equals(id))).go();
  }

  Future<void> markFailed(String id, String error, int retryCount) {
    return (update(syncQueueTable)..where((t) => t.id.equals(id))).write(
      SyncQueueTableCompanion(
        status: const Value('failed'),
        lastError: Value(error),
        retryCount: Value(retryCount),
      ),
    );
  }
}
```

---

## 1.7 Database Provider

`lib/shared/providers/database_provider.dart`:

```dart
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../services/local_database/app_database.dart';

final databaseProvider = Provider<AppDatabase>((ref) {
  final db = AppDatabase();
  ref.onDispose(db.close);
  return db;
});
```

---

## 1.8 Running Code Generation

After writing the database file and DAOs, run:

```bash
dart run build_runner build --delete-conflicting-outputs
```

This generates the `.g.dart` files. Re-run whenever you change a table or DAO.

For continuous regeneration during development:
```bash
dart run build_runner watch --delete-conflicting-outputs
```

---

## 1.9 Schema Diagram

```
commitments
  id (PK, UUID)
  user_id
  name
  description?
  emoji
  color_index
  weekly_target_minutes
  active
  created_at
  updated_at

tasks
  id (PK, UUID)
  user_id
  commitment_id (FK → commitments.id)
  title
  notes?
  due_date?
  completed
  archived
  source
  created_at
  updated_at

work_sessions
  id (PK, UUID)
  user_id
  commitment_id (FK → commitments.id)
  task_id?  (soft reference — no FK, tasks may be archived)
  started_at
  ended_at?       ← null when ACTIVE
  status          ← active | completed | cancelled
  sync_status     ← pending | syncing | synced | failed
  notes?
  created_at
  updated_at

sync_queue
  id (PK, UUID)
  entity_type
  entity_id
  operation
  payload (JSON)
  created_at
  retry_count
  status
  last_error?

app_metadata
  key (PK)
  value
```

---

## 1.10 Checklist — Data Layer Complete

- [ ] `AppDatabase` compiles with all 5 tables
- [ ] Code generation runs without errors (`.g.dart` files created)
- [ ] `CommitmentsDao` — watch, upsert, deactivate work
- [ ] `TasksDao` — watch, complete→archive, move work
- [ ] `SessionsDao` — getActiveSession returns null on fresh install
- [ ] `SyncQueueDao` — enqueue and getPending work
- [ ] Database opens on device without crash
- [ ] Inserting a test commitment and reading it back works
