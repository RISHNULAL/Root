import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Seed Exchange screen backed by `GET/POST /api/seeds`.
class SeedsScreen extends StatefulWidget {
  const SeedsScreen({super.key});

  @override
  State<SeedsScreen> createState() => _SeedsScreenState();
}

class _SeedsScreenState extends State<SeedsScreen> {
  List<Map<String, dynamic>> _seeds = [];
  bool _loading = true;
  String? _error;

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
      final raw = await context.read<AppState>().api.get('/seeds') as List;
      _seeds = raw.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _showCreate() async {
    final app = context.read<AppState>();
    if (!app.isLoggedIn) return;
    final cropCtrl = TextEditingController();
    final varCtrl = TextEditingController();
    final qtyCtrl = TextEditingController();
    final wantsCtrl = TextEditingController();
    final descCtrl = TextEditingController();
    String mode = 'give';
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
                const Text('Share / Swap Seeds',
                    style:
                        TextStyle(fontSize: 18, fontWeight: FontWeight.w800)),
                const SizedBox(height: 12),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'give', label: Text('Give Away')),
                    ButtonSegment(value: 'swap', label: Text('Swap')),
                  ],
                  selected: {mode},
                  onSelectionChanged: (s) => setLocal(() => mode = s.first),
                ),
                const SizedBox(height: 10),
                TextField(
                    controller: cropCtrl,
                    decoration: const InputDecoration(labelText: 'Crop *')),
                const SizedBox(height: 10),
                TextField(
                    controller: varCtrl,
                    decoration:
                        const InputDecoration(labelText: 'Variety (optional)')),
                const SizedBox(height: 10),
                TextField(
                    controller: qtyCtrl,
                    decoration: const InputDecoration(
                        labelText: 'Quantity (e.g. 500g) *')),
                if (mode == 'swap') ...[
                  const SizedBox(height: 10),
                  TextField(
                      controller: wantsCtrl,
                      decoration: const InputDecoration(
                          labelText: 'Wanted in Exchange *')),
                ],
                const SizedBox(height: 10),
                TextField(
                    controller: descCtrl,
                    maxLines: 2,
                    decoration: const InputDecoration(
                        labelText: 'Notes (optional)')),
                const SizedBox(height: 14),
                ElevatedButton(
                  onPressed: busy
                      ? null
                      : () async {
                          setLocal(() => busy = true);
                          try {
                            await app.api.post('/seeds', {
                              'crop': cropCtrl.text.trim(),
                              'variety': varCtrl.text.trim(),
                              'quantity': qtyCtrl.text.trim(),
                              'mode': mode,
                              'wants': wantsCtrl.text.trim(),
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
                  child: Text(busy ? 'Posting…' : 'Post Seed Listing'),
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
    return Scaffold(
      appBar: AppBar(
        title: const Text('Seed Exchange'),
        backgroundColor: RootColors.card,
      ),
      floatingActionButton: app.isLoggedIn
          ? FloatingActionButton.extended(
              onPressed: _showCreate,
              backgroundColor: RootColors.green,
              foregroundColor: Colors.white,
              icon: const Icon(Icons.grass_rounded),
              label: const Text('Share Seeds'),
            )
          : null,
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const RootLoadingView()
            : _error != null
                ? ListView(
                    padding: const EdgeInsets.all(16),
                    children: [RootErrorView(message: _error!, onRetry: _load)],
                  )
                : _seeds.isEmpty
                    ? ListView(
                        padding: const EdgeInsets.all(16),
                        children: const [
                          RootEmptyView(
                            icon: Icons.grass_outlined,
                            title: 'No seed listings yet',
                            subtitle:
                                'Share heirloom seeds or swap varieties with local farmers.',
                          ),
                        ],
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _seeds.length,
                        itemBuilder: (_, i) {
                          final s = _seeds[i];
                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            child: ListTile(
                              title: Text(
                                '${s['crop'] ?? ''} ${s['variety'] ?? ''}'.trim(),
                                style: const TextStyle(
                                    fontWeight: FontWeight.w700),
                              ),
                              subtitle: Text(
                                '${s['mode'] == 'swap' ? 'Swap' : 'Give Away'} · ${s['quantity'] ?? ''} · ${s['district'] ?? ''}',
                              ),
                            ),
                          );
                        },
                      ),
      ),
    );
  }
}
