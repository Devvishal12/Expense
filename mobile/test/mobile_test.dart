import 'package:expense_mobile/storage_native.dart';
import 'dart:io';
import 'package:expense_mobile/main.dart';
import 'package:expense_mobile/ledger.dart';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('calculator, paise, split, transfers and disk round trip', () {
    expect(calculate('12+8×3'), 3600);
    expect(calculate('1÷3'), 33);
    expect(calculate('10÷0'), isNull);
    expect(calculate('0.1+0.2'), 30);
    final dir = Directory.systemTemp.createTempSync();
    addTearDown(() => dir.deleteSync(recursive: true));
    final file = File('${dir.path}/ledger.json');
    final l = fileLedger(file);
    l.books.add({
      'name': 'Home',
      'members': ['You', 'A', 'B'],
    });
    l.post({
      'mode': 2,
      'wallet': 'Cash',
      'to': 'Bank',
      'payer': 'You',
      'cost': 600,
    });
    expect(l.balance('Bank'), 600);
    expect(l.balance('Cash'), -600);
    l.post({
      'book': 1,
      'mode': 1,
      'wallet': 'Bank',
      'payer': 'You',
      'split': ['You', 'A', 'B'],
      'cost': 101,
    });
    final db = fileLedger(file);
    expect(db.balance('Bank'), 499);
    db.post({
      'mode': 3,
      'book': 1,
      'payer': 'A',
      'receiver': 'You',
      'cost': 34,
      'wallet': 'Bank',
    });
    expect(db.balance('Bank'), 533);
    expect(db.shares(1)['A'], 0);
    db.change(() => db.records.removeAt(0));
    expect(db.shares(1), {'You': 67, 'A': -34, 'B': -33});
  });
  testWidgets('Record, books, accounts and analysis', (t) async {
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
    for (final f in ['DM Sans', 'Bricolage Grotesque', 'JetBrains Mono']) {
      final loader = FontLoader(f)..addFont(
        rootBundle.load('assets/fonts/' + f.replaceAll(' ', '') + '.ttf'),
      );
      await loader.load();
    }
    final db = Ledger();
    db.wallets['Bank'] = 2500000;
    db.books.add({
      'name': 'Goa',
      'members': ['You', 'Priya', 'Aman'],
      'type': 'Trip',
      'target': 0,
    });
    for (int i = 0; i < 5; i++) {
      db.post({
        'book': i == 0 ? 0 : 1,
        'name': ['Salary', 'Hotel', 'Train tickets', 'Lunch', 'Groceries'][i],
        'cost': [3400000, 560000, 321000, 85000, 165000][i],
        'mode': i == 0 ? 0 : 1,
        'cat': [0, 2, 1, 0, 3][i],
        'payer': i == 2 ? 'Priya' : 'You',
        'wallet': 'Bank',
        'split': ['You', 'Priya', 'Aman'],
        'date': dayKey(DateTime.now()),
      });
    }
    await t.pumpWidget(Expense(db));
    Future<void> snap(String name) async {
      await t.pumpAndSettle();
      // The host has no native session storage. Let its temporary
      // notification clear before capturing or tapping the app bar.
      await t.pump(const Duration(seconds: 5));
      await t.pumpAndSettle();
      if (const bool.fromEnvironment('PREVIEW'))
        await expectLater(
          find.byType(MaterialApp),
          matchesGoldenFile('preview/$name.png'),
        );
    }

    Future<void> tap(Finder finder) async {
      await t.tap(finder.first);
      await t.pumpAndSettle();
    }

    await snap('Records');
    await tap(find.byTooltip('New record'));
    for (final k in '1250+50'.split('')) {
      await tap(find.text(k));
    }
    await snap('Add');
    await tap(find.text('✓  Save'));
    expect(db.records.first['cost'], 130000);
    for (final name in ['Books', 'Analysis', 'Budgets', 'Accounts']) {
      await tap(find.text(name).last);
      if (name == 'Books') await tap(find.text('Goa'));
      await snap(name);
    }
    await tap(find.byTooltip('New record'));
    await tap(find.text('Transfer'));
    await tap(find.text('9'));
    await snap('Transfer');
    await tap(find.text('✓  Save'));
    expect(db.balance('Cash'), -130900);
    await tap(find.text('Books').last);
    await tap(find.text('New book'));
    await t.enterText(find.byType(TextField).first, 'Home');
    await tap(find.text('Create / save'));
    expect(db.books.last['name'], 'Home');
    // Let the delayed system font change message arrive and repaint so no
    // transient callback is left when the widget tree is disposed.
    await t.runAsync(() => Future<void>.delayed(Duration.zero));
    await t.pump();
  });
}
