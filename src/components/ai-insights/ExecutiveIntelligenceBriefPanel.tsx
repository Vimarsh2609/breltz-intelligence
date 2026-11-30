import React from 'react';
import { ArrowUpRight, CheckCircle2, FileSearch } from 'lucide-react';
import type {
  EvidenceClassification,
  EvidenceRecordRef,
  ExecutiveIntelligenceBriefView,
  ModuleHandoffTarget,
} from '../../analytics';

interface ExecutiveIntelligenceBriefPanelProps {
  brief: ExecutiveIntelligenceBriefView;
  searchQuery: string;
  onInspectRecord: (ref: EvidenceRecordRef) => void;
  onNavigateHandoff: (handoff: ModuleHandoffTarget) => void;
  onJumpToRecommendation: (recId: string) => void;
  onJumpToTracker: () => void;
}

const CLASSIFICATION_COLOR: Record<EvidenceClassification, string> = {
  'Discovery Transcript Fact': 'text-[#A599FF]',
  'Directly Counted Synthetic Observation': 'text-[#2DD4BF]',
  'Unverified Hypothesis': 'text-[#F5B942]',
  'Modelled Financial Assumption': 'text-[#93C5FD]',
  'Recommended Action': 'text-[#CBD5E1]',
  'Measured Post-Action Outcome': 'text-[#4ADE80]',
};

export function ExecutiveIntelligenceBriefPanel({
  brief,
  searchQuery,
  onInspectRecord,
  onNavigateHandoff,
  onJumpToRecommendation,
  onJumpToTracker,
}: ExecutiveIntelligenceBriefPanelProps) {
  const q = searchQuery.trim().toLowerCase();
  const visibleFindings = brief.findings.filter((f) => {
    if (!q) return true;
    return (
      f.title.toLowerCase().includes(q) ||
      f.impactCategory.toLowerCase().includes(q) ||
      f.supportingEvidence.toLowerCase().includes(q) ||
      f.recommendedAction.toLowerCase().includes(q) ||
      f.responsibleTeam.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-6">
      {/* CEO Headline Strip — Flat Enterprise Metrics (tabular-nums, zero pills) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 xl:grid-cols-4">
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
            Customer Return Rate
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#F1F5F9] tabular-nums">
            {brief.headlineKpis.customerReturnRateFormatted}
          </div>
          <div className="mt-1 text-[11px] text-[#8DA0BC] tabular-nums">
            COD RTO isolated: {brief.headlineKpis.codRtoRateFormatted} · {brief.headlineKpis.activeOrders.toLocaleString('en-IN')} orders
          </div>
        </div>

        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
            Contribution After Marketing
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#2DD4BF] tabular-nums">
            {brief.headlineKpis.contributionAfterMarketingFormatted}
          </div>
          <div className="mt-1 text-[11px] text-[#8DA0BC] tabular-nums">
            Margin: {brief.headlineKpis.contributionMarginPctFormatted} · Window {brief.reportingWindow}
          </div>
        </div>

        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
            Return & RTO Cost Leakage
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#FCA5A5] tabular-nums">
            {brief.headlineKpis.returnCostLeakageFormatted}
          </div>
          <div className="mt-1 text-[11px] text-[#8DA0BC] tabular-nums">
            Blocked COGS Memo: {brief.headlineKpis.blockedInventoryCogsFormatted}
          </div>
        </div>

        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 flex flex-col justify-between">
          <div>
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
              Executive Governance Queue
            </div>
            <div className="mt-1 font-display text-2xl font-semibold text-[#F5B942] tabular-nums">
              {brief.decisionsAwaitingApprovalCount}
            </div>
            <div className="mt-1 text-[11px] text-[#8DA0BC] tabular-nums">
              Decisions awaiting sign-off · {brief.headlineKpis.dataQualityWarningCount} DQ warnings
            </div>
          </div>
          <button
            type="button"
            onClick={onJumpToTracker}
            className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-[#2DD4BF] hover:underline cursor-pointer self-start"
          >
            <span>Open Decision Tracker</span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Top Major Recommendations Cap (Strictly <= 5) */}
      <section className="rounded-lg border border-[#94B3DB]/18 bg-[#111B2E] p-5 space-y-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Top {brief.topMajorRecommendations.length} Priority Management Recommendations
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Executive summary strictly capped at no more than 5 highest-scoring actions using transparent 5-factor weights (30/25/20/15/10%).
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#2DD4BF] tabular-nums shrink-0">
            Capped at {brief.topMajorRecommendations.length} / 5 max
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#94B3DB]/16 font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                <th className="py-2 pr-3">Rank & Action</th>
                <th className="py-2 px-3">Category · Horizon</th>
                <th className="py-2 px-3 text-right">Score</th>
                <th className="py-2 px-3">Exposure</th>
                <th className="py-2 px-3">Owner</th>
                <th className="py-2 pl-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/12">
              {brief.topMajorRecommendations.map((rec, idx) => (
                <tr key={rec.id} className="hover:bg-[#17243A]/70 transition-colors">
                  <td className="py-2.5 pr-3">
                    <div className="font-medium text-[#F1F5F9]">
                      <span className="font-mono text-[#2DD4BF] mr-2">#{idx + 1}</span>
                      {rec.title}
                    </div>
                    <div className="mt-0.5 font-mono text-[10.5px] text-[#8DA0BC]">
                      {rec.id} · Confidence: {rec.confidence} · Effort: {rec.implementationEffort}
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-[#CBD5E1]">
                    <div>{rec.category}</div>
                    <div className="text-[11px] text-[#8DA0BC]">{rec.horizon}</div>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#F1F5F9] tabular-nums">
                    {rec.compositePriorityScore.toFixed(1)}
                  </td>
                  <td className="py-2.5 px-3 text-[#CBD5E1] tabular-nums">
                    {rec.financialExposureLabel}
                  </td>
                  <td className="py-2.5 px-3 text-[#CBD5E1]">{rec.assignedOwner}</td>
                  <td className="py-2.5 pl-3 text-right">
                    <button
                      type="button"
                      onClick={() => onJumpToRecommendation(rec.id)}
                      className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-[#2DD4BF] hover:border-[#2DD4BF]/50 whitespace-nowrap cursor-pointer"
                    >
                      <span>Review</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* 10 Structured Executive Findings */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
              10-Domain Executive Intelligence Brief ({visibleFindings.length} of {brief.findings.length})
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Every finding declares exact numerator/denominator, reporting window, confidence level, 6-tier evidence class, and clickable evidence records.
            </p>
          </div>
        </div>

        {visibleFindings.length === 0 ? (
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-8 text-center text-xs text-[#8DA0BC]">
            No executive findings match your search query.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {visibleFindings.map((finding) => (
              <article
                key={finding.id}
                className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 flex flex-col justify-between gap-3.5"
              >
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[10.5px]">
                    <span className="text-[#8DA0BC]">{finding.id}</span>
                    <span className="text-[#4B5F7E]">·</span>
                    <span className="text-[#E2E8F0] font-medium">{finding.impactCategory}</span>
                    <span className="text-[#4B5F7E]">·</span>
                    <span className={CLASSIFICATION_COLOR[finding.evidenceClassification]}>
                      {finding.evidenceClassification}
                    </span>
                    <span className="text-[#4B5F7E]">·</span>
                    <span className="text-[#8DA0BC]">Confidence: {finding.confidence}</span>
                  </div>

                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-display text-[14px] font-semibold text-[#F1F5F9] leading-snug">
                      {finding.title}
                    </h3>
                    <div className="rounded border border-[#94B3DB]/16 bg-[#111B2E] px-3 py-1.5 text-right shrink-0">
                      <div className="text-[10px] text-[#8DA0BC]">{finding.metricName}</div>
                      <div className="font-display text-base font-semibold text-[#F1F5F9] tabular-nums">
                        {finding.metricValue}
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-[#CBD5E1] leading-relaxed">
                    {finding.supportingEvidence}
                  </p>

                  <div className="grid grid-cols-1 gap-2 rounded border border-[#94B3DB]/12 bg-[#111B2E] px-3 py-2 text-[11px] sm:grid-cols-2">
                    <div className="tabular-nums">
                      <span className="text-[#8DA0BC]">Num / Den: </span>
                      <span className="font-mono text-[#E2E8F0]">
                        {finding.numeratorValue !== null
                          ? finding.numeratorValue.toLocaleString('en-IN')
                          : 'N/A'}{' '}
                        /{' '}
                        {finding.denominatorValue !== null
                          ? finding.denominatorValue.toLocaleString('en-IN')
                          : 'N/A'}
                      </span>
                      <div className="text-[10px] text-[#7E92AF] truncate">
                        {finding.numeratorLabel} ÷ {finding.denominatorLabel}
                      </div>
                    </div>
                    <div>
                      <span className="text-[#8DA0BC]">Source & Window: </span>
                      <span className="text-[#CBD5E1]">{finding.reportingWindow}</span>
                      <div className="text-[10px] text-[#7E92AF] truncate">{finding.source}</div>
                    </div>
                  </div>

                  <div className="space-y-1 text-xs">
                    <div className="flex items-start gap-1.5 text-[#E2E8F0]">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
                      <span>
                        <strong className="font-medium text-[#F1F5F9]">Next Action:</strong>{' '}
                        {finding.recommendedAction}
                      </span>
                    </div>
                    <div className="text-[11px] text-[#8DA0BC]">
                      Owner: <span className="text-[#CBD5E1]">{finding.responsibleTeam}</span> ·
                      Limitations: {finding.limitations}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#94B3DB]/12 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-[#8DA0BC]">
                      <FileSearch className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
                      <span>Evidence:</span>
                    </span>
                    {finding.evidenceRecords.length === 0 ? (
                      <span className="font-mono text-[10.5px] text-[#7E92AF]">
                        No records in window
                      </span>
                    ) : (
                      finding.evidenceRecords.slice(0, 3).map((ref) => (
                        <button
                          key={`${ref.entityKey}-${ref.recordId}`}
                          type="button"
                          onClick={() => onInspectRecord(ref)}
                          className="rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2 py-0.5 font-mono text-[10.5px] text-[#2DD4BF] hover:border-[#2DD4BF]/50 hover:bg-[#1D2B42] cursor-pointer transition-colors"
                        >
                          {ref.recordId}
                        </button>
                      ))
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateHandoff(finding.linkedModule)}
                    className="inline-flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1] hover:text-[#2DD4BF] whitespace-nowrap cursor-pointer transition-colors"
                  >
                    <span>{finding.linkedModule.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
