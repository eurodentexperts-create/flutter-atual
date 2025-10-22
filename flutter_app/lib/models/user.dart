import '../utils/json_helper.dart';

class User {
  final int id;
  final String username;
  final String name;
  final String role;
  final String? clientAccess;
  final String? fiscalName;
  final String? nif;
  final String? fiscalAddress;
  final String? postalCode;
  final String? city;
  final String? country;
  final String? invoiceEmail;

  User({
    required this.id,
    required this.username,
    required this.name,
    required this.role,
    this.clientAccess,
    this.fiscalName,
    this.nif,
    this.fiscalAddress,
    this.postalCode,
    this.city,
    this.country,
    this.invoiceEmail,
  });

  factory User.fromJson(Map<String, dynamic> json) {
    return User(
      id: JsonHelper.parseInt(json['id']),
      username: JsonHelper.parseString(json['username']),
      name: JsonHelper.parseString(json['name']),
      role: JsonHelper.parseString(json['role']),
      clientAccess: JsonHelper.parseStringNullable(json['clientAccess']),
      fiscalName: JsonHelper.parseStringNullable(json['fiscalName']),
      nif: JsonHelper.parseStringNullable(json['nif']),
      fiscalAddress: JsonHelper.parseStringNullable(json['fiscalAddress']),
      postalCode: JsonHelper.parseStringNullable(json['postalCode']),
      city: JsonHelper.parseStringNullable(json['city']),
      country: JsonHelper.parseStringNullable(json['country']),
      invoiceEmail: JsonHelper.parseStringNullable(json['invoiceEmail']),
    );
  }

  Map<String, dynamic> toJson() {
    return {
      'id': id,
      'username': username,
      'name': name,
      'role': role,
      'clientAccess': clientAccess,
      'fiscalName': fiscalName,
      'nif': nif,
      'fiscalAddress': fiscalAddress,
      'postalCode': postalCode,
      'city': city,
      'country': country,
      'invoiceEmail': invoiceEmail,
    };
  }

  bool get isAdmin => role == 'administrator';
  bool get isTechnician => role == 'technician';
  bool get isManager => role == 'manager';
}
