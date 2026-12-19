part of 'main.dart';

class Composer extends StatefulWidget {
  final Ledger db;
  final int start;
  const Composer(this.db, this.start, {super.key});
  @override
  State<Composer> createState() => _Composer();
}

class _Composer extends State<Composer> {
  late int book = widget.start;
  late int mode = kind == 'Collection' ? 0 : 1;
  int cat = 0, share = 0;
  String wallet = 'Cash',
      to = 'Bank',
      input = '',
      note = '',
      payer = 'You',
      error = '';
  DateTime date = DateTime.now();
  List<String> get categories =>
      List<String>.from(db.state['labels'] ?? defaults);
  Ledger get db => widget.db;
  String get kind => db.books[book]['type'];
  List<String> get members => List<String>.from(db.books[book]['members']);
  late List<String> split = members;
  void key(String k) => setState(() {
    error = '';
    if (k == '⌫') {
      if (input.isNotEmpty) input = input.substring(0, input.length - 1);
    } else if (k == 'C') {
      input = '';
    } else if (k == '=') {
      final n = calculate(input);
      if (n == null) {
        error = 'Check the calculation';
        return;
      }
      input = (n / 100).toStringAsFixed(2).replaceFirst(RegExp(r'\.00$'), '');
    } else if (input.length < 40) {
      input +=
          k == '.' &&
                  (input.isEmpty || '+-×÷'.contains(input[input.length - 1]))
              ? '0.'
              : k;
    }
  });
  void save() {
    final n = calculate(input);
    if (n == null ||
        n <= 0 ||
        n > 99999999999 ||
        mode == 2 && wallet == to ||
        mode == 1 && split.isEmpty) {
      setState(
        () =>
            error =
                mode == 2 && wallet == to
                    ? 'Choose two different accounts'
                    : 'Check amount and participants',
      );
      return;
    }
    final description =
        mode == 2
            ? '$wallet → $to'
            : mode == 0
            ? (kind == 'Collection' ? 'Contribution' : 'Income')
            : categories[cat];
    Navigator.pop(context, <String, dynamic>{
      'book': book,
      'mode': mode,
      if (mode == 1 && payer == 'You' && share != 0) 'share': share,
      'name': note.trim().isEmpty ? description : note.trim(),
      'cost': n,
      'date': dayKey(date),
      'cat': cat,
      'wallet': wallet,
      'to': mode == 2 ? to : null,
      'payer': payer,
      'split': split,
    });
  }

  Widget pick(
    String title,
    String value,
    List<String> options,
    ValueChanged<String> onSelect,
  ) => DropdownButtonFormField<String>(
    isExpanded: true,
    value: value,
    decoration: InputDecoration(
      labelText: title,
      border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
    ),
    items:
        options
            .map(
              (s) => DropdownMenuItem(
                value: s,
                child: Text(s, overflow: TextOverflow.ellipsis),
              ),
            )
            .toList(),
    onChanged: (v) => setState(() => onSelect(v!)),
  );
  @override
  Widget build(BuildContext context) {
    final books = db.books.map((b) => b['name'] as String).toList(),
        accounts = db.wallets.keys.toList();
    final team = members.length > 1 && mode != 2;
    return Scaffold(
      appBar: AppBar(
        leading: const CloseButton(),
        title: txt('New record', 18),
        actions: [
          TextButton(onPressed: save, child: txt('✓  Save', 16, mint, 7)),
        ],
      ),
      body: SafeArea(
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            SegmentedButton<int>(
              segments: [
                for (int i = 0; i < 3; i++)
                  ButtonSegment(
                    value: i,
                    label: FittedBox(child: Text(modes[i])),
                  ),
              ],
              selected: {mode},
              showSelectedIcon: false,
              onSelectionChanged:
                  (s) => setState(() {
                    mode = s.first;
                    payer = 'You';
                  }),
            ),
            gap,
            pick('Book', books[book], books, (v) {
              book = books.indexOf(v);
              payer = 'You';
              split = members;
              if (kind == 'Collection') mode = 0;
            }),
            gap,
            if (team) ...[
              pick(
                mode == 0 ? 'Contributor' : 'Paid by',
                payer,
                members,
                (v) => payer = v,
              ),
              gap,
            ],
            Row(
              children: [
                if (payer == 'You')
                  Expanded(
                    child: pick(
                      mode == 2 ? 'From' : 'Account',
                      wallet,
                      accounts,
                      (v) => wallet = v,
                    ),
                  ),
                if (mode != 0) ...[
                  space,
                  Expanded(
                    child:
                        mode == 2
                            ? pick('To', to, accounts, (v) => to = v)
                            : OutlinedButton.icon(
                              style: OutlinedButton.styleFrom(
                                minimumSize: const Size(0, 56),
                              ),
                              icon: Icon(
                                icons[cat % 4],
                                size: 17,
                                color: tones[cat % 4],
                              ),
                              label: FittedBox(child: Text(categories[cat])),
                              onPressed: () async {
                                final i = await showModalBottomSheet<int>(
                                  context: context,
                                  builder:
                                      (ctx) => SafeArea(
                                        child: ListView(
                                          shrinkWrap: true,
                                          children: [
                                            for (
                                              int i = 0;
                                              i < categories.length;
                                              i++
                                            )
                                              ListTile(
                                                leading: Icon(
                                                  icons[i % 4],
                                                  color: tones[i % 4],
                                                ),
                                                title: Text(categories[i]),
                                                onTap:
                                                    () => Navigator.pop(ctx, i),
                                              ),
                                          ],
                                        ),
                                      ),
                                );
                                if (i != null && mounted)
                                  setState(() => cat = i);
                              },
                            ),
                  ),
                ],
              ],
            ),
            if (team && mode == 1) ...[
              gap,
              txt('Split equally among', 13, muted),
              Wrap(
                spacing: 6,
                children: [
                  for (final name in members)
                    FilterChip(
                      label: Text(name),
                      selected: split.contains(name),
                      onSelected:
                          (v) => setState(() {
                            if (v) {
                              split.add(name);
                            } else {
                              split.remove(name);
                            }
                          }),
                    ),
                ],
              ),
            ],
            if (mode == 1 &&
                payer == 'You' &&
                db.state['groups']?.isNotEmpty == true)
              DropdownButton<int>(
                isExpanded: true,
                value: share,
                items: [
                  const DropdownMenuItem(
                    value: 0,
                    child: Text('Private expense'),
                  ),
                  for (final g in db.state['groups'])
                    DropdownMenuItem<int>(
                      value: g['id'],
                      child: Text('Share with ${g["name"]}'),
                    ),
                ],
                onChanged: (v) => setState(() => share = v ?? 0),
              ),
            TextField(
              onChanged: (v) => note = v,
              decoration: InputDecoration(
                hintText: 'Add notes',
                suffixIcon: TextButton(
                  child: Text(dayKey(date)),
                  onPressed: () async {
                    final d = await showDatePicker(
                      context: context,
                      initialDate: date,
                      firstDate: DateTime(2000),
                      lastDate: DateTime.now(),
                    );
                    if (d != null && mounted) setState(() => date = d);
                  },
                ),
              ),
            ),
            gap,
            if (error.isNotEmpty) txt(error, 14, orange),
            Align(
              alignment: Alignment.centerRight,
              child: FittedBox(
                child: txt(
                  '₹ ${input.isEmpty ? "0" : input}',
                  38,
                  Colors.white,
                  6,
                ),
              ),
            ),
            gap,
            for (final row in ['C÷×⌫', '789-', '456+', '123=', '0.'])
              Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: Row(
                  children: [
                    for (final k in row.split(''))
                      Expanded(
                        child: Padding(
                          padding: const EdgeInsets.symmetric(horizontal: 4),
                          child: KeyCap(k, () => key(k)),
                        ),
                      ),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class KeyCap extends StatefulWidget {
  final String label;
  final VoidCallback press;
  const KeyCap(this.label, this.press, {super.key});
  @override
  State<KeyCap> createState() => _KeyCap();
}

class _KeyCap extends State<KeyCap> {
  bool down = false;
  @override
  Widget build(BuildContext context) {
    final special = 'C÷×⌫-+='.contains(widget.label);
    return GestureDetector(
      onTapDown: (_) => setState(() => down = true),
      onTapCancel: () => setState(() => down = false),
      onTapUp: (_) => setState(() => down = false),
      onTap: widget.press,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 100),
        transform: Matrix4.translationValues(0, down ? 3 : 0, 0),
        height: 51,
        alignment: Alignment.center,
        decoration: BoxDecoration(
          color: special ? const Color(0xffd6e9fc) : const Color(0xff222937),
          borderRadius: BorderRadius.circular(18),
          border: Border.all(color: Colors.white24),
          boxShadow: [
            BoxShadow(
              color:
                  special ? const Color(0xff7396ba) : const Color(0xff101521),
              offset: Offset(-1, down ? 0 : 4),
            ),
          ],
        ),
        child: txt(widget.label, 21, special ? ink : Colors.white, 6),
      ),
    );
  }
}
