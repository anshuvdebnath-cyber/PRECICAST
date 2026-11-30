import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CalendarClock,
  Compass,
  CloudRain,
  Sun,
  Wind,
  Droplets,
  RefreshCw,
  WifiOff,
  Sunrise,
  Sunset,
  MapPin,
  ShieldCheck,
  Clock,
} from 'lucide-react';
import NumberRoll from './hairline/number-roll';
import TextMorph from './hairline/text-morph';
import { BENGAL_DISTRICTS } from '../utils/bengalGeo';
import {
  fetchUpcomingWeatherReport,
  decodeWmoWeatherCode,
  degToCompass,
} from '../utils/weatherApi';

export default function UpcomingWeatherReports({
  selectedArea,
  onSelectArea,
  onOpenMap,
  pushToast,
}) {
  const area = selectedArea || {
    lat: 22.57,
    lon: 88.36,
    name: 'Kolkata Metropolitan Area',
    zone: 'Lower Gangetic Urban Basin',
  };

  const [report, setReport] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiFailed, setApiFailed] = useState(false);
  const [hourlyRange, setHourlyRange] = useState('24h'); // '24h' | '48h'

  const retryTimerRef = useRef(null);
  const activeReqRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const loadUpcoming = useCallback(
    async (lat, lon, locName, isRetry = false) => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }

      const reqId = ++activeReqRef.current;
      if (!mountedRef.current) return;

      setIsLoading(true);
      if (!isRetry) setApiFailed(false);

      try {
        const data = await fetchUpcomingWeatherReport(lat, lon);
        if (!mountedRef.current || reqId !== activeReqRef.current) return;
        setReport(data);
        setApiFailed(false);
        setIsLoading(false);
      } catch (err) {
        if (!mountedRef.current || reqId !== activeReqRef.current) return;
        console.error('Upcoming weather API error:', err);
        setApiFailed(true);
        setIsLoading(false);

        pushToast?.({
          type: 'error',
          title: 'Upcoming Forecast API Error',
          message: `Failed to fetch live ECMWF/GFS forecast for ${locName}. Retrying automatically in 5 seconds...`,
          duration: 4600,
          actionLabel: 'Retry Now',
          onAction: () => loadUpcoming(lat, lon, locName, false),
        });

        retryTimerRef.current = setTimeout(() => {
          if (mountedRef.current && reqId === activeReqRef.current) {
            loadUpcoming(lat, lon, locName, true);
          }
        }, 5000);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    loadUpcoming(area.lat, area.lon, area.name, false);
  }, [area.lat, area.lon, area.name, loadUpcoming]);

  const handleDistrictSelect = (e) => {
    const id = e.target.value;
    const found = BENGAL_DISTRICTS.find((d) => d.id === id);
    if (!found) return;
    onSelectArea?.({
      lat: found.lat,
      lon: found.lon,
      name: found.name,
      zone: found.zone,
      isCustomPin: false,
    });
  };

  const dailyList = report?.upcoming_daily_14d || [];
  const hourlyAll = report?.upcoming_hourly_48h || [];
  const hourlySlices =
    hourlyRange === '24h'
      ? hourlyAll.slice(0, 24).filter((_, idx) => idx % 2 === 0)
      : hourlyAll.slice(0, 48).filter((_, idx) => idx % 3 === 0);

  const tomorrowNwp = dailyList.length > 1 ? dailyList[1] : dailyList[0] || null;
  const mlNextDay = report?.ml_next_day_forecast || null;

  const formatDateNice = (isoDate, idx) => {
    const d = new Date(`${isoDate}T00:00:00`);
    const tag = idx === 0 ? 'TODAY' : idx === 1 ? 'TOMORROW' : d.toLocaleDateString('en-IN', { weekday: 'short' }).toUpperCase();
    const dateStr = d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    return { tag, dateStr };
  };

  const formatTimeShort = (isoTime) => {
    if (!isoTime || !isoTime.includes('T')) return '--';
    return isoTime.split('T')[1].slice(0, 5);
  };

  return (
    <div className="space-y-8">
      {/* 1. Area Selector & Official Source Command Header */}
      <div data-glass-panel className="hairline-panel">
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        <div className="hairline-b px-6 py-4 bg-white/40 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="w-2.5 h-2.5 bg-cobalt-600 inline-block animate-pulse"></span>
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink block">
                SEC.03 // LIVE UPCOMING WEATHER REPORTS BY SELECTED WEST BENGAL AREA
              </span>
              <p className="text-xs font-medium crisp-subink mt-0.5">
                Live meteorological reports directly from Open-Meteo official ECMWF IFS, NOAA GFS &amp; DWD ICON models
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="hairline-badge-cobalt hairline-badge text-xs flex items-center gap-1.5">
              <ShieldCheck className="size-3.5" />
              OFFICIAL ECMWF + GFS + ICON API
            </span>
          </div>
        </div>

        {/* Selected Area Control Row */}
        <div className="px-6 py-4 bg-white/25 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2">
              <MapPin className="size-5 text-cobalt-700 shrink-0" />
              <div>
                <span className="font-mono text-[10px] font-bold uppercase text-cobalt-700 block">
                  SELECTED AREA FROM MAP // {area.zone}
                </span>
                <h2 className="font-display font-extrabold text-xl sm:text-2xl crisp-ink">
                  {area.name}{' '}
                  <span className="font-mono text-xs font-bold text-cobalt-700 ml-1">
                    ({area.lat.toFixed(4)}°N, {area.lon.toFixed(4)}°E · ELEV{' '}
                    {report?.elevation_m != null ? `${Math.round(report.elevation_m)}m` : '--'})
                  </span>
                </h2>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="district-switcher" className="sr-only">
              Switch West Bengal District
            </label>
            <select
              id="district-switcher"
              onChange={handleDistrictSelect}
              value={
                BENGAL_DISTRICTS.find(
                  (d) => Math.abs(d.lat - area.lat) < 0.02 && Math.abs(d.lon - area.lon) < 0.02
                )?.id || ''
              }
              className="font-mono text-xs font-bold bg-white/85 border border-ink-950/25 px-3 py-2 text-ink-950 cursor-pointer focus:outline-none focus:border-cobalt-700"
            >
              <option value="" disabled>
                {area.isCustomPin ? `Custom Map Pin (${area.lat.toFixed(2)}°N)` : 'Quick Switch District...'}
              </option>
              {BENGAL_DISTRICTS.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name} ({d.zone})
                </option>
              ))}
            </select>

            {typeof onOpenMap === 'function' && (
              <button
                type="button"
                onClick={onOpenMap}
                className="hairline-btn py-2 px-3.5 text-xs flex items-center gap-1.5"
              >
                <Compass className="size-3.5 text-cobalt-700" />
                <span>SELECT POINT ON BENGAL MAP</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => loadUpcoming(area.lat, area.lon, area.name, false)}
              disabled={isLoading}
              className="hairline-btn py-2 px-3.5 text-xs flex items-center gap-1.5"
            >
              <RefreshCw className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'LOADING...' : 'REFRESH FORECAST'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Loading / API Error Fallback State — Never fake forecasts */}
      {!report ? (
        <div data-glass-panel className="hairline-panel p-12 text-center bg-white/40">
          {apiFailed ? (
            <div className="max-w-md mx-auto space-y-3">
              <WifiOff className="size-8 text-red-600 mx-auto" />
              <h3 className="font-display font-extrabold text-xl crisp-ink">
                Official Weather API Temporarily Unreachable
              </h3>
              <p className="text-xs font-mono crisp-subink">
                Waiting for live Open-Meteo ECMWF/GFS feed for {area.name}. Retrying automatically every 5 seconds...
              </p>
              <button
                type="button"
                onClick={() => loadUpcoming(area.lat, area.lon, area.name, false)}
                className="hairline-btn hairline-btn-primary text-xs px-4 py-2"
              >
                Retry Now
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              <RefreshCw className="size-7 animate-spin text-cobalt-700 mx-auto" />
              <p className="font-mono text-xs font-bold uppercase crisp-ink">
                FETCHING LIVE 48-HOUR &amp; 14-DAY OFFICIAL FORECASTS FOR {area.name.toUpperCase()}...
              </p>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* 2. Tomorrow Dual-Engine Consensus Card (Official NWP API + PRECICAST ML) */}
          {tomorrowNwp && mlNextDay && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {/* Official NWP API Tomorrow Card */}
              <div data-glass-panel className="hairline-panel">
                <span className="hairline-crosshair ch-tl"></span>
                <span className="hairline-crosshair ch-tr"></span>
                <span className="hairline-crosshair ch-bl"></span>
                <span className="hairline-crosshair ch-br"></span>

                <div className="hairline-b px-6 py-3.5 bg-white/40 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase crisp-ink">
                    OFFICIAL NWP TOMORROW OUTLOOK ({tomorrowNwp.date})
                  </span>
                  <span className="hairline-badge text-[10px]">ECMWF / GFS / ICON</span>
                </div>

                <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 items-center">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      CONDITION
                    </span>
                    <span className="font-display font-bold text-base crisp-ink">
                      {decodeWmoWeatherCode(tomorrowNwp.weather_code).label}
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      RAIN PROBABILITY
                    </span>
                    <span className="font-mono font-extrabold text-2xl text-cobalt-700 tabular-nums">
                      {tomorrowNwp.precipitation_probability_max}%
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      EXPECTED RAIN
                    </span>
                    <span className="font-mono font-extrabold text-2xl crisp-ink tabular-nums">
                      {Number(tomorrowNwp.precipitation_sum).toFixed(1)} mm
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      TEMP MIN / MAX
                    </span>
                    <span className="font-mono font-bold text-lg crisp-ink tabular-nums">
                      {Math.round(tomorrowNwp.temp_min)}° / {Math.round(tomorrowNwp.temp_max)}°C
                    </span>
                  </div>
                </div>
              </div>

              {/* PRECICAST ML Verification Card */}
              <div data-glass-panel className="hairline-panel">
                <span className="hairline-crosshair ch-tl"></span>
                <span className="hairline-crosshair ch-tr"></span>
                <span className="hairline-crosshair ch-bl"></span>
                <span className="hairline-crosshair ch-br"></span>

                <div className="hairline-b px-6 py-3.5 bg-white/40 flex items-center justify-between">
                  <span className="font-mono text-xs font-bold uppercase crisp-ink">
                    PRECICAST XGBOOST TOMORROW PREDICTION
                  </span>
                  <span className="hairline-badge-cobalt hairline-badge text-[10px]">
                    34-FEATURE ML ENGINE
                  </span>
                </div>

                <div className="p-6 grid grid-cols-2 sm:grid-cols-4 gap-4 items-center">
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      ML CATEGORY
                    </span>
                    <span className="font-display font-bold text-base crisp-ink">
                      <TextMorph>{mlNextDay.category}</TextMorph>
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      ML RAIN PROB
                    </span>
                    <span className="font-mono font-extrabold text-2xl text-cobalt-700 tabular-nums">
                      <NumberRoll value={mlNextDay.rain_probability * 100} format={(v) => `${Math.round(v)}%`} />
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      ML DEPTH ESTIMATE
                    </span>
                    <span className="font-mono font-extrabold text-2xl crisp-ink tabular-nums">
                      <NumberRoll value={mlNextDay.predicted_amount_mm} format={(v) => `${v.toFixed(1)}`} /> mm
                    </span>
                  </div>
                  <div>
                    <span className="font-mono text-[10px] font-bold uppercase crisp-subink block">
                      CONFIDENCE TIER
                    </span>
                    <span className="font-mono font-bold text-xs text-cobalt-700">
                      {mlNextDay.confidence_tier}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 3. Next 24h / 48h Upcoming Hourly Forecast Cards */}
          <div data-glass-panel className="hairline-panel">
            <span className="hairline-crosshair ch-tl"></span>
            <span className="hairline-crosshair ch-tr"></span>
            <span className="hairline-crosshair ch-bl"></span>
            <span className="hairline-crosshair ch-br"></span>

            <div className="hairline-b px-6 py-4 bg-white/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Clock className="size-4 text-cobalt-700" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
                  HOURLY UPCOMING REPORT — {area.name.toUpperCase()}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setHourlyRange('24h')}
                  className={`hairline-btn py-1 px-3 text-xs ${hourlyRange === '24h' ? 'active-preset' : ''}`}
                >
                  Next 24 Hours (2h Step)
                </button>
                <button
                  type="button"
                  onClick={() => setHourlyRange('48h')}
                  className={`hairline-btn py-1 px-3 text-xs ${hourlyRange === '48h' ? 'active-preset' : ''}`}
                >
                  Next 48 Hours (3h Step)
                </button>
              </div>
            </div>

            <div className="p-5 overflow-x-auto">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3 min-w-[600px]">
                {hourlySlices.map((h) => {
                  const sky = decodeWmoWeatherCode(h.weather_code);
                  const dt = h.time.split('T');
                  return (
                    <div
                      key={h.time}
                      className="hairline-subcell p-3.5 bg-white/50 flex flex-col justify-between gap-2 hover:bg-white/80 transition-colors"
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono font-bold">
                        <span className="crisp-ink">{dt[1]}</span>
                        <span className="crisp-subink">{dt[0].slice(5)}</span>
                      </div>

                      <div className="flex items-baseline justify-between my-1">
                        <span className="font-mono font-extrabold text-xl crisp-ink tabular-nums">
                          {h.temp != null ? `${h.temp.toFixed(1)}°` : '--'}
                        </span>
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 border ${
                            sky.isRain
                              ? 'text-cobalt-700 border-cobalt-600/30 bg-cobalt-100/40'
                              : 'text-emerald-700 border-emerald-600/25 bg-emerald-50/50'
                          }`}
                        >
                          {sky.short}
                        </span>
                      </div>

                      <div className="space-y-1 font-mono text-[10px] font-semibold crisp-subink pt-2 hairline-t">
                        <div className="flex justify-between">
                          <span>Rain Prob:</span>
                          <span className="text-cobalt-700 font-bold">{h.precip_prob}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Precip:</span>
                          <span className="crisp-ink font-bold">{Number(h.precip_mm).toFixed(1)} mm</span>
                        </div>
                        <div className="flex justify-between">
                          <span>RH / Wind:</span>
                          <span className="crisp-ink">{Math.round(h.humidity ?? 0)}% · {Math.round(h.wind_speed ?? 0)}k</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* 4. 14-Day Extended Official Daily Weather Reports Table */}
          <div data-glass-panel className="hairline-panel">
            <span className="hairline-crosshair ch-tl"></span>
            <span className="hairline-crosshair ch-tr"></span>
            <span className="hairline-crosshair ch-bl"></span>
            <span className="hairline-crosshair ch-br"></span>

            <div className="hairline-b px-6 py-4 bg-white/40 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CalendarClock className="size-4 text-cobalt-700" />
                <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
                  EXTENDED 14-DAY OFFICIAL DAILY WEATHER REPORT — {area.name.toUpperCase()}
                </span>
              </div>
              <span className="font-mono text-xs font-bold text-cobalt-700">
                TIMEZONE: IST (ASIA/KOLKATA)
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse font-mono text-xs">
                <thead>
                  <tr className="hairline-b bg-white/40 text-[11px] uppercase crisp-subink">
                    <th className="py-3.5 px-5 hairline-r font-bold">DATE</th>
                    <th className="py-3.5 px-4 hairline-r font-bold">OFFICIAL CONDITION</th>
                    <th className="py-3.5 px-4 hairline-r font-bold">TEMP (MIN–MAX)</th>
                    <th className="py-3.5 px-4 hairline-r font-bold">RAIN PROB (%)</th>
                    <th className="py-3.5 px-4 hairline-r font-bold">PRECIP (MM / HRS)</th>
                    <th className="py-3.5 px-4 hairline-r font-bold">MAX WIND</th>
                    <th className="py-3.5 px-4 hairline-r font-bold">SOLAR / UV</th>
                    <th className="py-3.5 px-4 font-bold">SUNRISE / SUNSET</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-ink-950/15 crisp-ink font-semibold">
                  {dailyList.map((d, idx) => {
                    const { tag, dateStr } = formatDateNice(d.date, idx);
                    const sky = decodeWmoWeatherCode(d.weather_code);
                    const prob = Number(d.precipitation_probability_max ?? 0);
                    return (
                      <tr
                        key={d.date}
                        className={`hover:bg-white/50 transition-colors ${
                          idx === 1 ? 'bg-cobalt-100/25' : ''
                        }`}
                      >
                        <td className="py-3.5 px-5 hairline-r whitespace-nowrap">
                          <span
                            className={`text-[10px] font-extrabold block ${
                              idx <= 1 ? 'text-cobalt-700' : 'crisp-subink'
                            }`}
                          >
                            {tag}
                          </span>
                          <span className="font-bold">{dateStr}</span>
                        </td>

                        <td className="py-3.5 px-4 hairline-r">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-bold border ${
                              sky.severity === 'alert'
                                ? 'bg-red-50 text-red-700 border-red-300'
                                : sky.severity === 'rain'
                                ? 'bg-cobalt-100/50 text-cobalt-700 border-cobalt-300'
                                : 'bg-white/70 text-ink-950 border-ink-950/20'
                            }`}
                          >
                            {sky.isRain ? (
                              <CloudRain className="size-3.5" />
                            ) : (
                              <Sun className="size-3.5 text-amber-600" />
                            )}
                            <span>{sky.label}</span>
                          </span>
                        </td>

                        <td className="py-3.5 px-4 hairline-r tabular-nums whitespace-nowrap">
                          <span className="crisp-subink">{Math.round(d.temp_min ?? 0)}°</span>
                          <span className="mx-1 opacity-40">/</span>
                          <span className="font-extrabold text-sm">{Math.round(d.temp_max ?? 0)}°C</span>
                        </td>

                        <td className="py-3.5 px-4 hairline-r tabular-nums">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-extrabold w-9 ${
                                prob >= 50 ? 'text-cobalt-700' : 'crisp-ink'
                              }`}
                            >
                              {prob}%
                            </span>
                            <div className="w-16 h-1.5 bg-ink-950/10 overflow-hidden">
                              <div
                                className="h-full bg-cobalt-600"
                                style={{ width: `${Math.min(100, prob)}%` }}
                              />
                            </div>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 hairline-r tabular-nums whitespace-nowrap">
                          <span className="font-bold flex items-center gap-1">
                            <Droplets className="size-3.5 text-cobalt-600" />
                            {Number(d.precipitation_sum).toFixed(1)} mm
                          </span>
                          <span className="text-[10px] crisp-subink">
                            {Number(d.precipitation_hours).toFixed(0)} hrs rain
                          </span>
                        </td>

                        <td className="py-3.5 px-4 hairline-r tabular-nums whitespace-nowrap">
                          <span className="flex items-center gap-1">
                            <Wind className="size-3.5 text-cobalt-600" />
                            {Math.round(d.wind_speed_max ?? 0)} km/h
                          </span>
                          <span className="text-[10px] crisp-subink">
                            {degToCompass(d.wind_direction_dominant)} ({d.wind_direction_dominant}°)
                          </span>
                        </td>

                        <td className="py-3.5 px-4 hairline-r tabular-nums whitespace-nowrap">
                          <span>{Number(d.shortwave_radiation_sum).toFixed(1)} MJ/m²</span>
                          <span className="block text-[10px] crisp-subink">
                            UV Max {Number(d.uv_index_max).toFixed(1)}
                          </span>
                        </td>

                        <td className="py-3.5 px-4 tabular-nums whitespace-nowrap text-[11px]">
                          <div className="flex items-center gap-1 crisp-ink">
                            <Sunrise className="size-3 text-amber-600" />
                            <span>{formatTimeShort(d.sunrise)}</span>
                          </div>
                          <div className="flex items-center gap-1 crisp-subink mt-0.5">
                            <Sunset className="size-3 text-orange-600" />
                            <span>{formatTimeShort(d.sunset)}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
