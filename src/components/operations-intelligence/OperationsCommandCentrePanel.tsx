import React, { useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronUp,
  Layers,
  ShieldCheck,
  Truck,
} from 'lucide-react';
import {
  formatInrCompact,
  type OperationsIntelligenceView,
  type ReverseLifecycleStage,
} from '../../analytics';
import { KpiCard } from '../ui/KpiCard';

interface OperationsCommandCentrePanelProps {
  view: OperationsIntelligenceView;
  onJumpToTrackerStage: (stage: ReverseLifecycleStage) => void;
  onJumpToTab: (tab: 'tracker' | 'qc' | 'inventory' | 'financial' | 'ledger') => void;
}

export function OperationsCommandCentrePanel({
  view,
  onJumpToTrackerStage,
  onJumpToTab,
}: OperationsCommandCentrePanelProps) {
  const [showKpiGovernance, setShowKpiGovernance] = useState(false);
  const { kpis, customerVsRtoSplit, lifecycleStageCounts, discoveryContextCards } =
    view.commandCentre;

  const maxStageRecords = Math.max(1, ...lifecycleStageCounts.map((s) => s.totalRecords));

  return (
    <div className="space-y-6">
      {/* 16 Governed Command Centre KPIs */}
      <section aria-labelledby="ops-kpis-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="ops-kpis-heading"
              className="font-display text-[15px] font-semibold text-[#F1F5F9]"
            >
              Operations Command Centre — 16 Governed Reverse Logistics &amp; QC KPIs
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Derived strictly from the active filtered population. Customer-Initiated Returns and
              Courier RTO are isolated everywhere; uninspected items never enter QC grade pass/fail
              denominators.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowKpiGovernance((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3DB]/20 bg-[#111B2E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#F1F5F9] cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>
              {showKpiGovernance
                ? 'Hide KPI Formula & Denominator Audit'
                : 'Inspect KPI Formulas & Denominators (16)'}
            </span>
            {showKpiGovernance ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {kpis.map((kpi) => (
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

        {/* Collapsible 16-KPI Governance Specification Table */}
        {showKpiGovernance && (
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] overflow-hidden">
            <div className="border-b border-[#94B3DB]/14 px-4 py-3 flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-[#F1F5F9]">
                Operations KPI Governance Ledger (Numerator, Denominator, Formula, Grain, Window &amp; Exclusions)
              </span>
              <span className="font-mono text-[11px] text-[#8DA0BC]">{kpis.length} KPIs</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#94B3DB]/14 bg-[#0D1525] text-[#8DA0BC]">
                    <th className="px-3.5 py-2.5 font-medium whitespace-nowrap">KPI</th>
                    <th className="px-3.5 py-2.5 font-medium whitespace-nowrap">Value</th>
                    <th className="px-3.5 py-2.5 font-medium whitespace-nowrap">Grain &amp; Window</th>
                    <th className="px-3.5 py-2.5 font-medium">Numerator / Denominator</th>
                    <th className="px-3.5 py-2.5 font-medium">Formula &amp; Exclusions</th>
                    <th className="px-3.5 py-2.5 font-medium whitespace-nowrap">Confidence</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94B3DB]/10">
                  {kpis.map((kpi) => (
                    <tr key={kpi.id} className="hover:bg-[#17243A]/60">
                      <td className="px-3.5 py-2.5 align-top">
                        <div className="font-medium text-[#F1F5F9]">{kpi.label}</div>
                        <div className="font-mono text-[10.5px] text-[#7E92AF]">
                          {kpi.id} · {kpi.evidentialClassification}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-top font-mono font-semibold text-[#2DD4BF] whitespace-nowrap tabular-nums">
                        {kpi.value}
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-[#CBD5E1] whitespace-nowrap">
                        <div>{kpi.grain}</div>
                        <div className="font-mono text-[10.5px] text-[#7E92AF]">
                          {kpi.reportingWindow}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-[#CBD5E1] max-w-xs">
                        <div>
                          <span className="text-[#8DA0BC]">Num:</span> {kpi.numerator}
                        </div>
                        <div className="mt-0.5">
                          <span className="text-[#8DA0BC]">Den:</span> {kpi.denominator}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-[#A8B6CC] max-w-md">
                        <div className="font-mono text-[11px] text-[#E2E8F0]">{kpi.formula}</div>
                        <div className="mt-1 text-[11px] text-[#8DA0BC]">
                          <strong className="text-[#CBD5E1]">Excludes:</strong> {kpi.exclusions}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-top whitespace-nowrap font-mono text-[11px] text-[#2DD4BF]">
                        {kpi.confidence}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Strict Separation: Customer-Initiated Returns vs. Courier RTO */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Truck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
              Strict Population Separation: Customer-Initiated Returns vs. Courier COD RTO
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#8DA0BC]">
            Never merged in return rates or refund totals
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-md border border-[#EF4444]/28 bg-[#111B2E] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#FCA5A5]">
                Customer-Initiated Returns (Post-Delivery)
              </span>
              <span className="font-mono text-xs text-[#F1F5F9] tabular-nums">
                {customerVsRtoSplit.customerReturnLines} lines · {customerVsRtoSplit.customerReturnOrders} orders
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs pt-1">
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Returned Units</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                  {customerVsRtoSplit.customerReturnUnits}
                </div>
              </div>
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Blocked Units</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#F5B942] tabular-nums">
                  {customerVsRtoSplit.customerBlockedUnits}
                </div>
              </div>
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Reverse Cost</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#FCA5A5] tabular-nums">
                  {formatInrCompact(customerVsRtoSplit.customerReverseCost)}
                </div>
              </div>
            </div>
          </div>

          <div className="rounded-md border border-[#F5B942]/30 bg-[#111B2E] p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold uppercase tracking-wider text-[#F5B942]">
                Courier COD RTO (Undelivered Pre-Handover)
              </span>
              <span className="font-mono text-xs text-[#F1F5F9] tabular-nums">
                {customerVsRtoSplit.rtoLines} lines · {customerVsRtoSplit.rtoOrders} orders
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs pt-1">
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">RTO Units</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#F1F5F9] tabular-nums">
                  {customerVsRtoSplit.rtoUnits}
                </div>
              </div>
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Blocked Units</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#F5B942] tabular-nums">
                  {customerVsRtoSplit.rtoBlockedUnits}
                </div>
              </div>
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10.5px] text-[#8DA0BC]">Reverse Cost</div>
                <div className="mt-0.5 font-mono text-base font-semibold text-[#F5B942] tabular-nums">
                  {formatInrCompact(customerVsRtoSplit.rtoReverseCost)}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 9-Stage End-to-End Reverse Lifecycle Pipeline */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
              9-Stage End-to-End Reverse Logistics Lifecycle (Click Stage to Filter Tracker)
            </h3>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() => onJumpToTab('qc')}
              className="rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2.5 py-1 text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] cursor-pointer"
            >
              Warehouse QC →
            </button>
            <button
              type="button"
              onClick={() => onJumpToTab('inventory')}
              className="rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2.5 py-1 text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] cursor-pointer"
            >
              Inventory Recovery →
            </button>
          </div>
        </div>

        <div className="space-y-2.5">
          {lifecycleStageCounts.map((s) => {
            const widthPct =
              s.totalRecords > 0
                ? Math.max(4, Math.round((s.totalRecords / maxStageRecords) * 100))
                : 0;
            const custPct =
              s.totalRecords > 0
                ? Math.round((s.customerReturnRecords / s.totalRecords) * 100)
                : 0;
            return (
              <button
                key={s.stage}
                type="button"
                onClick={() => onJumpToTrackerStage(s.stage)}
                className="w-full rounded-md border border-[#94B3DB]/12 bg-[#111B2E] px-3.5 py-2.5 text-left transition-colors hover:border-[#2DD4BF]/40 hover:bg-[#142035] cursor-pointer"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[#F1F5F9]">{s.stage}</span>
                  <span className="font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                    <strong className="text-[#F1F5F9]">{s.totalRecords}</strong> records ({s.units}{' '}
                    units) ·{' '}
                    <span className="text-[#FCA5A5]">{s.customerReturnRecords} Cust Return</span> ·{' '}
                    <span className="text-[#F5B942]">{s.rtoRecords} COD RTO</span>
                  </span>
                </div>
                <div className="mt-1.5 h-2 w-full rounded bg-[#0E1626] overflow-hidden">
                  {widthPct > 0 && (
                    <div className="h-full flex" style={{ width: `${widthPct}%` }}>
                      <div
                        className="h-full bg-[#2DD4BF]"
                        style={{ width: `${custPct}%` }}
                        title="Customer-Initiated Returns"
                      />
                      <div
                        className="h-full bg-[#F5B942]"
                        style={{ width: `${100 - custPct}%` }}
                        title="Courier RTO"
                      />
                    </div>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Discovery Transcript Benchmarks vs Current Synthetic Window */}
      <section className="space-y-3">
        <div>
          <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
            Discovery Transcript Operations Context vs. Synthetic Window Measurements
          </h3>
          <p className="text-xs text-[#8DA0BC]">
            Qualitative transcript notes from Farhan&apos;s operations review are explicitly kept
            separate from synthetic v2.1.0 calculations.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {discoveryContextCards.map((card) => (
            <div
              key={card.id}
              className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-4 space-y-2.5"
            >
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-[#F1F5F9]">{card.title}</h4>
                <span className="font-mono text-[10.5px] text-[#7E92AF]">{card.id}</span>
              </div>
              <div className="rounded border border-[#F5B942]/22 bg-[#111B2E] px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#F5B942] mb-1">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Discovery Transcript Fact (Non-KPI Context)
                </div>
                <p className="text-[#A8B6CC] leading-relaxed">{card.transcriptFact}</p>
              </div>
              <div className="rounded border border-[#12B8A6]/24 bg-[#111B2E] px-3 py-2 text-xs">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF] mb-1">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Active Synthetic Window Observation
                </div>
                <p className="text-[#CBD5E1] leading-relaxed">{card.syntheticWindowMeasurement}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
