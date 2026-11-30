import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Check, ChevronDown, ChevronUp, FileSearch, PlusCircle } from 'lucide-react';
import {
  CANONICAL_ACTION_HORIZONS,
  CANONICAL_RECOMMENDATION_CATEGORIES,
  RECOMMENDATION_OWNERS,
  RECOMMENDATION_SCORING_WEIGHTS,
  type ActionHorizon,
  type EvidenceRecordRef,
  type ModuleHandoffTarget,
  type RecommendationCategory,
  type RecommendationItem,
  type RecommendationWorkflowDecision,
} from '../../analytics';

interface RecommendationCentrePanelProps {
  recommendations: RecommendationItem[];
  highlightedRecId: string | null;
  searchQuery: string;
  onUpdateWorkflow: (
    recId: string,
    patch: {
      workflowStatus?: RecommendationWorkflowDecision;
      assignedOwner?: string;
      managementNote?: string;
      actionCompleted?: boolean;
    }
  ) => void;
  onCreateDecisionAction: (rec: RecommendationItem) => void;
  onInspectRecord: (ref: EvidenceRecordRef) => void;
  onNavigateHandoff: (handoff: ModuleHandoffTarget) => void;
}

const WORKFLOW_TONE: Record<RecommendationWorkflowDecision, string> = {
  'Pending Review': 'text-[#F5B942]',
  Accepted: 'text-[#2DD4BF]',
  Deferred: 'text-[#A599FF]',
  Rejected: 'text-[#FCA5A5]',
};

export function RecommendationCentrePanel({
  recommendations,
  highlightedRecId,
  searchQuery,
  onUpdateWorkflow,
  onCreateDecisionAction,
  onInspectRecord,
  onNavigateHandoff,
}: RecommendationCentrePanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<'all' | RecommendationCategory>('all');
  const [horizonFilter, setHorizonFilter] = useState<'all' | ActionHorizon>('all');
  const [expandedScoreIds, setExpandedScoreIds] = useState<Record<string, boolean>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recommendations.filter((rec) => {
      if (categoryFilter !== 'all' && rec.category !== categoryFilter) return false;
      if (horizonFilter !== 'all' && rec.horizon !== horizonFilter) return false;
      if (!q) return true;
      return (
        rec.id.toLowerCase().includes(q) ||
        rec.title.toLowerCase().includes(q) ||
        rec.category.toLowerCase().includes(q) ||
        rec.problemAddressed.toLowerCase().includes(q) ||
        rec.assignedOwner.toLowerCase().includes(q)
      );
    });
  }, [recommendations, categoryFilter, horizonFilter, searchQuery]);

  const toggleScore = (id: string) => {
    setExpandedScoreIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <div className="space-y-5">
      {/* Transparent 5-Factor Weighted Scoring Rubric */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Transparent 5-Factor Recommendation Prioritisation Model (Sum = 100%)
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Every recommendation score is computed deterministically from five auditable weights. No black-box ranking.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#2DD4BF] tabular-nums">
            {recommendations.length} recommendations · 8 categories · 4 horizons
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-5">
          {RECOMMENDATION_SCORING_WEIGHTS.map((w) => (
            <div
              key={w.id}
              className="rounded border border-[#94B3DB]/14 bg-[#17243A] p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-[#E2E8F0] leading-tight">
                  {w.label}
                </span>
                <span className="font-mono text-xs font-semibold text-[#2DD4BF] tabular-nums shrink-0">
                  {w.weightPct}%
                </span>
              </div>
              <p className="text-[10.5px] text-[#8DA0BC] leading-snug">{w.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Category & Horizon Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] px-4 py-3 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-[#8DA0BC]">
            <span className="font-mono text-[11px]">Category:</span>
            <select
              aria-label="Filter recommendations by category"
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value as 'all' | RecommendationCategory)}
              className="rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
            >
              <option value="all">All 8 Categories ({recommendations.length})</option>
              {CANONICAL_RECOMMENDATION_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-[#8DA0BC]">
            <span className="font-mono text-[11px]">Horizon:</span>
            <select
              aria-label="Filter recommendations by horizon"
              value={horizonFilter}
              onChange={(e) => setHorizonFilter(e.target.value as 'all' | ActionHorizon)}
              className="rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
            >
              <option value="all">All 4 Horizons</option>
              {CANONICAL_ACTION_HORIZONS.map((h) => (
                <option key={h} value={h}>
                  {h}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="font-mono text-[11px] text-[#8DA0BC] tabular-nums">
          Showing {filtered.length} of {recommendations.length} · Prototype local workflow controls (zero external execution)
        </div>
      </div>

      {/* Recommendation Cards */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-8 text-center text-xs text-[#8DA0BC]">
            No recommendations match the selected category, horizon, or search filter.
          </div>
        ) : (
          filtered.map((rec) => {
            const isHighlighted = highlightedRecId === rec.id;
            const showScore = Boolean(expandedScoreIds[rec.id]) || isHighlighted;
            const noteVal = draftNotes[rec.id] ?? rec.managementNote;

            return (
              <article
                key={rec.id}
                className={`rounded-lg border bg-[#17243A] p-5 space-y-4 ${
                  isHighlighted ? 'border-[#2DD4BF]/65' : 'border-[#94B3DB]/16'
                }`}
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px]">
                      <span className="text-[#2DD4BF] font-semibold">{rec.id}</span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className="text-[#E2E8F0]">{rec.category}</span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className="text-[#A599FF]">{rec.horizon}</span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className="text-[#8DA0BC]">
                        Confidence: {rec.confidence} · Effort: {rec.implementationEffort} · Urgency:{' '}
                        {rec.urgency}
                      </span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className={WORKFLOW_TONE[rec.workflowStatus]}>
                        Status: {rec.workflowStatus}
                        {rec.actionCompleted ? ' (Action Completed — Awaiting Measurement)' : ''}
                      </span>
                    </div>
                    <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                      {rec.title}
                    </h3>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">{rec.problemAddressed}</p>
                  </div>

                  <div className="rounded border border-[#94B3DB]/18 bg-[#111B2E] px-3.5 py-2.5 shrink-0 sm:min-w-[200px]">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-[#8DA0BC]">
                      <span>Priority Score</span>
                      <span className="font-mono text-[#2DD4BF]">{rec.strategicImportance}</span>
                    </div>
                    <div className="mt-0.5 font-display text-2xl font-semibold text-[#F1F5F9] tabular-nums">
                      {rec.compositePriorityScore.toFixed(1)}{' '}
                      <span className="text-xs font-normal text-[#8DA0BC]">/ 100</span>
                    </div>
                    <div className="mt-1 font-mono text-[10.5px] text-[#CBD5E1] tabular-nums">
                      Exposure: {rec.financialExposureLabel}
                    </div>
                  </div>
                </div>

                {/* Evidence, Expected Benefit & Measurement Plan */}
                <div className="grid grid-cols-1 gap-3 border-t border-[#94B3DB]/12 pt-3.5 lg:grid-cols-3 text-xs">
                  <div className="space-y-1">
                    <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF]">
                      Supporting Evidence ({rec.evidenceClassification})
                    </div>
                    <p className="text-[#CBD5E1] leading-relaxed">{rec.evidence}</p>
                    <div className="font-mono text-[10.5px] text-[#8DA0BC] tabular-nums">
                      {rec.metricName}: {rec.numeratorDenominator}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#A599FF]">
                      Expected Benefit & Scope
                    </div>
                    <p className="text-[#CBD5E1] leading-relaxed">{rec.expectedBusinessBenefit}</p>
                    <div className="text-[11px] text-[#8DA0BC]">
                      Scope: {rec.affectedEntitiesSummary}
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#F5B942]">
                      Validation & Measurement Plan
                    </div>
                    <div className="text-[#E2E8F0] tabular-nums">
                      {rec.successMetric}: <span className="text-[#8DA0BC]">{rec.baselineValueFormatted}</span>{' '}
                      → <span className="text-[#2DD4BF]">{rec.targetValueFormatted}</span> ({rec.measurementPeriod})
                    </div>
                    <p className="text-[11px] text-[#8DA0BC] leading-relaxed">
                      {rec.validationMethod} · {rec.limitations}
                    </p>
                  </div>
                </div>

                {/* Expandable 5-Factor Scoring Breakdown */}
                <div className="border-t border-[#94B3DB]/12 pt-3">
                  <button
                    type="button"
                    onClick={() => toggleScore(rec.id)}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#A8B6CC] hover:text-[#2DD4BF] cursor-pointer"
                  >
                    {showScore ? (
                      <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                    ) : (
                      <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                    <span>
                      {showScore ? 'Hide' : 'Inspect'} 5-Factor Score Breakdown (
                      {rec.compositePriorityScore.toFixed(1)} / 100)
                    </span>
                  </button>

                  {showScore && (
                    <div className="mt-2.5 overflow-x-auto rounded border border-[#94B3DB]/14 bg-[#111B2E]">
                      <table className="w-full text-left border-collapse text-[11.5px]">
                        <thead>
                          <tr className="border-b border-[#94B3DB]/14 font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
                            <th className="py-1.5 px-3">Factor</th>
                            <th className="py-1.5 px-3 text-right">Weight</th>
                            <th className="py-1.5 px-3 text-right">Raw Score</th>
                            <th className="py-1.5 px-3 text-right">Weighted Pts</th>
                            <th className="py-1.5 px-3">Rationale</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#94B3DB]/10">
                          {rec.scoringBreakdown.map((factor) => (
                            <tr key={factor.factorId}>
                              <td className="py-1.5 px-3 font-medium text-[#E2E8F0]">
                                {factor.label}
                              </td>
                              <td className="py-1.5 px-3 text-right font-mono text-[#8DA0BC] tabular-nums">
                                {factor.weightPct}%
                              </td>
                              <td className="py-1.5 px-3 text-right font-mono text-[#CBD5E1] tabular-nums">
                                {factor.rawScore}
                              </td>
                              <td className="py-1.5 px-3 text-right font-mono font-semibold text-[#2DD4BF] tabular-nums">
                                {factor.weightedContribution.toFixed(1)}
                              </td>
                              <td className="py-1.5 px-3 text-[#8DA0BC]">{factor.rationale}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>

                {/* Human-Approved Local Workflow Controls */}
                <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onUpdateWorkflow(rec.id, { workflowStatus: 'Accepted' })}
                        className={`rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                          rec.workflowStatus === 'Accepted'
                            ? 'border-[#2DD4BF] bg-[#2DD4BF]/15 text-[#2DD4BF]'
                            : 'border-[#94B3DB]/22 bg-[#17243A] text-[#E2E8F0] hover:border-[#2DD4BF]/50'
                        }`}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateWorkflow(rec.id, { workflowStatus: 'Deferred' })}
                        className={`rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                          rec.workflowStatus === 'Deferred'
                            ? 'border-[#A599FF] bg-[#A599FF]/15 text-[#A599FF]'
                            : 'border-[#94B3DB]/22 bg-[#17243A] text-[#CBD5E1] hover:border-[#A599FF]/50'
                        }`}
                      >
                        Defer
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateWorkflow(rec.id, { workflowStatus: 'Rejected' })}
                        className={`rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                          rec.workflowStatus === 'Rejected'
                            ? 'border-[#FCA5A5] bg-[#FCA5A5]/15 text-[#FCA5A5]'
                            : 'border-[#94B3DB]/22 bg-[#17243A] text-[#CBD5E1] hover:border-[#FCA5A5]/50'
                        }`}
                      >
                        Reject
                      </button>

                      <button
                        type="button"
                        onClick={() => onCreateDecisionAction(rec)}
                        disabled={rec.actionCreated}
                        className="inline-flex items-center gap-1 rounded border border-[#7C6CF2]/45 bg-[#17243A] px-2.5 py-1 text-xs font-medium text-[#A599FF] hover:border-[#A599FF] disabled:opacity-55 disabled:cursor-default whitespace-nowrap cursor-pointer"
                      >
                        {rec.actionCreated ? (
                          <Check className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                        ) : (
                          <PlusCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>{rec.actionCreated ? 'Tracked in Decision Log' : 'Create Decision Action'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onUpdateWorkflow(rec.id, {
                            actionCompleted: !rec.actionCompleted,
                            workflowStatus: rec.workflowStatus === 'Pending Review' ? 'Accepted' : rec.workflowStatus,
                          })
                        }
                        className={`rounded border px-2.5 py-1 text-xs font-medium whitespace-nowrap cursor-pointer transition-colors ${
                          rec.actionCompleted
                            ? 'border-[#4ADE80]/55 bg-[#4ADE80]/10 text-[#4ADE80]'
                            : 'border-[#94B3DB]/22 bg-[#17243A] text-[#CBD5E1] hover:border-[#94B3DB]/45'
                        }`}
                      >
                        {rec.actionCompleted ? 'Completed (Unmeasured)' : 'Mark Action Completed'}
                      </button>
                    </div>

                    <label className="flex items-center gap-2 text-xs text-[#8DA0BC]">
                      <span className="font-mono text-[10.5px]">Owner:</span>
                      <select
                        aria-label={`Assign owner for ${rec.id}`}
                        value={rec.assignedOwner}
                        onChange={(e) =>
                          onUpdateWorkflow(rec.id, { assignedOwner: e.target.value })
                        }
                        className="rounded border border-[#94B3DB]/22 bg-[#17243A] px-2 py-1 text-xs text-[#F1F5F9]"
                      >
                        {RECOMMENDATION_OWNERS.map((owner) => (
                          <option key={owner} value={owner}>
                            {owner}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      aria-label={`Management note for ${rec.id}`}
                      placeholder="Record management approval note, holdout condition, or dependency…"
                      value={noteVal}
                      onChange={(e) =>
                        setDraftNotes((prev) => ({ ...prev, [rec.id]: e.target.value }))
                      }
                      className="flex-1 rounded border border-[#94B3DB]/20 bg-[#0B1220] px-3 py-1.5 text-xs text-[#F1F5F9] placeholder-[#64748B]"
                    />
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateWorkflow(rec.id, { managementNote: noteVal.trim() })
                      }
                      className="rounded border border-[#94B3DB]/22 bg-[#17243A] px-3 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Save Note
                    </button>
                  </div>
                </div>

                {/* Clickable Records & Linked Modules */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#94B3DB]/12 pt-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex items-center gap-1 text-[10.5px] text-[#8DA0BC]">
                      <FileSearch className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
                      <span>Evidence Records:</span>
                    </span>
                    {rec.evidenceRecords.slice(0, 4).map((ref) => (
                      <button
                        key={`${ref.entityKey}-${ref.recordId}`}
                        type="button"
                        onClick={() => onInspectRecord(ref)}
                        className="rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2 py-0.5 font-mono text-[10.5px] text-[#2DD4BF] hover:border-[#2DD4BF]/50 cursor-pointer"
                      >
                        {ref.recordId}
                      </button>
                    ))}
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    {rec.linkedModules.map((mod) => (
                      <button
                        key={`${mod.targetModule}-${mod.label}`}
                        type="button"
                        onClick={() => onNavigateHandoff(mod)}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1] hover:text-[#2DD4BF] whitespace-nowrap cursor-pointer"
                      >
                        <span>{mod.label}</span>
                        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    ))}
                  </div>
                </div>
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
