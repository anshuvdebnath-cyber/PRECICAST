import React, { useState } from 'react';
import { ShieldCheck, Target, BrainCircuit, TrendingDown, BarChart2, Layers, Cpu, Award } from 'lucide-react';
import metrics from '../data/model_metrics.json';
import HairlineCard from './hairline/HairlineCard';
import HairlineBadge from './hairline/HairlineBadge';
import NumberRoll from './hairline/number-roll';
import TextMorph from './hairline/text-morph';
import { EarningsChart } from './hairline/earnings-chart';
import { StageBars } from './hairline/stage-bars';

export default function ModelPerformance() {
  const { classification_metrics, baseline_comparison } = metrics;
  const cm = classification_metrics.confusion_matrix;

  // Accordion state
  const [openAccordion, setOpenAccordion] = useState({ 0: true, 1: true, 2: true });

  const toggleAccordion = (idx) => {
    setOpenAccordion((prev) => ({ ...prev, [idx]: !prev[idx] }));
  };

  const earningsPeriods = [
    {
      id: 'rainfall_tiers',
      label: 'Rainfall Intensity Tiers',
      comparison: 'vs 80.8% Persistence baseline (+2.7% gain)',
      previous: 80.8,
      bars: [
        { key: 'dry', label: 'Dry Days', value: 84.6, title: 'Dry Conditions (<2.5 mm, 605 days)' },
        { key: 'light', label: 'Light Rain', value: 77.8, title: 'Light Rainfall (2.5–15.5 mm, 297 days)' },
        { key: 'moderate', label: 'Moderate Rain', value: 88.1, title: 'Moderate Rain (15.6–64.4 mm, 135 days)' },
        { key: 'heavy', label: 'Heavy Deluge', value: 100.0, title: 'Heavy Inundation (≥64.5 mm, 2 days)' },
      ],
    },
    {
      id: 'seasons',
      label: 'IMD Climatological Seasons',
      comparison: 'Southwest Monsoon Performance: 83.1% Accuracy',
      previous: 80.3,
      bars: [
        { key: 'winter', label: 'Winter', value: 93.2, title: 'Winter Season (Jan–Feb, 177 days)' },
        { key: 'premonsoon', label: 'Pre-Monsoon', value: 71.7, title: "Pre-Monsoon Nor'westers (Mar–May, 276 days)" },
        { key: 'monsoon', label: 'SW Monsoon', value: 83.1, title: 'Southwest Monsoon (Jun–Sep, 366 days)' },
        { key: 'postmonsoon', label: 'Post-Monsoon', value: 89.5, title: 'Post-Monsoon Cyclones (Oct–Dec, 220 days)' },
      ],
    },
    {
      id: 'operating_thresholds',
      label: 'Decision Thresholds',
      comparison: 'Area Under ROC Curve: 0.9126 (Gold Standard)',
      previous: 75.0,
      bars: [
        { key: 't20', label: '0.20 Cutoff', value: 91.9, title: '0.20 Cutoff (Early Warning Alert)' },
        { key: 't35', label: '0.35 Cutoff', value: 86.4, title: '0.35 Cutoff (Pre-Monsoon Drainage)' },
        { key: 't50', label: '0.50 Cutoff', value: 81.1, title: '0.50 Cutoff (Balanced Boundary)' },
        { key: 't65', label: '0.65 Cutoff', value: 74.0, title: '0.65 Cutoff (High-Confidence Rain)' },
        { key: 't80', label: '0.80 Cutoff', value: 59.2, title: '0.80 Cutoff (Severe Downpour Only)' },
      ],
    },
  ];

  const stageDefinitions = [
    { id: 'precip_today', label: '24-Hour Observed Rainfall Volume (Antecedent Moisture)' },
    { id: 'humidity_mean', label: '850 hPa Mean Relative Humidity (Moisture Mass)' },
    { id: 'dew_point_mean', label: 'Mean Surface Dew Point (Vapor Saturation)' },
    { id: 'surface_pressure_mean', label: 'Mean Surface Barometric Pressure (Synoptic Convergence)' },
    { id: 'wind_speed_max', label: '10m Surface Wind Speed Maximum (Shear Advection)' },
    { id: 'cloud_cover_mean', label: 'Mean Cloud Cover Fraction (Solar Radiative Shielding)' },
  ];

  const stagePeriods = [
    {
      id: 'compound_model',
      label: 'Compound XGBoost Engine',
      values: [666, 103, 43, 38, 15, 12],
    },
    {
      id: 'binary_classifier',
      label: 'Stage 1: Binary Classifier',
      values: [666, 103, 43, 38, 15, 12],
    },
    {
      id: 'intensity_regressor',
      label: 'Stage 2: Intensity Regressor',
      values: [109, 102, 24, 58, 23, 27],
    },
  ];

  return (
    <div className="space-y-8">
      {/* 1. Benchmark Validation Scorecard Matrix */}
      <div data-glass-panel className="hairline-panel">
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        <div className="hairline-b px-6 py-4 bg-white/40 flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
            SEC.05 // BENCHMARK VALIDATION SCORECARD (N = 6,153 DAYS)
          </span>
          <span className="hairline-badge">
            SPLIT: 5-FOLD CHRONOLOGICAL CV
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-ink-950/15">
          <div className="p-6">
            <span className="text-xs font-mono font-bold uppercase crisp-subink">
              01 / ROC-AUC SCORE
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono font-extrabold text-4xl text-cobalt-700 tabular-nums">
                0.9126
              </span>
              <span className="font-mono text-xs font-bold crisp-subink">AUC</span>
            </div>
            <p className="mt-2 text-xs font-medium crisp-subink">
              Cross-validation AUC: 0.9231 ± 0.01
            </p>
          </div>

          <div className="p-6">
            <span className="text-xs font-mono font-bold uppercase crisp-subink">
              02 / CLASSIFICATION ACCURACY
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono font-extrabold text-4xl crisp-ink tabular-nums">
                83.45%
              </span>
              <span className="font-mono text-xs font-bold text-cobalt-700">TEST</span>
            </div>
            <p className="mt-2 text-xs font-medium crisp-subink">
              Outperforms 80.75% persistence baseline
            </p>
          </div>

          <div className="p-6">
            <span className="text-xs font-mono font-bold uppercase crisp-subink">
              03 / MACRO F1-SCORE
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono font-extrabold text-4xl text-cobalt-700 tabular-nums">
                0.8014
              </span>
              <span className="font-mono text-xs font-bold crisp-subink">F1</span>
            </div>
            <p className="mt-2 text-xs font-medium crisp-subink">
              Optimal threshold 0.46 yields 0.8032 F1
            </p>
          </div>

          <div className="p-6">
            <span className="text-xs font-mono font-bold uppercase crisp-subink">
              04 / REGRESSION MAE
            </span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="font-mono font-extrabold text-4xl crisp-ink tabular-nums">
                4.03
              </span>
              <span className="font-mono text-xs font-bold text-cobalt-700">mm</span>
            </div>
            <p className="mt-2 text-xs font-medium crisp-subink">
              Precipitation volume error on rain days
            </p>
          </div>
        </div>
      </div>

      {/* 2. Interactive Earnings Chart for Rainfall Tiers & Thresholds */}
      <HairlineCard style={{ padding: '2rem' }}>
        <div className="mb-4">
          <div className="flex items-center gap-2 text-cobalt-700 mb-1 font-mono text-xs font-bold uppercase">
            <BarChart2 size={18} />
            <span>Multi-Period Climatological Verification</span>
          </div>
          <h3 className="font-display font-extrabold text-2xl crisp-ink">
            Model Reliability Across Rainfall Tiers &amp; Thresholds
          </h3>
          <p className="text-xs font-medium crisp-subink mt-1">
            Evaluated on 1,039 forward holdout test days (2024–2026) with zero temporal data leakage.
          </p>
        </div>

        <EarningsChart
          periods={earningsPeriods}
          defaultPeriodId="rainfall_tiers"
          valueLabel="Accuracy"
          valueUnit="%"
        />
      </HairlineCard>

      {/* 3. SHAP Feature Hierarchy & 3-Stage Architecture */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left 7 Cols: Atmospheric Feature Hierarchy */}
        <div data-glass-panel className="lg:col-span-7 hairline-panel">
          <span className="hairline-crosshair ch-tl"></span>
          <span className="hairline-crosshair ch-tr"></span>
          <span className="hairline-crosshair ch-bl"></span>
          <span className="hairline-crosshair ch-br"></span>

          <div className="hairline-b px-6 py-4 bg-white/40 flex items-center justify-between">
            <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
              SEC.06 // FEATURE ATTRIBUTION HIERARCHY
            </span>
            <span className="font-mono text-xs font-bold text-cobalt-700">GAIN SHAPLEY</span>
          </div>

          <div className="p-6">
            <StageBars
              definitions={stageDefinitions}
              periods={stagePeriods}
              defaultPeriodId="compound_model"
            />
          </div>
        </div>

        {/* Right 5 Cols: 3-Stage Pipeline Architecture */}
        <div data-glass-panel className="lg:col-span-5 hairline-panel flex flex-col justify-between">
          <span className="hairline-crosshair ch-tl"></span>
          <span className="hairline-crosshair ch-tr"></span>
          <span className="hairline-crosshair ch-bl"></span>
          <span className="hairline-crosshair ch-br"></span>

          <div>
            <div className="hairline-b px-6 py-4 bg-white/40 flex items-center justify-between">
              <span className="font-mono text-xs font-bold uppercase tracking-wider crisp-ink">
                SEC.07 // HYBRID ENSEMBLE PIPELINE
              </span>
              <span className="font-mono text-xs font-bold text-cobalt-700">3 STAGES</span>
            </div>

            <div className="divide-y divide-ink-950/15">
              {/* Stage 1 */}
              <div className="p-5">
                <button
                  type="button"
                  onClick={() => toggleAccordion(0)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <span className="font-mono text-[10px] font-bold text-cobalt-700 block">STAGE 01 · CLASSIFIER</span>
                    <span className="font-display font-extrabold text-base crisp-ink">XGBClassifier (Rain vs Dry)</span>
                  </div>
                  <span className="font-mono text-xl font-bold crisp-ink">
                    {openAccordion[0] ? '−' : '+'}
                  </span>
                </button>
                {openAccordion[0] && (
                  <p className="mt-2.5 text-xs font-medium crisp-subink leading-relaxed">
                    Tuned with max_depth=4, learning_rate=0.03, colsample_bytree=0.8. Evaluates synoptic humidity, surface pressure, and cloud fractions to resolve rain probability.
                  </p>
                )}
              </div>

              {/* Stage 2 */}
              <div className="p-5">
                <button
                  type="button"
                  onClick={() => toggleAccordion(1)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <span className="font-mono text-[10px] font-bold text-cobalt-700 block">STAGE 02 · REGRESSOR</span>
                    <span className="font-display font-extrabold text-base crisp-ink">XGBRegressor (Precipitation mm)</span>
                  </div>
                  <span className="font-mono text-xl font-bold crisp-ink">
                    {openAccordion[1] ? '−' : '+'}
                  </span>
                </button>
                {openAccordion[1] && (
                  <p className="mt-2.5 text-xs font-medium crisp-subink leading-relaxed">
                    Log-transformed target regressor (MAE: 4.03 mm) trained exclusively on verified rain events to predict quantitative millimeters without zero-inflation bias.
                  </p>
                )}
              </div>

              {/* Stage 3 */}
              <div className="p-5">
                <button
                  type="button"
                  onClick={() => toggleAccordion(2)}
                  className="w-full flex items-center justify-between text-left cursor-pointer"
                >
                  <div>
                    <span className="font-mono text-[10px] font-bold text-cobalt-700 block">STAGE 03 · CALIBRATOR</span>
                    <span className="font-display font-extrabold text-base crisp-ink">Microclimatic Elevation Calibrator</span>
                  </div>
                  <span className="font-mono text-xl font-bold crisp-ink">
                    {openAccordion[2] ? '−' : '+'}
                  </span>
                </button>
                {openAccordion[2] && (
                  <p className="mt-2.5 text-xs font-medium crisp-subink leading-relaxed">
                    Orographic lapse-rate calibration applying +0.35%/100m moisture adjustments for North Bengal sub-Himalayan terrain (Darjeeling, Kalimpong, Dooars).
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="hairline-t px-6 py-3 bg-white/40 flex items-center justify-between text-xs font-mono font-bold crisp-subink">
            <span>MODELS: .joblib / .pkl / .json</span>
            <span className="text-cobalt-700 font-bold">ALL FORMATS SAVED</span>
          </div>
        </div>
      </div>
    </div>
  );
}
