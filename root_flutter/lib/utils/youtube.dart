/// Extracts an 11-character YouTube video ID from standard watch, youtu.be,
/// shorts, live, or embed URLs.
String? parseYouTubeId(String? raw) {
  if (raw == null || raw.trim().isEmpty) return null;
  final uri = Uri.tryParse(raw.trim());
  if (uri == null || uri.host.isEmpty) return null;
  final host = uri.host
      .toLowerCase()
      .replaceFirst(RegExp(r'^(www\.|m\.)'), '');
  String? id;
  if (host == 'youtu.be') {
    id = uri.pathSegments.isNotEmpty ? uri.pathSegments.first : null;
  } else if (host == 'youtube.com' || host == 'youtube-nocookie.com') {
    if (uri.path == '/watch') {
      id = uri.queryParameters['v'];
    } else {
      final m = RegExp(r'^/(?:shorts|embed|live)/([^/?#]+)').firstMatch(uri.path);
      id = m?.group(1);
    }
  }
  if (id != null && RegExp(r'^[A-Za-z0-9_-]{11}$').hasMatch(id)) {
    return id;
  }
  return null;
}

String youtubeThumbnail(String videoId) =>
    'https://i.ytimg.com/vi/$videoId/hqdefault.jpg';

String youtubeWatchUrl(String videoId) =>
    'https://www.youtube.com/watch?v=$videoId';

String resolveMediaUrl(String apiBase, String pathOrUrl) {
  if (pathOrUrl.startsWith('http://') || pathOrUrl.startsWith('https://')) {
    return pathOrUrl;
  }
  final base = apiBase.endsWith('/')
      ? apiBase.substring(0, apiBase.length - 1)
      : apiBase;
  return pathOrUrl.startsWith('/') ? '$base$pathOrUrl' : '$base/$pathOrUrl';
}

String timeAgoLabel(dynamic createdAt) {
  final ms = createdAt is int ? createdAt : int.tryParse('$createdAt') ?? 0;
  if (ms == 0) return '';
  final diff = DateTime.now().difference(DateTime.fromMillisecondsSinceEpoch(ms));
  if (diff.inSeconds < 60) return 'now';
  if (diff.inMinutes < 60) return '${diff.inMinutes}m';
  if (diff.inHours < 24) return '${diff.inHours}h';
  if (diff.inDays < 7) return '${diff.inDays}d';
  final dt = DateTime.fromMillisecondsSinceEpoch(ms);
  return '${dt.day}/${dt.month}';
}

String roleLabel(String? role) {
  switch (role) {
    case 'farmer':
      return 'Farmer';
    case 'consumer':
      return 'Buyer';
    case 'officer':
      return 'Krishi Bhavan';
    case 'mentor':
      return 'Expert / Mentor';
    case 'vendor':
      return 'Seed & Agri Vendor';
    case 'developer':
      return 'Developer / Admin';
    default:
      return role ?? 'Member';
  }
}

String avatarInitial(String? name) {
  final t = (name ?? '?').trim();
  if (t.isEmpty) return '?';
  return String.fromCharCode(t.runes.first).toUpperCase();
}
