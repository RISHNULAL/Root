import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Role-gated Admin Control Panel reusing `/api/admin/overview`, `/api/admin/users`, and `/api/admin/audit-logs`.
class AdminPanelScreen extends StatefulWidget {
  const AdminPanelScreen({super.key});

  @override
  State<AdminPanelScreen> createState() => _AdminPanelScreenState();
}

class _AdminPanelScreenState extends State<AdminPanelScreen> {
  int _tab = 0; // 0 = Overview, 1 = Users, 2 = Audit Logs
  bool _loading = true;
  String? _error;
  Map<String, dynamic> _overview = {};
  List<Map<String, dynamic>> _users = [];
  List<Map<String, dynamic>> _logs = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final api = context.read<AppState>().api;
      final res = await Future.wait([
        api.get('/admin/overview'),
        api.get('/admin/users'),
        api.get('/admin/audit-logs'),
      ]);
      _overview = Map<String, dynamic>.from(res[0] as Map);
      final rawUsers = res[1];
      final uList = rawUsers is List
          ? rawUsers
          : rawUsers is Map && rawUsers['users'] is List
              ? rawUsers['users'] as List
              : const [];
      _users = uList.map((e) => Map<String, dynamic>.from(e as Map)).toList();
      final rawLogs = res[2];
      final lList = rawLogs is List
          ? rawLogs
          : rawLogs is Map && rawLogs['logs'] is List
              ? rawLogs['logs'] as List
              : const [];
      _logs = lList.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    if (!app.isAdmin) {
      return Scaffold(
        appBar: AppBar(title: const Text('Admin Control Panel')),
        body: const Padding(
          padding: EdgeInsets.all(16),
          child: RootEmptyView(
            icon: Icons.admin_panel_settings_outlined,
            title: 'Admin access required',
          ),
        ),
      );
    }

    final stats = _overview['stats'] is Map
        ? Map<String, dynamic>.from(_overview['stats'] as Map)
        : _overview;

    return Scaffold(
      appBar: AppBar(
        title: const Text('Admin Control Panel'),
        backgroundColor: RootColors.card,
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            SegmentedButton<int>(
              segments: [
                const ButtonSegment(value: 0, label: Text('Overview')),
                ButtonSegment(value: 1, label: Text('Users (${_users.length})')),
                ButtonSegment(value: 2, label: Text('Audit (${_logs.length})')),
              ],
              selected: {_tab},
              onSelectionChanged: (s) => setState(() => _tab = s.first),
            ),
            const SizedBox(height: 14),
            if (_loading)
              const RootLoadingView()
            else if (_error != null)
              RootErrorView(message: _error!, onRetry: _load)
            else if (_tab == 0)
              Card(
                child: Padding(
                  padding: const EdgeInsets.all(16),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      const Text('Platform Snapshot',
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w800)),
                      const SizedBox(height: 10),
                      ...stats.entries
                          .where((e) => e.value is num || e.value is String)
                          .take(10)
                          .map((e) => Padding(
                                padding:
                                    const EdgeInsets.symmetric(vertical: 4),
                                child: Row(
                                  children: [
                                    Text(e.key,
                                        style: const TextStyle(
                                            color: RootColors.muted)),
                                    const Spacer(),
                                    Text('${e.value}',
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w800,
                                            color: RootColors.green)),
                                  ],
                                ),
                              )),
                    ],
                  ),
                ),
              )
            else if (_tab == 1)
              _users.isEmpty
                  ? const RootEmptyView(
                      icon: Icons.people_outline_rounded,
                      title: 'No users returned',
                    )
                  : Column(
                      children: _users
                          .map((u) => Card(
                                margin: const EdgeInsets.only(bottom: 8),
                                child: ListTile(
                                  title: Text('${u['name'] ?? ''}',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w700)),
                                  subtitle: Text(
                                      '${u['email'] ?? ''} · ${u['role'] ?? ''}'),
                                ),
                              ))
                          .toList(),
                    )
            else
              _logs.isEmpty
                  ? const RootEmptyView(
                      icon: Icons.history_rounded,
                      title: 'No audit logs yet',
                    )
                  : Column(
                      children: _logs
                          .map((l) => Card(
                                margin: const EdgeInsets.only(bottom: 8),
                                child: ListTile(
                                  title: Text('${l['action'] ?? ''}',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: 13.5)),
                                  subtitle: Text(
                                      '${l['target_table'] ?? l['targetType'] ?? ''}'),
                                ),
                              ))
                          .toList(),
                    ),
          ],
        ),
      ),
    );
  }
}
