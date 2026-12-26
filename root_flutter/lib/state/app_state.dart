import 'dart:convert';
import 'package:flutter/foundation.dart';
import 'package:shared_preferences/shared_preferences.dart';
import '../config.dart';
import '../core/constants/roles.dart';
import '../core/i18n/app_strings.dart';
import '../shared/models/story.dart';
import '../services/api_service.dart';

class AppState extends ChangeNotifier {
  final ApiService api = ApiService(baseUrl: apiBaseUrl);

  String? token;
  String? refreshToken;
  String lang = 'en';
  Map<String, dynamic>? user;
  List<Map<String, dynamic>> savedPosts = [];
  bool booted = false;
  bool loadingFeed = false;
  String? error;

  // Navigation: 0=feed, 1=market, 2=community, 3=learn, 4=profile, 5=officer, 6=developer
  int navIndex = 0;

  // Feed filters
  String searchQuery = '';
  String feedType = '';
  bool savedOnly = false;
  String selectedDistrict = '';
  String selectedSubDistrict = '';

  // Shared data
  List<String> districts = [];
  List<String> subDistricts = [];
  String paymentMode = 'wallet';
  String tagline = 'Farmer & Krishi Bhavan Network';
  String bannerText = '';
  bool bannerActive = false;
  List<Map<String, dynamic>> featuredVideos = [];
  Map<String, String> learnVideos = {};

  List<Map<String, dynamic>> liveNotices = [];
  List<StoryItem> stories = [];
  Set<String> seenStoryIds = {};
  List<Map<String, dynamic>> posts = [];
  List<Map<String, dynamic>> products = [];
  List<Map<String, dynamic>> knowledge = [];
  List<Map<String, dynamic>> nearbyPeople = [];
  int unreadCount = 0;

  AppStrings get strings => AppStrings(lang);
  String get moneySymbol => paymentMode == 'razorpay' ? '₹' : '₳';
  bool get isLoggedIn => user != null && token != null;
  String? get role => user?['role']?.toString();
  bool get isAdmin => RootRoles.isAdmin(role);
  bool get isOfficer => RootRoles.isOfficer(role);
  bool get isDeveloper => role == RootRoles.developer;
  bool get canPostFeed =>
      const {'user', 'farmer', 'officer', 'mentor', 'vendor', 'admin'}
          .contains(role);

  Future<void> boot() async {
    final prefs = await SharedPreferences.getInstance();
    token = prefs.getString('token');
    refreshToken = prefs.getString('refreshToken');
    lang = prefs.getString('lang') ?? 'en';
    api.token = token;
    final rawUser = prefs.getString('user');
    if (rawUser != null) {
      try {
        user = Map<String, dynamic>.from(jsonDecode(rawUser));
      } catch (_) {}
    }
    seenStoryIds = (prefs.getStringList('seenStories') ?? []).toSet();

    await Future.wait([
      _loadMeta(),
      _loadSettings(),
      if (token != null) _refreshMe(),
    ]);
    await loadAll();
    booted = true;
    notifyListeners();
  }

  Future<void> _loadMeta() async {
    try {
      final m = Map<String, dynamic>.from(await api.get('/meta') as Map);
      districts = List<String>.from(m['districts'] ?? const []);
      subDistricts = List<String>.from(m['subDistricts'] ?? const []);
      paymentMode = (m['payments']?['mode'] ?? 'wallet').toString();
    } catch (_) {}
  }

  Future<void> _loadSettings() async {
    try {
      final s = Map<String, dynamic>.from(await api.get('/settings') as Map);
      tagline = '${s['tagline'] ?? tagline}';
      bannerText = '${s['bannerText'] ?? ''}';
      bannerActive = s['bannerActive'] == true;
      featuredVideos = (s['featuredVideos'] as List? ?? [])
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      final lv = s['learnVideos'];
      if (lv is Map) {
        learnVideos = lv.map((k, v) => MapEntry('$k', '$v'));
      }
    } catch (_) {}
  }

  Future<void> _refreshMe() async {
    try {
      final me = Map<String, dynamic>.from(await api.get('/me') as Map);
      user = me;
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('user', jsonEncode(me));
      if (const {'farmer', 'mentor', 'vendor'}.contains(me['role'])) {
        final n = Map<String, dynamic>.from(await api.get('/notices') as Map);
        unreadCount = (n['unread'] as num?)?.toInt() ?? 0;
      } else {
        unreadCount = 0;
      }
    } catch (e) {
      if (e is ApiException && e.status == 401) {
        await logout(silent: true);
      }
    }
  }

  Future<void> loadAll() async {
    await Future.wait([
      loadStories(),
      loadFeed(),
      loadProducts(),
      loadKnowledge(),
      loadNearby(),
    ]);
  }

  Future<void> loadStories() async {
    try {
      final list = (await api.get('/stories') as List)
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      liveNotices = list;
    } catch (_) {}
    stories = buildStoriesList(
      liveNotices: liveNotices,
      seenIds: seenStoryIds,
      userDistrict: user?['district']?.toString(),
    );
    notifyListeners();
  }

  Future<void> loadFeed() async {
    loadingFeed = true;
    error = null;
    notifyListeners();
    try {
      final q = <String, String>{'limit': '16'};
      if (feedType.isNotEmpty) q['type'] = feedType;
      if (savedOnly) q['saved'] = '1';
      if (selectedDistrict.isNotEmpty) q['district'] = selectedDistrict;
      if (selectedSubDistrict.isNotEmpty) q['subDistrict'] = selectedSubDistrict;
      if (searchQuery.trim().isNotEmpty) q['q'] = searchQuery.trim();
      final qs = Uri(queryParameters: q).query;
      final r = Map<String, dynamic>.from(await api.get('/posts?$qs') as Map);
      posts = (r['posts'] as List? ?? [])
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
    } catch (e) {
      error = e.toString();
    } finally {
      loadingFeed = false;
      notifyListeners();
    }
  }

  Future<void> loadProducts({String? category, String? q}) async {
    try {
      final qp = <String, String>{};
      if (category != null && category.isNotEmpty) qp['category'] = category;
      if (q != null && q.isNotEmpty) qp['q'] = q;
      final qs = qp.isEmpty ? '' : '?${Uri(queryParameters: qp).query}';
      products = (await api.get('/products$qs') as List)
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      notifyListeners();
    } catch (_) {}
  }

  Future<void> loadKnowledge({String? q, String? type}) async {
    try {
      final qp = <String, String>{};
      if (q != null && q.isNotEmpty) qp['q'] = q;
      if (type != null && type.isNotEmpty) qp['type'] = type;
      final qs = qp.isEmpty ? '' : '?${Uri(queryParameters: qp).query}';
      knowledge = (await api.get('/knowledge$qs') as List)
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      notifyListeners();
    } catch (_) {}
  }

  Future<void> loadNearby() async {
    try {
      final d = user?['district']?.toString() ?? '';
      final qs = d.isNotEmpty ? '?district=${Uri.encodeComponent(d)}' : '';
      final mentors = (await api.get('/mentors') as List)
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      final dir = (await api.get('/directory$qs') as List)
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
      final seen = <String>{if (user != null) '${user!['id']}'};
      final out = <Map<String, dynamic>>[];
      for (final p in [...mentors, ...dir]) {
        final id = '${p['id'] ?? ''}';
        if (id.isEmpty || seen.contains(id)) continue;
        if (p['role'] == 'consumer' || p['role'] == 'developer') continue;
        seen.add(id);
        out.add(p);
        if (out.length >= 5) break;
      }
      nearbyPeople = out;
      notifyListeners();
    } catch (_) {}
  }

  void setNav(int idx) {
    navIndex = idx;
    notifyListeners();
  }

  void setSearch(String val) {
    searchQuery = val;
    if (navIndex != 0 && val.trim().isNotEmpty) navIndex = 0;
    loadFeed();
  }

  void setFeedCategory({String type = '', bool saved = false}) {
    feedType = type;
    savedOnly = saved;
    loadFeed();
  }

  void setDistrict(String v) {
    selectedDistrict = v;
    loadFeed();
  }

  void setSubDistrict(String v) {
    selectedSubDistrict = v;
    loadFeed();
  }

  Future<void> markStorySeen(StoryItem s) async {
    if (s.seen) return;
    s.seen = true;
    seenStoryIds.add(s.id);
    notifyListeners();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setStringList('seenStories', seenStoryIds.toList());
    if (s.kind == 'notice' &&
        const {'farmer', 'mentor', 'vendor'}.contains(role)) {
      try {
        await api.post('/notices/${s.id}/read');
        if (unreadCount > 0) unreadCount--;
        notifyListeners();
      } catch (_) {}
    }
  }

  Future<void> setLang(String next) async {
    lang = next == 'ml' ? 'ml' : 'en';
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('lang', lang);
    notifyListeners();
  }

  Future<void> login(String email, String password) async {
    final res = Map<String, dynamic>.from(
      await api.post('/auth/login', {'email': email, 'password': password})
          as Map,
    );
    await _applyAuth(res);
  }

  Future<Map<String, dynamic>> forgotPassword(String email) async {
    final res = await api.post('/auth/forgot-password', {'email': email});
    return res is Map ? Map<String, dynamic>.from(res) : {'ok': true};
  }

  Future<void> resetPassword({
    required String email,
    required String otp,
    required String newPassword,
  }) async {
    await api.post('/auth/reset-password', {
      'email': email,
      'otp': otp,
      'newPassword': newPassword,
    });
  }

  Future<void> register(Map<String, dynamic> payload) async {
    final res = Map<String, dynamic>.from(
      await api.post('/auth/register', payload) as Map,
    );
    await _applyAuth(res);
  }

  Future<void> updateProfile(Map<String, dynamic> payload) async {
    final res = await api.patch('/me/profile', payload);
    if (res is Map) {
      user = {...?user, ...Map<String, dynamic>.from(res)};
      final prefs = await SharedPreferences.getInstance();
      await prefs.setString('user', jsonEncode(user));
    }
    notifyListeners();
  }

  Future<void> updateInterests(List<String> interests) async {
    await api.put('/me/interests', {'interests': interests});
    user = {...?user, 'interests': interests};
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('user', jsonEncode(user));
    notifyListeners();
  }

  Future<void> loadSavedPosts() async {
    if (!isLoggedIn) {
      savedPosts = [];
      notifyListeners();
      return;
    }
    try {
      final r = Map<String, dynamic>.from(
        await api.get('/posts?saved=1&limit=30') as Map,
      );
      savedPosts = (r['posts'] as List? ?? [])
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
    } catch (_) {
      savedPosts = [];
    }
    notifyListeners();
  }

  Future<void> _applyAuth(Map<String, dynamic> res) async {
    token = '${res['accessToken'] ?? res['token']}';
    refreshToken = res['refreshToken']?.toString();
    api.token = token;
    user = Map<String, dynamic>.from(res['user'] as Map);
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('token', token!);
    if (refreshToken != null && refreshToken!.isNotEmpty) {
      await prefs.setString('refreshToken', refreshToken!);
    }
    await prefs.setString('user', jsonEncode(user));
    await _refreshMe();
    await loadAll();
    if (isOfficer) {
      navIndex = 5;
    } else if (isAdmin) {
      navIndex = 6;
    } else {
      navIndex = 0;
    }
    notifyListeners();
  }

  Future<void> logout({bool silent = false}) async {
    if (token != null) {
      try {
        await api.post('/auth/logout', {});
      } catch (_) {}
    }
    token = null;
    refreshToken = null;
    api.token = null;
    user = null;
    savedPosts = [];
    unreadCount = 0;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('token');
    await prefs.remove('refreshToken');
    await prefs.remove('user');
    navIndex = 0;
    if (!silent) {
      await loadAll();
      notifyListeners();
    }
  }

  Future<void> toggleLike(Map<String, dynamic> post) async {
    if (!isLoggedIn) return;
    final r = Map<String, dynamic>.from(
      await api.post('/posts/${post['id']}/like', {}) as Map,
    );
    post['liked'] = r['liked'];
    post['likes'] = r['likes'];
    notifyListeners();
  }

  Future<void> toggleBookmark(Map<String, dynamic> post) async {
    if (!isLoggedIn) return;
    final r = Map<String, dynamic>.from(
      await api.post('/posts/${post['id']}/bookmark', {}) as Map,
    );
    post['bookmarked'] = r['bookmarked'];
    notifyListeners();
  }

  Future<void> createPost({
    required String type,
    required String text,
    String youtubeUrl = '',
    String tags = '',
    bool pinned = false,
  }) async {
    await api.post('/posts', {
      'type': type,
      'text': text,
      'youtubeUrl': youtubeUrl,
      'tags': tags,
      'pinned': pinned,
    });
    await loadFeed();
  }

  Future<void> deletePost(String id) async {
    await api.delete('/posts/$id');
    posts.removeWhere((p) => '${p['id']}' == id);
    notifyListeners();
  }

  Future<void> addFeaturedVideo({
    required String title,
    required String topic,
    required String channel,
    required String youtubeUrl,
  }) async {
    final r = Map<String, dynamic>.from(await api.post('/featured-videos', {
      'title': title,
      'topic': topic,
      'channel': channel,
      'youtubeUrl': youtubeUrl,
    }) as Map);
    featuredVideos = (r['featuredVideos'] as List)
        .map((e) => Map<String, dynamic>.from(e as Map))
        .toList();
    notifyListeners();
  }

  Future<void> removeFeaturedVideo(String id) async {
    final r = Map<String, dynamic>.from(
      await api.delete('/featured-videos/$id') as Map,
    );
    featuredVideos = (r['featuredVideos'] as List)
        .map((e) => Map<String, dynamic>.from(e as Map))
        .toList();
    notifyListeners();
  }

  Future<void> saveDeveloperSettings({
    required String tagline,
    required String bannerText,
    required bool bannerActive,
    required Map<String, String> learnVideos,
  }) async {
    final r = Map<String, dynamic>.from(await api.put('/developer/settings', {
      'tagline': tagline,
      'bannerText': bannerText,
      'bannerActive': bannerActive,
      'learnVideos': learnVideos,
    }) as Map);
    this.tagline = '${r['tagline'] ?? this.tagline}';
    this.bannerText = '${r['bannerText'] ?? ''}';
    this.bannerActive = r['bannerActive'] == true;
    await loadKnowledge();
    notifyListeners();
  }

  Future<void> publishNotice(Map<String, dynamic> payload) async {
    await api.post('/notices', payload);
    await Future.wait([loadStories(), loadFeed()]);
  }
}
