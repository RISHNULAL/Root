import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config.dart';
import '../state/app_state.dart';
import '../utils/youtube.dart';
import 'youtube_card.dart';

void _snack(BuildContext context, String msg, {bool error = false}) {
  ScaffoldMessenger.of(context).showSnackBar(
    SnackBar(
      content: Text(msg),
      backgroundColor: error ? RootColors.red : RootColors.ink,
      behavior: SnackBarBehavior.floating,
    ),
  );
}

Future<void> showSwitchRoleDialog(BuildContext context) {
  final demoAccounts = [
    ('farmer@demo.in', 'Farmer', 'Ravi Menon · Thrissur', Icons.agriculture_rounded),
    ('officer@demo.in', 'Krishi Bhavan Officer', 'Publish stories & notices', Icons.account_balance_outlined),
    ('vendor@demo.in', 'Seed / Agri Vendor', 'Seeds & rentals', Icons.grass_outlined),
    ('mentor@demo.in', 'Veteran Mentor', '1-on-1 guidance & forum Q&A', Icons.school_outlined),
    ('buyer@demo.in', 'Consumer / Buyer', 'Marketplace & escrow orders', Icons.shopping_bag_outlined),
    ('dev@demo.in', 'Developer / Admin', 'Control panel & UI settings', Icons.code_rounded),
  ];

  return showDialog(
    context: context,
    builder: (ctx) {
      final emailCtrl = TextEditingController();
      final pwCtrl = TextEditingController();
      bool busy = false;
      return StatefulBuilder(
        builder: (ctx, setLocal) {
          final app = ctx.read<AppState>();
          return AlertDialog(
            backgroundColor: RootColors.card,
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            title: const Text('Switch Role / Sign In',
                style: TextStyle(fontWeight: FontWeight.w800)),
            content: SizedBox(
              width: 440,
              child: SingleChildScrollView(
                child: Column(
                  mainAxisSize: MainAxisSize.min,
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Tap any demo role (password: demo1234) or sign in below.',
                      style: TextStyle(color: RootColors.muted, fontSize: 13),
                    ),
                    const SizedBox(height: 12),
                    ...demoAccounts.map(
                      (a) => Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: OutlinedButton(
                          style: OutlinedButton.styleFrom(
                            alignment: Alignment.centerLeft,
                            padding: const EdgeInsets.symmetric(
                                horizontal: 12, vertical: 10),
                          ),
                          onPressed: busy
                              ? null
                              : () async {
                                  setLocal(() => busy = true);
                                  try {
                                    await app.login(a.$1, 'demo1234');
                                    if (ctx.mounted) {
                                      Navigator.of(ctx).pop();
                                      _snack(context, 'Signed in as ${a.$2}');
                                    }
                                  } catch (e) {
                                    setLocal(() => busy = false);
                                    if (ctx.mounted) {
                                      _snack(ctx, '$e', error: true);
                                    }
                                  }
                                },
                          child: Row(
                            children: [
                              Container(
                                width: 34,
                                height: 34,
                                decoration: BoxDecoration(
                                  color: RootColors.card,
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: Icon(a.$4, size: 18, color: RootColors.green),
                              ),
                              const SizedBox(width: 10),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(a.$2,
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w700,
                                            color: RootColors.ink)),
                                    Text(a.$3,
                                        style: const TextStyle(
                                            fontSize: 11.5,
                                            color: RootColors.muted)),
                                  ],
                                ),
                              ),
                              const Icon(Icons.chevron_right_rounded,
                                  size: 18, color: RootColors.faint),
                            ],
                          ),
                        ),
                      ),
                    ),
                    const Divider(height: 24),
                    TextField(
                      controller: emailCtrl,
                      decoration: const InputDecoration(labelText: 'Email'),
                      keyboardType: TextInputType.emailAddress,
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: pwCtrl,
                      obscureText: true,
                      decoration: const InputDecoration(labelText: 'Password'),
                    ),
                    const SizedBox(height: 12),
                    ElevatedButton(
                      onPressed: busy
                          ? null
                          : () async {
                              setLocal(() => busy = true);
                              try {
                                await app.login(
                                    emailCtrl.text.trim(), pwCtrl.text);
                                if (ctx.mounted) {
                                  Navigator.of(ctx).pop();
                                  _snack(context, 'Welcome back!');
                                }
                              } catch (e) {
                                setLocal(() => busy = false);
                                if (ctx.mounted) _snack(ctx, '$e', error: true);
                              }
                            },
                      child: const Text('Sign In'),
                    ),
                    TextButton(
                      onPressed: busy
                          ? null
                          : () async {
                              final email = emailCtrl.text.trim();
                              if (email.isEmpty) {
                                _snack(ctx, 'Enter your email first', error: true);
                                return;
                              }
                              setLocal(() => busy = true);
                              try {
                                await app.forgotPassword(email);
                                setLocal(() => busy = false);
                                if (ctx.mounted) {
                                  _snack(ctx, 'Password reset email sent!');
                                }
                              } catch (e) {
                                setLocal(() => busy = false);
                                if (ctx.mounted) _snack(ctx, '$e', error: true);
                              }
                            },
                      child: const Text('Forgot Password?'),
                    ),
                  ],
                ),
              ),
            ),
            actions: [
              if (app.isLoggedIn)
                TextButton(
                  onPressed: () {
                    app.logout();
                    Navigator.of(ctx).pop();
                  },
                  child: const Text('Sign out',
                      style: TextStyle(color: RootColors.red)),
                ),
              TextButton(
                onPressed: () => Navigator.of(ctx).pop(),
                child: const Text('Close'),
              ),
            ],
          );
        },
      );
    },
  );
}

Future<void> showCreatePostDialog(BuildContext context) {
  final app = context.read<AppState>();
  if (!app.canPostFeed) {
    _snack(context, 'Sign in as a Farmer, Vendor, Mentor, or Officer to post');
    return showSwitchRoleDialog(context);
  }
  final textCtrl = TextEditingController();
  final ytCtrl = TextEditingController();
  final tagsCtrl = TextEditingController();
  String postType = app.isOfficer ? 'official' : 'update';
  bool pinned = app.isOfficer;
  bool busy = false;

  return showDialog(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setLocal) {
        final previewId = parseYouTubeId(ytCtrl.text);
        final types = [
          if (app.isOfficer) ('official', 'Krishi Bhavan'),
          ('update', 'Update'),
          ('seed', 'Seed Poster'),
          ('method', 'Method'),
        ];
        return AlertDialog(
          backgroundColor: RootColors.card,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: const Text('Create Post',
              style: TextStyle(fontWeight: FontWeight.w800)),
          content: SizedBox(
            width: 480,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: types
                        .map((t) => ChoiceChip(
                              label: Text(t.$2),
                              selected: postType == t.$1,
                              selectedColor: RootColors.green,
                              labelStyle: TextStyle(
                                color: postType == t.$1
                                    ? Colors.white
                                    : RootColors.muted,
                                fontWeight: FontWeight.w600,
                              ),
                              onSelected: (_) =>
                                  setLocal(() => postType = t.$1),
                            ))
                        .toList(),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: textCtrl,
                    minLines: 3,
                    maxLines: 5,
                    decoration: const InputDecoration(
                      hintText:
                          'Share a harvest update, seed poster, or farming tip…',
                    ),
                  ),
                  const SizedBox(height: 12),
                  TextField(
                    controller: ytCtrl,
                    onChanged: (_) => setLocal(() {}),
                    decoration: const InputDecoration(
                      labelText: 'YouTube Video URL (optional)',
                      hintText: 'watch?v=..., youtu.be/..., or shorts/...',
                    ),
                  ),
                  if (previewId != null) ...[
                    const SizedBox(height: 10),
                    YouTubeVideoCard(url: ytCtrl.text, title: 'Preview'),
                  ] else if (ytCtrl.text.trim().isNotEmpty) ...[
                    const SizedBox(height: 6),
                    const Text(
                      'Enter a valid YouTube link.',
                      style: TextStyle(color: RootColors.red, fontSize: 12),
                    ),
                  ],
                  const SizedBox(height: 12),
                  TextField(
                    controller: tagsCtrl,
                    decoration: const InputDecoration(
                      labelText: 'Tags (comma separated)',
                      hintText: 'e.g. paddy, organic, subsidy',
                    ),
                  ),
                  if (app.isOfficer)
                    CheckboxListTile(
                      value: pinned,
                      contentPadding: EdgeInsets.zero,
                      title: const Text('Pin official update to top of Feed'),
                      activeColor: RootColors.green,
                      onChanged: (v) => setLocal(() => pinned = v ?? false),
                    ),
                ],
              ),
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: busy
                  ? null
                  : () async {
                      setLocal(() => busy = true);
                      try {
                        await app.createPost(
                          type: postType,
                          text: textCtrl.text.trim(),
                          youtubeUrl: ytCtrl.text.trim(),
                          tags: tagsCtrl.text.trim(),
                          pinned: pinned,
                        );
                        if (ctx.mounted) {
                          Navigator.of(ctx).pop();
                          _snack(context, 'Posted to Feed!');
                        }
                      } catch (e) {
                        setLocal(() => busy = false);
                        if (ctx.mounted) _snack(ctx, '$e', error: true);
                      }
                    },
              child: const Text('Share Post'),
            ),
          ],
        );
      },
    ),
  );
}

Future<void> showAddFeaturedVideoDialog(BuildContext context) {
  final titleCtrl = TextEditingController();
  final topicCtrl = TextEditingController(text: 'SRI Paddy');
  final chanCtrl = TextEditingController();
  final urlCtrl = TextEditingController();
  bool busy = false;

  return showDialog(
    context: context,
    builder: (ctx) => StatefulBuilder(
      builder: (ctx, setLocal) {
        final app = ctx.read<AppState>();
        return AlertDialog(
          backgroundColor: RootColors.card,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: const Text('Add Featured Agriculture Video',
              style: TextStyle(fontWeight: FontWeight.w800)),
          content: SizedBox(
            width: 440,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(labelText: 'Video title'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: topicCtrl,
                  decoration: const InputDecoration(labelText: 'Topic'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: chanCtrl,
                  decoration:
                      const InputDecoration(labelText: 'Channel (optional)'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: urlCtrl,
                  decoration: const InputDecoration(
                    labelText: 'YouTube Video URL',
                    hintText: 'https://www.youtube.com/watch?v=...',
                  ),
                ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Cancel'),
            ),
            ElevatedButton(
              onPressed: busy
                  ? null
                  : () async {
                      setLocal(() => busy = true);
                      try {
                        await app.addFeaturedVideo(
                          title: titleCtrl.text.trim(),
                          topic: topicCtrl.text.trim(),
                          channel: chanCtrl.text.trim(),
                          youtubeUrl: urlCtrl.text.trim(),
                        );
                        if (ctx.mounted) {
                          Navigator.of(ctx).pop();
                          _snack(context, 'Featured video saved');
                        }
                      } catch (e) {
                        setLocal(() => busy = false);
                        if (ctx.mounted) _snack(ctx, '$e', error: true);
                      }
                    },
              child: const Text('Save Video'),
            ),
          ],
        );
      },
    ),
  );
}

Future<void> showCommentsSheet(BuildContext context, Map<String, dynamic> post) {
  final app = context.read<AppState>();
  final ctrl = TextEditingController();
  return showDialog(
    context: context,
    builder: (ctx) => FutureBuilder<dynamic>(
      future: app.api.get('/posts/${post['id']}'),
      builder: (ctx, snap) {
        final full = snap.data is Map
            ? Map<String, dynamic>.from(snap.data as Map)
            : post;
        final comments = (full['comments'] as List? ?? [])
            .map((e) => Map<String, dynamic>.from(e as Map))
            .toList();
        return AlertDialog(
          backgroundColor: RootColors.card,
          shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
          title: const Text('Comments',
              style: TextStyle(fontWeight: FontWeight.w800)),
          content: SizedBox(
            width: 440,
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                if (comments.isEmpty)
                  const Text('No comments yet.',
                      style: TextStyle(color: RootColors.muted))
                else
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxHeight: 280),
                    child: ListView.separated(
                      shrinkWrap: true,
                      itemCount: comments.length,
                      separatorBuilder: (_, _) => const SizedBox(height: 10),
                      itemBuilder: (_, i) {
                        final c = comments[i];
                        final a = c['author'] as Map? ?? {};
                        return Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            CircleAvatar(
                              radius: 14,
                              backgroundColor: RootColors.green,
                              child: Text(
                                avatarInitial('${a['name'] ?? '?'}'),
                                style: const TextStyle(
                                    color: Colors.white,
                                    fontSize: 11,
                                    fontWeight: FontWeight.w700),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text('${a['name'] ?? 'Member'}',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w700,
                                          fontSize: 12.5)),
                                  Text('${c['text'] ?? ''}'),
                                ],
                              ),
                            ),
                          ],
                        );
                      },
                    ),
                  ),
                const SizedBox(height: 14),
                if (app.isLoggedIn)
                  Row(
                    children: [
                      Expanded(
                        child: TextField(
                          controller: ctrl,
                          decoration: const InputDecoration(
                            hintText: 'Add a comment…',
                          ),
                        ),
                      ),
                      const SizedBox(width: 8),
                      IconButton.filled(
                        style: IconButton.styleFrom(
                          backgroundColor: RootColors.green,
                          foregroundColor: Colors.white,
                        ),
                        onPressed: () async {
                          final text = ctrl.text.trim();
                          if (text.isEmpty) return;
                          await app.api.post('/posts/${post['id']}/comments',
                              {'text': text});
                          await app.loadFeed();
                          if (ctx.mounted) Navigator.of(ctx).pop();
                        },
                        icon: const Icon(Icons.send_rounded, size: 18),
                      ),
                    ],
                  )
                else
                  OutlinedButton(
                    onPressed: () {
                      Navigator.of(ctx).pop();
                      showSwitchRoleDialog(context);
                    },
                    child: const Text('Sign in to comment'),
                  ),
              ],
            ),
          ),
          actions: [
            TextButton(
              onPressed: () => Navigator.of(ctx).pop(),
              child: const Text('Close'),
            ),
          ],
        );
      },
    ),
  );
}
