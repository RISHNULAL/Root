import 'package:flutter/material.dart';
import '../../core/constants/kerala_locations.dart';

/// Cascading Kerala District + Sub-District / Panchayath picker.
/// Mirrors Root Web's `bindDistrictPair()` in `public/kerala-locations.js`.
class KeralaLocationPicker extends StatelessWidget {
  final String district;
  final String subDistrict;
  final ValueChanged<String> onDistrictChanged;
  final ValueChanged<String> onSubDistrictChanged;
  final bool required;

  const KeralaLocationPicker({
    super.key,
    required this.district,
    required this.subDistrict,
    required this.onDistrictChanged,
    required this.onSubDistrictChanged,
    this.required = true,
  });

  @override
  Widget build(BuildContext context) {
    final distList = KeralaLocations.districts;
    final matchedDistrict = distList.firstWhere(
      (d) => d.toLowerCase() == district.trim().toLowerCase(),
      orElse: () => '',
    );
    final subs = KeralaLocations.subDistrictsFor(matchedDistrict);
    final matchedSub = subs.firstWhere(
      (s) => s.toLowerCase() == subDistrict.trim().toLowerCase(),
      orElse: () => '',
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        DropdownButtonFormField<String>(
          initialValue: matchedDistrict.isEmpty ? null : matchedDistrict,
          isExpanded: true,
          decoration: InputDecoration(
            labelText: required ? 'District *' : 'District',
          ),
          items: distList
              .map((d) => DropdownMenuItem(value: d, child: Text(d)))
              .toList(),
          onChanged: (v) {
            onDistrictChanged(v ?? '');
            onSubDistrictChanged('');
          },
        ),
        const SizedBox(height: 10),
        DropdownButtonFormField<String>(
          initialValue: matchedSub.isEmpty ? null : matchedSub,
          isExpanded: true,
          decoration: InputDecoration(
            labelText: required
                ? 'Sub-District / Panchayath *'
                : 'Sub-District / Panchayath',
          ),
          items: subs
              .map((s) => DropdownMenuItem(value: s, child: Text(s)))
              .toList(),
          onChanged: matchedDistrict.isEmpty
              ? null
              : (v) => onSubDistrictChanged(v ?? ''),
        ),
      ],
    );
  }
}
