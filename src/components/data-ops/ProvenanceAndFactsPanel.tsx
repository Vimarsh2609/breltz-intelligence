import React, { useState } from 'react';
import { BookOpen, Calculator, FlaskConical, HelpCircle } from 'lucide-react';
import type {
  FutureMetricContract,
  ReferenceFact,
  SyntheticAssumption,
  UnverifiedHypothesis,
} from '../../data';

interface ProvenanceAndFactsPanelProps {
  referenceFacts: readonly ReferenceFact[];
  syntheticAssumptions: readonly SyntheticAssumption[];
  futureMetricContracts: readonly FutureMetricContract[];
  unverifiedHypotheses: readonly UnverifiedHypothesis[];
}

export function ProvenanceAndFactsPanel({
  referenceFacts,
  syntheticAssumptions,
  futureMetricContracts,
  unverifiedHypotheses,
}: ProvenanceAndFactsPanelProps) {
  const [categoryFilter, setCategoryFilter] = useState<string>('All');
  const categories = [
    'All',
    'Revenue & Channel Mix',
    'Marketing & Payments',
    'Returns & RTO',
    'Product & Content',
    'Reverse Logistics',
  ];

  const visibleFacts =
    categoryFilter === 'All'
      ? referenceFacts
      : referenceFacts.filter((f) => f.category === categoryFilter);

  return (
    <div className="space-y-6">
      {/* Section A: Discovery Call Reference Facts */}
      <section className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] overflow-hidden">
        <div className="flex flex-col gap-3 px-5 py-4 border-b border-[#94B3DB]/14 bg-[#111B2E] lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-2.5">
            <BookOpen className="mt-0.5 h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                  A. Discovery Call Reference Facts
                </h2>
                <span className="rounded border border-[#12B8A6]/30 bg-[#12B8A6]/12 px-2 py-0.5 font-mono text-[10.5px] text-[#5EEAD4]">
                  Transcript Context · Non-Synthetic
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#A8B6CC]">
                Factual context captured from the Breltz × Hawky.ai discovery call. Strictly
                isolated from synthetic transaction records and never presented as an ingested
                operational ledger.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`h-7 rounded-md px-2.5 text-[11px] font-medium transition-colors cursor-pointer ${
                  categoryFilter === cat
                    ? 'border border-[#12B8A6]/40 bg-[#12B8A6]/15 text-[#5EEAD4]'
                    : 'border border-[#94B3DB]/14 bg-[#17243A] text-[#A8B6CC] hover:text-[#F1F5F9]'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#94B3DB]/14 bg-[#131F33] text-xs font-medium text-[#A8B6CC]">
                <th className="h-9 px-4">ID</th>
                <th className="h-9 px-4">Category</th>
                <th className="h-9 px-4">Reference Point</th>
                <th className="h-9 px-4">Discovery Figure / Fact</th>
                <th className="h-9 px-4">Context</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/10 text-xs">
              {visibleFacts.map((fact) => (
                <tr key={fact.id} className="hover:bg-[#1D2B42]/45 transition-colors">
                  <td className="px-4 py-3 font-mono text-[11px] text-[#8DA0BC] whitespace-nowrap">
                    {fact.id}
                  </td>
                  <td className="px-4 py-3 text-[#A599FF] whitespace-nowrap">{fact.category}</td>
                  <td className="px-4 py-3 font-medium text-[#F1F5F9]">{fact.metric}</td>
                  <td className="px-4 py-3 font-mono text-xs text-[#2DD4BF] whitespace-nowrap">
                    {fact.reportedValue}
                  </td>
                  <td className="px-4 py-3 text-[#A8B6CC]">{fact.contextNote}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section B & D Side-by-Side: Synthetic Assumptions + Unverified Hypotheses */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <section className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] overflow-hidden">
          <div className="flex items-start gap-2.5 px-5 py-4 border-b border-[#94B3DB]/14 bg-[#111B2E]">
            <FlaskConical className="mt-0.5 h-4 w-4 text-[#7C6CF2] shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                B. Synthetic Prototype Assumptions
              </h3>
              <p className="mt-0.5 text-xs text-[#A8B6CC]">
                Explicit prototype design parameters where operational details were not established
                in the discovery call.
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#94B3DB]/10">
            {syntheticAssumptions.map((item) => (
              <div key={item.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium text-[#F1F5F9]">{item.area}</span>
                  <span className="font-mono text-[10.5px] text-[#8DA0BC]">{item.id}</span>
                </div>
                <p className="mt-1 text-xs text-[#CBD5E1]">{item.assumption}</p>
                <p className="mt-1 text-[11.5px] text-[#8DA0BC]">{item.rationale}</p>
              </div>
            ))}
          </div>
        </section>

        <section className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] overflow-hidden">
          <div className="flex items-start gap-2.5 px-5 py-4 border-b border-[#94B3DB]/14 bg-[#111B2E]">
            <HelpCircle className="mt-0.5 h-4 w-4 text-[#F5B942] shrink-0" aria-hidden="true" />
            <div>
              <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                D. Unverified Hypotheses (Awaiting Empirical Analysis)
              </h3>
              <p className="mt-0.5 text-xs text-[#A8B6CC]">
                Hypotheses noted during discovery that must be empirically tested in later analytics
                stages rather than assumed true.
              </p>
            </div>
          </div>
          <div className="divide-y divide-[#94B3DB]/10">
            {unverifiedHypotheses.map((item) => (
              <div key={item.id} className="px-5 py-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-[#F5B942]">{item.id}</span>
                  <span className="text-[11px] text-[#8DA0BC]">
                    {item.relatedModules.join(' · ')}
                  </span>
                </div>
                <p className="mt-1 text-xs font-medium text-[#F1F5F9]">{item.hypothesis}</p>
                <p className="mt-1 text-[11.5px] text-[#A8B6CC]">
                  Validation required: {item.validationRequired}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Section C: Future Derived Metric Contracts */}
      <section className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] overflow-hidden">
        <div className="flex items-start gap-2.5 px-5 py-4 border-b border-[#94B3DB]/14 bg-[#111B2E]">
          <Calculator className="mt-0.5 h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              C. Future Derived Metric Contracts (Prepared for Stage 3+)
            </h3>
            <p className="mt-0.5 text-xs text-[#A8B6CC]">
              Canonical financial and return metric formulas whose backing fields are now prepared
              in the synthetic schema. Not calculated or displayed as final business results in
              Stage 2.
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-4 p-5 md:grid-cols-2">
          {futureMetricContracts.map((contract) => (
            <div
              key={contract.id}
              className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-4 space-y-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-display text-[13px] font-semibold text-[#F1F5F9]">
                  {contract.metricName}
                </span>
                <span className="font-mono text-[10.5px] text-[#A599FF]">{contract.id}</span>
              </div>
              <div className="rounded border border-[#94B3DB]/12 bg-[#0B1220] px-3 py-2 font-mono text-[11.5px] text-[#5EEAD4]">
                {contract.formulaDefinition}
              </div>
              <div className="text-[11.5px] text-[#A8B6CC]">
                <strong className="text-[#E2E8F0]">Guardrails:</strong> {contract.guardrails}
              </div>
              <div className="text-[11px] font-mono text-[#71829C]">{contract.stageStatus}</div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
