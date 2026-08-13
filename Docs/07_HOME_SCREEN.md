# Phase 3 — Home Screen & Timer UI

The home screen has two states:
- **Idle** — shows today's summary + START WORK button
- **Active** — shows commitment name, live timer, task name, STOP button

---

## 5.1 Home Screen

`lib/features/dashboard/presentation/home_screen.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../../features/timer/domain/timer_provider.dart';
import '../../../features/analytics/domain/analytics_provider.dart';
import '../../../shared/widgets/sync_status_badge.dart';
import '../../../app/theme.dart';
import '../../../core/utils/time_formatter.dart';
import 'widgets/active_timer_card.dart';
import 'widgets/daily_breakdown_card.dart';
import 'widgets/start_work_sheet.dart';

class HomeScreen extends ConsumerWidget {
  const HomeScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final activeSession = ref.watch(activeSessionProvider);
    final todaySummary = ref.watch(todaySummaryProvider);

    return Scaffold(
      body: SafeArea(
        child: activeSession.when(
          loading: () => const Center(child: CircularProgressIndicator()),
          error: (e, _) => Center(child: Text('Error: $e')),
          data: (session) => session != null
              ? _ActiveView(session: session)
              : _IdleView(todaySummary: todaySummary),
        ),
      ),
    );
  }
}

// ─── Idle View ────────────────────────────────────────────────────────────────

class _IdleView extends ConsumerWidget {
  final AsyncValue todaySummary;
  const _IdleView({required this.todaySummary});

  String _greeting() {
    final h = DateTime.now().hour;
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  }

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return CustomScrollView(
      slivers: [
        SliverAppBar(
          floating: true,
          backgroundColor: AppTheme.background,
          title: Text(
            _greeting(),
            style: Theme.of(context).textTheme.titleMedium,
          ),
          actions: const [
            Padding(
              padding: EdgeInsets.only(right: 16),
              child: SyncStatusBadge(),
            ),
          ],
        ),

        SliverPadding(
          padding: const EdgeInsets.all(16),
          sliver: SliverList(
            delegate: SliverChildListDelegate([
              // TODAY header
              const _TodayHeader(),
              const SizedBox(height: 8),

              // Today's total time
              todaySummary.when(
                loading: () => const SizedBox(height: 60),
                error: (_, __) => const SizedBox.shrink(),
                data: (summary) => _TodayTotalTile(summary: summary),
              ),

              const SizedBox(height: 24),

              // Commitment breakdown
              todaySummary.when(
                loading: () => const CircularProgressIndicator(),
                error: (_, __) => const SizedBox.shrink(),
                data: (summary) => DailyBreakdownCard(summary: summary),
              ),

              const SizedBox(height: 32),

              // START WORK button
              FilledButton.icon(
                onPressed: () => _showStartSheet(context),
                icon: const Icon(Icons.play_arrow),
                label: const Text('Start Work'),
              ),

              const SizedBox(height: 16),
            ]),
          ),
        ),
      ],
    );
  }

  void _showStartSheet(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => const StartWorkSheet(),
    );
  }
}

class _TodayHeader extends StatelessWidget {
  const _TodayHeader();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          'TODAY',
          style: Theme.of(context)
              .textTheme
              .labelSmall
              ?.copyWith(letterSpacing: 2),
        ),
        Text(
          TimeFormatter.formatDay(DateTime.now()),
          style: Theme.of(context).textTheme.bodyMedium?.copyWith(
                color: AppTheme.muted,
              ),
        ),
      ],
    );
  }
}

class _TodayTotalTile extends StatelessWidget {
  final dynamic summary;
  const _TodayTotalTile({required this.summary});

  @override
  Widget build(BuildContext context) {
    return Text(
      summary.totalTracked.toHoursMinutes(),
      style: Theme.of(context).textTheme.displayLarge,
    );
  }
}

// ─── Active View ──────────────────────────────────────────────────────────────

class _ActiveView extends ConsumerWidget {
  final dynamic session;
  const _ActiveView({required this.session});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          ActiveTimerCard(session: session),
        ],
      ),
    );
  }
}
```

---

## 5.2 Active Timer Card

`lib/features/dashboard/presentation/widgets/active_timer_card.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../features/timer/domain/timer_provider.dart';
import '../../../../features/commitments/data/commitment_repository.dart';
import '../../../../shared/models/work_session.dart';
import '../../../../app/theme.dart';
import '../../../../shared/widgets/duration_text.dart';

class ActiveTimerCard extends ConsumerWidget {
  final WorkSession session;
  const ActiveTimerCard({super.key, required this.session});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    // elapsedProvider ticks every second
    final elapsed = ref.watch(elapsedProvider);

    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(32),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(24),
      ),
      child: Column(
        children: [
          // Commitment name
          _CommitmentLabel(commitmentId: session.commitmentId),
          const SizedBox(height: 8),

          // Task name (if present)
          if (session.taskId != null)
            _TaskLabel(taskId: session.taskId!),

          const SizedBox(height: 32),

          // Live timer
          DurationText(
            duration: elapsed,
            timerFormat: true,
            style: Theme.of(context).textTheme.displayLarge?.copyWith(
                  fontFamily: 'monospace',
                  fontFeatures: [const FontFeature.tabularFigures()],
                ),
          ),

          const SizedBox(height: 48),

          // STOP button
          FilledButton.icon(
            onPressed: () => _confirmStop(context, ref),
            icon: const Icon(Icons.stop),
            label: const Text('Stop Work'),
            style: FilledButton.styleFrom(
              backgroundColor: AppTheme.error,
            ),
          ),

          const SizedBox(height: 12),

          // Cancel (discard session)
          TextButton(
            onPressed: () => _confirmCancel(context, ref),
            child: const Text(
              'Cancel session',
              style: TextStyle(color: AppTheme.muted),
            ),
          ),
        ],
      ),
    );
  }

  void _confirmStop(BuildContext context, WidgetRef ref) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Stop session?'),
        content: const Text('Your time will be saved.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Continue working'),
          ),
          FilledButton(
            onPressed: () {
              Navigator.pop(ctx);
              ref.read(activeSessionProvider.notifier).stopSession();
            },
            child: const Text('Stop'),
          ),
        ],
      ),
    );
  }

  void _confirmCancel(BuildContext context, WidgetRef ref) {
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Cancel session?'),
        content: const Text('This session will be discarded and not saved.'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(ctx),
            child: const Text('Keep tracking'),
          ),
          TextButton(
            onPressed: () {
              Navigator.pop(ctx);
              ref.read(activeSessionProvider.notifier).cancelSession();
            },
            style: TextButton.styleFrom(foregroundColor: AppTheme.error),
            child: const Text('Discard'),
          ),
        ],
      ),
    );
  }
}

class _CommitmentLabel extends ConsumerWidget {
  final String commitmentId;
  const _CommitmentLabel({required this.commitmentId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final commitment = ref.watch(commitmentsProvider).valueOrNull
        ?.firstWhere((c) => c.id == commitmentId, orElse: () => null as dynamic);

    if (commitment == null) return const SizedBox.shrink();

    return Row(
      mainAxisAlignment: MainAxisAlignment.center,
      children: [
        Text(commitment.emoji, style: const TextStyle(fontSize: 24)),
        const SizedBox(width: 8),
        Text(
          commitment.name,
          style: Theme.of(context).textTheme.headlineMedium,
        ),
      ],
    );
  }
}
```

---

## 5.3 Start Work Bottom Sheet

`lib/features/dashboard/presentation/widgets/start_work_sheet.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../../../features/commitments/domain/commitments_provider.dart';
import '../../../../features/tasks/domain/tasks_provider.dart';
import '../../../../features/timer/domain/timer_provider.dart';
import '../../../../shared/models/commitment.dart';
import '../../../../shared/models/task.dart';
import '../../../../shared/widgets/commitment_chip.dart';
import '../../../../app/theme.dart';

class StartWorkSheet extends ConsumerStatefulWidget {
  const StartWorkSheet({super.key});

  @override
  ConsumerState<StartWorkSheet> createState() => _StartWorkSheetState();
}

class _StartWorkSheetState extends ConsumerState<StartWorkSheet> {
  Commitment? _selectedCommitment;
  Task? _selectedTask;

  @override
  Widget build(BuildContext context) {
    final commitments = ref.watch(commitmentsProvider);

    return Padding(
      padding: EdgeInsets.only(
        left: 24,
        right: 24,
        top: 24,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          // Drag handle
          Center(
            child: Container(
              width: 40,
              height: 4,
              decoration: BoxDecoration(
                color: AppTheme.muted,
                borderRadius: BorderRadius.circular(2),
              ),
            ),
          ),
          const SizedBox(height: 24),

          Text(
            'What are you working on?',
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 24),

          // Commitment selection
          Text(
            'COMMITMENT',
            style: Theme.of(context).textTheme.labelSmall,
          ),
          const SizedBox(height: 12),

          commitments.when(
            loading: () => const CircularProgressIndicator(),
            error: (_, __) => const Text('Could not load commitments'),
            data: (list) => Wrap(
              spacing: 8,
              runSpacing: 8,
              children: list.map((c) => CommitmentChip(
                commitment: c,
                selected: _selectedCommitment?.id == c.id,
                onTap: () => setState(() {
                  _selectedCommitment = c;
                  _selectedTask = null; // reset task when commitment changes
                }),
              )).toList(),
            ),
          ),

          // Task selection (only shown after commitment is selected)
          if (_selectedCommitment != null) ...[
            const SizedBox(height: 24),
            Text('TASK (optional)', style: Theme.of(context).textTheme.labelSmall),
            const SizedBox(height: 12),
            _TaskPicker(
              commitmentId: _selectedCommitment!.id,
              selectedTask: _selectedTask,
              onSelected: (task) => setState(() => _selectedTask = task),
            ),
          ],

          const SizedBox(height: 32),

          // Start button
          FilledButton.icon(
            onPressed: _selectedCommitment == null ? null : _start,
            icon: const Icon(Icons.play_arrow),
            label: const Text('Start'),
          ),
        ],
      ),
    );
  }

  Future<void> _start() async {
    if (_selectedCommitment == null) return;
    Navigator.pop(context);
    await ref.read(activeSessionProvider.notifier).startSession(
          commitmentId: _selectedCommitment!.id,
          taskId: _selectedTask?.id,
        );
  }
}

class _TaskPicker extends ConsumerWidget {
  final String commitmentId;
  final Task? selectedTask;
  final ValueChanged<Task?> onSelected;

  const _TaskPicker({
    required this.commitmentId,
    required this.selectedTask,
    required this.onSelected,
  });

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tasks = ref.watch(tasksForCommitmentProvider(commitmentId));

    return tasks.when(
      loading: () => const SizedBox.shrink(),
      error: (_, __) => const SizedBox.shrink(),
      data: (list) {
        if (list.isEmpty) {
          return const Text(
            'No tasks — you can add some on the Tasks tab.',
            style: TextStyle(color: AppTheme.muted, fontSize: 13),
          );
        }

        // No task option
        final items = [null, ...list.where((t) => !t.completed)];

        return Column(
          children: items.map((task) {
            final isSelected = task?.id == selectedTask?.id;
            return ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(task?.title ?? 'No specific task'),
              subtitle: task?.dueDate != null
                  ? Text('Due ${TimeFormatter.formatShort(task!.dueDate!)}',
                      style: const TextStyle(color: AppTheme.muted))
                  : null,
              leading: Radio<Task?>(
                value: task,
                groupValue: selectedTask,
                onChanged: onSelected,
                activeColor: AppTheme.primary,
              ),
              onTap: () => onSelected(task),
            );
          }).toList(),
        );
      },
    );
  }
}
```

---

## 5.4 Daily Breakdown Card

`lib/features/dashboard/presentation/widgets/daily_breakdown_card.dart`:

```dart
import 'package:flutter/material.dart';
import '../../../../shared/models/analytics.dart';
import '../../../../app/theme.dart';

class DailyBreakdownCard extends StatelessWidget {
  final RangeSummary summary;
  const DailyBreakdownCard({super.key, required this.summary});

  @override
  Widget build(BuildContext context) {
    final nonZero = summary.byCommitment.where((c) => c.totalTime > Duration.zero).toList();

    if (nonZero.isEmpty) {
      return const Text(
        'No work tracked today yet.',
        style: TextStyle(color: AppTheme.muted),
      );
    }

    return Column(
      children: nonZero.map((c) {
        final color = AppTheme.commitmentColors[c.colorIndex % AppTheme.commitmentColors.length];
        return Padding(
          padding: const EdgeInsets.symmetric(vertical: 6),
          child: Row(
            children: [
              Text(c.commitmentEmoji, style: const TextStyle(fontSize: 20)),
              const SizedBox(width: 12),
              Expanded(
                child: Text(
                  c.commitmentName,
                  style: Theme.of(context).textTheme.bodyMedium,
                ),
              ),
              Text(
                c.totalTime.toHoursMinutes(),
                style: TextStyle(
                  color: color,
                  fontWeight: FontWeight.w600,
                  fontSize: 15,
                ),
              ),
            ],
          ),
        );
      }).toList(),
    );
  }
}
```

---

## 5.5 Checklist — Home Screen Complete

- [ ] Idle view shows greeting, today's total, commitment breakdown
- [ ] START WORK button opens bottom sheet
- [ ] Bottom sheet lists all active commitments as chips
- [ ] Selecting a commitment shows its incomplete tasks
- [ ] Pressing Start transitions to active timer view
- [ ] Active timer displays commitment emoji + name
- [ ] Timer increments every second
- [ ] Lock phone → reopen → timer shows correct elapsed time
- [ ] STOP saves session, returns to idle view
- [ ] CANCEL discards session, returns to idle view
- [ ] Today's summary updates after stopping a session
