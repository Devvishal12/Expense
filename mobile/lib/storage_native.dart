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
