import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Compass,
  ListOrdered,
} from 'lucide-react';
import {
  formatInrCompact,
  type ReturnIntelligenceView,
  type ReturnInvestigationPriorityItem,
} from '../../analytics';
import type { EntityKey } from '../../data';
import type { ModuleId } from '../../types/platform';

interface InvestigationPrioritiesPanelProps {
  view: ReturnIntelligenceView;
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

const CONFIDENCE_STYLES: Record<string, string> = {
  High: 'border-[#12B8A6]/35 bg-[#12B8A6]/12 text-[#2DD4BF]',
  Medium: 'border-[#F5B942]/35 bg-[#F5B942]/12 text-[#F5B942]',
  Low: 'border-[#F87171]/35 bg-[#F87171]/12 text-[#FCA5A5]',
};

function PriorityCard({
  item,
  onInspectRecords,
  onNavigateWithContext,
}: {
  item: ReturnInvestigationPriorityItem;
  onInspectRecords: InvestigationPrioritiesPanelProps['onInspectRecords'];
  onNavigateWithContext: InvestigationPrioritiesPanelProps['onNavigateWithContext'];
}) {
  return (
    <article className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 flex flex-col justify-between gap-3.5">
      <div className="space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[10px] uppercase tracking-wider text-[#2DD4BF]">
                {item.id} · {item.area}
              </span>
              <span
                className={`rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                  CONFIDENCE_STYLES[item.confidence] ?? CONFIDENCE_STYLES.Medium
                }`}
              >
                {item.confidence} Confidence
              </span>
              {item.smallSampleWarning && (
                <span className="inline-flex items-center gap-1 rounded border border-[#F5B942]/35 bg-[#F5B942]/12 px-1.5 py-0.5 font-mono text-[10px] text-[#F5B942]">
                  <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                  Small Sample (n &lt; 30)
                </span>
              )}
            </div>
            <h4 className="font-display text-sm font-semibold text-[#F1F5F9] leading-snug">
              {item.title}
            </h4>
          </div>
          <div className="text-right shrink-0">
            <div className="font-display text-lg font-semibold text-[#F1F5F9] tabular-nums">
              {item.metricValue}
            </div>
            <div className="font-mono text-[10px] text-[#7E92AF] tabular-nums">
              {item.numerator}/{item.denominator}
            </div>
          </div>
        </div>

        {/* Strict 3-Part Epistemic Separation */}
        <div className="space-y-2 text-xs leading-relaxed">
          <div className="rounded-md border border-[#12B8A6]/20 bg-[#0D1627] px-3 py-2 text-[#CBD5E1]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#2DD4BF] block mb-0.5">
              Verified Synthetic Pattern
            </span>
            {item.verifiedPattern.replace(/^VERIFIED SYNTHETIC PATTERN:\s*/i, '')}
          </div>

          <div className="rounded-md border border-[#F5B942]/20 bg-[#0D1627] px-3 py-2 text-[#CBD5E1]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#F5B942] block mb-0.5">
              Hypothesis (Requires Validation)
            </span>
            {item.hypothesis.replace(/^HYPOTHESIS:\s*/i, '')}
          </div>

          <div className="rounded-md border border-[#7C6CF2]/22 bg-[#0D1627] px-3 py-2 text-[#CBD5E1]">
            <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-[#A599FF] block mb-0.5">
              Preventive Recommendation (Customer-Rights Preserving)
            </span>
            {item.recommendation.replace(/^RECOMMENDATION:\s*/i, '')}
          </div>
        </div>
      </div>

      {/* Evidence Footer + Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#94B3DB]/12">
        <div className="text-[11px] text-[#8DA0BC]">
          <span className="font-mono text-[#CBD5E1]">{item.evidenceSummary}</span>
          <div className="text-[10px] text-[#7E92AF]">
            Denominator: {item.denominatorLabel} (n = {item.sampleSize.toLocaleString('en-IN')})
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {item.linkedRecordIds.length > 0 && (
            <button
              type="button"
              onClick={() =>
                onInspectRecords({
                  title: `${item.id}: ${item.area}`,
                  subtitle: item.evidenceSummary,
                  entityKey: item.linkedEntity,
                  recordIds: item.linkedRecordIds,
                })
              }
              className="rounded-md border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#12B8A6]/40 hover:text-[#2DD4BF] cursor-pointer"
            >
              Inspect Records ({item.linkedRecordIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateWithContext(item.targetModule, item.contextHint)}
            className="inline-flex items-center gap-1 rounded-md border border-[#12B8A6]/35 bg-[#12B8A6]/12 px-2.5 py-1 text-[11px] font-medium text-[#2DD4BF] hover:bg-[#12B8A6]/22 cursor-pointer"
          >
            {item.targetModuleLabel}
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}

export function InvestigationPrioritiesPanel({
  view,
  onInspectRecords,
  onNavigateWithContext,
}: InvestigationPrioritiesPanelProps) {
  const [expandedActionIds, setExpandedActionIds] = useState<Record<string, boolean>>({});

  const toggleScoreBreakdown = (id: string) => {
    setExpandedActionIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-6">
      {/* Section 11: Ranked Business Action Prioritisation */}
      <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#94B3DB]/12 bg-[#17243A]/60">
          <div className="flex items-start gap-2.5">
            <ListOrdered className="h-4 w-4 text-[#2DD4BF] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                Business Action Prioritisation (Ranked by Financial &amp; Strategic Leverage)
              </h3>
              <p className="text-[11px] text-[#8DA0BC]">
                Deterministic 5-factor weighted model (Volume 20% · Rate 25% · Exposure 30% · Strategic Importance 15% · Confidence 10%). Click &ldquo;Explain Score&rdquo; on any row to audit exact inputs, normalised scores, and weighted contributions. Focused on preventing avoidable expectation mismatches—never obstructing return rights.
              </p>
            </div>
          </div>
          <span className="font-mono text-[11px] text-[#2DD4BF]">
            {view.rankedActions.length} ranked initiatives
          </span>
        </div>

        {view.rankedActions.length === 0 ? (
          <div className="p-6 text-xs text-[#8DA0BC]">
            No return volume in the current filter slice to rank business actions.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-[#94B3DB]/12 text-[11px] text-[#8DA0BC]">
                  <th className="py-2.5 px-4 font-medium w-12">Rank</th>
                  <th className="py-2.5 px-3 font-medium">Return Problem &amp; Preventive First Step</th>
                  <th className="py-2.5 px-3 font-medium text-right">Volume &amp; Rate</th>
                  <th className="py-2.5 px-3 font-medium text-right">Refund + Rev. Exposure</th>
                  <th className="py-2.5 px-3 font-medium text-center">Score / Conf.</th>
                  <th className="py-2.5 px-4 font-medium text-right">Workspace Link</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#94B3DB]/10">
                {view.rankedActions.map((act) => {
                  const isExpanded = Boolean(expandedActionIds[act.id]);
                  return (
                    <React.Fragment key={act.id}>
                      <tr className="hover:bg-[#17243A]/50 align-top">
                        <td className="py-3 px-4 font-mono text-sm font-semibold text-[#2DD4BF] tabular-nums">
                          #{act.rank}
                          <div className="font-mono text-[10px] font-normal text-[#7E92AF]">
                            {act.id}
                          </div>
                        </td>
                        <td className="py-3 px-3 space-y-1 max-w-md">
                          <div className="font-semibold text-[#F1F5F9]">{act.issueTitle}</div>
                          <div className="font-mono text-[10px] text-[#A599FF]">
                            {act.scopeLabel} · {act.importanceLabel}
                          </div>
                          <p className="text-[11px] text-[#CBD5E1] leading-snug">{act.rationale}</p>
                          <div className="flex items-start gap-1.5 text-[11px] text-[#2DD4BF]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                            <span>{act.recommendedFirstStep}</span>
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-medium text-[#F1F5F9]">
                            {act.returnVolume.toLocaleString('en-IN')} {act.volumeUnit}
                          </div>
                          <div className="font-mono text-[11px] text-[#FCA5A5]">
                            {act.returnRateFormatted}
                          </div>
                          <div className="font-mono text-[10px] text-[#7E92AF]">
                            {act.numerator.toLocaleString('en-IN')}/{act.denominator.toLocaleString('en-IN')} {act.denominatorLabel}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-right tabular-nums whitespace-nowrap">
                          <div className="font-semibold text-[#F5B942]">
                            {formatInrCompact(act.totalFinancialExposure)}
                          </div>
                          <div className="text-[10px] text-[#7E92AF]">
                            Ref {formatInrCompact(act.refundExposure)} · Ops{' '}
                            {formatInrCompact(act.reverseLogisticsCost)}
                          </div>
                        </td>
                        <td className="py-3 px-3 text-center whitespace-nowrap">
                          <div className="font-display text-base font-semibold text-[#F1F5F9] tabular-nums">
                            {act.priorityScore}
                            <span className="text-[10px] font-normal text-[#7E92AF]">/100</span>
                          </div>
                          <span
                            className={`mt-0.5 inline-block rounded border px-1.5 py-0.5 font-mono text-[10px] ${
                              CONFIDENCE_STYLES[act.confidence] ?? CONFIDENCE_STYLES.Medium
                            }`}
                          >
                            {act.confidence}
                          </span>
                          <div className="mt-1.5">
                            <button
                              type="button"
                              aria-expanded={isExpanded}
                              aria-controls={`score-breakdown-${act.id}`}
                              onClick={() => toggleScoreBreakdown(act.id)}
                              className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#0D1627] px-2 py-0.5 text-[10.5px] font-medium text-[#A8B6CC] hover:border-[#2DD4BF]/40 hover:text-[#2DD4BF] transition-colors cursor-pointer"
                            >
                              <span>Explain Score</span>
                              {isExpanded ? (
                                <ChevronUp className="h-3 w-3" aria-hidden="true" />
                              ) : (
                                <ChevronDown className="h-3 w-3" aria-hidden="true" />
                              )}
                            </button>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="flex flex-col items-end gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onNavigateWithContext(act.targetModule, {
                                  label: act.issueTitle,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded border border-[#12B8A6]/35 bg-[#12B8A6]/12 px-2.5 py-1 text-[11px] font-medium text-[#2DD4BF] hover:bg-[#12B8A6]/22 cursor-pointer"
                            >
                              {act.targetModuleLabel}
                              <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                            {act.linkedRecordIds.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  onInspectRecords({
                                    title: `${act.id}: ${act.issueTitle}`,
                                    subtitle: `${act.returnVolume} ${act.volumeUnit} · Exposure ${formatInrCompact(act.totalFinancialExposure)}`,
                                    entityKey: act.linkedEntity,
                                    recordIds: act.linkedRecordIds,
                                  })
                                }
                                className="text-[11px] text-[#8DA0BC] hover:text-[#F1F5F9] underline underline-offset-2 cursor-pointer"
                              >
                                Evidence ({act.linkedRecordIds.length})
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>

                      {isExpanded && (
                        <tr id={`score-breakdown-${act.id}`} className="bg-[#0D1627]/90">
                          <td colSpan={6} className="px-4 py-3.5">
                            <div className="rounded-md border border-[#94B3DB]/16 bg-[#111B2E] p-3.5 space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
                                  {act.id} Deterministic Score Breakdown · Weighted Sum{' '}
                                  {act.rawScoreTotal.toFixed(1)} → Final {act.priorityScore}/100
                                </span>
                                <span className="font-mono text-[10.5px] text-[#A8B6CC]">
                                  Confidence: {act.confidence} · Weights Total: 100%
                                </span>
                              </div>

                              <div className="overflow-x-auto">
                                <table className="w-full text-left text-[11px] border-collapse">
                                  <thead>
                                    <tr className="border-b border-[#94B3DB]/12 text-[#7E92AF]">
                                      <th className="py-1.5 pr-3 font-medium">Scoring Factor</th>
                                      <th className="py-1.5 px-2 font-medium text-right">Weight</th>
                                      <th className="py-1.5 px-3 font-medium">Observed Metric / Input</th>
                                      <th className="py-1.5 px-2 font-medium text-right">
                                        Normalised (0–100)
                                      </th>
                                      <th className="py-1.5 pl-2 font-medium text-right">
                                        Weighted Contribution
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-[#94B3DB]/10">
                                    {act.scoreBreakdown.map((factor) => (
                                      <tr key={factor.factorId}>
                                        <td className="py-1.5 pr-3">
                                          <div className="font-medium text-[#E2E8F0]">
                                            {factor.label}
                                          </div>
                                          <div className="text-[10px] text-[#7E92AF]">
                                            {factor.formulaNote}
                                          </div>
                                        </td>
                                        <td className="py-1.5 px-2 text-right font-mono tabular-nums text-[#CBD5E1]">
                                          {factor.weightPct}%
                                        </td>
                                        <td className="py-1.5 px-3 text-[#CBD5E1]">
                                          {factor.observedValue}
                                        </td>
                                        <td className="py-1.5 px-2 text-right font-mono tabular-nums text-[#A599FF]">
                                          {factor.normalisedScore.toFixed(1)}
                                        </td>
                                        <td className="py-1.5 pl-2 text-right font-mono tabular-nums font-medium text-[#2DD4BF]">
                                          +{factor.weightedContribution.toFixed(1)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                  <tfoot>
                                    <tr className="border-t border-[#94B3DB]/16 font-mono text-[#F1F5F9]">
                                      <td className="pt-2 pr-3 font-semibold">Total Priority Score</td>
                                      <td className="pt-2 px-2 text-right tabular-nums">100%</td>
                                      <td className="pt-2 px-3 text-[#8DA0BC]">
                                        Rounded sum of weighted factor contributions
                                      </td>
                                      <td className="pt-2 px-2 text-right text-[#8DA0BC]">—</td>
                                      <td className="pt-2 pl-2 text-right tabular-nums font-semibold text-[#2DD4BF]">
                                        {act.rawScoreTotal.toFixed(1)} ({act.priorityScore}/100)
                                      </td>
                                    </tr>
                                  </tfoot>
                                </table>
                              </div>

                              <p className="text-[10.5px] text-[#7E92AF] leading-relaxed">
                                {act.scoringDisclaimer}
                              </p>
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

      {/* Section 10: Deterministic Return Investigation Priorities */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#A599FF]" aria-hidden="true" />
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Deterministic Return Investigation Priorities ({view.investigationPriorities.length} Active Signals)
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#8DA0BC]">
            Rule-derived from synthetic data · Pattern ≠ Hypothesis ≠ Recommendation
          </span>
        </div>

        {view.investigationPriorities.length === 0 ? (
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-6 text-xs text-[#8DA0BC]">
            No active investigation signals matched the selected filter slice. Widen your date range or reset filters to inspect full-portfolio signals.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
            {view.investigationPriorities.map((item) => (
              <PriorityCard
                key={item.id}
                item={item}
                onInspectRecords={onInspectRecords}
                onNavigateWithContext={onNavigateWithContext}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
