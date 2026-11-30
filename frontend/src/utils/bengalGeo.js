import wbBoundary from '../data/west_bengal_boundary.json';

// Complete Curated 25 West Bengal Microclimatic Districts & Regional Hubs
export const BENGAL_DISTRICTS = [
  // 1. Sub-Himalayan & Terai (North Bengal)
  {
    id: 'darjeeling',
    name: 'Darjeeling',
    zone: 'Sub-Himalayan Mountain',
    zoneColor: '#1847b8',
    lat: 27.04,
    lon: 88.26,
    desc: 'Steep orographic cloud lifting with high vulnerability to monsoon slope wash and localized downpours.',
  },
  {
    id: 'kalimpong',
    name: 'Kalimpong',
    zone: 'Sub-Himalayan Mountain',
    zoneColor: '#1847b8',
    lat: 27.06,
    lon: 88.47,
    desc: 'Teesta valley microclimate with rapid localized convective cloud buildup.',
  },
  {
    id: 'siliguri',
    name: 'Siliguri',
    zone: 'Terai Foothills',
    zoneColor: '#2b5fd9',
    lat: 26.73,
    lon: 88.40,
    desc: 'Mahananda basin transit junction; frequent heavy monsoon cloudburst runoff from foothills.',
  },
  {
    id: 'jalpaiguri',
    name: 'Jalpaiguri',
    zone: 'Dooars & Foothill Plains',
    zoneColor: '#2b5fd9',
    lat: 26.54,
    lon: 88.72,
    desc: 'Teesta-Torsa floodplains receiving intense monsoon orographic precipitation surges.',
  },
  {
    id: 'alipurduar',
    name: 'Alipurduar',
    zone: 'Eastern Dooars',
    zoneColor: '#2b5fd9',
    lat: 26.49,
    lon: 89.53,
    desc: 'Sub-Himalayan tea corridor adjacent to Buxa hills.',
  },
  {
    id: 'coochbehar',
    name: 'Cooch Behar',
    zone: 'Eastern Terai Plains',
    zoneColor: '#2b5fd9',
    lat: 26.32,
    lon: 89.45,
    desc: 'Low-lying riverine terrain crossed by Torsa and Kaljani rivers with seasonal monsoon inundation.',
  },

  // 2. North Bengal Agricultural Plains
  {
    id: 'uttar_dinajpur',
    name: 'Uttar Dinajpur (Raiganj)',
    zone: 'North Bengal Plains',
    zoneColor: '#4f46e5',
    lat: 25.62,
    lon: 88.13,
    desc: 'Kulik river floodplain characterized by hot pre-monsoon summers and active monsoon fronts.',
  },
  {
    id: 'dakshin_dinajpur',
    name: 'Dakshin Dinajpur (Balurghat)',
    zone: 'North Bengal Plains',
    zoneColor: '#4f46e5',
    lat: 25.22,
    lon: 88.76,
    desc: 'Atrai river basin subject to sudden seasonal agricultural inundation.',
  },
  {
    id: 'malda',
    name: 'Malda (English Bazar)',
    zone: 'Ganges Inundation Basin',
    zoneColor: '#4f46e5',
    lat: 25.00,
    lon: 88.14,
    desc: 'Mahananda-Ganga confluence; highly vulnerable to riverbank erosion and monsoon flood waves.',
  },

  // 3. Central Gangetic Basin
  {
    id: 'murshidabad',
    name: 'Murshidabad (Berhampore)',
    zone: 'Central Gangetic Plains',
    zoneColor: '#0f3596',
    lat: 24.10,
    lon: 88.25,
    desc: 'Bhagirathi river floodplain with high humidity and strong pre-monsoon convective storm activity.',
  },
  {
    id: 'nadia',
    name: 'Nadia (Krishnanagar)',
    zone: 'Lower Gangetic Delta',
    zoneColor: '#0f3596',
    lat: 23.40,
    lon: 88.50,
    desc: 'Jalangi-Bhagirathi basin; major agricultural belt with severe Kalbaishakhi storm vulnerability.',
  },
  {
    id: 'purba_bardhaman',
    name: 'Purba Bardhaman',
    zone: 'Damodar Basin (Rice Bowl)',
    zoneColor: '#0f3596',
    lat: 23.23,
    lon: 87.86,
    desc: 'Damodar alluvial tract with heavy reliance on DVC canal irrigation and seasonal rainfall.',
  },
  {
    id: 'hooghly',
    name: 'Hooghly (Chinsurah)',
    zone: 'Hooghly Industrial Corridor',
    zoneColor: '#0f3596',
    lat: 22.90,
    lon: 88.39,
    desc: 'High-density urban-industrial corridor along the Hooghly tidal river with drainage sensitivity.',
  },

  // 4. Western Rarh & Undulating Plateau
  {
    id: 'birbhum',
    name: 'Birbhum (Suri/Shantiniketan)',
    zone: 'Rarh Laterite Belt',
    zoneColor: '#b45309',
    lat: 23.67,
    lon: 87.67,
    desc: 'Red lateritic terrain with hot dry summers and high variability in pre-monsoon rainfall.',
  },
  {
    id: 'paschim_bardhaman',
    name: 'Paschim Bardhaman (Asansol)',
    zone: 'Chota Nagpur Plateau Fringe',
    zoneColor: '#b45309',
    lat: 23.68,
    lon: 86.98,
    desc: 'Industrial plateau belt with sharp diurnal temperature ranges and convective thunderstorm activity.',
  },
  {
    id: 'bankura',
    name: 'Bankura',
    zone: 'Drought-Prone Rarh Plateau',
    zoneColor: '#b45309',
    lat: 23.23,
    lon: 87.07,
    desc: 'Undulating red soil terrain prone to pre-monsoon heatwaves and late monsoon onset.',
  },
  {
    id: 'purulia',
    name: 'Purulia',
    zone: 'Sub-Plateau Highlands',
    zoneColor: '#b45309',
    lat: 23.33,
    lon: 86.36,
    desc: 'Hilly Ajodhya plateau microclimate with rapid topographic runoff.',
  },
  {
    id: 'jhargram',
    name: 'Jhargram',
    zone: 'Forest Lateritic Basin',
    zoneColor: '#b45309',
    lat: 22.45,
    lon: 86.98,
    desc: 'Junglemahal Sal forest region bordered by Subarnarekha river basin.',
  },

  // 5. Coastal, Estuarine & South Bengal
  {
    id: 'kolkata',
    name: 'Kolkata Metropolitan Area',
    zone: 'Lower Gangetic Urban Basin',
    zoneColor: '#10b981',
    lat: 22.57,
    lon: 88.36,
    desc: 'Dense mega-urban core (22.57°N, 88.36°E) with high drainage vulnerability to tidal locks.',
  },
  {
    id: 'howrah',
    name: 'Howrah',
    zone: 'Hooghly Estuarine Basin',
    zoneColor: '#10b981',
    lat: 22.59,
    lon: 88.26,
    desc: 'Low-lying western riverbank of Hooghly with chronic drainage vulnerability during high tides.',
  },
  {
    id: 'north_24_parganas',
    name: 'North 24 Parganas (Barasat)',
    zone: 'Ichamati-Bidyadhari Basin',
    zoneColor: '#10b981',
    lat: 22.72,
    lon: 88.48,
    desc: 'Extensive agricultural-periurban belt interspersed with tidal creeks and wetlands.',
  },
  {
    id: 'south_24_parganas',
    name: 'South 24 Parganas (Diamond Harbour)',
    zone: 'Estuarine Coastal Frontier',
    zoneColor: '#10b981',
    lat: 22.20,
    lon: 88.20,
    desc: 'Mouth of Hooghly estuary facing Bay of Bengal cyclonic surges and saline storm tides.',
  },
  {
    id: 'paschim_medinipur',
    name: 'Paschim Medinipur (Midnapore)',
    zone: 'Kangsabati Flood Basin',
    zoneColor: '#b45309',
    lat: 22.42,
    lon: 87.32,
    desc: 'Kangsabati river valley experiencing both Rarh summer heat and active monsoon depressions.',
  },
  {
    id: 'purba_medinipur',
    name: 'Purba Medinipur (Digha / Tamluk)',
    zone: 'Coastal Bay Front',
    zoneColor: '#10b981',
    lat: 21.63,
    lon: 87.51,
    desc: 'Direct Bay of Bengal marine coastline; primary landfall point for tropical cyclones and monsoon depressions.',
  },
  {
    id: 'sundarbans',
    name: 'Sundarbans Biosphere (Canning)',
    zone: 'Mangrove Tidal Frontier',
    zoneColor: '#10b981',
    lat: 22.18,
    lon: 88.67,
    desc: 'Mangrove tidal delta highly vulnerable to sea-level surges and cyclonic breaches.',
  },
];

function pointInRing(lng, lat, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const xi = ring[i][0];
    const yi = ring[i][1];
    const xj = ring[j][0];
    const yj = ring[j][1];
    const intersect =
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi || 1e-12) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/**
 * Strict Ray-Casting Point-in-MultiPolygon test against the authentic
 * OpenStreetMap West Bengal state GeoJSON boundary.
 */
export function isPointInsideWestBengal(lat, lon) {
  const geom = wbBoundary?.geometry;
  if (!geom) return false;
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  for (const poly of polys) {
    if (pointInRing(lon, lat, poly[0])) {
      const inHole = poly.slice(1).some((hole) => pointInRing(lon, lat, hole));
      if (!inHole) return true;
    }
  }
  return false;
}

/**
 * Generates an inverted world-mask GeoJSON polygon with West Bengal cut out,
 * visually dimming surrounding states/countries so the strict boundary is unmistakable.
 */
export function getWestBengalInvertedMaskGeoJson() {
  const geom = wbBoundary?.geometry;
  if (!geom) return null;
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.coordinates;
  // Outer bounding ring covering surrounding map area
  const outerRing = [
    [60, 0],
    [110, 0],
    [110, 40],
    [60, 40],
    [60, 0],
  ];
  const holes = polys.map((poly) => poly[0]);
  return {
    type: 'Feature',
    properties: { name: 'Outside West Bengal Mask' },
    geometry: {
      type: 'Polygon',
      coordinates: [outerRing, ...holes],
    },
  };
}

export function getWestBengalBoundaryGeoJson() {
  return wbBoundary;
}

export function getDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function findClosestDistrict(lat, lon) {
  let closest = BENGAL_DISTRICTS[0];
  let minD = Infinity;
  for (const d of BENGAL_DISTRICTS) {
    const dist = getDistanceKm(lat, lon, d.lat, d.lon);
    if (dist < minD) {
      minD = dist;
      closest = d;
    }
  }
  return { district: closest, distanceKm: minD };
}
