import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Info,
  SlidersHorizontal,
} from 'lucide-react';
import {
  computeMarketingSensitivity,
  formatInrCompact,
  formatInrExact,
  type MarketingProfitabilityView,
  type RankedMarketingAction,
} from '../../analytics';
import type { EntityKey } from '../../data';
import type { ModuleId } from '../../types/platform';
import { KpiCard } from '../ui/KpiCard';

interface MarketingOverviewPanelProps {
  view: MarketingProfitabilityView;
  onInspectRecords: (opts: {
    title: string;
    subtitle: string;
    entityKey: EntityKey;
    recordIds: string[];
  }) => void;
  onNavigateWithContext: (
    targetModule: ModuleId,
    context: {
      label: string;
      channel?: string;
      productName?: string;
      colour?: string;
      reason?: string;
    }
  ) => void;
}

const CONFIDENCE_TEXT: Record<string, string> = {
  High: 'text-[#2DD4BF]',
  Medium: 'text-[#F5B942]',
  Low: 'text-[#FCA5A5]',
};

const EVIDENTIAL_TEXT: Record<string, string> = {
  'transcript-derived': 'text-[#93C5FD]',
  synthetic: 'text-[#A8B6CC]',
  estimated: 'text-[#F5B942]',
  modelled: 'text-[#2DD4BF]',
};

export function MarketingOverviewPanel({
  view,
  onInspectRecords,
  onNavigateWithContext,
}: MarketingOverviewPanelProps) {
  const [showDefinitions, setShowDefinitions] = useState(false);
  const [spendMultiplier, setSpendMultiplier] = useState(1.0);
  const [commissionPct, setCommissionPct] = useState(0);
  const [expandedActionId, setExpandedActionId] = useState<string | null>(null);

  const bridge = view.overview.efficiencyVsProfitBridge;
  const sensitivity = useMemo(
    () =>
      computeMarketingSensitivity(bridge, {
        spendScaleMultiplier: spendMultiplier,
        illustrativeMarketplaceCommissionPct: commissionPct,
      }),
    [bridge, spendMultiplier, commissionPct]
  );

  const isSensitivityModified = spendMultiplier !== 1.0 || commissionPct !== 0;

  return (
    <div className="space-y-6">
      {/* KPI Section Header & Governance Toggle */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              Executive Marketing Command Centre (10 Governed KPIs)
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Separates pre-return Gross ROAS from post-refund Return-Adjusted ROAS, attribution gaps, and Customer Returns vs. COD RTO.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowDefinitions((prev) => !prev)}
            aria-expanded={showDefinitions}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#1E2E4A] bg-[#111B2E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#F1F5F9] transition-colors whitespace-nowrap shrink-0"
          >
            <Info className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>{showDefinitions ? 'Hide Formula & Governance Spec' : 'Inspect Formulas & Denominators'}</span>
            {showDefinitions ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        {/* 10 KPIs with generous card width at 1440px (4 cols at xl, 5x2 at 2xl) */}
        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
          {view.overview.kpis.map((kpi) => (
            <KpiCard
              key={kpi.id}
              state="ready"
              label={kpi.label}
              value={kpi.value}
              unitHint={kpi.unitHint}
              comparisonHint={kpi.comparisonHint}
              footnote={kpi.footnote}
              tone={kpi.tone}
              iconName={kpi.iconName}
            />
          ))}
        </div>

        {/* Expandable Governance & Formula Matrix */}
        {showDefinitions && (
          <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] overflow-x-auto">
            <div className="border-b border-[#1E2E4A] px-4 py-2.5 flex items-center justify-between gap-3">
              <span className="text-xs font-semibold text-[#F1F5F9]">
                KPI Formula, Denominator, Grain, Confidence & Evidential Provenance Matrix
              </span>
              <span className="font-mono text-[11px] text-[#7E92AF]">
                {view.overview.kpis[0]?.reportingPeriod}
              </span>
            </div>
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1E2E4A] text-[11px] text-[#7E92AF]">
                  <th className="py-2.5 px-3 font-medium">Metric & Evidential Type</th>
                  <th className="py-2.5 px-3 font-medium">Formula & Grain</th>
                  <th className="py-2.5 px-3 font-medium">Numerator / Denominator</th>
                  <th className="py-2.5 px-3 font-medium">Inclusions & Exclusions</th>
                  <th className="py-2.5 px-3 font-medium text-right">Conf.</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2E4A]/70">
                {view.overview.kpis.map((kpi) => (
                  <tr key={kpi.id} className="hover:bg-[#111B2E]/60">
                    <td className="py-2.5 px-3 align-top">
                      <div className="font-medium text-[#F1F5F9]">{kpi.label}</div>
                      <div className="font-mono text-[11px] mt-0.5 flex items-center gap-1.5">
                        <span className="text-[#CBD5E1] tabular-nums">{kpi.value}</span>
                        <span className="text-[#475569]">·</span>
                        <span className={EVIDENTIAL_TEXT[kpi.evidentialClassification] ?? 'text-[#8DA0BC]'}>
                          {kpi.evidentialClassification}
                        </span>
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top max-w-[260px]">
                      <div className="font-mono text-[11px] text-[#CBD5E1]">{kpi.formula}</div>
                      <div className="text-[11px] text-[#7E92AF] mt-0.5">{kpi.grain}</div>
                    </td>
                    <td className="py-2.5 px-3 align-top max-w-[260px]">
                      <div className="text-[#CBD5E1] font-mono text-[11px]">Num: {kpi.numerator}</div>
                      <div className="text-[#8DA0BC] font-mono text-[11px] mt-0.5">Den: {kpi.denominator}</div>
                    </td>
                    <td className="py-2.5 px-3 align-top max-w-[300px]">
                      <div className="text-[#CBD5E1]">{kpi.inclusionRules}</div>
                      <div className="text-[#F5B942]/90 text-[11px] mt-0.5">Excl: {kpi.exclusions}</div>
                    </td>
                    <td className="py-2.5 px-3 align-top text-right font-mono text-[11px]">
                      <span className={CONFIDENCE_TEXT[kpi.confidence]}>{kpi.confidence}</span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Explicit ROAS vs. Profitability Guardrail Banner */}
      <div className="rounded-lg border border-[#2DD4BF]/25 bg-[#0E1626] px-4 py-3 flex items-start gap-3 text-xs text-[#CBD5E1]">
        <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[#F1F5F9]">Revenue Efficiency vs. Actual Profitability:</strong>{' '}
          Return-Adjusted ROAS (<span className="font-mono text-[#2DD4BF] tabular-nums">{bridge.returnAdjustedRoas.formatted}</span>) equals{' '}
          <span className="font-mono text-[#E2E8F0]">Attributed Retained Revenue ÷ Sample-Aligned Ad Spend</span>. It is strictly a revenue efficiency ratio —{' '}
          <strong className="text-[#F1F5F9]">NOT profit, contribution margin, or net ROI</strong>. The financial bridge below explicitly deducts COGS, forward freight, payment fees, reverse logistics, and QC write-downs once each without double counting, and discloses excluded commissions, GST, and fixed overheads.
        </p>
      </div>

      {/* Two-Column Core: ROAS-to-Contribution Financial Bridge + Assumption Sensitivity & Transcript Benchmarks */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Financial Bridge (7 cols) */}
        <div className="xl:col-span-7 rounded-lg border border-[#1E2E4A] bg-[#0E1626] overflow-hidden">
          <div className="border-b border-[#1E2E4A] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-[#F1F5F9]">
                Attributed Revenue Efficiency → Contribution Bridge
              </h3>
              <p className="text-xs text-[#8DA0BC]">
                Scoped strictly to {bridge.attributedOrderCount.toLocaleString('en-IN')} campaign-attributed orders · Zero double counting
              </p>
            </div>
            <div className="font-mono text-[11px] text-[#7E92AF] tabular-nums">
              Gross {bridge.grossRoas.formatted} → Ret.-Adj. {bridge.returnAdjustedRoas.formatted} → CAM {bridge.modelledContributionAfterMarketingPct.formatted}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1E2E4A] text-[11px] text-[#7E92AF]">
                  <th className="py-2 px-4 font-medium">Bridge Component</th>
                  <th className="py-2 px-3 font-medium">Type</th>
                  <th className="py-2 px-3 font-medium text-right">Amount (INR)</th>
                  <th className="py-2 px-4 font-medium text-right">% Retained</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2E4A]/60">
                {bridge.steps.map((step) => {
                  const isHighlight = step.kind === 'subtotal' || step.kind === 'total';
                  const isExcluded = step.kind === 'excluded';
                  return (
                    <tr
                      key={step.id}
                      className={
                        isHighlight
                          ? 'bg-[#111B2E]/90 font-medium'
                          : isExcluded
                            ? 'bg-[#0B1220]/70'
                            : 'hover:bg-[#111B2E]/40'
                      }
                    >
                      <td className="py-2.5 px-4 align-top">
                        <div className={isHighlight ? 'text-[#F1F5F9]' : isExcluded ? 'text-[#F5B942]' : 'text-[#CBD5E1]'}>
                          {step.label}
                        </div>
                        <div className="text-[11px] text-[#7E92AF] mt-0.5 leading-snug">
                          {step.note}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 align-top font-mono text-[11px] whitespace-nowrap">
                        <span className={EVIDENTIAL_TEXT[step.classification] ?? 'text-[#8DA0BC]'}>
                          {step.classification}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                        {step.amount === null ? (
                          <span className="text-[#F5B942]">Excluded</span>
                        ) : (
                          <span
                            className={
                              step.kind === 'total'
                                ? step.amount >= 0
                                  ? 'text-[#2DD4BF] font-semibold'
                                  : 'text-[#FCA5A5] font-semibold'
                                : step.kind === 'subtotal'
                                  ? 'text-[#2DD4BF]'
                                  : step.amount < 0
                                    ? 'text-[#FCA5A5]'
                                    : 'text-[#F1F5F9]'
                            }
                          >
                            {step.amount < 0
                              ? `−${formatInrExact(Math.abs(step.amount))}`
                              : formatInrExact(step.amount)}
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 align-top text-right font-mono tabular-nums text-[#94A3B8] whitespace-nowrap">
                        {step.pctOfAttributedRetained !== null
                          ? `${step.pctOfAttributedRetained.toFixed(1)}%`
                          : '—'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Column (5 cols): Sensitivity Simulator + Discovery Benchmarks */}
        <div className="xl:col-span-5 space-y-6">
          {/* Financial Assumption Sensitivity */}
          <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 space-y-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-[#F1F5F9] flex items-center gap-1.5">
                  <SlidersHorizontal className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                  <span>Assumption Sensitivity (FIN-ASSUMP-01 &amp; 07)</span>
                </h3>
                <p className="text-xs text-[#8DA0BC] mt-0.5">
                  Test spend scale alignment and unmodelled marketplace commissions without altering baseline metrics.
                </p>
              </div>
              {isSensitivityModified && (
                <button
                  type="button"
                  onClick={() => {
                    setSpendMultiplier(1.0);
                    setCommissionPct(0);
                  }}
                  className="text-xs font-medium text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0"
                >
                  Reset Baseline
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="mkt-spend-scale" className="text-[#CBD5E1]">
                    Sample-Aligned Spend Multiplier (FIN-ASSUMP-01)
                  </label>
                  <span className="font-mono text-[#F1F5F9] tabular-nums">
                    {spendMultiplier.toFixed(2)}× ({formatInrCompact(sensitivity.scenarioAlignedSpend)})
                  </span>
                </div>
                <input
                  id="mkt-spend-scale"
                  type="range"
                  min={0.5}
                  max={1.5}
                  step={0.05}
                  value={spendMultiplier}
                  onChange={(e) => setSpendMultiplier(Number(e.target.value))}
                  className="w-full accent-[#2DD4BF]"
                />
              </div>

              <div>
                <div className="flex items-center justify-between text-xs mb-1">
                  <label htmlFor="mkt-comm-pct" className="text-[#CBD5E1]">
                    Illustrative Marketplace Commission (Amazon + Myntra)
                  </label>
                  <span className="font-mono text-[#F1F5F9] tabular-nums">
                    {commissionPct}% (−{formatInrCompact(sensitivity.illustrativeCommissionCost)})
                  </span>
                </div>
                <input
                  id="mkt-comm-pct"
                  type="range"
                  min={0}
                  max={25}
                  step={1}
                  value={commissionPct}
                  onChange={(e) => setCommissionPct(Number(e.target.value))}
                  className="w-full accent-[#F5B942]"
                />
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1E2E4A] text-xs">
              <div>
                <div className="text-[#7E92AF] text-[11px]">Scenario Ret.-Adj. ROAS</div>
                <div className="font-mono text-sm font-semibold text-[#2DD4BF] tabular-nums mt-0.5">
                  {sensitivity.scenarioReturnAdjustedRoas.formatted}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF] tabular-nums">
                  Base: {sensitivity.baselineReturnAdjustedRoas.formatted}
                </div>
              </div>
              <div>
                <div className="text-[#7E92AF] text-[11px]">Scenario Attributed CAM</div>
                <div
                  className={`font-mono text-sm font-semibold tabular-nums mt-0.5 ${
                    sensitivity.scenarioContributionAfterMarketing >= 0
                      ? 'text-[#F1F5F9]'
                      : 'text-[#FCA5A5]'
                  }`}
                >
                  {formatInrCompact(sensitivity.scenarioContributionAfterMarketing)}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF] tabular-nums">
                  Base: {formatInrCompact(sensitivity.baselineContributionAfterMarketing)}
                </div>
              </div>
              <div>
                <div className="text-[#7E92AF] text-[11px]">Scenario CAM %</div>
                <div className="font-mono text-sm font-semibold text-[#F1F5F9] tabular-nums mt-0.5">
                  {sensitivity.scenarioContributionMarginPct.formatted}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF] tabular-nums">
                  Base: {bridge.modelledContributionAfterMarketingPct.formatted}
                </div>
              </div>
            </div>
          </div>

          {/* Discovery Transcript Context vs. Synthetic Prototype */}
          <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] overflow-hidden">
            <div className="border-b border-[#1E2E4A] px-4 py-3">
              <h3 className="text-sm font-semibold text-[#F1F5F9]">
                Discovery Transcript Facts vs. Synthetic Prototype
              </h3>
              <p className="text-xs text-[#8DA0BC]">
                Preserves strict boundary between transcript statements, operating rules, and synthetic observations.
              </p>
            </div>
            <div className="divide-y divide-[#1E2E4A]/70">
              {view.overview.discoveryBenchmarks.map((bm) => (
                <div key={bm.id} className="px-4 py-3 space-y-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#F1F5F9]">{bm.topic}</span>
                    <span className="font-mono text-[10px] text-[#93C5FD] whitespace-nowrap">
                      {bm.evidentialStatus}
                    </span>
                  </div>
                  <div className="text-[#CBD5E1]">
                    <span className="text-[#7E92AF]">Transcript: </span>
                    {bm.transcriptFact}
                  </div>
                  <div className="text-[#CBD5E1]">
                    <span className="text-[#7E92AF]">Observed: </span>
                    <span className="font-mono text-[11px] text-[#2DD4BF]">{bm.prototypeObserved}</span>
                  </div>
                  <div className="text-[11px] text-[#7E92AF]">{bm.comparabilityNote}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Section 8: Decision Support & Ranked Marketing Action Table */}
      <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] overflow-hidden">
        <div className="border-b border-[#1E2E4A] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">
              Ranked Marketing Decision Support &amp; Action Plan
            </h3>
            <p className="text-xs text-[#8DA0BC]">
              Evidence-backed actions ranked by return &amp; tracking exposure. Zero fabricated savings; never recommends obstructing legitimate customer returns.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#2DD4BF]">
            {view.rankedActions.length} prioritised actions
          </span>
        </div>

        {view.rankedActions.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-[#8DA0BC]">
            No marketing action records match the active filter combination.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#1E2E4A] text-[11px] text-[#7E92AF]">
                  <th className="py-2.5 px-4 font-medium w-14">Rank</th>
                  <th className="py-2.5 px-3 font-medium">Problem Identified &amp; Proposed Action</th>
                  <th className="py-2.5 px-3 font-medium text-right">Exposure</th>
                  <th className="py-2.5 px-3 font-medium">Owner &amp; Validation</th>
                  <th className="py-2.5 px-4 font-medium text-right">Drill-Down</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#1E2E4A]/70">
                {view.rankedActions.map((act: RankedMarketingAction) => {
                  const isOpen = expandedActionId === act.id;
                  return (
                    <React.Fragment key={act.id}>
                      <tr className="hover:bg-[#111B2E]/50">
                        <td className="py-3 px-4 align-top font-mono">
                          <div className="text-sm font-semibold text-[#2DD4BF]">#{act.rank}</div>
                          <div className="text-[10px] text-[#7E92AF]">{act.id}</div>
                        </td>
                        <td className="py-3 px-3 align-top max-w-[440px]">
                          <div className="font-medium text-[#F1F5F9]">{act.problemIdentified}</div>
                          <div className="text-[11px] text-[#8DA0BC] mt-1 leading-relaxed">
                            {act.supportingEvidence}
                          </div>
                          <div className="text-[11px] text-[#2DD4BF] mt-1.5 leading-relaxed">
                            Action: {act.proposedAction}
                          </div>
                        </td>
                        <td className="py-3 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="text-[#F5B942] font-medium">
                            {formatInrCompact(act.returnExposure)} ret. exp.
                          </div>
                          <div className="text-[11px] text-[#CBD5E1] mt-0.5">
                            {formatInrCompact(act.retainedRevenueExposure)} retained
                          </div>
                          <div className="text-[11px] text-[#7E92AF] mt-0.5">
                            {act.affectedOrders.toLocaleString('en-IN')} orders
                          </div>
                        </td>
                        <td className="py-3 px-3 align-top max-w-[230px]">
                          <div className="text-[#F1F5F9] font-medium">{act.suggestedOwner}</div>
                          <div className="font-mono text-[11px] mt-0.5">
                            <span className={CONFIDENCE_TEXT[act.confidence]}>
                              {act.confidence} Conf.
                            </span>
                            <span className="text-[#475569]"> · </span>
                            <span className="text-[#94A3B8]">
                              {act.controlledValidationRequired ? 'Controlled test req.' : 'QA audit'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setExpandedActionId(isOpen ? null : act.id)}
                            aria-expanded={isOpen}
                            className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-[#93C5FD] hover:text-[#F1F5F9]"
                          >
                            <span>{isOpen ? 'Hide Success Criteria' : 'Success Metric & Validation'}</span>
                            {isOpen ? (
                              <ChevronUp className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ChevronDown className="h-3 w-3" aria-hidden="true" />
                            )}
                          </button>
                        </td>
                        <td className="py-3 px-4 align-top text-right whitespace-nowrap">
                          <div className="flex flex-col items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onNavigateWithContext(act.targetModule, act.handoffContext)
                              }
                              className="inline-flex items-center gap-1 rounded border border-[#1E2E4A] bg-[#111B2E] px-2.5 py-1 text-[11px] font-medium text-[#2DD4BF] hover:border-[#2DD4BF]/60 transition-colors"
                            >
                              <span>{act.targetModuleLabel}</span>
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                            {act.linkedRecordIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectRecords({
                                    title: `${act.id} — Supporting Records`,
                                    subtitle: `${act.affectedOrders} affected orders in active window`,
                                    entityKey: act.linkedEntity,
                                    recordIds: act.linkedRecordIds,
                                  })
                                }
                                className="font-mono text-[11px] text-[#94A3B8] hover:text-[#F1F5F9] underline underline-offset-2"
                              >
                                Evidence ({act.linkedRecordIds.length})
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-[#0B1220]/90">
                          <td colSpan={5} className="px-4 py-3 text-xs">
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
                              <div>
                                <div className="text-[11px] text-[#7E92AF]">Success Metric</div>
                                <div className="text-[#CBD5E1] mt-0.5">{act.successMetric}</div>
                              </div>
                              <div>
                                <div className="text-[11px] text-[#7E92AF]">Measurement Period</div>
                                <div className="text-[#CBD5E1] mt-0.5 font-mono text-[11px]">
                                  {act.measurementPeriod}
                                </div>
                              </div>
                              <div>
                                <div className="text-[11px] text-[#7E92AF]">
                                  Controlled Validation ({act.controlledValidationRequired ? 'Required' : 'Not Required'})
                                </div>
                                <div className="text-[#CBD5E1] mt-0.5">{act.validationNote}</div>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
