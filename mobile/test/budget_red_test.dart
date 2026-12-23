import 'package:expense_mobile/budget_red.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  // 23 Dec 2026, 12:00 IST.
  final now = DateTime.utc(2026, 12, 23, 6, 30);
  const limit = 10000; // ₹100

  MonthlyBudgetTracker tracker({int threshold = 80}) {
    final t = MonthlyBudgetTracker(
      account: 'qa-user',
      limit: limit,
      thresholdPercent: threshold,
    );
    return t;
  }

  BudgetAlert pay(
    MonthlyBudgetTracker t,
    String id,
    int rupees, {
    DateTime? at,
    Object? day,
  }) {
    final when = at ?? now;
    return t.record(
      id: id,
      occurred: day ?? when,
      amount: rupees * 100,
      now: when,
    );
  }

  test('₹100 → ₹101 → ₹121 gives updated red popup for each new payment', () {
    final t = tracker();
    final first = pay(t, 'p1', 80);
    expect(first.popup, isNull);
    expect(first.warning, '₹80 of ₹100 used · ₹20 left');
    expect(first.status.redBanner, isFalse);

    final second = pay(t, 'p2', 20);
    expect(second.popup, 'Limit reached · ₹0 left');
    expect(second.status.redBanner, isTrue);
    expect(second.status.bannerText, 'Limit reached · ₹0 left');

    final third = pay(t, 'p3', 1);
    expect(third.popup, '₹1 over budget · Balance −₹1');
    expect(third.status.overBy, 100);
    expect(third.status.bannerText, '₹1 over budget · Balance −₹1');

    final fourth = pay(t, 'p4', 20);
    expect(fourth.popup, '₹21 over budget · Balance −₹21');
    expect(fourth.status.remaining, -2100);
  });

  test('duplicate sync of the same payment never repeats a popup', () {
    final t = tracker();
    pay(t, 'p1', 100);
    pay(t, 'p2', 1);
    final again = pay(t, 'p1', 100);
    expect(again.popup, isNull);
    expect(again.warning, isNull);
    expect(again.status.spent, 10100);
    final retry = pay(t, 'p2', 1);
    expect(retry.popup, isNull);
    expect(retry.status.spent, 10100);
  });

  test('two separate payments of the same amount both count', () {
    final t = tracker();
    final a = pay(t, 'p1', 60);
    expect(a.popup, isNull);
    final b = pay(t, 'p2', 60);
    expect(b.popup, '₹20 over budget · Balance −₹20');
    expect(b.status.spent, 12000);
  });

  test('refund to ₹95 clears the red banner and keeps ₹5 remaining', () {
    final t = tracker();
    pay(t, 'p1', 101);
    pay(t, 'p2', 20);
    expect(t.status(now).over, isTrue);

    final refund = t.record(
      id: 'r1',
      occurred: now,
      amount: -2600, // ₹121 - ₹26 = ₹95
      now: now,
    );
    expect(refund.popup, isNull);
    expect(refund.status.over, isFalse);
    expect(refund.status.redBanner, isFalse);
    expect(refund.status.remaining, 500);
    // ₹95 is back inside the limit but above the 80% threshold.
    expect(refund.status.warning, isTrue);
  });

  test('exact limit is reached, not over', () {
    final t = tracker();
    pay(t, 'p1', 100);
    final s = t.status(now);
    expect(s.reached, isTrue);
    expect(s.over, isFalse);
    expect(s.remaining, 0);
    expect(s.bannerText, 'Limit reached · ₹0 left');
  });

  test('threshold setting and dismissal control the early warning', () {
    final t = tracker(threshold: 90);
    expect(pay(t, 'p1', 80).warning, isNull);
    final w = pay(t, 'p2', 10);
    expect(w.warning, '₹90 of ₹100 used · ₹10 left');
    t.dismissWarning(now);
    expect(t.status(now).warningVisible, isFalse);
    expect(pay(t, 'p3', 1).warning, isNull);

    final off = tracker(threshold: 0);
    expect(pay(off, 'p1', 80).warning, isNull);
  });

  test('account switch hides and clears the previous account state', () {
    final t = tracker();
    pay(t, 'p1', 101);
    expect(t.status(now).over, isTrue);

    final other = t.record(
      id: 'p2',
      occurred: now,
      amount: 500,
      now: now,
      accountId: 'other-user',
    );
    expect(other.status.spent, 500);
    expect(other.status.redBanner, isFalse);
    expect(other.popup, isNull);

    final back = t.record(
      id: 'p3',
      occurred: now,
      amount: 0,
      now: now,
      accountId: 'qa-user',
    );
    expect(back.status.spent, 0);
    expect(back.status.redBanner, isFalse);
  });

  test('restart keeps state and does not alert old payments again', () {
    final t = tracker();
    pay(t, 'p1', 101);
    final saved = t.toJson();

    final restarted = MonthlyBudgetTracker.fromJson(saved);
    expect(restarted.status(now).overBy, 100);
    final duplicate = restarted.record(
      id: 'p1',
      occurred: now,
      amount: 10100,
      now: now,
    );
    expect(duplicate.popup, isNull);
    expect(duplicate.status.spent, 10100);

    final next = restarted.record(
      id: 'p2',
      occurred: now,
      amount: 1000,
      now: now,
    );
    expect(next.popup, '₹11 over budget · Balance −₹11');
  });

  test('month rollover starts the budget fresh in IST', () {
    final t = tracker();
    pay(t, 'p1', 101);
    expect(t.status(now).over, isTrue);

    // 31 Dec 2026 23:59 IST is still December.
    final decEnd = DateTime.utc(2026, 12, 31, 18, 29);
    expect(t.status(decEnd).over, isTrue);
    // 1 Jan 2027 00:00 IST starts January.
    final janStart = DateTime.utc(2026, 12, 31, 18, 30);
    expect(istMonth(janStart), '2027-01');
    final fresh = t.status(janStart);
    expect(fresh.spent, 0);
    expect(fresh.remaining, limit);
    expect(fresh.redBanner, isFalse);

    final jan = t.record(
      id: 'p2',
      occurred: janStart,
      amount: 3500,
      now: janStart,
    );
    expect(jan.status.spent, 3500);
    expect(jan.popup, isNull);
  });

  test('late-arriving transaction counts in its own month only', () {
    final t = tracker();
    pay(t, 'p1', 60);

    // December payment synced later still counts and alerts in December.
    final late = t.record(
      id: 'p2',
      occurred: '2026-12-20',
      amount: 5000,
      now: now,
    );
    expect(late.late, isFalse);
    expect(late.popup, '₹10 over budget · Balance −₹10');

    // A November payment must not affect December.
    final old = t.record(
      id: 'p3',
      occurred: '2026-11-28',
      amount: 9000,
      now: now,
    );
    expect(old.late, isTrue);
    expect(old.popup, isNull);
    expect(old.status.spent, 11000);
  });

  test(
    'ledger record mapping excludes transfers, income, settlements and group shares',
    () {
      final personal = budgetPaymentFromRecord({
        'id': 7,
        'mode': 1,
        'book': 0,
        'cost': 12500,
        'date': '2026-12-23',
        'name': 'Lunch',
      });
      expect(personal['eligible'], isTrue);
      expect(personal['amount'], 12500);

      final refund = budgetPaymentFromRecord({
        'id': 8,
        'mode': 1,
        'book': 0,
        'cost': 5000,
        'refund': true,
        'date': '2026-12-23',
      });
      expect(refund['eligible'], isTrue);
      expect(refund['amount'], -5000);

      for (final excluded in [
        {'id': 1, 'mode': 2, 'cost': 5000, 'wallet': 'Cash', 'to': 'Bank'},
        {
          'id': 2,
          'mode': 3,
          'book': 0,
          'cost': 5000,
          'payer': 'A',
          'receiver': 'You',
        },
        {'id': 3, 'mode': 0, 'book': 0, 'cost': 5000},
        {'id': 4, 'mode': 1, 'book': 1, 'cost': 5000},
      ]) {
        final mapped = budgetPaymentFromRecord(excluded);
        expect(mapped['eligible'], isFalse, reason: excluded.toString());
        expect(mapped['amount'], 0);
      }
    },
  );
}
