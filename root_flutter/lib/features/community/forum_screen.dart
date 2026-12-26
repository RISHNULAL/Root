import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Opens modal to ask a new Forum question (`POST /api/forum`).
Future<bool> showNewForumTopicSheet(BuildContext context) async {
  final app = context.read<AppState>();
  if (!app.isLoggedIn) {
    ScaffoldMessenger.of(context).showSnackBar(
      const SnackBar(content: Text('Please sign in first.')),
    );
    return false;
  }
  final titleCtrl = TextEditingController();
  final bodyCtrl = TextEditingController();
  String channel = 'general';
  bool busy = false;
  bool created = false;

  await showModalBottomSheet(
    context: context,
    isScrollControlled: true,
    backgroundColor: RootColors.card,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
    ),
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setLocal) => Padding(
        padding: EdgeInsets.fromLTRB(
          18,
          16,
          18,
          MediaQuery.of(ctx).viewInsets.bottom + 20,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              const Text('Ask a Question',
                  style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
              const SizedBox(height: 12),
              DropdownButtonFormField<String>(
                initialValue: channel,
                decoration: const InputDecoration(labelText: 'Channel'),
                items: const [
                  DropdownMenuItem(value: 'general', child: Text('General Q&A')),
                  DropdownMenuItem(value: 'officer', child: Text('Ask an Officer')),
                  DropdownMenuItem(value: 'mentor', child: Text('Ask a Mentor')),
                  DropdownMenuItem(value: 'pests', child: Text('Pests & Diseases')),
                ],
                onChanged: (v) => setLocal(() => channel = v ?? 'general'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: titleCtrl,
                decoration:
                    const InputDecoration(labelText: 'Question / Topic *'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: bodyCtrl,
                maxLines: 4,
                decoration: const InputDecoration(labelText: 'Details *'),
              ),
              const SizedBox(height: 14),
              ElevatedButton(
                onPressed: busy
                    ? null
                    : () async {
                        setLocal(() => busy = true);
                        try {
                          await app.api.post('/forum', {
                            'channel': channel,
                            'title': titleCtrl.text.trim(),
                            'body': bodyCtrl.text.trim(),
                          });
                          created = true;
                          if (ctx.mounted) Navigator.of(ctx).pop();
                        } catch (e) {
                          setLocal(() => busy = false);
                          if (ctx.mounted) {
                            ScaffoldMessenger.of(ctx).showSnackBar(
                              SnackBar(content: Text('$e')),
                            );
                          }
                        }
                      },
                child: Text(busy ? 'Posting…' : 'Post Question'),
              ),
            ],
          ),
        ),
      ),
    ),
  );
  return created;
}

/// Forum topic detail screen with replies & resolve toggle (`/api/forum/:id`).
class ForumDetailScreen extends StatefulWidget {
  final String topicId;
  const ForumDetailScreen({super.key, required this.topicId});

  @override
  State<ForumDetailScreen> createState() => _ForumDetailScreenState();
}

class _ForumDetailScreenState extends State<ForumDetailScreen> {
  final _replyCtrl = TextEditingController();
  Map<String, dynamic>? _topic;
  bool _loading = true;
  String? _error;
  bool _sending = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _replyCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final raw =
          await context.read<AppState>().api.get('/forum/${widget.topicId}');
      _topic = Map<String, dynamic>.from(raw as Map);
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _reply() async {
    final text = _replyCtrl.text.trim();
    if (text.isEmpty) return;
    setState(() => _sending = true);
    try {
      await context.read<AppState>().api.post(
        '/forum/${widget.topicId}/replies',
        {'text': text},
      );
      _replyCtrl.clear();
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$e')));
      }
    } finally {
      if (mounted) setState(() => _sending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final replies = (_topic?['replies'] as List? ?? const [])
        .map((e) => Map<String, dynamic>.from(e as Map))
        .toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Forum Discussion'),
        backgroundColor: RootColors.card,
      ),
      body: _loading
          ? const RootLoadingView()
          : _error != null
              ? Padding(
                  padding: const EdgeInsets.all(16),
                  child: RootErrorView(message: _error!, onRetry: _load),
                )
              : Column(
                  children: [
                    Expanded(
                      child: ListView(
                        padding: const EdgeInsets.all(16),
                        children: [
                          Card(
                            child: Padding(
                              padding: const EdgeInsets.all(16),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(
                                    '${_topic?['title'] ?? ''}',
                                    style: const TextStyle(
                                      fontSize: 18,
                                      fontWeight: FontWeight.w800,
                                    ),
                                  ),
                                  const SizedBox(height: 6),
                                  Text(
                                    '${_topic?['authorName'] ?? ''} · ${_topic?['district'] ?? ''}',
                                    style: const TextStyle(
                                      color: RootColors.muted,
                                      fontSize: 12.5,
                                    ),
                                  ),
                                  const SizedBox(height: 10),
                                  Text('${_topic?['body'] ?? ''}'),
                                ],
                              ),
                            ),
                          ),
                          const SizedBox(height: 14),
                          Text(
                            'Replies (${replies.length})',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 14.5,
                            ),
                          ),
                          const SizedBox(height: 8),
                          if (replies.isEmpty)
                            const RootEmptyView(
                              icon: Icons.chat_bubble_outline_rounded,
                              title: 'No replies yet',
                            )
                          else
                            ...replies.map(
                              (r) => Card(
                                margin: const EdgeInsets.only(bottom: 8),
                                child: ListTile(
                                  title: Text('${r['authorName'] ?? ''}',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: 13)),
                                  subtitle: Text('${r['text'] ?? ''}'),
                                ),
                              ),
                            ),
                        ],
                      ),
                    ),
                    if (app.isLoggedIn)
                      SafeArea(
                        child: Padding(
                          padding: const EdgeInsets.all(12),
                          child: Row(
                            children: [
                              Expanded(
                                child: TextField(
                                  controller: _replyCtrl,
                                  decoration: const InputDecoration(
                                    hintText: 'Write a helpful reply…',
                                  ),
                                ),
                              ),
                              const SizedBox(width: 8),
                              IconButton.filled(
                                onPressed: _sending ? null : _reply,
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
