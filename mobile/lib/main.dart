import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

const ink = Color(0xff080809),
    panel = Color(0xff121214),
    muted = Color(0xffaaaab2),
    blue = Color(0xff78aaff),
    mint = Color(0xff73e3be),
    violet = Color(0xffc1a5ff),
    orange = Color(0xffffad75);
const categories = ['Food', 'Travel', 'Home', 'Shopping'];
const icons = [
  Icons.restaurant_rounded,
  Icons.directions_car_outlined,
  Icons.home_outlined,
  Icons.shopping_bag_outlined,
];
const tones = [orange, blue, mint, violet];
const groups = ['Family', 'Flatmates', 'Goa trip'];
typedef Entry = ({String name, int cost, int day, int cat, int group});
String cash(int n) =>
    '₹${n.toString().replaceAllMapped(RegExp(r'(\d)(?=(\d\d)*\d{3}$)'), (m) => "${m[1]},")}';
Widget txt(
  String s, [
  double size = 14,
  Color color = Colors.white,
  int weight = 5,
]) => Text(
  s,
  style: TextStyle(
    fontSize: size,
    color: color,
    fontWeight: FontWeight.values[weight - 1],
    letterSpacing: -size * .032,
    height: 1.24,
  ),
);
const gap = SizedBox(height: 16), space = SizedBox(width: 12);
Widget box(Widget child, {Color color = panel}) => Container(
  width: double.infinity,
  padding: const EdgeInsets.all(18),
  decoration: BoxDecoration(
    color: color,
    borderRadius: BorderRadius.circular(25),
    border: Border.all(color: Colors.white10),
  ),
  child: child,
);
Widget line(Widget a, Widget b) => Row(children: [Expanded(child: a), b]);
void main() => runApp(const Expense());

class Expense extends StatelessWidget {
  const Expense({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    debugShowCheckedModeBanner: false,
    theme: ThemeData.dark().copyWith(
      scaffoldBackgroundColor: ink,
      colorScheme: ColorScheme.fromSeed(
        seedColor: blue,
        brightness: Brightness.dark,
        primary: blue,
        surface: panel,
      ),
      textTheme: ThemeData.dark().textTheme.apply(fontFamily: 'Inter'),
    ),
    home: const Dashboard(),
  );
}

class Dashboard extends StatefulWidget {
  const Dashboard({super.key});
  @override
  State<Dashboard> createState() => _Dashboard();
}

class _Dashboard extends State<Dashboard> {
  int tab = 0, group = 0;
  final limits = [6500, 4500, 10000, 4000];
  final rows = <Entry>[
    (day: 24, name: 'Lunch at Café', cost: 480, cat: 0, group: -1),
    (day: 23, name: 'Cab to station', cost: 320, cat: 1, group: 0),
    (day: 21, name: 'Groceries', cost: 1650, cat: 2, group: 0),
    (day: 15, name: 'Dinner', cost: 3720, cat: 0, group: 1),
    (day: 11, name: 'Train tickets', cost: 2800, cat: 1, group: 2),
    (day: 7, name: 'House rent', cost: 6900, cat: 2, group: 1),
    (day: 2, name: 'Running shoes', cost: 2550, cat: 3, group: -1),
  ];
  int sum(Iterable<Entry> list) => list.fold(0, (a, b) => a + b.cost);
  int get spent => sum(rows);
  int get limit => limits.reduce((a, b) => a + b);
  final land = rootBundle
      .loadString('assets/land.json')
      .then((v) => jsonDecode(v) as List);
  static const nav = [
    'Personal',
    'Groups',
    'Budgets',
    'Analytics',
    'Transactions',
  ];
  static const symbols = [
    Icons.home_outlined,
    Icons.people_outline,
    Icons.account_balance_wallet_outlined,
    Icons.bar_chart_rounded,
    Icons.receipt_long_outlined,
  ];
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
  int period = 2;
  DateTime date = DateTime.utc(2026, 6, 24);
  String query = '';
  bool light = false;
  final archive = [
    9320,
    12500,
    7400,
    16100,
    11500,
    13200,
    8200,
    11400,
    9600,
    14900,
    12100,
  ];
  int daily(DateTime d) {
    final month = (d.year - 2025) * 12 + d.month - 7;
    if (month >= 0 && month < 11 && d.day == 15) return archive[month];
    if (month != 11) return 0;
    return sum(rows.where((e) => e.day == d.day));
  }

  int range(DateTime start, DateTime end) {
    int n = 0;
    for (var d = start; d.isBefore(end); d = d.add(const Duration(days: 1))) {
      n += daily(d);
    }
    return n;
  }

  void go(int n) => setState(() {
    tab = n;
    query = '';
  });
  void info(String title, String message) => showDialog<void>(
    context: context,
    builder:
        (ctx) => AlertDialog(
          title: Text(title),
          content: Text(message),
          actions: [
            TextButton(
              onPressed: () => Navigator.pop(ctx),
              child: const Text('Done'),
            ),
          ],
        ),
  );
  Widget raised(
    IconData icon,
    String label,
    VoidCallback? tap, {
    bool active = false,
  }) => Container(
    decoration: BoxDecoration(
      shape: BoxShape.circle,
      gradient: LinearGradient(
        begin: Alignment.topLeft,
        end: Alignment.bottomRight,
        colors:
            active
                ? [blue, const Color(0xff5287ed)]
                : [const Color(0xff28282b), panel],
      ),
      border: Border.all(color: Colors.white12),
      boxShadow: const [
        BoxShadow(color: Colors.black45, offset: Offset(1, 4), blurRadius: 6),
        BoxShadow(
          color: Colors.white24,
          offset: Offset(-.6, -.7),
          blurRadius: .7,
        ),
      ],
    ),
    child: IconButton(
      tooltip: label,
      onPressed: tap,
      icon: Icon(icon, size: 19, color: active ? Colors.white : muted),
      constraints: const BoxConstraints.tightFor(width: 42, height: 44),
    ),
  );
  Widget navigation(int i) => Expanded(
    child: InkWell(
      onTap: () => go(i),
      borderRadius: BorderRadius.circular(16),
      child: Container(
        height: 44,
        margin: const EdgeInsets.all(2),
        decoration: BoxDecoration(
          color: tab == i ? Colors.white : Colors.transparent,
          borderRadius: BorderRadius.circular(15),
        ),
        child: Center(
          child: FittedBox(
            child: Row(
              children: [
                Icon(symbols[i], size: 16, color: tab == i ? ink : muted),
                const SizedBox(width: 7),
                txt(nav[i], 12, tab == i ? ink : muted),
              ],
            ),
          ),
        ),
      ),
    ),
  );
  @override
  Widget build(BuildContext context) {
    final pages = [home, circles, budgets, analytics, history];
    final body = Scaffold(
      body: SafeArea(
        child: ListView(
          key: ValueKey(tab),
          padding: const EdgeInsets.fromLTRB(12, 16, 12, 32),
          children: [
            Row(
              children: [
                Expanded(
                  child: txt(
                    tab == 0 ? 'Overview' : nav[tab],
                    15,
                    Colors.white,
                    6,
                  ),
                ),
                raised(Icons.search, 'Search', () => go(4)),
                const SizedBox(width: 5),
                CircleAvatar(
                  backgroundColor: panel,
                  radius: 22,
                  child: IconButton(
                    icon: const CircleAvatar(
                      backgroundColor: Color(0xff7546ff),
                      radius: 14,
                      child: Icon(Icons.person, size: 20, color: Colors.white),
                    ),
                    onPressed:
                        () => info('Vishal', 'Personal profile · Demo account'),
                  ),
                ),
                const SizedBox(width: 5),
                raised(
                  light ? Icons.dark_mode_outlined : Icons.light_mode_outlined,
                  'Toggle theme',
                  () => setState(() => light = !light),
                ),
                const SizedBox(width: 5),
                raised(
                  Icons.notifications_none,
                  'Notifications',
                  () => info('Notifications', 'No new notifications.'),
                ),
              ],
            ),
            gap,
            Row(children: [navigation(0), navigation(1), navigation(2)]),
            Row(children: [navigation(3), navigation(4)]),
            gap,
            ...pages[tab](),
          ],
        ),
      ),
    );
    return light
        ? ColorFiltered(
          colorFilter: const ColorFilter.matrix([
            0,
            -1,
            0,
            0,
            255,
            -1,
            0,
            0,
            0,
            255,
            0,
            0,
            -1,
            0,
            255,
            0,
            0,
            0,
            1,
            0,
          ]),
          child: body,
        )
        : body;
  }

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
            txt('Expenses', 17, Colors.white, 6),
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
                              color:
                                  period == i
                                      ? Colors.white
                                      : Colors.transparent,
                            ),
                            child: txt(
                              ['Weekly', 'Monthly', 'Yearly'][i],
                              13,
                              i == period ? ink : Colors.white,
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
            txt(cash(total), 28, Colors.white, 6),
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
    gradient: const LinearGradient(
      begin: Alignment.topLeft,
      end: Alignment.bottomRight,
      colors: [Color(0xff212124), Color(0xff151517)],
    ),
    border: Border.all(color: const Color(0xff39393c)),
    boxShadow: const [
      BoxShadow(color: Colors.black38, blurRadius: 5, offset: Offset(0, 3)),
    ],
  );
  final glow = BoxDecoration(
    borderRadius: BorderRadius.circular(8),
    gradient: const LinearGradient(
      begin: Alignment.topCenter,
      end: Alignment.bottomCenter,
      colors: [Color(0xff96bcff), Color(0xff5388ec)],
    ),
    border: Border.all(color: blue),
    boxShadow: const [BoxShadow(color: Color(0x445388ec), blurRadius: 9)],
  );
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
                                          n == date.day ? Colors.white : blue,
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
      border: Border.all(color: Colors.white12),
      borderRadius: BorderRadius.circular(25),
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
    box(chart()),
    gap,
    breakdown(),
    gap,
    box(calendar()),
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
                    for (int i = 0; i < 4; i++)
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
                              color: tones[i],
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
                  for (int i = 0; i < 4; i++)
                    Padding(
                      padding: const EdgeInsets.symmetric(vertical: 6),
                      child: line(
                        txt(categories[i], 13, tones[i]),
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
        txt('Personal spending · June 2026', 13, muted),
      ],
    ),
  );
  List<Widget> home() => [
    feature(),
    gap,
    InkWell(
      onTap: wrapped,
      child: box(
        Row(
          children: [
            CustomPaint(size: const Size.square(44), painter: Bloom(violet, 0)),
            space,
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  txt('Money Wrapped', 18, Colors.white, 7),
                  txt('June 2026', 13, violet),
                ],
              ),
            ),
            const Icon(Icons.play_circle_fill, size: 36, color: violet),
          ],
        ),
        color: const Color(0xff302348),
      ),
    ),
    gap,
    box(
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          line(
            txt('✦  How can I help you?', 18),
            raised(Icons.open_in_full, 'View insights', () => go(3)),
          ),
          gap,
          txt(
            'You spent ${cash(spent)} across ${rows.length} expenses in June. Your average was ${cash((spent / rows.length).round())}.',
            14,
            muted,
          ),
          gap,
          line(
            txt('All budgets · ${cash(limit)}', 13),
            txt(
              '${cash((limit - spent).abs())} ${spent <= limit ? "left" : "over"}',
              14,
              blue,
            ),
          ),
        ],
      ),
    ),
    gap,
    breakdown(),
    gap,
    box(
      Column(
        children: [
          line(
            txt('Recent transactions', 18),
            raised(Icons.add, 'New expense', add),
          ),
          ...rows.take(3).map(tile),
          TextButton(
            onPressed: () => go(4),
            child: const Text('View all transactions ↗'),
          ),
        ],
      ),
    ),
    gap,
    ...circles(),
    gap,
    ...budgets(),
  ];
  Widget tile(Entry e) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 9),
    child: Row(
      children: [
        CircleAvatar(
          radius: 22,
          backgroundColor: tones[e.cat].withAlpha(30),
          child: Icon(icons[e.cat], color: tones[e.cat], size: 21),
        ),
        space,
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              txt(e.name, 15, Colors.white, 6),
              txt(
                '${categories[e.cat]} · ${e.group < 0 ? "Private" : groups[e.group]}',
                12,
                muted,
              ),
            ],
          ),
        ),
        txt(cash(e.cost), 16, Colors.white, 7),
      ],
    ),
  );
  List<Widget> history() => [
    line(
      txt('Transaction history', 22, Colors.white, 7),
      raised(Icons.add, 'Add expense', add, active: true),
    ),
    gap,
    box(
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          txt('Search expenses', 14),
          TextField(
            onChanged: (v) => setState(() => query = v.toLowerCase()),
            decoration: const InputDecoration(
              prefixIcon: Icon(Icons.search),
              hintText: 'Name or budget',
            ),
          ),
          gap,
          txt('June 2026 · Personal expenses', 13, muted),
          gap,
          ...rows
              .where(
                (r) => ('${r.name} ${categories[r.cat]}')
                    .toLowerCase()
                    .contains(query),
              )
              .map(tile),
          if (!rows.any(
            (r) => ('${r.name} ${categories[r.cat]}').toLowerCase().contains(
              query,
            ),
          ))
            txt('No matching expenses', 14, muted),
        ],
      ),
    ),
  ];
  List<Widget> circles() {
    final shared = rows.where((e) => e.group == group);
    return [
      line(
        txt(tab == 1 ? 'My groups' : 'Group spending', 22, Colors.white, 7),
        raised(Icons.add, 'Share expense', () => add(group), active: true),
      ),
      gap,
      Wrap(
        spacing: 6,
        children: [
          for (int i = 0; i < 3; i++)
            ChoiceChip(
              showCheckmark: false,
              selectedColor: Colors.white,
              backgroundColor: panel,
              shape: const StadiumBorder(),
              label: txt(groups[i], 13, group == i ? ink : Colors.white),
              selected: group == i,
              onSelected: (_) => setState(() => group = i),
            ),
        ],
      ),
      gap,
      Container(
        padding: const EdgeInsets.all(20),
        decoration: BoxDecoration(
          gradient: const LinearGradient(colors: [Color(0xff242a40), panel]),
          borderRadius: BorderRadius.circular(22),
          border: Border.all(color: Colors.white12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            txt('Total shared spending', 14, muted),
            gap,
            txt(cash(sum(shared)), 32, Colors.white, 7),
            gap,
            txt('${groups[group]}   ·   ${shared.length} expenses'),
            gap,
            FilledButton.icon(
              onPressed: () => add(group),
              icon: const Icon(Icons.add),
              label: const Text('Share expense'),
            ),
          ],
        ),
      ),
      gap,
      box(
        Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            line(
              txt('Group map', 18, Colors.white, 7),
              txt(['3 cities', '2 cities', '2 cities'][group], 13, mint),
            ),
            Center(
              child: FutureBuilder<List>(
                future: land,
                builder:
                    (_, snap) => CustomPaint(
                      size: const Size.square(200),
                      painter: Globe(snap.data ?? [], group),
                    ),
              ),
            ),
            Center(
              child: txt(
                [
                  'Delhi  •  Patna  •  Varanasi',
                  'Delhi  •  Jaipur',
                  'Mumbai  •  Panaji',
                ][group],
                13,
                blue,
              ),
            ),
            gap,
            const Divider(color: Colors.white12),
            gap,
            line(
              txt('You shared', 15, muted),
              txt(cash(sum(shared)), 23, Colors.white, 7),
            ),
          ],
        ),
      ),
      gap,
      txt('Shared by you', 19, Colors.white, 7),
      gap,
      ...shared.map(tile),
    ];
  }

  List<Widget> budgets() => [
    line(
      txt('My budgets (4)', 22, Colors.white, 7),
      raised(Icons.add, 'Record expense', add, active: true),
    ),
    gap,
    txt('Total spend · ${cash(spent)} of ${cash(limit)}', 14, muted),
    gap,
    for (int i = 0; i < 4; i++) ...[
      Builder(
        builder: (_) {
          final v = sum(rows.where((e) => e.cat == i)), rem = limits[i] - v;
          return box(
            Column(
              children: [
                Row(
                  children: [
                    Icon(icons[i], color: tones[i]),
                    space,
                    Expanded(child: txt(categories[i], 17, Colors.white, 7)),
                    txt(cash(v), 17, tones[i], 7),
                  ],
                ),
                gap,
                LinearProgressIndicator(
                  minHeight: 9,
                  borderRadius: BorderRadius.circular(8),
                  value: math.min(1.0, v / limits[i]),
                  color: tones[i],
                  backgroundColor: Colors.white12,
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
  Future<void> add([int target = -1]) async {
    int cat = 0, share = target;
    final form = GlobalKey<FormState>();
    String name = '', amount = '';
    final entry = await showModalBottomSheet<Entry>(
      context: context,
      isScrollControlled: true,
      useSafeArea: true,
      builder:
          (ctx) => StatefulBuilder(
            builder:
                (ctx, refresh) => SingleChildScrollView(
                  padding: EdgeInsets.fromLTRB(
                    20,
                    18,
                    20,
                    MediaQuery.viewInsetsOf(ctx).bottom + 30,
                  ),
                  child: Form(
                    key: form,
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        line(
                          txt('Add expense', 24, Colors.white, 7),
                          IconButton(
                            onPressed: () => Navigator.pop(ctx),
                            icon: const Icon(Icons.close),
                          ),
                        ),
                        gap,
                        TextFormField(
                          decoration: const InputDecoration(
                            labelText: 'Amount (₹)',
                            prefixText: '₹ ',
                          ),
                          keyboardType: TextInputType.number,
                          inputFormatters: [
                            FilteringTextInputFormatter.digitsOnly,
                            LengthLimitingTextInputFormatter(7),
                          ],
                          style: const TextStyle(fontSize: 34),
                          onChanged: (v) => amount = v,
                          validator:
                              (v) =>
                                  (int.tryParse(v ?? '') ?? 0) > 0
                                      ? null
                                      : 'Enter a positive amount',
                        ),
                        TextFormField(
                          decoration: const InputDecoration(
                            labelText: 'Expense name',
                          ),
                          onChanged: (v) => name = v.trim(),
                          validator:
                              (v) => name.isEmpty ? 'Enter a name' : null,
                        ),
                        gap,
                        Wrap(
                          spacing: 6,
                          children: [
                            for (int i = 0; i < 4; i++)
                              ChoiceChip(
                                label: Text(categories[i]),
                                selected: cat == i,
                                onSelected: (_) => refresh(() => cat = i),
                              ),
                          ],
                        ),
                        gap,
                        DropdownButtonFormField<int>(
                          value: share,
                          decoration: const InputDecoration(
                            labelText: 'Share with',
                          ),
                          items: [
                            for (int i = -1; i < 3; i++)
                              DropdownMenuItem(
                                value: i,
                                child: Text(i < 0 ? 'Private' : groups[i]),
                              ),
                          ],
                          onChanged: (v) => share = v!,
                        ),
                        gap,
                        FilledButton(
                          style: FilledButton.styleFrom(
                            minimumSize: const Size(double.infinity, 54),
                          ),
                          onPressed: () {
                            if (form.currentState!.validate())
                              Navigator.pop(ctx, (
                                name: name,
                                day: 24,
                                cost: int.parse(amount),
                                cat: cat,
                                group: share,
                              ));
                          },
                          child: const Text('Save expense'),
                        ),
                      ],
                    ),
                  ),
                ),
          ),
    );
    if (entry != null && mounted)
      setState(() {
        rows.insert(0, entry);
        if (entry.group >= 0) group = entry.group;
        tab = 4;
        query = '';
      });
  }

  void wrapped() {
    final top = rows.reduce((a, b) => a.cost > b.cost ? a : b);
    final totals = List.generate(4, (i) => sum(rows.where((r) => r.cat == i)));
    final best = totals.indexOf(totals.reduce(math.max));
    final days = rows.map((e) => e.day).toSet();
    int amount(int n) => daily(DateTime.utc(2026, 6, n));
    final peak = days.reduce((a, b) => amount(a) > amount(b) ? a : b);
    final slides = [
      (
        'Your spending in June 2026',
        cash(spent),
        '${rows.length} expenses across ${days.length} days of tracking.',
      ),
      (
        'Your top category',
        categories[best],
        '${cash(totals[best])} · ${(totals[best] * 100 / spent).round()}% of your spending',
      ),
      ('Your biggest day', '$peak June', 'You logged ${cash(amount(peak))}.'),
      (
        'Your largest expense',
        cash(top.cost),
        '${top.name} · ${categories[top.cat]}',
      ),
      (
        'Your average expense',
        cash((spent / rows.length).round()),
        '${rows.length} expenses in 4 categories.',
      ),
      (
        'Money Wrapped',
        'June 2026',
        '${cash(spent)} spent   ·   ${rows.length} expenses\nTop category   ·   ${categories[best]}',
      ),
    ];
    Navigator.push(context, MaterialPageRoute(builder: (_) => Story(slides)));
  }
}

class Story extends StatefulWidget {
  final List<(String, String, String)> slides;
  const Story(this.slides, {super.key});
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
          backgroundColor: Colors.white30,
          foregroundColor: ink,
        ),
        onPressed: tap,
        icon: Icon(icon),
      );
  @override
  Widget build(BuildContext context) {
    final slide = widget.slides[i];
    final paper =
        [
          violet,
          orange,
          mint,
          const Color(0xffff9adb),
          blue,
          const Color(0xffffe96c),
        ][i];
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
                                  color: ink,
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
                      child: txt('June 2026  ·  ${i + 1}/6', 16, ink, 7),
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
                          txt(slide.$1.toUpperCase(), 14, ink, 7),
                          gap,
                          FittedBox(child: txt(slide.$2, 58, ink, 9)),
                          gap,
                          txt(slide.$3, 16, ink, 6),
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
                    txt('Money Wrapped', 16, ink, 8),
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
        p..color = i.isEven ? ink : const Color(0xff7042fa),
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
        p..color = ink,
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
    final p = Paint()..color = const Color(0xff152843);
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
            ..color = Colors.white.withAlpha(10)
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
        Paint()..color = Colors.white70,
      );
  }

  @override
  bool shouldRepaint(Stripes old) => old.stripes != stripes;
}
