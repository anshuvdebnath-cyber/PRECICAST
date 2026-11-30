import React from 'react';
import { Calendar, CloudRain, AlertTriangle, TrendingUp, Layers, Wind } from 'lucide-react';
import historicalData from '../data/historical_trends.json';
import HairlineCard from './hairline/HairlineCard';
import HairlineBadge from './hairline/HairlineBadge';
import NumberRoll from './hairline/number-roll';
import TextMorph from './hairline/text-morph';
import MorphingChart from './hairline/morphing-chart';

export default function HistoricalAnalytics() {
  const { annual_trends, monthly_averages, historical_cyclones } = historicalData;

  const annualLabels = annual_trends.map((d) => String(d.year));
  const annualValues = annual_trends.map((d) => Math.round(d.rainfall_mm ?? 0));
  const annualTitles = annual_trends.map(
    (d) => `Year ${d.year}: ${Math.round(d.rainfall_mm).toLocaleString()} mm Total`
  );

  const monthlyLabels = monthly_averages.map((d) => d.month);
  const monthlyValues = monthly_averages.map((d) => Math.round(d.avg_rainfall_mm ?? 0));
  const monthlyTitles = monthly_averages.map(
    (d) => `${d.month}: ${Math.round(d.avg_rainfall_mm).toLocaleString()} mm Climatological Average`
  );

  return (
    <div className="space-y-6">
      {/* 1. Header Banner */}
      <div data-glass-panel className="hairline-panel">
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        <div className="hairline-b px-6 py-4 flex flex-wrap items-center justify-between gap-3 bg-white/40">
          <div>
            <span className="font-mono text-xs font-bold text-cobalt-700 block uppercase tracking-wider">
              SEC.04 // CLIMATOLOGICAL RECORD &amp; RAINFALL TRENDS
            </span>
            <h2 className="font-display font-extrabold text-2xl sm:text-3xl crisp-ink">
              16-Year West Bengal Historical Archives (2010–2026)
            </h2>
          </div>
          <span className="hairline-badge-cobalt hairline-badge">
            6,153 DAYS VALIDATED
          </span>
        </div>
      </div>

      {/* 2. Overview Stat Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <HairlineCard>
          <div className="flex items-center gap-2 text-cobalt-700 mb-2 font-mono text-xs font-bold uppercase">
            <Calendar size={18} />
            <span>Verified Timeline</span>
          </div>
          <div className="font-display font-extrabold text-4xl crisp-ink tabular-nums my-1">
            2010 – 2026
          </div>
          <p className="text-xs font-medium crisp-subink leading-relaxed">
            16+ continuous years of Copernicus ECMWF ERA5 hourly gridded data calibrated with IMD ground truth.
          </p>
        </HairlineCard>

        <HairlineCard>
          <div className="flex items-center gap-2 text-emerald-700 mb-2 font-mono text-xs font-bold uppercase">
            <CloudRain size={18} />
            <span>IMD Normal Baseline</span>
          </div>
          <div className="font-display font-extrabold text-4xl text-emerald-700 tabular-nums my-1">
            <NumberRoll value={1650} suffix=" mm / year" duration={600} />
          </div>
          <p className="text-xs font-medium crisp-subink leading-relaxed">
            Official climatological rainfall normal for Kolkata (Alipore Meteorological Observatory).
          </p>
        </HairlineCard>

        <HairlineCard>
          <div className="flex items-center gap-2 text-amber-700 mb-2 font-mono text-xs font-bold uppercase">
            <AlertTriangle size={18} />
            <span>Extreme Deluge Days</span>
          </div>
          <div className="font-display font-extrabold text-4xl text-amber-700 tabular-nums my-1">
            <NumberRoll value={22} suffix=" Days Recorded" duration={600} />
          </div>
          <p className="text-xs font-medium crisp-subink leading-relaxed">
            Single-day extreme rain events exceeding 64.5 mm triggering municipal drainage waterlogging.
          </p>
        </HairlineCard>
      </div>

      {/* 3. Card 1: 16-Year Annual Kolkata Rainfall History */}
      <HairlineCard style={{ padding: '2rem' }}>
        <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 text-cobalt-700 mb-1 font-mono text-xs font-bold uppercase">
              <TrendingUp size={18} />
              <span>Annual Precipitation Dynamics</span>
            </div>
            <h3 className="font-display font-extrabold text-2xl crisp-ink">
              Annual Kolkata Rainfall History (2010–2026)
            </h3>
            <p className="text-xs font-medium crisp-subink mt-1">
              Total annual precipitation in millimeters compared against the 1,650 mm IMD Normal.
            </p>
          </div>
          <HairlineBadge tone="rain" size="md">
            16-Year Time Series
          </HairlineBadge>
        </div>

        <MorphingChart
          title="Total Annual Kolkata Rainfall (Millimeters)"
          labels={annualLabels}
          values={annualValues}
          titles={annualTitles}
          defaultShape="bars"
        />
      </HairlineCard>

      {/* 4. Card 2: Climatological Monthly Distribution */}
      <HairlineCard style={{ padding: '2rem' }}>
        <div className="flex items-center justify-between flex-wrap gap-4 mb-4">
          <div>
            <div className="flex items-center gap-2 text-cobalt-700 mb-1 font-mono text-xs font-bold uppercase">
              <Layers size={18} />
              <span>Climatological Seasonality</span>
            </div>
            <h3 className="font-display font-extrabold text-2xl crisp-ink">
              16-Year Average Monthly Rainfall Distribution
            </h3>
            <p className="text-xs font-medium crisp-subink mt-1">
              Severe monsoon peak concentrated between June and September (July average: 382 mm).
            </p>
          </div>
          <HairlineBadge tone="success" size="md">
            Monsoon Climatology
          </HairlineBadge>
        </div>

        <MorphingChart
          title="Monthly Climatological Rainfall Average (Millimeters)"
          labels={monthlyLabels}
          values={monthlyValues}
          titles={monthlyTitles}
          defaultShape="line"
        />
      </HairlineCard>

      {/* 5. Historical Cyclone Milestones */}
      <div data-glass-panel className="hairline-panel">
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        <div className="hairline-b px-6 py-4 bg-white/40 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Wind className="size-5 text-cobalt-700" />
            <span className="font-display font-extrabold text-xl crisp-ink">
              Historical Cyclone Milestones Recorded in Dataset
            </span>
          </div>
          <span className="hairline-badge">
            SYNOPTIC EVENTS VERIFIED
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-ink-950/15">
          {historical_cyclones.map((c) => (
            <div key={c.name} className="p-6">
              <span className="font-mono text-xs font-bold text-cobalt-700 block uppercase">
                {c.date} · {c.category}
              </span>
              <h4 className="font-display font-extrabold text-2xl crisp-ink my-1">
                {c.name}
              </h4>
              <div className="space-y-1.5 mt-3 font-mono text-xs font-bold crisp-subink">
                <div className="flex justify-between">
                  <span>Precipitation:</span>
                  <span className="crisp-ink">{c.precipitation_mm} mm</span>
                </div>
                <div className="flex justify-between">
                  <span>Peak Gust:</span>
                  <span className="crisp-ink">{c.wind_gust_kmh} km/h</span>
                </div>
                <div className="flex justify-between">
                  <span>Min Pressure:</span>
                  <span className="text-cobalt-700">{c.min_pressure_hpa} hPa</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
