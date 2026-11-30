import React, { useMemo, useState } from 'react';
import { formatInrCompact, formatInrExact, type ContributionBridgeStep } from '../../analytics';

// ============================================================================
// 1. WATERFALL BRIDGE CHART (Contribution Margin Bridge)
// ============================================================================

interface WaterfallBridgeChartProps {
  steps: ContributionBridgeStep[];
  onSelectStep?: (step: ContributionBridgeStep) => void;
}

export function WaterfallBridgeChart({ steps, onSelectStep }: WaterfallBridgeChartProps) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);

  const layout = useMemo(() => {
    let running = 0;
    const bars = steps.map((step) => {
      if (step.kind === 'base' || step.kind === 'subtotal' || step.kind === 'total') {
        running = step.amount;
        return {
          step,
          y0: Math.min(0, step.amount),
          y1: Math.max(0, step.amount),
          runningAfter: running,
        };
      }
      const prev = running;
      const next = prev + step.amount;
      running = next;
      return {
        step,
        y0: Math.min(prev, next),
        y1: Math.max(prev, next),
        runningAfter: next,
      };
    });

    const maxVal = Math.max(1, ...bars.map((b) => b.y1));
    const minVal = Math.min(0, ...bars.map((b) => b.y0));
    return { bars, maxVal, minVal };
  }, [steps]);

  const width = 940;
  const height = 315;
  const padTop = 26;
  const padRight = 18;
  const padBottom = 72;
  const padLeft = 66;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const span = Math.max(1, layout.maxVal - layout.minVal);
  const toY = (val: number) => padTop + ((layout.maxVal - val) / span) * plotH;
  const zeroY = toY(0);

  const slotW = plotW / Math.max(1, layout.bars.length);
  const barW = Math.min(44, Math.max(20, slotW * 0.56));

  const ticks = useMemo(() => {
    const count = 4;
    const arr: number[] = [];
    for (let i = 0; i <= count; i++) {
      arr.push(layout.minVal + (span * i) / count);
    }
    return arr;
  }, [layout.minVal, span]);

  const activeBar = layout.bars.find((b) => b.step.id === hoveredId) ?? null;

  const getFill = (step: ContributionBridgeStep) => {
    if (step.kind === 'base') return '#7C6CF2';
    if (step.kind === 'total') return step.amount >= 0 ? '#12B8A6' : '#F87171';
    if (step.kind === 'subtotal') return '#38BDF8';
    return step.amount < 0 ? '#F59E0B' : '#2DD4BF';
  };

  const splitLabel = (label: string): [string, string] => {
    const words = label.split(' ');
    if (words.length === 1) return [label, ''];
    if (words.length === 2 && label.length <= 12) return [label, ''];
    const mid = Math.ceil(words.length / 2);
    return [words.slice(0, mid).join(' '), words.slice(mid).join(' ')];
  };

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#8DA0BC]">
        <div className="flex flex-wrap items-center gap-4">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#7C6CF2]" aria-hidden="true" />
            <span>Revenue Anchor</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#F59E0B]" aria-hidden="true" />
            <span>Deduction / Cost</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#38BDF8]" aria-hidden="true" />
            <span>Subtotal</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-[2px] bg-[#12B8A6]" aria-hidden="true" />
            <span>Modelled Contribution</span>
          </span>
        </div>
        <div className="font-mono text-[11px] text-[#A8B6CC] tabular-nums min-h-[18px]">
          {activeBar ? (
            <span>
              <strong className="text-[#F1F5F9] font-medium">{activeBar.step.label}:</strong>{' '}
              {activeBar.step.amount < 0 ? '-' : ''}
              {formatInrExact(Math.abs(activeBar.step.amount))}
              {activeBar.step.pctOfRetainedRevenue !== null &&
                ` (${activeBar.step.pctOfRetainedRevenue.toFixed(1)}% of retained rev)`}
            </span>
          ) : (
            <span>Hover any bar for exact INR breakdown · Click to inspect</span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[700px] h-auto select-none"
          role="img"
          aria-label="Contribution Margin Bridge Waterfall Chart"
        >
          {ticks.map((tick, idx) => {
            const y = toY(tick);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(148, 179, 219, 0.1)"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#8DA0BC"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {formatInrCompact(tick)}
                </text>
              </g>
            );
          })}

          <line
            x1={padLeft}
            y1={zeroY}
            x2={width - padRight}
            y2={zeroY}
            stroke="rgba(148, 179, 219, 0.28)"
            strokeWidth="1"
          />

          {layout.bars.map((item, idx) => {
            const cx = padLeft + idx * slotW + slotW / 2;
            const x = cx - barW / 2;
            const topY = toY(item.y1);
            const botY = toY(item.y0);
            const barH = Math.max(2.5, botY - topY);
            const isHovered = hoveredId === item.step.id;
            const nextBar = layout.bars[idx + 1];
            const [line1, line2] = splitLabel(item.step.label);

            return (
              <g
                key={item.step.id}
                className={onSelectStep ? 'cursor-pointer' : undefined}
                onMouseEnter={() => setHoveredId(item.step.id)}
                onMouseLeave={() => setHoveredId(null)}
                onClick={() => onSelectStep?.(item.step)}
              >
                {nextBar && (
                  <line
                    x1={x + barW}
                    y1={toY(item.runningAfter)}
                    x2={padLeft + (idx + 1) * slotW + slotW / 2 - barW / 2}
                    y2={toY(item.runningAfter)}
                    stroke="rgba(148, 179, 219, 0.22)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}

                {isHovered && (
                  <rect
                    x={padLeft + idx * slotW + 2}
                    y={padTop}
                    width={slotW - 4}
                    height={plotH}
                    rx={4}
                    fill="rgba(148, 179, 219, 0.06)"
                  />
                )}

                <rect
                  x={x}
                  y={topY}
                  width={barW}
                  height={barH}
                  rx={3}
                  fill={getFill(item.step)}
                  fillOpacity={isHovered ? 1 : 0.86}
                />

                <text
                  x={cx}
                  y={Math.max(14, topY - 6)}
                  textAnchor="middle"
                  fill={isHovered ? '#F1F5F9' : '#CBD5E1'}
                  fontSize="9.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {item.step.kind === 'deduction'
                    ? `-${formatInrCompact(Math.abs(item.step.amount))}`
                    : formatInrCompact(item.step.amount)}
                </text>

                <text
                  x={cx}
                  y={height - padBottom + 16}
                  textAnchor="middle"
                  fill={isHovered ? '#F1F5F9' : '#9FB1CA'}
                  fontSize="9.5"
                  fontFamily="Inter, sans-serif"
                >
                  {line1}
                </text>
                {line2 && (
                  <text
                    x={cx}
                    y={height - padBottom + 29}
                    textAnchor="middle"
                    fill={isHovered ? '#CBD5E1' : '#71829C'}
                    fontSize="9"
                    fontFamily="Inter, sans-serif"
                  >
                    {line2}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>

      {activeBar && (
        <div className="rounded-md border border-[#94B3DB]/16 bg-[#111B2E] px-3.5 py-2 text-xs text-[#A8B6CC]">
          <span className="font-medium text-[#F1F5F9]">{activeBar.step.label}</span>
          {' — '}
          <span>{activeBar.step.note}</span>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. TRAJECTORY LINE CHART (Time-Series Rates / Values)
// ============================================================================

export interface TrajectorySeriesConfig {
  id: string;
  label: string;
  color: string;
  unit: string;
  values: (number | null)[];
  detailFormatter?: (idx: number) => string;
}

interface TrajectoryChartProps {
  labels: string[];
  series: TrajectorySeriesConfig[];
  yUnit?: string;
  onSelectBucket?: (bucketIndex: number) => void;
}

export function TrajectoryChart({
  labels,
  series,
  yUnit = '%',
  onSelectBucket,
}: TrajectoryChartProps) {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);

  const width = 760;
  const height = 248;
  const padTop = 20;
  const padRight = 46;
  const padBottom = 38;
  const padLeft = 48;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const allValues = series.flatMap((s) => s.values.filter((v): v is number => v !== null));
  if (labels.length === 0 || allValues.length === 0) {
    return (
      <div className="flex min-h-[190px] flex-col items-center justify-center rounded-md border border-dashed border-[#94B3DB]/18 bg-[#111B2E]/60 px-6 py-8 text-center">
        <p className="text-xs font-medium text-[#CBD5E1]">
          Insufficient observations in the active reporting window
        </p>
        <p className="mt-1 text-[11px] text-[#7E92AF] max-w-md">
          No eligible time-series points exist for the selected date range and filter combination. Widen the date range or reset module filters to inspect trends.
        </p>
      </div>
    );
  }

  const maxVal = Math.max(5, ...allValues) * 1.15;
  const minVal = 0;

  const count = Math.max(1, labels.length);
  const toX = (idx: number) =>
    count === 1 ? padLeft + plotW / 2 : padLeft + (idx / (count - 1)) * plotW;
  const toY = (val: number) => padTop + ((maxVal - val) / Math.max(1e-6, maxVal - minVal)) * plotH;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => minVal + t * (maxVal - minVal));
  const labelStride = Math.max(1, Math.ceil(labels.length / 8));

  return (
    <div className="w-full space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-4 text-[#A8B6CC]">
          {series.map((s) => (
            <span key={s.id} className="inline-flex items-center gap-1.5">
              <span
                className="h-2.5 w-2.5 rounded-[2px]"
                style={{ backgroundColor: s.color }}
                aria-hidden="true"
              />
              <span>{s.label}</span>
            </span>
          ))}
        </div>

        <div className="font-mono text-[11px] text-[#A8B6CC] tabular-nums min-h-[18px]">
          {activeIdx !== null && labels[activeIdx] ? (
            <span className="inline-flex flex-wrap items-center gap-x-3 gap-y-0.5">
              <strong className="text-[#F1F5F9] font-medium">{labels[activeIdx]}</strong>
              {series.map((s) => {
                const v = s.values[activeIdx];
                return (
                  <span key={s.id} style={{ color: s.color }}>
                    {s.label}:{' '}
                    {s.detailFormatter
                      ? s.detailFormatter(activeIdx)
                      : v === null
                        ? 'N/A'
                        : `${v.toFixed(1)}${s.unit}`}
                  </span>
                );
              })}
            </span>
          ) : (
            <span className="text-[#7E92AF]">
              Hover timeline point for exact values{onSelectBucket ? ' · Click bucket to inspect' : ''}
            </span>
          )}
        </div>
      </div>

      <div className="w-full overflow-x-auto">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full min-w-[520px] h-auto select-none"
          role="img"
          aria-label="Time-series trajectory chart"
        >
          {/* Y-axis grid */}
          {yTicks.map((tick, idx) => {
            const y = toY(tick);
            return (
              <g key={idx}>
                <line
                  x1={padLeft}
                  y1={y}
                  x2={width - padRight}
                  y2={y}
                  stroke="rgba(148, 179, 219, 0.1)"
                  strokeWidth="1"
                />
                <text
                  x={padLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  fill="#8DA0BC"
                  fontSize="10"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {tick.toFixed(0)}
                  {yUnit}
                </text>
              </g>
            );
          })}

          {/* Series paths */}
          {series.map((s) => {
            const segments: string[] = [];
            let inSeg = false;
            s.values.forEach((v, idx) => {
              if (v === null) {
                inSeg = false;
                return;
              }
              const x = toX(idx);
              const y = toY(v);
              segments.push(`${inSeg ? 'L' : 'M'} ${x.toFixed(1)} ${y.toFixed(1)}`);
              inSeg = true;
            });

            return (
              <g key={s.id}>
                {segments.length > 0 && (
                  <path
                    d={segments.join(' ')}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="2.2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}
                {s.values.map((v, idx) => {
                  if (v === null) return null;
                  const isFocused = activeIdx === idx;
                  return (
                    <circle
                      key={idx}
                      cx={toX(idx)}
                      cy={toY(v)}
                      r={isFocused ? 4.5 : 2.6}
                      fill={isFocused ? '#0B1220' : s.color}
                      stroke={s.color}
                      strokeWidth={isFocused ? 2.2 : 0}
                    />
                  );
                })}
              </g>
            );
          })}

          {/* Crosshair + invisible hover targets */}
          {labels.map((lbl, idx) => {
            const cx = toX(idx);
            const hitW = count === 1 ? plotW : plotW / Math.max(1, count - 1);
            const isHovered = activeIdx === idx;
            return (
              <g
                key={lbl}
                className={onSelectBucket ? 'cursor-pointer' : undefined}
                onMouseEnter={() => setActiveIdx(idx)}
                onMouseLeave={() => setActiveIdx(null)}
                onClick={() => onSelectBucket?.(idx)}
              >
                {isHovered && (
                  <line
                    x1={cx}
                    y1={padTop}
                    x2={cx}
                    y2={height - padBottom}
                    stroke="rgba(148, 179, 219, 0.35)"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                )}
                <rect
                  x={Math.max(padLeft, cx - hitW / 2)}
                  y={padTop}
                  width={hitW}
                  height={plotH}
                  fill="transparent"
                />
                {(idx % labelStride === 0 || idx === labels.length - 1) && (
                  <text
                    x={cx}
                    y={height - 12}
                    textAnchor="middle"
                    fill={isHovered ? '#F1F5F9' : '#8DA0BC'}
                    fontSize="10"
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {lbl}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

// ============================================================================
// 3. HORIZONTAL COMPARISON BAR CHART
// ============================================================================

export interface HorizontalBarItem {
  id: string;
  label: string;
  sublabel?: string;
  value: number | null; // null renders as N/A
  formattedValue: string;
  secondaryValue?: string;
  tone?: 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';
}

interface HorizontalComparisonChartProps {
  items: HorizontalBarItem[];
  maxValue?: number;
  benchmarkValue?: number;
  benchmarkLabel?: string;
  onSelectItem?: (item: HorizontalBarItem) => void;
  emptyLabel?: string;
}

const BAR_TONE_CLASSES: Record<NonNullable<HorizontalBarItem['tone']>, string> = {
  teal: 'bg-[#12B8A6]',
  indigo: 'bg-[#7C6CF2]',
  amber: 'bg-[#F5B942]',
  crimson: 'bg-[#F87171]',
  neutral: 'bg-[#64748B]',
};

export function HorizontalComparisonChart({
  items,
  maxValue,
  benchmarkValue,
  benchmarkLabel,
  onSelectItem,
  emptyLabel = 'No records in the active filter slice.',
}: HorizontalComparisonChartProps) {
  if (items.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#8DA0BC]">{emptyLabel}</div>
    );
  }

  const numericVals = items.map((i) => i.value ?? 0);
  const computedMax = Math.max(
    1,
    maxValue ?? Math.max(...numericVals, benchmarkValue ?? 0) * 1.08
  );

  return (
    <div className="space-y-3">
      {benchmarkValue !== undefined && benchmarkLabel && (
        <div className="flex items-center justify-end gap-2 text-[11px] font-mono text-[#8DA0BC]">
          <span className="inline-block h-3 w-px bg-[#CBD5E1]/70" aria-hidden="true" />
          <span>{benchmarkLabel}</span>
        </div>
      )}

      <div className="space-y-2.5">
        {items.map((item) => {
          const pct = item.value === null ? 0 : Math.min(100, Math.max(0, (item.value / computedMax) * 100));
          const benchPct =
            benchmarkValue !== undefined
              ? Math.min(100, Math.max(0, (benchmarkValue / computedMax) * 100))
              : null;
          const toneClass = BAR_TONE_CLASSES[item.tone ?? 'teal'];

          const Wrapper = onSelectItem ? 'button' : 'div';
          return (
            <Wrapper
              key={item.id}
              type={onSelectItem ? 'button' : undefined}
              onClick={onSelectItem ? () => onSelectItem(item) : undefined}
              className={`group block w-full text-left rounded-md px-2.5 py-2 transition-colors ${
                onSelectItem
                  ? 'hover:bg-[#1D2B42]/75 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6]'
                  : ''
              }`}
            >
              <div className="flex items-baseline justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs font-medium text-[#E2E8F0] group-hover:text-[#F1F5F9] truncate block">
                    {item.label}
                  </span>
                  {item.sublabel && (
                    <span className="text-[11px] text-[#7E92AF] truncate block">
                      {item.sublabel}
                    </span>
                  )}
                </div>
                <div className="flex items-baseline gap-2.5 shrink-0 font-mono tabular-nums">
                  {item.secondaryValue && (
                    <span className="text-[11px] text-[#8DA0BC]">{item.secondaryValue}</span>
                  )}
                  <span className="text-xs font-semibold text-[#F1F5F9] min-w-[54px] text-right">
                    {item.formattedValue}
                  </span>
                </div>
              </div>

              <div className="relative mt-1.5 h-2 w-full rounded-sm bg-[#0D1627] overflow-hidden">
                <div
                  className={`h-full rounded-sm transition-all duration-300 ${toneClass}`}
                  style={{ width: `${pct}%` }}
                />
                {benchPct !== null && (
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-0 bottom-0 w-px bg-[#F1F5F9]/60"
                    style={{ left: `${benchPct}%` }}
                  />
                )}
              </div>
            </Wrapper>
          );
        })}
      </div>
    </div>
  );
}

// ============================================================================
// 4. STACKED DISTRIBUTION BAR
// ============================================================================

export interface StackedSegment {
  id: string;
  label: string;
  count: number;
  color: string;
  note?: string;
}

interface StackedDistributionBarProps {
  segments: StackedSegment[];
  totalLabel?: string;
  onSelectSegment?: (segment: StackedSegment) => void;
}

export function StackedDistributionBar({
  segments,
  totalLabel = 'Total',
  onSelectSegment,
}: StackedDistributionBarProps) {
  const total = segments.reduce((sum, s) => sum + s.count, 0);

  if (total === 0) {
    return (
      <div className="rounded-md border border-dashed border-[#94B3DB]/18 bg-[#111B2E]/60 px-5 py-7 text-center">
        <p className="text-xs font-medium text-[#CBD5E1]">No records match the active filter slice</p>
        <p className="mt-1 text-[11px] text-[#7E92AF]">
          {totalLabel}: 0 records. Reset filters or choose a wider date window.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="h-3.5 w-full rounded-sm bg-[#0D1627] overflow-hidden flex">
        {total > 0 &&
          segments.map((seg) => {
            const pct = (seg.count / total) * 100;
            if (pct <= 0) return null;
            return (
              <button
                key={seg.id}
                type="button"
                onClick={() => onSelectSegment?.(seg)}
                title={`${seg.label}: ${seg.count.toLocaleString('en-IN')} (${pct.toFixed(1)}%)`}
                className={`h-full transition-opacity hover:opacity-90 ${
                  onSelectSegment ? 'cursor-pointer' : 'cursor-default'
                }`}
                style={{ width: `${pct}%`, backgroundColor: seg.color }}
                aria-label={`${seg.label}: ${seg.count} (${pct.toFixed(1)}%)`}
              />
            );
          })}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {segments.map((seg) => {
          const pct = total > 0 ? ((seg.count / total) * 100).toFixed(1) : 'N/A';
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => onSelectSegment?.(seg)}
              className={`rounded-md border border-[#94B3DB]/12 bg-[#111B2E] px-3 py-2 text-left transition-colors ${
                onSelectSegment ? 'hover:border-[#94B3DB]/30 hover:bg-[#17243A] cursor-pointer' : 'cursor-default'
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="h-2.5 w-2.5 rounded-[2px] shrink-0"
                  style={{ backgroundColor: seg.color }}
                  aria-hidden="true"
                />
                <span className="text-[11.5px] font-medium text-[#CBD5E1] truncate">{seg.label}</span>
              </div>
              <div className="mt-1 flex items-baseline justify-between gap-2 font-mono tabular-nums">
                <span className="text-sm font-semibold text-[#F1F5F9]">
                  {seg.count.toLocaleString('en-IN')}
                </span>
                <span className="text-[11px] text-[#8DA0BC]">
                  {pct === 'N/A' ? 'N/A' : `${pct}%`}
                </span>
              </div>
              {seg.note && <div className="mt-0.5 text-[10.5px] text-[#7E92AF] truncate">{seg.note}</div>}
            </button>
          );
        })}
      </div>

      <div className="text-[11px] font-mono text-[#7E92AF] tabular-nums">
        {totalLabel}: {total.toLocaleString('en-IN')} records
      </div>
    </div>
  );
}
