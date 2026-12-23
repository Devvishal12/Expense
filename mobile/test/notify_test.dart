import 'package:expense_mobile/ui/notify.dart';
import 'package:expense_mobile/ui/notify_debug.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  Future<GlobalKey<NavigatorState>> pumpHost(
    WidgetTester t, {
    bool disableAnimations = false,
    Widget? home,
  }) async {
    final key = GlobalKey<NavigatorState>();
    t.view.physicalSize = const Size(780, 1688);
    t.view.devicePixelRatio = 2;
    // Notch safe area: 44 logical pixels at the top (88 physical).
    t.view.padding = const FakeViewPadding(top: 88);
    NotificationService.instance.attach(key);
    await t.pumpWidget(
      MaterialApp(
        navigatorKey: key,
        builder:
            (context, child) => MediaQuery(
              data: MediaQuery.of(
                context,
              ).copyWith(disableAnimations: disableAnimations),
              child: child!,
            ),
        home: home ?? const Scaffold(body: Center(child: Text('Home'))),
      ),
    );
    await t.pump();
    return key;
  }

  tearDown(() => NotificationService.instance.dismissAll());

  testWidgets('shows a top notification, dedupes and auto closes', (t) async {
    await pumpHost(t);
    final service = NotificationService.instance;
    service.expense('Expense added', 'Coffee · ₹120', onTap: () {});
    service.expense('Expense added', 'Coffee · ₹120', onTap: () {});
    await t.pump();
    await t.pumpAndSettle();
    expect(find.text('Expense added'), findsOneWidget);
    expect(find.text('Coffee · ₹120'), findsOneWidget);
    expect(service.visibleCount, 1);

    // The card sits below the top safe area padding (44) plus 12.
    final card = t.getRect(find.byKey(const Key('notice_card')));
    expect(card.top, closeTo(56, 0.5));

    // Auto close after 4.5s, with no manual dismissal.
    await t.pump(const Duration(seconds: 5));
    await t.pumpAndSettle();
    expect(find.text('Expense added'), findsNothing);
    expect(service.visibleCount, 0);
  });

  testWidgets('keeps at most three visible and queues the rest', (t) async {
    await pumpHost(t);
    final service = NotificationService.instance;
    for (final n in ['One', 'Two', 'Three', 'Four']) {
      service.success(n);
    }
    await t.pump();
    await t.pumpAndSettle();
    expect(find.byKey(const Key('notice_card')), findsNWidgets(3));
    expect(service.visibleCount, 3);
    expect(service.queuedCount, 1);
    expect(find.text('Four'), findsNothing);

    // Dismiss all clears visible and queued notices.
    service.dismissAll();
    await t.pump();
    expect(find.byKey(const Key('notice_card')), findsNothing);
    expect(service.visibleCount, 0);
    expect(service.queuedCount, 0);
  });

  testWidgets('tap runs onTap and swipe up dismisses', (t) async {
    await pumpHost(t);
    final service = NotificationService.instance;
    var tapped = 0;
    service.reminder('Rent due', '₹12,000 · Home', onTap: () => tapped++);
    await t.pump();
    await t.pumpAndSettle();
    await t.tap(find.byKey(const Key('notice_card')));
    await t.pumpAndSettle();
    expect(tapped, 1);
    expect(find.text('Rent due'), findsNothing);

    service.paisa('You spent ₹240 on Travel.');
    await t.pump();
    await t.pumpAndSettle();
    expect(find.text('Paisa'), findsOneWidget);
    await t.drag(find.byKey(const Key('notice_card')), const Offset(0, -90));
    await t.pumpAndSettle();
    expect(find.text('Paisa'), findsNothing);
  });

  testWidgets('palette follows Light and Dark and respects reduce motion', (
    t,
  ) async {
    await pumpHost(t, disableAnimations: true);
    final service = NotificationService.instance;
    service.brightnessOverride = Brightness.light;
    service.paisa('Light theme check');
    await t.pump();
    await t.pumpAndSettle();
    expect(find.text('Light theme check'), findsOneWidget);
    Container card = t.widget<Container>(find.byKey(const Key('notice_card')));
    BoxDecoration deco = card.decoration! as BoxDecoration;
    expect(deco.color, const Color(0xFFFFFFFF));
    expect(deco.borderRadius, BorderRadius.circular(16));
    expect(deco.boxShadow!.first.color, const Color(0xFF1B1B1F));
    expect(deco.boxShadow!.first.offset, const Offset(3, 3));

    service.dismissAll();
    await t.pump();

    service.brightnessOverride = Brightness.dark;
    service.success('Dark theme check');
    await t.pump();
    await t.pumpAndSettle();
    expect(find.text('Dark theme check'), findsOneWidget);
    card = t.widget<Container>(find.byKey(const Key('notice_card')));
    deco = card.decoration! as BoxDecoration;
    expect(deco.color, const Color(0xFF1F1C27));
    expect(deco.boxShadow!.first.color, const Color(0xFF000000));

    service.dismissAll();
    service.brightnessOverride = null;
    await t.pump();
  });

  testWidgets('budget action pill is at least 44 and runs onAction', (t) async {
    await pumpHost(t);
    final service = NotificationService.instance;
    var acted = 0;
    service.budget(
      'Budget warning',
      '₹80 of ₹100 used · ₹20 left',
      actionLabel: 'Dismiss',
      onAction: () => acted++,
    );
    await t.pump();
    await t.pumpAndSettle();
    final size = t.getSize(find.byKey(const Key('notice_action')));
    expect(size.height, greaterThanOrEqualTo(44));
    expect(size.width, greaterThanOrEqualTo(44));
    await t.tap(find.byKey(const Key('notice_action')));
    await t.pumpAndSettle();
    expect(acted, 1);
    expect(find.text('Budget warning'), findsNothing);
  });

  testWidgets('debug screen shows one button per kind', (t) async {
    await pumpHost(t, home: const NotificationDebugScreen());
    for (final label in [
      'Expense added',
      'Budget alert',
      'Budget warning',
      'Reminder',
      'Success',
      'Error',
      'Paisa AI',
    ]) {
      expect(find.widgetWithText(FilledButton, label), findsOneWidget);
    }
    await t.tap(find.widgetWithText(FilledButton, 'Expense added'));
    await t.pump();
    await t.pumpAndSettle();
    expect(find.byKey(const Key('notice_card')), findsOneWidget);
    NotificationService.instance.dismissAll();
    await t.pump();
  });
}
