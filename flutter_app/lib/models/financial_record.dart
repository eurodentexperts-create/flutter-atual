import '../utils/json_helper.dart';

class FinancialRecord {
  final int id;
  final String type;
  final double amount;
  final String description;
  final String? category;
  final int userId;
  final DateTime date;
  final DateTime createdAt;
  
  final String? userName;

  FinancialRecord({
    required this.id,
    required this.type,
    required this.amount,
    required this.description,
    this.category,
    required this.userId,
    required this.date,
    required this.createdAt,
    this.userName,
  });

  factory FinancialRecord.fromJson(Map<String, dynamic> json) {
    return FinancialRecord(
      id: JsonHelper.parseInt(json['id']),
      type: JsonHelper.parseString(json['type']),
      amount: JsonHelper.parseDouble(json['amount']),
      description: JsonHelper.parseString(json['description']),
      category: JsonHelper.parseStringNullable(json['category']),
      userId: JsonHelper.parseInt(json['userId']),
      date: JsonHelper.parseDateTime(json['date']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
      userName: JsonHelper.parseStringNullable(json['userName']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'type': type,
      'amount': amount,
      'description': description,
      'category': category,
      'userId': userId,
      'date': date.toIso8601String(),
    };
  }

  bool get isIncome => type == 'income';
  bool get isExpense => type == 'expense';
}
