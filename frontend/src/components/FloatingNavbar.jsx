import React from 'react';
import { CloudRain, Compass, Sliders, LineChart, Cpu } from 'lucide-react';
import BrandLogo from './BrandLogo';
import { LiquidTabs } from './hairline/liquid-tabs';

export default function FloatingNavbar({ activeTab, setActiveTab }) {
  const tabs = [
    {
      value: 'forecast',
      label: '01 Live Forecast',
      icon: <CloudRain className="size-4 shrink-0" />,
      color: '#1847B8',
      foreground: '#ffffff',
    },
    {
      value: 'bengal-map',
      label: '02 Bengal Radar Map',
      icon: <Compass className="size-4 shrink-0" />,
      color: '#0F3596',
      foreground: '#ffffff',
    },
    {
      value: 'simulator',
      label: '03 What-If Simulator',
      icon: <Sliders className="size-4 shrink-0" />,
      color: '#2B5FD9',
      foreground: '#ffffff',
    },
    {
      value: 'analytics',
      label: '04 Historical Trends',
      icon: <LineChart className="size-4 shrink-0" />,
      color: '#1847B8',
      foreground: '#ffffff',
    },
    {
      value: 'model',
      label: '05 Model Science',
      icon: <Cpu className="size-4 shrink-0" />,
      color: '#091E5C',
      foreground: '#ffffff',
    },
  ];

  return (
    <header className="w-full pt-4 pb-6">
      <div data-glass-panel className="hairline-panel shadow-sm">
        {/* Corner Crosshair Marks */}
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        {/* Top Micro-Coordinate Metadata Strip */}
        <div className="hairline-b px-4 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono font-bold crisp-subink bg-white/40">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-ink-950">
              <span className="w-2 h-2 bg-cobalt-600 inline-block animate-pulse"></span>
              SYS.ONLINE // 22.5958°N 88.2636°E
            </span>
            <span className="hidden sm:inline opacity-40">|</span>
            <span className="hidden sm:inline">GRID: IMD-KOL-04</span>
          </div>
          <div className="flex items-center gap-3 tabular-nums">
            <span>IOR <strong className="text-ink-950">2.00</strong></span>
            <span className="opacity-40">|</span>
            <span>GLOSS <strong className="text-ink-950">0.00</strong></span>
            <span className="opacity-40">|</span>
            <span>FLOW <strong className="text-cobalt-700">0.26</strong></span>
          </div>
        </div>

        {/* Primary Navigation & Brand Row */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between p-2 sm:px-4">
          <div className="py-2 px-2 flex items-center justify-between">
            <BrandLogo />
            <span className="hairline-badge-cobalt hairline-badge lg:hidden">
              v4.2-XGB
            </span>
          </div>

          {/* Liquid Tabs Navigation */}
          <div className="flex-1 max-w-2xl py-1 overflow-x-auto">
            <LiquidTabs
              tabs={tabs}
              value={activeTab}
              onValueChange={setActiveTab}
              label="AetherCast Views"
              size="sm"
            />
          </div>

          {/* Right Model Tag */}
          <div className="hidden lg:flex items-center gap-2.5 px-3">
            <span className="hairline-badge text-xs">
              ENSEMBLE: ConvLSTM+XGB
            </span>
          </div>
        </div>
      </div>
    </header>
  );
}
