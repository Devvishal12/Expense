import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';

import '../lib/import_panel.dart';

void main() {
  testWidgets('paste stays local until confirmation', (tester) async {
    var count = 0;
    await tester.pumpWidget(
      MaterialApp(
        home: Scaffold(
          body: ImportPanel(
            confirmPersonal: (payment) async {
              count++;
              expect(payment.paise, 2000);
              return 'Saved';
            },
          ),
        ),
      ),
    );
    expect(
      tester.widget<SwitchListTile>(find.byType(SwitchListTile)).onChanged,
      isNull,
    );
    await tester.enterText(
      find.byType(TextField),
      'Paid Rs20 via UPI on 01/04/2026 09:30 Ref 123456789012',
    );
    await tester.tap(find.text('Review import'));
    await tester.pumpAndSettle();
    expect(count, 0);
    expect(find.textContaining('123456789012'), findsNothing);
    await tester.tap(find.text('Confirm Personal expense'));
    await tester.pumpAndSettle();
    expect(count, 1);
    expect(find.text('Saved'), findsOneWidget);
  });
}
