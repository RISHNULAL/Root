import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Read-only Blockchain Ledger Explorer backed by `/api/chain` and `/api/chain/verify`.
class LedgerScreen extends StatefulWidget {
  const LedgerScreen({super.key});

  @override
  State<LedgerScreen> createState() => _LedgerScreenState();
}

class _LedgerScreenState extends State<LedgerScreen> {
  bool _loading = true;
  String? _error;
  bool _valid = false;
  int _height = 0;
  int _difficulty = 0;
  List<Map<String, dynamic>> _blocks = [];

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
      final api = context.read<AppState>().api;
      final res = await Future.wait([
        api.get('/chain?limit=30'),
        api.get('/chain/verify'),
      ]);
      final chainMap = Map<String, dynamic>.from(res[0] as Map);
      final verifyMap = Map<String, dynamic>.from(res[1] as Map);
      _height = (chainMap['height'] as num?)?.toInt() ?? 0;
      _difficulty = (chainMap['difficulty'] as num?)?.toInt() ?? 0;
      _valid = verifyMap['valid'] == true;
      _blocks = (chainMap['blocks'] as List? ?? const [])
          .map((e) => Map<String, dynamic>.from(e as Map))
          .toList();
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  String _shortHash(dynamic h) {
    final s = '${h ?? ''}';
    return s.length > 20 ? '${s.substring(0, 20)}…' : s;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Blockchain Ledger'),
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
                : ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      Card(
                        color: _valid ? RootColors.soft : RootColors.redSoft,
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Row(
                            children: [
                              Icon(
                                _valid
                                    ? Icons.verified_user_rounded
                                    : Icons.error_outline_rounded,
                                color:
                                    _valid ? RootColors.green : RootColors.red,
                                size: 30,
                              ),
                              const SizedBox(width: 12),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      _valid
                                          ? 'Ledger Integrity: VALID'
                                          : 'Ledger Integrity: CHECK FAILED',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                          fontSize: 15),
                                    ),
                                    Text(
                                      'Height: $_height blocks · Difficulty: $_difficulty',
                                      style: const TextStyle(
                                          color: RootColors.muted,
                                          fontSize: 12.5),
                                    ),
                                  ],
                                ),
                              ),
                            ],
                          ),
                        ),
                      ),
                      const SizedBox(height: 14),
                      if (_blocks.isEmpty)
                        const RootEmptyView(
                          icon: Icons.link_outlined,
                          title: 'No blocks recorded yet',
                        )
                      else
                        ..._blocks.map((b) {
                          final txs = (b['transactions'] as List? ?? const []);
                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            child: Padding(
                              padding: const EdgeInsets.all(14),
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Row(
                                    children: [
                                      Text(
                                        'Block #${b['index']}',
                                        style: const TextStyle(
                                          fontWeight: FontWeight.w800,
                                          fontSize: 15,
                                        ),
                                      ),
                                      const Spacer(),
                                      Chip(
                                        label: Text('${txs.length} tx',
                                            style:
                                                const TextStyle(fontSize: 11)),
                                        backgroundColor: RootColors.soft,
                                        side: BorderSide.none,
                                        visualDensity: VisualDensity.compact,
                                      ),
                                    ],
                                  ),
                                  const SizedBox(height: 6),
                                  Text('Hash: ${_shortHash(b['hash'])}',
                                      style: const TextStyle(
                                          fontFamily: 'monospace',
                                          fontSize: 11.5,
                                          color: RootColors.greenDark)),
                                  Text(
                                      'Prev: ${_shortHash(b['previousHash'])}',
                                      style: const TextStyle(
                                          fontFamily: 'monospace',
                                          fontSize: 11.5,
                                          color: RootColors.muted)),
                                ],
                              ),
                            ),
                          );
                        }),
                    ],
                  ),
      ),
    );
  }
}
