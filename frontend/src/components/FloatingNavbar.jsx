import React from 'react';
import { CloudRain, Compass, CalendarClock, Sliders, LineChart, Cpu } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function FloatingNavbar({ activeTab, setActiveTab }) {
  const tabs = [
    {
      value: 'forecast',
      number: '01',
      label: 'Live Feed',
      icon: <CloudRain className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'bengal-map',
      number: '02',
      label: 'Bengal Map',
      icon: <Compass className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'upcoming',
      number: '03',
      label: 'Upcoming Reports',
      icon: <CalendarClock className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'simulator',
      number: '04',
      label: 'Simulator',
      icon: <Sliders className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'analytics',
      number: '05',
      label: 'History',
      icon: <LineChart className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'model',
      number: '06',
      label: 'Model Science',
      icon: <Cpu className="size-4 shrink-0 text-cobalt-700" />,
    },
  ];

  return (
    <header className="w-full pt-6 pb-6">
      <div data-glass-panel className="hairline-panel shadow-sm">
        {/* Architectural Corner Crosshair Marks */}
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        {/* Top Micro-Coordinate Metadata Strip */}
        <div className="hairline-b px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs font-mono font-bold crisp-subink bg-white/40">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 text-ink-950 font-extrabold">
              <span className="w-2.5 h-2.5 bg-cobalt-600 inline-block animate-pulse"></span>
              SYS.ONLINE // 22.5726°N 88.3639°E
            </span>
            <span className="hidden md:inline opacity-40">|</span>
            <span className="hidden md:inline">RADAR: IMD-KOL-ALIPORE</span>
            <span className="hidden md:inline opacity-40">|</span>
            <span className="hidden md:inline text-cobalt-700">WEST BENGAL 23 DISTRICTS</span>
          </div>
          <div className="flex items-center gap-3.5 tabular-nums text-xs">
            <span>IOR <strong className="text-ink-950">2.00</strong></span>
            <span className="opacity-40">|</span>
            <span>GLOSS <strong className="text-ink-950">0.00</strong></span>
            <span className="opacity-40">|</span>
            <span>FLOW <strong className="text-cobalt-700">0.26</strong></span>
          </div>
        </div>

        {/* Primary Navigation Row: Clean Brand on Left, Single Row Tabs on Right */}
        <div className="flex flex-col lg:flex-row items-center justify-between p-3 sm:px-6 gap-3">
          {/* Brand Block: Only PRECICAST */}
          <div className="py-1 px-1 flex items-center shrink-0">
            <BrandLogo />
          </div>

          {/* Clean Single-Row Navigation Tabs: No Wrapping, Straight Row */}
          <nav
            className="flex items-center justify-start lg:justify-end gap-2 overflow-x-auto w-full lg:w-auto flex-nowrap py-1 scrollbar-none"
            aria-label="PRECICAST Navigation Views"
          >
            {tabs.map((t) => {
              const isActive = activeTab === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setActiveTab(t.value)}
                  className={`flex items-center gap-1.5 px-3 xl:px-4 py-2.5 font-mono font-bold text-xs tracking-wider uppercase transition-all duration-200 cursor-pointer border shrink-0 whitespace-nowrap ${
                    isActive
                      ? 'bg-white/90 text-ink-950 border-cobalt-700 shadow-sm border-b-2 border-b-cobalt-700'
                      : 'bg-white/35 text-ink-700 border-ink-950/15 hover:bg-white/65 hover:text-ink-950'
                  }`}
                >
                  <span className={`text-xs ${isActive ? 'text-cobalt-700 font-extrabold' : 'text-cobalt-600'}`}>
                    {t.number}
                  </span>
                  <span>{t.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}
