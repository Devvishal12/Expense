import 'dart:async';

import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';

/// Kinds of in-app notifications. Each kind has its own icon and pastel tile.
enum NoticeKind { expense, budget, reminder, success, error, paisa }

class _Palette {
  final Color card, page, text, muted, outline, shadow;
  const _Palette({
    required this.card,
    required this.page,
    required this.text,
    required this.muted,
    required this.outline,
    required this.shadow,
  });

  static const light = _Palette(
    card: Color(0xFFFFFFFF),
    page: Color(0xFFFFF8EE),
    text: Color(0xFF1B1B1F),
    muted: Color(0xFF55535A),
    outline: Color(0xFF1B1B1F),
    shadow: Color(0xFF1B1B1F),
  );
  static const dark = _Palette(
    card: Color(0xFF1F1C27),
    page: Color(0xFF15131A),
    text: Color(0xFFF6F1FF),
    muted: Color(0xFFC9C3D6),
    outline: Color(0xFF4A4458),
    shadow: Color(0xFF000000),
  );
  static _Palette of(Brightness brightness) =>
      brightness == Brightness.dark ? dark : light;
}

const _iconInk = Color(0xFF1B1B1F);
const _tileExpense = Color(0xFFFFC9A8);
const _tileBudget = Color(0xFFFFE58A);
const _tileReminder = Color(0xFFB8E3FF);
const _tileSuccess = Color(0xFFB8F0D0);
const _tilePaisa = Color(0xFFC9B8FF);

class _Notice {
  final String id;
  final NoticeKind kind;
  final String title;
  final String body;
  final VoidCallback? onTap;
  final String? actionLabel;
  final VoidCallback? onAction;
  const _Notice({
    required this.id,
    required this.kind,
    required this.title,
    required this.body,
    this.onTap,
    this.actionLabel,
    this.onAction,
  });
}

/// Shows Paisa-style heads-up notifications at the top of the screen.
///
/// Attach the app navigator key once (see `Expense`). The service keeps one
/// overlay entry with at most three visible cards. Extra notices wait in a
/// short queue. Notices with the same id are ignored while visible or queued.
class NotificationService {
  NotificationService._();
  static final NotificationService instance = NotificationService._();

  static const maxVisible = 3;
  static const displayDuration = Duration(milliseconds: 4500);

  GlobalKey<NavigatorState>? _navigatorKey;
  OverlayEntry? _entry;
  final List<_Notice> _active = [];
  final List<_Notice> _queue = [];

  /// Debug preview override. When null, the card follows the app theme.
  Brightness? brightnessOverride;

  /// Attaches the navigator that owns the overlay. A new key clears state.
  void attach(GlobalKey<NavigatorState> key) {
    if (identical(_navigatorKey, key)) return;
    _removeEntry();
    _active.clear();
    _queue.clear();
    _navigatorKey = key;
  }

  /// Visible notice count. Useful for tests and the debug screen.
  int get visibleCount => _active.length;
  int get queuedCount => _queue.length;

  void expense(String title, String body, {VoidCallback? onTap}) =>
      _show(NoticeKind.expense, title, body, onTap: onTap);

  void budget(
    String title,
    String body, {
    VoidCallback? onTap,
    String? actionLabel,
    VoidCallback? onAction,
  }) => _show(
    NoticeKind.budget,
    title,
    body,
    onTap: onTap,
    actionLabel: actionLabel,
    onAction: onAction,
  );

  void reminder(String title, String body, {VoidCallback? onTap}) =>
      _show(NoticeKind.reminder, title, body, onTap: onTap);

  void success(String msg, {VoidCallback? onTap}) =>
      _show(NoticeKind.success, 'Saved', msg, onTap: onTap);

  void error(String msg, {VoidCallback? onTap}) =>
      _show(NoticeKind.error, 'Error', msg, onTap: onTap);

  void paisa(String msg, {VoidCallback? onTap}) =>
      _show(NoticeKind.paisa, 'Paisa', msg, onTap: onTap);

  void _show(
    NoticeKind kind,
    String title,
    String body, {
    VoidCallback? onTap,
    String? actionLabel,
    VoidCallback? onAction,
  }) {
    final notice = _Notice(
      id: '${kind.name}:$title|$body',
      kind: kind,
      title: title,
      body: body,
      onTap: onTap,
      actionLabel: actionLabel,
      onAction: onAction,
    );
    if (_active.any((n) => n.id == notice.id) ||
        _queue.any((n) => n.id == notice.id)) {
      return;
    }
    if (_active.length >= maxVisible) {
      _queue.add(notice);
      return;
    }
    final overlay = _navigatorKey?.currentState?.overlay;
    if (overlay == null) return;
    _active.add(notice);
    if (_entry == null) {
      _entry = OverlayEntry(builder: (_) => _NoticeOverlay(service: this));
      overlay.insert(_entry!);
    } else {
      _entry!.markNeedsBuild();
    }
  }

  void _onGone(_Notice notice) {
    if (!_active.remove(notice)) return;
    if (_queue.isNotEmpty && _active.length < maxVisible) {
      _active.add(_queue.removeAt(0));
    }
    if (_active.isEmpty) {
      _removeEntry();
    } else {
      _entry?.markNeedsBuild();
    }
  }

  void _removeEntry() {
    _entry?.remove();
    _entry = null;
  }

  /// Clears visible notices and the queue. Pending timers are cancelled when
  /// the cards unmount.
  void dismissAll() {
    _active.clear();
    _queue.clear();
    _removeEntry();
  }
}

class _NoticeOverlay extends StatelessWidget {
  final NotificationService service;
  const _NoticeOverlay({required this.service});

  @override
  Widget build(BuildContext context) {
    final mq = MediaQuery.of(context);
    final brightness =
        service.brightnessOverride ?? Theme.of(context).brightness;
    final palette = _Palette.of(brightness);
    final disableAnimations =
        mq.disableAnimations || MediaQuery.disableAnimationsOf(context);
    return Positioned(
      top: 0,
      left: 0,
      right: 0,
      child: Padding(
        padding: EdgeInsets.fromLTRB(12, mq.padding.top + 12, 12, 0),
        child: SafeArea(
          top: false,
          bottom: false,
          child: Align(
            alignment: Alignment.topCenter,
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 420),
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  for (final notice in List<_Notice>.of(service._active))
                    Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: _NoticeCard(
                        key: ObjectKey(notice),
                        notice: notice,
                        palette: palette,
                        disableAnimations: disableAnimations,
                        onGone: service._onGone,
                      ),
                    ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}

class _NoticeCard extends StatefulWidget {
  final _Notice notice;
  final _Palette palette;
  final bool disableAnimations;
  final void Function(_Notice) onGone;
  const _NoticeCard({
    super.key,
    required this.notice,
    required this.palette,
    required this.disableAnimations,
    required this.onGone,
  });
  @override
  State<_NoticeCard> createState() => _NoticeCardState();
}

class _NoticeCardState extends State<_NoticeCard>
    with SingleTickerProviderStateMixin {
  static const autoClose = Duration(milliseconds: 4500);
  Timer? _timer;
  late final AnimationController _exit;
  bool _closing = false;
  Offset _drag = Offset.zero;

  @override
  void initState() {
    super.initState();
    _exit = AnimationController(
      vsync: this,
      duration:
          widget.disableAnimations
              ? const Duration(milliseconds: 120)
              : const Duration(milliseconds: 220),
    );
    _exit.addStatusListener((status) {
      if (status == AnimationStatus.completed && mounted) {
        widget.onGone(widget.notice);
      }
    });
    _timer = Timer(autoClose, _dismiss);
  }

  @override
  void dispose() {
    _timer?.cancel();
    _exit.dispose();
    super.dispose();
  }

  void _dismiss() {
    if (_closing) return;
    _closing = true;
    _timer?.cancel();
    if (mounted) setState(() => _drag = Offset.zero);
    _exit.forward(from: 0);
  }

  void _tap() {
    widget.notice.onTap?.call();
    _dismiss();
  }

  void _action() {
    widget.notice.onAction?.call();
    _dismiss();
  }

  IconData get _icon => switch (widget.notice.kind) {
    NoticeKind.expense => Icons.receipt_long_rounded,
    NoticeKind.budget => Icons.savings_rounded,
    NoticeKind.reminder => Icons.alarm_rounded,
    NoticeKind.success => Icons.check_rounded,
    NoticeKind.error => Icons.warning_amber_rounded,
    NoticeKind.paisa => Icons.auto_awesome_rounded,
  };

  Color get _tile => switch (widget.notice.kind) {
    NoticeKind.expense => _tileExpense,
    NoticeKind.budget => _tileBudget,
    NoticeKind.reminder => _tileReminder,
    NoticeKind.success => _tileSuccess,
    NoticeKind.error => _tileExpense,
    NoticeKind.paisa => _tilePaisa,
  };

  @override
  Widget build(BuildContext context) {
    final p = widget.palette;
    final n = widget.notice;
    final reduce = widget.disableAnimations;
    final card = Container(
      key: const Key('notice_card'),
      constraints: const BoxConstraints(minHeight: 64),
      padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
      decoration: BoxDecoration(
        color: p.card,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: p.outline, width: 2),
        boxShadow: [
          BoxShadow(color: p.shadow, offset: const Offset(3, 3), blurRadius: 0),
        ],
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          Container(
            width: 40,
            height: 40,
            decoration: BoxDecoration(
              color: _tile,
              borderRadius: BorderRadius.circular(12),
              border: Border.all(color: _iconInk, width: 2),
            ),
            child: Builder(
              builder: (_) {
                final icon = Icon(_icon, size: 21, color: _iconInk);
                if (n.kind == NoticeKind.paisa && !reduce) {
                  return Center(
                    child: icon
                        .animate(
                          onPlay:
                              (controller) =>
                                  controller.repeat(reverse: true, count: 2),
                        )
                        .moveY(
                          begin: 0,
                          end: -2,
                          duration: 300.ms,
                          curve: Curves.easeInOut,
                        ),
                  );
                }
                return Center(child: icon);
              },
            ),
          ),
          const SizedBox(width: 12),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              mainAxisSize: MainAxisSize.min,
              children: [
                Text(
                  n.title,
                  maxLines: 2,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontFamily: 'Bricolage Grotesque',
                    fontWeight: FontWeight.w700,
                    fontSize: 16,
                    height: 1.15,
                    letterSpacing: -0.2,
                    color: p.text,
                  ),
                ),
                if (n.body.isNotEmpty) ...[
                  const SizedBox(height: 2),
                  Text(
                    n.body,
                    maxLines: 3,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontFamily: 'DM Sans',
                      fontWeight: FontWeight.w400,
                      fontSize: 13.5,
                      height: 1.3,
                      color: p.muted,
                    ),
                  ),
                ],
              ],
            ),
          ),
          if (n.actionLabel != null) ...[
            const SizedBox(width: 8),
            Semantics(
              button: true,
              label: n.actionLabel,
              child: GestureDetector(
                key: const Key('notice_action'),
                behavior: HitTestBehavior.opaque,
                onTap: _action,
                child: ConstrainedBox(
                  constraints: const BoxConstraints(
                    minWidth: 44,
                    minHeight: 44,
                  ),
                  child: Container(
                    alignment: Alignment.center,
                    padding: const EdgeInsets.symmetric(horizontal: 14),
                    decoration: BoxDecoration(
                      color: p.card,
                      borderRadius: BorderRadius.circular(999),
                      border: Border.all(color: p.outline, width: 2),
                    ),
                    child: Text(
                      n.actionLabel!,
                      style: TextStyle(
                        fontFamily: 'DM Sans',
                        fontWeight: FontWeight.w700,
                        fontSize: 13,
                        color: p.text,
                      ),
                    ),
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );

    Widget content = Semantics(
      container: true,
      liveRegion: true,
      label: '${n.title}. ${n.body}',
      button: n.onTap != null,
      onTap: n.onTap != null ? _tap : null,
      child: GestureDetector(
        behavior: HitTestBehavior.opaque,
        excludeFromSemantics: true,
        onTap: n.onTap != null ? _tap : null,
        onPanUpdate: (details) {
          if (_closing) return;
          setState(() => _drag += details.delta);
        },
        onPanEnd: (details) {
          if (_closing) return;
          final velocity = details.velocity.pixelsPerSecond;
          final horizontal = _drag.dx.abs() > 72 || velocity.dx.abs() > 700;
          final upward = _drag.dy < -36 || velocity.dy < -700;
          if (horizontal || upward) {
            _dismiss();
          } else if (mounted) {
            setState(() => _drag = Offset.zero);
          }
        },
        onPanCancel: () {
          if (mounted) setState(() => _drag = Offset.zero);
        },
        child: card,
      ),
    );

    if (reduce) {
      content = Animate(
        effects: [FadeEffect(duration: 120.ms)],
        child: content,
      );
    } else {
      content = Animate(
        effects: [
          SlideEffect(
            begin: const Offset(0, -1.15),
            end: Offset.zero,
            duration: 520.ms,
            curve: Curves.easeOutBack,
          ),
          FadeEffect(duration: 180.ms),
        ],
        child: content,
      );
    }

    return AnimatedBuilder(
      animation: _exit,
      builder: (context, child) {
        final t = Curves.easeIn.transform(_exit.value);
        return Opacity(
          opacity: (1 - t).clamp(0.0, 1.0),
          child: Transform.translate(
            offset: Offset(_drag.dx, _drag.dy - (reduce ? 0 : 32 * t)),
            child: child,
          ),
        );
      },
      child: content,
    );
  }
}
