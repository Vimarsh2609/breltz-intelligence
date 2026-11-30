import React, { useMemo, useState } from 'react';
import { AlertTriangle, RotateCcw, Sliders } from 'lucide-react';
import {
  computeContributionSensitivity,
  formatInrCompact,
  formatInrExact,
  safePercent,
  type ChannelSummaryRow,
  type ContributionMarginBridge,
  type ContributionSensitivityInput,
  type ReturnMetrics,
} from '../../analytics';

interface SensitivityAnalysisPanelProps {
  contribution: ContributionMarginBridge;
  returns: ReturnMetrics;
  channels: ChannelSummaryRow[];
  windowLabel: string;
  onSaveSnapshot?: (name: string, input: ContributionSensitivityInput) => void;
}

const BASELINE_INPUT: ContributionSensitivityInput = {
  gradeBWriteDownPct: 40,
  marketingScaleMultiplier: 1.0,
  illustrativeMarketplaceCommissionPct: 0,
};

const PRESETS: { id: string; label: string; input: ContributionSensitivityInput }[] = [
  {
    id: 'baseline',
    label: 'Baseline Modelled',
    input: BASELINE_INPUT,
  },
  {
    id: 'marketplace-15',
    label: 'Conservative Marketplace (15% Comm.)',
    input: {
      gradeBWriteDownPct: 40,
      marketingScaleMultiplier: 1.0,
      illustrativeMarketplaceCommissionPct: 15,
    },
  },
  {
    id: 'high-grade-b',
    label: 'High Grade-B Impairment (75%)',
    input: {
      gradeBWriteDownPct: 75,
      marketingScaleMultiplier: 1.0,
      illustrativeMarketplaceCommissionPct: 0,
    },
  },
  {
    id: 'stress',
    label: 'Combined Margin Stress',
    input: {
      gradeBWriteDownPct: 70,
      marketingScaleMultiplier: 1.2,
      illustrativeMarketplaceCommissionPct: 15,
    },
  },
];

export function SensitivityAnalysisPanel({
  contribution,
  returns,
  channels,
  windowLabel,
  onSaveSnapshot,
}: SensitivityAnalysisPanelProps) {
  const [input, setInput] = useState<ContributionSensitivityInput>(BASELINE_INPUT);
  const [snapshotName, setSnapshotName] = useState('');

  const result = useMemo(
    () => computeContributionSensitivity(contribution, returns, channels, input),
    [contribution, returns, channels, input]
  );

  const isModified =
    input.gradeBWriteDownPct !== BASELINE_INPUT.gradeBWriteDownPct ||
    Math.abs(input.marketingScaleMultiplier - BASELINE_INPUT.marketingScaleMultiplier) > 0.001 ||
    input.illustrativeMarketplaceCommissionPct !==
      BASELINE_INPUT.illustrativeMarketplaceCommissionPct;

  const gradeBWriteDownDelta = result.scenarioGradeBWriteDown - result.baselineGradeBWriteDown;
  const marketingSpendDelta = result.scenarioMarketingSpend - result.baselineMarketingSpend;
  const scenarioCbmPct = safePercent(
    result.scenarioContributionBeforeMarketing,
    contribution.retainedRevenue,
    1
  );

  const formatSignedINR = (val: number) => {
    if (val === 0) return '₹0';
    return val > 0 ? `+${formatInrExact(val)}` : `−${formatInrExact(Math.abs(val))}`;
  };

  const formatSignedPP = (val: number | null) => {
    if (val === null) return 'N/A';
    if (val === 0) return '0.0 pp';
    return `${val > 0 ? '+' : '−'}${Math.abs(val).toFixed(1)} pp`;
  };

  const formatPct = (val: number | null) => (val === null ? 'N/A' : `${val.toFixed(1)}%`);

  return (
    <section
      aria-labelledby="sensitivity-lab-heading"
      className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#94B3DB]/14 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <Sliders className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
            <h3
              id="sensitivity-lab-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9]"
            >
              Modelled Contribution Margin Sensitivity Lab
            </h3>
          </div>
          <p className="mt-1 text-xs text-[#94A3B8] max-w-3xl">
            Stress-test how unverified financial assumptions (Grade-B impairment, marketing sample
            scale, and excluded Amazon/Myntra marketplace commissions) move modelled contribution
            margin across <span className="font-mono text-[#CBD5E1]">{windowLabel}</span>.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {onSaveSnapshot && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onSaveSnapshot(snapshotName, input);
                setSnapshotName('');
              }}
              className="flex items-center gap-2"
            >
              <label htmlFor="sensitivity-snapshot-name" className="sr-only">
                Scenario snapshot name
              </label>
              <input
                id="sensitivity-snapshot-name"
                type="text"
                value={snapshotName}
                onChange={(e) => setSnapshotName(e.target.value)}
                placeholder="Scenario name (optional)"
                className="w-44 rounded-md border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1.5 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#12B8A6]/55 focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-md border border-[#12B8A6]/45 bg-[#12B8A6]/14 px-3 py-1.5 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/22 transition-colors cursor-pointer"
              >
                Save Snapshot
              </button>
            </form>
          )}
          <button
            type="button"
            onClick={() => setInput(BASELINE_INPUT)}
            disabled={!isModified}
            className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
              isModified
                ? 'border-[#94B3DB]/30 bg-[#111B2E] text-[#E2E8F0] hover:border-[#12B8A6]/45 hover:text-[#5EEAD4] cursor-pointer'
                : 'border-[#94B3DB]/12 bg-[#111B2E]/50 text-[#64748B] cursor-not-allowed'
            }`}
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Reset to Baseline</span>
          </button>
        </div>
      </div>

      {/* Explicit Illustrative Scope Banner */}
      <div
        role="note"
        className="flex items-start gap-2.5 rounded-md border border-[#F5B942]/30 bg-[#F5B942]/8 px-3.5 py-2.5 text-xs text-[#FDE68A]"
      >
        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5B942]" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="font-semibold">Illustrative Synthetic Sensitivity Analysis:</strong>{' '}
          Adjusting these sliders runs a pure in-memory sensitivity model over the synthetic
          dataset. It does not alter underlying records, and outputs are NOT audited Breltz
          financial statements.
        </p>
      </div>

      {/* Quick Presets */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[11px] font-medium uppercase tracking-[0.05em] text-[#8DA0BC] mr-1">
          Scenarios:
        </span>
        {PRESETS.map((preset) => {
          const active =
            preset.input.gradeBWriteDownPct === input.gradeBWriteDownPct &&
            Math.abs(preset.input.marketingScaleMultiplier - input.marketingScaleMultiplier) <
              0.001 &&
            preset.input.illustrativeMarketplaceCommissionPct ===
              input.illustrativeMarketplaceCommissionPct;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => setInput(preset.input)}
              className={`rounded-md border px-2.5 py-1.5 text-[11.5px] font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#12B8A6]/45 bg-[#12B8A6]/14 text-[#5EEAD4]'
                  : 'border-[#94B3DB]/18 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9] hover:border-[#94B3DB]/35'
              }`}
            >
              {preset.label}
            </button>
          );
        })}
      </div>

      {/* Sliders + Outputs Grid */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Controls */}
        <div className="lg:col-span-5 space-y-4 rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-4">
          {/* Control 1: Grade B Write-Down */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="sens-grade-b" className="text-xs font-medium text-[#E2E8F0]">
                Grade-B COGS Write-Down (FIN-ASSUMP-03)
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#2DD4BF]">
                {input.gradeBWriteDownPct}%
              </span>
            </div>
            <input
              id="sens-grade-b"
              type="range"
              min={0}
              max={100}
              step={5}
              value={input.gradeBWriteDownPct}
              onChange={(e) =>
                setInput((prev) => ({ ...prev, gradeBWriteDownPct: Number(e.target.value) }))
              }
              className="w-full accent-[#12B8A6] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10.5px] text-[#7E92AF]">
              <span>0% (Full restock)</span>
              <span>Baseline: 40%</span>
              <span>100% (Full write-off)</span>
            </div>
          </div>

          {/* Control 2: Marketing Sample Scale Multiplier */}
          <div className="space-y-1.5 border-t border-[#94B3DB]/12 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="sens-mkt-scale" className="text-xs font-medium text-[#E2E8F0]">
                Marketing Spend Scale Multiplier (FIN-ASSUMP-01)
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#2DD4BF]">
                {input.marketingScaleMultiplier.toFixed(2)}×
              </span>
            </div>
            <input
              id="sens-mkt-scale"
              type="range"
              min={0.5}
              max={1.5}
              step={0.05}
              value={input.marketingScaleMultiplier}
              onChange={(e) =>
                setInput((prev) => ({
                  ...prev,
                  marketingScaleMultiplier: Number(e.target.value),
                }))
              }
              className="w-full accent-[#12B8A6] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10.5px] text-[#7E92AF]">
              <span>0.50×</span>
              <span>Baseline: 1.00×</span>
              <span>1.50×</span>
            </div>
          </div>

          {/* Control 3: Marketplace Commission */}
          <div className="space-y-1.5 border-t border-[#94B3DB]/12 pt-3.5">
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="sens-mp-comm" className="text-xs font-medium text-[#E2E8F0]">
                Illustrative Marketplace Commission (FIN-ASSUMP-07)
              </label>
              <span className="font-mono text-xs font-semibold tabular-nums text-[#F5B942]">
                {input.illustrativeMarketplaceCommissionPct}%
              </span>
            </div>
            <input
              id="sens-mp-comm"
              type="range"
              min={0}
              max={25}
              step={1}
              value={input.illustrativeMarketplaceCommissionPct}
              onChange={(e) =>
                setInput((prev) => ({
                  ...prev,
                  illustrativeMarketplaceCommissionPct: Number(e.target.value),
                }))
              }
              className="w-full accent-[#F5B942] cursor-pointer"
            />
            <div className="flex justify-between font-mono text-[10.5px] text-[#7E92AF]">
              <span>0% (Excluded)</span>
              <span>Amazon + Myntra Retained Rev</span>
              <span>25%</span>
            </div>
          </div>
        </div>

        {/* Live Scenario Impact Readout */}
        <div className="lg:col-span-7 flex flex-col justify-between gap-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
              <div className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                Baseline Margin After Mkt
              </div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums text-[#F1F5F9]">
                {formatPct(result.baselineMarginPct)}
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums text-[#8DA0BC]">
                {formatInrCompact(result.baselineContributionAfterMarketing)}
              </div>
            </div>

            <div className="rounded-md border border-[#12B8A6]/30 bg-[#111B2E] p-3.5">
              <div className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                Scenario Margin After Mkt
              </div>
              <div className="mt-1 font-display text-xl font-semibold tabular-nums text-[#2DD4BF]">
                {formatPct(result.scenarioMarginPct)}
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums text-[#CBD5E1]">
                {formatInrCompact(result.scenarioContributionAfterMarketing)}
              </div>
            </div>

            <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
              <div className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                Margin &amp; Rupee Delta
              </div>
              <div
                className={`mt-1 font-display text-xl font-semibold tabular-nums ${
                  result.marginDeltaPctPts === null || result.marginDeltaPctPts === 0
                    ? 'text-[#CBD5E1]'
                    : result.marginDeltaPctPts > 0
                      ? 'text-[#2DD4BF]'
                      : 'text-[#FCA5A5]'
                }`}
              >
                {formatSignedPP(result.marginDeltaPctPts)}
              </div>
              <div className="mt-1 font-mono text-[11px] tabular-nums text-[#94A3B8]">
                {formatSignedINR(result.rupeeDeltaAfterMarketing)}
                {result.marginDeltaBps !== null ? ` (${result.marginDeltaBps >= 0 ? '+' : ''}${result.marginDeltaBps} bps)` : ''}
              </div>
            </div>
          </div>

          {/* Itemized Scenario Cost Deltas */}
          <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-4">
            <div className="text-[11px] font-semibold uppercase tracking-[0.05em] text-[#8DA0BC] mb-2.5">
              Itemized Scenario Cost Impact vs. Baseline
            </div>
            <dl className="divide-y divide-[#94B3DB]/10 text-xs">
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-[#CBD5E1]">
                  Grade-B Inventory Write-Down Delta
                  <span className="ml-1.5 text-[11px] text-[#7E92AF]">
                    (Baseline 40% → {input.gradeBWriteDownPct}%)
                  </span>
                </dt>
                <dd className="font-mono tabular-nums text-[#E2E8F0]">
                  {formatSignedINR(gradeBWriteDownDelta)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-[#CBD5E1]">
                  Sample-Aligned Marketing Spend Delta
                  <span className="ml-1.5 text-[11px] text-[#7E92AF]">
                    (1.00× → {input.marketingScaleMultiplier.toFixed(2)}×)
                  </span>
                </dt>
                <dd className="font-mono tabular-nums text-[#E2E8F0]">
                  {formatSignedINR(marketingSpendDelta)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 py-2">
                <dt className="text-[#CBD5E1]">
                  Illustrative Marketplace Commissions
                  <span className="ml-1.5 text-[11px] text-[#7E92AF]">
                    ({input.illustrativeMarketplaceCommissionPct}% ×{' '}
                    {formatInrCompact(result.marketplaceRetainedRevenueBase)} Amazon+Myntra retained
                    rev)
                  </span>
                </dt>
                <dd className="font-mono tabular-nums text-[#F5B942]">
                  {formatSignedINR(result.illustrativeMarketplaceCommissionCost)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-4 pt-2.5 font-medium">
                <dt className="text-[#F1F5F9]">Scenario Contribution Before Marketing</dt>
                <dd className="font-mono tabular-nums text-[#2DD4BF]">
                  {formatInrCompact(result.scenarioContributionBeforeMarketing)} (
                  {scenarioCbmPct.formatted})
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </div>
    </section>
  );
}
