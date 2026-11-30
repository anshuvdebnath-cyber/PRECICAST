import React, { useState } from 'react';

export default function HairlineNewsletterFooter() {
  const brandLetters = ['P', 'R', 'E', 'C', 'I', 'C', 'A', 'S', 'T'];
  const [hoveredIndex, setHoveredIndex] = useState(null);

  return (
    <footer className="w-full mt-16 mb-10">
      <div data-glass-panel className="hairline-panel p-6 sm:p-10">
        <span className="hairline-crosshair ch-tl"></span>
        <span className="hairline-crosshair ch-tr"></span>
        <span className="hairline-crosshair ch-bl"></span>
        <span className="hairline-crosshair ch-br"></span>

        {/* Top Minimal Meta Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8 text-xs font-mono font-bold crisp-subink">
          <div className="flex items-center gap-3">
            <span className="crisp-ink font-extrabold">PRECICAST // HYDRO-ML</span>
            <span className="opacity-40">|</span>
            <span>WEST BENGAL 23-DISTRICT CONVECTIVE PREDICTION ENGINE</span>
          </div>

          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 text-cobalt-700 font-extrabold">
              <span className="w-2.5 h-2.5 rounded-full bg-cobalt-600 animate-pulse"></span>
              ALL ML SERVICES OPERATIONAL
            </span>
            <span className="opacity-40">|</span>
            <span>ALIPORE CALIBRATED</span>
          </div>
        </div>

        {/* Big Signature Typography: Connected Letters with Heroic Scale */}
        <div
          className="flex justify-center items-baseline select-none w-full overflow-hidden leading-none py-6"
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
                  fontSize: 'clamp(3rem, 10vw, 7.5rem)',
                  letterSpacing: '-0.04em',
                  color: isHovered ? '#1847B8' : '#070E1F',
                  transform: isHovered ? 'translateY(-6px)' : 'none',
                  textShadow: isHovered
                    ? '0 6px 20px rgba(24, 71, 184, 0.45)'
                    : '0 1px 0 rgba(255, 255, 255, 0.8)',
                }}
              >
                {char}
              </span>
            );
          })}
        </div>

        {/* Bottom Sub-Strip */}
        <div className="hairline-t pt-5 mt-4 flex flex-wrap items-center justify-between text-xs font-mono font-semibold crisp-subink gap-3">
          <span>&copy; {new Date().getFullYear()} PRECICAST · Dedicated to West Bengal Meteorological Intelligence</span>
          <span>COPERNICUS ECMWF ERA5 &amp; IMD ALIPORE GROUND TRUTH (2010–2026)</span>
        </div>
      </div>
    </footer>
  );
}
