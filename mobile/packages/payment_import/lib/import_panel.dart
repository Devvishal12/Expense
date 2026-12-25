import 'package:flutter/material.dart';

import 'budget_red.dart';
import 'payment.dart';

/// The host checks for existing expenses and commits with a stable draft ID.
/// Return a user-facing status, never server error details.
class ImportPanel extends StatefulWidget {
  final Future<String> Function(Payment) confirmPersonal;
  const ImportPanel({super.key, required this.confirmPersonal});
  @override
  State<ImportPanel> createState() => _Panel();
}

class _Panel extends State<ImportPanel> {
  final input = TextEditingController();
  Payment? draft;
  String? status;
  bool busy = false;
  @override
  void dispose() {
    input.dispose();
    super.dispose();
  }

  void review() {
    final parsed = parsePayment(input.text);
    input.clear();
    setState(() {
      draft = parsed;
      status = parsed == null ? 'No supported payment found.' : null;
    });
  }

  Future<void> confirm() async {
    if (busy || draft == null) return;
    setState(() => busy = true);
    String message;
    try {
      message = await widget.confirmPersonal(draft!);
    } catch (_) {
      message = 'Unable to verify the save. Check Personal before retrying.';
    }
    if (mounted)
      setState(() {
        busy = false;
        draft = null;
        status = message;
      });
  }

  @override
  Widget build(BuildContext context) {
    final p = draft;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const SwitchListTile(
          value: false,
          onChanged: null,
          title: Text('Automatic payment import'),
          subtitle: Text(
            'Unavailable in this build. Paste a payment SMS below.',
          ),
        ),
        const Divider(),
        if (p == null) ...[
          TextField(
            controller: input,
            autocorrect: false,
            enableSuggestions: false,
            enableIMEPersonalizedLearning: false,
            maxLines: 4,
            decoration: const InputDecoration(
              labelText: 'Payment SMS',
              helperText: 'Processed on this device. Never paste an OTP.',
            ),
          ),
          FilledButton(onPressed: review, child: const Text('Review import')),
        ] else ...[
          Text('Review import', style: Theme.of(context).textTheme.titleLarge),
          Text(
            '${p.direction == Direction.refund ? "Refund" : "Personal"} · ${inr(p.paise)}',
          ),
          if (p.merchant != null) Text(p.merchant!),
          if (p.time != null)
            Text(
              '${p.time!.add(istOffset).toIso8601String().substring(0, 16).replaceFirst("T", " ")} IST',
            ),
          if (p.direction == Direction.refund)
            const Text('Check the original expense before making a correction.')
          else if (p.time == null)
            const Text('Date unclear. Use manual entry.')
          else
            FilledButton(
              onPressed: busy ? null : confirm,
              child: const Text('Confirm Personal expense'),
            ),
          TextButton(
            onPressed: busy ? null : () => setState(() => draft = null),
            child: const Text('Cancel'),
          ),
        ],
        if (status != null) Text(status!),
      ],
    );
  }
}
