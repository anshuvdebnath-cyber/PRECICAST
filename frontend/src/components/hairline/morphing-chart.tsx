// Hairline UI · morphing-chart · MIT License
// Copyright (c) 2026 Hairline UI · https://hairlineui.com/license#components

'use client';

import * as React from 'react';
import { NumberRoll } from './number-roll';
import { TextMorph } from './text-morph';
import { EASE_OUT, releaseVelocity, samplePointer, useInteractionReducedMotion, type PointerSample } from './ui-interaction-motion';
import { CHART_SHAPES, type ChartShape, useChartMorph } from './use-chart-morph';

export type { ChartShape };

export interface MorphingChartProps extends Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange'> {
  title?: string;
  /** Under the figure, e.g. "Last 12 months". */
  caption?: string;
  /** Along the bottom, one per value. */
  labels: string[];
  /** In the readout when a point is read, e.g. "October 2026". Defaults to labels. */
  titles?: string[];
  values: number[];
  shape?: ChartShape;
  defaultShape?: ChartShape;
  onShapeChange?: (shape: ChartShape) => void;
  format?: Intl.NumberFormatOptions;
  locales?: string | string[];
}

const THROW = 'cubic-bezier(0.34,1.36,0.64,1)';
const TOP = 14;
const LABELS = 28;
const STEPS = 4;
const FOCUS = 'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt-600/40';
const SHAPE_LABELS: Record<ChartShape, string> = { bars: 'Bars', line: 'Line', area: 'Area' };

function niceTop(value: number) {
  if (value <= 0) return STEPS;
  const raw = value / STEPS;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].map((m) => m * mag).find((s) => s >= raw) ?? 10 * mag;
  return step * STEPS;
}

export function MorphingChart({
  title = 'Precipitation',
  caption,
  labels,
  titles,
  values,
  shape: shapeProp,
  defaultShape = 'bars',
  onShapeChange,
  format,
  locales,
  className = '',
  ...props
}: MorphingChartProps) {
  const reduced = useInteractionReducedMotion();
  const id = React.useId().replace(/[^\w-]/g, '');
  const n = labels.length;
  const [ownShape, setOwnShape] = React.useState<ChartShape>(defaultShape);
  const shape = shapeProp ?? ownShape;
  const morph = useChartMorph({ count: n, shape, reduced });
  const { setArea, setColumnGroup, setLine, setRule, setBead, setColumn, setStop } = morph;
  const engine = React.useRef(morph);
  React.useLayoutEffect(() => {
    engine.current = morph;
  });
  const [firstWash] = React.useState(() => shape === 'area');

  const [visible, setVisible] = React.useState(true);
  const [size, setSize] = React.useState({ width: 0, height: 0 });
  const [active, setActive] = React.useState<number | null>(null);
  const [keyboard, setKeyboard] = React.useState(false);
  const [dragging, setDragging] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);
  const chartRef = React.useRef<HTMLDivElement>(null);
  const plotRef = React.useRef<HTMLDivElement>(null);
  const trackRef = React.useRef<HTMLDivElement>(null);
  const thumbRef = React.useRef<HTMLSpanElement>(null);
  const chipRefs = React.useRef<(HTMLButtonElement | null)[]>([]);
  const placed = React.useRef(false);
  const drag = React.useRef<{ id: number; x: number; from: number; p: number; near: number; moved: boolean; samples: PointerSample[] } | null>(null);
  const swallowClick = React.useRef(false);

  const clean = React.useMemo(() => labels.map((_, i) => Math.max(0, values[i] ?? 0)), [labels, values]);
  const max = niceTop(Math.max(0, ...clean));
  const total = clean.reduce((s, v) => s + v, 0);

  React.useLayoutEffect(() => {
    const plot = plotRef.current, chart = chartRef.current;
    if (!plot || !chart) return;
    const measure = () =>
      setSize((s) => {
        const width = plot.offsetWidth, height = chart.offsetHeight - LABELS;
        return width === s.width && height === s.height ? s : { width, height };
      });
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(plot);
    observer.observe(chart);
    return () => observer.disconnect();
  }, []);

  React.useLayoutEffect(() => {
    if (size.width && size.height) engine.current.layout({ width: size.width, height: size.height, top: TOP });
  }, [size]);

  React.useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { setVisible(true); observer.disconnect(); }
    }, { rootMargin: '0px 0px -10% 0px' });
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const arrived = React.useRef(false);
  const dataKey = `${clean.join(',')}|${max}`;
  React.useLayoutEffect(() => {
    if (!visible || !size.width) {
      engine.current.data(clean.map(() => 0), max, { animate: false });
      return;
    }
    engine.current.data(clean, max, { animate: true, from: arrived.current ? undefined : 0 });
    arrived.current = true;
  }, [dataKey, visible, size.width > 0]);

  const firstShape = React.useRef(true);
  React.useEffect(() => {
    if (firstShape.current) { firstShape.current = false; return; }
    engine.current.shape(shape);
  }, [shape]);
  React.useEffect(() => engine.current.point(active), [active]);

  const geo = React.useRef({ left: 0, step: 0 });
  const placeThumb = React.useCallback((p: number, animate: boolean) => {
    const el = thumbRef.current, a = chipRefs.current[0], b = chipRefs.current[1];
    if (!el || !a || !b) return;
    geo.current = { left: a.offsetLeft, step: b.offsetLeft - a.offsetLeft };
    el.style.width = `${a.offsetWidth}px`;
    el.style.transition = animate && !reduced ? `translate 460ms ${THROW}` : 'none';
    el.style.translate = `${geo.current.left + p * geo.current.step}px 0`;
  }, [reduced]);

  React.useLayoutEffect(() => {
    if (drag.current?.moved) return;
    placeThumb(CHART_SHAPES.indexOf(shape), placed.current);
    placed.current = true;
  }, [shape, placeThumb]);

  const shapeNow = React.useRef(shape);
  React.useLayoutEffect(() => {
    shapeNow.current = shape;
  });

  React.useLayoutEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    let first = true;
    const observer = new ResizeObserver(() => {
      if (first) { first = false; return; }
      if (!drag.current?.moved) placeThumb(CHART_SHAPES.indexOf(shapeNow.current), false);
    });
    observer.observe(track);
    return () => observer.disconnect();
  }, [placeThumb]);

  const choose = (next: ChartShape) => {
    if (next === shape) return;
    if (shapeProp === undefined) setOwnShape(next);
    onShapeChange?.(next);
  };

  const tint = (near: number | null) =>
    chipRefs.current.forEach((chip, k) => {
      if (chip) chip.style.color = near === null ? '' : k === near ? '#070E1F' : '#2A3F6E';
    });

  const onTrackPointerDown = (e: React.PointerEvent) => {
    if (e.button !== 0 || reduced) return;
    const chip = (e.target as Element).closest('[role="radio"]');
    const from = engine.current.position();
    if (!chip || chip.getAttribute('aria-checked') !== 'true' || from === null) return;
    drag.current = { id: e.pointerId, x: e.clientX, from, p: from, near: Math.round(from), moved: false, samples: [] };
  };

  const onTrackPointerMove = (e: React.PointerEvent) => {
    const d = drag.current, thumb = thumbRef.current;
    if (!d || d.id !== e.pointerId || !thumb) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 4) return;
      d.moved = true;
      try { trackRef.current?.setPointerCapture(e.pointerId); } catch {}
      placeThumb(d.from, false);
      setDragging(true);
    }
    const { left, step } = geo.current;
    d.p = Math.max(0, Math.min(CHART_SHAPES.length - 1, d.from + dx / (step || 1)));
    samplePointer(d.samples, d.p, e.timeStamp);
    engine.current.scrub(d.p);
    thumb.style.translate = `${left + d.p * step}px 0`;
    if (Math.round(d.p) !== d.near) tint((d.near = Math.round(d.p)));
  };

  const onTrackPointerUp = (e: React.PointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    drag.current = null;
    if (!d.moved) return;
    swallowClick.current = true;
    window.setTimeout(() => { swallowClick.current = false; }, 0);
    setDragging(false);
    const lo = Math.min(CHART_SHAPES.length - 2, Math.floor(d.p));
    const ahead = d.p + releaseVelocity(d.samples, e.timeStamp) * 160;
    const target = CHART_SHAPES[ahead - lo >= 0.5 ? lo + 1 : lo];
    engine.current.release(target);
    tint(null);
    placeThumb(CHART_SHAPES.indexOf(target), true);
    choose(target);
  };

  const band = n ? size.width / n : 0;
  const pointAt = (clientX: number) => {
    const r = plotRef.current?.getBoundingClientRect();
    if (!r || !n) return null;
    return Math.min(n - 1, Math.max(0, Math.floor(((clientX - r.left) / r.width) * n)));
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!n) return;
    const from = active ?? n - 1;
    const moves: Record<string, number> = { ArrowLeft: from - 1, ArrowRight: from + 1, Home: 0, End: n - 1 };
    if (e.key === 'Escape') return setActive(null);
    if (!(e.key in moves)) return;
    e.preventDefault();
    setKeyboard(true);
    setActive(Math.min(n - 1, Math.max(0, active === null ? from : moves[e.key])));
  };

  const fmt = (v: number) => new Intl.NumberFormat(locales, format).format(v);
  const name = (i: number) => titles?.[i] ?? labels[i];
  const scaleFormat: Intl.NumberFormatOptions = { ...format, minimumFractionDigits: 0, maximumFractionDigits: 0 };
  const every = size.width && n ? Math.max(1, Math.ceil(42 / (size.width / n))) : 1;
  const label = (i: number) => active === i || ((n - 1 - i) % every === 0 && (active === null || every === 1 || Math.abs(i - active) >= every));

  return (
    <div
      ref={rootRef}
      className={`@container w-full bg-white/60 border border-[rgba(7,14,31,0.20)] shadow-sm backdrop-blur-md rounded-none text-ink-950 ${className}`}
      {...props}
    >
      <div className="p-6 @md:p-8 [--gutter:58px] @md:[--gutter:72px] [--plot:220px] @md:[--plot:260px]">
        {/* Header Row: Title & Shape Switcher */}
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 pb-2 border-b border-ink-950/15">
          <p className="text-base font-bold text-ink-950 font-heading tracking-tight">
            <TextMorph>{title}</TextMorph>
          </p>
          <div
            ref={trackRef}
            role="radiogroup"
            aria-label="Chart shape switch"
            onPointerDown={onTrackPointerDown}
            onPointerMove={onTrackPointerMove}
            onPointerUp={onTrackPointerUp}
            onPointerCancel={onTrackPointerUp}
            onClickCapture={(e) => {
              if (!swallowClick.current) return;
              swallowClick.current = false;
              e.stopPropagation();
            }}
            className={`relative inline-grid shrink-0 touch-pan-y select-none auto-cols-fr grid-flow-col rounded-none bg-white/70 border border-ink-950/25 p-1 gap-1 ${
              dragging ? 'cursor-grabbing' : ''
            }`}
          >
            <span
              ref={thumbRef}
              aria-hidden="true"
              className="absolute inset-y-1 left-0 rounded-none bg-cobalt-600 shadow-sm"
              style={{ willChange: 'translate' }}
            />
            {CHART_SHAPES.map((s, i) => {
              const selected = s === shape;
              return (
                <button
                  key={s}
                  ref={(el) => {
                    chipRefs.current[i] = el;
                  }}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => choose(s)}
                  className={`relative flex h-8 items-center justify-center gap-1.5 whitespace-nowrap px-3.5 text-xs font-mono font-bold uppercase transition-colors duration-200 cursor-pointer ${FOCUS} ${
                    selected ? 'text-white' : 'text-ink-800 hover:text-ink-950'
                  }`}
                >
                  <ShapeGlyph shape={s} />
                  {SHAPE_LABELS[s]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Big Number Readout with Crisp Contrast */}
        <div className="mt-4">
          <p className="font-display text-4xl @md:text-5xl font-extrabold leading-tight tracking-tight text-ink-950 tabular-nums">
            <NumberRoll
              value={visible ? (active !== null ? clean[active] : total) : 0}
              format={format}
              locales={locales}
              duration={active !== null ? 500 : 900}
            />
            <span className="text-xl font-bold text-cobalt-700 ml-2">mm</span>
          </p>
          <p className="mt-1 font-mono text-xs font-bold text-cobalt-700">
            <TextMorph>{active !== null ? name(active) : (caption ?? 'Verified 16-Year Climatological Series')}</TextMorph>
          </p>
        </div>

        {/* Plot Area */}
        <div ref={chartRef} className="relative mt-6" style={{ height: `calc(var(--plot) + ${LABELS}px)` }}>
          {Array.from({ length: STEPS + 1 }, (_, k) => 1 - k / STEPS).map((f) => (
            <div key={f} aria-hidden="true" className="absolute inset-x-0" style={{ top: TOP + (size.height - TOP) * (1 - f) }}>
              <span
                className="absolute left-0 top-0 -translate-y-1/2 text-[11px] font-mono font-bold leading-none tabular-nums text-ink-800"
                style={{ width: 'calc(var(--gutter) - 10px)', textAlign: 'right' }}
              >
                <NumberRoll value={visible ? max * f : 0} format={scaleFormat} locales={locales} duration={700} />
              </span>
              <div className="border-t border-ink-950/15" style={{ marginLeft: 'var(--gutter)' }} />
            </div>
          ))}

          <div
            ref={plotRef}
            role="group"
            tabIndex={0}
            aria-label={`${title}. Use the arrow keys to read each point.`}
            onKeyDown={onKeyDown}
            onBlur={() => keyboard && (setActive(null), setKeyboard(false))}
            onPointerMove={(e) => {
              setKeyboard(false);
              setActive(pointAt(e.clientX));
            }}
            onPointerDown={(e) => setActive(pointAt(e.clientX))}
            onPointerLeave={(e) => e.pointerType === 'mouse' && setActive(null)}
            onPointerUp={(e) => e.pointerType !== 'mouse' && setActive(null)}
            onPointerCancel={() => setActive(null)}
            className={`absolute inset-y-0 right-0 touch-pan-y select-none ${FOCUS}`}
            style={{ left: 'var(--gutter)' }}
          >
            <svg aria-hidden="true" width={size.width} height={size.height} className="absolute left-0 top-0 overflow-visible will-change-transform">
              <defs>
                <linearGradient id={`${id}-wash`} gradientUnits="userSpaceOnUse" x1="0" y1={TOP} x2="0" y2={size.height || 1}>
                  <stop ref={(el) => setStop(0, el)} offset="0" stopColor="#1847B8" stopOpacity={firstWash ? 0.35 : 1} />
                  <stop ref={(el) => setStop(1, el)} offset="1" stopColor="#2B5FD9" stopOpacity={firstWash ? 0.04 : 1} />
                </linearGradient>
              </defs>
              <path ref={setArea} fill={`url(#${id}-wash)`} />
              <g ref={setColumnGroup} data-wash={`url(#${id}-wash)`} fill="#1847B8">
                {labels.map((l, i) => (
                  <path
                    key={`${l}-${i}`}
                    ref={(el) => setColumn(i, el)}
                    style={{
                      opacity: active === null || active === i || shape !== 'bars' ? 1 : 0.35,
                      transition: reduced ? 'none' : `opacity 220ms ${EASE_OUT}`,
                    }}
                  />
                ))}
              </g>
              <path ref={setLine} fill="none" stroke="#1847B8" strokeWidth={2.5} strokeLinecap="round" strokeLinejoin="round" />
            </svg>

            {/* Hover Vertical Rule and Bead */}
            <div
              ref={setRule}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 w-px bg-ink-950/40 opacity-0"
              style={{ height: size.height, transition: reduced ? 'none' : `opacity 200ms ${EASE_OUT}` }}
            />
            <div
              ref={setBead}
              aria-hidden="true"
              className="pointer-events-none absolute left-0 top-0 size-[11px] rounded-full bg-white opacity-0 shadow-[0_0_0_2px_#1847B8]"
              style={{ scale: 0.5, willChange: 'translate', transition: reduced ? 'none' : `opacity 200ms ${EASE_OUT}, scale 280ms ${THROW}` }}
            />

            {labels.map((l, i) => (
              <span
                key={`${l}-${i}`}
                aria-hidden="true"
                className="absolute -translate-x-1/2 whitespace-nowrap text-[11px] font-mono font-bold leading-none tabular-nums transition-colors duration-200"
                style={{
                  left: band * (i + 0.5),
                  top: size.height + 10,
                  opacity: label(i) ? 1 : 0,
                  color: active === i ? '#1847B8' : '#070E1F',
                }}
              >
                {l}
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function ShapeGlyph({ shape }: { shape: ChartShape }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 14 14" className="size-3.5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {shape === 'bars' && <path d="M3 12V7M7 12V3M11 12V8" />}
      {shape === 'line' && <path d="M2 10.5 5.5 6l3 2.5L12 3.5" />}
      {shape === 'area' && <><path d="M2 10 5.5 6l3 2.5L12 4v8H2Z" fill="currentColor" fillOpacity="0.25" stroke="none" /><path d="M2 10 5.5 6l3 2.5L12 4" /></>}
    </svg>
  );
}

export default MorphingChart;
