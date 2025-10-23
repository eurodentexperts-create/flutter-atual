import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gsa_automotive/main.dart';

void main() {
  testWidgets('Euro Dent Experts App smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const EuroDentApp());
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
