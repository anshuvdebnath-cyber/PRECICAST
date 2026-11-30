import React, { useEffect, useState } from 'react';
import { AlertTriangle, RefreshCw, X, ShieldAlert, Info } from 'lucide-react';

function ToastItem({ toast, onDismiss }) {
  const [exiting, setExiting] = useState(false);
  const [paused, setPaused] = useState(false);
  const duration = toast.duration ?? 4500;

  useEffect(() => {
    if (toast.persistent || paused) return;

    const fadeTimer = setTimeout(() => {
      setExiting(true);
    }, Math.max(300, duration - 350));

    const removeTimer = setTimeout(() => {
      onDismiss(toast.id);
    }, duration);

    return () => {
      clearTimeout(fadeTimer);
      clearTimeout(removeTimer);
    };
  }, [toast.id, toast.persistent, duration, paused, onDismiss]);

  const handleClose = () => {
    setExiting(true);
    setTimeout(() => onDismiss(toast.id), 280);
  };

  const borderClass =
    toast.type === 'error'
      ? 'border-red-600'
      : toast.type === 'warning'
      ? 'border-amber-600'
      : 'border-cobalt-700';

  const barColor =
    toast.type === 'error'
      ? 'bg-red-600'
      : toast.type === 'warning'
      ? 'bg-amber-500'
      : 'bg-cobalt-600';

  const IconComp =
    toast.type === 'error'
      ? ShieldAlert
      : toast.type === 'warning'
      ? AlertTriangle
      : Info;

  const iconColor =
    toast.type === 'error'
      ? 'text-red-600'
      : toast.type === 'warning'
      ? 'text-amber-600'
      : 'text-cobalt-700';

  return (
    <div
      data-glass-panel
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      className={`pointer-events-auto relative overflow-hidden hairline-panel p-4 bg-white/95 shadow-2xl ${borderClass} ${
        exiting ? 'toast-exit-br' : 'toast-enter-br'
      }`}
      role="alert"
    >
      <span className="hairline-crosshair ch-tl"></span>
      <span className="hairline-crosshair ch-tr"></span>
      <span className="hairline-crosshair ch-bl"></span>
      <span className="hairline-crosshair ch-br"></span>

      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <IconComp className={`size-5 shrink-0 mt-0.5 ${iconColor}`} />
          <div className="min-w-0">
            <h4 className="font-display font-bold text-sm text-ink-950 leading-snug">
              {toast.title}
            </h4>
            <p className="text-xs font-medium text-ink-800 mt-1 leading-relaxed">
              {toast.message}
            </p>
            {toast.actionLabel && typeof toast.onAction === 'function' && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction();
                  handleClose();
                }}
                className="mt-2.5 inline-flex items-center gap-1.5 px-3 py-1 font-mono text-xs font-bold bg-cobalt-600 text-white hover:bg-cobalt-700 cursor-pointer"
              >
                <RefreshCw className="size-3" />
                <span>{toast.actionLabel}</span>
              </button>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleClose}
          aria-label="Close notification"
          className="text-ink-700 hover:text-ink-950 p-1 cursor-pointer shrink-0"
        >
          <X className="size-4" />
        </button>
      </div>

      {/* Smooth auto-dismiss timer bar */}
      {!toast.persistent && (
        <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-ink-950/10">
          <div
            className={`h-full ${barColor} transition-all ease-linear`}
            style={{
              width: paused ? '100%' : '0%',
              animation: paused ? 'none' : `toastShrink ${duration}ms linear forwards`,
            }}
          />
        </div>
      )}
    </div>
  );
}

export default function BottomRightToast({ toasts, onDismiss }) {
  if (!toasts || toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-6 right-6 z-500 flex flex-col gap-3 max-w-md w-[calc(100vw-2.5rem)] pointer-events-none"
      aria-live="polite"
    >
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={onDismiss} />
      ))}
    </div>
  );
}
