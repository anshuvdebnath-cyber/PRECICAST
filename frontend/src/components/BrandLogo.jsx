import React from 'react';

/**
 * BrandLogo: Architectural AetherCast Hydro-ML Brand Identity
 * Featuring Plus Jakarta Sans, Instrument Serif, and the Geometric Rain Isobar Emblem.
 */
export default function BrandLogo() {
  return (
    <div className="flex items-center gap-3">
      {/* Hairline Geometric Rain Isobar Emblem */}
      <div className="w-9 h-9 border border-ink-950/35 bg-white/60 flex items-center justify-center shrink-0 shadow-xs">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
          <path
            d="M12 2.5C12 2.5 5.25 10.1 5.25 14.75C5.25 18.4779 8.27208 21.5 12 21.5C15.7279 21.5 18.75 18.4779 18.75 14.75C18.75 10.1 12 2.5 12 2.5Z"
            fill="#1847B8"
            stroke="#070E1F"
            strokeWidth="1.5"
          />
          <line x1="9" y1="15" x2="15" y2="15" stroke="#FFFFFF" strokeWidth="1.5" />
        </svg>
      </div>

      <div>
        <div className="flex items-center gap-2">
          <span className="font-display font-extrabold text-xl tracking-tight crisp-ink">
            AETHERCAST
          </span>
          <span className="font-serif italic text-xl text-cobalt-700 font-normal">
            Hydro-ML
          </span>
        </div>
        <p className="text-[10px] font-mono font-bold crisp-subink tracking-wide">
          CONVECTIVE RAINFALL PREDICTION ENGINE
        </p>
      </div>
    </div>
  );
}
