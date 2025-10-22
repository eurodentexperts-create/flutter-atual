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
      id: json['id'] as int,
      type: json['type'] as String,
      amount: (json['amount'] as num).toDouble(),
      description: json['description'] as String,
      category: json['category'] as String?,
      userId: json['userId'] as int,
      date: DateTime.parse(json['date'] as String),
      createdAt: DateTime.parse(json['createdAt'] as String),
      userName: json['userName'] as String?,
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
