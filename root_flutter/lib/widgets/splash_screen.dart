import 'dart:async';
import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import '../config.dart';

/// Seamless splash video player playing `assets/root-loader.mp4` full-bleed
/// on `#f2f4ed` BEFORE mounting the app shell (so login dialogs never pop over
/// the animation) and fading smoothly into the app when playback finishes.
class RootSplashGate extends StatefulWidget {
  final Widget child;
  const RootSplashGate({super.key, required this.child});

  @override
  State<RootSplashGate> createState() => _RootSplashGateState();
}

class _RootSplashGateState extends State<RootSplashGate> {
  VideoPlayerController? _controller;
  bool _fading = false;
  bool _removed = false;
  Timer? _fallback;

  @override
  void initState() {
    super.initState();
    _fallback = Timer(const Duration(seconds: 12), _dismiss);
    _initVideo();
  }

  Future<void> _initVideo() async {
    try {
      final c = VideoPlayerController.asset(
        'assets/root-loader.mp4',
        videoPlayerOptions: VideoPlayerOptions(mixWithOthers: true),
      );
      _controller = c;
      await c.initialize();
      await c.setVolume(0);
      await c.setLooping(false);
      c.addListener(_onTick);
      if (mounted) {
        setState(() {});
        await c.play();
      }
    } catch (_) {
      _dismiss();
    }
  }

  void _onTick() {
    final c = _controller;
    if (c == null || !c.value.isInitialized) return;
    final done = c.value.isCompleted ||
        (c.value.duration > Duration.zero &&
            c.value.position >=
                c.value.duration - const Duration(milliseconds: 80));
    if (done) _dismiss();
  }

  void _dismiss() {
    if (_fading || !mounted) return;
    _fallback?.cancel();
    _controller?.removeListener(_onTick);
    _controller?.pause();
    setState(() => _fading = true);
    Timer(const Duration(milliseconds: 500), () {
      if (mounted) setState(() => _removed = true);
    });
  }

  @override
  void dispose() {
    _fallback?.cancel();
    _controller?.removeListener(_onTick);
    _controller?.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    if (_removed) return widget.child;
    final c = _controller;
    final ready = c != null && c.value.isInitialized;

    return Stack(
      children: [
        // Only mount the app once fading out so HomeShell/login dialog never
        // interrupts or covers the splash video animation.
        if (_fading) widget.child,
        Positioned.fill(
          child: IgnorePointer(
            ignoring: _fading,
            child: AnimatedOpacity(
              duration: const Duration(milliseconds: 450),
              curve: Curves.easeOut,
              opacity: _fading ? 0 : 1,
              child: ColoredBox(
                color: RootColors.splashBg,
                child: Center(
                  child: ready
                      ? FittedBox(
                          fit: BoxFit.contain,
                          child: SizedBox(
                            width: c.value.size.width > 0
                                ? c.value.size.width
                                : 1280,
                            height: c.value.size.height > 0
                                ? c.value.size.height
                                : 720,
                            child: VideoPlayer(c),
                          ),
                        )
                      : const SizedBox.shrink(),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
