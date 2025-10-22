import 'package:flutter/material.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:gsa_automotive/main.dart';

void main() {
  testWidgets('GSA App smoke test', (WidgetTester tester) async {
    await tester.pumpWidget(const GSAApp());
    expect(find.byType(MaterialApp), findsOneWidget);
  });
}
