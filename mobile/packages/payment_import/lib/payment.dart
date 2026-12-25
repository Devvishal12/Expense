import 'budget_red.dart';

enum Direction { debit, refund }

class Payment {
  final int paise;
  final DateTime? time;
  final String? merchant;
  final String? localReference;
  final Direction direction;
  final bool strong;
  const Payment(
    this.paise,
    this.time,
    this.merchant,
    this.localReference,
    this.direction,
    this.strong,
  );
}

RegExp _pattern(String s) => RegExp(s, caseSensitive: false);

final _ignore = _pattern(
  r'\b(sent you|paid you|to you|to your account|to your a/c|otp|one.time|password|pin|verification|failed|failure|unsuccessful|declined|denied|pending|processing|initiated|scheduled|requested|request|mandate|due|offer|reward|cashback|win|loan|cancelled|will|would|could|may|not (?:been )?(?:debited|paid|sent|successful)|unsent|blocked|hold|awaiting|rejected|timeout|canceled|not completed|not processed|delayed|in progress|not successful|requesting)\b|https?://',
);
final _currency = _pattern(
  r'(?:₹|\b(?:rs\.?|inr))\s*((?:\d{1,3}(?:,\d{3})+|\d{1,2}(?:,\d{2})+,\d{3}|\d+)(?:\.\d{1,2})?)(?![\w]|[.,]\d)',
);
final _stamp = _pattern(
  r'\b(\d{1,2})[-/](\d{1,2})[-/](\d{4}|\d{2})\b(?:[ ,]+(?:at )?(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(am|pm)?)?',
);
final _reference = _pattern(
  r'\b(?:upi(?:\s+ref(?:erence)?)?|utr|rrn|ref(?:erence)?|txn)\s*(?:no\.?|id|number)?[ :#./-]*(\d{12})\b',
);

DateTime? _parseTime(RegExpMatch? m) {
  if (m == null) return null;
  int n(int i) => int.parse(m[i] ?? '0');
  final y = n(3) + (m[3]!.length == 2 ? 2000 : 0);
  var h = n(4);
  if (m[7] != null) {
    if (h < 1 || h > 12) return null;
    h = h % 12 + (m[7]!.toLowerCase() == 'pm' ? 12 : 0);
  }
  final t = DateTime.utc(y, n(2), n(1), h, n(5), n(6));
  if (t.year != y ||
      t.month != n(2) ||
      t.day != n(1) ||
      h > 23 ||
      n(5) > 59 ||
      n(6) > 59)
    return null;
  return t.subtract(istOffset);
}

// No sender, body, account or address is retained in Payment.
Payment? parsePayment(String body) {
  if (body.length > 2048) return null;
  final s = body.replaceAll(RegExp(r'\s+'), ' ').trim();
  if (_ignore.hasMatch(s)) return null;
  final refund = _pattern(r'\b(refund(?:ed)?|reversed|reversal)\b').hasMatch(s);
  if (!refund &&
      (_pattern(r'\b(credited|received|credit|cr)\b').hasMatch(s) ||
          !_pattern(r'\b(debited|paid|sent|spent|transferred)\b').hasMatch(s)))
    return null;
  final part = s
      .split(_pattern(r'\b(?:avl|avail(?:able)?|bal(?:ance)?)\b'))
      .first;
  final amounts = _currency.allMatches(part).toList();
  if (amounts.length != 1) return null;
  final pieces = amounts.single[1]!.replaceAll(',', '').split('.');
  if (pieces.first.length > 10) return null;
  final amount =
      int.parse(pieces.first) * 100 +
      (pieces.length == 2 ? int.parse(pieces.last.padRight(2, '0')) : 0);
  if (amount == 0) return null;
  final references = _reference.allMatches(s).map((m) => m[1]!).toSet();
  final dates = _stamp.allMatches(s).toList();
  final stamp = dates.length == 1 ? dates.single : null;
  final time = _parseTime(stamp);
  final merchant = _pattern(r'\bto ([a-z][a-z ]{1,39}?) (?=on \d|via upi\b)')
      .firstMatch(part)?[1];
  final safeName =
      merchant != null &&
          !_pattern(r'\b(bank|account|vpa|upi|card|ac)\b').hasMatch(merchant)
      ? merchant
      : null;
  final ref = references.length == 1 ? references.single : null;
  final strong =
      !refund &&
      ref != null &&
      time != null &&
      stamp?[4] != null &&
      _pattern(r'\bupi\b').hasMatch(s) &&
      _pattern(r'\b(debited|you paid|you sent|^paid|^sent)\b').hasMatch(part) &&
      !_pattern(
        r'\b(if|never|not|your friend|please|dispute|report|utc|gmt)\b|\?',
      ).hasMatch(s);
  return Payment(
    amount,
    time,
    safeName,
    ref,
    refund ? Direction.refund : Direction.debit,
    strong,
  );
}
