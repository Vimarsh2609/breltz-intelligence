import React from 'react';
import { ArrowRight, ArrowUpRight, FileSearch, Link2 } from 'lucide-react';
import type {
  CrossFunctionalOpportunity,
  EvidenceRecordRef,
  ModuleHandoffTarget,
} from '../../analytics';

interface OpportunityExplorerPanelProps {
  opportunities: CrossFunctionalOpportunity[];
  onInspectRecord: (ref: EvidenceRecordRef) => void;
  onNavigateHandoff: (handoff: ModuleHandoffTarget) => void;
}

export function OpportunityExplorerPanel({
  opportunities,
  onInspectRecord,
  onNavigateHandoff,
}: OpportunityExplorerPanelProps) {
  return (
    <div className="space-y-5">
      <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] px-4 py-3 text-xs text-[#CBD5E1] flex items-start gap-2.5">
        <Link2 className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[#F1F5F9]">Verified Cross-Functional Chains Only:</strong> Each
          opportunity traces connected evidence across Marketing, Product & Content, Customer
          Experience, Returns, Operations & Warehouse QC, and Financial Margin. Missing foreign keys
          (e.g., unlinked WhatsApp tickets or Missing UTM orders) are explicitly disclosed and never
          fabricated.
        </p>
      </div>

      <div className="space-y-5">
        {opportunities.map((opp) => (
          <article
            key={opp.id}
            className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-4"
          >
            {/* Header */}
            <div className="flex flex-col gap-3 border-b border-[#94B3DB]/14 pb-4 lg:flex-row lg:items-start lg:justify-between">
              <div className="space-y-1.5 min-w-0">
                <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px]">
                  <span className="text-[#2DD4BF] font-semibold">{opp.id}</span>
                  <span className="text-[#4B5F7E]">·</span>
                  <span className="text-[#CBD5E1]">
                    {opp.affectedDepartments.join(' → ')}
                  </span>
                  <span className="text-[#4B5F7E]">·</span>
                  <span className="text-[#8DA0BC]">Confidence: {opp.confidence}</span>
                  <span className="text-[#4B5F7E]">·</span>
                  <span className="text-[#8DA0BC] tabular-nums">
                    {opp.connectedEntityCount.toLocaleString('en-IN')} connected records
                  </span>
                </div>
                <h2 className="font-display text-base font-semibold text-[#F1F5F9]">
                  {opp.title}
                </h2>
                <p className="text-xs text-[#CBD5E1] leading-relaxed">{opp.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => onNavigateHandoff(opp.primaryHandoff)}
                className="inline-flex items-center gap-1.5 rounded border border-[#2DD4BF]/40 bg-[#111B2E] px-3 py-1.5 text-xs font-medium text-[#2DD4BF] hover:border-[#2DD4BF] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <span>Open {opp.primaryHandoff.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {/* Related KPI Strip */}
            <div
              className={`grid grid-cols-1 gap-2.5 ${
                opp.relatedKpis.length === 3 ? 'sm:grid-cols-3' : 'sm:grid-cols-2 lg:grid-cols-4'
              }`}
            >
              {opp.relatedKpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded border border-[#94B3DB]/14 bg-[#111B2E] px-3 py-2"
                >
                  <div className="text-[10.5px] text-[#8DA0BC]">{kpi.label}</div>
                  <div className="mt-0.5 font-display text-sm font-semibold text-[#F1F5F9] tabular-nums">
                    {kpi.value}
                  </div>
                </div>
              ))}
            </div>

            {/* Connected Multi-Department Chain Steps */}
            <div className="space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                Connected Cross-Functional Evidence Chain
              </div>
              <div className="grid grid-cols-1 gap-2.5 lg:grid-cols-4">
                {opp.steps.map((step, index) => (
                  <div
                    key={`${opp.id}-step-${step.stepNumber}`}
                    className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-3 flex flex-col justify-between gap-2.5"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1 font-mono text-[10px]">
                        <span className="text-[#2DD4BF]">
                          Step {step.stepNumber} · {step.department}
                        </span>
                        {index < opp.steps.length - 1 && (
                          <ArrowRight
                            className="h-3 w-3 text-[#4B5F7E] hidden lg:block"
                            aria-hidden="true"
                          />
                        )}
                      </div>
                      <div className="text-xs font-semibold text-[#F1F5F9] leading-snug">
                        {step.stageLabel}
                      </div>
                      <div className="font-mono text-sm font-semibold text-[#A599FF] tabular-nums">
                        {step.metricValue}
                      </div>
                      <p className="text-[11px] text-[#CBD5E1] leading-snug">
                        {step.observedSignal}
                      </p>
                    </div>

                    <div className="border-t border-[#94B3DB]/12 pt-2 flex flex-wrap items-center justify-between gap-1.5">
                      <span className="font-mono text-[9.5px] text-[#8DA0BC]">
                        {step.classification}
                      </span>
                      <button
                        type="button"
                        onClick={() => onNavigateHandoff(step.targetModule)}
                        className="inline-flex items-center gap-0.5 font-mono text-[10.5px] text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        <span>{step.targetModule.label}</span>
                        <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Operational, Financial, Intervention & Missing-Link Transparency */}
            <div className="grid grid-cols-1 gap-3 border-t border-[#94B3DB]/12 pt-3.5 md:grid-cols-3 text-xs">
              <div className="space-y-1">
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#F5B942]">
                  Operational Consequences
                </div>
                <p className="text-[#CBD5E1] leading-relaxed">{opp.operationalConsequences}</p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#FCA5A5]">
                  Financial Implications
                </div>
                <p className="text-[#CBD5E1] leading-relaxed">{opp.financialImplications}</p>
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF]">
                  Coordinated Intervention
                </div>
                <p className="text-[#E2E8F0] leading-relaxed">{opp.recommendedIntervention}</p>
              </div>
            </div>

            {/* Missing Relationship Disclosure & Clickable Records */}
            <div className="flex flex-col gap-2.5 border-t border-[#94B3DB]/12 pt-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="text-[11px] text-[#8DA0BC] leading-relaxed">
                <span className="font-mono text-[#F5B942]">Linkage Disclosure: </span>
                {opp.missingRelationshipNote}
              </div>

              <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                <FileSearch className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                {opp.evidenceRecords.slice(0, 4).map((ref) => (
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
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
