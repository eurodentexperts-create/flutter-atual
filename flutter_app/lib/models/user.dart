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
      id: json['id'] as int,
      username: json['username'] as String,
      name: json['name'] as String,
      role: json['role'] as String,
      clientAccess: json['clientAccess'] as String?,
      fiscalName: json['fiscalName'] as String?,
      nif: json['nif'] as String?,
      fiscalAddress: json['fiscalAddress'] as String?,
      postalCode: json['postalCode'] as String?,
      city: json['city'] as String?,
      country: json['country'] as String?,
      invoiceEmail: json['invoiceEmail'] as String?,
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
