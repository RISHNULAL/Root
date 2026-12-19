import 'package:flutter/material.dart';
import '../config.dart';
import '../utils/youtube.dart';
import 'youtube_card.dart';

class PostCard extends StatelessWidget {
  final Map<String, dynamic> post;
  final VoidCallback onLike;
  final VoidCallback onBookmark;
  final VoidCallback onComment;
  final VoidCallback? onDelete;

  const PostCard({
    super.key,
    required this.post,
    required this.onLike,
    required this.onBookmark,
    required this.onComment,
    this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    final author = Map<String, dynamic>.from(post['author'] as Map? ?? {});
    final authorName = '${author['name'] ?? 'Member'}';
    final authorRole = '${author['role'] ?? ''}';
    final isOfficial =
        post['type'] == 'official' || authorRole == 'officer';
    final photos = List<String>.from(post['photos'] ?? const []);
    final ytUrl = '${post['youtubeUrl'] ?? ''}'.isNotEmpty
        ? '${post['youtubeUrl']}'
        : ('${post['youtubeId'] ?? ''}'.isNotEmpty
            ? youtubeWatchUrl('${post['youtubeId']}')
            : '');
    final tags = List<String>.from(post['tags'] ?? const []);
    final liked = post['liked'] == true;
    final likes = (post['likes'] as num?)?.toInt() ?? 0;
    final bookmarked = post['bookmarked'] == true;
    final commentCount = (post['commentCount'] as num?)?.toInt() ?? 0;
    final loc = [author['subDistrict'], author['district']]
        .where((e) => e != null && '$e'.isNotEmpty)
        .join(', ');

    return Container(
      decoration: BoxDecoration(
        color: isOfficial ? const Color(0xFFF4F9F3) : RootColors.card,
        borderRadius: BorderRadius.circular(18),
        border: Border.all(
          color: isOfficial ? RootColors.sage : RootColors.line,
          width: isOfficial ? 1.4 : 1,
        ),
      ),
      clipBehavior: Clip.antiAlias,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 12, 8, 10),
            child: Row(
              children: [
                CircleAvatar(
                  radius: 20,
                  backgroundColor: RootColors.green,
                  child: Text(
                    avatarInitial(authorName),
                    style: const TextStyle(
                      color: Colors.white,
                      fontWeight: FontWeight.w800,
                      fontSize: 15,
                    ),
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Wrap(
                        spacing: 6,
                        crossAxisAlignment: WrapCrossAlignment.center,
                        children: [
                          Text(
                            authorName,
                            style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                              color: RootColors.ink,
                            ),
                          ),
                          if (authorRole == 'officer')
                            _MiniBadge(
                              text: 'Krishi Bhavan',
                              bg: RootColors.green,
                              fg: Colors.white,
                            )
                          else if (authorRole == 'mentor')
                            _MiniBadge(
                              text: 'Expert',
                              bg: RootColors.soft,
                              fg: RootColors.green,
                            ),
                        ],
                      ),
                      Text(
                        [loc, timeAgoLabel(post['createdAt'])]
                            .where((s) => s.isNotEmpty)
                            .join(' · '),
                        style: const TextStyle(
                          fontSize: 12,
                          color: RootColors.muted,
                        ),
                      ),
                    ],
                  ),
                ),
                if (post['pinned'] == true)
                  const Padding(
                    padding: EdgeInsets.only(right: 4),
                    child: _MiniBadge(
                      text: 'Pinned',
                      bg: RootColors.green,
                      fg: Colors.white,
                    ),
                  ),
                if (onDelete != null && post['canDelete'] == true)
                  IconButton(
                    onPressed: onDelete,
                    icon: const Icon(Icons.delete_outline_rounded,
                        size: 20, color: RootColors.muted),
                  ),
              ],
            ),
          ),
          if (photos.isNotEmpty)
            AspectRatio(
              aspectRatio: 1,
              child: PageView.builder(
                itemCount: photos.length,
                itemBuilder: (_, i) => Image.network(
                  resolveMediaUrl(apiBaseUrl, photos[i]),
                  fit: BoxFit.cover,
                  errorBuilder: (_, _, _) => const ColoredBox(
                    color: RootColors.soft,
                    child: Center(
                      child: Icon(Icons.broken_image_outlined,
                          color: RootColors.faint, size: 36),
                    ),
                  ),
                ),
              ),
            ),
          if (ytUrl.isNotEmpty)
            YouTubeVideoCard(
              url: ytUrl,
              title: '${post['text'] ?? 'root video'}',
              borderless: true,
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(6, 4, 6, 0),
            child: Row(
              children: [
                IconButton(
                  onPressed: onLike,
                  icon: Icon(
                    liked
                        ? Icons.favorite_rounded
                        : Icons.favorite_border_rounded,
                    color: liked ? const Color(0xFFE5484D) : RootColors.ink,
                  ),
                ),
                IconButton(
                  onPressed: onComment,
                  icon: const Icon(Icons.chat_bubble_outline_rounded,
                      color: RootColors.ink),
                ),
                if (likes > 0)
                  Text(
                    '$likes like${likes == 1 ? '' : 's'}',
                    style: const TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w700,
                      color: RootColors.ink,
                    ),
                  ),
                const Spacer(),
                IconButton(
                  onPressed: onBookmark,
                  icon: Icon(
                    bookmarked
                        ? Icons.bookmark_rounded
                        : Icons.bookmark_border_rounded,
                    color: bookmarked ? RootColors.green : RootColors.ink,
                  ),
                ),
              ],
            ),
          ),
          if ('${post['text'] ?? ''}'.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 6),
              child: Text.rich(
                TextSpan(
                  children: [
                    TextSpan(
                      text: '$authorName  ',
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        color: RootColors.ink,
                      ),
                    ),
                    TextSpan(
                      text: '${post['text']}',
                      style: const TextStyle(color: RootColors.ink),
                    ),
                  ],
                ),
              ),
            ),
          if (tags.isNotEmpty)
            Padding(
              padding: const EdgeInsets.fromLTRB(14, 0, 14, 6),
              child: Wrap(
                spacing: 6,
                runSpacing: 4,
                children: tags
                    .map((t) => _MiniBadge(
                          text: '#$t',
                          bg: RootColors.soft,
                          fg: RootColors.muted,
                        ))
                    .toList(),
              ),
            ),
          Padding(
            padding: const EdgeInsets.fromLTRB(14, 0, 14, 12),
            child: InkWell(
              onTap: onComment,
              child: Text(
                commentCount > 0
                    ? 'View all $commentCount comment${commentCount == 1 ? '' : 's'}'
                    : 'Add a comment…',
                style: const TextStyle(
                  fontSize: 12.5,
                  color: RootColors.muted,
                ),
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _MiniBadge extends StatelessWidget {
  final String text;
  final Color bg;
  final Color fg;
  const _MiniBadge({required this.text, required this.bg, required this.fg});

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 2),
      decoration: BoxDecoration(
        color: bg,
        borderRadius: BorderRadius.circular(99),
      ),
      child: Text(
        text,
        style: TextStyle(fontSize: 10.5, fontWeight: FontWeight.w700, color: fg),
      ),
    );
  }
}
