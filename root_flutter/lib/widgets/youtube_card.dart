import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import 'package:youtube_player_iframe/youtube_player_iframe.dart';
import '../config.dart';
import '../utils/youtube.dart';

/// Responsive 16:9 YouTube card with lightweight thumbnail preview, inline
/// `youtube_player_iframe` playback, and a "Watch on YouTube" external button.
class YouTubeVideoCard extends StatefulWidget {
  final String url;
  final String title;
  final bool borderless;

  const YouTubeVideoCard({
    super.key,
    required this.url,
    this.title = 'Agriculture Video',
    this.borderless = false,
  });

  @override
  State<YouTubeVideoCard> createState() => _YouTubeVideoCardState();
}

class _YouTubeVideoCardState extends State<YouTubeVideoCard> {
  YoutubePlayerController? _controller;
  bool _playing = false;

  String? get _videoId => parseYouTubeId(widget.url);

  void _startInline() {
    final id = _videoId;
    if (id == null) return;
    _controller?.close();
    _controller = YoutubePlayerController.fromVideoId(
      videoId: id,
      autoPlay: true,
      params: const YoutubePlayerParams(
        showControls: true,
        showFullscreenButton: true,
        strictRelatedVideos: true,
      ),
    );
    setState(() => _playing = true);
  }

  Future<void> _openExternal() async {
    final id = _videoId;
    if (id == null) return;
    final uri = Uri.parse(youtubeWatchUrl(id));
    await launchUrl(uri, mode: LaunchMode.externalApplication);
  }

  @override
  void dispose() {
    _controller?.close();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final id = _videoId;
    if (id == null) return const SizedBox.shrink();

    final content = Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        AspectRatio(
          aspectRatio: 16 / 9,
          child: _playing && _controller != null
              ? YoutubePlayer(controller: _controller!)
              : InkWell(
                  onTap: _startInline,
                  child: Stack(
                    fit: StackFit.expand,
                    children: [
                      ColoredBox(
                        color: RootColors.greenDark,
                        child: Image.network(
                          youtubeThumbnail(id),
                          fit: BoxFit.cover,
                          errorBuilder: (_, _, _) => const Center(
                            child: Icon(Icons.play_circle_outline,
                                color: Colors.white70, size: 48),
                          ),
                        ),
                      ),
                      const ColoredBox(color: Color(0x440C1E12)),
                      Center(
                        child: Container(
                          width: 62,
                          height: 44,
                          decoration: BoxDecoration(
                            color: RootColors.green,
                            borderRadius: BorderRadius.circular(12),
                            boxShadow: const [
                              BoxShadow(
                                color: Color(0x55000000),
                                blurRadius: 18,
                                offset: Offset(0, 6),
                              ),
                            ],
                          ),
                          child: const Icon(
                            Icons.play_arrow_rounded,
                            color: Colors.white,
                            size: 30,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),
        ),
        Container(
          color: RootColors.soft,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
          child: Row(
            children: [
              const Icon(Icons.ondemand_video_rounded,
                  size: 16, color: Color(0xFFCC0000)),
              const SizedBox(width: 6),
              const Text(
                'YouTube Video',
                style: TextStyle(
                  fontSize: 12,
                  fontWeight: FontWeight.w700,
                  color: RootColors.greenDark,
                ),
              ),
              const Spacer(),
              TextButton.icon(
                onPressed: _openExternal,
                style: TextButton.styleFrom(
                  foregroundColor: RootColors.green,
                  padding:
                      const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
                  minimumSize: const Size(0, 32),
                  tapTargetSize: MaterialTapTargetSize.shrinkWrap,
                ),
                icon: const Icon(Icons.open_in_new_rounded, size: 14),
                label: const Text(
                  'Watch on YouTube',
                  style: TextStyle(fontSize: 12, fontWeight: FontWeight.w700),
                ),
              ),
            ],
          ),
        ),
      ],
    );

    if (widget.borderless) return ClipRect(child: content);
    return ClipRRect(
      borderRadius: BorderRadius.circular(14),
      child: Container(
        decoration: BoxDecoration(
          border: Border.all(color: RootColors.line),
          borderRadius: BorderRadius.circular(14),
        ),
        child: content,
      ),
    );
  }
}
