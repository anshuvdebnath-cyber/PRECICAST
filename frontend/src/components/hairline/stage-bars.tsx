// Hairline UI · stage-bars · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";
import { Info } from "lucide-react";

export interface Stage {
  id: string;
  label: string;
}

export interface StagePeriod {
  id: string;
  label: string;
  values: number[];
}

export interface StageBarsProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  title?: string;
  stages?: Stage[];
  definitions?: Stage[];
  periods: StagePeriod[];
  value?: string;
  defaultValue?: string;
  defaultPeriodId?: string;
  onValueChange?: (id: string) => void;
  format?: Intl.NumberFormatOptions;
  locales?: string | string[];
}

const EASE = "cubic-bezier(0.16,1,0.3,1)";
const THROW = "cubic-bezier(0.34,1.36,0.64,1)";
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt-600/40";

const FEATURE_EXPLANATIONS: Record<string, { role: string; physics: string }> = {
  precip_today: {
    role: "Antecedent Column Moisture",
    physics: "Observed 24-hour rainfall depth (mm). Dictates ground saturation and boundary layer convective moisture recharge.",
  },
  humidity_mean: {
    role: "850 hPa Moisture Mass",
    physics: "Relative humidity at the 850 hPa synoptic layer. Controls condensation level and convective cloud formation.",
  },
  dew_point_mean: {
    role: "Surface Vapor Saturation",
    physics: "Mean surface dew point. Indicates absolute moisture content in the low-level maritime air mass.",
  },
  surface_pressure_mean: {
    role: "Synoptic Convergence & Troughing",
    physics: "Barometric pressure gradient. Low pressure troughs over the Bay of Bengal induce strong monsoon convergence.",
  },
  wind_speed_max: {
    role: "Boundary Layer Wind Shear",
    physics: "Sustained convective wind speed. Provides ventilation and storm cell organization over the Gangetic delta.",
  },
  cloud_cover_mean: {
    role: "Solar Radiative Shielding",
    physics: "Daytime cloud fraction signaling deep convective cloud decks and multi-layer anvil formation.",
  },
};

const reducedQuery = "(prefers-reduced-motion: reduce)";
const subscribeReduced = (onChange: () => void) => {
  const query = window.matchMedia(reducedQuery);
  query.addEventListener("change", onChange);
  return () => query.removeEventListener("change", onChange);
};
const useReducedMotion = () =>
  React.useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(reducedQuery).matches,
    () => false,
  );

export function StageBars({
  title = "Atmospheric Feature Attribution",
  stages,
  definitions,
  periods,
  value,
  defaultValue,
  defaultPeriodId,
  onValueChange,
  format,
  locales,
  className = "",
  ...props
}: StageBarsProps) {
  const reduced = useReducedMotion();
  const stagesList = stages || definitions || [];
  const initialPeriod = defaultValue || defaultPeriodId || periods[0]?.id;
  const [own, setOwn] = React.useState(initialPeriod);
  const periodId = value ?? own;
  const period = periods.find((p) => p.id === periodId) ?? periods[0];
  const values = period?.values ?? [];
  const first = values[0] || 1;

  const [visible, setVisible] = React.useState(true);
  const [focused, setFocused] = React.useState<number | null>(null);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const chipRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "0px 0px -10% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const [pill, setPill] = React.useState({ left: 0, width: 0, ready: false });
  const placePill = React.useCallback(() => {
    const idx = periods.findIndex((p) => p.id === periodId);
    const chip = chipRefs.current[idx];
    if (!chip) return;
    setPill({ left: chip.offsetLeft, width: chip.offsetWidth, ready: true });
  }, [periodId, periods]);

  React.useLayoutEffect(() => {
    placePill();
  }, [placePill]);

  const choose = (id: string) => {
    if (id === periodId) return;
    if (value === undefined) setOwn(id);
    onValueChange?.(id);
  };

  const activeFeature = focused !== null ? stagesList[focused] : null;
  const activeExpl = activeFeature ? FEATURE_EXPLANATIONS[activeFeature.id] : null;

  return (
    <div
      ref={rootRef}
      className={`@container w-full bg-white/60 border border-[rgba(7,14,31,0.20)] shadow-sm backdrop-blur-md rounded-none text-ink-950 ${className}`}
      {...props}
    >
      <div className="p-6 @md:p-8">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-3 border-b border-ink-950/15">
          <p className="text-base font-bold text-ink-950 font-heading tracking-tight">
            <TextMorph>{title}</TextMorph>
          </p>

          <div
            ref={trackRef}
            role="radiogroup"
            aria-label="Model Stage Selector"
            className="relative inline-flex items-center rounded-none bg-white/70 border border-ink-950/25 p-1 gap-1 select-none overflow-x-auto"
          >
            <span
              aria-hidden="true"
              className="absolute inset-y-1 left-0 rounded-none bg-cobalt-600 shadow-sm"
              style={{
                width: pill.width,
                transform: `translateX(${pill.left}px)`,
                transition: pill.ready && !reduced ? `transform 420ms ${THROW}, width 380ms ${EASE}` : "none",
              }}
            />
            {periods.map((p, i) => {
              const selected = p.id === periodId;
              return (
                <button
                  key={p.id}
                  ref={(el) => {
                    chipRefs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => choose(p.id)}
                  className={`cursor-pointer relative z-10 h-8 shrink-0 whitespace-nowrap px-4 text-xs font-mono font-bold uppercase transition-colors duration-200 ${FOCUS} ${
                    selected ? "text-white" : "text-ink-800 hover:text-ink-950"
                  }`}
                >
                  {p.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Feature Stages List */}
        <ol className="mt-6 space-y-4" onPointerLeave={() => setFocused(null)}>
          {stagesList.map((s, i) => {
            const v = values[i] ?? 0;
            const share = v / first;
            const dim = focused !== null && focused !== i;

            return (
              <li key={s.id} className="relative">
                <div
                  onPointerEnter={() => setFocused(i)}
                  className={`transition-all duration-200 p-4 border cursor-pointer ${
                    focused === i
                      ? "bg-white/95 border-cobalt-600 shadow-md scale-[1.005]"
                      : dim
                      ? "opacity-40 bg-white/30 border-ink-950/10"
                      : "bg-white/50 border-ink-950/15 hover:bg-white/80"
                  }`}
                >
                  <div className="flex items-baseline justify-between gap-4 text-sm">
                    <span className="truncate text-ink-950 font-bold">
                      {s.label}
                    </span>
                    <span className="flex shrink-0 items-baseline gap-3 tabular-nums font-mono text-xs font-extrabold text-cobalt-700">
                      <span>{v} pts</span>
                      <span className="w-14 text-right">
                        <NumberRoll value={visible ? share : 0} format={{ style: "percent", maximumFractionDigits: 1 }} duration={900} />
                      </span>
                    </span>
                  </div>
                  <div className="relative mt-2.5 h-3 rounded-none bg-white border border-ink-950/20 overflow-hidden">
                    <div
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 bg-cobalt-600"
                      style={{
                        width: `${visible ? Math.max(2, share * 100) : 0}%`,
                        transition: reduced ? "none" : `width 700ms ${EASE} ${visible ? i * 80 : 0}ms`,
                      }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>

        {/* Detail Inspection Card */}
        {activeFeature && activeExpl && (
          <div className="mt-6 p-5 border border-cobalt-700/30 bg-white/90 shadow-md">
            <div className="flex items-center gap-2 text-cobalt-700 mb-1 font-mono text-xs font-bold uppercase">
              <Info size={16} />
              <span>Meteorological Physics Interpretation</span>
            </div>
            <h4 className="font-display text-base font-extrabold text-ink-950 mb-1">
              {activeFeature.label}
            </h4>
            <div className="text-xs font-bold text-cobalt-700 mb-1">
              Role: <span className="text-ink-950 font-extrabold">{activeExpl.role}</span>
            </div>
            <p className="text-xs font-medium text-ink-800 leading-relaxed">
              {activeExpl.physics}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

export default StageBars;
