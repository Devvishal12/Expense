import 'dart:async';
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'expense_api.dart';
import 'linked_devices.dart' deferred as linked;

void main() => runApp(const ExpenseApp());

class ExpenseApp extends StatefulWidget {
  const ExpenseApp({super.key, this.api});
  final ExpenseApi? api;

  @override
  State<ExpenseApp> createState() => _ExpenseAppState();
}

class _ExpenseAppState extends State<ExpenseApp> {
  late final api = widget.api ?? ExpenseApi();
  final code = TextEditingController();
  final search = TextEditingController();
  final navigation = GlobalKey<NavigatorState>();
  ThemeMode mode = ThemeMode.dark;
  Timer? timer;
  String token = '', account = '', version = '', feed = '', notice = '';
  Json state = {};
  int tab = 0;
  bool busy = false;
  bool landscape = true;

  List<Json> get records => (state['records'] as List? ?? []).cast<Json>();
  List<Json> get groups => (state['groups'] as List? ?? []).cast<Json>();
  List<String> get labels => (state['labels'] as List? ?? []).cast<String>();
  List<int> get limits =>
      (state['limits'] as List? ?? []).map((e) => (e as num).toInt()).toList();
  List<Json> get charges =>
      records.where((r) => r['mode'] == 1 && r['book'] == 0).toList();
  List<Json> get month =>
      charges
          .where(
            (r) =>
                (r['date'] as String).startsWith(indiaDate().substring(0, 7)),
          )
          .toList();
  int get spent =>
      month.fold(0, (total, r) => total + (r['cost'] as num).toInt());
  int get budget => limits.fold(0, (total, value) => total + value);

  @override
  void dispose() {
    timer?.cancel();
    code.dispose();
    search.dispose();
    if (widget.api == null) api.close();
    super.dispose();
  }

  Future<bool> call(Json body, {bool quiet = false}) async {
    if (busy) return false;
    final login = body['op'] == 'login';
    final key = login ? code.text.trim() : token;
    if (key.isEmpty) return false;
    setState(() {
      busy = true;
      if (!quiet) notice = '';
    });
    try {
      final reply = await api.post(key, body);
      if (!mounted) return false;
      setState(() {
        if (login) {
          token = reply['token'] as String;
          account = reply['account'] as String;
          code.clear();
        }
        if (reply['state'] is Json) {
          state = reply['state'] as Json;
          version = reply['version'] as String;
          feed = reply['feed'] as String;
        }
      });
      if (login) {
        timer?.cancel();
        timer = Timer.periodic(
          const Duration(seconds: 30),
          (_) => refresh(quiet: true),
        );
      }
      return true;
    } on ApiFailure catch (error) {
      if (mounted)
        setState(() {
          if (error.status == 401 && !login) clearAccount();
          notice =
              error.status == 409
                  ? 'Expenses changed on another device. Refresh and try again.'
                  : error.status == 401
                  ? 'Connection expired. Generate a new code.'
                  : 'Could not complete the request. Try again.';
        });
    } catch (_) {
      if (mounted && !quiet)
        setState(
          () => notice = 'Could not reach Expense. Check your connection.',
        );
    } finally {
      if (mounted) setState(() => busy = false);
    }
    return false;
  }

  void clearAccount() {
    timer?.cancel();
    token = '';
    account = '';
    version = '';
    feed = '';
    state = {};
    tab = 0;
    search.clear();
  }

  Future<void> refresh({bool quiet = false}) async {
    await call({'op': 'read', 'version': version, 'feed': feed}, quiet: quiet);
  }

  ThemeData theme(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    final scheme = ColorScheme.fromSeed(
      seedColor: const Color(0xff8371cd),
      brightness: brightness,
    );
    return ThemeData(
      colorScheme: scheme,
      useMaterial3: true,
      scaffoldBackgroundColor:
          dark ? const Color(0xff13172c) : const Color(0xfffff5f3),
      cardColor: dark ? const Color(0xff222843) : const Color(0xfffffbff),
    );
  }

  @override
  Widget build(BuildContext context) => MaterialApp(
    navigatorKey: navigation,
    title: 'Expense',
    debugShowCheckedModeBanner: false,
    themeMode: mode,
    theme: theme(Brightness.light),
    darkTheme: theme(Brightness.dark),
    home: Builder(
      builder: (context) => token.isEmpty ? connect(context) : shell(context),
    ),
  );

  Widget connect(BuildContext context) => Scaffold(
    body: SafeArea(
      child: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 450),
          child: ListView(
            shrinkWrap: true,
            padding: const EdgeInsets.all(24),
            children: [
              const _Landscape(),
              const SizedBox(height: 24),
              Text(
                'Connect to Expense',
                style: Theme.of(context).textTheme.headlineMedium,
              ),
              const SizedBox(height: 10),
              const Text(
                'On the Expense website, open Connect and generate a one-time code. Paste it here to use your existing account.',
              ),
              const SizedBox(height: 18),
              TextField(
                controller: code,
                obscureText: true,
                autocorrect: false,
                decoration: const InputDecoration(
                  labelText: 'Website connection code',
                  border: OutlineInputBorder(),
                ),
              ),
              const SizedBox(height: 12),
              FilledButton(
                onPressed: busy ? null : () => call({'op': 'login'}),
                child: const Text('Connect account'),
              ),
              if (busy) const LinearProgressIndicator(),
              if (notice.isNotEmpty) Text(notice),
              TextButton(
                onPressed: () async {
                  await Clipboard.setData(
                    const ClipboardData(
                      text: '${ExpenseApi.website}/dashboard/connect',
                    ),
                  );
                  if (context.mounted)
                    ScaffoldMessenger.of(context).showSnackBar(
                      const SnackBar(
                        content: Text('Connection page link copied'),
                      ),
                    );
                },
                child: const Text('Copy website connection page'),
              ),
            ],
          ),
        ),
      ),
    ),
  );

  Widget shell(BuildContext context) => Scaffold(
    appBar: AppBar(
      title: Text(['Home', 'Expenses', 'Groups', 'Settings'][tab]),
      actions: [
        IconButton(
          onPressed: busy ? null : refresh,
          icon: const Icon(Icons.refresh),
          tooltip: 'Refresh',
        ),
      ],
    ),
    body: SafeArea(
      child: Column(
        children: [
          if (busy) const LinearProgressIndicator(),
          if (notice.isNotEmpty)
            Padding(padding: const EdgeInsets.all(8), child: Text(notice)),
          Expanded(
            child: switch (tab) {
              0 => home(context),
              1 => expenses(),
              2 => groupList(context),
              _ => settings(context),
            },
          ),
        ],
      ),
    ),
    bottomNavigationBar: NavigationBar(
      selectedIndex: tab < 2 ? tab : tab + 1,
      onDestinationSelected: (index) {
        if (index == 2) {
          add(context);
          return;
        }
        setState(() => tab = index < 2 ? index : index - 1);
      },
      destinations: const [
        NavigationDestination(icon: Icon(Icons.home_outlined), label: 'Home'),
        NavigationDestination(
          icon: Icon(Icons.receipt_long_outlined),
          label: 'Expenses',
        ),
        NavigationDestination(icon: Icon(Icons.add_circle), label: 'Add'),
        NavigationDestination(
          icon: Icon(Icons.group_outlined),
          label: 'Groups',
        ),
        NavigationDestination(
          icon: Icon(Icons.settings_outlined),
          label: 'Settings',
        ),
      ],
    ),
  );

  Widget home(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      if (landscape) const _Landscape(),
      Card(
        child: ListTile(
          title: const Text('This month'),
          subtitle: Text(rupees(spent)),
          trailing: const Icon(Icons.chevron_right),
          onTap: () => open(context, 'Budgets', budgets()),
        ),
      ),
      if (budget > 0) budgetCard(context),
      Card(
        child: ListTile(
          title: const Text('Analytics'),
          leading: const Icon(Icons.bar_chart),
          onTap: () => open(context, 'Analytics', analytics()),
        ),
      ),
      const Padding(
        padding: EdgeInsets.all(10),
        child: Text('Recent expenses'),
      ),
      if (charges.isEmpty) const ListTile(title: Text('No expenses yet')),
      ...charges.take(5).map(receipt),
    ],
  );

  Widget budgetCard(BuildContext context) {
    final remaining = budget - spent;
    final over = remaining < 0;
    return Card(
      color: over ? Theme.of(context).colorScheme.errorContainer : null,
      child: ListTile(
        title: Text(
          over
              ? '${rupees(-remaining)} over budget'
              : remaining == 0
              ? 'Limit reached · ₹0 left'
              : '${rupees(remaining)} left',
        ),
        subtitle: over ? Text('Balance ${rupees(remaining)}') : null,
      ),
    );
  }

  Widget budgets() => Builder(
    builder:
        (context) => ListView(
          padding: const EdgeInsets.all(16),
          children: [
            if (budget > 0) budgetCard(context),
            for (var i = 0; i < labels.length; i++)
              Card(
                child: ListTile(
                  title: Text(labels[i]),
                  subtitle: Text(
                    limits[i] > 0 ? rupees(limits[i]) : 'No limit set',
                  ),
                  trailing: const Icon(Icons.edit_outlined),
                  onTap: () => editLimit(context, i),
                ),
              ),
          ],
        ),
  );

  Future<void> editLimit(BuildContext context, int category) async {
    String value = '';
    final paise = await showDialog<int>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: Text('Set ${labels[category]} limit'),
            content: TextField(
              onChanged: (text) => value = text,
              keyboardType: const TextInputType.numberWithOptions(
                decimal: true,
              ),
              decoration: const InputDecoration(labelText: 'Amount in ₹'),
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel'),
              ),
              FilledButton(
                onPressed: () => Navigator.pop(ctx, parsePaise(value)),
                child: const Text('Save'),
              ),
            ],
          ),
    );
    if (paise != null &&
        await call({
          'op': 'limit',
          'version': version,
          'index': category,
          'value': paise,
        })) {
      if (context.mounted) Navigator.pop(context);
    }
  }

  Widget analytics() => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      ListTile(title: const Text('This month'), subtitle: Text(rupees(spent))),
      for (var i = 0; i < labels.length; i++)
        Builder(
          builder: (context) {
            final sum = month
                .where((r) => r['cat'] == i)
                .fold(0, (total, r) => total + (r['cost'] as num).toInt());
            return Card(
              child: ListTile(
                title: Text(labels[i]),
                trailing: Text(rupees(sum)),
                subtitle: LinearProgressIndicator(
                  value: spent == 0 ? 0 : sum / spent,
                ),
              ),
            );
          },
        ),
    ],
  );

  Widget receipt(Json record) => ListTile(
    title: Text(record['name'] as String),
    subtitle: Text(record['date'] as String),
    trailing: Text(rupees((record['cost'] as num).toInt())),
  );

  Widget expenses() => Column(
    children: [
      Padding(
        padding: const EdgeInsets.all(16),
        child: TextField(
          controller: search,
          onChanged: (_) => setState(() {}),
          decoration: const InputDecoration(
            prefixIcon: Icon(Icons.search),
            labelText: 'Search expenses',
          ),
        ),
      ),
      Expanded(
        child: ListView(
          children:
              charges
                  .where(
                    (r) => (r['name'] as String).toLowerCase().contains(
                      search.text.toLowerCase(),
                    ),
                  )
                  .map(
                    (r) => Builder(
                      builder:
                          (context) => InkWell(
                            onTap: () => details(context, r),
                            child: receipt(r),
                          ),
                    ),
                  )
                  .toList(),
        ),
      ),
    ],
  );

  Future<void> details(BuildContext context, Json record) async {
    final agreed = await showDialog<bool>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: Text(record['name'] as String),
            content: Text(
              '${rupees((record['cost'] as num).toInt())} · ${record['date']}',
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Close'),
              ),
              TextButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('Delete expense'),
              ),
            ],
          ),
    );
    final index = records.indexOf(record);
    if (agreed == true && index >= 0)
      await call({'op': 'remove', 'index': index, 'version': version});
  }

  Widget groupList(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      if (groups.isEmpty) const ListTile(title: Text('No groups yet')),
      for (final group in groups)
        Card(
          child: ListTile(
            title: Text(group['name'] as String),
            subtitle: Text('${(group['members'] as List).length} members'),
            onTap:
                () => open(
                  context,
                  group['name'] as String,
                  ListView(
                    children:
                        (group['items'] as List)
                            .cast<Json>()
                            .map(
                              (item) => ListTile(
                                title: Text(item['name'] as String),
                                subtitle: Text(item['payer'].toString()),
                                trailing: Text(
                                  rupees((item['cost'] as num).toInt()),
                                ),
                              ),
                            )
                            .toList(),
                  ),
                ),
          ),
        ),
    ],
  );

  void open(BuildContext context, String title, Widget body) {
    Navigator.of(context).push(
      MaterialPageRoute<void>(
        builder:
            (_) => Scaffold(
              appBar: AppBar(title: Text(title)),
              body: SafeArea(child: body),
            ),
      ),
    );
  }

  Widget settings(BuildContext context) => ListView(
    padding: const EdgeInsets.all(16),
    children: [
      ListTile(
        leading: const Icon(Icons.desktop_windows_outlined),
        title: const Text('Linked devices'),
        onTap: () async {
          final key = token;
          try {
            await linked.loadLibrary();
            if (context.mounted && key == token) {
              open(
                context,
                'Linked devices',
                linked.LinkedDevices(api: api, keyForAccount: key),
              );
            }
          } catch (_) {
            if (context.mounted)
              ScaffoldMessenger.of(context).showSnackBar(
                const SnackBar(
                  content: Text('Could not open linked devices. Try again.'),
                ),
              );
          }
        },
      ),
      ListTile(title: const Text('Connected account'), subtitle: Text(account)),
      ListTile(
        title: const Text('Theme'),
        trailing: DropdownButton<ThemeMode>(
          value: mode,
          onChanged: (value) => setState(() => mode = value!),
          items:
              ThemeMode.values
                  .map(
                    (value) => DropdownMenuItem(
                      value: value,
                      child: Text(
                        {
                          'dark': 'Dark',
                          'light': 'Light',
                          'system': 'System',
                        }[value.name]!,
                      ),
                    ),
                  )
                  .toList(),
        ),
      ),
      SwitchListTile(
        title: const Text('Pastel Landscape'),
        value: landscape,
        onChanged: (value) => setState(() => landscape = value),
      ),
      ListTile(
        title: const Text('Sign out'),
        onTap:
            busy
                ? null
                : () async {
                  if (await call({'op': 'logout'}) && mounted)
                    setState(clearAccount);
                },
      ),
    ],
  );

  Future<void> add(BuildContext context) async {
    if (busy || labels.isEmpty) return;
    final result = await showModalBottomSheet<Json>(
      context: context,
      isScrollControlled: true,
      builder: (_) => _AddExpense(labels: labels),
    );
    if (result == null || !mounted) return;
    final wallets = state['wallets'] as Map? ?? {};
    final book = (state['books'] as List).first as Map;
    final members = (book['members'] as List).cast<String>();
    if (wallets.isEmpty || members.isEmpty) return;
    await call({
      'op': 'add',
      'version': version,
      'record': {
        ...result,
        'book': 0,
        'mode': 1,
        'wallet': wallets.containsKey('Cash') ? 'Cash' : wallets.keys.first,
        'payer': members.first,
        'split': [members.first],
      },
    });
  }
}

class _AddExpense extends StatefulWidget {
  const _AddExpense({required this.labels});
  final List<String> labels;
  @override
  State<_AddExpense> createState() => _AddExpenseState();
}

class _AddExpenseState extends State<_AddExpense> {
  final form = GlobalKey<FormState>();
  String name = '', amount = '', date = indiaDate();
  int category = 0;

  @override
  Widget build(BuildContext context) => SafeArea(
    child: Padding(
      padding: EdgeInsets.fromLTRB(
        20,
        20,
        20,
        20 + MediaQuery.viewInsetsOf(context).bottom,
      ),
      child: SingleChildScrollView(
        child: Form(
          key: form,
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                'Add expense',
                style: Theme.of(context).textTheme.titleLarge,
              ),
              TextFormField(
                autofocus: true,
                keyboardType: const TextInputType.numberWithOptions(
                  decimal: true,
                ),
                decoration: const InputDecoration(labelText: 'Amount in ₹'),
                onChanged: (v) => amount = v,
                validator:
                    (v) =>
                        parsePaise(v ?? '') == null
                            ? 'Enter a valid amount'
                            : null,
              ),
              TextFormField(
                decoration: const InputDecoration(labelText: 'Title'),
                maxLength: 100,
                onChanged: (v) => name = v.trim(),
                validator: (_) => name.isEmpty ? 'Enter a title' : null,
              ),
              DropdownButton<int>(
                value: category,
                isExpanded: true,
                onChanged: (v) => setState(() => category = v!),
                items: [
                  for (var i = 0; i < widget.labels.length; i++)
                    DropdownMenuItem(value: i, child: Text(widget.labels[i])),
                ],
              ),
              ListTile(
                title: const Text('Date'),
                trailing: Text(date),
                onTap: () async {
                  final selected = await showDatePicker(
                    context: context,
                    initialDate: DateTime.parse(date),
                    firstDate: DateTime(2000),
                    lastDate: DateTime(2099, 12, 31),
                  );
                  if (selected != null && mounted)
                    setState(
                      () => date = selected.toIso8601String().substring(0, 10),
                    );
                },
              ),
              const ListTile(
                title: Text('Workspace'),
                trailing: Text('Personal'),
              ),
              FilledButton(
                onPressed: () {
                  if (form.currentState!.validate())
                    Navigator.pop(context, <String, dynamic>{
                      'name': name,
                      'cost': parsePaise(amount)!,
                      'cat': category,
                      'date': date,
                    });
                },
                child: const Text('Save expense'),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}

class _Landscape extends StatelessWidget {
  const _Landscape();
  @override
  Widget build(BuildContext context) => ClipRRect(
    borderRadius: BorderRadius.circular(22),
    child: SizedBox(
      width: double.infinity,
      height: 132,
      child: RepaintBoundary(
        child: TweenAnimationBuilder<double>(
          tween: Tween(begin: 0, end: 1),
          duration:
              MediaQuery.disableAnimationsOf(context)
                  ? Duration.zero
                  : const Duration(milliseconds: 850),
          curve: Curves.easeOut,
          builder: (_, progress, _) => CustomPaint(painter: _Hills(progress)),
        ),
      ),
    ),
  );
}

class _Hills extends CustomPainter {
  const _Hills(this.progress);
  final double progress;

  @override
  void paint(Canvas canvas, Size size) {
    final paint = Paint();
    canvas.drawRect(Offset.zero & size, paint..color = const Color(0xff96c9ed));
    canvas.drawCircle(
      Offset(size.width * .18, 35),
      19,
      paint..color = const Color(0xffffd992),
    );
    for (final (index, color)
        in [0xffffce9d, 0xffec9dba, 0xffa790db, 0xff5860a7].indexed) {
      final y = 62.0 + 16 * index;
      canvas.drawPath(
        Path()
          ..moveTo(0, y)
          ..quadraticBezierTo(size.width * .45, y - 25, size.width, y + 14)
          ..lineTo(size.width, size.height)
          ..lineTo(0, size.height)
          ..close(),
        paint..color = Color(color),
      );
    }
    canvas.drawOval(
      Rect.fromCenter(
        center: Offset(size.width * .84 - 22 * progress, 53 - 15 * progress),
        width: 23,
        height: 30,
      ),
      paint..color = const Color(0xffdb5689),
    );
  }

  @override
  bool shouldRepaint(_Hills oldDelegate) => oldDelegate.progress != progress;
}
