/// Role constants and tier helpers aligned with Root Web (`src/app.js`).
class RootRoles {
  static const String user = 'user';
  static const String farmer = 'farmer';
  static const String consumer = 'consumer';
  static const String officer = 'officer';
  static const String mentor = 'mentor';
  static const String vendor = 'vendor';
  static const String admin = 'admin';
  static const String developer = 'developer';

  static const List<String> all = [
    user,
    admin,
    farmer,
    consumer,
    officer,
    mentor,
    vendor,
    developer,
  ];

  static String tierOf(String role) {
    if (role == admin || role == developer) return 'admin';
    if (role == officer) return 'officer';
    return 'user';
  }

  static bool isAdmin(String? role) =>
      role == admin || role == developer;

  static bool isOfficer(String? role) => role == officer;

  static bool isSellerCapable(String? role) =>
      role == farmer || role == vendor || role == user;

  static String label(String? role) {
    switch (role) {
      case admin:
        return 'Admin';
      case developer:
        return 'Developer';
      case officer:
        return 'Krishi Bhavan Officer';
      case farmer:
        return 'Farmer';
      case consumer:
        return 'Buyer';
      case mentor:
        return 'Mentor / Expert';
      case vendor:
        return 'Seed / Agri Vendor';
      default:
        return 'Member';
    }
  }
}
