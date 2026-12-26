import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../state/app_state.dart';
import '../../utils/youtube.dart';

/// Mobile Product Detail & Order screen backed by `/api/products/:id` and `POST /api/orders`.
class ProductDetailScreen extends StatefulWidget {
  final Map<String, dynamic> product;
  const ProductDetailScreen({super.key, required this.product});

  @override
  State<ProductDetailScreen> createState() => _ProductDetailScreenState();
}

class _ProductDetailScreenState extends State<ProductDetailScreen> {
  final _qtyCtrl = TextEditingController(text: '1');
  final _addrCtrl = TextEditingController();
  final _phoneCtrl = TextEditingController();
  String _paymentMethod = 'cod';
  bool _busy = false;
  String? _error;

  @override
  void dispose() {
    _qtyCtrl.dispose();
    _addrCtrl.dispose();
    _phoneCtrl.dispose();
    super.dispose();
  }

  Future<void> _placeOrder() async {
    final app = context.read<AppState>();
    if (!app.isLoggedIn) {
      setState(() => _error = 'Please sign in first to place an order.');
      return;
    }
    final qty = double.tryParse(_qtyCtrl.text.trim()) ?? 0;
    if (qty <= 0) {
      setState(() => _error = 'Enter a valid quantity.');
      return;
    }
    setState(() {
      _busy = true;
      _error = null;
    });
    try {
      await app.api.post('/orders', {
        'productId': widget.product['id'],
        'quantity': qty,
        'paymentMethod': _paymentMethod,
        'deliveryAddress': _addrCtrl.text.trim(),
        'phone': _phoneCtrl.text.trim(),
        'district': app.user?['district'] ?? '',
        'subDistrict': app.user?['subDistrict'] ?? '',
      });
      await app.loadProducts();
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Order placed successfully!')),
      );
      Navigator.of(context).pop(true);
    } catch (e) {
      setState(() => _error = '$e');
    } finally {
      if (mounted) setState(() => _busy = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final app = context.watch<AppState>();
    final p = widget.product;
    final photos = (p['photos'] as List? ?? const []).map((e) => '$e').toList();
    final price = double.tryParse('${p['price'] ?? 0}') ?? 0;
    final qty = double.tryParse(_qtyCtrl.text.trim()) ?? 1;
    final total = (qty > 0 ? qty : 0) * price;
    final isOwner = app.user != null && '${app.user!['id']}' == '${p['farmerId']}';

    return Scaffold(
      appBar: AppBar(
        title: Text('${p['name'] ?? 'Listing'}'),
        backgroundColor: RootColors.card,
      ),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          if (photos.isNotEmpty)
            ClipRRect(
              borderRadius: BorderRadius.circular(18),
              child: Image.network(
                resolveMediaUrl(app.api.baseUrl, photos.first),
                height: 220,
                width: double.infinity,
                fit: BoxFit.cover,
                errorBuilder: (_, _, _) => _placeholder(),
              ),
            )
          else
            _placeholder(),
          const SizedBox(height: 14),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      Chip(
                        label: Text('${p['category'] ?? 'Produce'}'),
                        backgroundColor: RootColors.soft,
                        side: BorderSide.none,
                        visualDensity: VisualDensity.compact,
                      ),
                      const Spacer(),
                      Text(
                        'Stock: ${p['stock'] ?? 0} ${p['unit'] ?? ''}',
                        style: const TextStyle(
                          fontSize: 12.5,
                          color: RootColors.muted,
                          fontWeight: FontWeight.w600,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    '${p['name'] ?? ''}',
                    style: const TextStyle(
                      fontSize: 21,
                      fontWeight: FontWeight.w800,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    '${app.moneySymbol} ${p['price']} / ${p['unit'] ?? 'unit'}',
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w800,
                      color: RootColors.green,
                    ),
                  ),
                  const SizedBox(height: 8),
                  Text(
                    'Seller: ${p['farmerName'] ?? 'Local Farmer'} · ${[p['subDistrict'], p['district']].where((e) => e != null && '$e'.isNotEmpty).join(', ')}',
                    style: const TextStyle(
                      color: RootColors.muted,
                      fontSize: 13,
                    ),
                  ),
                  if (p['description'] != null &&
                      '${p['description']}'.isNotEmpty) ...[
                    const SizedBox(height: 10),
                    Text('${p['description']}'),
                  ],
                ],
              ),
            ),
          ),
          const SizedBox(height: 14),
          if (!isOwner)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.stretch,
                  children: [
                    const Text(
                      'Place Order',
                      style:
                          TextStyle(fontSize: 16, fontWeight: FontWeight.w800),
                    ),
                    const SizedBox(height: 10),
                    if (_error != null) ...[
                      Text(_error!,
                          style: const TextStyle(color: RootColors.red)),
                      const SizedBox(height: 8),
                    ],
                    TextField(
                      controller: _qtyCtrl,
                      keyboardType:
                          const TextInputType.numberWithOptions(decimal: true),
                      decoration: InputDecoration(
                        labelText: 'Quantity (${p['unit'] ?? 'unit'})',
                      ),
                      onChanged: (_) => setState(() {}),
                    ),
                    const SizedBox(height: 10),
                    DropdownButtonFormField<String>(
                      initialValue: _paymentMethod,
                      decoration:
                          const InputDecoration(labelText: 'Payment Method'),
                      items: const [
                        DropdownMenuItem(
                            value: 'cod', child: Text('Cash on Delivery (COD)')),
                        DropdownMenuItem(
                            value: 'wallet',
                            child: Text('Demo Wallet / Escrow')),
                      ],
                      onChanged: (v) =>
                          setState(() => _paymentMethod = v ?? 'cod'),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _addrCtrl,
                      decoration: const InputDecoration(
                        labelText: 'Delivery Address / Landmark',
                      ),
                    ),
                    const SizedBox(height: 10),
                    TextField(
                      controller: _phoneCtrl,
                      keyboardType: TextInputType.phone,
                      decoration: const InputDecoration(
                        labelText: 'Contact Phone',
                      ),
                    ),
                    const SizedBox(height: 14),
                    ElevatedButton(
                      onPressed: _busy ? null : _placeOrder,
                      child: Text(
                        _busy
                            ? 'Placing Order…'
                            : 'Order · ${app.moneySymbol} ${total.toStringAsFixed(2)}',
                      ),
                    ),
                  ],
                ),
              ),
            )
          else
            ElevatedButton.icon(
              style: ElevatedButton.styleFrom(backgroundColor: RootColors.red),
              onPressed: () async {
                await app.api.delete('/products/${p['id']}');
                await app.loadProducts();
                if (context.mounted) Navigator.of(context).pop(true);
              },
              icon: const Icon(Icons.delete_outline_rounded),
              label: const Text('Remove My Listing'),
            ),
        ],
      ),
    );
  }

  Widget _placeholder() => Container(
        height: 180,
        decoration: BoxDecoration(
          color: RootColors.soft,
          borderRadius: BorderRadius.circular(18),
        ),
        child: const Center(
          child: Icon(Icons.eco_outlined, size: 54, color: RootColors.green),
        ),
      );
}
