/// Centralized environment configuration for Root Mobile.
///
/// Chrome: `flutter run -d chrome`
/// Android device: `flutter run --dart-define=API_URL=http://<YOUR_PC_IP>:3000`
const String apiBaseUrl = String.fromEnvironment(
  'API_URL',
  defaultValue: 'http://localhost:3000',
);

/// Optional public Supabase configuration (publishable/anon key only).
/// Never pass a service-role or secret key to the mobile app.
const String supabaseUrl = String.fromEnvironment('SUPABASE_URL', defaultValue: '');
const String supabaseAnonKey =
    String.fromEnvironment('SUPABASE_ANON_KEY', defaultValue: '');

bool get hasSupabaseClientConfig =>
    supabaseUrl.isNotEmpty && supabaseAnonKey.isNotEmpty;
