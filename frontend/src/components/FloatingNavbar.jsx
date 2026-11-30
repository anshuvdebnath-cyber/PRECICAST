import React from 'react';
import { CloudRain, Compass, Sliders, LineChart, Cpu } from 'lucide-react';
import BrandLogo from './BrandLogo';

export default function FloatingNavbar({ activeTab, setActiveTab }) {
  const tabs = [
    {
      value: 'forecast',
      number: '01',
      label: 'Live Forecast',
      icon: <CloudRain className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'bengal-map',
      number: '02',
      label: 'Bengal Radar Map',
      icon: <Compass className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'simulator',
      number: '03',
      label: 'What-If Simulator',
      icon: <Sliders className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'analytics',
      number: '04',
      label: 'Historical Trends',
      icon: <LineChart className="size-4 shrink-0 text-cobalt-700" />,
    },
    {
      value: 'model',
      number: '05',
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
            <span className="hidden md:inline text-cobalt-700">REGION: WEST BENGAL (23 DISTRICTS)</span>
          </div>
          <div className="flex items-center gap-3.5 tabular-nums text-xs">
            <span>IOR <strong className="text-ink-950">2.00</strong></span>
            <span className="opacity-40">|</span>
            <span>GLOSS <strong className="text-ink-950">0.00</strong></span>
            <span className="opacity-40">|</span>
            <span>FLOW <strong className="text-cobalt-700">0.26</strong></span>
          </div>
        </div>

        {/* Primary Navigation & Brand Row */}
        <div className="flex flex-col xl:flex-row items-stretch xl:items-center justify-between p-2 sm:px-6">
          {/* Brand Block */}
          <div className="py-3 px-2 flex items-center justify-between border-b xl:border-b-0 xl:border-r border-ink-950/15 pr-6">
            <BrandLogo />
            <span className="hairline-badge-cobalt hairline-badge xl:hidden text-xs">
              v4.2-XGB
            </span>
          </div>

          {/* Expanded Hairline Segmented Tabs with Generous Length and Padding */}
          <nav
            className="flex-1 flex flex-wrap items-stretch justify-start xl:justify-center gap-1 sm:gap-2 p-2 xl:px-6 overflow-x-auto"
            aria-label="PRECICAST Navigation Views"
          >
            {tabs.map((t) => {
              const isActive = activeTab === t.value;
              return (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setActiveTab(t.value)}
                  className={`flex items-center gap-2.5 px-4 sm:px-5 py-3 font-mono font-bold text-xs sm:text-sm tracking-wider uppercase transition-all duration-200 cursor-pointer border ${
                    isActive
                      ? 'bg-white/80 text-ink-950 border-cobalt-700 shadow-sm border-b-2 border-b-cobalt-700'
                      : 'bg-white/30 text-ink-700 border-ink-950/15 hover:bg-white/60 hover:text-ink-950'
                  }`}
                  style={{
                    minWidth: '150px',
                    justifyContent: 'center',
                  }}
                >
                  <span className={`text-xs ${isActive ? 'text-cobalt-700 font-extrabold' : 'text-cobalt-600'}`}>
                    {t.number}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {t.label}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Right Model Tag */}
          <div className="hidden xl:flex items-center gap-3 pl-6 border-l border-ink-950/15 py-3">
            <span className="hairline-badge font-mono text-xs font-bold py-1.5 px-3">
              ENSEMBLE: ConvLSTM+XGB
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
