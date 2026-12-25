import 'dart:io';
import 'dart:convert';

import 'budget_red.dart';
import 'payment.dart';

enum Outcome { blocked, ignored, review, duplicate, saved }

typedef Result = ({Outcome outcome, String? popup});
Result _result(Outcome value, [String? popup]) =>
    (outcome: value, popup: popup);

/// Standalone single-writer simulator. Use a private, no-backup directory.
/// The app must put this state and its ledger in the same transaction.
class LocalBook {
  final File file;
  final String account;
  final int limit;
  LocalBook(this.file, this.account, this.limit) {
    if (account.trim().isEmpty) throw ArgumentError('Missing account');
  }
  Map<String, dynamic> _read() =>
      file.existsSync() ? jsonDecode(file.readAsStringSync()) : {};
  MonthlyBudgetTracker _tracker(Map data) {
    final saved = data[account]?['budget'];
    if (saved == null)
      return MonthlyBudgetTracker(account: account, limit: limit);
    final book = MonthlyBudgetTracker.fromJson(saved);
    if (book.account != account) throw StateError('Invalid book');
    book.setLimit(limit);
    return book;
  }

  MonthlyBudgetTracker get budget => _tracker(_read());

  Result receive(
    String sms, {
    required bool eligible,
    required bool enabled,
    required bool permission,
    required bool trustedSender,
    required DateTime now,
    required String eventId,
  }) {
    if (!eligible || !enabled || !permission) return _result(Outcome.blocked);
    final p = parsePayment(sms);
    if (p == null) return _result(Outcome.ignored);
    return save(p, id: eventId, now: now, trusted: trustedSender);
  }

  // id is a stable opaque ledger ID, never the SMS or payment reference.
  Result save(
    Payment p, {
    required String id,
    required DateTime now,
    bool confirmed = false,
    bool trusted = false,
    bool manual = false,
  }) {
    final data = _read();
    final book = _tracker(data);
    final state = data[account] ??= <String, dynamic>{};
    final Map refs = state['refs'] ??= {};
    final Map seen = state['seen'] ??= {};
    final time = p.time;
    final ref = p.localReference;
    if (id.isEmpty ||
        time == null ||
        time.isAfter(now) ||
        p.paise <= 0 ||
        p.direction == Direction.refund)
      return _result(Outcome.review);
    final day = istDay(time);
    final signature = [day, p.paise];
    final prior = ref == null ? null : refs[ref];
    if (prior != null || seen.containsKey(id)) {
      final old = seen[prior ?? id];
      return _result(
        old != null && old[0] == day && old[1] == p.paise
            ? Outcome.duplicate
            : Outcome.review,
      );
    }
    final overlap = book.entries.entries.any(
      (e) =>
          e.value['amount'] == p.paise &&
          e.value['day'] == day &&
          !refs.containsValue(e.key),
    );
    if (!confirmed && (!trusted || !p.strong || overlap || manual))
      return _result(Outcome.review);
    if (ref != null) refs[ref] = id;
    seen[id] = signature;
    final alert = book.record(
      id: id,
      occurred: time,
      amount: p.paise,
      now: now,
    );
    _commit(data, book);
    return _result(Outcome.saved, alert.popup);
  }

  // Keep delivery tombstones after correction or undo.
  void correct(String id, int newPaise, DateTime now) {
    final data = _read();
    final book = _tracker(data);
    final entry = book.entries[id];
    if (entry == null || newPaise < 0)
      throw ArgumentError('Invalid correction');
    if (newPaise == 0) {
      book.forget(id);
    } else {
      book.record(id: id, occurred: entry['day'], amount: newPaise, now: now);
    }
    _commit(data, book);
  }

  void _commit(Map data, MonthlyBudgetTracker book) {
    data[account]['budget'] = book.toJson();
    final tmp = File('${file.path}.tmp');
    tmp.writeAsStringSync(jsonEncode(data), flush: true);
    tmp.renameSync(file.path);
  }
}
