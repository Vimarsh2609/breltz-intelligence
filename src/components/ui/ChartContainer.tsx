import React, { useState } from 'react';
import { BarChart3 } from 'lucide-react';
import { motion } from 'motion/react';
import type { AsyncViewState, ChartSeriesLegend } from '../../types/platform';
import { EmptyState, ErrorState } from './StateViews';

interface ChartContainerProps {
  title: string;
  subtitle?: string;
  metaLabel?: string;
  sourceDependency?: string;
  plannedSeries?: ChartSeriesLegend[];
  state?: AsyncViewState;
  actions?: React.ReactNode;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  onRetry?: () => void;
  minHeightClass?: string;
  children?: React.ReactNode;
}

const SERIES_COLOR_MAP: Record<
  ChartSeriesLegend['tone'],
  { swatch: string; ring: string; label: string }
> = {
  teal: {
    swatch: 'bg-[#12B8A6]',
    ring: 'border-[#12B8A6]/40 bg-[#12B8A6]/10',
    label: 'text-[#5EEAD4]',
  },
  indigo: {
    swatch: 'bg-[#7C6CF2]',
    ring: 'border-[#7C6CF2]/40 bg-[#7C6CF2]/12',
    label: 'text-[#B4AAFF]',
  },
  amber: {
    swatch: 'bg-[#F5B942]',
    ring: 'border-[#F5B942]/40 bg-[#F5B942]/10',
    label: 'text-[#FCD37A]',
  },
};

export function ChartContainer({
  title,
  subtitle,
  metaLabel,
  sourceDependency,
  plannedSeries = [],
  state = 'empty',
  actions,
  emptyActionLabel,
  onEmptyAction,
  onRetry,
  minHeightClass = 'min-h-[290px]',
  children,
}: ChartContainerProps) {
  const [hoveredSeriesId, setHoveredSeriesId] = useState<string | null>(null);
  const activeLegendItem = plannedSeries.find((s) => s.id === hoveredSeriesId) ?? null;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
      className="relative overflow-hidden rounded-lg border border-[#94B3DB]/14 bg-[#17243A] flex flex-col transition-colors duration-200 hover:border-[#94B3DB]/24"
    >
      {/* Header */}
      <div className="flex flex-col gap-2 px-5 py-4 border-b border-[#94B3DB]/12 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">{title}</h3>
            {metaLabel && (
              <>
                <span aria-hidden="true" className="text-[#4B5F7E] text-xs">
                  ·
                </span>
                <span className="font-mono text-[11px] text-[#8DA0BC]">{metaLabel}</span>
              </>
            )}
          </div>
          {subtitle && (
            <p className="mt-0.5 text-xs text-[#A8B6CC] leading-relaxed">{subtitle}</p>
          )}
        </div>
        {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
      </div>

      {/* Planned Series Legend Strip + Interactive Definition Tooltip */}
      {plannedSeries.length > 0 && state !== 'loading' && state !== 'error' && (
        <div className="relative px-5 py-2.5 border-b border-[#94B3DB]/10 bg-[#131F34] flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            {plannedSeries.map((series) => {
              const style = SERIES_COLOR_MAP[series.tone];
              const isFocused = hoveredSeriesId === series.id;
              return (
                <button
                  key={series.id}
                  type="button"
                  onMouseEnter={() => setHoveredSeriesId(series.id)}
                  onMouseLeave={() => setHoveredSeriesId(null)}
                  onFocus={() => setHoveredSeriesId(series.id)}
                  onBlur={() => setHoveredSeriesId(null)}
                  className={`inline-flex items-center gap-2 text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:underline ${
                    isFocused ? 'text-[#F1F5F9]' : 'text-[#A8B6CC] hover:text-[#F1F5F9]'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className={`h-2 w-2 rounded-[2px] shrink-0 ${style.swatch}`}
                  />
                  <span>{series.label}</span>
                </button>
              );
            })}
          </div>
          <span className="font-mono text-[10.5px] text-[#7E92AF] whitespace-nowrap">
            {activeLegendItem ? 'Series definition' : 'Hover series for schema definition'}
          </span>
        </div>
      )}

      {/* Plotting Surface */}
      <div className={`p-4 sm:p-5 flex-1 flex flex-col justify-center ${minHeightClass}`}>
        {state === 'loading' && (
          <div
            role="status"
            aria-label={`Loading ${title}`}
            className="w-full h-full flex flex-col justify-between gap-4 rounded-md bg-[#0E1729] border border-[#94B3DB]/10 p-5"
          >
            <div className="flex items-end justify-between gap-3 h-40 px-2">
              {[38, 62, 48, 76, 56, 44, 70, 52].map((pct, idx) => (
                <div
                  key={idx}
                  className="flex-1 rounded-sm skeleton-shimmer"
                  style={{ height: `${pct}%` }}
                />
              ))}
            </div>
            <div className="h-3 w-full rounded skeleton-shimmer" />
          </div>
        )}

        {state === 'error' && (
          <div className="rounded-md bg-[#0E1729] border border-[#F87171]/25">
            <ErrorState
              compact
              title={`Unable to render ${title}`}
              description="Data retrieval failed for this visualisation container. Retry or verify connected pipelines."
              onRetry={onRetry}
            />
          </div>
        )}

        {state === 'empty' && (
          <div className="relative w-full flex-1 flex flex-col justify-center rounded-md border border-[#94B3DB]/14 bg-[#0D1627] overflow-hidden">
            {/* Subtle architectural coordinate gridlines — no synthetic data plotted */}
            <svg
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full"
              preserveAspectRatio="none"
            >
              <defs>
                <pattern
                  id={`grid-${title.replace(/[^a-zA-Z0-9]/g, '')}`}
                  width="48"
                  height="36"
                  patternUnits="userSpaceOnUse"
                >
                  <path
                    d="M 48 0 L 0 0 0 36"
                    fill="none"
                    stroke="rgba(148, 179, 219, 0.065)"
                    strokeWidth="1"
                  />
                </pattern>
              </defs>
              <rect
                width="100%"
                height="100%"
                fill={`url(#grid-${title.replace(/[^a-zA-Z0-9]/g, '')})`}
              />
              {/* Baseline coordinate axis hairlines */}
              <line
                x1="28"
                y1="16"
                x2="28"
                y2="92%"
                stroke="rgba(148, 179, 219, 0.14)"
                strokeWidth="1"
              />
              <line
                x1="28"
                y1="92%"
                x2="96%"
                y2="92%"
                stroke="rgba(148, 179, 219, 0.14)"
                strokeWidth="1"
              />
            </svg>

            {/* Interactive series definition tooltip when hovering legend items */}
            {activeLegendItem && (
              <div
                role="tooltip"
                className="relative z-20 mx-auto mt-3 max-w-md rounded-md border border-[#94B3DB]/22 bg-[#17243A]/95 px-3.5 py-2 text-left shadow-lg backdrop-blur-sm"
              >
                <div className="flex items-center gap-2 text-xs font-medium text-[#F1F5F9]">
                  <span
                    className={`h-2 w-2 rounded-[2px] ${SERIES_COLOR_MAP[activeLegendItem.tone].swatch}`}
                    aria-hidden="true"
                  />
                  <span>{activeLegendItem.label}</span>
                </div>
                <p className="mt-1 text-[11.5px] leading-relaxed text-[#A8B6CC]">
                  {activeLegendItem.description}
                </p>
              </div>
            )}

            <div className="relative z-10">
              <EmptyState
                compact
                icon={<BarChart3 className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />}
                title="Visualisation container ready"
                description={
                  sourceDependency
                    ? `Reserved for ${metaLabel?.toLowerCase() ?? 'analytical view'}. Populates once ${sourceDependency} is connected in Phase 2.`
                    : 'Connect operational datasets to render this analytical visualisation.'
                }
                actionLabel={emptyActionLabel}
                actionVariant="secondary"
                onAction={onEmptyAction}
              />
            </div>
          </div>
        )}

        {state === 'ready' && children}
      </div>
    </motion.section>
  );
}
