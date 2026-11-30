// Hairline UI · earnings-chart · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

"use client";

import * as React from "react";
import { NumberRoll } from "./number-roll";
import { TextMorph } from "./text-morph";

export interface EarningsBar {
  key: string;
  label: string;
  value: number;
  title?: string;
}

export interface EarningsPeriod {
  id: string;
  label: string;
  bars: EarningsBar[];
  previous?: number;
  comparison?: string;
}

export interface EarningsChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "onChange"> {
  title?: string;
  periods: EarningsPeriod[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  format?: Intl.NumberFormatOptions;
  locales?: string | string[];
  highlight?: string;
  totalValue?: number;
  totalLabel?: string;
  suffix?: string;
}

type Column = EarningsBar & { left: number; width: number; height: number; index: number; leaving?: "start" | "end" };

const EASE = "cubic-bezier(0.16,1,0.3,1)";
const THROW = "cubic-bezier(0.34,1.36,0.64,1)";
const PLOT = 260; // generous plot area
const HEADROOM = 36;
const LABELS = 30;
const FOCUS = "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt-600/40";
const DECIMAL: Intl.NumberFormatOptions = { maximumFractionDigits: 1 };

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

function niceMax(value: number) {
  if (value <= 0) return 1;
  const step = 10 ** Math.floor(Math.log10(value));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * step >= value) return m * step;
  return 10 * step;
}

function ColumnView({
  col,
  grown,
  delay,
  reduced,
  label,
  active,
  isHighlight,
}: {
  col: Column;
  grown: boolean;
  delay: number;
  reduced: boolean;
  label: boolean;
  active?: boolean;
  isHighlight?: boolean;
}) {
  const [born, setBorn] = React.useState(false);
  React.useEffect(() => {
    let inner = 0;
    const outer = requestAnimationFrame(() => (inner = requestAnimationFrame(() => setBorn(true))));
    return () => {
      cancelAnimationFrame(outer);
      cancelAnimationFrame(inner);
    };
  }, []);
  const up = grown && born && !col.leaving;
  return (
    <div
      aria-hidden="true"
      className="absolute bottom-[30px] flex flex-col items-center select-none"
      style={{
        left: `${col.left}%`,
        width: `${col.width}%`,
        opacity: col.leaving ? 0 : 1,
        transition: reduced ? "none" : `left 460ms ${EASE}, width 460ms ${EASE}, opacity 240ms ${EASE}`,
      }}
    >
      <div
        className="relative w-full rounded-none"
        style={{
          height: col.height,
          transformOrigin: "bottom",
          transform: up ? "scaleY(1)" : "scaleY(0)",
          transition: reduced
            ? "none"
            : `transform 520ms ${EASE} ${delay}ms, height 460ms ${EASE}, background-color 220ms ${EASE}`,
          background: isHighlight
            ? "linear-gradient(180deg, #2B5FD9 0%, #1847B8 100%)"
            : active
            ? "linear-gradient(180deg, #1847B8 0%, #0F3596 100%)"
            : "linear-gradient(180deg, #8BA8E8 0%, #1847B8 100%)",
          borderTop: "2px solid #FFFFFF",
          boxShadow: active
            ? "0 4px 16px rgba(24, 71, 184, 0.45)"
            : "0 2px 8px rgba(7, 14, 31, 0.12)",
        }}
      />
      <span
        className={`absolute top-[calc(100%+8px)] truncate text-[11px] font-mono font-bold transition-colors duration-200 ${
          active ? "text-cobalt-700" : "text-ink-800"
        }`}
        style={{ opacity: label ? 1 : 0 }}
      >
        {col.label}
      </span>
    </div>
  );
}

export function EarningsChart({
  title = "Evaluation Metric Distribution",
  periods,
  value,
  defaultValue,
  onValueChange,
  format = DECIMAL,
  locales,
  highlight,
  totalValue,
  totalLabel,
  suffix = "%",
  className = "",
  ...props
}: EarningsChartProps) {
  const reduced = useReducedMotion();
  const [own, setOwn] = React.useState(defaultValue ?? periods[0]?.id);
  const periodId = value ?? own;
  const period = periods.find((p) => p.id === periodId) ?? periods[0];
  const bars = period?.bars ?? [];
  const hi = highlight ?? bars[bars.length - 1]?.key;

  const [active, setActive] = React.useState<number | null>(null);
  const [keyboard, setKeyboard] = React.useState(false);
  const [visible, setVisible] = React.useState(true);
  const [plotW, setPlotW] = React.useState(0);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const plotRef = React.useRef<HTMLDivElement>(null);
  const barsRef = React.useRef<HTMLDivElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const chipRefs = React.useRef<(HTMLButtonElement | null)[]>([]);

  const baseVal = totalValue ?? (bars.reduce((s, b) => s + b.value, 0) / Math.max(1, bars.length));
  const change = period?.previous !== undefined ? (baseVal - period.previous) / (period.previous || 1) : null;
  const comparable = change !== null && !Number.isNaN(change);
  const shownChange = comparable ? change : 0;
  const up = shownChange >= 0;

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: "0px 0px -10% 0px" });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    const el = barsRef.current;
    if (!el) return;
    const measure = () => setPlotW(el.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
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
    setActive(null);
  };

  const max = niceMax(Math.max(100, ...bars.map((b) => b.value)));
  const plotH = PLOT;

  const n = bars.length;
  const layout = React.useMemo(() => {
    if (!n) return [];
    const step = 100 / n;
    const pad = Math.min(22, step * 0.28);
    return bars.map((b, i) => {
      const left = i * step + pad / 2;
      const width = step - pad;
      const height = ((plotH - HEADROOM) * b.value) / max;
      return { ...b, left, width, height, index: i };
    });
  }, [bars, n, plotH, max]);

  const [leaving, setLeaving] = React.useState<Column[]>([]);
  const prevLayout = React.useRef(layout);
  React.useEffect(() => {
    const prev = prevLayout.current;
    const dropped = prev.filter((p) => !bars.some((b) => b.key === p.key));
    if (dropped.length) {
      setLeaving(dropped.map((c) => ({ ...c, leaving: "end" })));
      const timer = window.setTimeout(() => setLeaving([]), 360);
      return () => clearTimeout(timer);
    }
    prevLayout.current = layout;
  }, [layout, bars]);

  const pointAt = (clientX: number) => {
    const el = barsRef.current;
    if (!el || !n) return null;
    const r = el.getBoundingClientRect();
    const x = clientX - r.left;
    const idx = Math.floor((x / r.width) * n);
    return Math.max(0, Math.min(n - 1, idx));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!n) return;
    const from = active ?? n - 1;
    const moves: Record<string, number> = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: n - 1 };
    if (e.key === "Escape") return setActive(null);
    if (!(e.key in moves)) return;
    e.preventDefault();
    setKeyboard(true);
    setActive(Math.min(n - 1, Math.max(0, moves[e.key])));
  };

  const shown = active !== null ? bars[active] : null;
  const col = active !== null ? layout[active] : null;
  const fmt = (v: number) => new Intl.NumberFormat(locales, format).format(v);
  const compact: Intl.NumberFormatOptions = { notation: "compact", maximumFractionDigits: 0 };
  const every = plotW && n ? Math.max(1, Math.ceil(42 / (plotW / n))) : 1;

  return (
    <div
      ref={rootRef}
      className={`@container w-full bg-white/60 border border-[rgba(7,14,31,0.20)] shadow-sm backdrop-blur-md rounded-none text-ink-950 ${className}`}
      {...props}
    >
      <div className="p-6 @md:p-8 [--gutter:58px] @md:[--gutter:72px] [--plot:240px] @md:[--plot:260px]">
        {/* Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-3 border-b border-ink-950/15">
          <p className="text-base font-bold text-ink-950 font-heading tracking-tight">
            <TextMorph>{title}</TextMorph>
          </p>

          <div
            ref={trackRef}
            role="radiogroup"
            aria-label="Evaluation Period View"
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

        {/* Primary KPI Header */}
        <div className="mt-4 flex items-center flex-wrap gap-3">
          <p className="font-display text-4xl @md:text-5xl font-extrabold leading-tight tracking-tight text-ink-950 tabular-nums">
            <NumberRoll value={visible ? baseVal : 0} format={format} locales={locales} suffix={suffix} duration={900} />
          </p>
          <span className="font-mono text-xs font-bold text-cobalt-700">
            {period?.comparison || "1,039 Forward Test Days"}
          </span>
        </div>

        {/* Plot Area */}
        <div
          ref={plotRef}
          role="group"
          tabIndex={0}
          aria-label={`${title}, ${period?.label ?? ""}`}
          onKeyDown={onKeyDown}
          onBlur={() => keyboard && (setActive(null), setKeyboard(false))}
          onPointerMove={(e) => {
            setKeyboard(false);
            setActive(pointAt(e.clientX));
          }}
          onPointerDown={(e) => setActive(pointAt(e.clientX))}
          onPointerLeave={(e) => e.pointerType === "mouse" && setActive(null)}
          className={`relative mt-6 touch-pan-y select-none ${FOCUS}`}
          style={{ height: `calc(var(--plot) + ${LABELS}px)` }}
        >
          {/* Horizontal Gridlines */}
          {[1, 0.5, 0].map((f) => (
            <div key={f} aria-hidden="true" className="absolute right-0" style={{ left: 0, top: HEADROOM + (1 - f) * (plotH - HEADROOM) }}>
              <span
                className="absolute left-0 top-0 -translate-y-1/2 text-[11px] font-mono font-bold leading-none tabular-nums text-ink-800"
                style={{ width: "calc(var(--gutter) - 10px)", textAlign: "right" }}
              >
                <NumberRoll value={visible ? max * f : 0} format={compact} locales={locales} suffix={suffix} duration={700} />
              </span>
              <div className="border-t border-ink-950/15" style={{ marginLeft: "var(--gutter)" }} />
            </div>
          ))}

          <div ref={barsRef} className="absolute inset-y-0 right-0" style={{ left: "var(--gutter)" }}>
            {/* Lane highlight */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute bg-cobalt-500/10 border border-cobalt-600/30"
              style={{
                top: 4,
                height: plotH - 4,
                left: col ? `calc(${col.left}% + 1px)` : 0,
                width: col ? `calc(${col.width}% - 2px)` : 0,
                opacity: col ? 1 : 0,
                transition: reduced ? "none" : `left 380ms ${THROW}, width 380ms ${EASE}, opacity 200ms ${EASE}`,
              }}
            />

            {[...layout, ...leaving.filter((l) => !bars.some((b) => b.key === l.key))].map((c) => (
              <ColumnView
                key={c.key}
                col={c}
                grown={visible}
                delay={c.leaving ? 0 : Math.min(c.index, 12) * 28}
                label={!c.leaving && (bars.length - 1 - c.index) % every === 0}
                reduced={reduced}
                active={active !== null && bars[active]?.key === c.key}
                isHighlight={c.key === hi}
              />
            ))}

            {/* Readout Tooltip (Crisp, High-Contrast White Glass) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-1 flex h-[38px] -translate-x-1/2 items-center gap-2 whitespace-nowrap bg-white/95 border border-ink-950/30 px-4 text-xs font-mono font-bold text-ink-950 shadow-lg backdrop-blur-md"
              style={{
                left: col ? `clamp(120px, ${col.left + col.width / 2}%, calc(100% - 120px))` : "50%",
                opacity: shown ? 1 : 0,
                scale: shown ? "1" : "0.94",
                transition: reduced ? "none" : `left 380ms ${THROW}, opacity 200ms ${EASE}, scale 260ms ${EASE}`,
              }}
            >
              <span className="text-cobalt-700 font-extrabold">
                {shown ? (shown.title ?? shown.label) : " "}
              </span>
              <span className="opacity-40">|</span>
              <span className="tabular-nums font-extrabold text-ink-950">
                <NumberRoll value={shown?.value ?? 0} format={format} locales={locales} suffix={suffix} duration={600} />
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EarningsChart;
