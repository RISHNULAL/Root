import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Community Conversations & Groups hub backed by `/api/community/*`.
class CommunityChatHubScreen extends StatefulWidget {
  const CommunityChatHubScreen({super.key});

  @override
  State<CommunityChatHubScreen> createState() => _CommunityChatHubScreenState();
}

class _CommunityChatHubScreenState extends State<CommunityChatHubScreen> {
  int _tab = 0; // 0 = DMs, 1 = Groups
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _convos = [];
  List<Map<String, dynamic>> _groups = [];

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
        _convos = [];
        _groups = [];
      } else {
        final c = await app.api.get('/community/conversations');
        final g = await app.api.get('/community/groups');
        _convos = _toList(c);
        _groups = _toList(g);
      }
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  List<Map<String, dynamic>> _toList(dynamic raw) {
    final list = raw is List ? raw : const [];
    return list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final items = _tab == 0 ? _convos : _groups;
    return Scaffold(
      appBar: AppBar(
        title: const Text('Chats & Groups'),
        backgroundColor: RootColors.card,
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            SegmentedButton<int>(
              segments: [
                ButtonSegment(
                    value: 0, label: Text('Chats (${_convos.length})')),
                ButtonSegment(
                    value: 1, label: Text('Groups (${_groups.length})')),
              ],
              selected: {_tab},
              onSelectionChanged: (s) => setState(() => _tab = s.first),
            ),
            const SizedBox(height: 14),
            if (!app.isLoggedIn)
              const RootEmptyView(
                icon: Icons.lock_outline_rounded,
                title: 'Sign in to view chats and groups',
              )
            else if (_loading)
              const RootLoadingView()
            else if (_error != null)
              RootErrorView(message: _error!, onRetry: _load)
            else if (items.isEmpty)
              RootEmptyView(
                icon: _tab == 0
                    ? Icons.chat_outlined
                    : Icons.groups_outlined,
                title: _tab == 0 ? 'No direct chats yet' : 'No groups yet',
              )
            else
              ...items.map(
                (item) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: CircleAvatar(
                      backgroundColor: RootColors.soft,
                      child: Icon(
                        _tab == 0 ? Icons.person_outline : Icons.groups_outlined,
                        color: RootColors.green,
                      ),
                    ),
                    title: Text(
                      '${item['name'] ?? item['title'] ?? item['otherName'] ?? 'Conversation'}',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    subtitle: Text(
                      '${item['lastMessage'] ?? item['description'] ?? ''}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                    ),
                    onTap: () => Navigator.of(context).push(
                      MaterialPageRoute(
                        builder: (_) => _ChatMessagesScreen(
                          title:
                              '${item['name'] ?? item['title'] ?? item['otherName'] ?? 'Chat'}',
                          endpoint: _tab == 0
                              ? '/community/conversations/${item['id']}/messages'
                              : '/community/groups/${item['id']}/messages',
                        ),
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _ChatMessagesScreen extends StatefulWidget {
  final String title;
  final String endpoint;
  const _ChatMessagesScreen({required this.title, required this.endpoint});

  @override
  State<_ChatMessagesScreen> createState() => _ChatMessagesScreenState();
}

class _ChatMessagesScreenState extends State<_ChatMessagesScreen> {
  final _ctrl = TextEditingController();
  List<Map<String, dynamic>> _msgs = [];
  bool _loading = true;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _ctrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    try {
      final raw = await context.read<AppState>().api.get(widget.endpoint);
      final list = raw is List
          ? raw
          : raw is Map && raw['messages'] is List
              ? raw['messages'] as List
              : const [];
      _msgs = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _send() async {
    final text = _ctrl.text.trim();
    if (text.isEmpty) return;
    setState(() => _sending = true);
    try {
      await context.read<AppState>().api.post(widget.endpoint, {'text': text});
      _ctrl.clear();
      await _load();
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: Text(widget.title), backgroundColor: RootColors.card),
      body: Column(
        children: [
          Expanded(
            child: _loading
                ? const RootLoadingView()
                : _msgs.isEmpty
                    ? const Center(child: Text('Say hello!'))
                    : ListView.builder(
                        padding: const EdgeInsets.all(14),
                        itemCount: _msgs.length,
                        itemBuilder: (_, i) {
                          final m = _msgs[i];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 8),
                            child: ListTile(
                              title: Text('${m['senderName'] ?? m['authorName'] ?? 'Member'}',
                                  style: const TextStyle(
                                      fontSize: 12, fontWeight: FontWeight.w700)),
                              subtitle: Text('${m['text'] ?? m['body'] ?? ''}'),
                            ),
                          );
                        },
                      ),
          ),
          SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(12),
              child: Row(
                children: [
                  Expanded(
                    child: TextField(
                      controller: _ctrl,
                      decoration: const InputDecoration(hintText: 'Message…'),
                    ),
                  ),
                  const SizedBox(width: 8),
                  IconButton.filled(
                    onPressed: _sending ? null : _send,
                    style: IconButton.styleFrom(
                      backgroundColor: RootColors.green,
                      foregroundColor: Colors.white,
                    ),
                    icon: const Icon(Icons.send_rounded),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
