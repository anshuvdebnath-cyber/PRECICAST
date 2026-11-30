import React, { useState, useEffect } from 'react';
import { MapPin, Navigation, CloudRain, Sun, Droplets, Gauge, Wind, AlertTriangle, ShieldCheck, RefreshCw, Compass, Layers, Globe } from 'lucide-react';
import HairlineCard from './hairline/HairlineCard';
import HairlineBadge from './hairline/HairlineBadge';
import HairlineActionButton from './hairline/HairlineActionButton';
import NumberRoll from './hairline/number-roll';
import TextMorph from './hairline/text-morph';

// Curated West Bengal Microclimatic Districts & Regional Hubs
export const BENGAL_DISTRICTS = [
  // 1. Sub-Himalayan & Terai (North Bengal)
  {
    id: 'darjeeling',
    name: 'Darjeeling',
    zone: 'Sub-Himalayan Mountain',
    zoneColor: '#38bdf8',
    lat: 27.04,
    lon: 88.26,
    elevation: 2042,
    x: 52,
    y: 11,
    desc: 'Steep orographic cloud lifting with high vulnerability to monsoon slope wash and landslides.'
  },
  {
    id: 'kalimpong',
    name: 'Kalimpong',
    zone: 'Sub-Himalayan Mountain',
    zoneColor: '#38bdf8',
    lat: 27.06,
    lon: 88.47,
    elevation: 1250,
    x: 59,
    y: 10,
    desc: 'Teesta valley microclimate with rapid localized convective cloud buildup.'
  },
  {
    id: 'siliguri',
    name: 'Siliguri',
    zone: 'Terai Foothills',
    zoneColor: '#60a5fa',
    lat: 26.73,
    lon: 88.40,
    elevation: 122,
    x: 56,
    y: 19,
    desc: 'Mahananda basin transit junction; frequent heavy monsoon cloudburst runoff from Himalayan foothills.'
  },
  {
    id: 'jalpaiguri',
    name: 'Jalpaiguri',
    zone: 'Dooars & Foothill Plains',
    zoneColor: '#60a5fa',
    lat: 26.54,
    lon: 88.72,
    elevation: 85,
    x: 64,
    y: 23,
    desc: 'Teesta-Torsa floodplains receiving intense monsoon orographic precipitation surges.'
  },
  {
    id: 'alipurduar',
    name: 'Alipurduar',
    zone: 'Eastern Dooars',
    zoneColor: '#60a5fa',
    lat: 26.49,
    lon: 89.53,
    elevation: 93,
    x: 82,
    y: 24,
    desc: 'Sub-Himalayan tea corridor adjacent to Buxa hills; peak annual rainfall exceeding 3,000 mm.'
  },
  {
    id: 'coochbehar',
    name: 'Cooch Behar',
    zone: 'Eastern Terai Plains',
    zoneColor: '#60a5fa',
    lat: 26.32,
    lon: 89.45,
    elevation: 48,
    x: 80,
    y: 28,
    desc: 'Low-lying riverine terrain crossed by Torsa and Kaljani rivers with seasonal monsoon inundation.'
  },

  // 2. North Bengal Agricultural Plains
  {
    id: 'uttar_dinajpur',
    name: 'Uttar Dinajpur (Raiganj)',
    zone: 'North Bengal Plains',
    zoneColor: '#818cf8',
    lat: 25.62,
    lon: 88.13,
    elevation: 40,
    x: 48,
    y: 38,
    desc: 'Kulba river floodplain characterized by hot pre-monsoon summers and active monsoon fronts.'
  },
  {
    id: 'dakshin_dinajpur',
    name: 'Dakshin Dinajpur (Balurghat)',
    zone: 'North Bengal Plains',
    zoneColor: '#818cf8',
    lat: 25.22,
    lon: 88.76,
    elevation: 32,
    x: 65,
    y: 44,
    desc: 'Atrai river basin subject to sudden seasonal agricultural inundation.'
  },
  {
    id: 'malda',
    name: 'Malda (English Bazar)',
    zone: 'Ganges Inundation Basin',
    zoneColor: '#818cf8',
    lat: 25.00,
    lon: 88.14,
    elevation: 17,
    x: 48,
    y: 48,
    desc: 'Mahananda-Ganga confluence; highly vulnerable to riverbank erosion and monsoon flood waves.'
  },

  // 3. Central Gangetic Basin
  {
    id: 'murshidabad',
    name: 'Murshidabad (Berhampore)',
    zone: 'Central Gangetic Plains',
    zoneColor: '#a78bfa',
    lat: 24.10,
    lon: 88.25,
    elevation: 19,
    x: 52,
    y: 59,
    desc: 'Bhagirathi river floodplain with high humidity and strong pre-monsoon convective storm activity.'
  },
  {
    id: 'nadia',
    name: 'Nadia (Krishnanagar)',
    zone: 'Lower Gangetic Delta',
    zoneColor: '#a78bfa',
    lat: 23.40,
    lon: 88.50,
    elevation: 14,
    x: 58,
    y: 68,
    desc: 'Jalangi-Bhagirathi basin; major agricultural belt with severe Kalbaishakhi storm vulnerability.'
  },
  {
    id: 'purba_bardhaman',
    name: 'Purba Bardhaman',
    zone: 'Damodar Basin (Rice Bowl)',
    zoneColor: '#a78bfa',
    lat: 23.23,
    lon: 87.86,
    elevation: 40,
    x: 44,
    y: 71,
    desc: 'Damodar alluvial tract with heavy reliance on DVC canal irrigation and seasonal rainfall.'
  },
  {
    id: 'hooghly',
    name: 'Hooghly (Chinsurah)',
    zone: 'Hooghly Industrial Corridor',
    zoneColor: '#a78bfa',
    lat: 22.90,
    lon: 88.39,
    elevation: 16,
    x: 55,
    y: 75,
    desc: 'High-density urban-industrial corridor along the Hooghly tidal river with drainage sensitivity.'
  },

  // 4. Western Rarh & Undulating Plateau
  {
    id: 'birbhum',
    name: 'Birbhum (Suri/Shantiniketan)',
    zone: 'Rarh Laterite Belt',
    zoneColor: '#fbbf24',
    lat: 23.67,
    lon: 87.67,
    elevation: 71,
    x: 39,
    y: 65,
    desc: 'Red lateritic terrain with hot dry summers and high variability in pre-monsoon rainfall.'
  },
  {
    id: 'asansol',
    name: 'Paschim Bardhaman (Asansol)',
    zone: 'Chota Nagpur Plateau Fringe',
    zoneColor: '#fbbf24',
    lat: 23.68,
    lon: 86.98,
    elevation: 111,
    x: 23,
    y: 65,
    desc: 'Industrial coal-mining belt with sharp diurnal temperature ranges and convective thunderstorm activity.'
  },
  {
    id: 'bankura',
    name: 'Bankura',
    zone: 'Drought-Prone Rarh Plateau',
    zoneColor: '#fbbf24',
    lat: 23.23,
    lon: 87.07,
    elevation: 78,
    x: 26,
    y: 72,
    desc: 'Undulating red soil terrain prone to pre-monsoon heatwaves and late monsoon onset.'
  },
  {
    id: 'purulia',
    name: 'Purulia',
    zone: 'Sub-Plateau Highlands',
    zoneColor: '#fbbf24',
    lat: 23.33,
    lon: 86.36,
    elevation: 228,
    x: 12,
    y: 70,
    desc: 'Hilly Ayodhya plateau microclimate; lowest annual rainfall in West Bengal with rapid runoff.'
  },
  {
    id: 'jhargram',
    name: 'Jhargram',
    zone: 'Forest Lateritic Basin',
    zoneColor: '#fbbf24',
    lat: 22.45,
    lon: 86.98,
    elevation: 81,
    x: 25,
    y: 81,
    desc: 'Junglemahal Sal forest region bordered by Subarnarekha river basin.'
  },

  // 5. Coastal & Estuarine South Bengal
  {
    id: 'kolkata',
    name: 'Kolkata Metropolitan Area',
    zone: 'Lower Gangetic Urban Basin',
    zoneColor: '#34d399',
    lat: 22.57,
    lon: 88.36,
    elevation: 9,
    x: 55,
    y: 80,
    desc: 'Dense mega-urban core (22.57°N, 88.36°E) with high drainage vulnerability to tidal locks.'
  },
  {
    id: 'howrah',
    name: 'Howrah',
    zone: 'Lower Gangetic Urban Basin',
    zoneColor: '#34d399',
    lat: 22.59,
    lon: 88.31,
    elevation: 12,
    x: 53,
    y: 79,
    desc: 'Industrial twin-city of Kolkata; tidal surges in Hooghly river frequently flood drainage channels.'
  },
  {
    id: 'north24',
    name: 'North 24 Parganas (Barasat)',
    zone: 'Deltaic Agricultural Plain',
    zoneColor: '#34d399',
    lat: 22.72,
    lon: 88.48,
    elevation: 11,
    x: 57,
    y: 78,
    desc: 'Peri-urban freshwater wetlands and agriculture; high exposure to Bay of Bengal moisture fronts.'
  },
  {
    id: 'south24',
    name: 'South 24 Parganas (Alipore/Diamond Harbour)',
    zone: 'Coastal Estuary',
    zoneColor: '#34d399',
    lat: 22.10,
    lon: 88.20,
    elevation: 6,
    x: 52,
    y: 87,
    desc: 'Estuarine coastal corridor vulnerable to cyclonic storm surges from the Bay of Bengal.'
  },
  {
    id: 'paschim_medinipur',
    name: 'Paschim Medinipur (Kharagpur)',
    zone: 'Alluvial Basin',
    zoneColor: '#34d399',
    lat: 22.34,
    lon: 87.32,
    elevation: 45,
    x: 32,
    y: 82,
    desc: 'Kangsabati river valley connecting coastal plains to western plateau.'
  },
  {
    id: 'purba_medinipur',
    name: 'Purba Medinipur (Digha/Contai)',
    zone: 'Coastal Maritime Buffer',
    zoneColor: '#22d3ee',
    lat: 21.63,
    lon: 87.52,
    elevation: 4,
    x: 37,
    y: 94,
    desc: 'Coastal tourist & port corridor directly on the Bay of Bengal; first line of defense during cyclones.'
  },
  {
    id: 'sundarbans',
    name: 'Sundarbans Biosphere (Gosaba)',
    zone: 'Active Mangrove Delta',
    zoneColor: '#22d3ee',
    lat: 22.16,
    lon: 88.81,
    elevation: 3,
    x: 65,
    y: 87,
    desc: 'UNESCO World Heritage mangrove delta; hyper-sensitive to salinity ingress and extreme tidal surges.'
  }
];

export default function BengalMapExplorer() {
  const [selectedDistrict, setSelectedDistrict] = useState(BENGAL_DISTRICTS.find(d => d.id === 'kolkata'));
  const [filterZone, setFilterZone] = useState('ALL');
  const [isLoading, setIsLoading] = useState(false);
  const [liveTelemetry, setLiveTelemetry] = useState(null);
  const [modelPrediction, setModelPrediction] = useState(null);
  const [isBackendConnected, setIsBackendConnected] = useState(false);

  // Filter districts based on zone chip
  const zones = ['ALL', 'Sub-Himalayan Mountain', 'Terai Foothills', 'North Bengal Plains', 'Central Gangetic Plains', 'Rarh Laterite Belt', 'Lower Gangetic Urban Basin', 'Coastal Maritime Buffer'];

  const filteredDistricts = filterZone === 'ALL' 
    ? BENGAL_DISTRICTS 
    : BENGAL_DISTRICTS.filter(d => d.zone.includes(filterZone) || (filterZone === 'Sub-Himalayan Mountain' && d.elevation > 500));

  // Query live satellite telemetry & run model inference for selected district
  const analyzeDistrictWeather = async (district) => {
    setIsLoading(true);
    setSelectedDistrict(district);

    try {
      // 1. Fetch real-time satellite readings from Open-Meteo for exact district coordinates
      const satUrl = `https://api.open-meteo.com/v1/forecast?latitude=${district.lat}&longitude=${district.lon}&current=temperature_2m,relative_humidity_2m,surface_pressure,cloud_cover,wind_speed_10m,precipitation`;
      const satRes = await fetch(satUrl);
      if (!satRes.ok) throw new Error('Satellite observation failed');
      const satData = await satRes.json();
      const curr = satData.current;

      const obs = {
        temp: Math.round((curr.temperature_2m ?? 28.0) * 10) / 10,
        humidity: Math.round((curr.relative_humidity_2m ?? 75.0) * 10) / 10,
        pressure: Math.round((curr.surface_pressure ?? 1008.0) * 10) / 10,
        wind: Math.round((curr.wind_speed_10m ?? 12.0) * 10) / 10,
        cloud: Math.round((curr.cloud_cover ?? 50.0) * 10) / 10,
        rainToday: Math.round((curr.precipitation ?? 0.0) * 10) / 10,
        time: curr.time || new Date().toISOString()
      };
      setLiveTelemetry(obs);

      // 2. Query our FastAPI Two-Stage XGBoost Model Service
      try {
        const beRes = await fetch('http://127.0.0.1:8000/api/predict', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            temp: obs.temp,
            humidity: obs.humidity,
            pressure: obs.pressure,
            cloud_cover: obs.cloud,
            wind_speed: obs.wind,
            rain_today: obs.rainToday,
            elevation: district.elevation
          }),
          signal: AbortSignal.timeout(3000)
        });

        if (beRes.ok) {
          const fc = await beRes.json();
          setModelPrediction(fc);
          setIsBackendConnected(true);
          setIsLoading(false);
          return;
        }
      } catch {
        setIsBackendConnected(false);
      }

      // 3. Mathematical model derivation if backend is offline
      let pRain = 0.05;
      if (obs.rainToday >= 2.5) pRain += 0.45;
      else if (obs.rainToday > 0) pRain += 0.20;
      if (obs.humidity > 80) pRain += 0.25;
      else if (obs.humidity > 65) pRain += 0.12;
      if (obs.cloud > 75) pRain += 0.15;
      else if (obs.cloud > 50) pRain += 0.08;
      if (obs.pressure < 1004) pRain += 0.15;
      else if (obs.pressure < 1010) pRain += 0.08;

      // Orographic elevation adjustment for North Bengal hills
      if (district.elevation > 1000) pRain = Math.min(0.98, pRain + 0.10);
      pRain = Math.min(0.98, Math.max(0.02, pRain));

      const isRain = pRain >= 0.50;
      let amount = 0.0;
      if (isRain) {
        amount = 3.5 + (obs.humidity - 60) * 0.25 + obs.rainToday * 0.4 + (1013 - obs.pressure) * 0.6;
        if (district.elevation > 1000) amount *= 1.35; // Orographic precipitation amplification
        amount = Math.max(2.5, Math.min(130.0, Math.round(amount * 10) / 10));
      }

      setModelPrediction({
        is_rain: isRain,
        rain_probability: pRain,
        predicted_amount_mm: amount,
        category: isRain ? (amount >= 64.5 ? 'Heavy Inundation Alert' : (amount >= 15.6 ? 'Moderate Monsoon Downpour' : 'Light Convective Rain')) : 'Dry Conditions',
        tone: isRain ? (amount >= 64.5 ? 'alert' : 'rain') : 'dry',
        advisory: isRain 
          ? (district.elevation > 1000 ? 'High landslide and road breach risk along hill highway stretches.' : 'Elevated water accumulation risk in urban thoroughfares.')
          : 'Normal atmospheric conditions. Drainage capacity nominal.',
        confidence_tier: isRain ? 'High Precipitation Confidence' : 'High Dry Confidence',
        timestamp: new Date().toLocaleString()
      });

    } catch (err) {
      console.error('Error analyzing district weather:', err);
    } finally {
      setIsLoading(false);
    }
  };

  // Analyze Kolkata on mount
  useEffect(() => {
    analyzeDistrictWeather(selectedDistrict);
  }, []);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      {/* 1. Header with Editorial Description & Connection Pill */}
      <div className="hero-editorial-header">
        <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem', marginBottom: '1rem' }}>
          <HairlineBadge tone="rain" dot="pulse">
            <TextMorph>WEST BENGAL REGIONAL RADAR</TextMorph>
          </HairlineBadge>
          <span style={{ fontSize: '0.84rem', color: 'var(--text-silver)', fontWeight: 400 }}>
            Geospatial Satellite Telemetry & Microclimate XGBoost Inference
          </span>
          <span style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: '0.4rem',
            fontSize: '0.78rem',
            fontWeight: 600,
            padding: '0.22rem 0.70rem',
            borderRadius: '999px',
            background: isBackendConnected ? 'rgba(52, 211, 153, 0.14)' : 'rgba(251, 191, 36, 0.14)',
            border: isBackendConnected ? '1px solid rgba(52, 211, 153, 0.35)' : '1px solid rgba(251, 191, 36, 0.35)',
            color: isBackendConnected ? '#34d399' : '#fbbf24',
          }}>
            <span style={{ width: '6px', height: '6px', borderRadius: '50%', backgroundColor: isBackendConnected ? '#34d399' : '#fbbf24' }} />
            {isBackendConnected ? 'FastAPI Model Live (/api/predict)' : 'Offline Simulation Model'}
          </span>
        </div>

        <h2 style={{ fontSize: '2.2rem', fontWeight: 700, color: '#ffffff', letterSpacing: '-0.025em', fontFamily: 'Outfit, sans-serif' }}>
          Click Any West Bengal District to Predict Next-Day Rainfall
        </h2>
        <p style={{ fontSize: '0.94rem', color: 'var(--text-silver)', maxWidth: '780px', lineHeight: 1.55 }}>
          Explore microclimate variation across West Bengal’s 5 distinct agro-climatic zones—from the high Himalayas of Darjeeling to the mangrove estuaries of the Sundarbans. Real-time satellite telemetry is piped directly into the two-stage XGBoost model.
        </p>
      </div>

      {/* 2. Interactive Map & Deep Inspection Workspace */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 460px), 1fr))', gap: '2rem', alignItems: 'stretch' }}>
        
        {/* Left Side: West Bengal Geographic Interactive Vector Canvas */}
        <HairlineCard style={{ padding: '1.75rem', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1.25rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', color: '#8aa2ff' }}>
              <Compass size={18} />
              <span style={{ fontSize: '0.84rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                West Bengal Spatial Grid
              </span>
            </div>
            <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
              {BENGAL_DISTRICTS.length} Climatological Stations
            </span>
          </div>

          {/* Interactive Geographic Canvas */}
          <div 
            style={{
              position: 'relative',
              width: '100%',
              minHeight: '480px',
              background: 'radial-gradient(circle at 50% 30%, rgba(30, 27, 75, 0.45) 0%, rgba(7, 5, 20, 0.95) 100%)',
              border: '1px solid rgba(255, 255, 255, 0.12)',
              borderRadius: '18px',
              overflow: 'hidden',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: 'inset 0 0 40px rgba(0, 0, 0, 0.7)'
            }}
          >
            {/* Latitude / Longitude Decorative Grid lines */}
            <div style={{ position: 'absolute', inset: 0, opacity: 0.15, pointerEvents: 'none' }}>
              <div style={{ position: 'absolute', top: '25%', left: 0, right: 0, borderTop: '1px dashed #8aa2ff' }} />
              <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, borderTop: '1px dashed #8aa2ff' }} />
              <div style={{ position: 'absolute', top: '75%', left: 0, right: 0, borderTop: '1px dashed #8aa2ff' }} />
              <div style={{ position: 'absolute', left: '33%', top: 0, bottom: 0, borderLeft: '1px dashed #8aa2ff' }} />
              <div style={{ position: 'absolute', left: '66%', top: 0, bottom: 0, borderLeft: '1px dashed #8aa2ff' }} />
            </div>

            {/* Geographical Orientation Labels */}
            <div style={{ position: 'absolute', top: '12px', left: '16px', fontSize: '0.72rem', color: '#64748b', fontWeight: 600 }}>
              ▲ NORTH (Himalayas & Terai)
            </div>
            <div style={{ position: 'absolute', bottom: '12px', right: '16px', fontSize: '0.72rem', color: '#38bdf8', fontWeight: 600 }}>
              BAY OF BENGAL (Maritime Source) ▼
            </div>

            {/* Interactive District Pins */}
            {BENGAL_DISTRICTS.map((district) => {
              const isSelected = selectedDistrict.id === district.id;
              return (
                <button
                  key={district.id}
                  type="button"
                  onClick={() => analyzeDistrictWeather(district)}
                  style={{
                    position: 'absolute',
                    left: `${district.x}%`,
                    top: `${district.y}%`,
                    transform: 'translate(-50%, -50%)',
                    background: isSelected ? district.zoneColor : 'rgba(15, 23, 42, 0.85)',
                    border: isSelected ? '2px solid #ffffff' : `1px solid ${district.zoneColor}`,
                    color: isSelected ? '#000000' : '#ffffff',
                    borderRadius: '999px',
                    padding: isSelected ? '0.35rem 0.75rem' : '0.24rem 0.55rem',
                    fontSize: isSelected ? '0.80rem' : '0.72rem',
                    fontWeight: isSelected ? 800 : 600,
                    cursor: 'pointer',
                    zIndex: isSelected ? 20 : 10,
                    transition: 'all 0.22s cubic-bezier(0.16, 1, 0.3, 1)',
                    boxShadow: isSelected 
                      ? `0 0 24px ${district.zoneColor}, 0 0 8px #ffffff` 
                      : '0 4px 12px rgba(0, 0, 0, 0.6)',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.35rem',
                    whiteSpace: 'nowrap'
                  }}
                >
                  <MapPin size={isSelected ? 14 : 11} color={isSelected ? '#000000' : district.zoneColor} />
                  <span>{district.name.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Quick District Selector List (Horizontal scroll chips) */}
          <div style={{ marginTop: '1.25rem' }}>
            <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '0.55rem' }}>
              Quick District Select (Click Any):
            </span>
            <div style={{ display: 'flex', gap: '0.45rem', flexWrap: 'wrap', maxHeight: '110px', overflowY: 'auto', paddingRight: '0.25rem' }}>
              {BENGAL_DISTRICTS.map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => analyzeDistrictWeather(d)}
                  style={{
                    padding: '0.32rem 0.65rem',
                    borderRadius: '8px',
                    fontSize: '0.75rem',
                    fontWeight: selectedDistrict.id === d.id ? 700 : 500,
                    background: selectedDistrict.id === d.id ? 'rgba(82, 46, 230, 0.35)' : 'rgba(255, 255, 255, 0.05)',
                    border: selectedDistrict.id === d.id ? '1px solid #8aa2ff' : '1px solid rgba(255, 255, 255, 0.1)',
                    color: selectedDistrict.id === d.id ? '#ffffff' : '#cbd5e1',
                    cursor: 'pointer',
                    transition: 'all 0.15s ease'
                  }}
                >
                  {d.name}
                </button>
              ))}
            </div>
          </div>
        </HairlineCard>

        {/* Right Side: Live Telemetry & Model Prediction Card */}
        <HairlineCard style={{ padding: '2rem', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
          <div>
            {/* Top Bar: District Name & Climatic Zone */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '1.25rem' }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.45rem', marginBottom: '0.35rem' }}>
                  <MapPin size={18} color="#8aa2ff" />
                  <h3 style={{ fontSize: '1.85rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em', fontFamily: 'Outfit, sans-serif' }}>
                    {selectedDistrict.name}
                  </h3>
                </div>
                <div style={{ fontSize: '0.82rem', color: 'var(--text-silver)', display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
                  <span>{selectedDistrict.lat}°N, {selectedDistrict.lon}°E</span>
                  <span>&bull;</span>
                  <span>Elevation: {selectedDistrict.elevation} m MSL</span>
                </div>
              </div>

              <HairlineBadge tone="rain" size="md">
                {selectedDistrict.zone}
              </HairlineBadge>
            </div>

            <p style={{ fontSize: '0.86rem', color: '#94a3b8', lineHeight: 1.5, marginBottom: '1.5rem', background: 'rgba(255, 255, 255, 0.03)', padding: '0.65rem 0.95rem', borderRadius: '10px', borderLeft: `3px solid ${selectedDistrict.zoneColor}` }}>
              {selectedDistrict.desc}
            </p>

            {/* Model Forecast Display Box */}
            {modelPrediction && (
              <div 
                style={{ 
                  background: modelPrediction.is_rain ? 'rgba(56, 189, 248, 0.12)' : 'rgba(52, 211, 153, 0.12)', 
                  border: modelPrediction.is_rain ? '1px solid rgba(56, 189, 248, 0.35)' : '1px solid rgba(52, 211, 153, 0.35)', 
                  borderRadius: '18px', 
                  padding: '1.5rem', 
                  marginBottom: '1.5rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  flexWrap: 'wrap',
                  gap: '1.25rem'
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '1.1rem' }}>
                  <div style={{ 
                    background: modelPrediction.is_rain ? 'rgba(56, 189, 248, 0.20)' : 'rgba(52, 211, 153, 0.20)', 
                    padding: '0.9rem', 
                    borderRadius: '16px', 
                    color: modelPrediction.is_rain ? '#38bdf8' : '#34d399'
                  }}>
                    {modelPrediction.is_rain ? <CloudRain size={36} /> : <Sun size={36} />}
                  </div>
                  <div>
                    <span style={{ fontSize: '0.78rem', fontWeight: 600, color: 'var(--text-silver)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                      24h Forward Model Forecast
                    </span>
                    <h4 style={{ fontSize: '1.65rem', fontWeight: 800, color: '#ffffff', letterSpacing: '-0.02em', lineHeight: 1.15 }}>
                      <TextMorph>{modelPrediction.category}</TextMorph>
                    </h4>
                    <span style={{ fontSize: '0.82rem', color: modelPrediction.is_rain ? '#7dd3fc' : '#86efac' }}>
                      {modelPrediction.confidence_tier}
                    </span>
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-silver)' }}>Probability:</div>
                  <div style={{ fontSize: '2.1rem', fontWeight: 800, color: modelPrediction.is_rain ? '#38bdf8' : '#34d399', letterSpacing: '-0.03em', lineHeight: 1 }}>
                    <NumberRoll value={Math.round(modelPrediction.rain_probability * 100)} suffix="%" duration={500} />
                  </div>
                  <div style={{ fontSize: '0.80rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                    Est: <strong>{modelPrediction.predicted_amount_mm} mm</strong>
                  </div>
                </div>
              </div>
            )}

            {/* Live Atmospheric Telemetry Grid for Selected District */}
            {liveTelemetry && (
              <div>
                <span style={{ fontSize: '0.76rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', display: 'block', marginBottom: '0.65rem' }}>
                  Real-Time Satellite Readings ({selectedDistrict.name}):
                </span>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.85rem' }}>
                  <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#f87171', fontSize: '0.74rem' }}>
                      <Sun size={14} /> Temp
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginTop: '0.2rem' }}>
                      <NumberRoll value={liveTelemetry.temp} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix="°C" />
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#38bdf8', fontSize: '0.74rem' }}>
                      <Droplets size={14} /> Humidity
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginTop: '0.2rem' }}>
                      <NumberRoll value={liveTelemetry.humidity} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix="%" />
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#8aa2ff', fontSize: '0.74rem' }}>
                      <Gauge size={14} /> Pressure
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginTop: '0.2rem' }}>
                      <NumberRoll value={liveTelemetry.pressure} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix=" hPa" />
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#a78bfa', fontSize: '0.74rem' }}>
                      <Wind size={14} /> Wind
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginTop: '0.2rem' }}>
                      <NumberRoll value={liveTelemetry.wind} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix=" km/h" />
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#fbbf24', fontSize: '0.74rem' }}>
                      <Layers size={14} /> Cloud Deck
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginTop: '0.2rem' }}>
                      <NumberRoll value={liveTelemetry.cloud} suffix="%" />
                    </div>
                  </div>

                  <div style={{ background: 'rgba(255, 255, 255, 0.04)', padding: '0.85rem', borderRadius: '12px', border: '1px solid rgba(255, 255, 255, 0.08)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', color: '#34d399', fontSize: '0.74rem' }}>
                      <CloudRain size={14} /> Rain Today
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 700, color: '#ffffff', marginTop: '0.2rem' }}>
                      <NumberRoll value={liveTelemetry.rainToday} format={{ minimumFractionDigits: 1, maximumFractionDigits: 1 }} suffix=" mm" />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* District Environmental Advisory & Refresh Action */}
          <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '0.75rem' }}>
            <div style={{ fontSize: '0.82rem', color: 'var(--text-silver)', maxWidth: '420px', lineHeight: 1.45 }}>
              <span style={{ fontWeight: 600, color: '#ffffff' }}>Regional Advisory: </span>
              {modelPrediction?.advisory || 'Standard municipal water management active.'}
            </div>

            <HairlineActionButton onClick={() => analyzeDistrictWeather(selectedDistrict)} disabled={isLoading}>
              <RefreshCw size={13} className={isLoading ? 'hairline-spin' : ''} />
              <span>{isLoading ? 'Querying...' : 'Re-sample Satellite'}</span>
            </HairlineActionButton>
          </div>
        </HairlineCard>

      </div>
    </div>
  );
}
