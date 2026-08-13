# Phase 3 — Remaining Screens

Covers: Commitments, Tasks, History, Analytics, Settings.

---

# COMMITMENTS SCREEN

`lib/features/commitments/presentation/commitments_screen.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../domain/commitments_provider.dart';
import '../../../shared/models/commitment.dart';
import '../../../app/theme.dart';

class CommitmentsScreen extends ConsumerWidget {
  const CommitmentsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final commitments = ref.watch(commitmentsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Commitments'),
        backgroundColor: AppTheme.background,
      ),
      floatingActionButton: FloatingActionButton(
        onPressed: () => _showCommitmentForm(context, ref, null),
        child: const Icon(Icons.add),
      ),
      body: commitments.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('Error: $e')),
        data: (list) => list.isEmpty
            ? const EmptyState(
                emoji: '🎯',
                title: 'No commitments yet',
                subtitle: 'Add your areas of responsibility — TARSR, College, Internship...',
              )
            : ListView.separated(
                padding: const EdgeInsets.all(16),
                itemCount: list.length,
                separatorBuilder: (_, __) => const SizedBox(height: 8),
                itemBuilder: (context, i) =>
                    _CommitmentTile(commitment: list[i]),
              ),
      ),
    );
  }

  void _showCommitmentForm(
    BuildContext context,
    WidgetRef ref,
    Commitment? existing,
  ) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => CommitmentFormSheet(existing: existing),
    );
  }
}

class _CommitmentTile extends ConsumerWidget {
  final Commitment commitment;
  const _CommitmentTile({required this.commitment});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final color = AppTheme.commitmentColors[
        commitment.colorIndex % AppTheme.commitmentColors.length];

    return Card(
      child: ListTile(
        contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
        leading: Container(
          width: 44,
          height: 44,
          decoration: BoxDecoration(
            color: color.withOpacity(0.15),
            borderRadius: BorderRadius.circular(12),
          ),
          child: Center(
            child: Text(commitment.emoji, style: const TextStyle(fontSize: 22)),
          ),
        ),
        title: Text(commitment.name,
            style: const TextStyle(fontWeight: FontWeight.w600)),
        subtitle: commitment.weeklyTargetMinutes > 0
            ? Text(
                'Target: ${commitment.weeklyTarget.toHoursMinutes()} / week',
                style: const TextStyle(color: AppTheme.muted, fontSize: 12),
              )
            : const Text('No weekly target',
                style: TextStyle(color: AppTheme.muted, fontSize: 12)),
        trailing: IconButton(
          icon: const Icon(Icons.edit_outlined),
          onPressed: () =>
              // pass to form
              {},
        ),
      ),
    );
  }
}
```

## Commitment Form Sheet

```dart
// Emoji options for quick selection
const _emojiOptions = [
  '🚀','🎓','💼','💻','🧠','📚','⚗️','🎯','🔬','🏋️','🎨','✍️','🎸','🌱',
];

// Color swatches map to AppTheme.commitmentColors indices

class CommitmentFormSheet extends ConsumerStatefulWidget {
  final Commitment? existing;
  const CommitmentFormSheet({super.key, this.existing});

  @override
  ConsumerState<CommitmentFormSheet> createState() =>
      _CommitmentFormSheetState();
}

class _CommitmentFormSheetState extends ConsumerState<CommitmentFormSheet> {
  final _nameController = TextEditingController();
  final _descController = TextEditingController();
  final _targetController = TextEditingController();
  String _emoji = '📌';
  int _colorIndex = 0;

  @override
  void initState() {
    super.initState();
    if (widget.existing != null) {
      final c = widget.existing!;
      _nameController.text = c.name;
      _descController.text = c.description ?? '';
      _targetController.text =
          c.weeklyTargetMinutes > 0 ? (c.weeklyTargetMinutes ~/ 60).toString() : '';
      _emoji = c.emoji;
      _colorIndex = c.colorIndex;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: EdgeInsets.only(
        left: 24, right: 24, top: 24,
        bottom: MediaQuery.of(context).viewInsets.bottom + 24,
      ),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            widget.existing == null ? 'New Commitment' : 'Edit Commitment',
            style: Theme.of(context).textTheme.headlineMedium,
          ),
          const SizedBox(height: 24),

          // Emoji picker row
          Text('ICON', style: Theme.of(context).textTheme.labelSmall),
          const SizedBox(height: 8),
          Wrap(
            spacing: 8,
            children: _emojiOptions.map((e) => GestureDetector(
              onTap: () => setState(() => _emoji = e),
              child: Container(
                width: 44, height: 44,
                decoration: BoxDecoration(
                  color: _emoji == e
                      ? AppTheme.primary.withOpacity(0.2)
                      : AppTheme.surface,
                  borderRadius: BorderRadius.circular(10),
                  border: _emoji == e
                      ? Border.all(color: AppTheme.primary)
                      : null,
                ),
                child: Center(
                  child: Text(e, style: const TextStyle(fontSize: 22)),
                ),
              ),
            )).toList(),
          ),
          const SizedBox(height: 16),

          // Name
          TextField(
            controller: _nameController,
            decoration: const InputDecoration(
              labelText: 'Name',
              hintText: 'e.g. TARSR, College, Internship',
            ),
          ),
          const SizedBox(height: 12),

          // Weekly target (in hours)
          TextField(
            controller: _targetController,
            keyboardType: TextInputType.number,
            decoration: const InputDecoration(
              labelText: 'Weekly target (hours)',
              hintText: 'e.g. 15',
            ),
          ),
          const SizedBox(height: 24),

          FilledButton(
            onPressed: _save,
            child: Text(widget.existing == null ? 'Create' : 'Save'),
          ),
        ],
      ),
    );
  }

  Future<void> _save() async {
    final name = _nameController.text.trim();
    if (name.isEmpty) return;

    final targetHours = int.tryParse(_targetController.text) ?? 0;
    final notifier = ref.read(commitmentsNotifierProvider.notifier);

    if (widget.existing == null) {
      await notifier.create(
        name: name,
        emoji: _emoji,
        colorIndex: _colorIndex,
        weeklyTargetMinutes: targetHours * 60,
      );
    } else {
      await notifier.update(widget.existing!.copyWith(
        name: name,
        emoji: _emoji,
        colorIndex: _colorIndex,
        weeklyTargetMinutes: targetHours * 60,
        updatedAt: DateTime.now(),
      ));
    }

    if (mounted) Navigator.pop(context);
  }
}
```

---

# TASKS SCREEN

```dart
// lib/features/tasks/presentation/tasks_screen.dart

class TasksScreen extends ConsumerStatefulWidget {
  const TasksScreen({super.key});
  @override
  ConsumerState<TasksScreen> createState() => _TasksScreenState();
}

class _TasksScreenState extends ConsumerState<TasksScreen> {
  String? _selectedCommitmentId;

  @override
  Widget build(BuildContext context) {
    final commitments = ref.watch(commitmentsProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Tasks'),
        backgroundColor: AppTheme.background,
        actions: [
          IconButton(
            icon: const Icon(Icons.add),
            onPressed: _selectedCommitmentId != null
                ? () => _showCreateTask(context)
                : null,
          ),
        ],
      ),
      body: commitments.when(
        loading: () => const Center(child: CircularProgressIndicator()),
        error: (e, _) => Center(child: Text('$e')),
        data: (list) => Column(
          children: [
            // Commitment filter tabs
            _CommitmentFilterBar(
              commitments: list,
              selected: _selectedCommitmentId,
              onSelected: (id) => setState(() => _selectedCommitmentId = id),
            ),

            // Task list
            Expanded(
              child: _selectedCommitmentId == null
                  ? const EmptyState(
                      emoji: '☝️',
                      title: 'Pick a commitment',
                      subtitle: 'Select one above to see its tasks',
                    )
                  : _TaskList(commitmentId: _selectedCommitmentId!),
            ),
          ],
        ),
      ),
    );
  }

  void _showCreateTask(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: AppTheme.surface,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => TaskFormSheet(commitmentId: _selectedCommitmentId!),
    );
  }
}

class _TaskList extends ConsumerWidget {
  final String commitmentId;
  const _TaskList({required this.commitmentId});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final tasks = ref.watch(tasksForCommitmentProvider(commitmentId));

    return tasks.when(
      loading: () => const Center(child: CircularProgressIndicator()),
      error: (e, _) => Center(child: Text('$e')),
      data: (list) {
        if (list.isEmpty) {
          return const EmptyState(
            emoji: '✅',
            title: 'No tasks',
            subtitle: 'Tap + to add a task to this commitment',
          );
        }
        return ListView.builder(
          padding: const EdgeInsets.all(16),
          itemCount: list.length,
          itemBuilder: (context, i) => _TaskTile(task: list[i]),
        );
      },
    );
  }
}

class _TaskTile extends ConsumerWidget {
  final Task task;
  const _TaskTile({required this.task});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    return Card(
      margin: const EdgeInsets.only(bottom: 8),
      child: ListTile(
        leading: Checkbox(
          value: task.completed,
          onChanged: (_) =>
              ref.read(tasksNotifierProvider.notifier).markComplete(task.id),
          activeColor: AppTheme.success,
        ),
        title: Text(
          task.title,
          style: TextStyle(
            decoration: task.completed ? TextDecoration.lineThrough : null,
            color: task.completed ? AppTheme.muted : null,
          ),
        ),
        subtitle: task.dueDate != null
            ? Text(
                'Due ${TimeFormatter.formatShort(task.dueDate!)}',
                style: const TextStyle(color: AppTheme.muted, fontSize: 12),
              )
            : task.notes != null
                ? Text(
                    task.notes!,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: const TextStyle(color: AppTheme.muted, fontSize: 12),
                  )
                : null,
        trailing: PopupMenuButton(
          itemBuilder: (_) => [
            const PopupMenuItem(value: 'edit', child: Text('Edit')),
            const PopupMenuItem(value: 'move', child: Text('Move to...')),
            const PopupMenuItem(value: 'archive', child: Text('Archive')),
          ],
          onSelected: (value) => _handleAction(context, ref, value as String),
        ),
      ),
    );
  }

  void _handleAction(BuildContext context, WidgetRef ref, String action) {
    switch (action) {
      case 'edit':
        showModalBottomSheet(
          context: context,
          isScrollControlled: true,
          backgroundColor: AppTheme.surface,
          builder: (_) => TaskFormSheet(
            commitmentId: task.commitmentId,
            existing: task,
          ),
        );
      case 'move':
        _showMoveDialog(context, ref);
      case 'archive':
        ref.read(tasksNotifierProvider.notifier).archive(task.id);
    }
  }

  void _showMoveDialog(BuildContext context, WidgetRef ref) {
    final commitments = ref.read(commitmentsProvider).valueOrNull ?? [];
    showDialog(
      context: context,
      builder: (ctx) => AlertDialog(
        title: const Text('Move to...'),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: commitments
              .where((c) => c.id != task.commitmentId)
              .map((c) => ListTile(
                    leading: Text(c.emoji),
                    title: Text(c.name),
                    onTap: () {
                      Navigator.pop(ctx);
                      ref
                          .read(tasksNotifierProvider.notifier)
                          .moveTo(task.id, c.id);
                    },
                  ))
              .toList(),
        ),
      ),
    );
  }
}
```

---

# HISTORY SCREEN

```dart
// lib/features/history/presentation/history_screen.dart

class HistoryScreen extends ConsumerWidget {
  const HistoryScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final selectedDay = ref.watch(selectedHistoryDayProvider);
    final sessions = ref.watch(historySessionsProvider(selectedDay));
    final commitments = ref.watch(commitmentsProvider).valueOrNull ?? [];

    return Scaffold(
      appBar: AppBar(
        title: const Text('History'),
        backgroundColor: AppTheme.background,
      ),
      body: Column(
        children: [
          // Date picker strip
          _DayStrip(
            selected: selectedDay,
            onDaySelected: (day) =>
                ref.read(selectedHistoryDayProvider.notifier).state = day,
          ),

          // Session list for selected day
          Expanded(
            child: sessions.when(
              loading: () => const Center(child: CircularProgressIndicator()),
              error: (e, _) => Center(child: Text('$e')),
              data: (list) => list.isEmpty
                  ? const EmptyState(
                      emoji: '💤',
                      title: 'Nothing tracked',
                      subtitle: 'No sessions recorded for this day',
                    )
                  : _SessionList(sessions: list, commitments: commitments),
            ),
          ),
        ],
      ),
    );
  }
}

class _SessionList extends StatelessWidget {
  final List<WorkSession> sessions;
  final List<Commitment> commitments;

  const _SessionList({required this.sessions, required this.commitments});

  Commitment? _commitmentFor(String id) =>
      commitments.where((c) => c.id == id).firstOrNull;

  @override
  Widget build(BuildContext context) {
    // Daily total
    final total = sessions.fold(Duration.zero,
        (acc, s) => acc + (s.duration ?? Duration.zero));

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Day total header
        Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            const Text('TOTAL', style: TextStyle(color: AppTheme.muted, letterSpacing: 1.5, fontSize: 12)),
            Text(total.toHoursMinutes(),
                style: const TextStyle(fontWeight: FontWeight.w700, fontSize: 18)),
          ],
        ),
        const SizedBox(height: 16),

        ...sessions.map((session) {
          final c = _commitmentFor(session.commitmentId);
          final color = c != null
              ? AppTheme.commitmentColors[c.colorIndex % AppTheme.commitmentColors.length]
              : AppTheme.muted;

          return Container(
            margin: const EdgeInsets.only(bottom: 10),
            padding: const EdgeInsets.all(14),
            decoration: BoxDecoration(
              color: AppTheme.surface,
              borderRadius: BorderRadius.circular(14),
              border: Border(left: BorderSide(color: color, width: 3)),
            ),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        '${c?.emoji ?? ''} ${c?.name ?? 'Unknown'}',
                        style: const TextStyle(fontWeight: FontWeight.w600),
                      ),
                      const SizedBox(height: 2),
                      Text(
                        '${TimeFormatter.formatTime(session.startedAt)} → '
                        '${session.endedAt != null ? TimeFormatter.formatTime(session.endedAt!) : 'ongoing'}',
                        style: const TextStyle(color: AppTheme.muted, fontSize: 12),
                      ),
                    ],
                  ),
                ),
                Text(
                  session.duration?.toHoursMinutes() ?? '--',
                  style: TextStyle(
                    color: color,
                    fontWeight: FontWeight.w600,
                    fontSize: 15,
                  ),
                ),
              ],
            ),
          );
        }),
      ],
    );
  }
}
```

---

# ANALYTICS SCREEN

```dart
// lib/features/analytics/presentation/analytics_screen.dart

class AnalyticsScreen extends ConsumerWidget {
  const AnalyticsScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final range = ref.watch(selectedRangeProvider);
    final summary = ref.watch(rangeSummaryProvider);

    return Scaffold(
      appBar: AppBar(
        title: const Text('Analytics'),
        backgroundColor: AppTheme.background,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Range selector
          _RangeSelector(range: range),
          const SizedBox(height: 24),

          // Summary
          summary.when(
            loading: () => const Center(child: CircularProgressIndicator()),
            error: (e, _) => Center(child: Text('$e')),
            data: (s) => _SummaryView(summary: s),
          ),
        ],
      ),
    );
  }
}

class _RangeSelector extends ConsumerWidget {
  final DateRange range;
  const _RangeSelector({required this.range});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final presets = _buildPresets();

    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text('PERIOD', style: Theme.of(context).textTheme.labelSmall),
        const SizedBox(height: 8),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          child: Row(
            children: presets.map((p) {
              final isSelected =
                  p.from.isAtSameMomentAs(range.from) &&
                  p.to.isAtSameMomentAs(range.to);
              return Padding(
                padding: const EdgeInsets.only(right: 8),
                child: FilterChip(
                  label: Text(p.label),
                  selected: isSelected,
                  onSelected: (_) => ref
                      .read(selectedRangeProvider.notifier)
                      .state = DateRange(from: p.from, to: p.to),
                ),
              );
            }).toList(),
          ),
        ),
      ],
    );
  }

  List<_Preset> _buildPresets() {
    final now = DateTime.now();
    final today = now.dateOnly;
    return [
      _Preset('Today', today, today),
      _Preset('Yesterday', today.subtract(const Duration(days: 1)),
          today.subtract(const Duration(days: 1))),
      _Preset('This week', now.startOfWeek, now.endOfWeek),
      _Preset('Last week',
          now.startOfWeek.subtract(const Duration(days: 7)),
          now.startOfWeek.subtract(const Duration(days: 1))),
      _Preset('Last 30 days', today.subtract(const Duration(days: 30)), today),
    ];
  }
}

class _Preset {
  final String label;
  final DateTime from;
  final DateTime to;
  _Preset(this.label, this.from, this.to);
}

class _SummaryView extends StatelessWidget {
  final RangeSummary summary;
  const _SummaryView({required this.summary});

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        // Total
        Text('TOTAL TRACKED', style: Theme.of(context).textTheme.labelSmall),
        Text(
          summary.totalTracked.toHoursMinutes(),
          style: Theme.of(context).textTheme.displayLarge,
        ),
        const SizedBox(height: 24),

        // Per commitment
        Text('BY COMMITMENT', style: Theme.of(context).textTheme.labelSmall),
        const SizedBox(height: 12),

        ...summary.byCommitment.map((c) => _CommitmentBar(summary: c)),
      ],
    );
  }
}

class _CommitmentBar extends StatelessWidget {
  final CommitmentSummary summary;
  const _CommitmentBar({required this.summary});

  @override
  Widget build(BuildContext context) {
    final color = AppTheme.commitmentColors[
        summary.colorIndex % AppTheme.commitmentColors.length];
    final hasTarget = summary.weeklyTarget > Duration.zero;
    final pct = hasTarget ? summary.targetPercentage.clamp(0.0, 1.0) : null;

    return Container(
      margin: const EdgeInsets.only(bottom: 16),
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: AppTheme.surface,
        borderRadius: BorderRadius.circular(14),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Text(summary.commitmentEmoji,
                  style: const TextStyle(fontSize: 20)),
              const SizedBox(width: 8),
              Expanded(
                child: Text(summary.commitmentName,
                    style: const TextStyle(fontWeight: FontWeight.w600)),
              ),
              Text(
                summary.totalTime.toHoursMinutes(),
                style: TextStyle(
                    color: color,
                    fontWeight: FontWeight.w700,
                    fontSize: 16),
              ),
            ],
          ),

          if (hasTarget) ...[
            const SizedBox(height: 10),
            ClipRRect(
              borderRadius: BorderRadius.circular(4),
              child: LinearProgressIndicator(
                value: pct,
                backgroundColor: color.withOpacity(0.15),
                valueColor: AlwaysStoppedAnimation<Color>(color),
                minHeight: 6,
              ),
            ),
            const SizedBox(height: 6),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  '${(summary.targetPercentage * 100).toStringAsFixed(0)}% of ${summary.weeklyTarget.toHoursMinutes()} target',
                  style: const TextStyle(color: AppTheme.muted, fontSize: 12),
                ),
                Text(
                  summary.targetDifference.isNegative
                      ? '${summary.targetDifference.toHoursMinutes()} remaining'
                      : '+${summary.targetDifference.toHoursMinutes()}',
                  style: TextStyle(
                    color: summary.targetDifference.isNegative
                        ? AppTheme.warning
                        : AppTheme.success,
                    fontSize: 12,
                    fontWeight: FontWeight.w500,
                  ),
                ),
              ],
            ),
          ],
        ],
      ),
    );
  }
}
```

---

## Screen Checklist

### Commitments
- [ ] List of active commitments with emoji, name, target
- [ ] Create form: emoji picker, name, weekly target hours
- [ ] Edit existing commitment
- [ ] Deactivate commitment (not delete)

### Tasks
- [ ] Commitment filter bar at top
- [ ] Active tasks for selected commitment
- [ ] Create task: title, notes, due date
- [ ] Checkbox marks complete → archived automatically
- [ ] Three-dot menu: Edit, Move to..., Archive
- [ ] Move shows other commitments to choose from

### History
- [ ] 7-day scrollable strip at top
- [ ] Sessions listed chronologically for selected day
- [ ] Colour-coded by commitment
- [ ] Start time → end time + duration shown
- [ ] Daily total shown

### Analytics
- [ ] Preset range chips: Today, Yesterday, This Week, Last Week, Last 30 days
- [ ] Total tracked time (large)
- [ ] Per-commitment breakdown with progress bar
- [ ] Target % and difference shown when target is set
