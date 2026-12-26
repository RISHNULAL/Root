import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Krishi Bhavan Officer Farmer Directory (`GET /api/officer/farmers`).
class OfficerFarmersScreen extends StatefulWidget {
  const OfficerFarmersScreen({super.key});

  @override
  State<OfficerFarmersScreen> createState() => _OfficerFarmersScreenState();
}

class _OfficerFarmersScreenState extends State<OfficerFarmersScreen> {
  List<Map<String, dynamic>> _farmers = [];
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
      final raw = await context.read<AppState>().api.get('/officer/farmers');
      final list = raw is List
          ? raw
          : raw is Map && raw['farmers'] is List
              ? raw['farmers'] as List
              : const [];
      _farmers = list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _toggleMentor(Map<String, dynamic> farmer) async {
    final app = context.read<AppState>();
    final next = !(farmer['is_mentor'] == true || farmer['isMentor'] == true);
    try {
      await app.api.post('/officer/mentors/${farmer['id']}', {
        'is_mentor': next,
        'mentor_scope': 'district',
      });
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$e')));
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    if (!app.isOfficer && !app.isAdmin) {
      return Scaffold(
        appBar: AppBar(title: const Text('District Farmers')),
        body: const Padding(
          padding: EdgeInsets.all(16),
          child: RootEmptyView(
            icon: Icons.lock_outline_rounded,
            title: 'Officer access required',
          ),
        ),
      );
    }

    return Scaffold(
      appBar: AppBar(
        title: const Text('District Farmers'),
        backgroundColor: RootColors.card,
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: _loading
            ? const RootLoadingView()
            : _error != null
                ? ListView(
                    padding: const EdgeInsets.all(16),
                    children: [RootErrorView(message: _error!, onRetry: _load)],
                  )
                : _farmers.isEmpty
                    ? ListView(
                        padding: const EdgeInsets.all(16),
                        children: const [
                          RootEmptyView(
                            icon: Icons.people_outline_rounded,
                            title: 'No farmers found in your area',
                          ),
                        ],
                      )
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _farmers.length,
                        itemBuilder: (_, i) {
                          final f = _farmers[i];
                          final isMentor = f['is_mentor'] == true ||
                              f['isMentor'] == true;
                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            child: ListTile(
                              title: Text('${f['name'] ?? ''}',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w700)),
                              subtitle: Text(
                                '${f['email'] ?? ''}\n${[f['panchayath'] ?? f['subDistrict'], f['district']].where((e) => e != null && '$e'.isNotEmpty).join(', ')}',
                              ),
                              isThreeLine: true,
                              trailing: OutlinedButton(
                                onPressed: () => _toggleMentor(f),
                                child: Text(isMentor ? 'Mentor ✓' : 'Make Mentor'),
                              ),
                            ),
                          );
                        },
                      ),
      ),
    );
  }
}
