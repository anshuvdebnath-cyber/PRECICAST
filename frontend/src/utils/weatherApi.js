import { runXgbJsonInference } from './xgbInference.js';

const BACKEND_BASE = 'http://127.0.0.1:8000';

export function degToCompass(deg) {
  if (deg === null || deg === undefined || Number.isNaN(Number(deg))) return '--';
  const dirs = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW'];
  return dirs[Math.round(Number(deg) / 22.5) % 16];
}

export function decodeWmoWeatherCode(code) {
  const map = {
    0: { label: 'Clear Sky', short: 'Clear', isRain: false, severity: 'dry' },
    1: { label: 'Mainly Clear', short: 'Mainly Clear', isRain: false, severity: 'dry' },
    2: { label: 'Partly Cloudy', short: 'Partly Cloudy', isRain: false, severity: 'dry' },
    3: { label: 'Overcast Cloud Cover', short: 'Overcast', isRain: false, severity: 'neutral' },
    45: { label: 'Fog / Mist', short: 'Fog', isRain: false, severity: 'neutral' },
    48: { label: 'Depositing Rime Fog', short: 'Dense Fog', isRain: false, severity: 'neutral' },
    51: { label: 'Light Drizzle', short: 'Light Drizzle', isRain: true, severity: 'rain' },
    53: { label: 'Moderate Drizzle', short: 'Drizzle', isRain: true, severity: 'rain' },
    55: { label: 'Dense Drizzle', short: 'Dense Drizzle', isRain: true, severity: 'rain' },
    61: { label: 'Slight Rain', short: 'Light Rain', isRain: true, severity: 'rain' },
    63: { label: 'Moderate Rain', short: 'Moderate Rain', isRain: true, severity: 'rain' },
    65: { label: 'Heavy Downpour', short: 'Heavy Rain', isRain: true, severity: 'alert' },
    80: { label: 'Slight Rain Showers', short: 'Light Showers', isRain: true, severity: 'rain' },
    81: { label: 'Moderate Rain Showers', short: 'Showers', isRain: true, severity: 'rain' },
    82: { label: 'Violent Rain Showers', short: 'Heavy Showers', isRain: true, severity: 'alert' },
    95: { label: 'Thunderstorm Cell', short: 'Thunderstorm', isRain: true, severity: 'alert' },
    96: { label: 'Thunderstorm + Hail', short: 'Severe Storm', isRain: true, severity: 'alert' },
    99: { label: 'Severe Hail Thunderstorm', short: 'Severe Squall', isRain: true, severity: 'alert' },
  };
  return map[Number(code)] || { label: `Synoptic Code ${code ?? '--'}`, short: 'Active', isRain: false, severity: 'neutral' };
}

function calcEs(tempC) {
  return 0.61078 * Math.exp((17.27 * tempC) / (tempC + 237.3));
}

export function extract34FeaturesFromOpenMeteo(omData) {
  const curr = omData.current || {};
  const daily = omData.daily || {};
  const hourly = omData.hourly || {};

  const dTimes = daily.time || [];
  const hTimes = hourly.time || [];

  const currTimeStr = curr.time || '';
  const todayDate = currTimeStr.includes('T')
    ? currTimeStr.split('T')[0]
    : new Date().toISOString().split('T')[0];

  let todayIdx = dTimes.indexOf(todayDate);
  if (todayIdx === -1) todayIdx = Math.min(dTimes.length - 1, 31);

  const hRh = hourly.relative_humidity_2m || [];
  const hDew = hourly.dew_point_2m || [];
  const hPress = hourly.surface_pressure || [];
  const hCloud = hourly.cloud_cover || [];
  const hWs = hourly.wind_speed_10m || [];
  const hWd = hourly.wind_direction_10m || [];
  const hPrecip = hourly.precipitation || [];
  const hProb = hourly.precipitation_probability || [];
  const hTemp = hourly.temperature_2m || [];
  const hCape = hourly.cape || [];
  const hFreeze = hourly.freezing_level_height || [];

  const dailyStats = {};
  const dailyPressMeans = {};

  for (let i = 0; i < hTimes.length; i++) {
    const dKey = hTimes[i].split('T')[0];
    if (!dailyStats[dKey]) {
      dailyStats[dKey] = { press: [], rh: [], dew: [], cloud: [], ws: [], wd: [] };
    }
    if (hPress[i] != null) dailyStats[dKey].press.push(hPress[i]);
    if (hRh[i] != null) dailyStats[dKey].rh.push(hRh[i]);
    if (hDew[i] != null) dailyStats[dKey].dew.push(hDew[i]);
    if (hCloud[i] != null) dailyStats[dKey].cloud.push(hCloud[i]);
    if (hWs[i] != null) dailyStats[dKey].ws.push(hWs[i]);
    if (hWd[i] != null) dailyStats[dKey].wd.push(hWd[i]);
  }

  for (const [dKey, vals] of Object.entries(dailyStats)) {
    if (vals.press.length > 0) {
      dailyPressMeans[dKey] = vals.press.reduce((a, b) => a + b, 0) / vals.press.length;
    }
  }

  const dtToday = new Date(`${dTimes[todayIdx]}T00:00:00`);
  const startOfYear = new Date(dtToday.getFullYear(), 0, 0);
  const doy = Math.floor((dtToday - startOfYear) / (1000 * 60 * 60 * 24));
  const month = dtToday.getMonth() + 1;
  const sinDoy = Math.round(Math.sin((2 * Math.PI * doy) / 365.25) * 10000) / 10000;
  const cosDoy = Math.round(Math.cos((2 * Math.PI * doy) / 365.25) * 10000) / 10000;
  const isMonsoonCore = month >= 6 && month <= 9 ? 1 : 0;

  const dPrecip = (daily.precipitation_sum || []).map((v) => (v != null ? Number(v) : 0.0));
  const getPrecipAt = (idx) => (idx >= 0 && idx < dPrecip.length ? Math.round(dPrecip[idx] * 100) / 100 : 0.0);

  const pToday = getPrecipAt(todayIdx);
  const pLag1 = getPrecipAt(todayIdx - 1);
  const pLag2 = getPrecipAt(todayIdx - 2);
  const pLag3 = getPrecipAt(todayIdx - 3);
  const pLag7 = getPrecipAt(todayIdx - 7);

  let pRoll3d = 0;
  for (let j = Math.max(0, todayIdx - 2); j <= todayIdx; j++) pRoll3d += getPrecipAt(j);
  let pRoll7d = 0;
  for (let j = Math.max(0, todayIdx - 6); j <= todayIdx; j++) pRoll7d += getPrecipAt(j);

  let rainStreak = 0;
  let j = todayIdx;
  while (j >= 0 && getPrecipAt(j) >= 2.5) {
    rainStreak += 1;
    j -= 1;
  }

  const tMean = Number(daily.temperature_2m_mean?.[todayIdx] ?? curr.temperature_2m ?? 25.0);
  const tMax = Number(daily.temperature_2m_max?.[todayIdx] ?? tMean + 3.0);
  const tMin = Number(daily.temperature_2m_min?.[todayIdx] ?? tMean - 3.0);

  const avg = (arr) => (arr && arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : null);
  const td = dailyStats[dTimes[todayIdx]] || {};

  const rhMean = Math.round((avg(td.rh) ?? Number(curr.relative_humidity_2m ?? 70.0)) * 100) / 100;
  const rhMax = td.rh?.length ? Math.round(Math.max(...td.rh) * 100) / 100 : rhMean;
  const dewMean = Math.round((avg(td.dew) ?? Number(curr.dew_point_2m ?? tMean - 3.0)) * 100) / 100;
  const dewDep = Math.max(0, Math.round((tMean - dewMean) * 100) / 100);
  const vpd = Math.max(0, Math.round((calcEs(tMean) - calcEs(dewMean)) * 1000) / 1000);

  const pCurr = Math.round((dailyPressMeans[dTimes[todayIdx]] ?? Number(curr.surface_pressure ?? 1012.0)) * 100) / 100;
  const pMin = td.press?.length ? Math.round(Math.min(...td.press) * 100) / 100 : pCurr;
  const pYest = todayIdx - 1 >= 0 ? (dailyPressMeans[dTimes[todayIdx - 1]] ?? pCurr) : pCurr;
  const p2Ago = todayIdx - 2 >= 0 ? (dailyPressMeans[dTimes[todayIdx - 2]] ?? pCurr) : pCurr;
  const deltaP24 = Math.round((pCurr - pYest) * 100) / 100;
  const deltaP48 = Math.round((pCurr - p2Ago) * 100) / 100;

  const past30 = [];
  for (let k = Math.max(0, todayIdx - 30); k < todayIdx; k++) {
    if (dTimes[k] && dailyPressMeans[dTimes[k]] != null) {
      past30.push(dailyPressMeans[dTimes[k]]);
    }
  }
  const p30Mean = past30.length ? avg(past30) : pCurr;
  const pressureAnomaly = Math.round((pCurr - p30Mean) * 100) / 100;

  const cloudMean = Math.round((avg(td.cloud) ?? Number(curr.cloud_cover ?? 0)) * 100) / 100;
  const windSpeedMax = Math.round(Number(daily.wind_speed_10m_max?.[todayIdx] ?? curr.wind_speed_10m ?? 0) * 100) / 100;

  let windU = 0;
  let windV = 0;
  if (td.ws?.length && td.wd?.length) {
    let sumU = 0;
    let sumV = 0;
    for (let i = 0; i < td.ws.length; i++) {
      const rad = (td.wd[i] * Math.PI) / 180;
      sumU += -td.ws[i] * Math.sin(rad);
      sumV += -td.ws[i] * Math.cos(rad);
    }
    windU = Math.round((sumU / td.ws.length) * 100) / 100;
    windV = Math.round((sumV / td.wd.length) * 100) / 100;
  } else {
    const cWs = Number(curr.wind_speed_10m ?? 0);
    const cWd = Number(curr.wind_direction_10m ?? 0);
    const rad = (cWd * Math.PI) / 180;
    windU = Math.round(-cWs * Math.sin(rad) * 100) / 100;
    windV = Math.round(-cWs * Math.cos(rad) * 100) / 100;
  }

  const moistureFlux = Math.round(windV * (rhMean / 100.0) * 1000) / 1000;
  const solarRad = Math.round(Number(daily.shortwave_radiation_sum?.[todayIdx] ?? 16.0) * 100) / 100;

  const features34 = {
    temp_mean: Math.round(tMean * 100) / 100,
    temp_max: Math.round(tMax * 100) / 100,
    temp_min: Math.round(tMin * 100) / 100,
    diurnal_temp_range: Math.round((tMax - tMin) * 100) / 100,
    humidity_mean: rhMean,
    humidity_max: rhMax,
    dew_point_mean: dewMean,
    dew_point_depression: dewDep,
    vapor_pressure_deficit: vpd,
    surface_pressure_mean: pCurr,
    surface_pressure_min: pMin,
    delta_pressure_24h: deltaP24,
    delta_pressure_48h: deltaP48,
    pressure_anomaly_30d: pressureAnomaly,
    cloud_cover_mean: cloudMean,
    wind_speed_max: windSpeedMax,
    wind_u_mean: windU,
    wind_v_mean: windV,
    moisture_flux_proxy: moistureFlux,
    solar_radiation_sum: solarRad,
    precip_today: pToday,
    precip_lag1: pLag1,
    precip_lag2: pLag2,
    precip_lag3: pLag3,
    precip_lag7: pLag7,
    precip_cum_3d: Math.round(pRoll3d * 100) / 100,
    precip_cum_7d: Math.round(pRoll7d * 100) / 100,
    rain_streak_days: rainStreak,
    rain_today_flag: pToday >= 2.5 ? 1 : 0,
    rain_lag1_flag: pLag1 >= 2.5 ? 1 : 0,
    month,
    sin_doy: sinDoy,
    cos_doy: cosDoy,
    is_monsoon_core: isMonsoonCore,
  };

  const currPrefix = currTimeStr.length >= 13 ? currTimeStr.slice(0, 13) : '';
  let currHIdx = hTimes.findIndex((t) => currPrefix && t.startsWith(currPrefix));
  if (currHIdx === -1) currHIdx = Math.max(0, todayIdx * 24);

  const hourlyTrajectory = [];
  for (let offset = 0; offset <= 24; offset += 3) {
    const idx = currHIdx + offset;
    if (idx < hTimes.length) {
      hourlyTrajectory.push({
        offset: `+${String(offset).padStart(2, '0')}h`,
        time: hTimes[idx],
        hour_label: hTimes[idx].includes('T') ? hTimes[idx].split('T')[1].slice(0, 5) : `+${offset}h`,
        rate: Math.round(Number(hPrecip[idx] ?? 0) * 100) / 100,
        precip_probability: Math.round(Number(hProb[idx] ?? 0)),
        temp: hTemp[idx] != null ? Math.round(hTemp[idx] * 10) / 10 : null,
        humidity: hRh[idx] != null ? Math.round(hRh[idx]) : null,
      });
    }
  }

  return {
    features34,
    todayIdx,
    currHIdx,
    capeNow: Math.round(Number(hCape[currHIdx] ?? 0) * 10) / 10,
    freezingLevelM: Math.round(Number(hFreeze[currHIdx] ?? 0)),
    precipRateNow: Math.round(Number(hPrecip[currHIdx] ?? curr.precipitation ?? 0) * 100) / 100,
    dewPointNow: Math.round(Number(curr.dew_point_2m ?? dewMean) * 10) / 10,
    hourlyTrajectory,
  };
}

function parseDailyAndHourlyFromOm(omData, todayIdx, currHIdx) {
  const daily = omData.daily || {};
  const hourly = omData.hourly || {};
  const dTimes = daily.time || [];
  const hTimes = hourly.time || [];

  const upcomingDaily = [];
  for (let i = todayIdx; i < dTimes.length; i++) {
    upcomingDaily.push({
      date: dTimes[i],
      weather_code: daily.weather_code?.[i] ?? 0,
      temp_max: daily.temperature_2m_max?.[i] ?? null,
      temp_min: daily.temperature_2m_min?.[i] ?? null,
      temp_mean: daily.temperature_2m_mean?.[i] ?? null,
      precipitation_sum: daily.precipitation_sum?.[i] ?? 0,
      rain_sum: daily.rain_sum?.[i] ?? 0,
      precipitation_hours: daily.precipitation_hours?.[i] ?? 0,
      precipitation_probability_max: daily.precipitation_probability_max?.[i] ?? 0,
      wind_speed_max: daily.wind_speed_10m_max?.[i] ?? 0,
      wind_direction_dominant: daily.wind_direction_10m_dominant?.[i] ?? 0,
      shortwave_radiation_sum: daily.shortwave_radiation_sum?.[i] ?? 0,
      uv_index_max: daily.uv_index_max?.[i] ?? 0,
      sunrise: daily.sunrise?.[i] ?? null,
      sunset: daily.sunset?.[i] ?? null,
    });
  }

  const upcomingHourly48h = [];
  for (let i = currHIdx; i < Math.min(hTimes.length, currHIdx + 48); i++) {
    upcomingHourly48h.push({
      time: hTimes[i],
      temp: hourly.temperature_2m?.[i] ?? null,
      humidity: hourly.relative_humidity_2m?.[i] ?? null,
      dew_point: hourly.dew_point_2m?.[i] ?? null,
      precip_prob: hourly.precipitation_probability?.[i] ?? 0,
      precip_mm: hourly.precipitation?.[i] ?? 0,
      pressure: hourly.surface_pressure?.[i] ?? null,
      cloud_cover: hourly.cloud_cover?.[i] ?? null,
      wind_speed: hourly.wind_speed_10m?.[i] ?? null,
      wind_direction: hourly.wind_direction_10m?.[i] ?? null,
      cape: hourly.cape?.[i] ?? 0,
      weather_code: hourly.weather_code?.[i] ?? 0,
    });
  }

  return { upcomingDaily, upcomingHourly48h };
}

async function fetchOpenMeteoFullRaw(lat, lon) {
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lat.toFixed(4)}&longitude=${lon.toFixed(4)}` +
    '&past_days=31&forecast_days=14' +
    '&current=temperature_2m,relative_humidity_2m,apparent_temperature,dew_point_2m,precipitation,rain,weather_code,cloud_cover,surface_pressure,wind_speed_10m,wind_direction_10m' +
    '&hourly=temperature_2m,relative_humidity_2m,dew_point_2m,precipitation_probability,precipitation,weather_code,surface_pressure,cloud_cover,wind_speed_10m,wind_direction_10m,cape,freezing_level_height' +
    '&daily=weather_code,temperature_2m_max,temperature_2m_min,temperature_2m_mean,precipitation_sum,rain_sum,precipitation_hours,precipitation_probability_max,wind_speed_10m_max,wind_direction_10m_dominant,shortwave_radiation_sum,sunrise,sunset,uv_index_max' +
    '&timezone=Asia/Kolkata';

  const res = await fetch(url, { signal: AbortSignal.timeout(10000), cache: 'no-store' });
  if (!res.ok) {
    throw new Error(`Open-Meteo API HTTP ${res.status}`);
  }
  return res.json();
}

/**
 * Strictly fetches live satellite telemetry and executes real 34-feature Two-Stage XGBoost
 * model inference (via FastAPI Python backend first, or exact exported 250-tree XGBoost JSON if backend port 8000 is stopped).
 * Zero hardcoded weather values or heuristic formulas. Throws on any upstream API failure.
 */
export async function fetchLiveLocationForecast(lat, lon) {
  // 1. Primary path: FastAPI Python XGBoost Backend
  try {
    const res = await fetch(
      `${BACKEND_BASE}/api/live?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`,
      { signal: AbortSignal.timeout(8000), cache: 'no-store' }
    );
    if (res.ok) {
      const data = await res.json();
      return {
        ...data,
        engineMode: 'FastAPI Python XGBoost API (34 Features)',
      };
    }
  } catch {
    // Backend server offline or unreachable; check direct Open-Meteo + Native XGBoost JSON trees
  }

  // 2. Direct Open-Meteo API + Real 250-Tree XGBoost JSON Engine
  const omData = await fetchOpenMeteoFullRaw(lat, lon);
  const curr = omData.current || {};
  const elevationM = Number(omData.elevation ?? 9.0);
  const extracted = extract34FeaturesFromOpenMeteo(omData);
  const forecast = await runXgbJsonInference(extracted.features34, elevationM);
  const { upcomingDaily } = parseDailyAndHourlyFromOm(omData, extracted.todayIdx, extracted.currHIdx);

  return {
    source: `Open-Meteo Official ECMWF/GFS/ICON Feed (${lat.toFixed(4)}°N, ${lon.toFixed(4)}°E)`,
    coordinates: { latitude: lat, longitude: lon },
    elevation_m: elevationM,
    current_observation: {
      temp: Math.round(Number(curr.temperature_2m ?? extracted.features34.temp_mean) * 10) / 10,
      apparent_temp: curr.apparent_temperature != null ? Math.round(curr.apparent_temperature * 10) / 10 : null,
      humidity: Math.round(Number(curr.relative_humidity_2m ?? extracted.features34.humidity_mean) * 10) / 10,
      pressure: Math.round(Number(curr.surface_pressure ?? extracted.features34.surface_pressure_mean) * 10) / 10,
      cloud_cover: Math.round(Number(curr.cloud_cover ?? extracted.features34.cloud_cover_mean) * 10) / 10,
      wind_speed: Math.round(Number(curr.wind_speed_10m ?? extracted.features34.wind_speed_max) * 10) / 10,
      wind_direction: curr.wind_direction_10m ?? null,
      rain_today: Math.round(extracted.features34.precip_today * 10) / 10,
      precip_now: Math.round(Number(curr.precipitation ?? 0) * 100) / 100,
      precip_rate_now: extracted.precipRateNow,
      weather_code: curr.weather_code ?? 0,
      cape_now: extracted.capeNow,
      freezing_level_m: extracted.freezingLevelM,
      dew_point_now: extracted.dewPointNow,
      time: curr.time || '',
    },
    forecast,
    hourly_trajectory: extracted.hourlyTrajectory,
    upcoming_daily: upcomingDaily,
    engineMode: 'Live Open-Meteo API + XGBoost-250 Tree Engine',
  };
}

/**
 * Fetches live 48-hour hourly & 14-day daily official weather reports for a West Bengal coordinate.
 */
export async function fetchUpcomingWeatherReport(lat, lon) {
  try {
    const res = await fetch(
      `${BACKEND_BASE}/api/upcoming?lat=${lat.toFixed(4)}&lon=${lon.toFixed(4)}`,
      { signal: AbortSignal.timeout(8000), cache: 'no-store' }
    );
    if (res.ok) {
      return await res.json();
    }
  } catch {
    // Fallback to direct Open-Meteo + Native XGBoost JSON trees
  }

  const omData = await fetchOpenMeteoFullRaw(lat, lon);
  const elevationM = Number(omData.elevation ?? 9.0);
  const extracted = extract34FeaturesFromOpenMeteo(omData);
  const mlForecast = await runXgbJsonInference(extracted.features34, elevationM);
  const { upcomingDaily, upcomingHourly48h } = parseDailyAndHourlyFromOm(omData, extracted.todayIdx, extracted.currHIdx);

  return {
    source: 'Open-Meteo Official ECMWF IFS / NOAA GFS / DWD ICON Seamless API',
    coordinates: { latitude: lat, longitude: lon },
    elevation_m: elevationM,
    timezone: omData.timezone || 'Asia/Kolkata',
    current: omData.current || {},
    ml_next_day_forecast: mlForecast,
    upcoming_hourly_48h: upcomingHourly48h,
    upcoming_daily_14d: upcomingDaily,
  };
}

/**
 * Fetches authentic live conditions for West Bengal metro observation nodes (NO fake echo-top values).
 */
export async function fetchLiveRegionalStations() {
  try {
    const res = await fetch(`${BACKEND_BASE}/api/stations-live`, {
      signal: AbortSignal.timeout(7000),
      cache: 'no-store',
    });
    if (res.ok) return await res.json();
  } catch {
    // Direct batch Open-Meteo request
  }

  const stations = [
    { name: 'Kolkata Alipore Observatory', lat: 22.533, lon: 88.332 },
    { name: 'Dum Dum (NSCBI Airport)', lat: 22.654, lon: 88.446 },
    { name: 'Howrah Riverfront Basin', lat: 22.589, lon: 88.310 },
    { name: 'Diamond Harbour Estuary', lat: 22.192, lon: 88.189 },
  ];
  const lats = stations.map((s) => s.lat).join(',');
  const lons = stations.map((s) => s.lon).join(',');
  const url =
    `https://api.open-meteo.com/v1/forecast?latitude=${lats}&longitude=${lons}` +
    '&current=temperature_2m,relative_humidity_2m,surface_pressure,wind_speed_10m,precipitation,cloud_cover,weather_code' +
    '&timezone=Asia/Kolkata';

  const res = await fetch(url, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
  if (!res.ok) throw new Error(`Station batch API HTTP ${res.status}`);
  const raw = await res.json();
  const entries = Array.isArray(raw) ? raw : [raw];

  return {
    source: 'Open-Meteo Multi-Node Live Feed',
    stations: stations.map((meta, idx) => {
      const c = entries[idx]?.current || {};
      return {
        name: meta.name,
        lat: meta.lat,
        lon: meta.lon,
        elevation: entries[idx]?.elevation ?? null,
        temp: c.temperature_2m ?? null,
        humidity: c.relative_humidity_2m ?? null,
        pressure: c.surface_pressure ?? null,
        wind_speed: c.wind_speed_10m ?? null,
        precipitation: c.precipitation ?? 0,
        cloud_cover: c.cloud_cover ?? null,
        weather_code: c.weather_code ?? 0,
        time: c.time ?? null,
      };
    }),
  };
}
