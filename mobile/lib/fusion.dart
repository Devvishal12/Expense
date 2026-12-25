part of 'main.dart';

final appearance = ValueNotifier<int>(0);
const swatches = {
  'lime': ('Acid Lime', 0xffc6f432),
  'violet': ('Electric Violet', 0xffa78bfa),
  'coral': ('Hyper Coral', 0xfffb7185),
  'cyan': ('Cyber Cyan', 0xff22d3ee),
  'ink': ('Mono Ink', 0xfff4f4f5),
};
String themeChoice = 'dark', palette = 'lime';
Color? customFill, customShadow;
bool get darkUI =>
    themeChoice == 'dark' ||
    (themeChoice == 'system' &&
        WidgetsBinding.instance.platformDispatcher.platformBrightness ==
            Brightness.dark);
Color get ink => Color(darkUI ? 0xff0b0b0d : 0xfffffdf7);
Color get panel => Color(darkUI ? 0xff141417 : 0xffffffff);
Color get inset => Color(darkUI ? 0xff1b1b20 : 0xfff4f4f5);
Color get rule => Color(darkUI ? 0xff27272a : 0xffe4e4e7);
Color get pen => Color(darkUI ? 0xfffafafa : 0xff09090b);
Color get muted => Color(darkUI ? 0xffa1a1aa : 0xff52525b);
Color get accent =>
    customFill ??
    Color(palette == 'ink' && !darkUI ? 0xff09090b : swatches[palette]!.$2);
Color get hard =>
    customShadow ??
    Color(
      palette == 'ink'
          ? 0xffc6f432
          : darkUI
          ? 0xfff4f4f5
          : 0xff09090b,
    );
Color get onAccent =>
    Color(accent.computeLuminance() > .18 ? 0xff09090b : 0xfffafafa);
Color get blue =>
    accent.computeLuminance() > (darkUI ? 0.28 : 0.19) == darkUI ? accent : pen;
Color get mint => Color(darkUI ? 0xffc6f432 : 0xff047857);
Color get orange => Color(darkUI ? 0xfffb7185 : 0xffbe123c);
Color get violet => muted;
String hex(Color color) =>
    '#${color.toARGB32().toRadixString(16).substring(2).toUpperCase()}';
Color? parseColor(Object? v) =>
    v is String && RegExp(r'^#[a-fA-F0-9]{6}$').hasMatch(v)
        ? Color(0xff000000 + int.parse(v.substring(1), radix: 16))
        : null;
Future<void> loadTheme() async {
  try {
    final a = jsonDecode(await readAppearance());
    if (['dark', 'light', 'system'].contains(a['mode']))
      themeChoice = a['mode'];
    if (swatches.containsKey(a['presetId'])) palette = a['presetId'];
    customFill = parseColor(a['customButtonColor']);
    customShadow = parseColor(a['customShadowColor']);
  } catch (_) {}
}

Future<void> pendingAppearance = Future.value();
void applyTheme() {
  appearance.value++;
  final data = jsonEncode({
    'mode': themeChoice,
    'presetId': palette,
    'customButtonColor': customFill == null ? null : hex(customFill!),
    'customShadowColor': customShadow == null ? null : hex(customShadow!),
  });
  pendingAppearance = pendingAppearance
      .then((_) => writeAppearance(data))
      .catchError((Object error) {
        NotificationService.instance.error('Could not save appearance');
      });
}

ThemeData fusionTheme() {
  final scheme = ColorScheme.fromSeed(
    seedColor: accent,
    brightness: darkUI ? Brightness.dark : Brightness.light,
    surface: panel,
    onSurface: pen,
    primary: blue,
    onPrimary: blue == pen ? ink : onAccent,
    error: orange,
  );
  return ThemeData(
    colorScheme: scheme,
    fontFamily: 'DM Sans',
    fontFamilyFallback: const ['Inter'],
    scaffoldBackgroundColor: ink,
    dividerColor: rule,
    appBarTheme: AppBarTheme(
      backgroundColor: ink,
      foregroundColor: pen,
      elevation: 0,
      surfaceTintColor: Colors.transparent,
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: inset,
      border: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: rule),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: BorderRadius.circular(12),
        borderSide: BorderSide(color: accent, width: 2),
      ),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: panel,
      elevation: 0,
      shape: RoundedRectangleBorder(
        side: BorderSide(color: rule),
        borderRadius: BorderRadius.circular(16),
      ),
    ),
    bottomSheetTheme: BottomSheetThemeData(
      backgroundColor: panel,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        side: BorderSide(color: rule),
      ),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: FilledButton.styleFrom(
        backgroundColor: accent,
        foregroundColor: onAccent,
        elevation: 0,
        side: const BorderSide(width: 2, color: Color(0xff09090b)),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(14)),
      ),
    ),
  );
}

class PopButton extends StatefulWidget {
  final Widget child;
  final VoidCallback? onPressed;
  const PopButton({super.key, required this.child, required this.onPressed});
  @override
  State<PopButton> createState() => _PopButtonState();
}

class _PopButtonState extends State<PopButton> {
  bool down = false;
  @override
  Widget build(BuildContext context) => Listener(
    onPointerDown: (_) => setState(() => down = true),
    onPointerUp: (_) => setState(() => down = false),
    onPointerCancel: (_) => setState(() => down = false),
    child: Transform.translate(
      offset: down ? const Offset(2, 2) : Offset.zero,
      child: DecoratedBox(
        decoration: BoxDecoration(
          borderRadius: BorderRadius.circular(14),
          boxShadow:
              down || widget.onPressed == null
                  ? []
                  : [BoxShadow(color: hard, offset: const Offset(3, 3))],
        ),
        child: FilledButton(
          onPressed: widget.onPressed,
          style: FilledButton.styleFrom(
            minimumSize: const Size(44, 44),
            padding: const EdgeInsets.symmetric(horizontal: 14),
            tapTargetSize: MaterialTapTargetSize.shrinkWrap,
          ),
          child: widget.child,
        ),
      ),
    ),
  );
}

class AppearancePage extends StatefulWidget {
  const AppearancePage({super.key});
  @override
  State<AppearancePage> createState() => _AppearancePageState();
}

class _AppearancePageState extends State<AppearancePage> {
  int revision = 0;
  Future<void> chooseColor(
    String title,
    Color start,
    void Function(Color) update,
  ) async {
    var rgb = start;
    final choice = await showDialog<Color>(
      context: context,
      builder:
          (ctx) => StatefulBuilder(
            builder: (ctx, redraw) {
              final channels = [
                (rgb.r * 255).round(),
                (rgb.g * 255).round(),
                (rgb.b * 255).round(),
              ];
              return AlertDialog(
                title: Text(title),
                scrollable: true,
                content: Column(
                  mainAxisSize: MainAxisSize.min,
                  children: [
                    Container(
                      width: double.infinity,
                      height: 56,
                      alignment: Alignment.center,
                      decoration: BoxDecoration(
                        color: rgb,
                        borderRadius: BorderRadius.circular(12),
                      ),
                      child: txt(
                        hex(rgb),
                        16,
                        rgb.computeLuminance() > .18
                            ? Colors.black
                            : Colors.white,
                        7,
                      ),
                    ),
                    for (var i = 0; i < 3; i++)
                      Row(
                        children: [
                          Text(['R', 'G', 'B'][i]),
                          Expanded(
                            child: Slider(
                              min: 0,
                              max: 255,
                              divisions: 255,
                              label: channels[i].toString(),
                              value: channels[i].toDouble(),
                              onChanged: (v) {
                                channels[i] = v.round();
                                redraw(
                                  () =>
                                      rgb = Color.fromARGB(
                                        255,
                                        channels[0],
                                        channels[1],
                                        channels[2],
                                      ),
                                );
                              },
                            ),
                          ),
                          Text(channels[i].toString()),
                        ],
                      ),
                  ],
                ),
                actions: [
                  TextButton(
                    onPressed: () => Navigator.pop(ctx),
                    child: const Text('Cancel'),
                  ),
                  PopButton(
                    onPressed: () => Navigator.pop(ctx, rgb),
                    child: const Text('Apply'),
                  ),
                ],
              );
            },
          ),
    );
    if (!mounted || choice == null) return;
    revision++;
    update(choice);
    applyTheme();
  }

  Widget picker(String title, Color value, void Function(Color) update) =>
      TextFormField(
        key: ValueKey('$title$palette$themeChoice$revision'),
        initialValue: hex(value),
        maxLength: 7,
        decoration: InputDecoration(
          labelText: title,
          counterText: '',
          prefixIcon: IconButton(
            tooltip: 'Pick $title',
            icon: Icon(Icons.circle, color: value),
            onPressed: () => chooseColor(title, value, update),
          ),
        ),
        autovalidateMode: AutovalidateMode.onUserInteraction,
        validator: (v) => parseColor(v) == null ? 'Use #RRGGBB' : null,
        onChanged: (v) {
          final c = parseColor(v);
          if (c != null) {
            update(c);
            applyTheme();
          }
        },
      );
  @override
  Widget build(BuildContext context) => ValueListenableBuilder<int>(
    valueListenable: appearance,
    builder: (context, _, child) {
      MediaQuery.platformBrightnessOf(context);
      return Scaffold(
        appBar: AppBar(title: const Text('Appearance')),
        body: SafeArea(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              SegmentedButton<String>(
                segments: [
                  for (final v in ['dark', 'light', 'system'])
                    ButtonSegment(
                      value: v,
                      label: Text(v[0].toUpperCase() + v.substring(1)),
                    ),
                ],
                selected: {themeChoice},
                showSelectedIcon: false,
                onSelectionChanged: (v) {
                  themeChoice = v.first;
                  applyTheme();
                },
              ),
              gap,
              box(
                Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    txt('Color combinations', 18, pen, 7),
                    gap,
                    Wrap(
                      spacing: 8,
                      runSpacing: 6,
                      children: [
                        for (final item in swatches.entries)
                          ChoiceChip(
                            avatar: Icon(
                              Icons.circle,
                              color: Color(
                                item.key == 'ink' && !darkUI
                                    ? 0xff09090b
                                    : item.value.$2,
                              ),
                            ),
                            label: Text(item.value.$1),
                            selected:
                                palette == item.key &&
                                customFill == null &&
                                customShadow == null,
                            onSelected: (_) {
                              revision++;
                              palette = item.key;
                              customFill = null;
                              customShadow = null;
                              applyTheme();
                            },
                          ),
                      ],
                    ),
                    gap,
                    picker('Button Color', accent, (c) => customFill = c),
                    gap,
                    picker('Shadow Color', hard, (c) => customShadow = c),
                  ],
                ),
              ),
              gap,
              box(
                Column(
                  children: [
                    line(txt('Balance', 14, muted), txt('₹4,740', 24, pen, 7)),
                    gap,
                    Wrap(
                      spacing: 12,
                      runSpacing: 12,
                      children: [
                        PopButton(
                          onPressed: () {},
                          child: const Text('Personal'),
                        ),
                        PopButton(
                          onPressed: () {},
                          child: const Text('+ Add Expense'),
                        ),
                      ],
                    ),
                    gap,
                    txt('Live preview', 12, muted),
                  ],
                ),
              ),
              TextButton(
                onPressed: () {
                  revision++;
                  themeChoice = 'dark';
                  palette = 'lime';
                  customFill = null;
                  customShadow = null;
                  applyTheme();
                  setState(() {});
                },
                child: const Text('Reset to default'),
              ),
            ],
          ),
        ),
      );
    },
  );
}

class ReceiptRule extends StatelessWidget {
  const ReceiptRule({super.key});
  @override
  Widget build(BuildContext context) => LayoutBuilder(
    builder:
        (_, constraints) => Row(
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: List.generate(
            (constraints.maxWidth / 4).floor(),
            (_) =>
                SizedBox(width: 1, height: 1, child: ColoredBox(color: rule)),
          ),
        ),
  );
}
