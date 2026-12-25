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

@JS('window.open')
external void openUrl(JSString link, JSString target, JSString features);
void signInSite(String url) =>
    openUrl(url.toJS, '_blank'.toJS, 'noopener'.toJS);
@JS('sessionStorage.getItem')
external JSString? sessionRead(JSString key);
@JS('sessionStorage.setItem')
external void sessionWrite(JSString key, JSString value);
Future<String> readToken() async =>
    sessionRead('expense.session'.toJS)?.toDart ?? '';
Future<void> saveToken(String value) async =>
    sessionWrite('expense.session'.toJS, value.toJS);

Future<String> readAppearance() async =>
    read('app_appearance_v1'.toJS)?.toDart ?? '{}';
Future<void> writeAppearance(String value) async =>
    write('app_appearance_v1'.toJS, value.toJS);
