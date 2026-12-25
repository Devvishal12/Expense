import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:expense_mobile/main.dart';

void main() {
  test('Fusion theme defaults, custom contrast and hex validation', () {
    expect(ink, const Color(0xff0b0b0d));
    expect(hex(accent), '#C6F432');
    expect(hex(hard), '#F4F4F5');
    expect(parseColor('#xxff11'), isNull);
    expect(parseColor('#ab'), isNull);
    customFill = parseColor('#102030');
    expect(hex(onAccent), '#FAFAFA');
    customFill = null;
    palette = 'ink';
    themeChoice = 'light';
    expect(hex(accent), '#09090B');
    expect(hex(hard), '#C6F432');
    expect(hex(ink), '#FFFDF7');
    themeChoice = 'dark';
    palette = 'lime';
  });
  testWidgets('Appearance sheet at phone width', (t) async {
    t.view.physicalSize = const Size(720, 1600);
    t.view.devicePixelRatio = 2;
    addTearDown(t.view.resetPhysicalSize);
    addTearDown(t.view.resetDevicePixelRatio);
    await t.pumpWidget(
      MaterialApp(theme: fusionTheme(), home: const AppearancePage()),
    );
    expect(find.text('Appearance'), findsOneWidget);
    expect(find.text('₹4,740'), findsOneWidget);
    expect(find.text('Electric Violet'), findsOneWidget);
    expect(find.text('Shadow Color'), findsOneWidget);
    expect(t.takeException(), isNull);
  });
}
