import 'package:flutter/material.dart';
import 'package:provider/provider.dart';
import '../../core/theme/root_theme.dart';
import '../../shared/components/location_picker.dart';
import '../../state/app_state.dart';

/// Edit profile & Kerala location sheet backed by `PATCH /api/me/profile`.
Future<void> showEditProfileSheet(BuildContext context) {
  final app = context.read<AppState>();
  final u = app.user ?? {};
  final nameCtrl = TextEditingController(text: '${u['name'] ?? ''}');
  final placeCtrl = TextEditingController(text: '${u['place'] ?? ''}');
  final farmCtrl = TextEditingController(text: '${u['farmName'] ?? ''}');
  final cropsCtrl = TextEditingController(
    text: (u['crops'] as List? ?? const []).join(', '),
  );
  final bioCtrl = TextEditingController(text: '${u['bio'] ?? ''}');
  String district = '${u['district'] ?? ''}';
  String subDistrict = '${u['panchayath'] ?? u['subDistrict'] ?? ''}';
  bool busy = false;
  String? error;

  return showModalBottomSheet(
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
              Center(
                child: Container(
                  width: 38,
                  height: 4,
                  decoration: BoxDecoration(
                    color: RootColors.line,
                    borderRadius: BorderRadius.circular(4),
                  ),
                ),
              ),
              const SizedBox(height: 12),
              const Text(
                'Edit Profile & Location',
                style: TextStyle(fontSize: 18, fontWeight: FontWeight.w800),
              ),
              const SizedBox(height: 12),
              if (error != null) ...[
                Text(error!, style: const TextStyle(color: RootColors.red)),
                const SizedBox(height: 8),
              ],
              TextField(
                controller: nameCtrl,
                decoration: const InputDecoration(labelText: 'Full Name'),
              ),
              const SizedBox(height: 10),
              KeralaLocationPicker(
                district: district,
                subDistrict: subDistrict,
                required: false,
                onDistrictChanged: (v) => setLocal(() => district = v),
                onSubDistrictChanged: (v) => setLocal(() => subDistrict = v),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: placeCtrl,
                decoration:
                    const InputDecoration(labelText: 'Place / Ward (optional)'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: farmCtrl,
                decoration: const InputDecoration(
                    labelText: 'Farm / Store Name (optional)'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: cropsCtrl,
                decoration: const InputDecoration(
                    labelText: 'Crops (comma-separated, e.g. Paddy, Banana)'),
              ),
              const SizedBox(height: 10),
              TextField(
                controller: bioCtrl,
                maxLines: 3,
                decoration: const InputDecoration(labelText: 'About / Bio'),
              ),
              const SizedBox(height: 14),
              ElevatedButton(
                onPressed: busy
                    ? null
                    : () async {
                        setLocal(() {
                          busy = true;
                          error = null;
                        });
                        try {
                          await app.updateProfile({
                            'name': nameCtrl.text.trim(),
                            'district': district,
                            'subDistrict': subDistrict,
                            'place': placeCtrl.text.trim(),
                            'farmName': farmCtrl.text.trim(),
                            'crops': cropsCtrl.text
                                .split(',')
                                .map((s) => s.trim())
                                .where((s) => s.isNotEmpty)
                                .toList(),
                            'bio': bioCtrl.text.trim(),
                          });
                          if (ctx.mounted) Navigator.of(ctx).pop();
                        } catch (e) {
                          setLocal(() {
                            busy = false;
                            error = '$e';
                          });
                        }
                      },
                child: Text(busy ? 'Saving…' : 'Save Changes'),
              ),
            ],
          ),
        ),
      ),
    ),
  );
}
