import 'dart:convert';
import 'package:http/http.dart' as http;

typedef Json = Map<String, dynamic>;

class ApiFailure implements Exception {
  const ApiFailure(this.status);
  final int status;
}

class ExpenseApi {
  ExpenseApi({http.Client? client}) : _client = client ?? http.Client();
  final http.Client _client;
  static const website = 'https://expense-tracker-amber-five.vercel.app';

  Future<Json> post(
    String key,
    Json data, {
    String path = '/api/mobile',
  }) async {
    final response = await _client
        .post(
          Uri.parse('$website$path'),
          headers: {'Content-Type': 'application/json', 'X-Expense-Key': key},
          body: jsonEncode(data),
        )
        .timeout(const Duration(seconds: 15));
    if (response.statusCode != 200) throw ApiFailure(response.statusCode);
    return jsonDecode(response.body) as Json;
  }

  void close() => _client.close();
}

int? parsePaise(String input) {
  final parts = input.trim().split('.');
  if (!RegExp(r'^\d{1,9}(\.\d{1,2})?$').hasMatch(input.trim())) return null;
  final paise =
      int.parse(parts.first) * 100 +
      (parts.length == 2 ? int.parse(parts[1].padRight(2, '0')) : 0);
  return paise > 0 ? paise : null;
}

String rupees(int amount) {
  final cents = amount.abs() % 100;
  final whole = amount.abs() ~/ 100;
  return '${amount < 0 ? '−' : ''}₹$whole${cents == 0 ? '' : '.${cents.toString().padLeft(2, '0')}'}';
}

String indiaDate([DateTime? date]) => (date ?? DateTime.now())
    .toUtc()
    .add(const Duration(hours: 5, minutes: 30))
    .toIso8601String()
    .substring(0, 10);
