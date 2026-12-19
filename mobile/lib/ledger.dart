import 'dart:convert';
import 'dart:io';

typedef RowData = Map<String, dynamic>;
const types = ['Personal', 'Family', 'Trip', 'Recurring', 'Collection'];
const modes = ['Income', 'Expense', 'Transfer', 'Settlement'];
String dayKey(DateTime d) => d.toIso8601String().substring(0, 10);
int? calculate(String input) {
  if (input.isEmpty) return null;
  final parts = input.split(RegExp(r'(?=[+×÷-])'));
  int sum = 0, term = 0;
  for (var token in parts) {
    final op = '+×÷-'.contains(token[0]) ? token[0] : '+';
    if ('+×÷-'.contains(token[0])) token = token.substring(1);
    if (!RegExp(r'^\d{1,9}(\.\d{0,2})?$').hasMatch(token)) return null;
    final halves = token.split('.');
    final n =
        int.parse(halves.first) * 100 +
        (halves.length == 1 ? 0 : int.parse(halves.last.padRight(2, '0')));
    if (op == '×' || op == '÷') {
      if (n == 0 && op == '÷') return null;
      term = (op == '×' ? term * n.toDouble() / 100 : term * 100 / n).round();
    } else {
      sum += term;
      term = op == '+' ? n : -n;
    }
    if (term.abs() > 99999999999) return null;
  }
  return sum + term;
}

class Ledger {
  final File? file;
  RowData state;
  Ledger({this.file})
    : state = {
        'wallets': {'Cash': 0, 'Bank': 0, 'Savings': 0},
        'books': <RowData>[
          {
            'name': 'Personal',
            'type': 'Personal',
            'members': ['You'],
            'target': 0,
          },
        ],
        'records': <RowData>[],
        'limits': [650000, 450000, 1000000, 400000],
      } {
    if (file != null && file!.existsSync())
      state = jsonDecode(file!.readAsStringSync());
  }
  List<RowData> get books => (state['books'] as List).cast<RowData>();
  List<RowData> get records => (state['records'] as List).cast<RowData>();
  Map<String, int> get wallets => (state['wallets'] as Map).cast<String, int>();
  void change(void Function() action) {
    final before = jsonEncode(state);
    try {
      action();
      if (file != null) {
        final temp = File('${file!.path}.part');
        temp.writeAsStringSync(jsonEncode(state), flush: true);
        temp.renameSync(file!.path);
      }
    } catch (_) {
      state = jsonDecode(before);
      rethrow;
    }
  }

  void post(RowData r) {
    if (r['cost'] <= 0 || r['wallet'] == r['to']) throw ArgumentError();
    change(() => records.insert(0, r));
  }

  int balance(String wallet) {
    int v = wallets[wallet]!;
    for (final r in records) {
      if (r['mode'] == 3 && r['receiver'] == 'You' && r['wallet'] == wallet)
        v += r['cost'] as int;
      if (r['payer'] != 'You') continue;
      final amount = r['cost'] as int;
      if (r['wallet'] == wallet) v += r['mode'] == 0 ? amount : -amount;
      if (r['to'] == wallet) v += amount;
    }
    return v;
  }

  Map<String, int> shares(int book) {
    final names = List<String>.from(books[book]['members']);
    final net = {for (final name in names) name: 0};
    for (final r in records.where(
      (r) => r['book'] == book && (r['mode'] == 1 || r['mode'] == 3),
    )) {
      final n = r['cost'] as int;
      net[r['payer']] = net[r['payer']]! + n;
      if (r['mode'] == 3) {
        net[r['receiver']] = net[r['receiver']]! - n;
        continue;
      }
      final participants = List<String>.from(r['split']);
      for (int i = 0; i < participants.length; i++) {
        net[participants[i]] =
            net[participants[i]]! -
            n ~/ participants.length -
            (i < n % participants.length ? 1 : 0);
      }
    }
    return net;
  }
}
