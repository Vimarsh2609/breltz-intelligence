import React from 'react';
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast } from '../../context/ToastContext';
import type { ToastVariant } from '../../types/platform';

const VARIANT_STYLES: Record<
  ToastVariant,
  { icon: React.ReactNode; border: string; glow: string }
> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />,
    border: 'border-[#12B8A6]/35',
    glow: 'shadow-[0_12px_32px_-8px_rgba(18,184,166,0.28)]',
  },
  info: {
    icon: <Info className="h-4 w-4 text-[#A599FF] shrink-0" aria-hidden="true" />,
    border: 'border-[#7C6CF2]/30',
    glow: 'shadow-[0_12px_32px_-8px_rgba(0,0,0,0.6)]',
  },
  warning: {
    icon: <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0" aria-hidden="true" />,
    border: 'border-[#F5B942]/35',
    glow: 'shadow-[0_12px_32px_-8px_rgba(245,185,66,0.22)]',
  },
  error: {
    icon: <AlertCircle className="h-4 w-4 text-[#F87171] shrink-0" aria-hidden="true" />,
    border: 'border-[#F87171]/35',
    glow: 'shadow-[0_12px_32px_-8px_rgba(248,113,113,0.22)]',
  },
};

export function ToastViewport() {
  const { toasts, dismissToast } = useToast();

  return (
    <div
      aria-live="polite"
      aria-label="Workspace notifications"
      className="fixed bottom-4 left-4 right-4 sm:bottom-5 sm:left-auto sm:right-5 z-[60] flex flex-col gap-2 sm:w-[360px] pointer-events-none"
    >
      <AnimatePresence initial={false}>
        {toasts.map((toast) => {
          const style = VARIANT_STYLES[toast.variant];
          return (
            <motion.div
              key={toast.id}
              layout
              initial={{ opacity: 0, y: 12, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              role="status"
              className={`pointer-events-auto flex items-start gap-3 rounded-lg border ${style.border} bg-[#17243A] px-4 py-3 ${style.glow}`}
            >
              <div className="mt-0.5">{style.icon}</div>
              <div className="min-w-0 flex-1">
                <div className="text-[13px] font-medium text-[#F1F5F9]">{toast.title}</div>
                {toast.description && (
                  <div className="mt-0.5 text-xs leading-relaxed text-[#A8B6CC]">
                    {toast.description}
                  </div>
                )}
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                aria-label={`Dismiss ${toast.title}`}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#8DA0BC] hover:bg-[#1D2B42] hover:text-[#F1F5F9] cursor-pointer transition-colors"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
