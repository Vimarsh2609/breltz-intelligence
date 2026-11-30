import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, ClipboardCheck, ShieldAlert } from 'lucide-react';
import {
  CANONICAL_DECISION_STATUSES,
  isValidDecisionStatusTransition,
  type DecisionImpactSummary,
  type DecisionRecord,
  type DecisionStatus,
  type ModuleHandoffTarget,
  type OutcomeValidationStatus,
} from '../../analytics';

interface DecisionImpactTrackerPanelProps {
  tracker: DecisionImpactSummary;
  onTransitionStatus: (decisionId: string, nextStatus: DecisionStatus) => void;
  onRecordOutcome: (
    decisionId: string,
    params: {
      actualMeasuredOutcome: string;
      measuredOutcomeEvidenceNote: string;
      outcomeDirection: 'positive' | 'neutral-or-negative';
    }
  ) => void;
  onNavigateHandoff: (handoff: ModuleHandoffTarget) => void;
}

const STATUS_COLOR: Record<DecisionStatus, string> = {
  Proposed: 'text-[#CBD5E1]',
  'Under Review': 'text-[#F5B942]',
  Approved: 'text-[#2DD4BF]',
  'In Progress': 'text-[#A599FF]',
  Blocked: 'text-[#FCA5A5]',
  Completed: 'text-[#4ADE80]',
  Rejected: 'text-[#FCA5A5]',
  Deferred: 'text-[#8DA0BC]',
};

const VALIDATION_COLOR: Record<OutcomeValidationStatus, string> = {
  'Not Yet Measured': 'text-[#8DA0BC]',
  'Awaiting Post-Action Measurement': 'text-[#F5B942]',
  'Measurement In Progress': 'text-[#93C5FD]',
  'Verified Positive Impact': 'text-[#4ADE80]',
  'Verified Neutral / Negative Impact': 'text-[#FCA5A5]',
};

export function DecisionImpactTrackerPanel({
  tracker,
  onTransitionStatus,
  onRecordOutcome,
  onNavigateHandoff,
}: DecisionImpactTrackerPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | DecisionStatus>('all');
  const [measuringId, setMeasuringId] = useState<string | null>(null);
  const [outcomeText, setOutcomeText] = useState('');
  const [evidenceNote, setEvidenceNote] = useState('');
  const [direction, setDirection] = useState<'positive' | 'neutral-or-negative'>('positive');
  const [formError, setFormError] = useState<string | null>(null);

  const visibleDecisions = useMemo(() => {
    if (statusFilter === 'all') return tracker.decisions;
    return tracker.decisions.filter((d) => d.status === statusFilter);
  }, [tracker.decisions, statusFilter]);

  const openMeasureForm = (decision: DecisionRecord) => {
    setMeasuringId(decision.decisionId);
    setOutcomeText(decision.actualMeasuredOutcome ?? '');
    setEvidenceNote(decision.measuredOutcomeEvidenceNote ?? '');
    setDirection(
      decision.validationStatus === 'Verified Neutral / Negative Impact'
        ? 'neutral-or-negative'
        : 'positive'
    );
    setFormError(null);
  };

  const handleSubmitOutcome = (decisionId: string) => {
    if (!outcomeText.trim() || !evidenceNote.trim()) {
      setFormError(
        'Both an explicit Measured Post-Action Result and a Verification Evidence Note are required before marking an outcome Verified.'
      );
      return;
    }
    onRecordOutcome(decisionId, {
      actualMeasuredOutcome: outcomeText.trim(),
      measuredOutcomeEvidenceNote: evidenceNote.trim(),
      outcomeDirection: direction,
    });
    setMeasuringId(null);
    setOutcomeText('');
    setEvidenceNote('');
    setFormError(null);
  };

  return (
    <div className="space-y-5">
      {/* Strict Governance Rule Banner */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
        <ShieldAlert className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[#F1F5F9]">Measured Impact Governance Rule:</strong> Accepting or
          completing an action NEVER proves business impact. A{' '}
          <span className="text-[#4ADE80] font-medium">Completed</span> decision remains{' '}
          <span className="text-[#F5B942] font-medium">Awaiting Post-Action Measurement</span> until
          an explicit post-action metric outcome and verification evidence note are recorded.
        </p>
      </div>

      {/* Summary KPIs */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
            Total Tracked
          </div>
          <div className="mt-1 font-display text-xl font-semibold text-[#F1F5F9] tabular-nums">
            {tracker.totalDecisions}
          </div>
        </div>
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
            Proposed / Review
          </div>
          <div className="mt-1 font-display text-xl font-semibold text-[#F5B942] tabular-nums">
            {tracker.proposedOrReviewCount}
          </div>
        </div>
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
            Approved / Active
          </div>
          <div className="mt-1 font-display text-xl font-semibold text-[#A599FF] tabular-nums">
            {tracker.approvedOrActiveCount}
          </div>
        </div>
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
            Completed (Unmeasured)
          </div>
          <div className="mt-1 font-display text-xl font-semibold text-[#F5B942] tabular-nums">
            {tracker.completedAwaitingMeasurementCount}
          </div>
        </div>
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
            Verified Positive
          </div>
          <div className="mt-1 font-display text-xl font-semibold text-[#4ADE80] tabular-nums">
            {tracker.verifiedPositiveImpactCount}
          </div>
        </div>
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5">
          <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
            Rejected / Deferred
          </div>
          <div className="mt-1 font-display text-xl font-semibold text-[#8DA0BC] tabular-nums">
            {tracker.rejectedOrDeferredCount}
          </div>
        </div>
      </div>

      {/* 8-Status Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] px-4 py-2.5 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setStatusFilter('all')}
            className={`rounded border px-2.5 py-1 font-mono text-[11px] whitespace-nowrap cursor-pointer ${
              statusFilter === 'all'
                ? 'border-[#2DD4BF] bg-[#17243A] text-[#2DD4BF]'
                : 'border-[#94B3DB]/18 bg-[#0B1220] text-[#8DA0BC] hover:text-[#F1F5F9]'
            }`}
          >
            All ({tracker.decisions.length})
          </button>
          {CANONICAL_DECISION_STATUSES.map((st) => {
            const count = tracker.decisions.filter((d) => d.status === st).length;
            return (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`rounded border px-2.5 py-1 font-mono text-[11px] whitespace-nowrap cursor-pointer ${
                  statusFilter === st
                    ? 'border-[#2DD4BF] bg-[#17243A] text-[#2DD4BF]'
                    : 'border-[#94B3DB]/18 bg-[#0B1220] text-[#8DA0BC] hover:text-[#F1F5F9]'
                }`}
              >
                {st} ({count})
              </button>
            );
          })}
        </div>
      </div>

      {/* Decision Records List */}
      <div className="space-y-4">
        {visibleDecisions.length === 0 ? (
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-8 text-center text-xs text-[#8DA0BC]">
            No decision records match the selected status filter. Create new actions from the AI
            Recommendation Centre tab.
          </div>
        ) : (
          visibleDecisions.map((dec) => {
            const validNextStatuses = CANONICAL_DECISION_STATUSES.filter(
              (st) => st !== dec.status && isValidDecisionStatusTransition(dec.status, st)
            );
            const isMeasuring = measuringId === dec.decisionId;

            return (
              <article
                key={dec.decisionId}
                className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-4"
              >
                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px]">
                      <span className="text-[#2DD4BF] font-semibold">{dec.decisionId}</span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className="text-[#8DA0BC]">Source: {dec.recommendationId}</span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className={STATUS_COLOR[dec.status]}>Status: {dec.status}</span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className={VALIDATION_COLOR[dec.validationStatus]}>
                        {dec.validationStatus}
                      </span>
                      <span className="text-[#4B5F7E]">·</span>
                      <span className="text-[#CBD5E1]">{dec.evidenceClassification}</span>
                    </div>

                    <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                      {dec.recommendationTitle}
                    </h3>
                    <p className="text-xs text-[#CBD5E1] leading-relaxed">{dec.evidenceSummary}</p>
                  </div>

                  <button
                    type="button"
                    onClick={() => onNavigateHandoff(dec.linkedModule)}
                    className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1.5 text-xs font-medium text-[#2DD4BF] hover:border-[#2DD4BF]/50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>{dec.linkedModule.label}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>

                {/* Ownership, Dates & Success Metric */}
                <div className="grid grid-cols-1 gap-3 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5 md:grid-cols-4 text-xs">
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
                      Approver & Owner
                    </div>
                    <div className="mt-1 text-[#F1F5F9]">{dec.responsibleOwner}</div>
                    <div className="text-[11px] text-[#8DA0BC]">
                      Approver: {dec.approvingStakeholder}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
                      Schedule
                    </div>
                    <div className="mt-1 text-[#CBD5E1] tabular-nums">
                      Accepted: {dec.dateAccepted ?? 'Pending'}
                    </div>
                    <div className="text-[11px] text-[#8DA0BC] tabular-nums">
                      Target: {dec.targetCompletionDate}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
                      Success Metric & Target
                    </div>
                    <div className="mt-1 text-[#E2E8F0]">{dec.successMetric}</div>
                    <div className="text-[11px] text-[#2DD4BF] tabular-nums">
                      Baseline {dec.baselineValue} → Target {dec.targetValue}
                    </div>
                  </div>
                  <div>
                    <div className="font-mono text-[10px] uppercase tracking-wider text-[#8DA0BC]">
                      Actual Measured Outcome
                    </div>
                    {dec.actualMeasuredOutcome ? (
                      <div className="mt-1 space-y-0.5">
                        <div className="text-[#4ADE80] font-medium flex items-start gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{dec.actualMeasuredOutcome}</span>
                        </div>
                        <div className="text-[10.5px] text-[#8DA0BC]">
                          {dec.measuredOutcomeEvidenceNote} (Measured {dec.measuredAt})
                        </div>
                      </div>
                    ) : (
                      <div className="mt-1 text-[#F5B942]">
                        No post-action measurement recorded yet
                      </div>
                    )}
                  </div>
                </div>

                {/* Lifecycle Transition Controls & Measure Trigger */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#94B3DB]/12 pt-3 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] text-[#8DA0BC]">
                      Transition Status:
                    </span>
                    {validNextStatuses.map((nextSt) => (
                      <button
                        key={nextSt}
                        type="button"
                        onClick={() => onTransitionStatus(dec.decisionId, nextSt)}
                        className="rounded border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] whitespace-nowrap cursor-pointer transition-colors"
                      >
                        Move to {nextSt}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => (isMeasuring ? setMeasuringId(null) : openMeasureForm(dec))}
                    className="inline-flex items-center gap-1.5 rounded border border-[#7C6CF2]/45 bg-[#111B2E] px-3 py-1 text-xs font-medium text-[#A599FF] hover:border-[#A599FF] whitespace-nowrap cursor-pointer"
                  >
                    <ClipboardCheck className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {isMeasuring
                        ? 'Cancel Measurement'
                        : dec.actualMeasuredOutcome
                          ? 'Update Measured Outcome'
                          : 'Record Measured Outcome'}
                    </span>
                  </button>
                </div>

                {dec.notes && (
                  <div className="text-[11px] text-[#8DA0BC]">
                    <span className="font-mono text-[#CBD5E1]">Governance Notes: </span>
                    {dec.notes}
                  </div>
                )}

                {/* Inline Measured Outcome Form */}
                {isMeasuring && (
                  <div className="rounded-lg border border-[#7C6CF2]/35 bg-[#111B2E] p-4 space-y-3 text-xs">
                    <div className="font-mono text-[11px] uppercase tracking-wider text-[#A599FF]">
                      Record Verified Post-Action Measurement · {dec.decisionId}
                    </div>
                    {formError && (
                      <div className="rounded border border-[#FCA5A5]/40 bg-[#17243A] px-3 py-2 text-[#FCA5A5]">
                        {formError}
                      </div>
                    )}
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      <label className="space-y-1">
                        <span className="block text-[11px] text-[#CBD5E1]">
                          Actual Measured Result (Quantitative Post-Action Metric)
                        </span>
                        <input
                          type="text"
                          value={outcomeText}
                          onChange={(e) => setOutcomeText(e.target.value)}
                          placeholder="e.g., Commuter 28L QC dock turnaround improved from 6.2d to 2.9d"
                          className="w-full rounded border border-[#94B3DB]/22 bg-[#0B1220] px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#64748B]"
                        />
                      </label>
                      <label className="space-y-1">
                        <span className="block text-[11px] text-[#CBD5E1]">
                          Verification Evidence Note (Cohort, Window, Sample Size)
                        </span>
                        <input
                          type="text"
                          value={evidenceNote}
                          onChange={(e) => setEvidenceNote(e.target.value)}
                          placeholder="e.g., 30-day post-SOP audit of n=92 warehouse QC timestamps"
                          className="w-full rounded border border-[#94B3DB]/22 bg-[#0B1220] px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#64748B]"
                        />
                      </label>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-4">
                        <label className="inline-flex items-center gap-1.5 text-[#CBD5E1] cursor-pointer">
                          <input
                            type="radio"
                            name={`direction-${dec.decisionId}`}
                            checked={direction === 'positive'}
                            onChange={() => setDirection('positive')}
                            className="accent-[#2DD4BF]"
                          />
                          <span>Verified Positive Impact</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 text-[#CBD5E1] cursor-pointer">
                          <input
                            type="radio"
                            name={`direction-${dec.decisionId}`}
                            checked={direction === 'neutral-or-negative'}
                            onChange={() => setDirection('neutral-or-negative')}
                            className="accent-[#FCA5A5]"
                          />
                          <span>Verified Neutral / Negative Impact</span>
                        </label>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleSubmitOutcome(dec.decisionId)}
                        className="rounded border border-[#2DD4BF]/60 bg-[#2DD4BF]/15 px-3.5 py-1.5 text-xs font-semibold text-[#2DD4BF] hover:bg-[#2DD4BF]/25 whitespace-nowrap cursor-pointer"
                      >
                        Save Measured Post-Action Outcome
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })
        )}
      </div>
    </div>
  );
}
