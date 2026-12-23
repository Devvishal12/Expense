import 'dart:convert';
import 'package:expense_mobile/main.dart';
import 'package:expense_mobile/ledger.dart';
import 'package:expense_mobile/ui/notify.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  testWidgets('Monthly budget limit, red banner, popup and limit editing', (
    t,
  ) async {
    t.view.physicalSize = const Size(780, 1688);
    t.view.devicePixelRatio = 2;
    final db = Ledger(
      initial: jsonEncode({
        'wallets': {'Cash': 0, 'Bank': 0, 'Savings': 0},
        'books': [
          {
            'name': 'Personal',
            'type': 'Personal',
            'members': ['You'],
            'target': 0,
          },
        ],
        'records': [
          {
            'id': 1,
            'book': 0,
            'mode': 1,
            'cat': 0,
            'wallet': 'Cash',
            'payer': 'You',
            'split': ['You'],
            'cost': 8000,
            'date': dayKey(DateTime.now()),
            'name': 'Food',
          },
        ],
        'limits': [650000, 450000, 1000000, 400000],
        'budgetRed': jsonEncode({
          'account': 'local',
          'limit': 10000,
          'threshold': 80,
          'entries': <String, dynamic>{},
          'dismissed': '',
        }),
      }),
    );

    Future<void> tap(Finder finder) async {
      await t.tap(finder.first);
      await t.pumpAndSettle();
    }

    await t.pumpWidget(Expense(db));
    await t.pumpAndSettle();

    // Seeding existing records must not show an old popup or warning.
    expect(find.byKey(const Key('notice_card')), findsNothing);
    expect(find.textContaining('₹80 of ₹100'), findsNothing);
    expect(find.textContaining('over budget'), findsNothing);

    // Add ₹25 through the calculator. Spending becomes ₹105 of ₹100.
    await tap(find.byTooltip('New record'));
    for (final k in '25'.split('')) {
      await tap(find.text(k));
    }
    await tap(find.text('✓  Save'));

    // Heads-up banner shows the over-budget message and the red banner is
    // behind it on Records.
    expect(find.byKey(const Key('notice_card')), findsOneWidget);
    expect(find.text('₹5 over budget · Balance −₹5'), findsWidgets);

    // Auto close: the persistent red banner stays on Records.
    await t.pump(const Duration(seconds: 5));
    await t.pumpAndSettle();
    expect(find.byKey(const Key('notice_card')), findsNothing);
    expect(find.text('₹5 over budget · Balance −₹5'), findsOneWidget);

    // Budgets shows the red banner and the monthly limit card.
    await tap(find.text('Budgets').last);
    expect(find.text('Monthly budget'), findsOneWidget);
    expect(find.text('₹105 spent of ₹100'), findsOneWidget);
    expect(find.text('₹5 over budget · Balance −₹5'), findsWidgets);
    expect(find.text('Edit limit'), findsOneWidget);

    // Raise the limit to ₹200. Spending is now inside the limit, so the red
    // banner and popup state disappear.
    await tap(find.text('Edit limit'));
    await t.enterText(find.byKey(const Key('monthlyLimitField')), '200');
    await tap(find.text('Create / save'));
    expect(find.text('₹105 spent of ₹200'), findsOneWidget);
    expect(find.textContaining('over budget'), findsNothing);

    // Add ₹70. Spending becomes ₹175 (87.5%), so the early warning appears.
    await tap(find.byTooltip('New record'));
    for (final k in '70'.split('')) {
      await tap(find.text(k));
    }
    await tap(find.text('✓  Save'));
    expect(find.text('₹175 of ₹200 used · ₹25 left'), findsOneWidget);
    expect(find.text('Budget warning'), findsOneWidget);
    NotificationService.instance.dismissAll();
    await t.pumpAndSettle();
  });
}
