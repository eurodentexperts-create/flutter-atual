import '../utils/json_helper.dart';

class ReportSummary {
  final int totalOrders;
  final double totalRevenue;
  final double avgOrderValue;
  final double completionRate;
  final double avgCompletionTime;
  final String? topServiceType;
  final String? topTechnician;
  final String? topClient;

  ReportSummary({
    required this.totalOrders,
    required this.totalRevenue,
    required this.avgOrderValue,
    required this.completionRate,
    required this.avgCompletionTime,
    this.topServiceType,
    this.topTechnician,
    this.topClient,
  });

  factory ReportSummary.fromJson(Map<String, dynamic> json) {
    return ReportSummary(
      totalOrders: JsonHelper.parseInt(json['totalOrders']),
      totalRevenue: JsonHelper.parseDouble(json['totalRevenue']),
      avgOrderValue: JsonHelper.parseDouble(json['avgOrderValue']),
      completionRate: JsonHelper.parseDouble(json['completionRate']),
      avgCompletionTime: JsonHelper.parseDouble(json['avgCompletionTime']),
      topServiceType: JsonHelper.parseStringNullable(json['topServiceType']),
      topTechnician: JsonHelper.parseStringNullable(json['topTechnician']),
      topClient: JsonHelper.parseStringNullable(json['topClient']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'totalOrders': totalOrders,
      'totalRevenue': totalRevenue,
      'avgOrderValue': avgOrderValue,
      'completionRate': completionRate,
      'avgCompletionTime': avgCompletionTime,
      'topServiceType': topServiceType,
      'topTechnician': topTechnician,
      'topClient': topClient,
    };
  }
}
