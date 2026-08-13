# Phase 3 — UI Shell & Navigation

---

## 4.1 GoRouter Setup

`lib/app/router.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../features/auth/presentation/login_screen.dart';
import '../features/dashboard/presentation/home_screen.dart';
import '../features/tasks/presentation/tasks_screen.dart';
import '../features/history/presentation/history_screen.dart';
import '../features/analytics/presentation/analytics_screen.dart';
import '../features/commitments/presentation/commitments_screen.dart';
import '../features/settings/presentation/settings_screen.dart';
import '../features/auth/domain/auth_provider.dart';
import 'shell_scaffold.dart';

final routerProvider = Provider<GoRouter>((ref) {
  // React to auth state changes
  final authState = ref.watch(authStateProvider);

  return GoRouter(
    initialLocation: '/home',
    redirect: (context, state) {
      final isLoggedIn = ref.read(currentUserProvider) != null;
      final isLoginRoute = state.matchedLocation == '/login';

      if (!isLoggedIn && !isLoginRoute) return '/login';
      if (isLoggedIn && isLoginRoute) return '/home';
      return null;
    },
    routes: [
      GoRoute(
        path: '/login',
        builder: (context, state) => const LoginScreen(),
      ),

      // Shell route wraps all main screens in the bottom nav scaffold
      ShellRoute(
        builder: (context, state, child) => ShellScaffold(child: child),
        routes: [
          GoRoute(
            path: '/home',
            builder: (context, state) => const HomeScreen(),
          ),
          GoRoute(
            path: '/tasks',
            builder: (context, state) => const TasksScreen(),
            routes: [
              GoRoute(
                path: ':id',
                builder: (context, state) => TaskDetailScreen(
                  taskId: state.pathParameters['id']!,
                ),
              ),
            ],
          ),
          GoRoute(
            path: '/history',
            builder: (context, state) => const HistoryScreen(),
          ),
          GoRoute(
            path: '/analytics',
            builder: (context, state) => const AnalyticsScreen(),
          ),
          GoRoute(
            path: '/commitments',
            builder: (context, state) => const CommitmentsScreen(),
          ),
          GoRoute(
            path: '/settings',
            builder: (context, state) => const SettingsScreen(),
          ),
        ],
      ),
    ],
  );
});
```

---

## 4.2 Shell Scaffold (Bottom Navigation)

`lib/app/shell_scaffold.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';

class ShellScaffold extends StatelessWidget {
  final Widget child;
  const ShellScaffold({super.key, required this.child});

  static const _tabs = [
    _Tab(label: 'Home', icon: Icons.home_outlined, activeIcon: Icons.home, path: '/home'),
    _Tab(label: 'Tasks', icon: Icons.check_circle_outline, activeIcon: Icons.check_circle, path: '/tasks'),
    _Tab(label: 'History', icon: Icons.history_outlined, activeIcon: Icons.history, path: '/history'),
    _Tab(label: 'Analytics', icon: Icons.bar_chart_outlined, activeIcon: Icons.bar_chart, path: '/analytics'),
  ];

  int _selectedIndex(BuildContext context) {
    final location = GoRouterState.of(context).matchedLocation;
    for (var i = 0; i < _tabs.length; i++) {
      if (location.startsWith(_tabs[i].path)) return i;
    }
    return 0;
  }

  @override
  Widget build(BuildContext context) {
    final index = _selectedIndex(context);
    return Scaffold(
      body: child,
      bottomNavigationBar: NavigationBar(
        selectedIndex: index,
        onDestinationSelected: (i) => context.go(_tabs[i].path),
        destinations: _tabs.map((t) => NavigationDestination(
          icon: Icon(t.icon),
          selectedIcon: Icon(t.activeIcon),
          label: t.label,
        )).toList(),
      ),
    );
  }
}

class _Tab {
  final String label;
  final IconData icon;
  final IconData activeIcon;
  final String path;
  const _Tab({
    required this.label,
    required this.icon,
    required this.activeIcon,
    required this.path,
  });
}
```

---

## 4.3 Shared Widgets

### CommitmentChip

`lib/shared/widgets/commitment_chip.dart`:

```dart
import 'package:flutter/material.dart';
import '../../app/theme.dart';
import '../../shared/models/commitment.dart';

class CommitmentChip extends StatelessWidget {
  final Commitment commitment;
  final bool selected;
  final VoidCallback? onTap;

  const CommitmentChip({
    super.key,
    required this.commitment,
    this.selected = false,
    this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final color = AppTheme.commitmentColors[
        commitment.colorIndex % AppTheme.commitmentColors.length];

    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
        decoration: BoxDecoration(
          color: selected ? color.withOpacity(0.2) : AppTheme.surface,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: selected ? color : Colors.transparent,
            width: 1.5,
          ),
        ),
        child: Row(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(commitment.emoji, style: const TextStyle(fontSize: 18)),
            const SizedBox(width: 8),
            Text(
              commitment.name,
              style: TextStyle(
                color: selected ? color : AppTheme.onSurface,
                fontWeight: selected ? FontWeight.w600 : FontWeight.normal,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
```

### DurationText

`lib/shared/widgets/duration_text.dart`:

```dart
import 'package:flutter/material.dart';
import '../../core/extensions/duration_extensions.dart';

class DurationText extends StatelessWidget {
  final Duration duration;
  final TextStyle? style;
  final bool timerFormat; // "02:41:18" vs "2h 41m"

  const DurationText({
    super.key,
    required this.duration,
    this.style,
    this.timerFormat = false,
  });

  @override
  Widget build(BuildContext context) {
    final text = timerFormat
        ? duration.toTimerDisplay()
        : duration.toHoursMinutes();
    return Text(text, style: style);
  }
}
```

### SyncStatusBadge

`lib/shared/widgets/sync_status_badge.dart`:

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../app/theme.dart';
import '../../shared/providers/connectivity_provider.dart';

class SyncStatusBadge extends ConsumerWidget {
  const SyncStatusBadge({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final isOnline = ref.watch(isOnlineProvider);
    return Row(
      mainAxisSize: MainAxisSize.min,
      children: [
        Icon(
          isOnline ? Icons.cloud_done_outlined : Icons.cloud_off_outlined,
          size: 14,
          color: isOnline ? AppTheme.success : AppTheme.muted,
        ),
        const SizedBox(width: 4),
        Text(
          isOnline ? 'Synced' : 'Offline',
          style: const TextStyle(fontSize: 12, color: AppTheme.muted),
        ),
      ],
    );
  }
}
```

### EmptyState

`lib/shared/widgets/empty_state.dart`:

```dart
import 'package:flutter/material.dart';
import '../../app/theme.dart';

class EmptyState extends StatelessWidget {
  final String emoji;
  final String title;
  final String? subtitle;
  final Widget? action;

  const EmptyState({
    super.key,
    required this.emoji,
    required this.title,
    this.subtitle,
    this.action,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(emoji, style: const TextStyle(fontSize: 48)),
            const SizedBox(height: 16),
            Text(
              title,
              style: Theme.of(context).textTheme.headlineMedium,
              textAlign: TextAlign.center,
            ),
            if (subtitle != null) ...[
              const SizedBox(height: 8),
              Text(
                subtitle!,
                style: const TextStyle(color: AppTheme.muted),
                textAlign: TextAlign.center,
              ),
            ],
            if (action != null) ...[
              const SizedBox(height: 24),
              action!,
            ],
          ],
        ),
      ),
    );
  }
}
```

---

## 4.4 Checklist — Shell Complete

- [ ] App launches to `/home` when logged in
- [ ] App redirects to `/login` when logged out
- [ ] Bottom navigation switches between Home / Tasks / History / Analytics
- [ ] Active tab indicator is correct
- [ ] `CommitmentChip` renders emoji + name with correct colour
- [ ] `SyncStatusBadge` shows offline when airplane mode is on
- [ ] All routes defined and navigable
