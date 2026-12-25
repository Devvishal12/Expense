import 'package:flutter/services.dart';
import 'dart:io';
import 'package:path_provider/path_provider.dart';
import 'ledger.dart';

Future<Ledger> openLedger() async {
  final dir = await getApplicationSupportDirectory();
  return fileLedger(File('${dir.path}/records.json'));
}

Ledger fileLedger(File file) => Ledger(
  initial: file.existsSync() ? file.readAsStringSync() : null,
  save: (data) {
    final temp = File('${file.path}.part');
    temp.writeAsStringSync(data, flush: true);
    temp.renameSync(file.path);
  },
);

void signInSite(String url) {
  const MethodChannel('expense.login').invokeMethod('open', url);
}

Future<File> sessionFile() async =>
    File('${(await getApplicationSupportDirectory()).path}/session');
Future<String> readToken() async {
  final f = await sessionFile();
  return await f.exists() ? await f.readAsString() : '';
}

Future<void> saveToken(String value) async {
  await (await sessionFile()).writeAsString(value, flush: true);
}

Future<String> readAppearance() async {
  final file = File(
    '${(await getApplicationSupportDirectory()).path}/appearance-v1.json',
  );
  return file.existsSync() ? file.readAsStringSync() : '{}';
}

Future<void> writeAppearance(String value) async {
  final path =
      '${(await getApplicationSupportDirectory()).path}/appearance-v1.json';
  File('$path.part').writeAsStringSync(value, flush: true);
  File('$path.part').renameSync(path);
}
