import '../utils/json_helper.dart';

class Client {
  final int id;
  final String name;
  final String location;
  final DateTime createdAt;

  Client({
    required this.id,
    required this.name,
    required this.location,
    required this.createdAt,
  });

  factory Client.fromJson(Map<String, dynamic> json) {
    return Client(
      id: JsonHelper.parseInt(json['id']),
      name: JsonHelper.parseString(json['name']),
      location: JsonHelper.parseString(json['location']),
      createdAt: JsonHelper.parseDateTime(json['createdAt']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'name': name,
      'location': location,
      'createdAt': createdAt.toIso8601String(),
    };
  }
}
