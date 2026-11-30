import React, { useEffect, useRef, useState } from 'react';
import { Calendar, Check, ChevronDown } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useToast } from '../../context/ToastContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  buildPresetDateRange,
  DATE_RANGE_PRESETS,
  formatDateRangeSummary,
  SYNTHETIC_WINDOW_END,
  SYNTHETIC_WINDOW_END_DATE,
  SYNTHETIC_WINDOW_START,
  validateCustomDateRange,
} from '../../utils/dateRange';
import { Button } from '../ui/Button';

export function DateRangePicker() {
  const { dateRange, setDateRange } = useWorkspace();
  const { pushToast } = useToast();
  const [open, setOpen] = useState(false);
  const [customStart, setCustomStart] = useState(dateRange.startDate);
  const [customEnd, setCustomEnd] = useState(dateRange.endDate);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCustomStart(dateRange.startDate);
    setCustomEnd(dateRange.endDate);
    setErrorMessage(null);
  }, [dateRange.startDate, dateRange.endDate, open]);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSelectPreset = (presetId: (typeof DATE_RANGE_PRESETS)[number]['id']) => {
    const next = buildPresetDateRange(presetId, SYNTHETIC_WINDOW_END_DATE);
    setDateRange(next);
    setOpen(false);
    pushToast({
      title: `Reporting window: ${next.label}`,
      description: formatDateRangeSummary(next),
      variant: 'info',
    });
  };

  const handleApplyCustom = (event: React.FormEvent) => {
    event.preventDefault();
    const validation = validateCustomDateRange(customStart, customEnd);
    if (!validation.valid) {
      setErrorMessage(validation.error);
      return;
    }
    setDateRange(validation.selection);
    setErrorMessage(null);
    setOpen(false);
    pushToast({
      title: validation.coverageWarning
        ? 'Custom range applied (partial dataset overlap)'
        : 'Custom reporting window applied',
      description: validation.coverageWarning ?? formatDateRangeSummary(validation.selection),
      variant: validation.coverageWarning ? 'info' : 'success',
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Reporting date range: ${dateRange.label}`}
        className={`inline-flex h-9 items-center gap-2 rounded-md border px-3 text-xs font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6] cursor-pointer whitespace-nowrap ${
          open
            ? 'border-[#12B8A6]/45 bg-[#1D2B42] text-[#F1F5F9]'
            : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#E2E8F0] hover:bg-[#17243A] hover:border-[#94B3DB]/30'
        }`}
      >
        <Calendar className="h-3.5 w-3.5 text-[#2DD4BF] shrink-0" aria-hidden="true" />
        <span className="hidden sm:inline">{dateRange.label}</span>
        <span className="sm:hidden font-mono">
          {dateRange.presetId === 'custom'
            ? 'Custom'
            : DATE_RANGE_PRESETS.find((p) => p.id === dateRange.presetId)?.shortLabel ?? '30D'}
        </span>
        <span className="hidden 2xl:inline text-[#4B5F7E]" aria-hidden="true">
          |
        </span>
        <span className="hidden 2xl:inline font-mono text-[11px] text-[#A8B6CC] tabular-nums">
          {formatDateRangeSummary(dateRange)}
        </span>
        <ChevronDown
          className={`h-3.5 w-3.5 text-[#8DA0BC] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Select reporting date range"
            className="absolute right-0 mt-2 w-80 rounded-lg border border-[#94B3DB]/22 bg-[#17243A] shadow-[0_24px_54px_-14px_rgba(0,0,0,0.75)] z-40 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#94B3DB]/14 bg-[#131F34]">
              <div className="text-xs font-semibold text-[#F1F5F9]">Reporting Window</div>
              <div className="mt-0.5 font-mono text-[11px] text-[#A8B6CC] tabular-nums">
                {formatDateRangeSummary(dateRange)}
              </div>
              <div className="mt-1 font-mono text-[10px] text-[#71829C] tabular-nums">
                Synthetic coverage: {SYNTHETIC_WINDOW_START} to {SYNTHETIC_WINDOW_END}
              </div>
            </div>

            <div className="p-2 border-b border-[#94B3DB]/14">
              <div className="space-y-0.5">
                {DATE_RANGE_PRESETS.map((preset) => {
                  const isSelected = dateRange.presetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectPreset(preset.id)}
                      className={`flex w-full items-center justify-between rounded-md px-3 py-2 text-xs transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#12B8A6]/15 text-[#5EEAD4] font-medium border border-[#12B8A6]/25'
                          : 'text-[#CBD5E1] hover:bg-[#1D2B42] hover:text-[#F1F5F9] border border-transparent'
                      }`}
                    >
                      <span>{preset.label}</span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <form noValidate onSubmit={handleApplyCustom} className="p-4 space-y-3 bg-[#111B2E]">
              <div className="text-xs font-medium text-[#E2E8F0]">Custom Range</div>
              <div className="grid grid-cols-2 gap-2.5">
                <label className="block">
                  <span className="block text-[11px] text-[#8DA0BC] mb-1">Start date</span>
                  <input
                    type="date"
                    value={customStart}
                    onChange={(e) => {
                      setCustomStart(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="h-8 w-full rounded-md border border-[#94B3DB]/18 bg-[#0B1220] px-2 font-mono text-[11px] text-[#F1F5F9] focus:border-[#12B8A6] focus:outline-none focus:ring-2 focus:ring-[#12B8A6]/20"
                  />
                </label>
                <label className="block">
                  <span className="block text-[11px] text-[#8DA0BC] mb-1">End date</span>
                  <input
                    type="date"
                    value={customEnd}
                    onChange={(e) => {
                      setCustomEnd(e.target.value);
                      setErrorMessage(null);
                    }}
                    className="h-8 w-full rounded-md border border-[#94B3DB]/18 bg-[#0B1220] px-2 font-mono text-[11px] text-[#F1F5F9] focus:border-[#12B8A6] focus:outline-none focus:ring-2 focus:ring-[#12B8A6]/20"
                  />
                </label>
              </div>

              {errorMessage && (
                <div role="alert" className="rounded border border-[#F87171]/30 bg-[#F87171]/10 px-2.5 py-2 space-y-1.5">
                  <p className="text-[11px] text-[#FCA5A5] leading-snug">{errorMessage}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setCustomStart(SYNTHETIC_WINDOW_START);
                      setCustomEnd(SYNTHETIC_WINDOW_END);
                      setErrorMessage(null);
                    }}
                    className="font-mono text-[10.5px] text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    Reset inputs to full coverage ({SYNTHETIC_WINDOW_START} → {SYNTHETIC_WINDOW_END})
                  </button>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button variant="ghost" size="sm" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button type="submit" variant="primary" size="sm">
                  Apply Range
                </Button>
              </div>
            </form>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
