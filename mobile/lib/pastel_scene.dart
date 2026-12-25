part of 'main.dart';

class PastelScene extends StatefulWidget {
  final bool preview;
  final bool backdrop;
  const PastelScene({super.key, this.preview = false, this.backdrop = false});

  @override
  State<PastelScene> createState() => _PastelSceneState();
}

class _PastelSceneState extends State<PastelScene>
    with SingleTickerProviderStateMixin {
  late final AnimationController drift = AnimationController(
    vsync: this,
    duration: const Duration(seconds: 6),
  );

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    if (MediaQuery.disableAnimationsOf(context)) {
      drift.stop();
    } else if (!drift.isAnimating) {
      drift.repeat(reverse: true);
    }
  }

  @override
  void dispose() {
    drift.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (widget.backdrop)
      return CustomPaint(
        painter: _LandscapePainter(drift, darkUI, backdrop: true),
      );
    final still = MediaQuery.disableAnimationsOf(context);
    return ExcludeSemantics(
      child: RepaintBoundary(
        child: ClipRRect(
          borderRadius: BorderRadius.circular(18),
          child: SizedBox(
            height: 144,
            width: double.infinity,
            child: Stack(
              fit: StackFit.expand,
              children: [
                CustomPaint(painter: _LandscapePainter(drift, darkUI)),
                if (widget.preview)
                  Positioned(
                    bottom: 12,
                    left: 8,
                    right: 8,
                    child: FittedBox(
                      fit: BoxFit.scaleDown,
                      child: Row(
                        children: [
                          for (final (index, label)
                              in [
                                'Food ₹120',
                                'Travel ₹80',
                                'Home ₹450',
                              ].indexed)
                            TweenAnimationBuilder<double>(
                              tween: Tween(begin: still ? 1.0 : 0.0, end: 1.0),
                              duration:
                                  still
                                      ? Duration.zero
                                      : Duration(
                                        milliseconds: 500 + index * 160,
                                      ),
                              curve: Curves.easeOut,
                              builder:
                                  (_, t, child) => Transform.translate(
                                    offset: Offset(0, -32 * (1 - t)),
                                    child: Opacity(opacity: t, child: child),
                                  ),
                              child: Container(
                                margin: const EdgeInsets.symmetric(
                                  horizontal: 3,
                                ),
                                padding: const EdgeInsets.all(7),
                                decoration: BoxDecoration(
                                  color: Color(
                                    [0xffffe1b8, 0xffbbf1e5, 0xffefd8ff][index],
                                  ),
                                  borderRadius: BorderRadius.circular(9),
                                ),
                                child: txt(
                                  label,
                                  12,
                                  const Color(0xff171935),
                                  6,
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _LandscapePainter extends CustomPainter {
  final Animation<double> drift;
  final bool dark;
  final bool backdrop;
  _LandscapePainter(this.drift, this.dark, {this.backdrop = false})
    : super(repaint: drift);

  @override
  void paint(Canvas canvas, Size size) {
    final t = Curves.easeInOut.transform(drift.value);
    final hour = DateTime.now().hour;
    final evening = hour >= 16 && hour < 20;
    final night = hour < 6 || hour >= 20;
    final sky = LinearGradient(
      begin: Alignment.topCenter,
      end: Alignment.bottomCenter,
      colors:
          dark
              ? const [Color(0xff625491), Color(0xffffaabc)]
              : const [Color(0xff98d7ff), Color(0xffffe5c8)],
    );
    canvas.drawRect(
      Offset.zero & size,
      Paint()..shader = sky.createShader(Offset.zero & size),
    );
    final paint = Paint();
    canvas.drawCircle(
      Offset(size.width * .15, 42),
      21,
      paint..color = const Color(0xffffdc86),
    );
    final x = size.width * (.35 + .11 * t);
    for (final dx in [-15.0, 0.0, 15.0]) {
      canvas.drawCircle(
        Offset(x + dx, dx == 0 ? 30 : 35),
        dx == 0 ? 15 : 10,
        paint..color = Colors.white,
      );
    }
    for (final (i, color)
        in [0xffffcf98, 0xffef96b3, 0xff977ddc, 0xff5151a6].indexed) {
      final y = backdrop ? size.height * (.42 + i * .10) : 78.0 + i * 14;
      final wave = i.isEven ? 28.0 : -28.0;
      final w = size.width;
      final hill =
          Path()
            ..moveTo(0, y)
            ..cubicTo(w * .3, y - wave, w * .7, y + wave, w, y)
            ..lineTo(w, size.height)
            ..lineTo(0, size.height)
            ..close();
      canvas.drawPath(hill, paint..color = Color(color));
    }
    if (backdrop) {
      final hub = Offset(size.width * .18, size.height * .55);
      canvas.drawPath(
        Path()
          ..moveTo(hub.dx - 4, hub.dy)
          ..lineTo(hub.dx - 14, hub.dy + 100)
          ..lineTo(hub.dx + 14, hub.dy + 100)
          ..lineTo(hub.dx + 4, hub.dy)
          ..close(),
        paint..color = const Color(0xffffe6cd),
      );
      canvas.save();
      canvas.translate(hub.dx, hub.dy);
      canvas.rotate(t * math.pi * 2);
      for (var i = 0; i < 4; i++) {
        canvas.drawRRect(
          RRect.fromRectAndRadius(
            const Rect.fromLTWH(-4, -42, 8, 42),
            const Radius.circular(3),
          ),
          paint..color = const Color(0xfffff6eb),
        );
        canvas.rotate(math.pi / 2);
      }
      canvas.restore();
      for (var i = 0; i < 3; i++) {
        final bird = Offset(
          size.width * (.39 + t * .17) + i * 24,
          size.height * .22 + (i.isEven ? 0 : 12),
        );
        canvas.drawPath(
          Path()
            ..moveTo(bird.dx - 9, bird.dy)
            ..quadraticBezierTo(bird.dx - 3, bird.dy - 6, bird.dx, bird.dy + 2)
            ..quadraticBezierTo(bird.dx + 3, bird.dy - 6, bird.dx + 9, bird.dy),
          Paint()
            ..color = const Color(0xff51416a)
            ..strokeWidth = 2
            ..style = PaintingStyle.stroke,
        );
      }
    }
    final center = Offset(size.width * (.83 - .08 * t), 44 - 12 * t);
    canvas.drawRect(
      Rect.fromCenter(
        center: center + const Offset(0, 23),
        width: 8,
        height: 7,
      ),
      paint..color = const Color(0xffa55145),
    );
    for (final width in [32.0, 13.0]) {
      canvas.drawOval(
        Rect.fromCenter(center: center, width: width, height: 37),
        paint..color = Color(width == 32 ? 0xffec527f : 0xffffced1),
      );
    }
  }

  @override
  bool shouldRepaint(_LandscapePainter old) =>
      old.dark != dark || old.drift != drift;
}
