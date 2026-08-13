# Phase 0 — Project Setup

## 0.1 Prerequisites

Install in this order:

1. Flutter SDK (stable channel): https://docs.flutter.dev/get-started/install
2. Android Studio (for SDK + emulator)
3. Android SDK (via Android Studio SDK Manager)
4. VS Code with Flutter + Dart extensions (preferred editor)
5. Git

Verify setup:
```bash
flutter doctor
```
All items should be green except iOS (Android-only project).

---

## 0.2 Create the Project

```bash
flutter create personal_time_os --org com.yourname --platforms android
cd personal_time_os
git init
git add .
git commit -m "chore: initial flutter project"
```

Open in VS Code:
```bash
code .
```

---

## 0.3 pubspec.yaml — All Dependencies

Replace the `dependencies` and `dev_dependencies` sections in `pubspec.yaml`:

```yaml
dependencies:
  flutter:
    sdk: flutter

  # State management
  flutter_riverpod: ^2.5.1
  riverpod_annotation: ^2.3.5

  # Navigation
  go_router: ^13.2.0

  # Local database
  drift: ^2.18.0
  drift_flutter: ^0.2.0
  sqlite3_flutter_libs: ^0.5.0

  # Supabase
  supabase_flutter: ^2.5.0

  # Secure storage (for Supabase tokens)
  flutter_secure_storage: ^9.0.0

  # Connectivity
  connectivity_plus: ^6.0.3

  # UUID generation
  uuid: ^4.4.0

  # Date/time utilities
  intl: ^0.19.0

  # Icons
  cupertino_icons: ^1.0.8

dev_dependencies:
  flutter_test:
    sdk: flutter
  flutter_lints: ^3.0.0

  # Code generation
  build_runner: ^2.4.9
  drift_dev: ^2.18.0
  riverpod_generator: ^2.4.0
  json_serializable: ^6.8.0
```

After editing:
```bash
flutter pub get
```

---

## 0.4 Folder Structure

Create this exact structure inside `lib/`:

```
lib/
│
├── main.dart
│
├── app/
│   ├── app.dart              # Root MaterialApp + Riverpod
│   ├── router.dart           # GoRouter definition
│   └── theme.dart            # ThemeData
│
├── core/
│   ├── constants/
│   │   └── app_constants.dart
│   ├── errors/
│   │   └── app_error.dart
│   ├── extensions/
│   │   ├── datetime_extensions.dart
│   │   └── duration_extensions.dart
│   └── utils/
│       ├── date_utils.dart
│       └── time_formatter.dart
│
├── features/
│   ├── auth/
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
│   ├── timer/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── history/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── analytics/
│   │   ├── data/
│   │   ├── domain/
│   │   └── presentation/
│   │
│   ├── dashboard/
│   │   └── presentation/
│   │
│   └── settings/
│       └── presentation/
│
├── services/
│   ├── local_database/
│   │   ├── app_database.dart        # Drift database class
│   │   ├── app_database.g.dart      # Generated
│   │   └── daos/
│   │       ├── commitments_dao.dart
│   │       ├── tasks_dao.dart
│   │       ├── sessions_dao.dart
│   │       └── sync_queue_dao.dart
│   │
│   ├── supabase/
│   │   └── supabase_service.dart
│   │
│   └── sync/
│       └── sync_manager.dart
│
└── shared/
    ├── models/                      # Domain models
    ├── providers/                   # Shared Riverpod providers
    └── widgets/                     # Reusable widgets
```

Create all directories:
```bash
mkdir -p lib/app
mkdir -p lib/core/{constants,errors,extensions,utils}
mkdir -p lib/features/{auth,commitments,tasks,timer,history,analytics,dashboard,settings}/{data,domain,presentation}
mkdir -p lib/services/{local_database/daos,supabase,sync}
mkdir -p lib/shared/{models,providers,widgets}
```

---

## 0.5 Theme

`lib/app/theme.dart`:

```dart
import 'package:flutter/material.dart';

class AppTheme {
  // Brand colours — adjust to taste
  static const Color primary = Color(0xFF6366F1);      // Indigo
  static const Color surface = Color(0xFF1E1E2E);      // Dark surface
  static const Color background = Color(0xFF13131F);   // Dark background
  static const Color onSurface = Color(0xFFE2E8F0);
  static const Color muted = Color(0xFF64748B);
  static const Color success = Color(0xFF22C55E);
  static const Color warning = Color(0xFFF59E0B);
  static const Color error = Color(0xFFEF4444);

  // Commitment colours — one per commitment slot
  static const List<Color> commitmentColors = [
    Color(0xFF6366F1), // Indigo
    Color(0xFF22C55E), // Green
    Color(0xFFF59E0B), // Amber
    Color(0xFFEC4899), // Pink
    Color(0xFF14B8A6), // Teal
    Color(0xFFF97316), // Orange
    Color(0xFF8B5CF6), // Violet
    Color(0xFF06B6D4), // Cyan
  ];

  static ThemeData get dark {
    return ThemeData(
      useMaterial3: true,
      brightness: Brightness.dark,
      colorScheme: const ColorScheme.dark(
        primary: primary,
        surface: surface,
        background: background,
        onSurface: onSurface,
        error: error,
      ),
      scaffoldBackgroundColor: background,
      cardTheme: CardTheme(
        color: surface,
        elevation: 0,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(16),
        ),
      ),
      bottomNavigationBarTheme: const BottomNavigationBarThemeData(
        backgroundColor: surface,
        selectedItemColor: primary,
        unselectedItemColor: muted,
        type: BottomNavigationBarType.fixed,
      ),
      textTheme: const TextTheme(
        displayLarge: TextStyle(
          fontSize: 48,
          fontWeight: FontWeight.w300,
          color: onSurface,
          letterSpacing: -1,
        ),
        headlineMedium: TextStyle(
          fontSize: 24,
          fontWeight: FontWeight.w600,
          color: onSurface,
        ),
        titleMedium: TextStyle(
          fontSize: 16,
          fontWeight: FontWeight.w500,
          color: onSurface,
        ),
        bodyMedium: TextStyle(
          fontSize: 14,
          color: onSurface,
        ),
        labelSmall: TextStyle(
          fontSize: 12,
          color: muted,
          letterSpacing: 0.5,
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          backgroundColor: primary,
          foregroundColor: Colors.white,
          minimumSize: const Size(double.infinity, 52),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(14),
          ),
          textStyle: const TextStyle(
            fontSize: 16,
            fontWeight: FontWeight.w600,
          ),
        ),
      ),
    );
  }
}
```

---

## 0.6 main.dart

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:supabase_flutter/supabase_flutter.dart';
import 'app/app.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  await Supabase.initialize(
    url: const String.fromEnvironment('SUPABASE_URL'),
    anonKey: const String.fromEnvironment('SUPABASE_ANON_KEY'),
  );

  runApp(
    const ProviderScope(
      child: PersonalTimeOsApp(),
    ),
  );
}
```

> **Note:** Supabase credentials are passed via `--dart-define` at build time.
> Never hardcode them. During development:
> ```bash
> flutter run \
>   --dart-define=SUPABASE_URL=https://xxxx.supabase.co \
>   --dart-define=SUPABASE_ANON_KEY=your-anon-key
> ```

---

## 0.7 app.dart

```dart
import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'router.dart';
import 'theme.dart';

class PersonalTimeOsApp extends ConsumerWidget {
  const PersonalTimeOsApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(routerProvider);

    return MaterialApp.router(
      title: 'Personal Time OS',
      theme: AppTheme.dark,
      routerConfig: router,
      debugShowCheckedModeBanner: false,
    );
  }
}
```

---

## 0.8 Git Branching Convention

```
main          — stable, always runnable
develop       — integration branch
feature/*     — one feature per branch
fix/*         — bug fixes
```

Commit message format:
```
feat: add persistent session timer
fix: restore active session after restart
chore: add drift database setup
refactor: extract analytics into service
```

---

## 0.9 Checklist — Phase 0 Complete

- [ ] `flutter doctor` all green (Android)
- [ ] Project created and opens on emulator/device
- [ ] All packages installed (`flutter pub get`)
- [ ] Folder structure created
- [ ] Theme applied — dark background visible
- [ ] Git initialized, first commit pushed
