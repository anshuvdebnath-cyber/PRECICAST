import React from 'react';
import { EASE_OUT } from './interaction-motion';

/**
 * HairlineBadge
 * Precision status badge matching AetherCast typography and high-contrast color scheme.
 */
export default function HairlineBadge({
  children,
  tone = 'neutral',
  dot = false,
  icon = null,
  size = 'md',
  className = '',
  style = {},
}) {
  const tones = {
    rain: {
      color: '#0F3596',
      bg: 'rgba(24, 71, 184, 0.10)',
      border: 'rgba(24, 71, 184, 0.35)',
      dotColor: '#1847B8',
    },
    cobalt: {
      color: '#FFFFFF',
      bg: '#1847B8',
      border: '#0F3596',
      dotColor: '#FFFFFF',
    },
    success: {
      color: '#047857',
      bg: 'rgba(16, 185, 129, 0.12)',
      border: 'rgba(16, 185, 129, 0.40)',
      dotColor: '#10B981',
    },
    warning: {
      color: '#B45309',
      bg: 'rgba(245, 158, 11, 0.12)',
      border: 'rgba(245, 158, 11, 0.40)',
      dotColor: '#F59E0B',
    },
    neutral: {
      color: '#070E1F',
      bg: 'rgba(255, 255, 255, 0.70)',
      border: 'rgba(7, 14, 31, 0.28)',
      dotColor: '#070E1F',
    },
  };

  const t = tones[tone] || tones.neutral;
  const isSm = size === 'sm';

  return (
    <span
      className={`inline-flex items-center gap-1.5 font-mono font-bold uppercase tracking-wider ${
        isSm ? 'text-[10px] px-2 py-0.5' : 'text-xs px-3 py-1'
      } ${className}`}
      style={{
        color: t.color,
        backgroundColor: t.bg,
        border: `1px solid ${t.border}`,
        borderRadius: '0px',
        boxShadow: 'inset 0 1px 0 rgba(255, 255, 255, 0.8)',
        transition: `all 200ms ${EASE_OUT}`,
        ...style,
      }}
    >
      {dot && (
        <span
          className="size-2 rounded-full shrink-0"
          style={{ backgroundColor: t.dotColor }}
        />
      )}
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
