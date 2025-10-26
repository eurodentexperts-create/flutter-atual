import '../utils/json_helper.dart';

class TechnicianPerformance {
  final int technicianId;
  final String technicianName;
  final int ordersCompleted;
  final double totalRevenue;
  final double avgCompletionTime;
  final double? satisfactionScore;
  final int? pendingOrders;

  TechnicianPerformance({
    required this.technicianId,
    required this.technicianName,
    required this.ordersCompleted,
    required this.totalRevenue,
    required this.avgCompletionTime,
    this.satisfactionScore,
    this.pendingOrders,
  });

  factory TechnicianPerformance.fromJson(Map<String, dynamic> json) {
    return TechnicianPerformance(
      technicianId: JsonHelper.parseInt(json['technicianId'] ?? json['id']),
      technicianName: JsonHelper.parseString(json['technicianName'] ?? json['name']),
      ordersCompleted: JsonHelper.parseInt(json['ordersCompleted'] ?? json['completedOrders']),
      totalRevenue: JsonHelper.parseDouble(json['totalRevenue'] ?? json['revenue']),
      avgCompletionTime: JsonHelper.parseDouble(json['avgCompletionTime'] ?? json['avgTime']),
      satisfactionScore: JsonHelper.parseDoubleNullable(json['satisfactionScore'] ?? json['satisfaction']),
      pendingOrders: json['pendingOrders'] != null || json['pending'] != null
          ? JsonHelper.parseInt(json['pendingOrders'] ?? json['pending'])
          : null,
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'technicianId': technicianId,
      'technicianName': technicianName,
      'ordersCompleted': ordersCompleted,
      'totalRevenue': totalRevenue,
      'avgCompletionTime': avgCompletionTime,
      'satisfactionScore': satisfactionScore,
      'pendingOrders': pendingOrders,
    };
  }
}
