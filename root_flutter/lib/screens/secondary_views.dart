import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config.dart';
import '../features/admin/admin_panel_screen.dart';
import '../features/authentication/auth_screen.dart';
import '../features/community/chat_screen.dart';
import '../features/community/forum_screen.dart';
import '../features/community/seeds_screen.dart';
import '../features/hub/hub_screen.dart';
import '../features/krishi_bhavan/farmers_screen.dart';
import '../features/ledger/ledger_screen.dart';
import '../features/marketplace/farmland_screen.dart';
import '../features/marketplace/product_detail_screen.dart';
import '../features/notifications/notifications_screen.dart';
import '../features/orders/orders_screen.dart';
import '../features/profile/edit_profile_sheet.dart';
import '../state/app_state.dart';
import '../utils/youtube.dart';
import '../widgets/feed_modals.dart';
import '../widgets/stories_bar.dart';
import '../widgets/youtube_card.dart';

class MarketplaceView extends StatefulWidget {
  const MarketplaceView({super.key});

  @override
  State<MarketplaceView> createState() => _MarketplaceViewState();
}

class _MarketplaceViewState extends State<MarketplaceView> {
  String _cat = '';
  final _cats = const ['', 'Fruits', 'Vegetables', 'Grains', 'Seeds', 'Agri-Rentals'];

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Container(
          padding: const EdgeInsets.all(20),
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(22),
            gradient: const LinearGradient(
              colors: [RootColors.green, RootColors.greenLeaf],
            ),
          ),
          child: const Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                'Direct-to-Farmer Marketplace',
                style: TextStyle(
                    color: Colors.white,
                    fontSize: 22,
                    fontWeight: FontWeight.w800),
              ),
              SizedBox(height: 6),
              Text(
                'Fresh produce, certified seeds, and agri-rentals with transparent escrow.',
                style: TextStyle(color: Colors.white70, fontSize: 13.5),
              ),
            ],
          ),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const FarmlandScreen()),
              ),
              icon: const Icon(Icons.landscape_outlined, size: 16),
              label: const Text('Farmland / Lease'),
            ),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const OrdersScreen()),
              ),
              icon: const Icon(Icons.inventory_2_outlined, size: 16),
              label: const Text('My Orders'),
            ),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const HubScreen()),
              ),
              icon: const Icon(Icons.storefront_outlined, size: 16),
              label: const Text('Seller & Work Hub'),
            ),
          ],
        ),
        const SizedBox(height: 14),
        SizedBox(
          height: 38,
          child: ListView.separated(
            scrollDirection: Axis.horizontal,
            itemCount: _cats.length,
            separatorBuilder: (_, _) => const SizedBox(width: 8),
            itemBuilder: (_, i) {
              final c = _cats[i];
              final sel = _cat == c;
              return ChoiceChip(
                label: Text(c.isEmpty ? 'All' : c),
                selected: sel,
                selectedColor: RootColors.ink,
                labelStyle: TextStyle(
                  color: sel ? Colors.white : RootColors.muted,
                  fontWeight: FontWeight.w600,
                ),
                onSelected: (_) {
                  setState(() => _cat = c);
                  app.loadProducts(category: c);
                },
              );
            },
          ),
        ),
        const SizedBox(height: 14),
        if (app.products.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(28),
              child: Center(child: Text('No marketplace listings match yet.')),
            ),
          )
        else
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 260,
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              childAspectRatio: 0.86,
            ),
            itemCount: app.products.length,
            itemBuilder: (_, i) {
              final p = app.products[i];
              final photos = List<String>.from(p['photos'] ?? const []);
              return InkWell(
                borderRadius: BorderRadius.circular(18),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(
                    builder: (_) => ProductDetailScreen(product: p),
                  ),
                ),
                child: Card(
                  clipBehavior: Clip.antiAlias,
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      Expanded(
                        child: Container(
                          color: RootColors.soft,
                          child: photos.isNotEmpty
                              ? Image.network(
                                  resolveMediaUrl(apiBaseUrl, photos.first),
                                  fit: BoxFit.cover,
                                  errorBuilder: (_, _, _) => const Icon(
                                      Icons.eco_outlined,
                                      size: 40,
                                      color: RootColors.green),
                                )
                              : const Icon(Icons.shopping_basket_outlined,
                                  size: 42, color: RootColors.green),
                        ),
                      ),
                      Padding(
                        padding: const EdgeInsets.all(10),
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              '${p['name'] ?? ''}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontWeight: FontWeight.w700, fontSize: 14),
                            ),
                            Text(
                              '${p['farmName'] ?? p['farmerName'] ?? ''} · ${p['district'] ?? ''}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontSize: 11.5, color: RootColors.muted),
                            ),
                            const SizedBox(height: 4),
                            Text(
                              '${app.moneySymbol} ${p['price']} / ${p['unit']}',
                              style: const TextStyle(
                                  fontWeight: FontWeight.w800,
                                  color: RootColors.greenDark),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              );
            },
          ),
      ],
    );
  }
}

class CommunityView extends StatefulWidget {
  const CommunityView({super.key});
  @override
  State<CommunityView> createState() => _CommunityViewState();
}

class _CommunityViewState extends State<CommunityView> {
  int _tab = 0; // 0=forum, 1=mentors, 2=nearby
  List<Map<String, dynamic>> _forum = [];
  List<Map<String, dynamic>> _mentors = [];
  List<Map<String, dynamic>> _directory = [];

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final app = context.read<AppState>();
    try {
      final f = await app.api.get('/forum') as List;
      final m = await app.api.get('/mentors') as List;
      final d = await app.api.get('/directory') as List;
      if (mounted) {
        setState(() {
          _forum = f.map((e) => Map<String, dynamic>.from(e as Map)).toList();
          _mentors = m.map((e) => Map<String, dynamic>.from(e as Map)).toList();
          _directory = d.map((e) => Map<String, dynamic>.from(e as Map)).toList();
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final items = _tab == 0 ? _forum : _tab == 1 ? _mentors : _directory;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('Community & Forum',
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
        const SizedBox(height: 4),
        const Text(
          'Q&A, district forums, veteran mentors, and nearby farmers.',
          style: TextStyle(color: RootColors.muted),
        ),
        const SizedBox(height: 12),
        Wrap(
          spacing: 8,
          runSpacing: 8,
          children: [
            ElevatedButton.icon(
              onPressed: () async {
                final created = await showNewForumTopicSheet(context);
                if (created) await _load();
              },
              icon: const Icon(Icons.add_comment_outlined, size: 16),
              label: const Text('Ask Question'),
            ),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const CommunityChatHubScreen()),
              ),
              icon: const Icon(Icons.chat_outlined, size: 16),
              label: const Text('Chats & Groups'),
            ),
            OutlinedButton.icon(
              onPressed: () => Navigator.of(context).push(
                MaterialPageRoute(builder: (_) => const SeedsScreen()),
              ),
              icon: const Icon(Icons.grass_outlined, size: 16),
              label: const Text('Seed Exchange'),
            ),
          ],
        ),
        const SizedBox(height: 14),
        SegmentedButton<int>(
          segments: const [
            ButtonSegment(value: 0, label: Text('Forum Q&A')),
            ButtonSegment(value: 1, label: Text('Mentors')),
            ButtonSegment(value: 2, label: Text('Nearby')),
          ],
          selected: {_tab},
          onSelectionChanged: (s) => setState(() => _tab = s.first),
        ),
        const SizedBox(height: 14),
        if (items.isEmpty)
          const Card(
            child: Padding(
              padding: EdgeInsets.all(24),
              child: Center(child: Text('No entries found yet.')),
            ),
          )
        else
          ...items.map((item) => Padding(
                padding: const EdgeInsets.only(bottom: 10),
                child: Card(
                  child: Padding(
                    padding: const EdgeInsets.all(14),
                    child: _tab == 0
                        ? InkWell(
                            onTap: () => Navigator.of(context).push(
                              MaterialPageRoute(
                                builder: (_) => ForumDetailScreen(
                                    topicId: '${item['id']}'),
                              ),
                            ),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('${item['title'] ?? ''}',
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 15)),
                                const SizedBox(height: 4),
                                Text('${item['body'] ?? ''}',
                                    maxLines: 3,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                        color: RootColors.muted, fontSize: 13)),
                                const SizedBox(height: 6),
                                Text(
                                  '${item['district'] ?? ''} · ${item['replyCount'] ?? 0} replies',
                                  style: const TextStyle(
                                      fontSize: 11.5, color: RootColors.faint),
                                ),
                              ],
                            ),
                          )
                        : Row(
                            children: [
                              CircleAvatar(
                                backgroundColor: RootColors.green,
                                child: Text(
                                  avatarInitial('${item['name'] ?? '?'}'),
                                  style: const TextStyle(
                                      color: Colors.white,
                                      fontWeight: FontWeight.w800),
                                ),
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text('${item['name'] ?? ''}',
                                        style: const TextStyle(
                                            fontWeight: FontWeight.w700)),
                                    Text(
                                      '${roleLabel('${item['role'] ?? ''}')} · ${item['subDistrict'] ?? ''} ${item['district'] ?? ''}',
                                      style: const TextStyle(
                                          fontSize: 12,
                                          color: RootColors.muted),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                  ),
                ),
              )),
      ],
    );
  }
}

class LearnHubView extends StatelessWidget {
  const LearnHubView({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final canAdd = app.isOfficer || app.isDeveloper;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          children: [
            const Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('Learn Hub',
                      style:
                          TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
                  Text(
                    'Curated agriculture videos, high-yield & native seed guides.',
                    style: TextStyle(color: RootColors.muted, fontSize: 13),
                  ),
                ],
              ),
            ),
            if (canAdd)
              OutlinedButton.icon(
                onPressed: () => showAddFeaturedVideoDialog(context),
                icon: const Icon(Icons.add_rounded, size: 18),
                label: const Text('Add Video'),
              ),
          ],
        ),
        const SizedBox(height: 16),
        if (app.featuredVideos.isNotEmpty) ...[
          const Text('Curated Agriculture Videos',
              style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
          const SizedBox(height: 10),
          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithMaxCrossAxisExtent(
              maxCrossAxisExtent: 420,
              mainAxisSpacing: 12,
              crossAxisSpacing: 12,
              mainAxisExtent: 295,
            ),
            itemCount: app.featuredVideos.length,
            itemBuilder: (_, i) {
              final v = app.featuredVideos[i];
              return Card(
                clipBehavior: Clip.antiAlias,
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    YouTubeVideoCard(
                      url: '${v['youtubeUrl'] ?? ''}',
                      title: '${v['title'] ?? ''}',
                      borderless: true,
                    ),
                    Padding(
                      padding: const EdgeInsets.all(10),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            '${v['topic'] ?? 'Agriculture'}${'${v['channel'] ?? ''}'.isNotEmpty ? ' · ${v['channel']}' : ''}',
                            style: const TextStyle(
                              fontSize: 11,
                              fontWeight: FontWeight.w700,
                              color: RootColors.green,
                            ),
                          ),
                          const SizedBox(height: 2),
                          Text(
                            '${v['title'] ?? ''}',
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                                fontWeight: FontWeight.w700, fontSize: 13.5),
                          ),
                        ],
                      ),
                    ),
                  ],
                ),
              );
            },
          ),
          const SizedBox(height: 20),
        ],
        const Text('Seed Varieties & Planting Guides',
            style: TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
        const SizedBox(height: 10),
        ...app.knowledge.map((k) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Card(
                child: ListTile(
                  leading: Container(
                    width: 44,
                    height: 44,
                    decoration: BoxDecoration(
                      color: k['type'] == 'seed'
                          ? RootColors.amberSoft
                          : RootColors.blueSoft,
                      borderRadius: BorderRadius.circular(12),
                    ),
                    child: Icon(
                      k['type'] == 'seed'
                          ? Icons.grass_outlined
                          : Icons.tune_rounded,
                      color: k['type'] == 'seed'
                          ? RootColors.amber
                          : RootColors.blue,
                    ),
                  ),
                  title: Text('${k['title'] ?? ''}',
                      style: const TextStyle(fontWeight: FontWeight.w700)),
                  subtitle: Text('${k['crop'] ?? ''} · ${k['summary'] ?? ''}',
                      maxLines: 2, overflow: TextOverflow.ellipsis),
                  trailing: const Icon(Icons.chevron_right_rounded),
                  onTap: () => _openArticle(context, app, '${k['id']}'),
                ),
              ),
            )),
      ],
    );
  }

  void _openArticle(BuildContext context, AppState app, String id) {
    showDialog(
      context: context,
      builder: (ctx) => FutureBuilder<dynamic>(
        future: app.api.get('/knowledge/$id'),
        builder: (ctx, snap) {
          if (!snap.hasData) {
            return const Center(child: CircularProgressIndicator());
          }
          final a = Map<String, dynamic>.from(snap.data as Map);
          final vid = '${a['youtubeUrl'] ?? a['videoUrl'] ?? ''}';
          final steps = List<String>.from(a['steps'] ?? const []);
          return AlertDialog(
            backgroundColor: RootColors.card,
            shape:
                RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
            title: Text('${a['title'] ?? ''}',
                style: const TextStyle(fontWeight: FontWeight.w800)),
            content: SizedBox(
              width: 520,
              child: SingleChildScrollView(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text('${a['summary'] ?? ''}',
                        style: const TextStyle(color: RootColors.muted)),
                    if (vid.isNotEmpty) ...[
                      const SizedBox(height: 12),
                      YouTubeVideoCard(url: vid, title: '${a['title'] ?? ''}'),
                    ],
                    if (steps.isNotEmpty) ...[
                      const SizedBox(height: 14),
                      const Text('Step-by-step guide',
                          style: TextStyle(fontWeight: FontWeight.w800)),
                      const SizedBox(height: 6),
                      ...steps.asMap().entries.map((e) => Padding(
                            padding: const EdgeInsets.only(bottom: 6),
                            child: Text('${e.key + 1}. ${e.value}'),
                          )),
                    ],
                  ],
                ),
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
}

class OfficerDashboardView extends StatefulWidget {
  const OfficerDashboardView({super.key});
  @override
  State<OfficerDashboardView> createState() => _OfficerDashboardViewState();
}

class _OfficerDashboardViewState extends State<OfficerDashboardView> {
  Map<String, dynamic>? _stats;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final app = context.read<AppState>();
    if (!app.isOfficer) return;
    try {
      final s = Map<String, dynamic>.from(await app.api.get('/officer/stats') as Map);
      if (mounted) setState(() => _stats = s);
    } catch (_) {}
  }

  void _publishDialog(BuildContext context) {
    final titleCtrl = TextEditingController();
    final bodyCtrl = TextEditingController();
    final deadlineCtrl = TextEditingController();
    String type = 'scheme';
    bool allDist = false;
    bool toFeed = true;
    showDialog(
      context: context,
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => AlertDialog(
          backgroundColor: RootColors.card,
          title: const Text('Publish Story / Notice'),
          content: SizedBox(
            width: 440,
            child: SingleChildScrollView(
              child: Column(
                mainAxisSize: MainAxisSize.min,
                children: [
                  DropdownButtonFormField<String>(
                    initialValue: type,
                    items: const [
                      DropdownMenuItem(value: 'scheme', child: Text('Scheme')),
                      DropdownMenuItem(value: 'alert', child: Text('Alert')),
                      DropdownMenuItem(value: 'update', child: Text('Update')),
                    ],
                    onChanged: (v) => setLocal(() => type = v ?? 'scheme'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: titleCtrl,
                    decoration: const InputDecoration(labelText: 'Title'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: bodyCtrl,
                    minLines: 3,
                    maxLines: 5,
                    decoration: const InputDecoration(labelText: 'Message'),
                  ),
                  const SizedBox(height: 10),
                  TextField(
                    controller: deadlineCtrl,
                    decoration: const InputDecoration(
                        labelText: 'Apply by (YYYY-MM-DD, optional)'),
                  ),
                  CheckboxListTile(
                    value: toFeed,
                    title: const Text('Publish to Feeds'),
                    onChanged: (v) => setLocal(() => toFeed = v ?? false),
                  ),
                  CheckboxListTile(
                    value: allDist,
                    title: const Text('Statewide (all districts)'),
                    onChanged: (v) => setLocal(() => allDist = v ?? false),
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
              onPressed: () async {
                await context.read<AppState>().publishNotice({
                  'type': type,
                  'title': titleCtrl.text.trim(),
                  'body': bodyCtrl.text.trim(),
                  'deadline': deadlineCtrl.text.trim(),
                  'allDistricts': allDist,
                  'publishToFeed': toFeed,
                  'pinned': true,
                });
                if (ctx.mounted) Navigator.of(ctx).pop();
                _load();
              },
              child: const Text('Publish'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    if (!app.isOfficer) {
      return Center(
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text('Krishi Bhavan Officer Dashboard',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                ElevatedButton(
                  onPressed: () => showSwitchRoleDialog(context),
                  child: const Text('Switch to Officer Role'),
                ),
              ],
            ),
          ),
        ),
      );
    }
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Row(
          children: [
            const Expanded(
              child: Text('Krishi Bhavan Dashboard',
                  style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
            ),
            ElevatedButton.icon(
              onPressed: () => _publishDialog(context),
              icon: const Icon(Icons.add_rounded, size: 18),
              label: const Text('Publish Story'),
            ),
          ],
        ),
        const SizedBox(height: 14),
        if (_stats != null)
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _StatBox('Registered farmers', '${_stats!['farmers']}'),
              _StatBox('Active listings', '${_stats!['activeListings']}'),
              _StatBox('Notices & alerts', '${_stats!['notices']}'),
              _StatBox('Unread outreach', '${_stats!['unreadOutreach'] ?? 0}'),
            ],
          ),
        const SizedBox(height: 14),
        StoriesBar(
          stories: app.stories,
          onOpen: (i) => showStoryViewer(
            context,
            stories: app.stories,
            initialIndex: i,
            onSeen: app.markStorySeen,
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Expanded(
                      child: Text('Featured Agriculture Videos',
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w800)),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => showAddFeaturedVideoDialog(context),
                      icon: const Icon(Icons.add_rounded, size: 16),
                      label: const Text('Add Video'),
                    ),
                  ],
                ),
                const SizedBox(height: 8),
                ...app.featuredVideos.map((v) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text('${v['title']}',
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text('${v['topic']} · ${v['youtubeUrl']}'),
                      trailing: IconButton(
                        icon: const Icon(Icons.delete_outline_rounded,
                            color: RootColors.red),
                        onPressed: () => app.removeFeaturedVideo('${v['id']}'),
                      ),
                    )),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class DeveloperPanelView extends StatefulWidget {
  const DeveloperPanelView({super.key});
  @override
  State<DeveloperPanelView> createState() => _DeveloperPanelViewState();
}

class _DeveloperPanelViewState extends State<DeveloperPanelView> {
  Map<String, dynamic>? _status;
  final _tagCtrl = TextEditingController();
  final _banCtrl = TextEditingController();
  bool _banActive = false;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final app = context.read<AppState>();
    if (!app.isDeveloper) return;
    try {
      final st = Map<String, dynamic>.from(
          await app.api.get('/developer/status') as Map);
      if (mounted) {
        setState(() {
          _status = st;
          _tagCtrl.text = '${st['settings']?['tagline'] ?? ''}';
          _banCtrl.text = '${st['settings']?['bannerText'] ?? ''}';
          _banActive = st['settings']?['bannerActive'] == true;
        });
      }
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    if (!app.isDeveloper) {
      return Center(
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                const Text('Developer Control Panel',
                    style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 10),
                ElevatedButton(
                  onPressed: () => showSwitchRoleDialog(context),
                  child: const Text('Switch to Developer Role'),
                ),
              ],
            ),
          ),
        ),
      );
    }
    final chain = _status?['chain'] as Map? ?? {};
    final pay = _status?['payments'] as Map? ?? {};
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('Developer Control Panel',
            style: TextStyle(fontSize: 24, fontWeight: FontWeight.w800)),
        const SizedBox(height: 12),
        if (_status != null)
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: [
              _StatBox(
                'Payment Mode',
                pay['mode'] == 'razorpay' ? 'Razorpay' : 'Demo Wallet',
              ),
              _StatBox('API Health', 'Healthy'),
              _StatBox('Chain Integrity',
                  chain['valid'] == true ? 'Valid' : 'Broken'),
              _StatBox('Block Height', '#${chain['height'] ?? 0}'),
            ],
          ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Featured UI Settings',
                    style:
                        TextStyle(fontSize: 16, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                TextField(
                  controller: _tagCtrl,
                  decoration: const InputDecoration(labelText: 'App tagline'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: _banCtrl,
                  decoration: const InputDecoration(
                      labelText: 'Featured announcement banner'),
                ),
                CheckboxListTile(
                  value: _banActive,
                  contentPadding: EdgeInsets.zero,
                  title: const Text('Show announcement banner at top of app'),
                  activeColor: RootColors.green,
                  onChanged: (v) => setState(() => _banActive = v ?? false),
                ),
                ElevatedButton(
                  onPressed: () async {
                    await app.saveDeveloperSettings(
                      tagline: _tagCtrl.text.trim(),
                      bannerText: _banCtrl.text.trim(),
                      bannerActive: _banActive,
                      learnVideos: app.learnVideos,
                    );
                    if (context.mounted) {
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(content: Text('Settings saved!')),
                      );
                    }
                  },
                  child: const Text('Save UI Settings'),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 16),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Expanded(
                      child: Text('Featured Agriculture Videos',
                          style: TextStyle(
                              fontSize: 16, fontWeight: FontWeight.w800)),
                    ),
                    OutlinedButton.icon(
                      onPressed: () => showAddFeaturedVideoDialog(context),
                      icon: const Icon(Icons.add_rounded, size: 16),
                      label: const Text('Add Video'),
                    ),
                  ],
                ),
                ...app.featuredVideos.map((v) => ListTile(
                      contentPadding: EdgeInsets.zero,
                      title: Text('${v['title']}',
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text('${v['topic']} · ${v['youtubeUrl']}'),
                      trailing: IconButton(
                        icon: const Icon(Icons.delete_outline_rounded,
                            color: RootColors.red),
                        onPressed: () => app.removeFeaturedVideo('${v['id']}'),
                      ),
                    )),
              ],
            ),
          ),
        ),
      ],
    );
  }
}

class ProfileView extends StatelessWidget {
  const ProfileView({super.key});

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final u = app.user;
    if (u == null) {
      return Center(
        child: Card(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                Image.asset('assets/root-logo.png', height: 68),
                const SizedBox(height: 10),
                const Text('Join root',
                    style: TextStyle(fontSize: 20, fontWeight: FontWeight.w800)),
                const SizedBox(height: 6),
                const Text('Sign in to post updates, buy produce, and follow Krishi Bhavan alerts.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: RootColors.muted)),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const AuthScreen()),
                  ),
                  child: const Text('Sign In / Create Account'),
                ),
              ],
            ),
          ),
        ),
      );
    }
    final crops = List<String>.from(u['crops'] ?? const []);
    final loc = [u['place'], u['subDistrict'], u['district']]
        .where((e) => e != null && '$e'.isNotEmpty)
        .join(', ');
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(18),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 30,
                  backgroundColor: RootColors.green,
                  child: Text(
                    avatarInitial('${u['name']}'),
                    style: const TextStyle(
                        color: Colors.white,
                        fontSize: 24,
                        fontWeight: FontWeight.w800),
                  ),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text('${u['name']}',
                          style: const TextStyle(
                              fontSize: 18, fontWeight: FontWeight.w800)),
                      Text('${roleLabel('${u['role']}')} · $loc',
                          style: const TextStyle(
                              color: RootColors.muted, fontSize: 13)),
                      if (crops.isNotEmpty) ...[
                        const SizedBox(height: 6),
                        Wrap(
                          spacing: 6,
                          runSpacing: 4,
                          children: crops
                              .map((c) => Chip(
                                    label: Text(c,
                                        style: const TextStyle(fontSize: 11.5)),
                                    backgroundColor: RootColors.soft,
                                    side: BorderSide.none,
                                    visualDensity: VisualDensity.compact,
                                  ))
                              .toList(),
                        ),
                      ],
                    ],
                  ),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Card(
          child: Column(
            children: [
              ListTile(
                leading: const Icon(Icons.notifications_outlined,
                    color: RootColors.green),
                title: Text(app.strings.t('notifications', 'Notifications')),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const NotificationsScreen()),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.inventory_2_outlined,
                    color: RootColors.green),
                title: Text(app.strings.t('orders', 'My Orders')),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const OrdersScreen()),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.storefront_outlined,
                    color: RootColors.green),
                title: Text(app.strings.t('hub', 'Seller & Work Hub')),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const HubScreen()),
                ),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.edit_outlined, color: RootColors.green),
                title: const Text('Edit Profile & Location'),
                onTap: () => showEditProfileSheet(context),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.bookmark_outline_rounded,
                    color: RootColors.green),
                title: const Text('Saved Posts'),
                onTap: () async {
                  await app.loadSavedPosts();
                  if (!context.mounted) return;
                  showModalBottomSheet(
                    context: context,
                    backgroundColor: RootColors.card,
                    shape: const RoundedRectangleBorder(
                      borderRadius:
                          BorderRadius.vertical(top: Radius.circular(20)),
                    ),
                    builder: (_) => ListView(
                      padding: const EdgeInsets.all(16),
                      children: [
                        const Text('Saved Posts',
                            style: TextStyle(
                                fontSize: 17, fontWeight: FontWeight.w800)),
                        const SizedBox(height: 10),
                        if (app.savedPosts.isEmpty)
                          const Padding(
                            padding: EdgeInsets.all(24),
                            child: Text('No saved posts yet.',
                                textAlign: TextAlign.center,
                                style: TextStyle(color: RootColors.muted)),
                          )
                        else
                          ...app.savedPosts.map((p) => ListTile(
                                title: Text(
                                    '${p['title'] ?? p['text'] ?? 'Post'}',
                                    maxLines: 2,
                                    overflow: TextOverflow.ellipsis),
                                subtitle: Text('${p['authorName'] ?? ''}'),
                              )),
                      ],
                    ),
                  );
                },
              ),
              const Divider(height: 1),
              ListTile(
                leading:
                    const Icon(Icons.translate_rounded, color: RootColors.green),
                title: Text(
                  app.lang == 'ml'
                      ? 'Language: മലയാളം (Switch to English)'
                      : 'Language: English (മലയാളത്തിലേക്ക് മാറ്റുക)',
                ),
                onTap: () => app.setLang(app.lang == 'ml' ? 'en' : 'ml'),
              ),
              if (u['address'] != null && '${u['address']}'.isNotEmpty) ...[
                const Divider(height: 1),
                ListTile(
                  leading: const Icon(Icons.key_outlined, color: RootColors.green),
                  title: const Text('Blockchain Wallet'),
                  subtitle: Text('${u['address']}',
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: const TextStyle(fontSize: 11.5)),
                  onTap: () => showDialog(
                    context: context,
                    builder: (dCtx) => AlertDialog(
                      title: const Text('Blockchain Wallet'),
                      content: SelectableText('${u['address']}'),
                      actions: [
                        TextButton(
                          onPressed: () => Navigator.of(dCtx).pop(),
                          child: const Text('Close'),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.swap_horiz_rounded,
                    color: RootColors.green),
                title: const Text('Switch Role / Account'),
                onTap: () => showSwitchRoleDialog(context),
              ),
              const Divider(height: 1),
              ListTile(
                leading: const Icon(Icons.link_outlined, color: RootColors.green),
                title: Text(app.strings.t('ledger', 'Blockchain Ledger')),
                onTap: () => Navigator.of(context).push(
                  MaterialPageRoute(builder: (_) => const LedgerScreen()),
                ),
              ),
              const Divider(height: 1),
              if (app.isOfficer)
                ListTile(
                  leading: const Icon(Icons.account_balance_outlined,
                      color: RootColors.green),
                  title: const Text('Krishi Bhavan Dashboard'),
                  onTap: () => app.setNav(5),
                ),
              if (app.isOfficer || app.isAdmin)
                ListTile(
                  leading:
                      const Icon(Icons.people_outline, color: RootColors.green),
                  title: const Text('District Farmers'),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(
                        builder: (_) => const OfficerFarmersScreen()),
                  ),
                ),
              if (app.isAdmin)
                ListTile(
                  leading: const Icon(Icons.admin_panel_settings_outlined,
                      color: RootColors.green),
                  title: const Text('Admin Control Panel'),
                  onTap: () => Navigator.of(context).push(
                    MaterialPageRoute(builder: (_) => const AdminPanelScreen()),
                  ),
                ),
              if (app.isAdmin)
                ListTile(
                  leading: const Icon(Icons.code_rounded, color: RootColors.green),
                  title: const Text('Developer UI Settings'),
                  onTap: () => app.setNav(6),
                ),
              ListTile(
                leading: const Icon(Icons.logout_rounded, color: RootColors.red),
                title: Text(app.strings.t('sign_out', 'Sign out'),
                    style: const TextStyle(color: RootColors.red)),
                onTap: app.logout,
              ),
            ],
          ),
        ),
      ],
    );
  }
}

class _StatBox extends StatelessWidget {
  final String label;
  final String value;
  const _StatBox(this.label, this.value);

  @override
  Widget build(BuildContext context) {
    return Container(
      width: 170,
      padding: const EdgeInsets.all(14),
      decoration: BoxDecoration(
        color: RootColors.card,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(color: RootColors.line),
      ),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(label,
              style: const TextStyle(
                  fontSize: 12,
                  color: RootColors.muted,
                  fontWeight: FontWeight.w600)),
          const SizedBox(height: 4),
          Text(value,
              style: const TextStyle(
                  fontSize: 20,
                  fontWeight: FontWeight.w800,
                  color: RootColors.green)),
        ],
      ),
    );
  }
}
