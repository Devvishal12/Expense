part of 'main.dart';

const _websiteQrPrefix = 'expense-browser-link:v1:';
final _websiteQrId = RegExp(r'^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$');

extension WebsiteQrLink on _Dashboard {
  Future<void> approveWebsiteQr() async {
    final phoneKey = token;
    if (phoneKey.isEmpty) return;
    final id = await Navigator.of(context).push<String>(
      MaterialPageRoute(builder: (_) => const _WebsiteQrScanner()),
    );
    if (!mounted || id == null || phoneKey != token) return;

    Future<Map<String, dynamic>> request(String op, [String? match]) async {
      final response = await http
          .post(
            Uri.parse('$site/api/mobile/website-link'),
            headers: {
              'Content-Type': 'application/json',
              'X-Expense-Key': phoneKey,
            },
            body: jsonEncode({
              'op': op,
              'id': id,
              if (match != null) 'match': match,
            }),
          )
          .timeout(const Duration(seconds: 12));
      if (response.statusCode != 200) throw StateError('Link unavailable');
      return jsonDecode(response.body) as Map<String, dynamic>;
    }

    try {
      final match = (await request('inspect'))['match'];
      if (!mounted ||
          phoneKey != token ||
          match is! String ||
          !RegExp(r'^\d{6}$').hasMatch(match))
        return;
      final approved = await showDialog<bool>(
        context: context,
        builder:
            (ctx) => AlertDialog(
              title: const Text('Sign in on this browser?'),
              content: Text(
                'Approve only if you opened the Expense website and it shows $match. '
                'This browser will be able to see and edit your expenses.',
              ),
              actions: [
                TextButton(
                  onPressed: () => Navigator.pop(ctx, false),
                  child: const Text('Cancel'),
                ),
                FilledButton(
                  onPressed: () => Navigator.pop(ctx, true),
                  child: const Text('Approve sign-in'),
                ),
              ],
            ),
      );
      if (!mounted || phoneKey != token || approved != true) return;
      await request('approve', match);
      if (mounted) notify('Approved. Return to the browser.');
    } catch (_) {
      if (mounted)
        notify('Could not link. Check your connection or generate a new QR.');
    }
  }
}

class _WebsiteQrScanner extends StatefulWidget {
  const _WebsiteQrScanner();

  @override
  State<_WebsiteQrScanner> createState() => _WebsiteQrScannerState();
}

class _WebsiteQrScannerState extends State<_WebsiteQrScanner> {
  bool found = false;

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Scan website QR')),
    body: MobileScanner(
      onDetect: (capture) {
        if (found) return;
        for (final barcode in capture.barcodes) {
          final text = barcode.rawValue;
          if (text == null || !text.startsWith(_websiteQrPrefix)) continue;
          final id = text.substring(_websiteQrPrefix.length);
          if (!_websiteQrId.hasMatch(id)) continue;
          found = true;
          Navigator.pop(context, id);
          return;
        }
      },
    ),
  );
}

class _LinkedDesktops extends StatefulWidget {
  const _LinkedDesktops({required this.phoneKey, required this.currentKey});
  final String phoneKey;
  final String Function() currentKey;

  @override
  State<_LinkedDesktops> createState() => _LinkedDesktopsState();
}

class _LinkedDesktopsState extends State<_LinkedDesktops> {
  late Future<List<Map<String, dynamic>>> devices = loadDevices();
  String? disconnecting;

  Future<Map<String, dynamic>> request(String op, [String? id]) async {
    if (widget.currentKey() != widget.phoneKey || widget.phoneKey.isEmpty) {
      throw StateError('Account changed');
    }
    final response = await http
        .post(
          Uri.parse('$site/api/mobile/website-link'),
          headers: {
            'Content-Type': 'application/json',
            'X-Expense-Key': widget.phoneKey,
          },
          body: jsonEncode({'op': op, if (id != null) 'id': id}),
        )
        .timeout(const Duration(seconds: 15));
    if (response.statusCode != 200 || widget.currentKey() != widget.phoneKey) {
      throw StateError('Unable to manage linked devices');
    }
    return jsonDecode(response.body) as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> loadDevices() async =>
      ((await request('devices'))['devices'] as List)
          .cast<Map<String, dynamic>>();

  Future<void> disconnect(Map<String, dynamic> device) async {
    final approved = await showDialog<bool>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: const Text('Sign out this desktop?'),
            content: Text(
              '${device['name']} will need a new QR code to sign in again.',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx, false),
                child: const Text('Cancel'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('Sign out'),
              ),
            ],
          ),
    );
    if (!mounted || approved != true || disconnecting != null) return;
    setState(() => disconnecting = device['id'] as String);
    try {
      await request('disconnect', disconnecting);
      if (!mounted) return;
      setState(() => devices = loadDevices());
      ScaffoldMessenger.of(
        context,
      ).showSnackBar(const SnackBar(content: Text('Desktop signed out.')));
    } catch (_) {
      if (mounted)
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Could not sign out this desktop. Try again.'),
          ),
        );
    } finally {
      if (mounted) setState(() => disconnecting = null);
    }
  }

  String dateLabel(Object? value) {
    final date =
        value is int
            ? DateTime.fromMillisecondsSinceEpoch(value).toLocal()
            : DateTime.tryParse(value.toString())?.toLocal();
    if (date == null) return 'Unavailable';
    final local = MaterialLocalizations.of(context);
    return '${local.formatMediumDate(date)} · ${local.formatTimeOfDay(TimeOfDay.fromDateTime(date))}';
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: const Text('Linked devices'),
      actions: [
        IconButton(
          tooltip: 'Refresh devices',
          icon: const Icon(Icons.refresh),
          onPressed:
              disconnecting != null
                  ? null
                  : () => setState(() => devices = loadDevices()),
        ),
      ],
    ),
    body: FutureBuilder<List<Map<String, dynamic>>>(
      future: devices,
      builder: (context, snapshot) {
        if (snapshot.connectionState != ConnectionState.done) {
          return const Center(child: CircularProgressIndicator());
        }
        if (snapshot.hasError) {
          return Center(
            child: TextButton(
              onPressed: () => setState(() => devices = loadDevices()),
              child: const Text('Could not load linked devices. Retry'),
            ),
          );
        }
        final list = snapshot.data!;
        if (list.isEmpty)
          return const Center(child: Text('No active linked desktops'));
        return ListView.separated(
          padding: const EdgeInsets.all(16),
          itemCount: list.length,
          separatorBuilder: (_, _) => const Divider(),
          itemBuilder: (_, index) {
            final device = list[index];
            return ListTile(
              leading: const Icon(Icons.desktop_windows_outlined),
              title: Text(device['name'] as String),
              subtitle: Text(
                'Linked: ${dateLabel(device['linkedAt'])}\nLast active: ${dateLabel(device['lastActiveAt'])}',
              ),
              trailing: IconButton(
                tooltip: 'Sign out and disconnect',
                onPressed:
                    disconnecting == null ? () => disconnect(device) : null,
                icon: const Icon(Icons.logout),
              ),
            );
          },
        );
      },
    ),
  );
}
