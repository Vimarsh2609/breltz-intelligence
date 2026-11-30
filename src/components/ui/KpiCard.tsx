import React from 'react';
import {
  AlertCircle,
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  Database,
  IndianRupee,
  Layers,
  Minus,
  Percent,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Truck,
  Users,
} from 'lucide-react';
import type { AsyncViewState, MetricIconName, SemanticTone } from '../../types/platform';

export interface KpiCardProps {
  label: string;
  value?: string;
  unitHint?: string;
  delta?: string;
  deltaDirection?: 'up' | 'down' | 'neutral';
  deltaPositive?: boolean;
  comparisonHint?: string;
  footnote?: string;
  tone?: SemanticTone;
  iconName?: MetricIconName;
  state?: AsyncViewState;
  onRetry?: () => void;
}

const METRIC_ICON_MAP: Record<MetricIconName, React.ComponentType<{ className?: string }>> = {
  Percent,
  RotateCcw,
  IndianRupee,
  ShieldAlert,
  TrendingUp,
  Target,
  Layers,
  Clock,
  Sparkles,
  Truck,
  CheckCircle2,
  Database,
  Users,
};

const TONE_STYLES: Record<
  SemanticTone,
  {
    topEdge: string;
    iconBg: string;
    iconText: string;
    hoverBorder: string;
    hoverGlow: string;
  }
> = {
  teal: {
    topEdge: 'from-transparent via-[#12B8A6]/45 to-transparent',
    iconBg: 'bg-[#12B8A6]/12 border-[#12B8A6]/25',
    iconText: 'text-[#2DD4BF]',
    hoverBorder: 'hover:border-[#12B8A6]/35',
    hoverGlow: 'hover:shadow-[0_12px_28px_-14px_rgba(18,184,166,0.35)]',
  },
  indigo: {
    topEdge: 'from-transparent via-[#7C6CF2]/45 to-transparent',
    iconBg: 'bg-[#7C6CF2]/14 border-[#7C6CF2]/28',
    iconText: 'text-[#A599FF]',
    hoverBorder: 'hover:border-[#7C6CF2]/38',
    hoverGlow: 'hover:shadow-[0_12px_28px_-14px_rgba(124,108,242,0.35)]',
  },
  amber: {
    topEdge: 'from-transparent via-[#F5B942]/45 to-transparent',
    iconBg: 'bg-[#F5B942]/12 border-[#F5B942]/28',
    iconText: 'text-[#F5B942]',
    hoverBorder: 'hover:border-[#F5B942]/35',
    hoverGlow: 'hover:shadow-[0_12px_28px_-14px_rgba(245,185,66,0.28)]',
  },
  crimson: {
    topEdge: 'from-transparent via-[#F87171]/45 to-transparent',
    iconBg: 'bg-[#F87171]/12 border-[#F87171]/28',
    iconText: 'text-[#FCA5A5]',
    hoverBorder: 'hover:border-[#F87171]/35',
    hoverGlow: 'hover:shadow-[0_12px_28px_-14px_rgba(248,113,113,0.28)]',
  },
  neutral: {
    topEdge: 'from-transparent via-[#94B3DB]/30 to-transparent',
    iconBg: 'bg-[#1D2B42] border-[#94B3DB]/20',
    iconText: 'text-[#A8B6CC]',
    hoverBorder: 'hover:border-[#94B3DB]/32',
    hoverGlow: 'hover:shadow-[0_12px_28px_-14px_rgba(15,23,42,0.6)]',
  },
};

export function KpiCard({
  label,
  value,
  unitHint,
  delta,
  deltaDirection = 'neutral',
  deltaPositive = true,
  comparisonHint = 'vs. prior reporting window',
  footnote,
  tone = 'teal',
  iconName,
  state = 'empty',
  onRetry,
}: KpiCardProps) {
  const palette = TONE_STYLES[tone];
  const MetricIcon = iconName ? METRIC_ICON_MAP[iconName] : null;

  if (state === 'loading') {
    return (
      <div
        role="status"
        aria-label={`Loading ${label}`}
        className="relative overflow-hidden rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 flex flex-col justify-between min-h-[146px]"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="h-3.5 w-32 rounded skeleton-shimmer" />
          <div className="h-7 w-7 rounded-md skeleton-shimmer" />
        </div>
        <div className="mt-4 h-7 w-24 rounded skeleton-shimmer" />
        <div className="mt-4 space-y-1.5">
          <div className="h-2.5 w-28 rounded skeleton-shimmer" />
          <div className="h-2.5 w-40 rounded skeleton-shimmer" />
        </div>
      </div>
    );
  }

  if (state === 'error') {
    return (
      <div className="relative overflow-hidden rounded-lg border border-[#F87171]/35 bg-[#1B1827] p-5 flex flex-col justify-between min-h-[146px]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[#E2E8F0] truncate">{label}</span>
          <AlertCircle className="h-4 w-4 text-[#F87171] shrink-0" aria-hidden="true" />
        </div>
        <div className="mt-3 text-xs text-[#FCA5A5]">Metric feed unavailable</div>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            className="mt-2 self-start text-xs font-medium text-[#F1F5F9] underline underline-offset-2 hover:text-[#2DD4BF] cursor-pointer"
          >
            Retry fetch
          </button>
        ) : (
          <div className="mt-2 text-xs text-[#8DA0BC]">Check data source connection</div>
        )}
      </div>
    );
  }

  const isPopulated = state === 'ready' && Boolean(value);

  return (
    <div
      className={`group relative overflow-hidden rounded-lg border border-[#94B3DB]/14 bg-gradient-to-b from-[#17243A] to-[#131E32] p-5 flex flex-col justify-between min-h-[146px] transition-all duration-200 ease-out hover:-translate-y-0.5 ${palette.hoverBorder} ${palette.hoverGlow}`}
    >
      {/* Subtle top specular accent line */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r ${palette.topEdge} opacity-80 group-hover:opacity-100 transition-opacity`}
      />

      <div className="flex items-start justify-between gap-3">
        <span className="text-[13px] font-medium text-[#CBD5E1] leading-snug">{label}</span>
        {MetricIcon && (
          <span
            aria-hidden="true"
            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-md border ${palette.iconBg} ${palette.iconText}`}
          >
            <MetricIcon className="h-3.5 w-3.5" />
          </span>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-2 gap-y-1">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <span
            className={`font-display text-[26px] font-semibold tracking-tight tabular-nums leading-none whitespace-nowrap ${
              isPopulated ? 'text-[#F1F5F9]' : 'text-[#526582]'
            }`}
          >
            {isPopulated ? value : '—'}
          </span>

          {isPopulated && delta && (
            <span
              className={`inline-flex items-center gap-0.5 text-xs font-medium tabular-nums ${
                deltaDirection === 'neutral'
                  ? 'text-[#A8B6CC]'
                  : deltaPositive
                    ? 'text-[#2DD4BF]'
                    : 'text-[#FCA5A5]'
              }`}
            >
              {deltaDirection === 'up' && (
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {deltaDirection === 'down' && (
                <ArrowDownRight className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {deltaDirection === 'neutral' && <Minus className="h-3 w-3" aria-hidden="true" />}
              <span>{delta}</span>
            </span>
          )}
        </div>

        {unitHint && (
          <span className="font-mono text-[11px] text-[#8DA0BC] shrink-0 whitespace-nowrap">
            {unitHint}
          </span>
        )}
      </div>

      <div className="mt-3.5 pt-2.5 border-t border-[#94B3DB]/10 flex flex-col gap-0.5">
        <div className="flex items-center justify-between gap-2 text-[11px] text-[#8DA0BC]">
          <span className="truncate">
            {isPopulated ? comparisonHint : `Trend slot · ${comparisonHint}`}
          </span>
        </div>
        <div className="text-[11px] text-[#7E92AF] truncate">
          {footnote ?? (isPopulated ? 'Live telemetry connected' : 'Awaiting data source connection')}
        </div>
      </div>
    </div>
  );
}
