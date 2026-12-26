import 'package:flutter/material.dart';

/// Typed story model aligned with Root Web (`public/community.js`) and `/api/stories`.
class StoryItem {
  final String id;
  final String kind;
  final String type;
  final IconData icon;
  final String shortLabel;
  final String org;
  final String kicker;
  final String highlight;
  final String title;
  final String body;
  final String? eligibility;
  final String? deadline;
  final String district;
  final String? link;
  final String linkLabel;
  final String? posterUrl;
  final bool pinnedFirst;
  bool seen;

  StoryItem({
    required this.id,
    required this.kind,
    required this.type,
    required this.icon,
    required this.shortLabel,
    required this.org,
    required this.kicker,
    required this.highlight,
    required this.title,
    required this.body,
    this.eligibility,
    this.deadline,
    this.district = 'ALL',
    this.link,
    this.linkLabel = 'Done',
    this.posterUrl,
    this.pinnedFirst = false,
    this.seen = false,
  });
}

IconData _noticeIcon(String type) {
  switch (type) {
    case 'alert':
      return Icons.warning_amber_rounded;
    case 'scheme':
      return Icons.account_balance_outlined;
    case 'award':
      return Icons.emoji_events_outlined;
    case 'insurance':
      return Icons.verified_user_outlined;
    case 'seed':
      return Icons.grass_outlined;
    case 'subsidy':
      return Icons.tune_rounded;
    case 'grant':
      return Icons.account_balance_outlined;
    case 'merit':
      return Icons.eco_outlined;
    default:
      return Icons.campaign_outlined;
  }
}

String _noticeKicker(String type) {
  switch (type) {
    case 'alert':
      return 'Alert';
    case 'scheme':
      return 'Scheme';
    default:
      return 'Update';
  }
}

String _storyShortLabel(Map<String, dynamic> notice) {
  final existing = notice['shortLabel']?.toString();
  if (existing != null && existing.trim().isNotEmpty) return existing.trim();
  final raw = (notice['title']?.toString() ?? 'Update')
      .replaceFirst(RegExp(r'^PM-KISAN:\s*', caseSensitive: false), 'PM-KISAN ');
  final words = raw.trim().split(RegExp(r'\s+'));
  final label = words.take(2).join(' ');
  return label.length > 13 ? '${label.substring(0, 12)}…' : label;
}

StoryItem _noticeToStory(
  Map<String, dynamic> n, {
  required Set<String> seenIds,
  bool pinnedFirst = false,
}) {
  final id = n['id']?.toString() ?? '';
  final type = n['type']?.toString() ?? 'update';
  final title = n['title']?.toString() ?? 'Official Update';
  final deadlineRaw = n['deadline']?.toString();
  final linkRaw = n['link']?.toString();
  final posterRaw = n['posterUrl']?.toString();

  return StoryItem(
    id: id,
    kind: 'notice',
    type: type,
    icon: _noticeIcon(type),
    shortLabel: pinnedFirst ? 'Krishi Bhavan' : _storyShortLabel(n),
    org: n['office']?.toString().isNotEmpty == true
        ? n['office'].toString()
        : 'Krishi Bhavan',
    kicker: pinnedFirst
        ? (type == 'update' ? 'Official Notice' : _noticeKicker(type))
        : _noticeKicker(type),
    highlight: title,
    title: title,
    body: n['body']?.toString() ?? '',
    deadline: deadlineRaw != null && deadlineRaw.isNotEmpty ? deadlineRaw : null,
    district: n['district']?.toString().isNotEmpty == true
        ? n['district'].toString()
        : 'ALL',
    link: linkRaw != null && linkRaw.isNotEmpty ? linkRaw : null,
    linkLabel: 'Open Official Link',
    posterUrl: posterRaw != null && posterRaw.isNotEmpty ? posterRaw : null,
    pinnedFirst: pinnedFirst,
    seen: n['read'] == true || seenIds.contains(id),
  );
}

List<StoryItem> _catalogStories(Set<String> seenIds) {
  return [
    StoryItem(
      id: 'merit-pm-kisan',
      kind: 'catalog',
      type: 'scheme',
      icon: Icons.account_balance_outlined,
      shortLabel: 'PM-KISAN',
      org: 'Govt. of India · MoA&FW',
      kicker: 'Direct Income Support',
      highlight: '₹6,000 / year in 3 instalments',
      title: 'PM-KISAN Samman Nidhi',
      body:
          'Direct bank-transfer income support for landholding farmer families. Keep e-KYC and Aadhaar-bank seeding active to avoid missed instalments.',
      eligibility:
          'Small & marginal landholding farmer families with verified land records and e-KYC.',
      deadline: 'e-KYC Open',
      district: 'ALL',
      link: 'https://pmkisan.gov.in',
      linkLabel: 'Open PM-KISAN Portal',
      seen: seenIds.contains('merit-pm-kisan'),
    ),
    StoryItem(
      id: 'merit-state-subsidy',
      kind: 'catalog',
      type: 'subsidy',
      icon: Icons.tune_rounded,
      shortLabel: 'State Subsidies',
      org: 'Kerala Dept. of Agriculture',
      kicker: 'Subsidy Support',
      highlight: 'Up to 50–75% subsidy on micro-irrigation & tools',
      title: 'State Agriculture & Farm Subsidies',
      body:
          'Claim financial assistance for drip irrigation, rain shelters, farm machinery, pump sets, and protected vegetable cultivation through your local Krishi Bhavan.',
      eligibility:
          'Registered Kerala farmers with land tax receipt & Krishi Bhavan farmer ID.',
      deadline: 'Rolling · 2026–27',
      district: 'ALL',
      link: 'https://keralaagriculture.gov.in',
      linkLabel: 'Explore State Schemes',
      seen: seenIds.contains('merit-state-subsidy'),
    ),
    StoryItem(
      id: 'merit-crop-insurance',
      kind: 'catalog',
      type: 'insurance',
      icon: Icons.verified_user_outlined,
      shortLabel: 'Crop Insurance',
      org: 'PMFBY · Agriculture Insurance',
      kicker: 'Risk Protection',
      highlight: '1.5%–2% farmer premium for food & oilseed crops',
      title: 'Pradhan Mantri Fasal Bima Yojana',
      body:
          'Comprehensive crop insurance against unseasonal rain, floods, drought, and pest damage from sowing to post-harvest losses.',
      eligibility:
          'Loanee and non-loanee farmers growing notified crops in their Panchayat.',
      deadline: 'Seasonal Cut-off',
      district: 'ALL',
      link: 'https://pmfby.gov.in',
      linkLabel: 'Check Insurance Portal',
      seen: seenIds.contains('merit-crop-insurance'),
    ),
    StoryItem(
      id: 'merit-best-farmer',
      kind: 'catalog',
      type: 'award',
      icon: Icons.emoji_events_outlined,
      shortLabel: 'Farmer Awards',
      org: 'Karshaka Award · Govt. of Kerala',
      kicker: 'State Merit Recognition',
      highlight: 'Cash prizes, state medals & citations',
      title: 'Best Farmer & Karshaka Awards',
      body:
          'Annual recognition honouring outstanding paddy, vegetable, spice, dairy, organic, and young agri-innovators across Kerala districts.',
      eligibility:
          'Open to individual farmers, SHGs, and collectives nominated via Krishi Bhavan.',
      deadline: 'Annual Nominations',
      district: 'ALL',
      link: 'https://keralaagriculture.gov.in',
      linkLabel: 'View Award Criteria',
      seen: seenIds.contains('merit-best-farmer'),
    ),
    StoryItem(
      id: 'merit-nabard-kvk',
      kind: 'catalog',
      type: 'grant',
      icon: Icons.account_balance_outlined,
      shortLabel: 'NABARD / KVK',
      org: 'NABARD & Krishi Vigyan Kendra',
      kicker: 'Grants & Training',
      highlight: 'Infra grants for FPOs, storage & value addition',
      title: 'NABARD & KVK Grants',
      body:
          'Access capital grants for Farmer Producer Organisations (FPOs), cold storage, drying yards, drone demos, and free KVK hands-on workshops.',
      eligibility:
          'FPOs, cooperatives, agri-entrepreneurs & Krishi Vigyan Kendra trainees.',
      deadline: 'Open Applications',
      district: 'ALL',
      link: 'https://www.nabard.org',
      linkLabel: 'Visit NABARD Portal',
      seen: seenIds.contains('merit-nabard-kvk'),
    ),
    StoryItem(
      id: 'merit-organic',
      kind: 'catalog',
      type: 'merit',
      icon: Icons.eco_outlined,
      shortLabel: 'Organic Merits',
      org: 'PKVY · Organic Kerala Mission',
      kicker: 'Certification & Premium',
      highlight: 'Cluster support & free PGS organic certification',
      title: 'Organic Farming Merits & Certification',
      body:
          'Transition to chemical-free cultivation with bio-input grants, soil health cards, PGS-India organic labelling, and higher direct-market pricing.',
      eligibility:
          'Individual plots or farmer clusters committed to 3-year organic conversion.',
      deadline: 'Open Enrollment',
      district: 'ALL',
      link: 'https://pgsindia-ncof.gov.in',
      linkLabel: 'Learn About Certification',
      seen: seenIds.contains('merit-organic'),
    ),
    StoryItem(
      id: 'merit-seed-subsidy',
      kind: 'catalog',
      type: 'seed',
      icon: Icons.grass_outlined,
      shortLabel: 'Seed Subsidies',
      org: 'State Seed Authority & KAU',
      kicker: 'Certified Seed Kits',
      highlight: 'Subsidised high-yield & heirloom seed distribution',
      title: 'Seed Subsidies & Native Seed Kits',
      body:
          'Collect certified Uma/Jyothi wetland paddy seeds, disease-resistant vegetable hybrids, and conserved native heirloom kits at subsidised rates.',
      eligibility:
          'Registered farmers through local Krishi Bhavan and Seed Sellers Corner.',
      deadline: 'Before Season Sowing',
      district: 'ALL',
      linkLabel: 'Done',
      seen: seenIds.contains('merit-seed-subsidy'),
    ),
  ];
}

List<StoryItem> buildStoriesList({
  required List<Map<String, dynamic>> liveNotices,
  required Set<String> seenIds,
  String? userDistrict,
}) {
  final pinnedNotice = liveNotices.isEmpty
      ? null
      : liveNotices.firstWhere(
          (n) => n['pinned'] == true,
          orElse: () => liveNotices.first,
        );

  final kbFirst = pinnedNotice != null
      ? _noticeToStory(pinnedNotice, seenIds: seenIds, pinnedFirst: true)
      : StoryItem(
          id: 'kb-official-hub',
          kind: 'catalog',
          type: 'scheme',
          icon: Icons.account_balance_outlined,
          shortLabel: 'Krishi Bhavan',
          org: userDistrict != null && userDistrict.isNotEmpty
              ? 'Krishi Bhavan, $userDistrict'
              : 'Kerala Krishi Bhavan Network',
          kicker: 'Official Channel',
          highlight: 'Schemes, weather alerts & local camps',
          title: 'Krishi Bhavan Official Updates',
          body:
              'Follow this pinned channel for district weather advisories, subsidy windows, free soil testing camps, and official farmer notices.',
          eligibility: 'All farmers, vendors, and agri-workers in Kerala.',
          deadline: 'Always Active',
          district: userDistrict != null && userDistrict.isNotEmpty
              ? userDistrict
              : 'ALL',
          linkLabel: 'Done',
          pinnedFirst: true,
          seen: seenIds.contains('kb-official-hub'),
        );

  final extraNotices = liveNotices
      .where((n) =>
          pinnedNotice == null ||
          n['id']?.toString() != pinnedNotice['id']?.toString())
      .take(3)
      .map((n) => _noticeToStory(n, seenIds: seenIds))
      .toList();

  return [kbFirst, ...extraNotices, ..._catalogStories(seenIds)];
}
