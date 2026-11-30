import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Database,
  Layers,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type { CustomerSaveCentreView, GovernedSaveKpi } from '../../analytics';
import { KpiCard } from '../ui/KpiCard';

interface CustomerSaveOverviewPanelProps {
  view: CustomerSaveCentreView;
  onOpenQueueFilter: (preset: 'critical-high' | 'unlinked' | 'all') => void;
  onOpenTab: (tab: 'queue' | 'issues' | 'workspace' | 'outcomes') => void;
}

const EVIDENCE_LABEL: Record<GovernedSaveKpi['evidentialClassification'], string> = {
  synthetic: 'Synthetic',
  modelled: 'Modelled',
  estimated: 'Estimated',
  'transcript-derived': 'Transcript Ref',
};

export function CustomerSaveOverviewPanel({
  view,
  onOpenQueueFilter,
  onOpenTab,
}: CustomerSaveOverviewPanelProps) {
  const [showFormulaTable, setShowFormulaTable] = useState(false);

  const { kpis, separationSummary, discoveryContextNotes } = view.overview;
  const criticalCount = view.cases.filter((c) => c.risk.category === 'Critical').length;
  const highCount = view.cases.filter((c) => c.risk.category === 'High').length;
  const explicitReturnIntentCount = view.cases.filter((c) => c.risk.isExplicitReturnRequest).length;
  const pdpOrAdMismatchCases = view.cases.filter(
    (c) => c.hasProductContentDiscrepancy || c.hasCreativeSpecMismatch
  ).length;

  return (
    <div className="space-y-6">
      {/* 10 Governed Save Centre KPIs */}
      <section aria-labelledby="save-kpis-heading" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2
              id="save-kpis-heading"
              className="font-display text-[15px] font-semibold text-[#F1F5F9]"
            >
              Governed Customer Save Centre KPIs
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Every rate exposes explicit numerator, denominator, entity grain, reporting period,
              confidence, and exclusions. No retention credit is claimed merely because an order has
              not returned yet.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowFormulaTable((prev) => !prev)}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3DB]/20 bg-[#111B2E] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] transition-colors hover:border-[#2DD4BF]/40 hover:text-[#F1F5F9] cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>{showFormulaTable ? 'Hide Formula & Denominator Audit' : 'Inspect Formulas & Denominators'}</span>
            {showFormulaTable ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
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

        {/* Collapsible Governed Formula / Numerator / Denominator Ledger */}
        {showFormulaTable && (
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] overflow-hidden">
            <div className="border-b border-[#94B3DB]/14 px-4 py-3 flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-[#F1F5F9]">
                KPI Governance Specification (Numerators, Denominators, Grain &amp; Exclusions)
              </div>
              <span className="font-mono text-[11px] text-[#8DA0BC]">
                {kpis.length} governed definitions
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead>
                  <tr className="border-b border-[#94B3DB]/14 bg-[#0D1525] text-[#8DA0BC]">
                    <th className="px-3.5 py-2.5 font-medium whitespace-nowrap">Metric</th>
                    <th className="px-3.5 py-2.5 font-medium whitespace-nowrap">Value</th>
                    <th className="px-3.5 py-2.5 font-medium whitespace-nowrap">Grain</th>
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
                          {kpi.id} · {EVIDENCE_LABEL[kpi.evidentialClassification]}
                        </div>
                      </td>
                      <td className="px-3.5 py-2.5 align-top font-mono font-semibold text-[#2DD4BF] whitespace-nowrap tabular-nums">
                        {kpi.value}
                      </td>
                      <td className="px-3.5 py-2.5 align-top text-[#CBD5E1] whitespace-nowrap">
                        <div>{kpi.grain}</div>
                        <div className="font-mono text-[10.5px] text-[#7E92AF]">
                          {kpi.reportingPeriod}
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
                      <td className="px-3.5 py-2.5 align-top whitespace-nowrap">
                        <span
                          className={`font-mono text-[11px] font-medium ${
                            kpi.confidence === 'High'
                              ? 'text-[#2DD4BF]'
                              : kpi.confidence === 'Medium'
                                ? 'text-[#F5B942]'
                                : 'text-[#FCA5A5]'
                          }`}
                        >
                          {kpi.confidence}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </section>

      {/* Explicit 5-Bucket Entity & Metric Separation Panel */}
      <section
        aria-labelledby="separation-panel-heading"
        className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <h2
                id="separation-panel-heading"
                className="font-display text-[15px] font-semibold text-[#F1F5F9]"
              >
                Strict 5-Bucket Operational Separation (Zero Conflation Across Grains)
              </h2>
            </div>
            <p className="mt-1 text-xs text-[#A8B6CC]">
              Actual returns, pre-return risk signals, support tickets, prototype interventions, and
              observed retained orders are reported in separate buckets. A customer is never counted
              as saved simply because they have not returned yet.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#8DA0BC]">
            5 distinct grains · COD RTO excluded from returns
          </span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {/* Bucket 1 */}
          <div className="rounded-md border border-[#EF4444]/25 bg-[#111B2E] p-3.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#FCA5A5]">
                1 · Actual Customer Returns
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#F1F5F9] tabular-nums">
                {separationSummary.actualCustomerReturnedOrders.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#8DA0BC]">Distinct orders returned in window</div>
            </div>
            <div className="mt-3 border-t border-[#94B3DB]/12 pt-2 text-[11px] text-[#A8B6CC]">
              <span className="font-mono text-[#F5B942]">
                {separationSummary.actualCodRtoOrdersExcluded.toLocaleString('en-IN')} COD RTO
              </span>{' '}
              strictly excluded (logistics non-delivery, not CX failure).
            </div>
          </div>

          {/* Bucket 2 */}
          <div className="rounded-md border border-[#F5B942]/28 bg-[#111B2E] p-3.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#F5B942]">
                2 · Potential Return-Risk Signals
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#F1F5F9] tabular-nums">
                {separationSummary.potentialReturnRiskCustomers.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#8DA0BC]">Unique Critical / High-risk customers</div>
            </div>
            <div className="mt-3 border-t border-[#94B3DB]/12 pt-2 text-[11px] text-[#A8B6CC]">
              {criticalCount} Critical · {highCount} High cases ({explicitReturnIntentCount} with
              explicit return intent).
            </div>
          </div>

          {/* Bucket 3 */}
          <div className="rounded-md border border-[#818CF8]/28 bg-[#111B2E] p-3.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#A5B4FC]">
                3 · Support Cases (Deduplicated)
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#F1F5F9] tabular-nums">
                {separationSummary.activeSupportCases.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#8DA0BC]">Order-level + unlinked CX cases</div>
            </div>
            <div className="mt-3 border-t border-[#94B3DB]/12 pt-2 text-[11px] text-[#A8B6CC]">
              <span className="font-mono text-[#F5B942]">
                {separationSummary.unlinkedOrderTickets}
              </span>{' '}
              missing order IDs preserved unlinked ·{' '}
              <span className="font-mono text-[#CBD5E1]">
                {separationSummary.duplicateOrderTicketsDeduplicated}
              </span>{' '}
              multi-ticket duplicates consolidated.
            </div>
          </div>

          {/* Bucket 4 */}
          <div className="rounded-md border border-[#2DD4BF]/25 bg-[#111B2E] p-3.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#5EEAD4]">
                4 · Completed Interventions
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#F1F5F9] tabular-nums">
                {separationSummary.completedInterventions.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#8DA0BC]">Cases with logged assistance or resolution</div>
            </div>
            <div className="mt-3 border-t border-[#94B3DB]/12 pt-2 text-[11px] text-[#A8B6CC]">
              Tracks guidance, exchange, courier escalation, or clean return facilitation separately.
            </div>
          </div>

          {/* Bucket 5 */}
          <div className="rounded-md border border-[#12B8A6]/35 bg-[#111B2E] p-3.5 flex flex-col justify-between">
            <div>
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#2DD4BF]">
                5 · Retained After Assistance
              </div>
              <div className="mt-1.5 font-mono text-2xl font-semibold text-[#F1F5F9] tabular-nums">
                {separationSummary.verifiedRetainedOrdersAfterIntervention.toLocaleString('en-IN')}
              </div>
              <div className="text-[11px] text-[#8DA0BC]">
                Delivered + assistance accepted + no return
              </div>
            </div>
            <div className="mt-3 border-t border-[#94B3DB]/12 pt-2 text-[11px] text-[#A8B6CC]">
              <strong className="text-[#CBD5E1]">Observed association only</strong> — not causal
              proof of save lift.
            </div>
          </div>
        </div>
      </section>

      {/* Immediate Triage Shortcuts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <button
          type="button"
          onClick={() => onOpenQueueFilter('critical-high')}
          className="group rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 text-left transition-colors hover:border-[#2DD4BF]/40 hover:bg-[#1B2A44] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
              <ShieldAlert className="h-4 w-4 text-[#FCA5A5]" aria-hidden="true" />
              High-Risk &amp; Critical Triage Queue
            </span>
            <ArrowRight
              className="h-4 w-4 text-[#7E92AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2DD4BF]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-1.5 text-xs text-[#A8B6CC] leading-relaxed">
            <strong className="font-mono text-[#F1F5F9]">{criticalCount + highCount}</strong>{' '}
            Critical/High cases including{' '}
            <strong className="font-mono text-[#F5B942]">{pdpOrAdMismatchCases}</strong> linked to
            flagged PDP content or 16&quot; vs 15.6&quot; ad discrepancies.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenQueueFilter('unlinked')}
          className="group rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 text-left transition-colors hover:border-[#F5B942]/45 hover:bg-[#1B2A44] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
              <Database className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
              Unlinked Support Tickets (Missing Order ID)
            </span>
            <ArrowRight
              className="h-4 w-4 text-[#7E92AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#F5B942]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-1.5 text-xs text-[#A8B6CC] leading-relaxed">
            <strong className="font-mono text-[#F5B942]">
              {separationSummary.unlinkedOrderTickets}
            </strong>{' '}
            support tickets lack an Order ID. Explicitly preserved as unlinked — never guessed or
            silently joined to a random order.
          </p>
        </button>

        <button
          type="button"
          onClick={() => onOpenTab('outcomes')}
          className="group rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 text-left transition-colors hover:border-[#2DD4BF]/40 hover:bg-[#1B2A44] cursor-pointer"
        >
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
              <CheckCircle2 className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              Save Outcomes &amp; Bias-Disclosed Learning
            </span>
            <ArrowRight
              className="h-4 w-4 text-[#7E92AF] transition-transform group-hover:translate-x-0.5 group-hover:text-[#2DD4BF]"
              aria-hidden="true"
            />
          </div>
          <p className="mt-1.5 text-xs text-[#A8B6CC] leading-relaxed">
            Compare 10-state case outcomes, acceptance rate (
            <span className="font-mono text-[#2DD4BF]">
              {view.outcomes.interventionAcceptanceRate.formatted}
            </span>
            ), and cohort return rates with explicit selection-bias disclosure.
          </p>
        </button>
      </div>

      {/* Discovery Transcript Context vs Prototype Evidence */}
      <section aria-labelledby="discovery-evidence-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2
              id="discovery-evidence-heading"
              className="font-display text-[15px] font-semibold text-[#F1F5F9]"
            >
              Discovery Call Findings vs. Prototype Evidence
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Explicit separation between qualitative discovery-transcript context (non-KPI) and
              synthetic v2.1.0 analytical observations in the active window.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {discoveryContextNotes.map((note) => (
            <div
              key={note.id}
              className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-4 space-y-2.5"
            >
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-sm font-semibold text-[#F1F5F9]">{note.title}</h3>
                <span className="font-mono text-[10.5px] text-[#7E92AF] shrink-0">{note.id}</span>
              </div>
              <div className="rounded border border-[#F5B942]/20 bg-[#111B2E] px-3 py-2 text-xs text-[#CBD5E1]">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#F5B942] mb-1">
                  <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                  Discovery Transcript Reference
                </div>
                <p className="leading-relaxed text-[#A8B6CC]">{note.transcriptEvidence}</p>
              </div>
              <div className="rounded border border-[#12B8A6]/22 bg-[#111B2E] px-3 py-2 text-xs text-[#CBD5E1]">
                <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF] mb-1">
                  <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                  Synthetic v2.1.0 Window Observation
                </div>
                <p className="leading-relaxed text-[#CBD5E1]">{note.prototypeObservation}</p>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
