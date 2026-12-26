import '../../core/constants/roles.dart';

/// Typed user profile matching `publicUser()` from Root Web backend (`src/app.js`).
class RootUser {
  final String id;
  final String name;
  final String email;
  final String role;
  final String tier;
  final String district;
  final String subDistrict;
  final String panchayath;
  final String place;
  final String farmName;
  final String bio;
  final String? avatar;
  final String? address;
  final double balance;
  final int? yearsFarming;
  final List<String> crops;
  final bool veteran;
  final bool isMentor;
  final String? mentorScope;
  final String mentorSpecialty;
  final bool suspended;

  const RootUser({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    required this.tier,
    this.district = '',
    this.subDistrict = '',
    this.panchayath = '',
    this.place = '',
    this.farmName = '',
    this.bio = '',
    this.avatar,
    this.address,
    this.balance = 0,
    this.yearsFarming,
    this.crops = const [],
    this.veteran = false,
    this.isMentor = false,
    this.mentorScope,
    this.mentorSpecialty = '',
    this.suspended = false,
  });

  bool get isAdmin => RootRoles.isAdmin(role);
  bool get isOfficer => RootRoles.isOfficer(role);
  String get roleLabel => RootRoles.label(role);
  String get locationLabel =>
      [panchayath.isNotEmpty ? panchayath : subDistrict, district]
          .where((s) => s.isNotEmpty)
          .join(', ');

  factory RootUser.fromJson(Map<String, dynamic> j) {
    final role = j['role']?.toString() ?? RootRoles.user;
    return RootUser(
      id: '${j['id'] ?? j['userId'] ?? ''}',
      name: '${j['name'] ?? ''}',
      email: '${j['email'] ?? ''}',
      role: role,
      tier: j['tier']?.toString() ?? RootRoles.tierOf(role),
      district: '${j['district'] ?? ''}',
      subDistrict: '${j['subDistrict'] ?? ''}',
      panchayath: '${j['panchayath'] ?? j['subDistrict'] ?? ''}',
      place: '${j['place'] ?? ''}',
      farmName: '${j['farmName'] ?? ''}',
      bio: '${j['bio'] ?? ''}',
      avatar: j['avatar']?.toString(),
      address: j['address']?.toString(),
      balance: double.tryParse('${j['balance'] ?? 0}') ?? 0,
      yearsFarming: j['yearsFarming'] is num
          ? (j['yearsFarming'] as num).toInt()
          : int.tryParse('${j['yearsFarming'] ?? ''}'),
      crops: (j['crops'] as List? ?? const []).map((e) => '$e').toList(),
      veteran: j['veteran'] == true,
      isMentor: j['is_mentor'] == true || j['isMentor'] == true,
      mentorScope: j['mentor_scope']?.toString(),
      mentorSpecialty: '${j['mentor_specialty'] ?? ''}',
      suspended: j['suspended'] == true || j['account_status'] == 'suspended',
    );
  }
}
