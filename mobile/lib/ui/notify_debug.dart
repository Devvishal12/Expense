import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';

import 'notify.dart';

/// Debug-only screen to preview every notification kind in Light and Dark.
/// This screen is referenced only inside a kDebugMode branch.
class NotificationDebugScreen extends StatefulWidget {
  const NotificationDebugScreen({super.key});
  @override
  State<NotificationDebugScreen> createState() =>
      _NotificationDebugScreenState();
}

class _NotificationDebugScreenState extends State<NotificationDebugScreen> {
  Brightness _brightness = Brightness.dark;

  @override
  void initState() {
    super.initState();
    _apply();
  }

  @override
  void dispose() {
    NotificationService.instance.brightnessOverride = null;
    super.dispose();
  }

  void _apply() {
    NotificationService.instance.brightnessOverride = _brightness;
  }

  void _set(Brightness value) {
    setState(() => _brightness = value);
    _apply();
  }

  @override
  Widget build(BuildContext context) {
    assert(kDebugMode, 'Notification debug screen is for debug builds only.');
    final dark = _brightness == Brightness.dark;
    final page = dark ? const Color(0xFF15131A) : const Color(0xFFFFF8EE);
    final text = dark ? const Color(0xFFF6F1FF) : const Color(0xFF1B1B1F);
    final service = NotificationService.instance;
    final buttons = <(String, VoidCallback)>[
      (
        'Expense added',
        () => service.expense(
          'Expense added',
          'Coffee · ₹120 · Cash',
          onTap: () {},
        ),
      ),
      (
        'Budget alert',
        () => service.budget(
          '₹5 over budget · Balance −₹5',
          'Monthly budget · ₹105 spent of ₹100',
        ),
      ),
      (
        'Budget warning',
        () => service.budget(
          'Budget warning',
          '₹80 of ₹100 used · ₹20 left',
          actionLabel: 'Dismiss',
          onAction: () {},
        ),
      ),
      (
        'Reminder',
        () => service.reminder(
          'Rent due tomorrow',
          '₹12,000 · Home budget',
          onTap: () {},
        ),
      ),
      ('Success', () => service.success('Saved to your account')),
      (
        'Error',
        () => service.error('Could not save. Reload or check storage.'),
      ),
      ('Paisa AI', () => service.paisa('You spent ₹1,240 on Food this month.')),
    ];
    return Theme(
      data: ThemeData(
        brightness: _brightness,
        scaffoldBackgroundColor: page,
        appBarTheme: AppBarTheme(backgroundColor: page, foregroundColor: text),
        textTheme: ThemeData(brightness: _brightness).textTheme.apply(
          fontFamily: 'DM Sans',
          bodyColor: text,
          displayColor: text,
        ),
      ),
      child: Scaffold(
        appBar: AppBar(
          title: const Text('Notification debug'),
          actions: [
            ChoiceChip(
              label: const Text('Light'),
              selected: !dark,
              onSelected: (_) => _set(Brightness.light),
            ),
            const SizedBox(width: 6),
            ChoiceChip(
              label: const Text('Dark'),
              selected: dark,
              onSelected: (_) => _set(Brightness.dark),
            ),
            const SizedBox(width: 12),
          ],
        ),
        body: SingleChildScrollView(
          padding: const EdgeInsets.all(16),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Text(
                'Tap a button to preview the heads-up banner.',
                style: TextStyle(color: text, fontSize: 14),
              ),
              const SizedBox(height: 16),
              for (final (label, action) in buttons)
                Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: FilledButton(
                    style: FilledButton.styleFrom(
                      minimumSize: const Size.fromHeight(48),
                    ),
                    onPressed: action,
                    child: Text(label),
                  ),
                ),
              const SizedBox(height: 8),
              OutlinedButton(
                style: OutlinedButton.styleFrom(
                  minimumSize: const Size.fromHeight(48),
                ),
                onPressed: service.dismissAll,
                child: const Text('Clear all'),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
