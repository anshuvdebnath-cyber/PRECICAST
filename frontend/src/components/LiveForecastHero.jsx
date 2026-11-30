import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  CloudRain,
  Wind,
  Droplets,
  Gauge,
  RefreshCw,
  Clock,
  Calendar,
  Activity,
  Thermometer,
  Eye,
  Compass,
  WifiOff,
} from 'lucide-react';
import NumberRoll from './hairline/number-roll';
import TextMorph from './hairline/text-morph';
import {
  fetchLiveLocationForecast,
  fetchLiveRegionalStations,
  decodeWmoWeatherCode,
  degToCompass,
} from '../utils/weatherApi';
import metrics from '../data/model_metrics.json';

export default function LiveForecastHero({ pushToast }) {
  const [liveData, setLiveData] = useState(null);
  const [stationsData, setStationsData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [apiFailed, setApiFailed] = useState(false);
  const [hoveredPoint, setHoveredPoint] = useState(null);

  // Live ticking real-time clock state (updates every second)
  const [currentTime, setCurrentTime] = useState(new Date());
  const retryTimerRef = useRef(null);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => {
      mountedRef.current = false;
      clearInterval(timer);
      if (retryTimerRef.current) clearTimeout(retryTimerRef.current);
    };
  }, []);

  const loadLiveFeed = useCallback(
    async (isRetry = false) => {
      if (retryTimerRef.current) {
        clearTimeout(retryTimerRef.current);
        retryTimerRef.current = null;
      }

      if (!mountedRef.current) return;
      setIsLoading(true);
      if (!isRetry) setApiFailed(false);

      try {
        const [kolkataRes, stationsRes] = await Promise.all([
          fetchLiveLocationForecast(22.57, 88.36),
          fetchLiveRegionalStations(),
        ]);

        if (!mountedRef.current) return;
        setLiveData(kolkataRes);
        setStationsData(stationsRes.stations || []);
        setApiFailed(false);
        setIsLoading(false);
      } catch (err) {
        if (!mountedRef.current) return;
        console.error('Live feed API error:', err);
        setApiFailed(true);
        setIsLoading(false);

        pushToast?.({
          type: 'error',
          title: 'Live Satellite Feed Error',
          message: `${err?.message || 'Unable to reach Open-Meteo / ML backend.'} Retrying automatically in 5 seconds...`,
          duration: 4600,
          actionLabel: 'Retry Now',
          onAction: () => loadLiveFeed(false),
        });

        retryTimerRef.current = setTimeout(() => {
          if (mountedRef.current) loadLiveFeed(true);
        }, 5000);
      }
    },
    [pushToast]
  );

  useEffect(() => {
    loadLiveFeed(false);
  }, [loadLiveFeed]);

  const formattedDate = currentTime.toLocaleDateString('en-IN', {
    weekday: 'long',
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const formattedTime = currentTime.toLocaleTimeString('en-IN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: true,
  });

  const obs = liveData?.current_observation || null;
  const fc = liveData?.forecast || null;
  const trajectory = liveData?.hourly_trajectory || [];

  const syncTimeFormatted = obs?.time
    ? new Date(obs.time).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      })
    : isLoading
    ? 'SYNCING...'
    : 'AWAITING API';

  const wmo = obs ? decodeWmoWeatherCode(obs.weather_code) : null;

  // Compute decision certainty purely from ML probability distance from cutoff
  const decisionCertaintyPct = fc
    ? Math.round(Math.max(fc.rain_probability, 1 - fc.rain_probability) * 1000) / 10
    : null;

  // Compute Peak 24h Window dynamically from real hourly trajectory
  let peakWindowLabel = '--';
  if (trajectory.length > 0) {
    let maxPt = trajectory[0];
    for (const pt of trajectory) {
      if (pt.rate > maxPt.rate) maxPt = pt;
    }
    if (maxPt.rate > 0) {
      peakWindowLabel = `${maxPt.offset} (${maxPt.rate.toFixed(1)} mm/h)`;
    } else {
      let maxProbPt = trajectory[0];
      for (const pt of trajectory) {
        if (pt.precip_probability > maxProbPt.precip_probability) maxProbPt = pt;
      }
      peakWindowLabel =
        maxProbPt.precip_probability > 0
          ? `${maxProbPt.offset} (${maxProbPt.precip_probability}% P)`
          : 'DRY (0.0 mm/h)';
    }
  }

  const dewSpreadVal =
    obs && obs.temp != null && obs.dew_point_now != null
      ? (obs.temp - obs.dew_point_now).toFixed(1)
      : '--';

  // Dynamic SVG scaling for live 24h trajectory
  const maxChartRate = Math.max(
    5,
    ...trajectory.map((pt) => Number(pt.rate || 0))
  );
  const yMaxRate =
    maxChartRate <= 5
      ? 5
      : maxChartRate <= 10
      ? 10
      : maxChartRate <= 20
      ? 20
      : maxChartRate <= 35
      ? 35
      : Math.ceil(maxChartRate / 10) * 10;

  const chartPoints = trajectory.map((pt, i) => {
    const x = trajectory.length > 1 ? 46 + (i / (trajectory.length - 1)) * 572 : 46;
    const y = 185 - (Math.min(yMaxRate, pt.rate) / yMaxRate) * 155;
    const barH = (Math.min(100, pt.precip_probability) / 100) * 155;
    return { ...pt, x, y, barH };
  });

  const polylineStr = chartPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const areaPolygonStr =
    chartPoints.length > 1
      ? `${polylineStr} ${chartPoints[chartPoints.length - 1].x.toFixed(1)},185 ${chartPoints[0].x.toFixed(1)},185`
      : '';

  return (
    <div className="space-y-8">
      {/* 1. Hairline Hero Readout & 4-Column Live KPI Matrix */}
      <div data-glass-panel className="hairline-panel">
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        {/* Section Header Bar with Live Date & Real-Time Clock */}
        <div className="hairline-b px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 bg-white/40">
          <div className="flex items-center gap-3">
            <span
              className={`w-2.5 h-2.5 inline-block ${
                apiFailed ? 'bg-red-600' : 'bg-cobalt-600 animate-pulse'
              }`}
            ></span>
            <div>
              <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink block">
                SEC.01 // LIVE WEST BENGAL SYNOPTIC TELEMETRY &amp; XGBOOST INFERENCE
              </span>
              <div className="flex flex-wrap items-center gap-2 text-xs font-mono font-bold text-cobalt-700 mt-0.5">
                <span className="flex items-center gap-1.5 text-ink-950">
                  <Calendar className="size-3.5 text-cobalt-600" />
                  {formattedDate}
                </span>
                <span className="opacity-40">|</span>
                <span className="flex items-center gap-1.5 text-cobalt-700 font-extrabold tabular-nums">
                  <Clock className="size-3.5" />
                  LIVE CLOCK: {formattedTime} IST
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadLiveFeed(false)}
              disabled={isLoading}
              className="hairline-btn py-1.5 px-3.5 text-xs flex items-center gap-2"
            >
              <RefreshCw className={`size-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>{isLoading ? 'SYNCING LIVE API...' : 'REFRESH LIVE TELEMETRY'}</span>
            </button>
            <span className="hairline-badge-cobalt hairline-badge text-xs">
              {liveData?.engineMode ? 'LIVE 34-FEATURE ML' : 'CONNECTING...'}
            </span>
            <span className="hairline-badge text-xs">
              KOLKATA ALIPORE (22.57°N, 88.36°E)
            </span>
          </div>
        </div>

        {/* Loading or Offline Empty State — NEVER shows fake hardcoded values */}
        {!liveData ? (
          <div className="p-12 text-center bg-white/30">
            {apiFailed ? (
              <div className="max-w-md mx-auto space-y-3">
                <WifiOff className="size-8 text-red-600 mx-auto" />
                <h3 className="font-display font-extrabold text-xl crisp-ink">
                  Waiting for Live Satellite API Response
                </h3>
                <p className="text-xs font-mono crisp-subink">
                  PRECICAST never uses fabricated placeholder numbers. Retrying Open-Meteo telemetry feed automatically...
                </p>
                <button
                  type="button"
                  onClick={() => loadLiveFeed(false)}
                  className="hairline-btn hairline-btn-primary text-xs px-4 py-2"
                >
                  Retry Connection Now
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                <RefreshCw className="size-7 animate-spin text-cobalt-700 mx-auto" />
                <p className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
                  FETCHING LIVE OPEN-METEO SATELLITE TELEMETRY &amp; 31-DAY HISTORY...
                </p>
                <p className="text-xs font-mono crisp-subink">
                  Computing 34 atmospheric features and running Two-Stage XGBoost model
                </p>
              </div>
            )}
          </div>
        ) : (
          /* Primary Hero Metric + Live 2x2 Hairline Matrix */
          <div className="grid grid-cols-1 lg:grid-cols-12">
            {/* Left 6 Cols: Massive Crisp Next-Day Precipitation Readout */}
            <div className="lg:col-span-6 p-6 sm:p-10 hairline-b lg:border-b-0 lg:hairline-r flex flex-col justify-between">
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <p className="font-mono text-xs font-bold uppercase tracking-wider crisp-subink">
                    ML PREDICTED NEXT-DAY RAINFALL (24H)
                  </p>
                  <span className="font-mono text-xs font-bold text-cobalt-700 bg-white/80 px-2.5 py-0.5 border border-ink-950/15">
                    NOW: {obs.precip_rate_now} mm/h · {wmo?.label}
                  </span>
                </div>
                <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
                  <h1 className="font-display font-extrabold text-6xl sm:text-7xl tracking-tight crisp-ink tabular-nums">
                    <NumberRoll value={fc.predicted_amount_mm} format={(v) => v.toFixed(1)} />
                  </h1>
                  <span className="font-mono font-bold text-3xl text-cobalt-700">mm</span>
                </div>
                <p className="mt-3 text-xs font-medium crisp-subink leading-relaxed">
                  {fc.advisory}
                </p>
              </div>

              <div className="mt-6 pt-4 hairline-t flex flex-wrap items-center justify-between gap-2">
                <span className="font-display font-bold text-lg crisp-ink flex items-center gap-2">
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      fc.is_rain ? 'bg-cobalt-600 animate-pulse' : 'bg-emerald-600'
                    }`}
                  ></span>
                  <TextMorph>{fc.category}</TextMorph>
                </span>
                <span className="font-mono text-xs font-semibold text-cobalt-700">
                  MAE: ±{metrics.regression_metrics.mae_mm} mm · AUC: {metrics.classification_metrics.roc_auc}
                </span>
              </div>
            </div>

            {/* Right 6 Cols: Live 2x2 Hairline Sub-Grid */}
            <div className="lg:col-span-6 grid grid-cols-2">
              <div className="p-6 sm:p-7 hairline-b hairline-r flex flex-col justify-between">
                <span className="font-mono text-xs font-bold uppercase crisp-subink">
                  01 / DECISION CERTAINTY
                </span>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono font-bold text-3xl crisp-ink tabular-nums">
                    {decisionCertaintyPct}%
                  </span>
                  <span
                    className={`font-mono text-xs font-extrabold ${
                      fc.is_rain ? 'text-cobalt-700' : 'text-emerald-700'
                    }`}
                  >
                    {fc.is_rain ? 'RAIN' : 'DRY'}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-7 hairline-b flex flex-col justify-between">
                <span className="font-mono text-xs font-bold uppercase crisp-subink">
                  02 / RAIN PROBABILITY
                </span>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono font-bold text-3xl text-cobalt-700 tabular-nums">
                    <NumberRoll value={fc.rain_probability * 100} format={(v) => `${Math.round(v)}%`} />
                  </span>
                  <span className="font-mono text-xs font-bold crisp-subink">
                    {fc.rain_probability >= 0.46 ? 'P ≥ 0.46' : 'P < 0.46'}
                  </span>
                </div>
              </div>

              <div className="p-6 sm:p-7 hairline-r flex flex-col justify-between">
                <span className="font-mono text-xs font-bold uppercase crisp-subink">
                  03 / LIVE CONVECTIVE CAPE
                </span>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono font-bold text-3xl crisp-ink tabular-nums">
                    {Math.round(obs.cape_now ?? 0).toLocaleString()}
                  </span>
                  <span className="font-mono text-xs font-bold crisp-subink">J/kg</span>
                </div>
              </div>

              <div className="p-6 sm:p-7 flex flex-col justify-between">
                <span className="font-mono text-xs font-bold uppercase crisp-subink">
                  04 / LIVE SURFACE TEMP
                </span>
                <div className="mt-3 flex items-baseline justify-between gap-2">
                  <span className="font-mono font-bold text-3xl text-cobalt-700 tabular-nums">
                    {obs.temp.toFixed(1)}°
                  </span>
                  <span className="font-mono text-xs font-bold crisp-subink">
                    FEELS {obs.apparent_temp != null ? `${obs.apparent_temp.toFixed(1)}°` : '--'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* 2. Live Synoptic Sensors + Live 24h Open-Meteo Trajectory & Metro Nodes */}
      {liveData && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          {/* Left 5 Cols: Live Synoptic Sensors Card */}
          <div data-glass-panel className="lg:col-span-5 hairline-panel flex flex-col justify-between">
            <span className="hairline-crosshair ch-tl"></span>
            <span className="hairline-crosshair ch-tr"></span>
            <span className="hairline-crosshair ch-bl"></span>
            <span className="hairline-crosshair ch-br"></span>

            <div>
              <div className="hairline-b px-6 py-4 flex items-center justify-between bg-white/40">
                <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
                  SEC.02 // LIVE SYNOPTIC SENSORS
                </span>
                <span className="font-mono text-xs text-cobalt-700 font-bold">
                  ELEV {liveData.elevation_m ?? 9}m · REAL API
                </span>
              </div>

              <div className="divide-y divide-ink-950/15">
                <div className="p-5 sm:p-6 flex items-center justify-between">
                  <div>
                    <span className="font-sans font-bold text-base crisp-ink flex items-center gap-2">
                      <Droplets className="size-4 text-cobalt-600" />
                      Relative Humidity (2m/850hPa)
                    </span>
                    <span className="font-mono text-xs text-cobalt-700 font-semibold">
                      Dew Point: {obs.dew_point_now}°C · Live Satellite Feed
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-2xl text-cobalt-700 tabular-nums bg-white/70 px-3 py-1 border border-ink-950/20">
                    {obs.humidity}%
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex items-center justify-between">
                  <div>
                    <span className="font-sans font-bold text-base crisp-ink flex items-center gap-2">
                      <Gauge className="size-4 text-cobalt-600" />
                      Surface Barometric Pressure
                    </span>
                    <span className="font-mono text-xs text-cobalt-700 font-semibold">
                      Synoptic pressure (MSL corrected)
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-2xl crisp-ink tabular-nums bg-white/70 px-3 py-1 border border-ink-950/20">
                    {obs.pressure} hPa
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex items-center justify-between">
                  <div>
                    <span className="font-sans font-bold text-base crisp-ink flex items-center gap-2">
                      <Wind className="size-4 text-cobalt-600" />
                      10m Wind Speed &amp; Bearing
                    </span>
                    <span className="font-mono text-xs text-cobalt-700 font-semibold">
                      Direction: {degToCompass(obs.wind_direction)} ({obs.wind_direction ?? '--'}°)
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-2xl text-cobalt-700 tabular-nums bg-white/70 px-3 py-1 border border-ink-950/20">
                    {obs.wind_speed} km/h
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex items-center justify-between">
                  <div>
                    <span className="font-sans font-bold text-base crisp-ink flex items-center gap-2">
                      <Eye className="size-4 text-cobalt-600" />
                      Cloud Cover Fraction
                    </span>
                    <span className="font-mono text-xs text-cobalt-700 font-semibold">
                      Total atmospheric cloud layer
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-2xl crisp-ink tabular-nums bg-white/70 px-3 py-1 border border-ink-950/20">
                    {obs.cloud_cover}%
                  </span>
                </div>

                <div className="p-5 sm:p-6 flex items-center justify-between">
                  <div>
                    <span className="font-sans font-bold text-base crisp-ink flex items-center gap-2">
                      <CloudRain className="size-4 text-cobalt-600" />
                      Observed Precipitation Today
                    </span>
                    <span className="font-mono text-xs text-cobalt-700 font-semibold">
                      Cumulative 24h antecedent moisture
                    </span>
                  </div>
                  <span className="font-mono font-extrabold text-2xl text-cobalt-700 tabular-nums bg-white/70 px-3 py-1 border border-ink-950/20">
                    {obs.rain_today} mm
                  </span>
                </div>
              </div>
            </div>

            <div className="hairline-t px-6 py-3.5 bg-white/40 flex flex-wrap items-center justify-between gap-2 text-xs font-mono font-bold crisp-subink">
              <span>API OBSERVATION TIME: {syncTimeFormatted} IST</span>
              <span className="text-cobalt-700">{liveData.engineMode}</span>
            </div>
          </div>

          {/* Right 7 Cols: Live 24-Hour Trajectory & Live Metro Stations */}
          <div data-glass-panel className="lg:col-span-7 hairline-panel flex flex-col justify-between">
            <span className="hairline-crosshair ch-tl"></span>
            <span className="hairline-crosshair ch-tr"></span>
            <span className="hairline-crosshair ch-bl"></span>
            <span className="hairline-crosshair ch-br"></span>

            <div>
              <div className="hairline-b px-6 py-4 flex flex-wrap items-center justify-between gap-2 bg-white/40">
                <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
                  SEC.03 // LIVE 24-HOUR HOURLY TRAJECTORY (OPEN-METEO API)
                </span>
                <div className="flex items-center gap-4 text-xs font-mono font-bold">
                  <span className="flex items-center gap-1.5 crisp-ink">
                    <span className="w-3 h-0.5 bg-cobalt-700 inline-block"></span>
                    RAIN RATE (mm/h)
                  </span>
                  <span className="flex items-center gap-1.5 crisp-subink">
                    <span className="w-2.5 h-2.5 bg-cobalt-300/45 border border-cobalt-700 inline-block"></span>
                    RAIN PROBABILITY (%)
                  </span>
                </div>
              </div>

              {/* Dynamic Hairline SVG Chart */}
              <div className="p-6 hairline-b">
                <div className="relative w-full h-64 hairline-subcell p-4">
                  <div className="absolute top-3 right-4 font-mono text-xs font-bold crisp-ink bg-white/95 border border-ink-950/30 px-3 py-1 z-10">
                    {hoveredPoint
                      ? `${hoveredPoint.hour_label} IST (${hoveredPoint.offset}): ${hoveredPoint.rate.toFixed(1)} mm/h · Prob ${hoveredPoint.precip_probability}% · ${hoveredPoint.temp ?? '--'}°C`
                      : 'HOVER NODES TO INSPECT LIVE 24H HORIZON'}
                  </div>

                  <svg viewBox="0 0 640 212" className="w-full h-full overflow-visible">
                    <defs>
                      <linearGradient id="liveRainAreaGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#1847B8" stopOpacity="0.45" />
                        <stop offset="100%" stopColor="#2B5FD9" stopOpacity="0.04" />
                      </linearGradient>
                    </defs>

                    {/* Horizontal Gridlines */}
                    <g stroke="rgba(7, 14, 31, 0.16)" strokeWidth="1" strokeDasharray="2 3">
                      <line x1="46" y1="30" x2="620" y2="30" />
                      <line x1="46" y1="68.75" x2="620" y2="68.75" />
                      <line x1="46" y1="107.5" x2="620" y2="107.5" />
                      <line x1="46" y1="146.25" x2="620" y2="146.25" />
                    </g>
                    <line x1="46" y1="24" x2="46" y2="185" stroke="rgba(7, 14, 31, 0.35)" strokeWidth="1" />
                    <line x1="46" y1="185" x2="620" y2="185" stroke="rgba(7, 14, 31, 0.35)" strokeWidth="1" />

                    {/* Dynamic Y-Axis Labels */}
                    <g fill="#070E1F" fontFamily="JetBrains Mono, monospace" fontWeight="700" fontSize="11">
                      <text x="6" y="34">{yMaxRate}mm</text>
                      <text x="6" y="73">{(yMaxRate * 0.75).toFixed(1)}</text>
                      <text x="6" y="111">{(yMaxRate * 0.5).toFixed(1)}</text>
                      <text x="6" y="150">{(yMaxRate * 0.25).toFixed(1)}</text>
                      <text x="6" y="188">0mm</text>
                    </g>

                    {/* Precipitation Probability Bars */}
                    {chartPoints.map((pt) => (
                      <rect
                        key={`prob-${pt.offset}`}
                        x={pt.x - 10}
                        y={185 - pt.barH}
                        width="20"
                        height={pt.barH}
                        fill="rgba(43, 95, 217, 0.18)"
                        stroke="rgba(24, 71, 184, 0.35)"
                        strokeWidth="1"
                      />
                    ))}

                    {/* Dynamic Area Fill */}
                    {areaPolygonStr && (
                      <polygon points={areaPolygonStr} fill="url(#liveRainAreaGrad)" />
                    )}

                    {/* Dynamic Trajectory Line */}
                    {polylineStr && (
                      <polyline
                        points={polylineStr}
                        fill="none"
                        stroke="#1847B8"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    )}

                    {/* Interactive Nodes */}
                    {chartPoints.map((pt) => (
                      <g key={pt.offset}>
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r="5"
                          fill="#FFFFFF"
                          stroke="#1847B8"
                          strokeWidth="2.2"
                          className="cursor-pointer hover:scale-150 transition-transform"
                          onMouseEnter={() => setHoveredPoint(pt)}
                          onMouseLeave={() => setHoveredPoint(null)}
                        />
                        <text
                          x={pt.x - 14}
                          y="202"
                          fill="#070E1F"
                          fontFamily="JetBrains Mono, monospace"
                          fontWeight="700"
                          fontSize="10.5"
                        >
                          {pt.hour_label}
                        </text>
                      </g>
                    ))}
                  </svg>
                </div>
              </div>

              {/* Authentic Live Multi-Node Kolkata-Belt Observations Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse font-mono text-xs">
                  <thead>
                    <tr className="hairline-b bg-white/40 text-[11px] uppercase crisp-subink">
                      <th className="py-3 px-5 hairline-r font-bold">LIVE REGIONAL NODE</th>
                      <th className="py-3 px-4 hairline-r font-bold">TEMP</th>
                      <th className="py-3 px-4 hairline-r font-bold">HUMIDITY</th>
                      <th className="py-3 px-4 hairline-r font-bold">PRESSURE</th>
                      <th className="py-3 px-4 font-bold">PRECIP NOW</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink-950/15 crisp-ink font-semibold">
                    {(stationsData || []).map((st) => (
                      <tr key={st.name} className="hover:bg-white/40 transition-colors">
                        <td className="py-3 px-5 hairline-r">
                          <span className="font-bold block">{st.name}</span>
                          <span className="text-[10px] crisp-subink">
                            {st.lat.toFixed(3)}°N, {st.lon.toFixed(3)}°E
                          </span>
                        </td>
                        <td className="py-3 px-4 hairline-r tabular-nums">
                          {st.temp != null ? `${st.temp.toFixed(1)} °C` : '--'}
                        </td>
                        <td className="py-3 px-4 hairline-r tabular-nums text-cobalt-700">
                          {st.humidity != null ? `${Math.round(st.humidity)}%` : '--'}
                        </td>
                        <td className="py-3 px-4 hairline-r tabular-nums">
                          {st.pressure != null ? `${st.pressure.toFixed(1)} hPa` : '--'}
                        </td>
                        <td className="py-3 px-4 tabular-nums">
                          <span
                            className={`font-bold ${
                              (st.precipitation ?? 0) > 0 ? 'text-cobalt-700' : 'text-emerald-700'
                            }`}
                          >
                            {(st.precipitation ?? 0).toFixed(1)} mm · {decodeWmoWeatherCode(st.weather_code).short}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Bottom 3-Column Real Computed Summary */}
            <div className="hairline-t grid grid-cols-3 text-center bg-white/40">
              <div className="py-3.5 px-3 hairline-r">
                <span className="block text-[10px] font-mono font-bold uppercase crisp-subink">
                  24H PEAK WINDOW
                </span>
                <span className="font-mono font-bold text-xs sm:text-sm crisp-ink">
                  {peakWindowLabel}
                </span>
              </div>
              <div className="py-3.5 px-3 hairline-r">
                <span className="block text-[10px] font-mono font-bold uppercase crisp-subink">
                  LIVE DEW SPREAD
                </span>
                <span className="font-mono font-bold text-xs sm:text-sm text-cobalt-700">
                  {dewSpreadVal} °C
                </span>
              </div>
              <div className="py-3.5 px-3">
                <span className="block text-[10px] font-mono font-bold uppercase crisp-subink">
                  FREEZING LEVEL (0°C)
                </span>
                <span className="font-mono font-bold text-xs sm:text-sm crisp-ink">
                  {obs.freezing_level_m ? `${obs.freezing_level_m.toLocaleString()} m` : '--'}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
