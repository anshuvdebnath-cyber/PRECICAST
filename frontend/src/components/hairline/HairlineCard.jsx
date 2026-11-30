import React from 'react';

/**
 * HairlineCard
 * High-precision AetherCast optical hairline panel with corner crosshairs,
 * subtle frosted blur, and specular reflection.
 */
export default function HairlineCard({
  children,
  className = '',
  style = {},
  variant = 'default', // 'default' | 'inner' | 'interactive'
  crosshairs = true,
  ...props
}) {
  const isInner = variant === 'inner';

  return (
    <div
      data-glass-panel
      className={`hairline-panel ${className}`}
      style={{
        position: 'relative',
        borderRadius: '0px',
        padding: isInner ? '1.5rem' : '2rem',
        background: isInner
          ? 'rgba(255, 255, 255, 0.42)'
          : 'linear-gradient(180deg, rgba(248, 251, 255, 0.58) 0%, rgba(244, 248, 255, 0.42) 100%)',
        backdropFilter: 'blur(14px) saturate(145%)',
        WebkitBackdropFilter: 'blur(14px) saturate(145%)',
        border: '1px solid var(--hairline-border)',
        boxShadow:
          'inset 0 1px 0 0 rgba(255, 255, 255, 0.72), inset 1px 0 0 0 rgba(255, 255, 255, 0.45), 0 14px 34px -16px rgba(7, 14, 31, 0.16)',
        color: '#070e1f',
        ...style,
      }}
      {...props}
    >
      {crosshairs && (
        <>
          <span className="hairline-crosshair ch-tl"></span>
          <span className="hairline-crosshair ch-tr"></span>
          <span className="hairline-crosshair ch-bl"></span>
          <span className="hairline-crosshair ch-br"></span>
        </>
      )}
      {children}
    </div>
  );
}
