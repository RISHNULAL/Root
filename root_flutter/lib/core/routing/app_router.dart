import '../constants/roles.dart';

/// Centralized route identifiers aligned with Root Web hash & admin routes.
class AppRoutes {
  static const String home = '/';
  static const String login = '/login';
  static const String register = '/register';
  static const String forgotPassword = '/forgot-password';
  static const String feeds = '/feeds';
  static const String market = '/market';
  static const String farmland = '/market/farmland';
  static const String community = '/community';
  static const String learn = '/knowledge';
  static const String inbox = '/inbox';
  static const String hub = '/hub';
  static const String orders = '/orders';
  static const String notifications = '/notifications';
  static const String ledger = '/ledger';
  static const String profile = '/account';
  static const String admin = '/admin';
  static const String developer = '/developer';

  /// Returns true when the given role is permitted to enter [route].
  static bool canAccess(String route, String? role) {
    if (route == admin || route == developer) {
      return RootRoles.isAdmin(role);
    }
    if (route == inbox && role == null) return false;
    if (route == orders || route == hub || route == profile) {
      return role != null;
    }
    return true;
  }

  /// Maps route path to the legacy `HomeShell` tab index during incremental migration.
  static int navIndexFor(String route) {
    switch (route) {
      case market:
      case farmland:
        return 1;
      case community:
        return 2;
      case learn:
        return 3;
      case profile:
        return 4;
      case inbox:
        return 5;
      case admin:
      case developer:
        return 6;
      default:
        return 0;
    }
  }
}
