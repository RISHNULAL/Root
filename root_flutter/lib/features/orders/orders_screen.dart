import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/widgets/state_views.dart';
import '../../state/app_state.dart';

/// Buyer & Seller Orders screen backed by `/api/orders/buyer` and `/api/orders/seller`.
class OrdersScreen extends StatefulWidget {
  const OrdersScreen({super.key});

  @override
  State<OrdersScreen> createState() => _OrdersScreenState();
}

class _OrdersScreenState extends State<OrdersScreen> {
  int _tab = 0; // 0 = My Orders (Buyer), 1 = Incoming Orders (Seller)
  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _buyerOrders = [];
  List<Map<String, dynamic>> _sellerOrders = [];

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
      if (!app.isLoggedIn) {
        _buyerOrders = [];
        _sellerOrders = [];
      } else {
        final b = await app.api.get('/orders/buyer');
        final s = await app.api.get('/orders/seller');
        _buyerOrders = _extractList(b);
        _sellerOrders = _extractList(s);
      }
    } catch (e) {
      _error = '$e';
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  List<Map<String, dynamic>> _extractList(dynamic raw) {
    final list = raw is List
        ? raw
        : raw is Map && raw['orders'] is List
            ? raw['orders'] as List
            : const [];
    return list.map((e) => Map<String, dynamic>.from(e as Map)).toList();
  }

  Future<void> _updateStatus(String id, String nextStatus) async {
    final app = context.read<AppState>();
    try {
      await app.api.patch('/orders/$id/status', {'status': nextStatus});
      await _load();
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context)
            .showSnackBar(SnackBar(content: Text('$e')));
      }
    }
  }

  Future<void> _cancelOrder(String id) async {
    final app = context.read<AppState>();
    try {
      await app.api.post('/orders/$id/cancel', {});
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
    final items = _tab == 0 ? _buyerOrders : _sellerOrders;
    return Scaffold(
      appBar: AppBar(
        title: const Text('My Orders'),
        backgroundColor: RootColors.card,
      ),
      body: RefreshIndicator(
        onRefresh: _load,
        child: ListView(
          padding: const EdgeInsets.all(16),
          children: [
            SegmentedButton<int>(
              segments: [
                ButtonSegment(
                    value: 0, label: Text('Bought (${_buyerOrders.length})')),
                ButtonSegment(
                    value: 1, label: Text('Sold (${_sellerOrders.length})')),
              ],
              selected: {_tab},
              onSelectionChanged: (s) => setState(() => _tab = s.first),
            ),
            const SizedBox(height: 14),
            if (!app.isLoggedIn)
              const RootEmptyView(
                icon: Icons.lock_outline_rounded,
                title: 'Sign in to view your orders',
              )
            else if (_loading)
              const RootLoadingView()
            else if (_error != null)
              RootErrorView(message: _error!, onRetry: _load)
            else if (items.isEmpty)
              RootEmptyView(
                icon: Icons.inventory_2_outlined,
                title: _tab == 0 ? 'No orders placed yet' : 'No incoming orders',
              )
            else
              ...items.map((o) {
                final status = '${o['status'] ?? ''}'.toUpperCase();
                return Padding(
                  padding: const EdgeInsets.only(bottom: 10),
                  child: Card(
                    child: Padding(
                      padding: const EdgeInsets.all(14),
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Row(
                            children: [
                              Expanded(
                                child: Text(
                                  '${o['productName'] ?? 'Order'}',
                                  style: const TextStyle(
                                      fontWeight: FontWeight.w800,
                                      fontSize: 15),
                                ),
                              ),
                              Chip(
                                label: Text(status,
                                    style: const TextStyle(fontSize: 10.5)),
                                backgroundColor: RootColors.soft,
                                side: BorderSide.none,
                                visualDensity: VisualDensity.compact,
                              ),
                            ],
                          ),
                          const SizedBox(height: 4),
                          Text(
                            'Qty: ${o['quantity'] ?? 1} ${o['unit'] ?? ''} · ${app.moneySymbol} ${o['total'] ?? 0}',
                            style: const TextStyle(
                                color: RootColors.muted, fontSize: 13),
                          ),
                          const SizedBox(height: 8),
                          if (_tab == 0 && status == 'PENDING_PAYMENT')
                            OutlinedButton(
                              onPressed: () => _cancelOrder('${o['id']}'),
                              child: const Text('Cancel Order'),
                            ),
                          if (_tab == 0 && status == 'SHIPPED')
                            ElevatedButton(
                              onPressed: () =>
                                  _updateStatus('${o['id']}', 'DELIVERED'),
                              child: const Text('Confirm Delivery'),
                            ),
                          if (_tab == 1 && status == 'PLACED')
                            Row(
                              children: [
                                ElevatedButton(
                                  onPressed: () =>
                                      _updateStatus('${o['id']}', 'SHIPPED'),
                                  child: const Text('Mark Shipped'),
                                ),
                                const SizedBox(width: 8),
                                OutlinedButton(
                                  onPressed: () =>
                                      _updateStatus('${o['id']}', 'REJECTED'),
                                  child: const Text('Reject'),
                                ),
                              ],
                            ),
                        ],
                      ),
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
