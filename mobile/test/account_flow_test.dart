import 'dart:convert';
import 'package:expense_app/expense_api.dart';
import 'package:expense_app/main.dart';
import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:http/http.dart' as http;
import 'package:http/testing.dart';

void main() {
  testWidgets('Connects and adds a personal expense through the existing API', (
    tester,
  ) async {
    final posted = <Json>[];
    final api = ExpenseApi(
      client: MockClient((request) async {
        final body = jsonDecode(request.body) as Json;
        posted.add(body);
        return http.Response(
          jsonEncode({
            'token': 'test-session',
            'account': 'Test account',
            'version': 'revision',
            'feed': 'feed',
            'state': {
              'wallets': {'Cash': 0},
              'books': [
                {
                  'members': ['You'],
                },
              ],
              'records': body['op'] == 'add' ? [body['record']] : [],
              'labels': ['Food'],
              'limits': [10000],
            },
          }),
          200,
        );
      }),
    );
    await tester.pumpWidget(ExpenseApp(api: api));
    await tester.enterText(find.byType(TextField).first, 'fixture-code');
    await tester.tap(find.text('Connect account'));
    await tester.pumpAndSettle();
    expect(find.text('This month'), findsOneWidget);
    await tester.tap(find.text('Add'));
    await tester.pumpAndSettle();
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Amount in ₹'),
      '101',
    );
    await tester.enterText(
      find.widgetWithText(TextFormField, 'Title'),
      'Lunch',
    );
    await tester.tap(find.text('Save expense'));
    await tester.pumpAndSettle();
    expect(posted.last['op'], 'add');
    expect(posted.last['record']['cost'], 10100);
    expect(posted.last['record']['book'], 0);
    expect(find.text('₹1 over budget'), findsOneWidget);
    expect(find.text('Balance −₹1'), findsOneWidget);
    await tester.pumpWidget(const SizedBox.shrink());
    api.close();
  });
}
