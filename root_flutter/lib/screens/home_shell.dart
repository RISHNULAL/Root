import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../config.dart';
import '../state/app_state.dart';
import '../utils/youtube.dart';
import '../widgets/feed_modals.dart';
import '../widgets/post_card.dart';
import '../widgets/stories_bar.dart';
import '../widgets/youtube_card.dart';
import 'secondary_views.dart';

class HomeShell extends StatefulWidget {
  const HomeShell({super.key});
  @override
  State<HomeShell> createState() => _HomeShellState();
}

class _HomeShellState extends State<HomeShell> {
  final _searchCtrl = TextEditingController();
  bool _mobileSearchOpen = false;

  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (mounted && !context.read<AppState>().isLoggedIn) {
        showSwitchRoleDialog(context);
      }
    });
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Widget _buildActivePage(AppState app) {
    switch (app.navIndex) {
      case 1:
        return const MarketplaceView();
      case 2:
        return const CommunityView();
      case 3:
        return const LearnHubView();
      case 4:
        return const ProfileView();
      case 5:
        return const OfficerDashboardView();
      case 6:
        return const DeveloperPanelView();
      default:
        return _FeedCenterColumn(
          onOpenRoleSwitch: () => showSwitchRoleDialog(context),
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    return LayoutBuilder(
      builder: (context, constraints) {
        final w = constraints.maxWidth;
        final isDesktop = w >= 768;
        final showLabels = w >= 1024;
        final showRightRail = w >= 1180 && app.navIndex == 0;

        if (!isDesktop) {
          return _buildMobile(context, app);
        }

        return Scaffold(
          backgroundColor: RootColors.bg,
          body: Column(
            children: [
              if (app.bannerActive && app.bannerText.isNotEmpty)
                Container(
                  width: double.infinity,
                  color: RootColors.green,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 16, vertical: 8),
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      const Icon(Icons.campaign_outlined,
                          size: 16, color: Colors.white),
                      const SizedBox(width: 8),
                      Flexible(
                        child: Text(
                          app.bannerText,
                          textAlign: TextAlign.center,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 12.5,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
              Expanded(
                child: Row(
                  children: [
                    _LeftSidebar(
                      app: app,
                      expanded: showLabels,
                      showFooter: !showRightRail,
                      searchCtrl: _searchCtrl,
                    ),
                    Expanded(
                      child: Row(
                        mainAxisAlignment: MainAxisAlignment.center,
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Flexible(
                            child: ConstrainedBox(
                              constraints: BoxConstraints(
                                maxWidth: app.navIndex == 0 ? 640 : 980,
                              ),
                              child: _buildActivePage(app),
                            ),
                          ),
                          if (showRightRail) ...[
                            const SizedBox(width: 28),
                            SizedBox(
                              width: 296,
                              child: _RightRail(app: app),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ],
                ),
              ),
            ],
          ),
        );
      },
    );
  }

  Widget _buildMobile(BuildContext context, AppState app) {
    final tabIdx = app.navIndex <= 4 ? app.navIndex : 4;
    return Scaffold(
      backgroundColor: RootColors.bg,
      appBar: AppBar(
        backgroundColor: RootColors.bg,
        surfaceTintColor: Colors.transparent,
        elevation: 0,
        titleSpacing: 14,
        title: Row(
          children: [
            Container(
              width: 34,
              height: 34,
              decoration: BoxDecoration(
                color: RootColors.bg,
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: RootColors.line),
              ),
              clipBehavior: Clip.antiAlias,
              child: Image.asset('assets/root-logo.png', fit: BoxFit.cover),
            ),
            const SizedBox(width: 8),
            const Text(
              'root',
              style: TextStyle(
                color: RootColors.green,
                fontWeight: FontWeight.w900,
                fontSize: 20,
              ),
            ),
          ],
        ),
        actions: [
          IconButton(
            onPressed: () =>
                setState(() => _mobileSearchOpen = !_mobileSearchOpen),
            icon: const Icon(Icons.search_rounded, color: RootColors.ink),
          ),
          IconButton(
            onPressed: () => showCreatePostDialog(context),
            icon: const Icon(Icons.add_box_outlined, color: RootColors.ink),
          ),
          IconButton(
            onPressed: () => app.setNav(app.isOfficer ? 5 : 4),
            icon: Badge(
              isLabelVisible: app.unreadCount > 0,
              label: Text('${app.unreadCount}'),
              backgroundColor: RootColors.greenLeaf,
              child: const Icon(Icons.notifications_none_rounded,
                  color: RootColors.ink),
            ),
          ),
        ],
        bottom: _mobileSearchOpen
            ? PreferredSize(
                preferredSize: const Size.fromHeight(56),
                child: Padding(
                  padding: const EdgeInsets.fromLTRB(14, 0, 14, 10),
                  child: TextField(
                    controller: _searchCtrl,
                    onChanged: app.setSearch,
                    decoration: InputDecoration(
                      prefixIcon: const Icon(Icons.search_rounded, size: 20),
                      hintText: 'Search feeds, crops…',
                      isDense: true,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(99),
                        borderSide: const BorderSide(color: RootColors.line),
                      ),
                    ),
                  ),
                ),
              )
            : null,
      ),
      body: _buildActivePage(app),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tabIdx,
        backgroundColor: Colors.white,
        indicatorColor: RootColors.soft,
        onDestinationSelected: (i) => app.setNav(i),
        destinations: const [
          NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home_rounded, color: RootColors.green),
            label: 'Home',
          ),
          NavigationDestination(
            icon: Icon(Icons.shopping_bag_outlined),
            selectedIcon:
                Icon(Icons.shopping_bag_rounded, color: RootColors.green),
            label: 'Market',
          ),
          NavigationDestination(
            icon: Icon(Icons.forum_outlined),
            selectedIcon: Icon(Icons.forum_rounded, color: RootColors.green),
            label: 'Community',
          ),
          NavigationDestination(
            icon: Icon(Icons.menu_book_outlined),
            selectedIcon:
                Icon(Icons.menu_book_rounded, color: RootColors.green),
            label: 'Learn',
          ),
          NavigationDestination(
            icon: Icon(Icons.person_outline_rounded),
            selectedIcon: Icon(Icons.person_rounded, color: RootColors.green),
            label: 'Profile',
          ),
        ],
      ),
    );
  }
}

class _LeftSidebar extends StatelessWidget {
  final AppState app;
  final bool expanded;
  final bool showFooter;
  final TextEditingController searchCtrl;

  const _LeftSidebar({
    required this.app,
    required this.expanded,
    required this.showFooter,
    required this.searchCtrl,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      width: expanded ? 244 : 78,
      decoration: const BoxDecoration(
        color: RootColors.card,
        border: Border(right: BorderSide(color: RootColors.line)),
      ),
      padding: EdgeInsets.fromLTRB(
          expanded ? 14 : 10, 18, expanded ? 14 : 10, 14),
      child: Column(
        crossAxisAlignment:
            expanded ? CrossAxisAlignment.stretch : CrossAxisAlignment.center,
        children: [
          InkWell(
            onTap: () => app.setNav(0),
            borderRadius: BorderRadius.circular(12),
            child: Padding(
              padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 4),
              child: Row(
                mainAxisAlignment: expanded
                    ? MainAxisAlignment.start
                    : MainAxisAlignment.center,
                children: [
                  Container(
                    width: 40,
                    height: 40,
                    decoration: BoxDecoration(
                      color: RootColors.bg,
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(color: RootColors.line),
                    ),
                    clipBehavior: Clip.antiAlias,
                    child: Image.asset('assets/root-logo.png', fit: BoxFit.cover),
                  ),
                  if (expanded) ...[
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          const Text(
                            'root',
                            style: TextStyle(
                              color: RootColors.green,
                              fontWeight: FontWeight.w900,
                              fontSize: 20,
                              height: 1.0,
                            ),
                          ),
                          Text(
                            app.tagline,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: RootColors.muted,
                              fontSize: 9,
                              fontWeight: FontWeight.w700,
                              letterSpacing: 0.4,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ],
                ],
              ),
            ),
          ),
          if (expanded) ...[
            const SizedBox(height: 14),
            TextField(
              controller: searchCtrl,
              onChanged: app.setSearch,
              decoration: InputDecoration(
                prefixIcon: const Icon(Icons.search_rounded,
                    size: 18, color: RootColors.faint),
                hintText: 'Search feeds, crops…',
                isDense: true,
                contentPadding:
                    const EdgeInsets.symmetric(horizontal: 12, vertical: 10),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(99),
                  borderSide: const BorderSide(color: RootColors.line),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(99),
                  borderSide: const BorderSide(color: RootColors.line),
                ),
              ),
            ),
          ],
          const SizedBox(height: 12),
          Expanded(
            child: ListView(
              children: [
                _NavTile(
                  icon: Icons.home_rounded,
                  label: 'Home / Feed',
                  active: app.navIndex == 0,
                  expanded: expanded,
                  onTap: () => app.setNav(0),
                ),
                _NavTile(
                  icon: Icons.shopping_bag_outlined,
                  label: 'Marketplace',
                  active: app.navIndex == 1,
                  expanded: expanded,
                  onTap: () => app.setNav(1),
                ),
                _NavTile(
                  icon: Icons.forum_outlined,
                  label: 'Community',
                  active: app.navIndex == 2,
                  expanded: expanded,
                  onTap: () => app.setNav(2),
                ),
                _NavTile(
                  icon: Icons.menu_book_outlined,
                  label: 'Learn Hub',
                  active: app.navIndex == 3,
                  expanded: expanded,
                  onTap: () => app.setNav(3),
                ),
                const SizedBox(height: 6),
                _NavTile(
                  icon: Icons.add_box_outlined,
                  label: 'Create Post',
                  primary: true,
                  expanded: expanded,
                  onTap: () => showCreatePostDialog(context),
                ),
                const SizedBox(height: 6),
                if (app.isOfficer)
                  _NavTile(
                    icon: Icons.account_balance_outlined,
                    label: 'Krishi Bhavan',
                    active: app.navIndex == 5,
                    expanded: expanded,
                    onTap: () => app.setNav(5),
                  ),
                if (app.isDeveloper)
                  _NavTile(
                    icon: Icons.code_rounded,
                    label: 'Developer Panel',
                    active: app.navIndex == 6,
                    expanded: expanded,
                    onTap: () => app.setNav(6),
                  ),
                _NavTile(
                  icon: Icons.person_outline_rounded,
                  label: 'Profile',
                  active: app.navIndex == 4,
                  expanded: expanded,
                  onTap: () => app.setNav(4),
                ),
              ],
            ),
          ),
          if (showFooter) ...[
            const Divider(),
            OutlinedButton.icon(
              onPressed: () => showSwitchRoleDialog(context),
              icon: const Icon(Icons.swap_horiz_rounded, size: 18),
              label: Text(expanded ? 'Switch Role' : ''),
            ),
          ],
        ],
      ),
    );
  }
}

class _NavTile extends StatelessWidget {
  final IconData icon;
  final String label;
  final bool active;
  final bool primary;
  final bool expanded;
  final VoidCallback onTap;

  const _NavTile({
    required this.icon,
    required this.label,
    required this.expanded,
    required this.onTap,
    this.active = false,
    this.primary = false,
  });

  @override
  Widget build(BuildContext context) {
    final bg = primary
        ? RootColors.green
        : active
            ? RootColors.soft
            : Colors.transparent;
    final fg = primary
        ? Colors.white
        : active
            ? RootColors.green
            : RootColors.ink;
    return Padding(
      padding: const EdgeInsets.only(bottom: 4),
      child: Material(
        color: bg,
        borderRadius: BorderRadius.circular(12),
        child: InkWell(
          borderRadius: BorderRadius.circular(12),
          onTap: onTap,
          child: Padding(
            padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 11),
            child: Row(
              mainAxisAlignment: expanded
                  ? MainAxisAlignment.start
                  : MainAxisAlignment.center,
              children: [
                Icon(icon, color: fg, size: 22),
                if (expanded) ...[
                  const SizedBox(width: 12),
                  Expanded(
                    child: Text(
                      label,
                      style: TextStyle(
                        color: fg,
                        fontWeight: active || primary
                            ? FontWeight.w700
                            : FontWeight.w500,
                        fontSize: 14,
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _FeedCenterColumn extends StatelessWidget {
  final VoidCallback onOpenRoleSwitch;
  const _FeedCenterColumn({required this.onOpenRoleSwitch});

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    return RefreshIndicator(
      color: RootColors.green,
      onRefresh: app.loadAll,
      child: ListView(
        padding: const EdgeInsets.fromLTRB(14, 16, 14, 32),
        children: [
          StoriesBar(
            stories: app.stories,
            onOpen: (idx) => showStoryViewer(
              context,
              stories: app.stories,
              initialIndex: idx,
              onSeen: app.markStorySeen,
            ),
            onSeeAll: app.isLoggedIn ? () => app.setNav(app.isOfficer ? 5 : 4) : null,
            onAddStory: app.isOfficer ? () => app.setNav(5) : null,
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: app.selectedDistrict,
                  isExpanded: true,
                  decoration: const InputDecoration(isDense: true),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('All districts')),
                    ...app.districts.map((d) =>
                        DropdownMenuItem(value: d, child: Text(d))),
                  ],
                  onChanged: (v) => app.setDistrict(v ?? ''),
                ),
              ),
              const SizedBox(width: 10),
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: app.selectedSubDistrict,
                  isExpanded: true,
                  decoration: const InputDecoration(isDense: true),
                  items: [
                    const DropdownMenuItem(
                        value: '', child: Text('All sub-districts')),
                    ...app.subDistricts.map((s) =>
                        DropdownMenuItem(value: s, child: Text(s))),
                  ],
                  onChanged: (v) => app.setSubDistrict(v ?? ''),
                ),
              ),
            ],
          ),
          const SizedBox(height: 10),
          Wrap(
            spacing: 8,
            runSpacing: 6,
            children: [
              _CatChip(
                label: 'All',
                active: app.feedType.isEmpty && !app.savedOnly,
                onTap: () => app.setFeedCategory(),
              ),
              _CatChip(
                label: 'Krishi Bhavan',
                active: app.feedType == 'official',
                onTap: () => app.setFeedCategory(type: 'official'),
              ),
              _CatChip(
                label: 'Crop Updates',
                active: app.feedType == 'update',
                onTap: () => app.setFeedCategory(type: 'update'),
              ),
              _CatChip(
                label: 'Seed Posters',
                active: app.feedType == 'seed',
                onTap: () => app.setFeedCategory(type: 'seed'),
              ),
              _CatChip(
                label: 'Methods',
                active: app.feedType == 'method',
                onTap: () => app.setFeedCategory(type: 'method'),
              ),
              if (app.isLoggedIn)
                _CatChip(
                  label: 'Saved',
                  active: app.savedOnly,
                  onTap: () => app.setFeedCategory(saved: true),
                ),
            ],
          ),
          if (app.featuredVideos.isNotEmpty) ...[
            const SizedBox(height: 14),
            Row(
              children: [
                const Expanded(
                  child: Text(
                    'Curated Agriculture Videos',
                    style: TextStyle(fontSize: 15, fontWeight: FontWeight.w800),
                  ),
                ),
                TextButton(
                  onPressed: () => app.setNav(3),
                  child: const Text('See all →',
                      style: TextStyle(color: RootColors.green)),
                ),
              ],
            ),
            SizedBox(
              height: 256,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: app.featuredVideos.length,
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (_, i) {
                  final v = app.featuredVideos[i];
                  return SizedBox(
                    width: 292,
                    child: Card(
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
                            padding: const EdgeInsets.all(8),
                            child: Text(
                              '${v['title'] ?? ''}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 12.5,
                              ),
                            ),
                          ),
                        ],
                      ),
                    ),
                  );
                },
              ),
            ),
          ],
          const SizedBox(height: 14),
          if (app.loadingFeed && app.posts.isEmpty)
            const Padding(
              padding: EdgeInsets.all(32),
              child: Center(
                  child: CircularProgressIndicator(color: RootColors.green)),
            )
          else if (app.error != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(20),
                child: Column(
                  children: [
                    Text(
                      'Could not reach backend at $apiBaseUrl',
                      style: const TextStyle(fontWeight: FontWeight.w700),
                    ),
                    const SizedBox(height: 6),
                    Text(app.error!,
                        style: const TextStyle(
                            color: RootColors.muted, fontSize: 12)),
                    const SizedBox(height: 10),
                    OutlinedButton(
                      onPressed: app.loadAll,
                      child: const Text('Retry'),
                    ),
                  ],
                ),
              ),
            )
          else if (app.posts.isEmpty)
            const Card(
              child: Padding(
                padding: EdgeInsets.all(28),
                child: Center(child: Text('No posts match your filter yet.')),
              ),
            )
          else
            ...app.posts.map(
              (p) => Padding(
                padding: const EdgeInsets.only(bottom: 14),
                child: PostCard(
                  post: p,
                  onLike: () {
                    if (!app.isLoggedIn) return onOpenRoleSwitch();
                    app.toggleLike(p);
                  },
                  onBookmark: () {
                    if (!app.isLoggedIn) return onOpenRoleSwitch();
                    app.toggleBookmark(p);
                  },
                  onComment: () => showCommentsSheet(context, p),
                  onDelete: p['canDelete'] == true
                      ? () => app.deletePost('${p['id']}')
                      : null,
                ),
              ),
            ),
        ],
      ),
    );
  }
}

class _CatChip extends StatelessWidget {
  final String label;
  final bool active;
  final VoidCallback onTap;
  const _CatChip({
    required this.label,
    required this.active,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return ChoiceChip(
      label: Text(label),
      selected: active,
      selectedColor: RootColors.ink,
      backgroundColor: RootColors.card,
      side: BorderSide(color: active ? RootColors.ink : RootColors.line),
      labelStyle: TextStyle(
        color: active ? Colors.white : RootColors.muted,
        fontWeight: FontWeight.w600,
        fontSize: 12.5,
      ),
      onSelected: (_) => onTap(),
    );
  }
}

class _RightRail extends StatelessWidget {
  final AppState app;
  const _RightRail({required this.app});

  @override
  Widget build(BuildContext context) {
    final u = app.user;
    return ListView(
      padding: const EdgeInsets.only(top: 16),
      shrinkWrap: true,
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: u == null
                ? Column(
                    crossAxisAlignment: CrossAxisAlignment.stretch,
                    children: [
                      const Row(
                        children: [
                          CircleAvatar(
                            backgroundColor: RootColors.soft,
                            child: Icon(Icons.eco_outlined,
                                color: RootColors.green),
                          ),
                          SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('Join root',
                                    style:
                                        TextStyle(fontWeight: FontWeight.w800)),
                                Text('Kerala Farmer & Krishi Bhavan Network',
                                    style: TextStyle(
                                        fontSize: 11.5,
                                        color: RootColors.muted)),
                              ],
                            ),
                          ),
                        ],
                      ),
                      const SizedBox(height: 12),
                      Row(
                        children: [
                          Expanded(
                            child: ElevatedButton(
                              onPressed: () => showSwitchRoleDialog(context),
                              child: const Text('Sign in'),
                            ),
                          ),
                          const SizedBox(width: 8),
                          OutlinedButton(
                            onPressed: () => showSwitchRoleDialog(context),
                            child: const Text('Switch Role'),
                          ),
                        ],
                      ),
                    ],
                  )
                : Row(
                    children: [
                      CircleAvatar(
                        backgroundColor: RootColors.green,
                        child: Text(
                          avatarInitial('${u['name']}'),
                          style: const TextStyle(
                              color: Colors.white, fontWeight: FontWeight.w800),
                        ),
                      ),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text('${u['name']}',
                                maxLines: 1,
                                overflow: TextOverflow.ellipsis,
                                style: const TextStyle(
                                    fontWeight: FontWeight.w700)),
                            Text(
                              '${roleLabel('${u['role']}')} · ${u['district'] ?? ''}',
                              maxLines: 1,
                              overflow: TextOverflow.ellipsis,
                              style: const TextStyle(
                                  fontSize: 11.5, color: RootColors.muted),
                            ),
                          ],
                        ),
                      ),
                      TextButton(
                        onPressed: () => showSwitchRoleDialog(context),
                        child: const Text('Switch',
                            style: TextStyle(
                                color: RootColors.green,
                                fontWeight: FontWeight.w700)),
                      ),
                    ],
                  ),
          ),
        ),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  children: [
                    const Text(
                      'Nearby Farmers & Mentors',
                      style: TextStyle(
                        fontSize: 12.5,
                        fontWeight: FontWeight.w700,
                        color: RootColors.muted,
                      ),
                    ),
                    const Spacer(),
                    InkWell(
                      onTap: () => app.setNav(2),
                      child: const Text(
                        'See all',
                        style: TextStyle(
                          fontSize: 12,
                          fontWeight: FontWeight.w700,
                          color: RootColors.green,
                        ),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                if (app.nearbyPeople.isEmpty)
                  const Text('Connect to see nearby farmers.',
                      style: TextStyle(fontSize: 12, color: RootColors.faint))
                else
                  ...app.nearbyPeople.map(
                    (p) => Padding(
                      padding: const EdgeInsets.only(bottom: 10),
                      child: Row(
                        children: [
                          CircleAvatar(
                            radius: 16,
                            backgroundColor: RootColors.green,
                            child: Text(
                              avatarInitial('${p['name']}'),
                              style: const TextStyle(
                                  color: Colors.white,
                                  fontSize: 12,
                                  fontWeight: FontWeight.w700),
                            ),
                          ),
                          const SizedBox(width: 10),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text('${p['name']}',
                                    maxLines: 1,
                                    overflow: TextOverflow.ellipsis,
                                    style: const TextStyle(
                                        fontWeight: FontWeight.w700,
                                        fontSize: 13)),
                                Text(
                                  '${roleLabel('${p['role']}')} · ${p['subDistrict'] ?? p['district'] ?? ''}',
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                  style: const TextStyle(
                                      fontSize: 11, color: RootColors.muted),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 12),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 6),
          child: Text(
            'API: $apiBaseUrl\n© 2026 root · ${app.tagline}',
            style: const TextStyle(
              fontSize: 11,
              color: RootColors.faint,
              height: 1.5,
            ),
          ),
        ),
      ],
    );
  }
}
