'use strict';
// Kerala's 14 districts with taluks / sub-districts / major agricultural blocks.
// Shared across Login, Sign Up, Edit Profile, and Home / Feed region filters.

const KERALA_LOCATIONS = {
  Thiruvananthapuram: ['Neyyattinkara', 'Kattakada', 'Nedumangad', 'Thiruvananthapuram', 'Chirayinkeezhu', 'Varkala'],
  Kollam: ['Kollam', 'Karunagappally', 'Kunnathur', 'Kottarakkara', 'Punalur', 'Pathanapuram'],
  Pathanamthitta: ['Adoor', 'Konni', 'Kozhencherry', 'Ranni', 'Mallappally', 'Thiruvalla'],
  Alappuzha: ['Ambalappuzha', 'Cherthala', 'Karthikappally', 'Chengannur', 'Mavelikkara', 'Kuttanad'],
  Kottayam: ['Kottayam', 'Changanassery', 'Kanjirappally', 'Meenachil (Pala)', 'Vaikom'],
  Idukki: ['Thodupuzha', 'Devikulam', 'Udumbanchola', 'Peerumade', 'Idukki'],
  Ernakulam: ['Kanayannur (Kochi)', 'Kochi', 'Aluva', 'Kunnathunad', 'Muvattupuzha', 'Kothamangalam', 'Paravur'],
  Thrissur: ['Thrissur', 'Chalakudy', 'Mukundapuram', 'Chavakkad', 'Kodungallur', 'Thalappilly', 'Kunnamkulam'],
  Palakkad: ['Palakkad', 'Alathur', 'Chittur', 'Ottappalam', 'Pattambi', 'Mannarkkad', 'Attappady'],
  Malappuram: ['Ernad (Manjeri)', 'Perinthalmanna', 'Nilambur', 'Ponnani', 'Tirur', 'Tirurangadi', 'Kondotty'],
  Kozhikode: ['Kozhikode', 'Vadakara', 'Koyilandy', 'Thamarassery'],
  Wayanad: ['Sulthan Bathery', 'Mananthavady', 'Vythiri (Kalpetta)'],
  Kannur: ['Kannur', 'Thalassery', 'Taliparamba', 'Iritty', 'Payyanur'],
  Kasaragod: ['Kasaragod', 'Hosdurg', 'Vellarikundu', 'Manjeshwaram'],
};

// Approximate district HQ coordinates for offline nearest-district matching.
const KERALA_DISTRICT_CENTERS = {
  Thiruvananthapuram: [8.5241, 76.9366],
  Kollam: [8.8932, 76.6141],
  Pathanamthitta: [9.2648, 76.7870],
  Alappuzha: [9.4981, 76.3388],
  Kottayam: [9.5916, 76.5222],
  Idukki: [9.8494, 76.9710],
  Ernakulam: [9.9816, 76.2999],
  Thrissur: [10.5276, 76.2144],
  Palakkad: [10.7867, 76.6548],
  Malappuram: [11.0510, 76.0711],
  Kozhikode: [11.2588, 75.7804],
  Wayanad: [11.6854, 76.1320],
  Kannur: [11.8745, 75.3704],
  Kasaragod: [12.4996, 74.9869],
};

function setDynamicLocations(map) {
  if (!map || typeof map !== 'object') return;
  for (const [d, list] of Object.entries(map)) {
    if (!d || !Array.isArray(list)) continue;
    KERALA_LOCATIONS[d] = [...list];
  }
}

function keralaDistrictNames(extra = []) {
  const names = Object.keys(KERALA_LOCATIONS);
  for (const d of extra || []) {
    if (d && !names.some((x) => x.toLowerCase() === String(d).toLowerCase())) names.push(d);
  }
  return names;
}

function keralaSubDistrictsFor(district, extra = []) {
  if (!district) return [];
  const key = Object.keys(KERALA_LOCATIONS).find((d) => d.toLowerCase() === String(district).toLowerCase());
  const list = key ? [...KERALA_LOCATIONS[key]] : [];
  for (const s of extra || []) {
    if (s && !list.some((x) => x.toLowerCase() === String(s).toLowerCase())) list.push(s);
  }
  return list;
}

function escapeOption(v) {
  return String(v ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function populateSubDistricts(subSelect, district, { selected = '', placeholder = 'Select sub-district / block', emptyText = 'Select district first', allowAll = false, allLabel = 'All sub-districts', extra = [] } = {}) {
  if (!subSelect) return;
  if (!district) {
    subSelect.disabled = true;
    subSelect.innerHTML = `<option value="">${escapeOption(allowAll ? allLabel : emptyText)}</option>`;
    subSelect.value = '';
    return;
  }
  const subs = keralaSubDistrictsFor(district, selected ? [selected, ...extra] : extra);
  subSelect.disabled = false;
  subSelect.innerHTML = `<option value="">${escapeOption(allowAll ? allLabel : placeholder)}</option>` +
    subs.map((s) => `<option value="${escapeOption(s)}">${escapeOption(s)}</option>`).join('');
  if (selected) {
    const match = subs.find((s) => s.toLowerCase() === String(selected).toLowerCase());
    subSelect.value = match || '';
  } else {
    subSelect.value = '';
  }
}

function bindDistrictPair(distSelect, subSelect, { initialDistrict = '', initialSubDistrict = '', extraDistricts = [], allOption = false, districtPlaceholder = 'Select district', subPlaceholder = 'Select block / taluk', onChange } = {}) {
  if (!distSelect || !subSelect) return;
  const dists = keralaDistrictNames(initialDistrict ? [initialDistrict, ...extraDistricts] : extraDistricts);
  distSelect.innerHTML = `<option value="">${escapeOption(allOption ? 'All districts' : districtPlaceholder)}</option>` +
    dists.map((d) => `<option value="${escapeOption(d)}">${escapeOption(d)}</option>`).join('');
  const initD = dists.find((d) => d.toLowerCase() === String(initialDistrict).toLowerCase()) || '';
  distSelect.value = initD;
  populateSubDistricts(subSelect, initD, {
    selected: initD ? initialSubDistrict : '',
    placeholder: subPlaceholder,
    allowAll: allOption,
  });
  distSelect.addEventListener('change', () => {
    populateSubDistricts(subSelect, distSelect.value, {
      selected: '',
      placeholder: subPlaceholder,
      allowAll: allOption,
    });
    onChange?.(distSelect.value, '');
  });
  subSelect.addEventListener('change', () => {
    onChange?.(distSelect.value, subSelect.value);
  });
}

function nearestKeralaDistrict(lat, lon) {
  let best = null;
  let bestDist = Infinity;
  for (const [name, [clat, clon]] of Object.entries(KERALA_DISTRICT_CENTERS)) {
    const dLat = lat - clat;
    const dLon = lon - clon;
    const distSq = dLat * dLat + dLon * dLon;
    if (distSq < bestDist) { bestDist = distSq; best = name; }
  }
  return best;
}

function detectKeralaLocation() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      return reject(new Error('Location is not supported in this browser. Please choose your district manually.'));
    }
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        let district = nearestKeralaDistrict(latitude, longitude);
        let subDistrict = '';
        try {
          const r = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(latitude)}&lon=${encodeURIComponent(longitude)}&zoom=12`);
          if (r.ok) {
            const j = await r.json();
            const addr = j.address || {};
            const rawDist = String(addr.state_district || addr.county || addr.city || '').toLowerCase();
            const matchedD = Object.keys(KERALA_LOCATIONS).find((d) => rawDist.includes(d.toLowerCase()));
            if (matchedD) district = matchedD;
            const rawSub = String(addr.suburb || addr.town || addr.village || addr.municipality || addr.county || '').toLowerCase();
            const matchedSub = keralaSubDistrictsFor(district).find((s) => {
              const base = s.toLowerCase().split('(')[0].trim();
              return rawSub && (rawSub.includes(base) || base.includes(rawSub));
            });
            if (matchedSub) subDistrict = matchedSub;
          }
        } catch { /* fallback to nearest district center */ }
        resolve({ district, subDistrict, source: subDistrict ? 'gps' : 'approx' });
      },
      (err) => {
        if (err.code === 1) reject(new Error('Location permission denied. Select your district and sub-district below.'));
        else reject(new Error('Could not detect your location right now. Please select your district manually.'));
      },
      { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 }
    );
  });
}

window.setDynamicLocations = setDynamicLocations;
window.KERALA_LOCATIONS = KERALA_LOCATIONS;
window.keralaDistrictNames = keralaDistrictNames;
window.keralaSubDistrictsFor = keralaSubDistrictsFor;
window.populateSubDistricts = populateSubDistricts;
window.bindDistrictPair = bindDistrictPair;
window.detectKeralaLocation = detectKeralaLocation;
