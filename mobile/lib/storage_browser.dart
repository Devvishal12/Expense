import 'dart:js_interop';
import 'ledger.dart';

@JS('localStorage.getItem')
external JSString? read(JSString key);
@JS('localStorage.setItem')
external void write(JSString key, JSString value);
Future<Ledger> openLedger() async {
  final key = 'expense.v1'.toJS;
  var last = read(key)?.toDart;
  return Ledger(
    initial: last,
    save: (data) {
      if (read(key)?.toDart != last)
        throw StateError('Reload after edits in another tab');
      write(key, data.toJS);
      last = data;
    },
  );
}
