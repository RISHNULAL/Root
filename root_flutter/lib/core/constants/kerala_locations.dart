/// Kerala's 14 districts with taluks / sub-districts / major agricultural blocks.
/// Faithful port of Root Web `public/kerala-locations.js`.
class KeralaLocations {
  static const Map<String, List<String>> subDistricts = {
    'Thiruvananthapuram': [
      'Neyyattinkara',
      'Kattakada',
      'Nedumangad',
      'Thiruvananthapuram',
      'Chirayinkeezhu',
      'Varkala',
    ],
    'Kollam': [
      'Kollam',
      'Karunagappally',
      'Kunnathur',
      'Kottarakkara',
      'Punalur',
      'Pathanapuram',
    ],
    'Pathanamthitta': [
      'Adoor',
      'Konni',
      'Kozhencherry',
      'Ranni',
      'Mallappally',
      'Thiruvalla',
    ],
    'Alappuzha': [
      'Ambalappuzha',
      'Cherthala',
      'Karthikappally',
      'Chengannur',
      'Mavelikkara',
      'Kuttanad',
    ],
    'Kottayam': [
      'Kottayam',
      'Changanassery',
      'Kanjirappally',
      'Meenachil (Pala)',
      'Vaikom',
    ],
    'Idukki': [
      'Thodupuzha',
      'Devikulam',
      'Udumbanchola',
      'Peerumade',
      'Idukki',
    ],
    'Ernakulam': [
      'Kanayannur (Kochi)',
      'Kochi',
      'Aluva',
      'Kunnathunad',
      'Muvattupuzha',
      'Kothamangalam',
      'Paravur',
    ],
    'Thrissur': [
      'Thrissur',
      'Chalakudy',
      'Mukundapuram',
      'Chavakkad',
      'Kodungallur',
      'Thalappilly',
      'Kunnamkulam',
    ],
    'Palakkad': [
      'Palakkad',
      'Alathur',
      'Chittur',
      'Ottappalam',
      'Pattambi',
      'Mannarkkad',
      'Attappady',
    ],
    'Malappuram': [
      'Ernad (Manjeri)',
      'Perinthalmanna',
      'Nilambur',
      'Ponnani',
      'Tirur',
      'Tirurangadi',
      'Kondotty',
    ],
    'Kozhikode': [
      'Kozhikode',
      'Vadakara',
      'Koyilandy',
      'Thamarassery',
    ],
    'Wayanad': [
      'Sulthan Bathery',
      'Mananthavady',
      'Vythiri (Kalpetta)',
    ],
    'Kannur': [
      'Kannur',
      'Thalassery',
      'Taliparamba',
      'Iritty',
      'Payyanur',
    ],
    'Kasaragod': [
      'Kasaragod',
      'Hosdurg',
      'Vellarikundu',
      'Manjeshwaram',
    ],
  };

  /// Approximate district HQ coordinates [lat, lng] for offline nearest matching.
  static const Map<String, List<double>> districtCenters = {
    'Thiruvananthapuram': [8.5241, 76.9366],
    'Kollam': [8.8932, 76.6141],
    'Pathanamthitta': [9.2648, 76.7870],
    'Alappuzha': [9.4981, 76.3388],
    'Kottayam': [9.5916, 76.5222],
    'Idukki': [9.8494, 76.9710],
    'Ernakulam': [9.9816, 76.2999],
    'Thrissur': [10.5276, 76.2144],
    'Palakkad': [10.7867, 76.6548],
    'Malappuram': [11.0510, 76.0711],
    'Kozhikode': [11.2588, 75.7804],
    'Wayanad': [11.6854, 76.1320],
    'Kannur': [11.8745, 75.3704],
    'Kasaragod': [12.4996, 74.9869],
  };

  static List<String> get districts => subDistricts.keys.toList(growable: false);

  static List<String> subDistrictsFor(String? district) {
    if (district == null || district.trim().isEmpty) return const [];
    final lower = district.trim().toLowerCase();
    for (final entry in subDistricts.entries) {
      if (entry.key.toLowerCase() == lower) return entry.value;
    }
    return const [];
  }
}
