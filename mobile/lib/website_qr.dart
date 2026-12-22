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
