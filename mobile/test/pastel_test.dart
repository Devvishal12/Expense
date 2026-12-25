import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:expense_mobile/main.dart';

void main() {
  testWidgets(
    'Landscape preview fits a narrow screen and stops for reduced motion',
    (tester) async {
      Widget scene(bool reduced) => MaterialApp(
        home: MediaQuery(
          data: MediaQueryData(disableAnimations: reduced),
          child: const Scaffold(
            body: SizedBox(width: 260, child: PastelScene(preview: true)),
          ),
        ),
      );
      await tester.pumpWidget(scene(false));
      await tester.pump(const Duration(seconds: 2));
      expect(find.text('Food ₹120'), findsOneWidget);
      expect(tester.binding.hasScheduledFrame, isTrue);
      await tester.pumpWidget(scene(true));
      await tester.pumpAndSettle();
      expect(tester.takeException(), isNull);
    },
  );
}
