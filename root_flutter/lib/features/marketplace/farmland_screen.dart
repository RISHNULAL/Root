import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/components/location_picker.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Farmland Lease / Land Exchange screen backed by `/api/farmland`.
class FarmlandScreen extends StatefulWidget {
  const FarmlandScreen({super.key});

  @override
  State<FarmlandScreen> createState() => _FarmlandScreenState();
}

class _FarmlandScreenState extends State<FarmlandScreen> {
  List<Map<String, dynamic>> _items = [];
  bool _loading = true;
  String? _error;
  String _typeFilter = '';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final app = context.read<AppState>();
      final qs = _typeFilter.isEmpty ? '' : '?type=$_typeFilter';
      final raw = await app.api.get('/farmland$qs') as List;
      _items = raw.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _showCreateSheet() async {
    final app = context.read<AppState>();
    if (!app.isLoggedIn) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Please sign in first.')),
      );
      return;
    }
    final titleCtrl = TextEditingController();
    final areaCtrl = TextEditingController();
    final priceCtrl = TextEditingController();
    final soilCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String type = 'offer';
    String district = '${app.user?['district'] ?? ''}';
    String subDistrict = '${app.user?['subDistrict'] ?? ''}';
    bool busy = false;

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: RootColors.card,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(22)),
      ),
      builder: (ctx) => StatefulBuilder(
        builder: (ctx, setLocal) => Padding(
          padding: EdgeInsets.fromLTRB(
            18,
            16,
            18,
            MediaQuery.of(ctx).viewInsets.bottom + 20,
          ),
          child: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                const Text('Post Farmland / Lease',
                    style:
                        TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'offer', label: Text('Land Available')),
                    ButtonSegment(value: 'request', label: Text('Need Land')),
                  ],
                  selected: {type},
                  onSelectionChanged: (s) => setLocal(() => type = s.first),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: titleCtrl,
                  decoration: const InputDecoration(labelText: 'Title *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: areaCtrl,
                  decoration: const InputDecoration(
                      labelText: 'Area / Size (e.g. 2 acres) *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: priceCtrl,
                  decoration: const InputDecoration(
                      labelText: 'Price / Rent / Budget'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: soilCtrl,
                  decoration: const InputDecoration(
                      labelText: 'Soil & Water Info (optional)'),
                ),
                const SizedBox(height: 10),
                KeralaLocationPicker(
                  district: district,
                  subDistrict: subDistrict,
                  onDistrictChanged: (v) => setLocal(() => district = v),
                  onSubDistrictChanged: (v) => setLocal(() => subDistrict = v),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: descCtrl,
                  maxLines: 3,
                  decoration:
                      const InputDecoration(labelText: 'Description (optional)'),
                ),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: busy
                      ? null
                      : () async {
                          setLocal(() => busy = true);
                          try {
                            await app.api.post('/farmland', {
                              'type': type,
                              'title': titleCtrl.text.trim(),
                              'area': areaCtrl.text.trim(),
                              'priceText': priceCtrl.text.trim().isEmpty
                                  ? 'Open to Negotiate'
                                  : priceCtrl.text.trim(),
                              'soilWater': soilCtrl.text.trim(),
                              'district': district,
                              'subDistrict': subDistrict,
                              'description': descCtrl.text.trim(),
                            });
                            if (ctx.mounted) Navigator.of(ctx).pop();
                            await _load();
                          } catch (e) {
                            setLocal(() => busy = false);
                            if (ctx.mounted) {
                              ScaffoldMessenger.of(ctx).showSnackBar(
                                SnackBar(content: Text('$e')),
                              );
                            }
                          }
                        },
                  child: Text(busy ? 'Posting…' : 'Publish'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Farmland / Lease'),
        backgroundColor: RootColors.card,
      ),
      floatingActionButton: FloatingActionButton.extended(
        onPressed: _showCreateSheet,
        backgroundColor: RootColors.green,
        foregroundColor: Colors.white,
        icon: const Icon(Icons.add_rounded),
        label: const Text('Post Land'),
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            Wrap(
              spacing: 8,
              children: [
                ChoiceChip(
                  label: const Text('All'),
                  selected: _typeFilter.isEmpty,
                  onSelected: (_) {
                    _typeFilter = '';
                    _load();
                  },
                ),
                ChoiceChip(
                  label: const Text('Land Available'),
                  selected: _typeFilter == 'offer',
                  onSelected: (_) {
                    _typeFilter = 'offer';
                    _load();
                  },
                ),
                ChoiceChip(
                  label: const Text('Need Land'),
                  selected: _typeFilter == 'request',
                  onSelected: (_) {
                    _typeFilter = 'request';
                    _load();
                  },
                ),
              ],
            ),
            const SizedBox(height: 12),
            if (_loading)
              const RootLoadingView()
            else if (_error != null)
              RootErrorView(message: _error!, onRetry: _load)
            else if (_items.isEmpty)
              const RootEmptyView(
                icon: Icons.landscape_outlined,
                title: 'No farmland listings yet',
                subtitle: 'Post available farmland or a lease request.',
              )
            else
              ..._items.map(
                (f) => Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Chip(
                                label: Text(
                                  f['type'] == 'request'
                                      ? 'Need Land'
                                      : 'Available',
                                  style: const TextStyle(fontSize: 11.5),
                                ),
                                backgroundColor: f['type'] == 'request'
                                    ? RootColors.amberSoft
                                    : RootColors.soft,
                                side: BorderSide.none,
                                visualDensity: VisualDensity.compact,
                              ),
                              const Spacer(),
                              Text(
                                '${f['area'] ?? ''}',
                                style: const TextStyle(
                                  fontWeight: FontWeight.w700,
                                  color: RootColors.green,
                                ),
                              ),
                            ],
                          ),
                          const SizedBox(height: 6),
                          Text(
                            '${f['title'] ?? ''}',
                            style: const TextStyle(
                              fontWeight: FontWeight.w800,
                              fontSize: 15.5,
                            ),
                          ),
                          const SizedBox(height: 4),
                          Text(
                            '${f['priceText'] ?? ''} · ${[f['panchayath'], f['district']].where((e) => e != null && '$e'.isNotEmpty).join(', ')}',
                            style: const TextStyle(
                                color: RootColors.muted, fontSize: 12.5),
                          ),
                          if (f['description'] != null &&
                              '${f['description']}'.isNotEmpty) ...[
                            const SizedBox(height: 6),
                            Text('${f['description']}'),
                          ],
                        ],
                      ),
                    ),
                  ),
                ),
              ),
          ],
        ),
      ),
    );
  }
}
