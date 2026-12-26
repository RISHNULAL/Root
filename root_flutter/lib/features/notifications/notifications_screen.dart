import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Unified Notifications inbox backed by `GET /api/notifications` and `POST /api/notifications/read`.
class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  List<Map<String, dynamic>> _items = [];
  bool _loading = true;
  String? _error;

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
      final app = context.read<AppState>();
      if (!app.isLoggedIn) {
        _items = [];
      } else {
        final r = Map<String, dynamic>.from(
          await app.api.get('/notifications') as Map,
        );
        _items = (r['notifications'] as List? ?? const [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList();
      }
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _markAllRead() async {
    final app = context.read<AppState>();
    await app.api.post('/notifications/read', {});
    await _load();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    return Scaffold(
      appBar: AppBar(
        title: const Text('Notifications'),
        backgroundColor: RootColors.card,
        actions: [
          if (app.isLoggedIn && _items.isNotEmpty)
            TextButton(
              onPressed: _markAllRead,
              child: const Text('Mark all read'),
            ),
        ],
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: !app.isLoggedIn
            ? ListView(
                padding: const EdgeInsets.all(16),
                children: const [
                  RootEmptyView(
                    icon: Icons.lock_outline_rounded,
                    title: 'Sign in to view notifications',
                  ),
                ],
              )
            : _loading
                ? const RootLoadingView()
                : _error != null
                    ? ListView(
                        padding: const EdgeInsets.all(16),
                        children: [
                          RootErrorView(message: _error!, onRetry: _load)
                        ],
                      )
                    : _items.isEmpty
                        ? ListView(
                            padding: const EdgeInsets.all(16),
                            children: const [
                              RootEmptyView(
                                icon: Icons.notifications_none_rounded,
                                title: 'You’re all caught up!',
                              ),
                            ],
                          )
                        : ListView.builder(
                            padding: const EdgeInsets.all(16),
                            itemCount: _items.length,
                            itemBuilder: (_, i) {
                              final n = _items[i];
                              final unread = n['read'] != true;
                              return Card(
                                margin: const EdgeInsets.only(bottom: 10),
                                color: unread ? RootColors.soft : RootColors.card,
                                child: ListTile(
                                  leading: Icon(
                                    unread
                                        ? Icons.notifications_active_rounded
                                        : Icons.notifications_outlined,
                                    color: RootColors.green,
                                  ),
                                  title: Text(
                                    '${n['title'] ?? 'Update'}',
                                    style: TextStyle(
                                      fontWeight: unread
                                          ? FontWeight.w800
                                          : FontWeight.w600,
                                    ),
                                  ),
                                  subtitle: Text('${n['body'] ?? n['message'] ?? ''}'),
                                ),
                              );
                            },
                          ),
      ),
    );
  }
}
