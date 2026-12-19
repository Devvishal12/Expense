import 'package:expense_mobile/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Browse and add a private expense', (t) async {
    t.view.physicalSize = const Size(780, 1688);
    t.view.devicePixelRatio = 2;
    for (final f in ['Inter', 'MaterialIcons']) {
      final loader = FontLoader(f)..addFont(
        rootBundle.load(
          f == 'Inter' ? 'assets/Inter.ttf' : 'fonts/MaterialIcons-Regular.otf',
        ),
      );
      await loader.load();
    }
    await t.pumpWidget(const Expense());
    Future<void> snap(String name) async {
      await t.pumpAndSettle();
      if (const bool.fromEnvironment('PREVIEW'))
        await expectLater(
          find.byType(MaterialApp),
          matchesGoldenFile('preview/$name.png'),
        );
    }

    await snap('Home');
    expect(find.text('₹18,420'), findsOneWidget);
    await t.tap(find.text('Money Wrapped'));
    await snap('Wrapped');
    await t.tap(find.byIcon(Icons.close));
    await t.pumpAndSettle();
    for (final name in ['Groups', 'Budgets', 'Activity']) {
      await t.tap(find.text(name).last);
      await snap(name);
    }
    await t.tap(find.byTooltip('Add expense'));
    await snap('Add');
    await t.enterText(find.byType(TextFormField).first, '150');
    await t.enterText(find.byType(TextFormField).last, 'Petrol');
    await t.tap(find.text('Save expense'));
    await t.pumpAndSettle();
    expect(find.text('Petrol'), findsOneWidget);
    await t.tap(find.text('Home'));
    await t.pumpAndSettle();
    expect(find.text('₹18,570'), findsOneWidget);
  });
}
