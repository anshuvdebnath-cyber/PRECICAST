import React, { useState } from 'react';

export default function HairlineNewsletterFooter() {
  const brandLetters = ['A', 'E', 'T', 'H', 'E', 'R', 'C', 'A', 'S', 'T'];
  const [hoveredIndex, setHoveredIndex] = useState(null);

  return (
    <footer className="w-full mt-12 mb-8">
      <div data-glass-panel className="hairline-panel p-6 sm:p-8">
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        {/* Top Minimal Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-6 text-xs font-mono font-bold crisp-subink">
          <div className="flex items-center gap-3">
            <span className="crisp-ink">AETHERCAST // HYDRO-ML</span>
            <span className="opacity-40">|</span>
            <span>CONVECTIVE RAINFALL PREDICTION ENGINE</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-1.5 text-cobalt-700">
              <span className="w-2 h-2 rounded-full bg-cobalt-600 animate-pulse"></span>
              ALL SYSTEMS ONLINE
            </span>
            <span className="opacity-40">|</span>
            <span>UTC SYNC · READY</span>
          </div>
        </div>

        {/* Big Signature Typography: Connected Letters with Heroic Scale */}
        <div
          className="flex justify-center items-baseline select-none w-full overflow-hidden leading-none py-4"
          onMouseLeave={() => setHoveredIndex(null)}
        >
          {brandLetters.map((char, idx) => {
            const isHovered = hoveredIndex === idx;
            return (
              <span
                key={idx}
                onMouseEnter={() => setHoveredIndex(idx)}
                className="font-display font-extrabold cursor-pointer transition-all duration-150"
                style={{
                  fontSize: 'clamp(2.5rem, 8.5vw, 6.5rem)',
                  letterSpacing: '-0.04em',
                  color: isHovered ? '#1847B8' : '#070E1F',
                  transform: isHovered ? 'translateY(-4px)' : 'none',
                  textShadow: isHovered
                    ? '0 4px 16px rgba(24, 71, 184, 0.45)'
                    : '0 1px 0 rgba(255, 255, 255, 0.8)',
                }}
              >
                {char}
              </span>
            );
          })}
        </div>

        {/* Bottom Sub-Strip */}
        <div className="hairline-t pt-4 mt-2 flex flex-wrap items-center justify-between text-[11px] font-mono font-semibold crisp-subink gap-2">
          <span>&copy; {new Date().getFullYear()} AetherCast · Kolkata Meteorological Intelligence</span>
          <span>ECMWF ERA5 &amp; IMD ALIPORE GROUND TRUTH CALIBRATED</span>
        </div>
      </div>
    </footer>
  );
}
