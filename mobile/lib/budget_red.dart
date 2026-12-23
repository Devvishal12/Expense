import 'dart:convert';

/// Personal monthly budget with a red over-budget mode.
///
/// Amounts are integer paise. Dates use Asia/Kolkata (UTC+05:30), India has
/// no daylight saving. The tracker stores only compact transaction fields:
/// stable id, IST day and signed paise amount. No SMS text or bank details
/// belong in this state.
const istOffset = Duration(hours: 5, minutes: 30);

String istDay(DateTime instant) {
  final ist = instant.toUtc().add(istOffset);
  return '${ist.year.toString().padLeft(4, '0')}-'
      '${ist.month.toString().padLeft(2, '0')}-'
      '${ist.day.toString().padLeft(2, '0')}';
}

String istMonth(DateTime instant) => istDay(instant).substring(0, 7);

/// Parses an ISO date (`YYYY-MM-DD`) as an IST calendar day, or an ISO instant.
DateTime? parseOccurred(Object? value) {
  if (value is DateTime) return value;
  if (value is! String || value.isEmpty) return null;
  if (RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(value)) {
    return DateTime.tryParse(value + 'T00:00:00+05:30');
  }
  return DateTime.tryParse(value);
}

/// Formats integer paise as Indian rupees. Whole rupees have no decimals.
String inr(int paise) {
  final negative = paise < 0;
  final abs = paise.abs();
  final rupees = abs ~/ 100;
  final digits = rupees.toString();
  String grouped;
  if (digits.length <= 3) {
    grouped = digits;
  } else {
    final last = digits.substring(digits.length - 3);
    var head = digits.substring(0, digits.length - 3);
    final parts = <String>[];
    while (head.length > 2) {
      parts.insert(0, head.substring(head.length - 2));
      head = head.substring(0, head.length - 2);
    }
    if (head.isNotEmpty) parts.insert(0, head);
    grouped = parts.join(',') + ',' + last;
  }
  final fraction = abs % 100;
  final body =
      fraction == 0
          ? grouped
          : grouped + '.' + fraction.toString().padLeft(2, '0');
  return (negative ? '−' : '') + '₹' + body;
}

class BudgetStatus {
  final int limit;
  final int spent;
  final int thresholdPercent;
  final bool warningDismissed;
  const BudgetStatus({
    required this.limit,
    required this.spent,
    required this.thresholdPercent,
    required this.warningDismissed,
  });

  bool get isSet => limit > 0;
  int get remaining => limit - spent;
  bool get over => isSet && spent > limit;
  bool get reached => isSet && spent == limit;
  int get overBy => over ? spent - limit : 0;

  /// Early warning below the limit, at or above the chosen threshold.
  bool get warning =>
      isSet &&
      !over &&
      !reached &&
      thresholdPercent > 0 &&
      spent > 0 &&
      spent * 100 >= limit * thresholdPercent;

  /// A warning that has not been dismissed yet.
  bool get warningVisible => warning && !warningDismissed;

  /// True when the persistent red banner must show on Home and Budgets.
  bool get redBanner => over || reached;

  String? get bannerText {
    if (over)
      return '${inr(-remaining)} over budget · Balance −${inr(-remaining)}';
    if (reached) return 'Limit reached · ₹0 left';
    return null;
  }
}

class BudgetAlert {
  final BudgetStatus status;

  /// Popup for one new distinct payment. Null for duplicate, ineligible or
  /// refund entries.
  final String? popup;

  /// Dismissible early warning text for a new payment.
  final String? warning;

  /// True when this payment arrived with a period different from [now].
  final bool late;

  const BudgetAlert({
    required this.status,
    this.popup,
    this.warning,
    this.late = false,
  });
}

/// Tracks one account's personal monthly spending limit across restarts.
class MonthlyBudgetTracker {
  static const defaultThreshold = 80;
  String? account;
  int limit;
  int thresholdPercent;

  /// id -> {'day': IST day, 'amount': signed paise}
  final Map<String, Map<String, dynamic>> entries;

  /// Month key whose early warning the user dismissed.
  String dismissedMonth;
  MonthlyBudgetTracker({
    this.account,
    int limit = 0,
    int thresholdPercent = defaultThreshold,
    Map<String, Map<String, dynamic>>? entries,
    String dismissedMonth = '',
  }) : limit = limit < 0 ? 0 : limit,
       thresholdPercent = thresholdPercent.clamp(0, 99),
       entries = entries ?? {},
       dismissedMonth = dismissedMonth;

  factory MonthlyBudgetTracker.fromJson(String? saved) {
    if (saved == null || saved.isEmpty) return MonthlyBudgetTracker();
    try {
      final map = jsonDecode(saved);
      if (map is! Map) return MonthlyBudgetTracker();
      final rawEntries = map['entries'];
      final parsed = <String, Map<String, dynamic>>{};
      if (rawEntries is Map) {
        for (final item in rawEntries.entries) {
          final v = item.value;
          if (v is Map && v['day'] is String && v['amount'] is int) {
            parsed[item.key.toString()] = {
              'day': v['day'] as String,
              'amount': v['amount'] as int,
            };
          }
        }
      }
      return MonthlyBudgetTracker(
        account: map['account'] is String ? map['account'] as String : null,
        limit: map['limit'] is int ? map['limit'] as int : 0,
        thresholdPercent:
            map['threshold'] is int
                ? map['threshold'] as int
                : defaultThreshold,
        entries: parsed,
        dismissedMonth:
            map['dismissed'] is String ? map['dismissed'] as String : '',
      );
    } catch (_) {
      return MonthlyBudgetTracker();
    }
  }

  String toJson() => jsonEncode({
    'account': account,
    'limit': limit,
    'threshold': thresholdPercent,
    'entries': entries,
    'dismissed': dismissedMonth,
  });

  /// Clears cached state when a different account signs in. The same account
  /// keeps its data so restarting the app never re-alerts old payments.
  void useAccount(String accountId) {
    if (account == accountId) return;
    account = accountId;
    entries.clear();
    dismissedMonth = '';
  }

  void setLimit(int paise) {
    limit = paise < 0 ? 0 : paise;
    dismissedMonth = '';
  }

  void setThreshold(int percent) {
    thresholdPercent = percent.clamp(0, 99);
    dismissedMonth = '';
  }

  void dismissWarning(DateTime now) {
    dismissedMonth = istMonth(now);
  }

  /// Removes one payment, for example after a delete or an undo.
  void forget(String id) {
    entries.remove(id);
  }

  int spentFor(String month) {
    var sum = 0;
    for (final entry in entries.values) {
      final day = entry['day'] as String;
      if (day.startsWith(month)) sum += entry['amount'] as int;
    }
    return sum;
  }

  BudgetStatus status([DateTime? now]) {
    final month = istMonth((now ?? DateTime.now()).toUtc());
    return BudgetStatus(
      limit: limit,
      spent: spentFor(month),
      thresholdPercent: thresholdPercent,
      warningDismissed: dismissedMonth == month,
    );
  }

  /// Records one payment and returns the current status plus any popup.
  ///
  /// [id] is the stable transaction identity. Repeated calls with the same id
  /// only update its amount (edit or correction) and never alert again.
  /// Negative [amount] is a refund. Ineligible entries (transfers, group
  /// shares, settlements) are stored but do not count toward the limit.
  BudgetAlert record({
    required String id,
    required Object? occurred,
    required int amount,
    bool eligible = true,
    DateTime? now,
    String? accountId,
  }) {
    if (accountId != null) useAccount(accountId);
    final when = parseOccurred(occurred);
    final moment = (now ?? DateTime.now()).toUtc();
    final status = this.status(moment);
    if (when == null || !eligible || amount == 0) {
      return BudgetAlert(status: status);
    }
    final day = istDay(when);
    final month = istMonth(when);
    final duplicate = entries.containsKey(id);
    if (!duplicate && amount < 0) {
      // Fresh refund without a matching expense yet: keep it so later
      // corrections see it, but never alert for a refund.
      entries[id] = {'day': day, 'amount': amount};
      return BudgetAlert(
        status: this.status(moment),
        late: month != istMonth(moment),
      );
    }
    if (!duplicate && amount > 0) {
      entries[id] = {'day': day, 'amount': amount};
    } else {
      // Duplicate sync, edit or correction: update without a new popup.
      final existing = entries[id]!;
      final existingDay = existing['day'] as String;
      final keepOriginalDay = existingDay.length == 10 && day == existingDay;
      entries[id] = {
        'day': keepOriginalDay ? existingDay : day,
        'amount': amount,
      };
      return BudgetAlert(
        status: this.status(moment),
        late: month != istMonth(moment),
      );
    }
    final updated = this.status(moment);
    final lateness = month != istMonth(moment);
    if (lateness || amount < 0) {
      return BudgetAlert(status: updated, late: lateness);
    }
    String? popup;
    String? warning;
    if (updated.over) {
      popup =
          '${inr(updated.overBy)} over budget · Balance −${inr(updated.overBy)}';
    } else if (updated.reached) {
      popup = 'Limit reached · ₹0 left';
    } else if (updated.warningVisible) {
      warning =
          '${inr(updated.spent)} of ${inr(updated.limit)} used'
          ' · ${inr(updated.remaining)} left';
    }
    return BudgetAlert(status: updated, popup: popup, warning: warning);
  }
}

/// Maps a stored ledger record to the personal monthly budget fields.
/// Only personal payments count. Refunds use a negative [cost] or
/// `refund: true`. Transfers, income, settlements and group/shared entries
/// are excluded. Missing ids fall back to a stable composite key.
Map<String, dynamic> budgetPaymentFromRecord(RowDataLike r) {
  final mode = r['mode'];
  final book = r['book'] ?? 0;
  final price = r['cost'];
  final refund = r['refund'] == true;
  final eligible = mode == 1 && book == 0 && price is int && price > 0;
  final amount = eligible ? (refund ? -price : price) : 0;
  final id =
      r['txnId']?.toString() ??
      r['id']?.toString() ??
      '${r['date']}|${r['name']}|$price|${r['wallet']}|${r['wallet'] ?? ''}';
  return {
    'id': id,
    'occurred': r['at'] ?? r['date'],
    'amount': amount,
    'eligible': eligible,
  };
}

typedef RowDataLike = Map<String, dynamic>;
