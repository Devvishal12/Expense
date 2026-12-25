part of 'main.dart';

const site = 'https://expense-tracker-amber-five.vercel.app';

extension Sync on _Dashboard {
  Future<RowData> request(String key, RowData body) async {
    final response = await http
        .post(
          Uri.parse('$site/api/mobile'),
          headers: {'X-Expense-Key': key, 'Content-Type': 'application/json'},
          body: jsonEncode(body),
        )
        .timeout(const Duration(seconds: 18));
    if (response.statusCode != 200) throw response.statusCode;
    return jsonDecode(response.body);
  }

  void notify(String text) {
    if (!mounted) return;
    final service = NotificationService.instance;
    if (text.startsWith('Imported')) {
      service.success(text);
    } else if (text.startsWith('Session ended') ||
        text.startsWith('Only signed in')) {
      service.paisa(text);
    } else {
      service.error(text);
    }
  }

  Future<void> restore() async {
    try {
      final saved = await readToken();
      if (saved.isEmpty || !mounted || cloud != null) return;
      final values = jsonDecode(saved);
      token = values[0];
      account = values[1];
      await pull();
    } catch (_) {
      notify('Could not restore session. Sign in again.');
    }
  }

  void accept(RowData r) {
    final same = r['same'] == true;
    update(() {
      offline = false;
      if (same) return;
      final first = cloud == null;
      version = r['version'];
      feed = r['feed'];
      cloud = Ledger(initial: jsonEncode(r['state']));
      if (group >= db.books.length) group = 0;
      if (first && current.isEmpty && db.records.isNotEmpty) {
        date = DateTime.parse(
          (db.records
                  .map((r) => r["date"] as String)
                  .reduce((a, b) => a.compareTo(b) > 0 ? a : b)) +
              "T00:00:00Z",
        );
      }
    });
    if (same || !mounted) return;
    final alert = reconcileBudget();
    update(() {});
    if (alert != null) showBudgetAlert(alert);
  }

  Future<void> clearSession() async {
    update(() {
      cloud = null;
      token = account = version = feed = query = '';
      group = tab = 0;
      offline = false;
    });
    await saveToken('');
    if (mounted) {
      reconcileBudget();
      update(() {});
    }
  }

  Future<void> pull() async {
    if (!mounted ||
        busy ||
        polling ||
        token.isEmpty ||
        Navigator.canPop(context) ||
        WidgetsBinding.instance.lifecycleState == AppLifecycleState.paused ||
        WidgetsBinding.instance.lifecycleState == AppLifecycleState.hidden)
      return;
    polling = true;
    final key = token, old = version;
    try {
      final r = await request(key, {
        'op': 'read',
        'version': version,
        'feed': feed,
      });
      if (mounted &&
          !busy &&
          key == token &&
          old == version &&
          !Navigator.canPop(context))
        accept(r);
    } catch (e) {
      if (mounted && key == token && !busy && !Navigator.canPop(context)) {
        if (e == 401) {
          await clearSession();
          notify('Session ended. Showing local data.');
        } else {
          update(() => offline = true);
        }
      }
    } finally {
      polling = false;
    }
  }

  Future<void> send(RowData body) async {
    if (busy) return;
    update(() => busy = true);
    final op = body['op'];
    try {
      final r = await request(
        body['code'] ?? token,
        {'version': version, ...body}..remove('code'),
      );
      if (op == 'logout') {
        await clearSession();
        return;
      }
      if (op == 'login') {
        token = r['token'];
        account = r['account'];
        group = tab = 0;
        query = '';
        try {
          await saveToken(jsonEncode([token, account]));
        } catch (_) {
          notify('Only signed in until app closes');
        }
      }
      accept(r);
      if (op == 'import') notify('Imported. Local copy retained.');
    } catch (e) {
      if (e == 401 && op != 'login') await clearSession();
      notify(
        e == 409
            ? 'Changed elsewhere. Review the latest data and retry.'
            : e == 401
            ? 'Sign in with a fresh code.'
            : e == 422
            ? 'Already imported or overlapping records. Nothing changed.'
            : e == 400
            ? 'Check your entry. Nothing saved.'
            : 'Could not confirm. Check your connection and records before retrying.',
      );
    } finally {
      update(() => busy = false);
      await pull();
    }
  }

  void submitChange(VoidCallback action) {
    if (busy) {
      notify('Still saving. Try again shortly.');
      return;
    }
    final original = db, working = Ledger(initial: jsonEncode(db.state));
    working.state['records'] = original.records.toList();
    final rows = working.records.toList();
    cloud = working;
    try {
      action();
    } finally {
      cloud = original;
    }
    RowData body;
    if (working.records.length > rows.length) {
      final r = working.records.first;
      body = {'op': 'add', 'record': r, 'share': r.remove('share')};
    } else if (working.records.length < rows.length) {
      body = {
        'op': 'remove',
        'index': rows.indexWhere((r) => !working.records.contains(r)),
      };
    } else if (working.books.length > db.books.length) {
      group = 0;
      body = {'op': 'book', 'book': working.books.last};
    } else if (working.wallets.length > db.wallets.length) {
      final name = working.wallets.keys.firstWhere(
        (k) => !db.wallets.containsKey(k),
      );
      body = {'op': 'wallet', 'name': name, 'value': working.wallets[name]};
    } else {
      final i = List.generate(
        limits.length,
        (i) => i,
      ).indexWhere((i) => limits[i] != working.state['limits'][i]);
      if (i < 0) return;
      body = {'op': 'limit', 'index': i, 'value': working.state['limits'][i]};
    }
    send(body);
  }

  Future<void> connection() async {
    String code = '';
    final result = await showDialog<String>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: Text(
              cloud == null ? 'Connect to Expense' : 'Connected account',
            ),
            content: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children:
                    cloud == null
                        ? [
                          const Text(
                            'Sign in with Google or your existing phone number. Then copy the app connection code and paste it here.',
                          ),
                          gap,
                          OutlinedButton(
                            onPressed:
                                () => signInSite(
                                  '$site/mobile-sign-in?method=google',
                                ),
                            child: const Text('Continue with Google'),
                          ),
                          OutlinedButton(
                            onPressed:
                                () => signInSite(
                                  '$site/mobile-sign-in?method=phone',
                                ),
                            child: const Text('Sign in with phone OTP'),
                          ),
                          gap,
                          TextField(
                            autocorrect: false,
                            enableSuggestions: false,
                            onChanged: (v) => code = v.trim(),
                            decoration: const InputDecoration(
                              labelText: 'App connection code',
                            ),
                          ),
                          gap,
                          FilledButton(
                            onPressed: () => Navigator.pop(ctx, 'login'),
                            child: const Text('Connect'),
                          ),
                        ]
                        : [
                          Text(account),
                          if (!kIsWeb &&
                              defaultTargetPlatform == TargetPlatform.android)
                            OutlinedButton.icon(
                              onPressed: () => Navigator.pop(ctx, 'website-qr'),
                              icon: const Icon(Icons.qr_code_scanner),
                              label: const Text('Scan website QR'),
                            ),
                          if (!kIsWeb &&
                              defaultTargetPlatform == TargetPlatform.android)
                            OutlinedButton.icon(
                              onPressed:
                                  () => Navigator.pop(ctx, 'manage-desktops'),
                              icon: const Icon(Icons.desktop_windows_outlined),
                              label: const Text('Manage linked devices'),
                            ),
                          gap,
                          Text(
                            '${db.records.length} records · Updates every 4 seconds while open.',
                          ),
                          gap,
                          Text(
                            'Import ${widget.db.records.length} local records, books, accounts and missing limits into this account? Existing limits and your local copy will stay. Separate entries may overlap.',
                          ),
                          gap,
                          OutlinedButton(
                            onPressed: () => Navigator.pop(ctx, 'import'),
                            child: const Text('Import local data'),
                          ),
                          TextButton(
                            onPressed: () => Navigator.pop(ctx, 'logout'),
                            child: const Text('Disconnect'),
                          ),
                        ],
              ),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Close'),
              ),
            ],
          ),
    );
    if (!mounted || result == null) return;
    if (result == 'manage-desktops') {
      final phoneKey = token;
      await Navigator.of(context).push(
        MaterialPageRoute(
          builder:
              (_) =>
                  _LinkedDesktops(phoneKey: phoneKey, currentKey: () => token),
        ),
      );
      return;
    }
    if (result == 'website-qr' && mounted) {
      await approveWebsiteQr();
      return;
    }
    if (result == 'login' && !RegExp(r'^[\w-]{24}$').hasMatch(code)) {
      notify('Paste the full one-time code.');
      return;
    }
    await send({
      'op': result,
      if (result == 'login') 'code': code,
      if (result == 'import') 'local': widget.db.state,
    });
  }
}
