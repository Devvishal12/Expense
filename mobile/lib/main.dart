import 'storage_native.dart'
    if (dart.library.js_interop) 'storage_browser.dart';
import 'dart:async';
import 'package:http/http.dart' as http;
import 'ledger.dart';
import 'color_picker.dart' deferred as color_picker;
import 'budget_red.dart';
import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/foundation.dart'
    show defaultTargetPlatform, kDebugMode, kIsWeb;
import 'ui/notify.dart';
import 'ui/notify_debug.dart';
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:flutter/services.dart';

part 'compose.dart';
part 'sync.dart';
part 'website_qr.dart';

part 'fusion.dart';
part 'pastel_scene.dart';

const defaults = ['Food', 'Travel', 'Home', 'Shopping'];
const icons = [
  Icons.restaurant_rounded,
  Icons.directions_car_outlined,
  Icons.home_outlined,
  Icons.shopping_bag_outlined,
];
List<Color> get tones => [
  accent,
  const Color(0xff52525b),
  const Color(0xfffb7185),
  muted,
];
const groups = ['Family', 'Flatmates', 'Goa trip'];
typedef Entry = ({String name, int cost, int day, int cat, int group});
String cash(int n) {
  final rupees = (n.abs() ~/ 100).toString().replaceAllMapped(
    RegExp(r'(\d)(?=(\d\d)*\d{3}$)'),
    (m) => "${m[1]},",
  );
  final f = n.abs() % 100;
  return '${n < 0 ? "−" : ""}₹$rupees${f == 0 ? "" : ".${f.toString().padLeft(2, '0')}"}';
}

Widget txt(String s, [double size = 14, Color? color, int weight = 5]) => Text(
  s,
  style: TextStyle(
    fontSize: size,
    fontFamilyFallback: const ['Inter'],
    fontFamily:
        s.contains('₹') || RegExp(r'\d{2}[-/:]|\d%').hasMatch(s)
            ? 'JetBrains Mono'
            : size >= 21
            ? 'Bricolage Grotesque'
            : 'DM Sans',
    color: color ?? pen,
    fontWeight: FontWeight.values[weight - 1],
    letterSpacing: -size * .032,
    height: 1.24,
  ),
);
const gap = SizedBox(height: 16), space = SizedBox(width: 12);
Widget box(Widget child, {Color? color}) => Container(
  width: double.infinity,
  padding: const EdgeInsets.all(18),
  decoration: BoxDecoration(
    color: color ?? panel,
    borderRadius: BorderRadius.circular(16),
    border: Border.all(color: rule),
  ),
  child: child,
);
Widget line(Widget a, Widget b) => Row(children: [Expanded(child: a), b]);
Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await loadTheme();
  try {
    runApp(Expense(await openLedger()));
  } catch (_) {
    runApp(
      const MaterialApp(
        home: Scaffold(
          body: Center(
            child: Text('Could not open your local records. Restart to retry.'),
          ),
        ),
      ),
    );
  }
}

class Expense extends StatelessWidget {
  final Ledger db;
  final GlobalKey<NavigatorState> _navigatorKey = GlobalKey<NavigatorState>();
  Expense(this.db, {super.key});
  @override
  Widget build(BuildContext context) {
    NotificationService.instance.attach(_navigatorKey);
    return ValueListenableBuilder<int>(
      valueListenable: appearance,
      builder: (context, _, child) {
        MediaQuery.maybePlatformBrightnessOf(context);
        return MaterialApp(
          navigatorKey: _navigatorKey,
          debugShowCheckedModeBanner: false,
          theme: fusionTheme(),
          themeAnimationDuration: Duration.zero,
          builder:
              (context, child) =>
                  palette == 'pastel'
                      ? Stack(
                        fit: StackFit.expand,
                        children: [
                          const IgnorePointer(
                            child: PastelScene(backdrop: true),
                          ),
                          child!,
                        ],
                      )
                      : child!,
          home: Dashboard(db),
        );
      },
    );
  }
}

class Dashboard extends StatefulWidget {
  final Ledger db;
  const Dashboard(this.db, {super.key});
  @override
  State<Dashboard> createState() => _Dashboard();
}

class _Dashboard extends State<Dashboard> {
  Ledger? cloud;
  late MonthlyBudgetTracker monthly;
  String token = '', version = '', feed = '', account = '';
  bool busy = false, polling = false, offline = false;
  Timer? timer;
  @override
  void initState() {
    super.initState();
    monthly = MonthlyBudgetTracker.fromJson(
      widget.db.state['budgetRed'] as String?,
    );
    reconcileBudget(silent: true);
    timer = Timer.periodic(const Duration(seconds: 4), (_) => pull());
    restore();
  }

  String get budgetAccount =>
      cloud == null ? 'local' : (account.isEmpty ? 'cloud' : account);

  void saveBudget() {
    widget.db.state['budgetRed'] = monthly.toJson();
    widget.db.save?.call(jsonEncode(widget.db.state));
  }

  /// Feeds ledger records into the tracker. New records return a popup or
  /// warning. Duplicate syncs, seeding after launch and account switches
  /// never alert. Removed records stop counting toward the limit.
  BudgetAlert? reconcileBudget({bool silent = false}) {
    final id = budgetAccount;
    final switched = monthly.account != id;
    monthly.useAccount(id);
    final active = <String>{};
    BudgetAlert? latest;
    for (final r in db.records.reversed) {
      final p = budgetPaymentFromRecord(r);
      final amount = p['amount'] as int;
      active.add(p['id'] as String);
      final res = monthly.record(
        id: p['id'] as String,
        occurred: p['occurred'],
        amount: amount,
        eligible: (p['eligible'] as bool) && amount != 0,
        now: DateTime.now(),
        accountId: id,
      );
      if (silent || switched) continue;
      if (res.popup != null) {
        latest = res;
      } else if (latest == null && res.warning != null) {
        latest = res;
      }
    }
    monthly.entries.removeWhere((key, _) => !active.contains(key));
    saveBudget();
    return silent || switched ? null : latest;
  }

  void showBudgetAlert(BudgetAlert alert) {
    if (!mounted) return;
    final status = alert.status;
    if (alert.popup != null) {
      NotificationService.instance.budget(
        alert.popup!,
        'Monthly budget · ${inr(status.spent)} spent of ${inr(status.limit)}',
      );
      return;
    }
    if (alert.warning == null) return;
    NotificationService.instance.budget(
      'Budget warning',
      alert.warning!,
      actionLabel: 'Dismiss',
      onAction: () {
        monthly.dismissWarning(DateTime.now());
        saveBudget();
        if (mounted) setState(() {});
      },
    );
  }

  Widget redBanner() {
    final s = monthly.status(DateTime.now());
    if (!s.redBanner) return const SizedBox.shrink();
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(16),
      decoration: BoxDecoration(
        color: const Color(0xff3a1216),
        borderRadius: BorderRadius.circular(22),
        border: Border.all(color: const Color(0xffff6b6b).withAlpha(120)),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              const Icon(
                Icons.error_outline,
                color: Color(0xffff8080),
                size: 20,
              ),
              space,
              Expanded(
                child: txt(s.bannerText!, 16, const Color(0xffffd6d6), 7),
              ),
            ],
          ),
          const SizedBox(height: 6),
          txt(
            'Monthly budget · ${inr(s.spent)} spent of ${inr(s.limit)}',
            12,
            const Color(0xffffb3b3),
          ),
        ],
      ),
    );
  }

  Future<void> editMonthlyBudget() async {
    String amount = '', error = '';
    var threshold = monthly.thresholdPercent;
    final save = await showModalBottomSheet<bool>(
      context: context,
      isScrollControlled: true,
      builder:
          (ctx) => StatefulBuilder(
            builder:
                (ctx, update) => SafeArea(
                  child: SingleChildScrollView(
                    padding: EdgeInsets.fromLTRB(
                      20,
                      20,
                      20,
                      MediaQuery.viewInsetsOf(ctx).bottom + 24,
                    ),
                    child: Column(
                      mainAxisSize: MainAxisSize.min,
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        txt('Monthly budget', 22, pen, 7),
                        const SizedBox(height: 6),
                        txt(
                          'One personal spending limit for each calendar month (IST). Transfers and group shares do not count.',
                          13,
                          muted,
                        ),
                        gap,
                        TextField(
                          key: const Key('monthlyLimitField'),
                          keyboardType: const TextInputType.numberWithOptions(
                            decimal: true,
                          ),
                          onChanged: (v) => amount = v,
                          decoration: const InputDecoration(
                            labelText: 'Monthly limit (₹)',
                            helperText: 'Enter 0 to turn off',
                          ),
                        ),
                        gap,
                        txt('Warning at', 14, muted),
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 6,
                          children: [
                            for (final p in [0, 80, 90])
                              ChoiceChip(
                                label: Text(p == 0 ? 'Off' : '$p%'),
                                selected: threshold == p,
                                onSelected: (_) => update(() => threshold = p),
                              ),
                          ],
                        ),
                        gap,
                        if (error.isNotEmpty) txt(error, 14, orange),
                        PopButton(
                          onPressed: () {
                            final n =
                                calculate(amount.isEmpty ? '0' : amount) ?? -1;
                            if (n < 0) {
                              update(() => error = 'Check the amount');
                              return;
                            }
                            Navigator.pop(ctx, true);
                          },
                          child: const Text('Create / save'),
                        ),
                      ],
                    ),
                  ),
                ),
          ),
    );
    if (save != true || !mounted) return;
    final n = calculate(amount.isEmpty ? '0' : amount) ?? -1;
    if (n < 0) return;
    setState(() {
      monthly.setLimit(n);
      monthly.setThreshold(threshold);
      saveBudget();
    });
  }

  @override
  void dispose() {
    timer?.cancel();
    super.dispose();
  }

  void update(VoidCallback change) {
    if (mounted) setState(change);
  }

  int tab = 0, group = 0;
  List<String> get categories =>
      List<String>.from(db.state['labels'] ?? defaults);
  Ledger get db => cloud ?? widget.db;
  List<int> get limits => List<int>.from(db.state['limits']);
  DateTime date = DateTime.parse(dayKey(DateTime.now()) + 'T00:00:00Z');
  int period = 1;
  String query = '';
  static const months = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ];
  String get label => '${months[date.month - 1]} ${date.year}';
  String get prefix => dayKey(date).substring(0, 7);
  List<RowData> get current =>
      db.records.where((r) => r['date'].startsWith(prefix)).toList()
        ..sort((a, b) => b['date'].compareTo(a['date']));
  List<Entry> get rows => [
    for (final r in current)
      if (r['mode'] == 1 && r['payer'] == 'You')
        (
          name: r['name'] as String,
          cost: r['cost'] as int,
          cat: r['cat'] as int,
          day: int.parse(r['date'].substring(8)),
          group: r['book'] as int,
        ),
  ];
  int daily(DateTime d) => total(
    db.records.where(
      (r) => r['mode'] == 1 && r['payer'] == 'You' && r['date'] == dayKey(d),
    ),
  );
  int total(Iterable<RowData> data) =>
      data.fold<int>(0, (n, r) => n + (r['cost'] as int));
  final land = rootBundle
      .loadString('assets/land.json')
      .then((v) => jsonDecode(v) as List);
  int sum(Iterable<Entry> list) => list.fold(0, (a, b) => a + b.cost);
  int get spent => sum(rows);
  int get limit => limits.reduce((a, b) => a + b);
  void commit(VoidCallback action) {
    try {
      if (cloud != null) {
        submitChange(action);
        return;
      }
      setState(action);
    } catch (_) {
      NotificationService.instance.error(
        'Could not save. Reload or check storage.',
      );
    }
  }

  Future<void> add([int? target]) async {
    final r = await Navigator.push<RowData>(
      context,
      MaterialPageRoute(
        builder: (_) => Composer(db, target ?? (tab == 1 ? group : 0)),
      ),
    );
    if (r == null || !mounted) return;
    final id = DateTime.now().microsecondsSinceEpoch;
    commit(() {
      db.post({...r, 'id': id});
      date = DateTime.parse(r['date'] + 'T00:00:00Z');
      group = r['book'];
      query = '';
      if (tab != 1) tab = 0;
    });
    if (cloud == null && mounted) {
      final alert = reconcileBudget();
      setState(() {});
      if (alert != null) showBudgetAlert(alert);
    }
  }

  Future<void> create({bool wallet = false, int? budget}) async {
    String name = '', members = '', amount = '', kind = 'Family', error = '';
    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      builder:
          (ctx) => StatefulBuilder(
            builder:
                (ctx, update) => SafeArea(
                  child: SingleChildScrollView(
                    padding: EdgeInsets.fromLTRB(
                      20,
                      20,
                      20,
                      MediaQuery.viewInsetsOf(ctx).bottom + 24,
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        txt(
                          budget != null
                              ? 'Monthly limit · ${categories[budget]}'
                              : wallet
                              ? 'New account'
                              : 'Create book',
                          22,
                          pen,
                          7,
                        ),
                        gap,
                        if (!wallet && budget == null)
                          Wrap(
                            spacing: 6,
                            children: [
                              for (final k in types.skip(1))
                                ChoiceChip(
                                  label: Text(k),
                                  selected: k == kind,
                                  onSelected: (_) => update(() => kind = k),
                                ),
                            ],
                          ),
                        if (budget == null)
                          TextField(
                            onChanged: (v) => name = v.trim(),
                            decoration: const InputDecoration(
                              labelText: 'Name',
                            ),
                          ),
                        if (!wallet && budget == null)
                          TextField(
                            onChanged: (v) => members = v,
                            decoration: const InputDecoration(
                              labelText: 'Members, separated by commas',
                              helperText: 'You are included automatically',
                            ),
                          ),
                        if (wallet || budget != null || kind == 'Collection')
                          TextField(
                            keyboardType: const TextInputType.numberWithOptions(
                              decimal: true,
                            ),
                            onChanged: (v) => amount = v,
                            decoration: InputDecoration(
                              labelText:
                                  wallet
                                      ? 'Opening balance (₹)'
                                      : budget != null
                                      ? 'Limit (₹)'
                                      : 'Collection target (₹)',
                            ),
                          ),
                        gap,
                        if (error.isNotEmpty) txt(error, 14, orange),
                        PopButton(
                          onPressed: () {
                            final n =
                                calculate(amount.isEmpty ? '0' : amount) ?? -1;
                            final people = [
                              'You',
                              ...members
                                  .split(',')
                                  .map((m) => m.trim())
                                  .where((m) => m.isNotEmpty),
                            ];
                            if ((budget == null &&
                                    (name.isEmpty ||
                                        (wallet
                                                ? db.wallets.keys
                                                : db.books.map(
                                                  (b) => b['name'],
                                                ))
                                            .any(
                                              (s) =>
                                                  s.toLowerCase() ==
                                                  name.toLowerCase(),
                                            ))) ||
                                n < 0 ||
                                (!wallet &&
                                    (budget != null || kind == 'Collection') &&
                                    n == 0) ||
                                people
                                        .map((p) => p.toLowerCase())
                                        .toSet()
                                        .length !=
                                    people.length) {
                              update(
                                () =>
                                    error =
                                        'Check names, duplicates and amount',
                              );
                              return;
                            }
                            commit(() {
                              db.change(() {
                                if (wallet) {
                                  db.wallets[name] = n;
                                } else if (budget != null) {
                                  db.state['limits'][budget] = n;
                                } else {
                                  db.books.add({
                                    'name': name,
                                    'type': kind,
                                    'members': people,
                                    'target': n,
                                  });
                                }
                              });
                              if (!wallet && budget == null)
                                group = db.books.length - 1;
                              Navigator.pop(ctx);
                            });
                          },
                          child: const Text('Create / save'),
                        ),
                      ],
                    ),
                  ),
                ),
          ),
    );
  }

  Future<void> settle() async {
    final net = db.shares(group);
    final from = net.keys.firstWhere((k) => net[k]! < 0);
    final to = net.keys.firstWhere((k) => net[k]! > 0);
    final amount = math.min(-net[from]!, net[to]!);
    String wallet = db.wallets.keys.first;
    final ok = await showDialog<bool>(
      context: context,
      builder:
          (ctx) => AlertDialog(
            title: const Text('Record settlement'),
            content: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Text('$from → $to  ·  ${cash(amount)}'),
                gap,
                const Text(
                  'Confirm only after payment. This records it locally without sending money.',
                ),
                if ([from, to].contains('You'))
                  DropdownButtonFormField<String>(
                    value: wallet,
                    decoration: const InputDecoration(
                      labelText: 'Your account',
                    ),
                    items: [
                      for (final w in db.wallets.keys)
                        DropdownMenuItem(value: w, child: Text(w)),
                    ],
                    onChanged: (v) => wallet = v!,
                  ),
              ],
            ),
            actions: [
              TextButton(
                onPressed: () => Navigator.pop(ctx),
                child: const Text('Cancel'),
              ),
              PopButton(
                onPressed: () => Navigator.pop(ctx, true),
                child: const Text('Mark paid'),
              ),
            ],
          ),
    );
    if (ok == true && mounted)
      commit(() {
        final now = DateTime.now();
        db.post({
          'id': now.microsecondsSinceEpoch,
          'mode': 3,
          'book': group,
          'payer': from,
          'receiver': to,
          'date': dayKey(now),
          'name': '$from → $to',
          'wallet': wallet,
          'cost': amount,
        });
        date = DateTime.utc(now.year, now.month, now.day);
      });
  }

  Widget record(RowData r) {
    final mode = r['mode'] as int;
    final tone =
        mode == 3
            ? violet
            : r['payer'] == 'You'
            ? [mint, orange, blue][mode]
            : muted;
    return Column(
      children: [
        ListTile(
          contentPadding: const EdgeInsets.symmetric(horizontal: 8),
          tileColor: panel,
          leading: CircleAvatar(
            backgroundColor: tone.withAlpha(28),
            child: Icon(
              mode >= 2
                  ? Icons.swap_horiz
                  : mode == 0
                  ? Icons.south_west
                  : icons[r['cat'] % 4],
              color: tone,
            ),
          ),
          title: Text(r['name']),
          subtitle: txt(
            "${r['date']} · ${r['payer'] == 'You' ? r['wallet'] : "By ${r['payer']}"} · ${db.books[r['book']]['name']}",
            11,
            muted,
          ),
          trailing: txt(
            '${r['payer'] == 'You' ? ['+', '−', '', ''][mode] : ''}${cash(r['cost'])}',
            14,
            tone,
            7,
          ),
          onTap: () async {
            final yes = await showDialog<bool>(
              context: context,
              builder:
                  (ctx) => AlertDialog(
                    title: Text(r['name']),
                    content: Text(
                      "${modes[mode]} · ${cash(r['cost'])}\n${r['date']}\n${mode == 2
                          ? "${r['wallet']} → ${r['to']}"
                          : mode == 1
                          ? "${categories[r['cat']]} · ${r['split'].join(', ')}"
                          : r['payer']}",
                    ),
                    actions: [
                      TextButton(
                        onPressed: () => Navigator.pop(ctx),
                        child: const Text('Close'),
                      ),
                      TextButton(
                        onPressed: () => Navigator.pop(ctx, true),
                        child: Text(
                          cloud == null ? 'Delete record' : 'Delete everywhere',
                        ),
                      ),
                    ],
                  ),
            );
            if (yes == true && mounted)
              commit(() => db.change(() => db.records.remove(r)));
          },
        ),
        const ReceiptRule(),
      ],
    );
  }

  Widget atlas(String title, String amount, String caption) => Container(
    clipBehavior: Clip.antiAlias,
    decoration: BoxDecoration(
      borderRadius: BorderRadius.circular(16),
      color: panel,
      border: Border.all(color: rule),
    ),
    child: Stack(
      children: [
        Positioned(
          right: -35,
          top: -14,
          child: FutureBuilder<List>(
            future: land,
            builder:
                (_, snap) => CustomPaint(
                  size: const Size.square(200),
                  painter: Globe(snap.data ?? [], -1),
                ),
          ),
        ),
        Padding(
          padding: const EdgeInsets.fromLTRB(18, 28, 130, 28),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              txt(title, 13, blue),
              gap,
              FittedBox(child: txt(amount, 29, pen, 7)),
              gap,
              txt(caption, 12, muted),
            ],
          ),
        ),
      ],
    ),
  );
  List<Widget> records() {
    final mine = current.where((r) => r['payer'] == 'You');
    final income = total(mine.where((r) => r['mode'] == 0));
    return [
      if (monthly.status(DateTime.now()).redBanner) ...[redBanner(), gap],
      atlas('Monthly balance', cash(income - spent), 'Income less expenses'),
      gap,
      box(
        Row(
          children: [
            for (final item in [
              ('Expenses', spent, orange),
              ('Income', income, mint),
              ('Transfers', total(mine.where((r) => r['mode'] == 2)), blue),
            ])
              Expanded(
                child: Column(
                  children: [
                    txt(item.$1, 12, muted),
                    const SizedBox(height: 6),
                    FittedBox(child: txt(cash(item.$2), 17, item.$3, 7)),
                  ],
                ),
              ),
          ],
        ),
      ),
      gap,
      TextField(
        decoration: const InputDecoration(
          prefixIcon: Icon(Icons.search),
          hintText: 'Search records',
        ),
        onChanged: (s) => setState(() => query = s.toLowerCase()),
      ),
      gap,
      if (current.isEmpty) txt('Tap + to add your first record.', 15, muted),
      for (final r in current)
        if ('${r['name']} ${db.books[r['book']]['name']} ${r['wallet']}'
            .toLowerCase()
            .contains(query))
          record(r),
    ];
  }

  List<Widget> books() {
    final b = db.books[group], kind = b['type'];
    final entries = db.records.where((r) => r['book'] == group);
    final list = entries.where((r) => r['date'].startsWith(prefix));
    final collected = total(entries.where((r) => r['mode'] == 0));
    return [
      for (final g in db.state['groups'] ?? [])
        ExpansionTile(
          title: Text(g['name']),
          subtitle: Text('Shared group · ${g["items"].length} expenses'),
          children: [
            for (final e in g['items'])
              ListTile(
                title: Text(e['name']),
                subtitle: Text(e['payer']),
                trailing: txt(cash(e['cost'])),
              ),
          ],
        ),
      line(
        txt('My books', 20),
        TextButton.icon(
          onPressed: create,
          icon: const Icon(Icons.add),
          label: const Text('New book'),
        ),
      ),
      Wrap(
        spacing: 6,
        children: [
          for (int i = 0; i < db.books.length; i++)
            ChoiceChip(
              label: Text(db.books[i]['name']),
              selected: group == i,
              onSelected: (_) => setState(() => group = i),
            ),
        ],
      ),
      gap,
      atlas(
        '$kind book',
        cash(
          kind == 'Collection'
              ? collected
              : total(list.where((r) => r['mode'] == 1)),
        ),
        kind == 'Collection'
            ? 'Target · ${cash(b['target'])}'
            : 'Spent · $label',
      ),
      gap,
      if (kind == 'Collection')
        LinearProgressIndicator(value: math.min(1.0, collected / b['target'])),
      if (kind == 'Family' || kind == 'Trip')
        box(
          Column(
            children: [
              line(txt('Equal splits', 17), txt('All time', 12, muted)),
              gap,
              for (final e in db.shares(group).entries)
                line(
                  txt(e.key),
                  txt(
                    e.value == 0
                        ? 'Settled'
                        : '${e.value > 0 ? "Gets" : "Owes"} ${cash(e.value.abs())}',
                    14,
                    e.value < 0 ? orange : mint,
                  ),
                ),
            ],
          ),
        ),
      if ((kind == 'Family' || kind == 'Trip') &&
          db.shares(group).values.any((v) => v > 0))
        TextButton(onPressed: settle, child: const Text('Record settlement')),
      if (kind == 'Collection')
        for (final m in b['members'])
          line(
            txt(m),
            txt(
              cash(
                total(entries.where((r) => r['mode'] == 0 && r['payer'] == m)),
              ),
              15,
              mint,
            ),
          ),
      if (kind == 'Recurring')
        for (final r
            in entries
                .where(
                  (r) =>
                      r['mode'] == 1 &&
                      r['date'].startsWith(dayKey(month(-1)).substring(0, 7)),
                )
                .toList())
          if (!list.any((v) => v['source'] == r['id'] && r['id'] != null))
            TextButton(
              onPressed:
                  month(0).isAfter(DateTime.now())
                      ? null
                      : () => commit(
                        () => db.post({
                          ...r,
                          'date': dayKey(month(0)),
                          'source': r['id'],
                          'id': DateTime.now().microsecondsSinceEpoch,
                        }),
                      ),
              child: Text("Repeat ${r['name']} · ${cash(r['cost'])}"),
            ),
      gap,
      PopButton(
        onPressed: () => add(group),
        child: Text(kind == 'Collection' ? 'Add contribution' : 'Add record'),
      ),
      gap,
      if (kind == 'Recurring')
        txt('Last month’s bills can be repeated once each.', 13, muted),
      ...list.map(record),
    ];
  }

  List<Widget> wallets() => [
    atlas(
      'All accounts',
      cash(db.wallets.keys.fold<int>(0, (n, w) => n + db.balance(w))),
      'Current balance',
    ),
    gap,
    for (final w in db.wallets.keys) ...[
      box(line(txt(w, 16), txt(cash(db.balance(w)), 17, mint))),
      gap,
    ],
    OutlinedButton(
      onPressed: () => create(wallet: true),
      child: const Text('New account'),
    ),
  ];
  @override
  Widget build(BuildContext context) {
    const names = ['Records', 'Books', 'Analysis', 'Budgets', 'Accounts'];
    final pages = [records, books, home, budgets, wallets];
    return Scaffold(
      appBar: AppBar(
        backgroundColor: ink,
        title: txt(names[tab], 23, pen, 7),
        actions: [
          IconButton(
            tooltip: 'Appearance',
            icon: const Icon(Icons.palette_outlined),
            onPressed:
                () => Navigator.push(
                  context,
                  MaterialPageRoute(builder: (_) => const AppearancePage()),
                ),
          ),
          if (kDebugMode)
            IconButton(
              tooltip: 'Notification debug',
              icon: const Icon(Icons.bug_report_outlined),
              onPressed:
                  () => Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => const NotificationDebugScreen(),
                    ),
                  ),
            ),
          TextButton.icon(
            onPressed: busy ? null : connection,
            icon: Icon(
              cloud == null
                  ? Icons.person_outline
                  : offline
                  ? Icons.cloud_off
                  : Icons.cloud_done_outlined,
            ),
            label: Text(
              busy
                  ? 'Saving…'
                  : cloud == null
                  ? 'Sign in'
                  : offline
                  ? 'Offline'
                  : 'Synced',
            ),
          ),
          space,
        ],
      ),
      floatingActionButtonLocation: FloatingActionButtonLocation.centerFloat,
      floatingActionButton: Tooltip(
        message: 'New record',
        child: PopButton(onPressed: add, child: const Icon(Icons.add)),
      ),
      bottomNavigationBar: NavigationBar(
        height: 70,
        backgroundColor: panel,
        indicatorColor: blue.withAlpha(45),
        selectedIndex: tab,
        onDestinationSelected:
            (v) => setState(() {
              tab = v;
              query = '';
            }),
        destinations: [
          for (int i = 0; i < 5; i++)
            NavigationDestination(
              icon: Icon(
                [
                  Icons.receipt_long_outlined,
                  Icons.auto_stories_outlined,
                  Icons.pie_chart_outline,
                  Icons.savings_outlined,
                  Icons.wallet_outlined,
                ][i],
              ),
              label: names[i],
            ),
        ],
      ),
      body: SafeArea(
        child: ListView(
          key: ValueKey(tab),
          padding: const EdgeInsets.fromLTRB(14, 4, 14, 90),
          children: [
            if (tab != 4)
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  raised(
                    Icons.chevron_left,
                    'Earlier',
                    () => setState(
                      () => date = month(0).subtract(const Duration(days: 1)),
                    ),
                  ),
                  txt(label, 16),
                  raised(
                    Icons.chevron_right,
                    'Later',
                    () => setState(
                      () => date = month(2).subtract(const Duration(days: 1)),
                    ),
                  ),
                ],
              ),
            gap,
            ...pages[tab](),
          ],
        ),
      ),
    );
  }

  int range(DateTime start, DateTime end) {
    int n = 0;
    for (var d = start; d.isBefore(end); d = d.add(const Duration(days: 1))) {
      n += daily(d);
    }
    return n;
  }

  void info(String title, String value) =>
      NotificationService.instance.success('$title · $value');
  Widget raised(
    IconData icon,
    String label,
    VoidCallback? tap, {
    bool active = false,
  }) => Container(
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      color: active ? accent : inset,
      border: Border.all(color: rule),
    ),
    child: IconButton(
      tooltip: label,
      onPressed: tap,
      icon: Icon(icon, size: 19, color: active ? onAccent : muted),
      constraints: const BoxConstraints.tightFor(width: 42, height: 44),
    ),
  );
  DateTime month(int offset) => DateTime.utc(date.year, date.month + offset);
  Widget chart() {
    final weekly = period == 0, yearly = period == 2;
    final start =
        weekly
            ? date.subtract(const Duration(days: 6))
            : month(yearly ? -11 : 0);
    final end = weekly ? date.add(const Duration(days: 1)) : month(1);
    final prev =
        weekly
            ? start.subtract(const Duration(days: 7))
            : month(yearly ? -23 : -1);
    final values = <int>[], labels = <String>[];
    for (var d = start; d.isBefore(end);) {
      final next =
          yearly
              ? DateTime.utc(d.year, d.month + 1)
              : d.add(Duration(days: weekly ? 1 : 7));
      final stop = next.isAfter(end) ? end : next;
      values.add(range(d, stop));
      labels.add(
        yearly
            ? months[d.month - 1].substring(0, 3)
            : weekly || stop.difference(d).inDays == 1
            ? '${d.day}'
            : '${d.day}–${stop.subtract(const Duration(days: 1)).day}',
      );
      d = stop;
    }
    final maxValue = values.reduce(math.max);
    final total = range(start, end), previous = range(prev, start);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Row(
          children: [
            txt('Expenses', 17, pen, 6),
            const Spacer(),
            Flexible(
              flex: 5,
              child: FittedBox(
                child: Container(
                  padding: const EdgeInsets.all(4),
                  decoration: rim(28),
                  child: Row(
                    children: [
                      for (int i = 0; i < 3; i++)
                        InkWell(
                          onTap: () => setState(() => period = i),
                          child: Container(
                            padding: const EdgeInsets.symmetric(
                              horizontal: 10,
                              vertical: 12,
                            ),
                            decoration: BoxDecoration(
                              borderRadius: BorderRadius.circular(22),
                              color: period == i ? pen : Colors.transparent,
                            ),
                            child: txt(
                              ['Weekly', 'Monthly', 'Yearly'][i],
                              13,
                              i == period ? ink : pen,
                            ),
                          ),
                        ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ),
        gap,
        Wrap(
          spacing: 12,
          crossAxisAlignment: WrapCrossAlignment.center,
          children: [
            txt(cash(total), 28, pen, 6),
            txt('vs ${cash(previous)} previous period', 12, muted),
          ],
        ),
        const SizedBox(height: 30),
        SizedBox(
          height: 235,
          child: Stack(
            children: [
              Row(
                crossAxisAlignment: CrossAxisAlignment.end,
                children: [
                  for (int i = 0; i < values.length; i++)
                    Expanded(
                      child: GestureDetector(
                        onTap: () => info(labels[i], cash(values[i])),
                        child: Column(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            Container(
                              height: math.max(
                                4.0,
                                205 * values[i] / math.max(1, maxValue),
                              ),
                              margin: const EdgeInsets.symmetric(horizontal: 2),
                              decoration:
                                  values[i] == maxValue && maxValue > 0
                                      ? glow
                                      : rim(8),
                              child: ClipRRect(
                                borderRadius: BorderRadius.circular(8),
                                child: CustomPaint(
                                  painter: Stripes(values[i] != maxValue),
                                  child: const SizedBox.expand(),
                                ),
                              ),
                            ),
                            const SizedBox(height: 14),
                            FittedBox(
                              child: txt(labels[i], yearly ? 9 : 11, muted),
                            ),
                          ],
                        ),
                      ),
                    ),
                ],
              ),
              if (total == 0)
                Center(child: txt('No expenses in this period', 13, muted)),
            ],
          ),
        ),
        gap,
      ],
    );
  }

  BoxDecoration rim(double radius) => BoxDecoration(
    borderRadius: BorderRadius.circular(radius),
    color: inset,
    border: Border.all(color: rule),
  );
  BoxDecoration get glow =>
      BoxDecoration(borderRadius: BorderRadius.circular(8), color: accent);
  Widget calendar() {
    final offset = month(0).weekday - 1,
        count = month(1).subtract(const Duration(days: 1)).day;
    return Container(
      decoration: rim(22),
      padding: const EdgeInsets.all(12),
      child: Column(
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              raised(
                Icons.chevron_left,
                'Previous month',
                () => setState(
                  () => date = month(0).subtract(const Duration(days: 1)),
                ),
              ),
              txt('${months[date.month - 1]} ${date.year}', 15),
              raised(
                Icons.chevron_right,
                'Next month',
                () => setState(
                  () => date = month(2).subtract(const Duration(days: 1)),
                ),
              ),
            ],
          ),
          gap,
          Row(
            children: [
              for (final l in 'MTWTFSS'.split(''))
                Expanded(child: Center(child: txt(l, 11, muted))),
            ],
          ),
          const SizedBox(height: 8),
          for (int w = 0; w < (offset + count + 6) ~/ 7; w++)
            Row(
              children: [
                for (int j = 0; j < 7; j++)
                  Expanded(
                    child: Builder(
                      builder: (_) {
                        final n = w * 7 + j - offset + 1;
                        if (n < 1 || n > count) return const SizedBox();
                        final d = DateTime.utc(date.year, date.month, n);
                        return GestureDetector(
                          onTap: () => setState(() => date = d),
                          child: Container(
                            margin: const EdgeInsets.all(2),
                            height: 44,
                            decoration: n == date.day ? glow : rim(9),
                            child: Stack(
                              alignment: Alignment.center,
                              children: [
                                txt('$n', 12),
                                if (daily(d) > 0)
                                  Positioned(
                                    bottom: 4,
                                    child: CircleAvatar(
                                      radius: 2.5,
                                      backgroundColor:
                                          n == date.day ? onAccent : blue,
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
                  ),
              ],
            ),
          gap,
          line(
            txt('Day · ${cash(daily(date))}', 13),
            txt('Month · ${cash(range(month(0), month(1)))}', 13, blue),
          ),
        ],
      ),
    );
  }

  Widget feature() => Container(
    padding: const EdgeInsets.all(5),
    decoration: BoxDecoration(
      color: panel,
      border: Border.all(color: rule),
      borderRadius: BorderRadius.circular(16),
    ),
    child: Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(9, 12, 9, 0),
          child: chart(),
        ),
        calendar(),
      ],
    ),
  );
  List<Widget> analytics() => [
    Builder(builder: (_) => box(chart())),
    gap,
    Builder(builder: (_) => breakdown()),
    gap,
    Builder(builder: (_) => box(calendar())),
  ];
  Widget breakdown() => box(
    Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        txt('Spending by budget', 18),
        gap,
        Row(
          children: [
            Expanded(
              child: AspectRatio(
                aspectRatio: 1,
                child: Stack(
                  alignment: Alignment.center,
                  children: [
                    for (int i = 0; i < categories.length; i++)
                      Padding(
                        padding: const EdgeInsets.all(10),
                        child: Transform.rotate(
                          angle:
                              2 *
                              math.pi *
                              sum(rows.where((r) => r.cat < i)) /
                              spent,
                          child: SizedBox.expand(
                            child: CircularProgressIndicator(
                              value: sum(rows.where((r) => r.cat == i)) / spent,
                              color: tones[i % 4],
                              strokeWidth: 16,
                            ),
                          ),
                        ),
                      ),
                    txt(cash(spent), 14),
                  ],
                ),
              ),
            ),
            space,
            Expanded(
              child: Column(
                children: [
                  for (int i = 0; i < categories.length; i++)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: line(
                        txt(categories[i], 13, pen),
                        txt(
                          '${(sum(rows.where((r) => r.cat == i)) * 100 / spent).round()}%',
                          12,
                        ),
                      ),
                    ),
                ],
              ),
            ),
          ],
        ),
        gap,
        txt('Personal spending · $label', 13, muted),
      ],
    ),
  );
  List<Widget> home() => [
    if (palette == 'pastel') ...[const PastelScene(), gap],
    if (monthly.status(DateTime.now()).redBanner) ...[redBanner(), gap],
    Builder(builder: (_) => feature()),
    gap,
    if (rows.isNotEmpty) ...[
      InkWell(
        onTap: wrapped,
        child: box(
          Row(
            children: [
              CustomPaint(
                size: const Size.square(44),
                painter: Bloom(violet, 0),
              ),
              space,
              Expanded(child: txt('Money Wrapped', 18)),
              Icon(Icons.play_circle, color: violet),
            ],
          ),
          color: panel,
        ),
      ),
      gap,
      Builder(builder: (_) => breakdown()),
      gap,
      box(
        txt(
          'You spent ${cash(spent)} across ${rows.length} expenses in $label. Your average was ${cash((spent / rows.length).round())}.',
        ),
      ),
      gap,
      ...rows.take(3).map((row) => Builder(builder: (_) => tile(row))),
    ] else
      txt('No expenses in $label'),
  ];
  Widget tile(Entry e) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 9),
    child: Row(
      children: [
        CircleAvatar(
          radius: 22,
          backgroundColor: tones[e.cat % 4].withAlpha(30),
          child: Icon(icons[e.cat % 4], color: blue, size: 21),
        ),
        space,
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              txt(e.name, 15, pen, 6),
              txt(
                '${categories[e.cat]} · ${e.group < 0 ? "Private" : db.books[e.group]['name']}',
                12,
                muted,
              ),
            ],
          ),
        ),
        txt(cash(e.cost), 16, pen, 7),
      ],
    ),
  );
  List<Widget> budgets() => [
    Builder(
      builder: (_) {
        final ms = monthly.status(DateTime.now());
        return box(
          color: ms.redBanner ? const Color(0xff3a1216) : panel,
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              line(
                txt('Monthly budget', 17, ms.redBanner ? Colors.white : pen, 7),
                TextButton(
                  onPressed: editMonthlyBudget,
                  child: Text(ms.isSet ? 'Edit limit' : 'Set limit'),
                ),
              ),
              const SizedBox(height: 6),
              if (!ms.isSet)
                txt(
                  'Set one personal spending limit for each month. Transfers and group shares do not count.',
                  13,
                  muted,
                )
              else ...[
                txt(
                  '${inr(ms.spent)} spent of ${inr(ms.limit)}',
                  16,
                  ms.redBanner ? const Color(0xffffd6d6) : pen,
                  7,
                ),
                const SizedBox(height: 4),
                txt(
                  ms.over
                      ? '${inr(ms.overBy)} over · Balance −${inr(ms.overBy)}'
                      : ms.reached
                      ? 'Limit reached · ₹0 left'
                      : '${inr(ms.remaining)} left · warning at ${ms.thresholdPercent == 0 ? "off" : "${ms.thresholdPercent}%"}',
                  13,
                  ms.redBanner ? const Color(0xffff8080) : muted,
                ),
              ],
            ],
          ),
        );
      },
    ),
    gap,
    if (monthly.status(DateTime.now()).redBanner) ...[redBanner(), gap],
    line(
      txt('My budgets (4)', 22, pen, 7),
      raised(Icons.add, 'Record expense', add, active: true),
    ),
    gap,
    txt('Total spend · ${cash(spent)} of ${cash(limit)}', 14, muted),
    gap,
    for (int i = 0; i < categories.length; i++) ...[
      Builder(
        builder: (_) {
          final v = sum(rows.where((e) => e.cat == i)), rem = limits[i] - v;
          return box(
            Column(
              children: [
                Row(
                  children: [
                    IconButton(
                      tooltip: "Edit limit",
                      onPressed: () => create(budget: i),
                      icon: Icon(icons[i % 4], color: blue),
                    ),
                    space,
                    Expanded(child: txt(categories[i], 17, pen, 7)),
                    txt(cash(v), 17, rem < 0 ? orange : pen, 7),
                  ],
                ),
                gap,
                LinearProgressIndicator(
                  minHeight: 9,
                  borderRadius: BorderRadius.circular(8),
                  value: limits[i] == 0 ? 0 : math.min(1.0, v / limits[i]),
                  color:
                      rem < 0
                          ? const Color(0xfffb7185)
                          : limits[i] > 0 && v >= limits[i] * .75
                          ? const Color(0xfff59e0b)
                          : mint,
                  backgroundColor: inset,
                ),
                gap,
                line(
                  txt('Of ${cash(limits[i])}', 13, muted),
                  txt(
                    '${cash(rem.abs())} ${rem < 0 ? "over" : "left"}',
                    13,
                    rem < 0 ? orange : muted,
                  ),
                ),
              ],
            ),
          );
        },
      ),
      gap,
    ],
  ];
  void wrapped() {
    final top = rows.reduce((a, b) => a.cost > b.cost ? a : b);
    final totals = List.generate(
      categories.length,
      (i) => sum(rows.where((r) => r.cat == i)),
    );
    final best = totals.indexOf(totals.reduce(math.max));
    final days = rows.map((e) => e.day).toSet();
    int amount(int n) => daily(month(0).add(Duration(days: n - 1)));
    final peak = days.reduce((a, b) => amount(a) > amount(b) ? a : b);
    final slides = [
      (
        'Your spending in $label',
        cash(spent),
        '${rows.length} expenses across ${days.length} days of tracking.',
      ),
      (
        'Your top category',
        categories[best],
        '${cash(totals[best])} · ${(totals[best] * 100 / spent).round()}% of your spending',
      ),
      (
        'Your biggest day',
        '$peak ${months[date.month - 1]}',
        'You logged ${cash(amount(peak))}.',
      ),
      (
        'Your largest expense',
        cash(top.cost),
        '${top.name} · ${categories[top.cat]}',
      ),
      (
        'Your average expense',
        cash((spent / rows.length).round()),
        '${rows.length} expenses in ${categories.length} categories.',
      ),
      (
        'Money Wrapped',
        '$label',
        '${cash(spent)} spent   ·   ${rows.length} expenses\nTop category   ·   ${categories[best]}',
      ),
    ];
    Navigator.push(
      context,
      MaterialPageRoute(builder: (_) => Story(slides, label)),
    );
  }
}

class Story extends StatefulWidget {
  final List<(String, String, String)> slides;
  final String label;
  const Story(this.slides, this.label, {super.key});
  @override
  State<Story> createState() => _Story();
}

class _Story extends State<Story> with SingleTickerProviderStateMixin {
  int i = 0;
  bool paused = false;
  late final AnimationController timer;
  @override
  void initState() {
    super.initState();
    timer = AnimationController(
      vsync: this,
      duration: const Duration(seconds: 7),
    )..addStatusListener((s) {
      if (s == AnimationStatus.completed && i < 5) move(i + 1);
    });
    paused =
        WidgetsBinding
            .instance
            .platformDispatcher
            .accessibilityFeatures
            .disableAnimations;
    if (!paused) timer.forward();
  }

  @override
  void dispose() {
    timer.dispose();
    super.dispose();
  }

  void move(int n) {
    if (n < 0) return;
    timer.reset();
    setState(() => i = n % 6);
    if (i < 5 && !paused) timer.forward();
  }

  Widget control(IconData icon, String name, VoidCallback? tap) =>
      IconButton.filled(
        tooltip: name,
        style: IconButton.styleFrom(
          backgroundColor: inset,
          foregroundColor: pen,
        ),
        onPressed: tap,
        icon: Icon(icon),
      );
  @override
  Widget build(BuildContext context) {
    final slide = widget.slides[i];
    final paper = panel;
    return Scaffold(
      backgroundColor: paper,
      body: SafeArea(
        child: GestureDetector(
          behavior: HitTestBehavior.opaque,
          onHorizontalDragEnd: (e) {
            if (e.primaryVelocity!.abs() > 80)
              move(i + (e.primaryVelocity! < 0 ? 1 : -1));
          },
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Column(
              children: [
                AnimatedBuilder(
                  animation: timer,
                  builder:
                      (_, child) => Row(
                        children: [
                          for (int n = 0; n < 6; n++)
                            Expanded(
                              child: Padding(
                                padding: const EdgeInsets.all(2),
                                child: LinearProgressIndicator(
                                  backgroundColor: Colors.black12,
                                  color: pen,
                                  value:
                                      n < i || i == 5
                                          ? 1
                                          : n == i
                                          ? timer.value
                                          : 0,
                                ),
                              ),
                            ),
                        ],
                      ),
                ),
                gap,
                Row(
                  children: [
                    Expanded(
                      child: txt('${widget.label}  ·  ${i + 1}/6', 16, pen, 7),
                    ),
                    if (i != 5)
                      control(
                        paused ? Icons.play_arrow : Icons.pause,
                        paused ? 'Resume' : 'Pause',
                        () {
                          setState(() => paused = !paused);
                          if (paused) {
                            timer.stop();
                          } else {
                            timer.forward();
                          }
                        },
                      ),
                    control(
                      Icons.close,
                      'Close recap',
                      () => Navigator.pop(context),
                    ),
                  ],
                ),
                Expanded(
                  child: Center(
                    child: SingleChildScrollView(
                      child: Column(
                        children: [
                          TweenAnimationBuilder<double>(
                            key: ValueKey(i),
                            duration: const Duration(milliseconds: 850),
                            curve: Curves.easeOutCubic,
                            tween: Tween(begin: 0.0, end: 1.0),
                            builder:
                                (_, v, c) => Transform.rotate(
                                  angle: v * math.pi,
                                  child: Transform.scale(scale: v, child: c),
                                ),
                            child: CustomPaint(
                              size: Size.square(
                                math.min(
                                  245,
                                  MediaQuery.sizeOf(context).height * .3,
                                ),
                              ),
                              painter: Bloom(paper, i),
                            ),
                          ),
                          const SizedBox(height: 36),
                          txt(slide.$1.toUpperCase(), 14, pen, 7),
                          gap,
                          FittedBox(child: txt(slide.$2, 58, pen, 9)),
                          gap,
                          txt(slide.$3, 16, pen, 6),
                        ],
                      ),
                    ),
                  ),
                ),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    control(
                      Icons.chevron_left,
                      'Back',
                      i == 0 ? null : () => move(i - 1),
                    ),
                    txt('Money Wrapped', 16, pen, 8),
                    control(
                      i == 5 ? Icons.replay : Icons.chevron_right,
                      i == 5 ? 'Replay' : 'Next',
                      () => move(i + 1),
                    ),
                  ],
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class Bloom extends CustomPainter {
  final Color paper;
  final int index;
  Bloom(this.paper, this.index);
  @override
  void paint(Canvas canvas, Size size) {
    final p = Paint();
    canvas.translate(size.width / 2, size.height / 2);
    canvas.scale(size.width / 220);
    for (int i = 0; i < 24; i++) {
      canvas.rotate(math.pi / 12);
      canvas.save();
      canvas.translate(0, -60);
      canvas.rotate(.22 + index * .12);
      canvas.drawRRect(
        RRect.fromRectAndRadius(
          const Rect.fromLTWH(-11, -41, 22, 94),
          Radius.circular(index % 2 == 0 ? 11 : 2),
        ),
        p..color = i.isEven ? pen : accent,
      );
      canvas.restore();
    }
    canvas.drawCircle(Offset.zero, 29, p..color = paper);
    for (int i = 0; i < 4; i++) {
      canvas.rotate(math.pi / 2);
      canvas.drawPath(
        Path()
          ..moveTo(0, -26)
          ..quadraticBezierTo(2, -2, 26, 0)
          ..lineTo(0, 0)
          ..close(),
        p..color = pen,
      );
    }
  }

  @override
  bool shouldRepaint(Bloom old) => index != old.index;
}

class Globe extends CustomPainter {
  final List points;
  final int group;
  Globe(this.points, this.group);
  @override
  void paint(Canvas c, Size s) {
    const center = Offset(100, 100);
    final p = Paint()..color = inset;
    c.drawCircle(center, 94, p);
    Offset? project(num lat, num lon) {
      final a = lat * math.pi / 180,
          b = (lon - 78) * math.pi / 180,
          z = math.cos(a) * math.cos(b);
      if (z * math.cos(.35) + math.sin(a) * math.sin(.35) < 0) return null;
      return center +
          Offset(
            94 * math.cos(a) * math.sin(b),
            94 * (z * math.sin(.35) - math.sin(a) * math.cos(.35)),
          );
    }

    for (final f in points) {
      final pos = project(f[0], f[1]);
      if (pos != null) c.drawCircle(pos, 1.15, p..color = blue);
    }
    if (group >= 0)
      for (final city
          in [
            [
              [28, 77],
              [25, 85],
              [25, 83],
            ],
            [
              [28, 77],
              [27, 76],
            ],
            [
              [19, 73],
              [15, 74],
            ],
          ][group]) {
        final pos = project(city[0], city[1])!;
        c.drawCircle(pos, 9, p..color = mint.withAlpha(65));
        c.drawCircle(pos, 3, p..color = mint);
      }
  }

  @override
  bool shouldRepaint(Globe old) => points != old.points || group != old.group;
}

class Stripes extends CustomPainter {
  final bool stripes;
  Stripes(this.stripes);
  @override
  void paint(Canvas c, Size size) {
    if (stripes) {
      final p =
          Paint()
            ..color = pen.withAlpha(10)
            ..strokeWidth = 1;
      for (double y = 0; y < size.height + size.width; y += 6) {
        c.drawLine(Offset(0, y), Offset(size.width, y - size.width), p);
      }
    }
    if (size.height > 12)
      c.drawRRect(
        RRect.fromRectAndRadius(
          Rect.fromLTWH(size.width * .25, 5, size.width * .5, 3),
          const Radius.circular(2),
        ),
        Paint()..color = muted,
      );
  }

  @override
  bool shouldRepaint(Stripes old) => old.stripes != stripes;
}
