import 'package:expense_app/expense_api.dart';
import 'package:expense_app/main.dart';
import 'package:flutter_test/flutter_test.dart';

void main() {
  test('Paise and positive expense validation', () {
    expect(parsePaise('25.05'), 2505);
    expect(parsePaise('0.00'), isNull);
    expect(parsePaise('1.999'), isNull);
    expect(rupees(-101), '−₹1.01');
  });

  testWidgets('Shows connection screen before authentication', (tester) async {
    await tester.pumpWidget(const ExpenseApp());
    expect(find.text('Connect to Expense'), findsOneWidget);
    expect(find.text('Connect account'), findsOneWidget);
  });
}
