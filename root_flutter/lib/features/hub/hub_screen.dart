import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/components/location_picker.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Seller Storefront & Agricultural Work Hub (`/api/products` + `/api/work`).
class HubScreen extends StatefulWidget {
  const HubScreen({super.key});

  @override
  State<HubScreen> createState() => _HubScreenState();
}

class _HubScreenState extends State<HubScreen> {
  int _tab = 0; // 0 = My Listings, 1 = Farm Work & Labor
  List<Map<String, dynamic>> _jobs = [];
  bool _loadingJobs = false;
  String? _jobsError;

  @override
  void initState() {
    super.initState();
    _loadJobs();
  }

  Future<void> _loadJobs() async {
    setState(() {
      _loadingJobs = true;
      _jobsError = null;
    });
    try {
      final raw = await context.read<AppState>().api.get('/work') as List;
      _jobs = raw.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    } catch (e) {
      _jobsError = '$e';
    } finally {
      if (mounted) setState(() => _loadingJobs = false);
    }
  }

  Future<void> _addListing() async {
    final app = context.read<AppState>();
    if (!app.isLoggedIn) return;
    final nameCtrl = TextEditingController();
    final priceCtrl = TextEditingController();
    final stockCtrl = TextEditingController(text: '10');
    final unitCtrl = TextEditingController(text: 'kg');
    final descCtrl = TextEditingController();
    String category = 'Vegetables';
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
                const Text('Add Marketplace Listing',
                    style:
                        TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                TextField(
                    controller: nameCtrl,
                    decoration: const InputDecoration(labelText: 'Item Name *')),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: category,
                  decoration: const InputDecoration(labelText: 'Category'),
                  items: const [
                    'Fruits',
                    'Vegetables',
                    'Grains',
                    'Seeds',
                    'Agri-Rentals',
                    'Spices',
                    'Dairy',
                    'Other',
                  ]
                      .map((c) => DropdownMenuItem(value: c, child: Text(c)))
                      .toList(),
                  onChanged: (v) => setLocal(() => category = v ?? 'Vegetables'),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    Expanded(
                      child: TextField(
                        controller: priceCtrl,
                        keyboardType: const TextInputType.numberWithOptions(
                            decimal: true),
                        decoration: InputDecoration(
                            labelText: 'Price (${app.moneySymbol}) *'),
                      ),
                    ),
                    const SizedBox(width: 8),
                    Expanded(
                      child: TextField(
                        controller: unitCtrl,
                        decoration: const InputDecoration(labelText: 'Unit *'),
                      ),
                    ),
                  ],
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: stockCtrl,
                  keyboardType:
                      const TextInputType.numberWithOptions(decimal: true),
                  decoration: const InputDecoration(labelText: 'Stock *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: descCtrl,
                  maxLines: 2,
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
                            await app.api.post('/products', {
                              'name': nameCtrl.text.trim(),
                              'category': category,
                              'price': double.tryParse(priceCtrl.text.trim()) ?? 0,
                              'unit': unitCtrl.text.trim(),
                              'stock': double.tryParse(stockCtrl.text.trim()) ?? 1,
                              'description': descCtrl.text.trim(),
                            });
                            await app.loadProducts();
                            if (ctx.mounted) Navigator.of(ctx).pop();
                          } catch (e) {
                            setLocal(() => busy = false);
                            if (ctx.mounted) {
                              ScaffoldMessenger.of(ctx).showSnackBar(
                                SnackBar(content: Text('$e')),
                              );
                            }
                          }
                        },
                  child: Text(busy ? 'Publishing…' : 'List on Marketplace'),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }

  Future<void> _addJob() async {
    final app = context.read<AppState>();
    if (!app.isLoggedIn) return;
    final titleCtrl = TextEditingController();
    final rateCtrl = TextEditingController();
    final phoneCtrl = TextEditingController();
    final notesCtrl = TextEditingController();
    String skill = 'General Farm Labor';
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
                const Text('Post Farm Work / Labor',
                    style:
                        TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                TextField(
                    controller: titleCtrl,
                    decoration:
                        const InputDecoration(labelText: 'Service / Crew Title *')),
                const SizedBox(height: 10),
                DropdownButtonFormField<String>(
                  initialValue: skill,
                  decoration: const InputDecoration(labelText: 'Skill Type'),
                  items: const [
                    'Harvesting',
                    'Planting',
                    'Land Prep',
                    'Spraying & Drone',
                    'Irrigation',
                    'General Farm Labor',
                  ]
                      .map((s) => DropdownMenuItem(value: s, child: Text(s)))
                      .toList(),
                  onChanged: (v) =>
                      setLocal(() => skill = v ?? 'General Farm Labor'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: rateCtrl,
                  keyboardType: TextInputType.number,
                  decoration: InputDecoration(
                      labelText: 'Rate per day (${app.moneySymbol}) *'),
                ),
                const SizedBox(height: 10),
                TextField(
                  controller: phoneCtrl,
                  keyboardType: TextInputType.phone,
                  decoration:
                      const InputDecoration(labelText: 'Contact Phone *'),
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
                    controller: notesCtrl,
                    maxLines: 2,
                    decoration:
                        const InputDecoration(labelText: 'Notes (optional)')),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: busy
                      ? null
                      : () async {
                          setLocal(() => busy = true);
                          try {
                            await app.api.post('/work', {
                              'title': titleCtrl.text.trim(),
                              'skillType': skill,
                              'rate': double.tryParse(rateCtrl.text.trim()) ?? 0,
                              'rateUnit': 'day',
                              'phone': phoneCtrl.text.trim(),
                              'district': district,
                              'subDistrict': subDistrict,
                              'notes': notesCtrl.text.trim(),
                            });
                            if (ctx.mounted) Navigator.of(ctx).pop();
                            await _loadJobs();
                          } catch (e) {
                            setLocal(() => busy = false);
                            if (ctx.mounted) {
                              ScaffoldMessenger.of(ctx).showSnackBar(
                                SnackBar(content: Text('$e')),
                              );
                            }
                          }
                        },
                  child: Text(busy ? 'Posting…' : 'Post Work Listing'),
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
    final app = context.watch<AppState>();
    final uid = '${app.user?['id'] ?? ''}';
    final myListings =
        app.products.where((p) => '${p['farmerId']}' == uid).toList();

    return Scaffold(
      appBar: AppBar(
        title: const Text('Seller & Work Hub'),
        backgroundColor: RootColors.card,
      ),
      floatingActionButton: app.isLoggedIn
          ? FloatingActionButton.extended(
              onPressed: _tab == 0 ? _addListing : _addJob,
              backgroundColor: RootColors.green,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.add_rounded),
              label: Text(_tab == 0 ? 'Add Product' : 'Post Work'),
            )
          : null,
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          SegmentedButton<int>(
            segments: [
              ButtonSegment(
                  value: 0, label: Text('My Listings (${myListings.length})')),
              ButtonSegment(
                  value: 1, label: Text('Farm Work (${_jobs.length})')),
            ],
            selected: {_tab},
            onSelectionChanged: (s) => setState(() => _tab = s.first),
          ),
          const SizedBox(height: 14),
          if (_tab == 0) ...[
            if (myListings.isEmpty)
              const RootEmptyView(
                icon: Icons.storefront_outlined,
                title: 'No listings yet',
                subtitle: 'Tap "Add Product" to sell produce, seeds, or rentals.',
              )
            else
              ...myListings.map((p) => Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      title: Text('${p['name'] ?? ''}',
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          '${app.moneySymbol} ${p['price']} / ${p['unit']} · Stock: ${p['stock']}'),
                      trailing: IconButton(
                        icon: const Icon(Icons.delete_outline_rounded,
                            color: RootColors.red),
                        onPressed: () async {
                          await app.api.delete('/products/${p['id']}');
                          await app.loadProducts();
                        },
                      ),
                    ),
                  )),
          ] else ...[
            if (_loadingJobs)
              const RootLoadingView()
            else if (_jobsError != null)
              RootErrorView(message: _jobsError!, onRetry: _loadJobs)
            else if (_jobs.isEmpty)
              const RootEmptyView(
                icon: Icons.work_outline_rounded,
                title: 'No work listings yet',
                subtitle: 'Post available farm labor crews or agri-services.',
              )
            else
              ..._jobs.map((w) => Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    child: ListTile(
                      title: Text('${w['title'] ?? ''}',
                          style: const TextStyle(fontWeight: FontWeight.w700)),
                      subtitle: Text(
                          '${w['skillType'] ?? ''} · ${app.moneySymbol} ${w['rate']}/${w['rateUnit'] ?? 'day'}\n${[w['subDistrict'], w['district']].where((e) => e != null && '$e'.isNotEmpty).join(', ')} · ${w['phone'] ?? ''}'),
                      isThreeLine: true,
                    ),
                  )),
          ],
        ],
      ),
    );
  }
}
