import 'dart:async';
import 'package:flutter/material.dart';
import 'package:video_player/video_player.dart';
import '../config.dart';

/// Seamless splash video player matching the web `#root-loader` background
/// (`#f2f4ed`), soft radial mask, zero controls, and smooth scale+fade exit.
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
    _fallback = Timer(const Duration(seconds: 11), _dismiss);
    _initVideo();
  }

  Future<void> _initVideo() async {
    try {
      final c = VideoPlayerController.asset('assets/root-loader.mp4');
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
    if (c.value.duration > Duration.zero &&
        c.value.position >= c.value.duration - const Duration(milliseconds: 80)) {
      _dismiss();
    }
  }

  void _dismiss() {
    if (_fading || !mounted) return;
    _fallback?.cancel();
    _controller?.removeListener(_onTick);
    _controller?.pause();
    setState(() => _fading = true);
    Timer(const Duration(milliseconds: 600), () {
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
    final size = MediaQuery.sizeOf(context);
    final isDesktop = size.width >= 768;
    final maxW = isDesktop ? (size.width * 0.88).clamp(0.0, 760.0) : size.width * 0.94;
    final maxH = isDesktop ? size.height * 0.82 : size.height * 0.75;

    return Stack(
      children: [
        widget.child,
        Positioned.fill(
          child: IgnorePointer(
            ignoring: _fading,
            child: AnimatedOpacity(
              duration: const Duration(milliseconds: 550),
              curve: Curves.ease,
              opacity: _fading ? 0 : 1,
              child: AnimatedScale(
                duration: const Duration(milliseconds: 550),
                curve: Curves.ease,
                scale: _fading ? 1.03 : 1.0,
                child: ColoredBox(
                  color: _fading ? RootColors.bg : RootColors.splashBg,
                  child: Center(
                    child: _controller != null && _controller!.value.isInitialized
                        ? ConstrainedBox(
                            constraints: BoxConstraints(maxWidth: maxW, maxHeight: maxH),
                            child: AspectRatio(
                              aspectRatio: _controller!.value.aspectRatio,
                              child: ShaderMask(
                                blendMode: BlendMode.dstIn,
                                shaderCallback: (bounds) => const RadialGradient(
                                  center: Alignment.center,
                                  radius: 0.72,
                                  colors: [Colors.black, Colors.black, Colors.transparent],
                                  stops: [0.0, 0.62, 1.0],
                                ).createShader(bounds),
                                child: VideoPlayer(_controller!),
                              ),
                            ),
                          )
                        : const SizedBox.shrink(),
                  ),
                ),
              ),
            ),
          ),
        ),
      ],
    );
  }
}
