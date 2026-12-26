import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../config.dart';
import '../shared/models/story.dart';
import '../utils/youtube.dart';

class StoriesBar extends StatelessWidget {
  final List<StoryItem> stories;
  final void Function(int index) onOpen;
  final VoidCallback? onSeeAll;
  final VoidCallback? onAddStory;

  const StoriesBar({
    super.key,
    required this.stories,
    required this.onOpen,
    this.onSeeAll,
    this.onAddStory,
  });

  Color _innerBg(String type) {
    switch (type) {
      case 'alert':
        return RootColors.redSoft;
      case 'award':
        return const Color(0xFFFDF3D8);
      case 'insurance':
      case 'update':
        return RootColors.blueSoft;
      case 'seed':
        return RootColors.amberSoft;
      default:
        return RootColors.soft;
    }
  }

  Color _innerFg(String type) {
    switch (type) {
      case 'alert':
        return RootColors.red;
      case 'award':
        return const Color(0xFF8A5A00);
      case 'insurance':
      case 'update':
        return RootColors.blue;
      case 'seed':
        return RootColors.amber;
      default:
        return RootColors.green;
    }
  }

  @override
  Widget build(BuildContext context) {
    if (stories.isEmpty && onAddStory == null) return const SizedBox.shrink();
    return Card(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 10),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                const Text(
                  'KRISHI BHAVAN & FARMER MERITS',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w800,
                    letterSpacing: 0.5,
                    color: RootColors.muted,
                  ),
                ),
                const Spacer(),
                if (onSeeAll != null)
                  InkWell(
                    onTap: onSeeAll,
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
            SizedBox(
              height: 92,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: stories.length + (onAddStory != null ? 1 : 0),
                separatorBuilder: (_, _) => const SizedBox(width: 12),
                itemBuilder: (context, idx) {
                  if (onAddStory != null && idx == 0) {
                    return _StoryTile(
                      label: 'Add story',
                      ringGradient: const [RootColors.line, RootColors.line],
                      innerBg: Colors.white,
                      innerChild:
                          const Icon(Icons.add_rounded, color: RootColors.green),
                      seen: true,
                      onTap: onAddStory!,
                    );
                  }
                  final si = onAddStory != null ? idx - 1 : idx;
                  final s = stories[si];
                  return _StoryTile(
                    label: s.shortLabel,
                    seen: s.seen,
                    badge: s.pinnedFirst ? 'OFFICIAL' : null,
                    ringGradient: s.seen
                        ? const [Color(0xFFCBD6C8), Color(0xFFCBD6C8)]
                        : const [RootColors.green, RootColors.greenLeaf],
                    innerBg: _innerBg(s.type),
                    innerChild: s.posterUrl != null && s.posterUrl!.isNotEmpty
                        ? ClipOval(
                            child: Image.network(
                              resolveMediaUrl(apiBaseUrl, s.posterUrl!),
                              fit: BoxFit.cover,
                              width: 54,
                              height: 54,
                              errorBuilder: (_, _, _) =>
                                  Icon(s.icon, color: _innerFg(s.type), size: 24),
                            ),
                          )
                        : Icon(s.icon, color: _innerFg(s.type), size: 24),
                    onTap: () => onOpen(si),
                  );
                },
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _StoryTile extends StatelessWidget {
  final String label;
  final List<Color> ringGradient;
  final Color innerBg;
  final Widget innerChild;
  final bool seen;
  final String? badge;
  final VoidCallback onTap;

  const _StoryTile({
    required this.label,
    required this.ringGradient,
    required this.innerBg,
    required this.innerChild,
    required this.seen,
    required this.onTap,
    this.badge,
  });

  @override
  Widget build(BuildContext context) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(14),
      child: SizedBox(
        width: 74,
        child: Column(
          children: [
            Stack(
              clipBehavior: Clip.none,
              children: [
                Container(
                  width: 64,
                  height: 64,
                  padding: const EdgeInsets.all(3),
                  decoration: BoxDecoration(
                    shape: BoxShape.circle,
                    gradient: LinearGradient(
                      begin: Alignment.topLeft,
                      end: Alignment.bottomRight,
                      colors: ringGradient,
                    ),
                  ),
                  child: Container(
                    decoration: BoxDecoration(
                      shape: BoxShape.circle,
                      color: innerBg,
                      border: Border.all(color: Colors.white, width: 2.5),
                    ),
                    alignment: Alignment.center,
                    child: innerChild,
                  ),
                ),
                if (!seen)
                  Positioned(
                    top: 2,
                    right: 2,
                    child: Container(
                      width: 12,
                      height: 12,
                      decoration: BoxDecoration(
                        shape: BoxShape.circle,
                        color: RootColors.greenLeaf,
                        border: Border.all(color: Colors.white, width: 2),
                      ),
                    ),
                  ),
                if (badge != null)
                  Positioned(
                    bottom: -4,
                    left: 0,
                    right: 0,
                    child: Center(
                      child: Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 5, vertical: 1),
                        decoration: BoxDecoration(
                          color: RootColors.green,
                          borderRadius: BorderRadius.circular(99),
                          border: Border.all(color: Colors.white, width: 1.5),
                        ),
                        child: Text(
                          badge!,
                          style: const TextStyle(
                            color: Colors.white,
                            fontSize: 8.5,
                            fontWeight: FontWeight.w800,
                            letterSpacing: 0.3,
                          ),
                        ),
                      ),
                    ),
                  ),
              ],
            ),
            const SizedBox(height: 6),
            Text(
              label,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: 11,
                fontWeight: badge != null ? FontWeight.w800 : FontWeight.w600,
                color: badge != null ? RootColors.greenDark : RootColors.ink,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

Future<void> showStoryViewer(
  BuildContext context, {
  required List<StoryItem> stories,
  required int initialIndex,
  required Future<void> Function(StoryItem) onSeen,
}) {
  return showDialog(
    context: context,
    barrierColor: const Color(0xDF09180E),
    builder: (ctx) => _StoryViewerDialog(
      stories: stories,
      initialIndex: initialIndex,
      onSeen: onSeen,
    ),
  );
}

class _StoryViewerDialog extends StatefulWidget {
  final List<StoryItem> stories;
  final int initialIndex;
  final Future<void> Function(StoryItem) onSeen;

  const _StoryViewerDialog({
    required this.stories,
    required this.initialIndex,
    required this.onSeen,
  });

  @override
  State<_StoryViewerDialog> createState() => _StoryViewerDialogState();
}

class _StoryViewerDialogState extends State<_StoryViewerDialog> {
  late int _idx;

  @override
  void initState() {
    super.initState();
    _idx = widget.initialIndex.clamp(0, widget.stories.length - 1);
    WidgetsBinding.instance
        .addPostFrameCallback((_) => widget.onSeen(widget.stories[_idx]));
  }

  void _go(int delta) {
    final next = _idx + delta;
    if (next >= 0 && next < widget.stories.length) {
      setState(() => _idx = next);
      widget.onSeen(widget.stories[_idx]);
    }
  }

  List<Color> _bgGradient(String type) {
    switch (type) {
      case 'alert':
        return const [Color(0xFF7A1C14), Color(0xFFB42318)];
      case 'award':
        return const [RootColors.green, Color(0xFF8A6B1A)];
      case 'insurance':
        return const [Color(0xFF103A4F), RootColors.greenLeaf];
      default:
        return const [RootColors.greenDark, RootColors.greenLeaf];
    }
  }

  @override
  Widget build(BuildContext context) {
    final s = widget.stories[_idx];
    return Dialog(
      backgroundColor: Colors.transparent,
      insetPadding: const EdgeInsets.all(16),
      child: ConstrainedBox(
        constraints: const BoxConstraints(maxWidth: 420, maxHeight: 620),
        child: Container(
          decoration: BoxDecoration(
            borderRadius: BorderRadius.circular(24),
            gradient: LinearGradient(
              begin: Alignment.topLeft,
              end: Alignment.bottomRight,
              colors: _bgGradient(s.type),
            ),
            boxShadow: const [
              BoxShadow(
                color: Color(0x77000000),
                blurRadius: 48,
                offset: Offset(0, 16),
              ),
            ],
          ),
          clipBehavior: Clip.antiAlias,
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.stretch,
            children: [
              Padding(
                padding: const EdgeInsets.fromLTRB(12, 12, 12, 6),
                child: Row(
                  children: List.generate(
                    widget.stories.length,
                    (i) => Expanded(
                      child: Container(
                        height: 3,
                        margin: const EdgeInsets.symmetric(horizontal: 2),
                        decoration: BoxDecoration(
                          borderRadius: BorderRadius.circular(3),
                          color: i <= _idx
                              ? Colors.white
                              : Colors.white.withValues(alpha: 0.3),
                        ),
                      ),
                    ),
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(14, 6, 8, 8),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 17,
                      backgroundColor: Colors.white.withValues(alpha: 0.2),
                      child: Icon(s.icon, color: Colors.white, size: 18),
                    ),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(
                            s.org,
                            maxLines: 1,
                            overflow: TextOverflow.ellipsis,
                            style: const TextStyle(
                              color: Colors.white,
                              fontWeight: FontWeight.w700,
                              fontSize: 13.5,
                            ),
                          ),
                          Text(
                            s.kicker,
                            style: TextStyle(
                              color: Colors.white.withValues(alpha: 0.82),
                              fontSize: 11.5,
                            ),
                          ),
                        ],
                      ),
                    ),
                    IconButton(
                      onPressed: () => Navigator.of(context).pop(),
                      icon: const Icon(Icons.close_rounded, color: Colors.white),
                    ),
                  ],
                ),
              ),
              if (s.posterUrl != null && s.posterUrl!.isNotEmpty)
                Image.network(
                  resolveMediaUrl(apiBaseUrl, s.posterUrl!),
                  height: 190,
                  fit: BoxFit.cover,
                )
              else
                Container(
                  margin: const EdgeInsets.symmetric(horizontal: 16, vertical: 4),
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: Colors.white.withValues(alpha: 0.14),
                    borderRadius: BorderRadius.circular(16),
                    border:
                        Border.all(color: Colors.white.withValues(alpha: 0.22)),
                  ),
                  child: Row(
                    children: [
                      Container(
                        width: 48,
                        height: 48,
                        decoration: BoxDecoration(
                          color: Colors.white.withValues(alpha: 0.2),
                          borderRadius: BorderRadius.circular(14),
                        ),
                        child: Icon(s.icon, color: Colors.white, size: 26),
                      ),
                      const SizedBox(width: 12),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              s.kicker.toUpperCase(),
                              style: TextStyle(
                                color: Colors.white.withValues(alpha: 0.85),
                                fontSize: 10.5,
                                fontWeight: FontWeight.w800,
                                letterSpacing: 0.6,
                              ),
                            ),
                            Text(
                              s.highlight,
                              style: const TextStyle(
                                color: Colors.white,
                                fontSize: 15,
                                fontWeight: FontWeight.w800,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              Expanded(
                child: SingleChildScrollView(
                  padding: const EdgeInsets.all(18),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(
                        s.title,
                        style: const TextStyle(
                          color: Colors.white,
                          fontSize: 21,
                          fontWeight: FontWeight.w800,
                          height: 1.25,
                        ),
                      ),
                      const SizedBox(height: 10),
                      Text(
                        s.body,
                        style: TextStyle(
                          color: Colors.white.withValues(alpha: 0.92),
                          fontSize: 14.5,
                          height: 1.5,
                        ),
                      ),
                      if (s.eligibility != null) ...[
                        const SizedBox(height: 12),
                        Text(
                          'Eligibility: ${s.eligibility}',
                          style: TextStyle(
                            color: Colors.white.withValues(alpha: 0.88),
                            fontSize: 12.5,
                          ),
                        ),
                      ],
                      const SizedBox(height: 14),
                      Wrap(
                        spacing: 8,
                        runSpacing: 8,
                        children: [
                          _StoryChip(
                            icon: Icons.location_on_outlined,
                            text: s.district == 'ALL'
                                ? 'All Districts · Kerala'
                                : '${s.district} District',
                          ),
                          if (s.deadline != null)
                            _StoryChip(
                              icon: Icons.schedule_rounded,
                              text: s.deadline!,
                              highlight: true,
                            ),
                        ],
                      ),
                    ],
                  ),
                ),
              ),
              Padding(
                padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                child: Row(
                  children: [
                    IconButton.filledTonal(
                      onPressed: _idx > 0 ? () => _go(-1) : null,
                      style: IconButton.styleFrom(
                        backgroundColor: Colors.white.withValues(alpha: 0.18),
                        foregroundColor: Colors.white,
                      ),
                      icon: const Icon(Icons.chevron_left_rounded),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: ElevatedButton.icon(
                        style: ElevatedButton.styleFrom(
                          backgroundColor: Colors.white,
                          foregroundColor: RootColors.greenDark,
                        ),
                        onPressed: () {
                          if (s.link != null && s.link!.startsWith('http')) {
                            launchUrl(Uri.parse(s.link!),
                                mode: LaunchMode.externalApplication);
                          } else {
                            Navigator.of(context).pop();
                          }
                        },
                        icon: Icon(
                          s.link != null && s.link!.startsWith('http')
                              ? Icons.open_in_new_rounded
                              : Icons.check_rounded,
                          size: 16,
                        ),
                        label: Text(
                          s.link != null && s.link!.startsWith('http')
                              ? s.linkLabel
                              : 'Done',
                        ),
                      ),
                    ),
                    const SizedBox(width: 8),
                    IconButton.filledTonal(
                      onPressed:
                          _idx < widget.stories.length - 1 ? () => _go(1) : null,
                      style: IconButton.styleFrom(
                        backgroundColor: Colors.white.withValues(alpha: 0.18),
                        foregroundColor: Colors.white,
                      ),
                      icon: const Icon(Icons.chevron_right_rounded),
                    ),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _StoryChip extends StatelessWidget {
  final IconData icon;
  final String text;
  final bool highlight;
  const _StoryChip({
    required this.icon,
    required this.text,
    this.highlight = false,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
      decoration: BoxDecoration(
        color: highlight ? Colors.white : Colors.white.withValues(alpha: 0.18),
        borderRadius: BorderRadius.circular(99),
      ),
      child: Row(
        mainAxisSize: MainAxisSize.min,
        children: [
          Icon(
            icon,
            size: 14,
            color: highlight ? RootColors.red : Colors.white,
          ),
          const SizedBox(width: 4),
          Text(
            text,
            style: TextStyle(
              fontSize: 11.5,
              fontWeight: FontWeight.w700,
              color: highlight ? RootColors.red : Colors.white,
            ),
          ),
        ],
      ),
    );
  }
}
