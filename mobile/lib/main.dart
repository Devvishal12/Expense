import 'dart:convert';
import 'dart:math' as math;
import 'package:flutter/material.dart';
import 'package:flutter/services.dart';

const ink = Color(0xff0b0c10),
    panel = Color(0xff181a21),
    muted = Color(0xffacafbc),
    blue = Color(0xff96baff),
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
typedef Entry = ({String name, int cost, int cat, int group});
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
    (name: 'Lunch at Café', cost: 480, cat: 0, group: -1),
    (name: 'Cab to station', cost: 320, cat: 1, group: 0),
    (name: 'Groceries', cost: 1650, cat: 2, group: 0),
    (name: 'Dinner', cost: 3720, cat: 0, group: 1),
    (name: 'Train tickets', cost: 2800, cat: 1, group: 2),
    (name: 'House rent', cost: 6900, cat: 2, group: 1),
    (name: 'Running shoes', cost: 2550, cat: 3, group: -1),
  ];
  int sum(Iterable<Entry> list) => list.fold(0, (a, b) => a + b.cost);
  int get spent => sum(rows);
  int get limit => limits.reduce((a, b) => a + b);
  final land = rootBundle
      .loadString('assets/land.json')
      .then((v) => jsonDecode(v) as List);
  @override
  Widget build(BuildContext context) {
    final pages = [home, circles, budgets, history];
    return Scaffold(
      body: SafeArea(
        child: ListView(
          key: ValueKey(tab),
          padding: const EdgeInsets.fromLTRB(18, 18, 18, 30),
          children: [
            line(
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  txt(
                    tab == 0 ? 'Hello, Vishal' : 'Expense  /  June 2026',
                    13,
                    muted,
                  ),
                  const SizedBox(height: 4),
                  txt(
                    ['Overview', 'Groups', 'Budgets', 'Activity'][tab],
                    30,
                    Colors.white,
                    7,
                  ),
                ],
              ),
              CircleAvatar(
                radius: 23,
                backgroundColor: violet,
                child: txt('VS', 15, ink, 8),
              ),
            ),
            const SizedBox(height: 22),
            ...pages[tab](),
          ],
        ),
      ),
      bottomNavigationBar: SafeArea(
        child: Container(
          padding: const EdgeInsets.symmetric(vertical: 9),
          decoration: const BoxDecoration(
            color: ink,
            border: Border(top: BorderSide(color: Colors.white12)),
          ),
          child: Row(
            children: [
              for (int i = 0; i < 5; i++)
                if (i == 2)
                  FloatingActionButton(
                    onPressed: add,
                    tooltip: 'Add expense',
                    backgroundColor: blue,
                    foregroundColor: ink,
                    shape: const CircleBorder(),
                    child: const Icon(Icons.add, size: 30),
                  )
                else
                  Expanded(
                    child: Builder(
                      builder: (context) {
                        final n = i > 2 ? i - 1 : i;
                        final color = tab == n ? blue : muted;
                        return InkWell(
                          onTap: () => setState(() => tab = n),
                          child: Column(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(
                                [
                                  Icons.grid_view_rounded,
                                  Icons.people_outline,
                                  Icons.account_balance_wallet_outlined,
                                  Icons.receipt_long_outlined,
                                ][n],
                                color: color,
                              ),
                              const SizedBox(height: 5),
                              txt(
                                ['Home', 'Groups', 'Budgets', 'Activity'][n],
                                11,
                                color,
                                6,
                              ),
                            ],
                          ),
                        );
                      },
                    ),
                  ),
            ],
          ),
        ),
      ),
    );
  }

  List<Widget> home() => [
    box(
      Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          line(txt('Total spent', 14, muted), txt('June 2026', 13, blue, 6)),
          const SizedBox(height: 6),
          txt(cash(spent), 40, Colors.white, 7),
          gap,
          SizedBox(
            height: 116,
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.end,
              children: [
                for (int i = 0; i < 4; i++)
                  Expanded(
                    child: Builder(
                      builder: (_) {
                        final v = sum(rows.where((e) => e.cat == i));
                        return Column(
                          mainAxisAlignment: MainAxisAlignment.end,
                          children: [
                            txt(cash(v), 11, tones[i], 6),
                            const SizedBox(height: 5),
                            Container(
                              width: 46,
                              height:
                                  math
                                      .max(
                                        4.0,
                                        72 *
                                            v /
                                            List.generate(
                                              4,
                                              (k) => sum(
                                                rows.where((e) => e.cat == k),
                                              ),
                                            ).reduce(math.max),
                                      )
                                      .clamp(4, 72)
                                      .toDouble(),
                              decoration: BoxDecoration(
                                borderRadius: BorderRadius.circular(10),
                                gradient: LinearGradient(
                                  begin: Alignment.topCenter,
                                  end: Alignment.bottomCenter,
                                  colors: [tones[i], tones[i].withAlpha(105)],
                                ),
                              ),
                            ),
                            const SizedBox(height: 6),
                            txt(categories[i], 11, muted),
                          ],
                        );
                      },
                    ),
                  ),
              ],
            ),
          ),
          gap,
          const Divider(color: Colors.white12),
          const SizedBox(height: 6),
          line(
            txt(spent <= limit ? 'Left to spend' : 'Over budget', 14, muted),
            txt(
              cash((limit - spent).abs()),
              18,
              spent <= limit ? mint : orange,
              7,
            ),
          ),
        ],
      ),
    ),
    gap,
    InkWell(
      onTap: wrapped,
      child: box(
        Row(
          children: [
            const Icon(Icons.filter_vintage, size: 42, color: violet),
            space,
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  txt('Money Wrapped', 18, Colors.white, 7),
                  txt('Your June highlights', 13, violet),
                ],
              ),
            ),
            const Icon(Icons.play_circle_fill, size: 38, color: violet),
          ],
        ),
        color: const Color(0xff302348),
      ),
    ),
    gap,
    line(
      txt('Recent activity', 19, Colors.white, 7),
      TextButton(
        onPressed: () => setState(() => tab = 3),
        child: txt('View all', 14, blue),
      ),
    ),
    ...rows.take(3).map(tile),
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
    txt('June 2026  ·  ${rows.length} expenses', 14, muted),
    gap,
    ...rows.map(tile),
  ];
  List<Widget> circles() {
    final shared = rows.where((e) => e.group == group);
    return [
      Wrap(
        spacing: 6,
        children: [
          for (int i = 0; i < 3; i++)
            ChoiceChip(
              label: Text(groups[i]),
              selected: group == i,
              onSelected: (_) => setState(() => group = i),
            ),
        ],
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
    box(
      line(txt('Monthly limit', 16, ink, 6), txt(cash(limit), 24, ink, 8)),
      color: blue,
    ),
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
  Future<void> add() async {
    int cat = 0, share = -1;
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
        tab = 3;
      });
  }

  void wrapped() {
    final biggest = rows.reduce((a, b) => a.cost > b.cost ? a : b);
    final slides = [
      ('Total spent', cash(spent)),
      ('Largest expense', cash(biggest.cost)),
      ('Expenses tracked', '${rows.length}'),
    ];
    Navigator.push(
      context,
      MaterialPageRoute(
        builder:
            (ctx) => Scaffold(
              body: PageView.builder(
                itemCount: 3,
                itemBuilder:
                    (_, i) => ColoredBox(
                      color: tones[i],
                      child: SafeArea(
                        child: Column(
                          children: [
                            Align(
                              alignment: Alignment.topRight,
                              child: IconButton(
                                onPressed: () => Navigator.pop(ctx),
                                icon: const Icon(Icons.close, color: ink),
                              ),
                            ),
                            const Spacer(),
                            TweenAnimationBuilder<double>(
                              duration: const Duration(milliseconds: 950),
                              tween: Tween(begin: 0.0, end: 1.0),
                              builder:
                                  (_, v, c) => Transform.rotate(
                                    angle: v * math.pi,
                                    child: Transform.scale(scale: v, child: c),
                                  ),
                              child: const Icon(
                                Icons.filter_vintage,
                                size: 190,
                                color: ink,
                              ),
                            ),
                            gap,
                            txt(slides[i].$1, 22, ink),
                            FittedBox(child: txt(slides[i].$2, 56, ink, 8)),
                            const Spacer(),
                            txt('June 2026   •   ${i + 1} / 3', 15, ink, 7),
                            gap,
                          ],
                        ),
                      ),
                    ),
              ),
            ),
      ),
    );
  }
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
