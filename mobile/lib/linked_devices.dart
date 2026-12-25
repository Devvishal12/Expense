import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'expense_api.dart';

class LinkedDevices extends StatefulWidget {
  const LinkedDevices({
    super.key,
    required this.api,
    required this.keyForAccount,
  });
  final ExpenseApi api;
  final String keyForAccount;

  @override
  State<LinkedDevices> createState() => _LinkedDevicesState();
}

class _LinkedDevicesState extends State<LinkedDevices> {
  late Future<List<Json>> devices = load();
  bool busy = false;

  Future<Json> request(String op, {String? id, String? match}) =>
      widget.api.post(widget.keyForAccount, {
        'op': op,
        if (id != null) 'id': id,
        if (match != null) 'match': match,
      }, path: '/api/mobile/website-link');

  Future<List<Json>> load() async =>
      ((await request('devices'))['devices'] as List).cast<Json>();

  Future<bool> confirm(String title, String description, String label) async =>
      await showDialog<bool>(
        context: context,
        builder:
            (context) => AlertDialog(
              title: Text(title),
              content: Text(description),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(context, false),
                  child: const Text('Cancel'),
                ),
                FilledButton(
                  onPressed: () => Navigator.pop(context, true),
                  child: Text(label),
                ),
              ],
            ),
      ) ??
      false;

  Future<void> run(Future<void> Function() action) async {
    if (busy) return;
    setState(() => busy = true);
    try {
      await action();
    } catch (_) {
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Could not complete this request. Try again.'),
          ),
        );
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> link() => run(() async {
    final id = await Navigator.of(
      context,
    ).push<String>(MaterialPageRoute(builder: (_) => const _QrScanner()));
    if (id == null || !mounted) return;
    final result = await request('inspect', id: id);
    final match = result['match'] as String;
    if (!mounted ||
        !await confirm(
          'Link this desktop?',
          'Approve only when the website shows $match. This browser can access your Expense account.',
          'Approve',
        ))
      return;
    await request('approve', id: id, match: match);
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(
        content: Text(
          'Approved. Return to the desktop, then refresh this list.',
        ),
      ),
    );
  });

  Future<void> disconnect(Json device) => run(() async {
    if (!await confirm(
      'Sign out this desktop?',
      '${device['name']} will need a new QR code to reconnect.',
      'Sign out',
    ))
      return;
    await request('disconnect', id: device['id'] as String);
    if (mounted) setState(() => devices = load());
  });

  String dateLabel(Object? raw) {
    final date =
        raw is num
            ? DateTime.fromMillisecondsSinceEpoch(raw.toInt())
            : DateTime.tryParse('$raw')?.toLocal();
    if (date == null) return 'Unavailable';
    final format = MaterialLocalizations.of(context);
    return '${format.formatMediumDate(date)} · ${format.formatTimeOfDay(TimeOfDay.fromDateTime(date))}';
  }

  @override
  Widget build(BuildContext context) {
    if (kIsWeb)
      return const Center(
        child: Text('Manage linked desktops from the Android app.'),
      );
    return Column(
      children: [
        if (busy) const LinearProgressIndicator(),
        Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            children: [
              FilledButton.icon(
                onPressed: busy ? null : link,
                icon: const Icon(Icons.qr_code_scanner),
                label: const Text('Scan website QR'),
              ),
              const Spacer(),
              IconButton(
                onPressed: busy ? null : () => setState(() => devices = load()),
                icon: const Icon(Icons.refresh),
                tooltip: 'Refresh devices',
              ),
            ],
          ),
        ),
        Expanded(
          child: FutureBuilder<List<Json>>(
            future: devices,
            builder: (context, snapshot) {
              if (snapshot.connectionState != ConnectionState.done)
                return const Center(child: CircularProgressIndicator());
              if (snapshot.hasError)
                return Center(
                  child: TextButton(
                    onPressed: () => setState(() => devices = load()),
                    child: const Text('Could not load devices · Retry'),
                  ),
                );
              final rows = snapshot.data!;
              if (rows.isEmpty)
                return const Center(child: Text('No active linked desktops'));
              return ListView.builder(
                itemCount: rows.length,
                itemBuilder: (context, index) {
                  final device = rows[index];
                  return Card(
                    child: ListTile(
                      leading: const Icon(Icons.desktop_windows_outlined),
                      title: Text(device['name'] as String),
                      subtitle: Text(
                        'Linked: ${dateLabel(device['linkedAt'])}\nLast active: ${dateLabel(device['lastActiveAt'])}',
                      ),
                      trailing: IconButton(
                        onPressed: busy ? null : () => disconnect(device),
                        icon: const Icon(Icons.logout),
                        tooltip: 'Sign out desktop',
                      ),
                    ),
                  );
                },
              );
            },
          ),
        ),
      ],
    );
  }
}

class _QrScanner extends StatefulWidget {
  const _QrScanner();
  @override
  State<_QrScanner> createState() => _QrScannerState();
}

class _QrScannerState extends State<_QrScanner> {
  static final pattern = RegExp(
    r'^expense-browser-link:v1:([a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12})$',
  );
  bool detected = false;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Scan website QR')),
    body: MobileScanner(
      onDetect: (capture) {
        if (detected) return;
        for (final barcode in capture.barcodes) {
          final id = pattern.firstMatch(barcode.rawValue ?? '')?.group(1);
          if (id == null) continue;
          detected = true;
          Navigator.pop(context, id);
          return;
        }
      },
    ),
  );
}
