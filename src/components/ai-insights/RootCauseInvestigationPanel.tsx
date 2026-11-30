import React, { useState } from 'react';
import { ArrowUpRight, FlaskConical, ShieldAlert, FileSearch } from 'lucide-react';
import type {
  EvidenceRecordRef,
  ModuleHandoffTarget,
  RootCauseCaseKey,
  RootCauseInvestigationCase,
} from '../../analytics';

interface RootCauseInvestigationPanelProps {
  cases: RootCauseInvestigationCase[];
  onInspectRecord: (ref: EvidenceRecordRef) => void;
  onNavigateHandoff: (handoff: ModuleHandoffTarget) => void;
}

export function RootCauseInvestigationPanel({
  cases,
  onInspectRecord,
  onNavigateHandoff,
}: RootCauseInvestigationPanelProps) {
  const [selectedId, setSelectedId] = useState<RootCauseCaseKey>(
    cases[0]?.id ?? 'RC-A-COMMUTER-FIT'
  );

  const activeCase = cases.find((c) => c.id === selectedId) ?? cases[0];
  if (!activeCase) return null;

  return (
    <div className="space-y-5">
      {/* Horizontal 6-Case Selector Grid (Cases A–F) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
        {cases.map((rc) => {
          const isSelected = rc.id === activeCase.id;
          return (
            <button
              key={rc.id}
              type="button"
              onClick={() => setSelectedId(rc.id)}
              className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#2DD4BF]/60 bg-[#17243A]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] hover:border-[#94B3DB]/35 hover:bg-[#17243A]/60'
              }`}
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[10.5px]">
                <span className={isSelected ? 'text-[#2DD4BF] font-semibold' : 'text-[#8DA0BC]'}>
                  Case {rc.code} · {rc.id}
                </span>
                <span className="text-[#F5B942]">Confidence: {rc.confidence}</span>
              </div>
              <div className="mt-1 font-display text-xs font-semibold text-[#F1F5F9] leading-snug">
                {rc.title}
              </div>
              <div className="mt-1 font-mono text-[10.5px] text-[#8DA0BC] tabular-nums">
                {rc.observedEvidence.length} observed signals · {rc.rootCauseHypotheses.length}{' '}
                hypotheses · {rc.supportingRecords.length} linked records
              </div>
            </button>
          );
        })}
      </div>

      {/* Selected Case Structured Investigation Workspace */}
      <article className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-5">
        <div className="flex flex-col gap-3 border-b border-[#94B3DB]/14 pb-4 lg:flex-row lg:items-start lg:justify-between">
          <div className="space-y-1.5 min-w-0">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px]">
              <span className="text-[#2DD4BF] font-semibold">Case {activeCase.code}</span>
              <span className="text-[#4B5F7E]">·</span>
              <span className="text-[#F5B942]">Confidence: {activeCase.confidence}</span>
              <span className="text-[#4B5F7E]">·</span>
              <span className="text-[#8DA0BC]">Window: {activeCase.reportingWindow}</span>
              <span className="text-[#4B5F7E]">·</span>
              <span className="text-[#8DA0BC]">{activeCase.source}</span>
            </div>
            <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
              {activeCase.title}
            </h2>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">{activeCase.problemStatement}</p>
          </div>

          <div className="flex flex-wrap gap-2 shrink-0">
            {activeCase.linkedModules.map((mod) => (
              <button
                key={`${mod.targetModule}-${mod.label}`}
                type="button"
                onClick={() => onNavigateHandoff(mod)}
                className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1.5 text-xs font-medium text-[#2DD4BF] hover:border-[#2DD4BF]/50 whitespace-nowrap cursor-pointer transition-colors"
              >
                <span>{mod.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ))}
          </div>
        </div>

        {/* Non-Causal Epistemic Guardrail */}
        <div className="rounded-lg border border-[#F5B942]/30 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs">
          <ShieldAlert className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#F5B942]">
              Non-Causal Analytical Guardrail
            </div>
            <p className="text-[#E2E8F0] leading-relaxed">{activeCase.nonCausalGuardrail}</p>
          </div>
        </div>

        {/* Observed Evidence Table */}
        <div className="space-y-2">
          <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
            1. Observed Evidence (Directly Counted Synthetic & Discovery Reference)
          </h3>
          <div className="overflow-x-auto rounded-lg border border-[#94B3DB]/14 bg-[#111B2E]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[#94B3DB]/14 font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                  <th className="py-2 px-3">Observed Signal</th>
                  <th className="py-2 px-3 text-right">Metric</th>
                  <th className="py-2 px-3">Num / Den</th>
                  <th className="py-2 px-3">Classification</th>
                  <th className="py-2 px-3">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#94B3DB]/10">
                {activeCase.observedEvidence.map((ev) => (
                  <tr key={ev.id}>
                    <td className="py-2.5 px-3 text-[#E2E8F0] leading-snug">{ev.statement}</td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-[#F1F5F9] tabular-nums whitespace-nowrap">
                      {ev.metricValue}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                      {ev.numeratorDenominator}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-[10.5px] text-[#2DD4BF] whitespace-nowrap">
                      {ev.classification}
                    </td>
                    <td className="py-2.5 px-3 text-[11px] text-[#8DA0BC]">{ev.source}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Hypotheses vs Alternative Explanations & Gaps */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-4 space-y-3">
            <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#F5B942]">
              2. Root-Cause Hypotheses (Explicitly Unverified)
            </h3>
            <div className="space-y-3">
              {activeCase.rootCauseHypotheses.map((hyp) => (
                <div
                  key={hyp.id}
                  className="border-b border-[#94B3DB]/12 pb-2.5 last:border-b-0 last:pb-0 space-y-1"
                >
                  <div className="font-mono text-[10.5px] text-[#F5B942]">
                    {hyp.id} · {hyp.classification}
                  </div>
                  <p className="text-xs text-[#F1F5F9] leading-relaxed">{hyp.hypothesis}</p>
                  <p className="text-[11px] text-[#8DA0BC] leading-relaxed">{hyp.strengthNote}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-4 space-y-3.5 text-xs">
            <div className="space-y-1.5">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#A599FF]">
                3. Alternative Explanations
              </h3>
              <ul className="space-y-1.5 text-[#CBD5E1] list-disc pl-4">
                {activeCase.alternativeExplanations.map((alt) => (
                  <li key={alt} className="leading-relaxed">
                    {alt}
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-1.5 border-t border-[#94B3DB]/12 pt-3">
              <h3 className="font-mono text-[11px] uppercase tracking-wider text-[#FCA5A5]">
                4. Explicit Evidence Gaps & Limitations
              </h3>
              <ul className="space-y-1.5 text-[#CBD5E1] list-disc pl-4">
                {activeCase.evidenceGaps.map((gap) => (
                  <li key={gap} className="leading-relaxed">
                    {gap}
                  </li>
                ))}
              </ul>
              <p className="pt-1 text-[11px] text-[#8DA0BC]">{activeCase.limitations}</p>
            </div>
          </div>
        </div>

        {/* Validation Method & Next Experiment */}
        <div className="grid grid-cols-1 gap-4 rounded-lg border border-[#2DD4BF]/25 bg-[#111B2E] p-4 md:grid-cols-2 text-xs">
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF]">
              <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Required Validation Method</span>
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">{activeCase.validationMethod}</p>
          </div>
          <div className="space-y-1">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#A599FF]">
              Recommended Next Experiment
            </div>
            <p className="text-[#F1F5F9] leading-relaxed">{activeCase.recommendedNextExperiment}</p>
          </div>
        </div>

        {/* Clickable Supporting Records */}
        <div className="flex flex-wrap items-center gap-2 border-t border-[#94B3DB]/14 pt-3.5">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#8DA0BC]">
            <FileSearch className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>Supporting Synthetic Records (Click to Inspect):</span>
          </span>
          {activeCase.supportingRecords.length === 0 ? (
            <span className="font-mono text-xs text-[#7E92AF]">
              No matching records in active date window.
            </span>
          ) : (
            activeCase.supportingRecords.map((rec) => (
              <button
                key={`${rec.entityKey}-${rec.recordId}`}
                type="button"
                onClick={() => onInspectRecord(rec)}
                className="rounded border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1 font-mono text-[11px] text-[#2DD4BF] hover:border-[#2DD4BF]/60 hover:bg-[#1D2B42] cursor-pointer transition-colors"
              >
                {rec.label}
              </button>
            ))
          )}
        </div>
      </article>
    </div>
  );
}
