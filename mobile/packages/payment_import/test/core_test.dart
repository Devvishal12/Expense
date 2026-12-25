import 'dart:io';

import 'package:flutter_test/flutter_test.dart';

import '../lib/payment.dart';
import '../lib/local_book.dart';
import '../lib/budget_red.dart';

String sms(String amount, int n) =>
    'A/c XX123 debited ₹$amount to Tea Shop via UPI on 01/04/2026 09:30 Ref ${100000000000 + n}. Avl Bal INR 700';
final now = DateTime.utc(2026, 4, 2);
void main() {
  for (final (i, text) in [
    'Sam sent you Rs20 via UPI',
    'Paid INR20 to your account',
    'OTP 121212 paid Rs 20',
    'UPI debit failed paid Rs20',
    'pending paid INR20',
    'Refund pending INR20',
    'Avl Bal INR 100',
    'INR 20 credited',
    'Sent you INR20 cashback',
    'Movie tonight',
    'Paid Rs2.345',
    'Rs20 will be debited',
    'UPI Rs20 not debited',
    'Paid Rs0',
    'Paid Rs1,2',
    'INR 20 received via UPI',
    'Offer paid INR30',
  ].indexed) {
    test('ignore synthetic $i', () => expect(parsePayment(text), isNull));
  }
  for (final amount in ['₹1,23,456.70', 'Rs. 123,456.7', 'INR123456.70']) {
    test(amount, () => expect(parsePayment('Paid $amount')!.paise, 12345670));
  }
  test('fields', () {
    final p = parsePayment(sms('20', 1))!;
    expect(p.strong, isTrue);
    expect(p.merchant, 'Tea Shop');
    expect(p.time, DateTime.utc(2026, 4, 1, 4));
    expect(p.localReference, '100000000001');
  });
  late Directory dir;
  late File f;
  late LocalBook b;
  setUp(() {
    dir = Directory.systemTemp.createTempSync();
    f = File('${dir.path}/state');
    b = LocalBook(f, 'a', 10000);
  });
  tearDown(() => dir.deleteSync(recursive: true));
  Result send(
    String text,
    String id, {
    bool enabled = true,
    bool allowed = true,
    bool eligible = true,
    bool trusted = true,
  }) => b.receive(
    text,
    eligible: eligible,
    enabled: enabled,
    permission: allowed,
    trustedSender: trusted,
    now: now,
    eventId: id,
  );
  test('budget sequence and bank/app redelivery', () {
    expect(send(sms('100', 1), 'a').popup, 'Limit reached · ₹0 left');
    expect(send(sms('1', 2), 'b').popup, '₹1 over budget · Balance −₹1');
    expect(send(sms('20', 3), 'c').popup, '₹21 over budget · Balance −₹21');
    final r = send(
      'Paid Rs.20 via UPI on 01-04-26 09:30 UTR:100000000003',
      'd',
    );
    expect(r.outcome, Outcome.duplicate);
    expect(r.popup, isNull);
    expect(b.budget.status(now).spent, 12100);
  });
  test('equal distinct amounts', () {
    for (var i = 1; i <= 2; i++) {
      expect(send(sms('20', i), 'e$i').outcome, Outcome.saved);
    }
    expect(b.budget.status(now).spent, 4000);
  });
  test('restart and local offline retry', () {
    send(sms('101', 1), 'a');
    b = LocalBook(f, 'a', 10000);
    expect(send(sms('101', 1), 'a').popup, isNull);
    expect(send(sms('101', 1), 'b').outcome, Outcome.duplicate);
    expect(b.budget.entries.length, 1);
    expect(f.readAsStringSync(), isNot(contains('XX123')));
  });
  test('account switch', () {
    for (final a in ['a', 'b', 'a']) {
      b = LocalBook(f, a, 10000);
      send(sms('20', 1), 'x');
      expect(b.budget.entries.length, 1);
    }
    expect(LocalBook(f, 'b', 10000).budget.entries.length, 1);
  });
  test('permission denial revoke and off', () {
    expect(send(sms('1', 1), 'a', allowed: false).outcome, Outcome.blocked);
    send(sms('1', 2), 'b');
    expect(send(sms('1', 3), 'c', allowed: false).outcome, Outcome.blocked);
    expect(send(sms('1', 4), 'd', enabled: false).outcome, Outcome.blocked);
    expect(send(sms('1', 5), 'e', eligible: false).outcome, Outcome.blocked);
    expect(b.budget.entries.length, 1);
  });
  test('review does not count', () {
    for (final s in [
      'Refunded Rs20',
      'Paid Rs20',
      'Paid Rs20 on 31/02/26 12:00',
      sms('20', 1).replaceFirst('Ref', ''),
    ]) {
      expect(send(s, 'r').outcome, Outcome.review);
    }
    expect(send(sms('20', 1), 'r', trusted: false).outcome, Outcome.review);
    expect(b.budget.entries, isEmpty);
  });
  test('manual overlap', () {
    b.save(
      Payment(
        2000,
        now.subtract(const Duration(days: 1)),
        null,
        null,
        Direction.debit,
        false,
      ),
      id: 'manual',
      confirmed: true,
      manual: true,
      now: now,
    );
    expect(send(sms('20', 1), 'new').outcome, Outcome.review);
    expect(b.budget.entries.length, 1);
  });
  test('late and rollover', () {
    final r = send(
      sms('101', 1).replaceFirst('01/04/2026 09:30', '31/03/2026 23:59'),
      'x',
    );
    expect(r.popup, isNull);
    expect(b.budget.spentFor('2026-03'), 10100);
    expect(
      b.budget.status(DateTime.utc(2026, 3, 31, 18, 29)).redBanner,
      isTrue,
    );
    expect(
      b.budget.status(DateTime.utc(2026, 3, 31, 18, 30)).redBanner,
      isFalse,
    );
    expect(istDay(now), '2026-04-02');
  });
  test('correct undo replay', () {
    send(sms('101', 1), 'x');
    b.correct('x', 9900, now);
    expect(b.budget.status(now).redBanner, isFalse);
    b.correct('x', 0, now);
    expect(send(sms('101', 1), 'y').outcome, Outcome.duplicate);
    expect(b.budget.entries, isEmpty);
  });

  test('two no-reference payments need separate confirmations', () {
    final p = parsePayment('Paid Rs20 on 01-04-2026 10:00')!;
    for (final id in ['a', 'b']) {
      expect(
        b.save(p, id: id, now: now, trusted: true).outcome,
        Outcome.review,
      );
      expect(
        b.save(p, id: id, now: now, confirmed: true).outcome,
        Outcome.saved,
      );
      expect(
        b.save(p, id: id, now: now, confirmed: true).outcome,
        Outcome.duplicate,
      );
    }
    expect(b.budget.status(now).spent, 4000);
  });
  test('conflicting reference never overwrites', () {
    send(sms('20', 1), 'x');
    expect(send(sms('30', 1), 'y').outcome, Outcome.review);
    expect(b.budget.status(now).spent, 2000);
  });
  test('failed write has no alert or saved entry', () {
    Directory('${f.path}.tmp').createSync();
    expect(() => send(sms('101', 1), 'x'), throwsA(isA<FileSystemException>()));
    expect(b.budget.entries, isEmpty);
    Directory('${f.path}.tmp').deleteSync();
    expect(send(sms('101', 1), 'x').popup, isNotNull);
  });
}
