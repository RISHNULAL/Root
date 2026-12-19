import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import 'config.dart';
import 'screens/home_shell.dart';
import 'state/app_state.dart';
import 'widgets/splash_screen.dart';

void main() {
  WidgetsFlutterBinding.ensureInitialized();
  runApp(
    ChangeNotifierProvider(
      create: (_) => AppState()..boot(),
      child: const RootApp(),
    ),
  );
}

class RootApp extends StatelessWidget {
  const RootApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'root · Farmer & Krishi Bhavan Network',
      debugShowCheckedModeBanner: false,
      theme: buildRootTheme(),
      home: const RootSplashGate(child: HomeShell()),
    );
  }
}
