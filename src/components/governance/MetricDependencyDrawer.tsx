import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  Database,
  Layers,
  ShieldCheck,
} from 'lucide-react';
import {
  FINANCIAL_ASSUMPTIONS_REGISTRY,
  type GovernedMetricRow,
} from '../../analytics';
import { useRouter } from '../../context/RouterContext';
import type { ModuleId } from '../../types/platform';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

interface MetricDependencyDrawerProps {
  metric: GovernedMetricRow | null;
  windowLabel: string;
  onClose: () => void;
}

export function MetricDependencyDrawer({
  metric,
  windowLabel,
  onClose,
}: MetricDependencyDrawerProps) {
  const { navigateToModule } = useRouter();

  const linkedAssumptions = useMemo(() => {
    if (!metric) return [];
    const idSet = new Set(metric.definition.relatedAssumptionIds);
    return FINANCIAL_ASSUMPTIONS_REGISTRY.filter((a) => idSet.has(a.id));
  }, [metric]);

  const handleNavigate = (moduleId: string) => {
    onClose();
    navigateToModule(moduleId as ModuleId);
  };

  return (
    <Drawer
      open={Boolean(metric)}
      onClose={onClose}
      widthClass="max-w-2xl"
      title={
        metric
          ? `${metric.definition.id} · ${metric.definition.name}`
          : 'Metric Impact & Dependency Explorer'
      }
      subtitle={
        metric
          ? `${metric.definition.category} · Confidence: ${metric.definition.confidence} · Window: ${windowLabel}`
          : undefined
      }
      footer={
        <Button variant="primary" size="sm" onClick={onClose}>
          Close Explorer
        </Button>
      }
    >
      {metric && (
        <div className="space-y-5">
          {/* Live Calculation Readout */}
          <section className="rounded-lg border border-[#12B8A6]/30 bg-[#17243A] p-4">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8DA0BC]">
                  Active Window Value
                </div>
                <div className="mt-1 font-display text-2xl font-semibold tabular-nums text-[#2DD4BF]">
                  {metric.liveValue}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8DA0BC]">
                  Live Numerator / Denominator
                </div>
                <div className="mt-1 font-mono text-xs tabular-nums text-[#E2E8F0]">
                  {metric.numerator.toLocaleString('en-IN')} /{' '}
                  {metric.denominator.toLocaleString('en-IN')}
                </div>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-[#CBD5E1]">
              {metric.definition.businessDefinition}
            </p>
          </section>

          {/* Formal Calculation Contract */}
          <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
              <BookOpen className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              <span>Formal Calculation Contract</span>
            </div>

            <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] px-3 py-2.5 font-mono text-[11.5px] leading-relaxed text-[#5EEAD4]">
              {metric.definition.formula}
            </div>

            <dl className="divide-y divide-[#94B3DB]/12 text-xs">
              <div className="py-2">
                <dt className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                  Numerator Definition
                </dt>
                <dd className="mt-0.5 font-mono text-[11.5px] text-[#E2E8F0]">
                  {metric.definition.numeratorDef}
                </dd>
              </div>
              <div className="py-2">
                <dt className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                  Denominator Definition
                </dt>
                <dd className="mt-0.5 font-mono text-[11.5px] text-[#E2E8F0]">
                  {metric.definition.denominatorDef}
                </dd>
              </div>
              <div className="py-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                    Record Grain
                  </dt>
                  <dd className="mt-0.5 text-[#CBD5E1]">{metric.definition.recordGrain}</dd>
                </div>
                <div>
                  <dt className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                    Date Attribution Logic
                  </dt>
                  <dd className="mt-0.5 text-[#CBD5E1]">{metric.definition.dateLogic}</dd>
                </div>
              </div>
              <div className="py-2">
                <dt className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                  Inclusion Rules
                </dt>
                <dd className="mt-0.5 text-[#CBD5E1] leading-relaxed">
                  {metric.definition.inclusionRules}
                </dd>
              </div>
              <div className="py-2">
                <dt className="text-[11px] uppercase tracking-[0.05em] text-[#8DA0BC]">
                  Explicit Exclusions
                </dt>
                <dd className="mt-0.5 text-[#CBD5E1] leading-relaxed">
                  {metric.definition.exclusions}
                </dd>
              </div>
            </dl>
          </section>

          {/* Data-Quality Caveats */}
          <section className="rounded-lg border border-[#F5B942]/28 bg-[#F5B942]/6 p-3.5 text-xs">
            <div className="flex items-start gap-2.5">
              <AlertTriangle
                className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F5B942]"
                aria-hidden="true"
              />
              <div>
                <div className="font-medium text-[#FDE68A]">Data-Quality & Interpretation Caveat</div>
                <p className="mt-1 leading-relaxed text-[#CBD5E1]">
                  {metric.definition.dataQualityWarnings}
                </p>
              </div>
            </div>
          </section>

          {/* Source Entities */}
          <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
              <Database className="h-3.5 w-3.5 text-[#A599FF]" aria-hidden="true" />
              <span>Underlying Synthetic Source Entities ({metric.definition.sourceEntities.length})</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {metric.definition.sourceEntities.map((entity) => (
                <span
                  key={entity}
                  className="rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2.5 py-1 font-mono text-[11px] text-[#E2E8F0]"
                >
                  {entity}
                </span>
              ))}
            </div>
          </section>

          {/* Related Financial Assumptions */}
          <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
              <span>Dependent Financial Assumptions ({linkedAssumptions.length})</span>
            </div>
            {linkedAssumptions.length === 0 ? (
              <p className="text-xs text-[#8DA0BC]">
                This metric is computed directly from order/fulfilment/return records with no additional financial modelling assumptions.
              </p>
            ) : (
              <ul className="space-y-2">
                {linkedAssumptions.map((assump) => (
                  <li
                    key={assump.id}
                    className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] px-3 py-2.5 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] font-semibold text-[#F5B942]">
                        {assump.id} · {assump.name}
                      </span>
                      <span className="font-mono text-[10.5px] text-[#A8B6CC]">
                        {assump.classification} · {assump.value}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] leading-relaxed text-[#94A3B8]">
                      {assump.description}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Consuming Modules */}
          <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
              <Layers className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              <span>
                Consuming Modules ({metric.definition.dependentModules.length}) — Click to Navigate
              </span>
            </div>
            <ul className="space-y-1.5">
              {metric.definition.dependentModules.map((dep) => (
                <li key={dep.moduleId}>
                  <button
                    type="button"
                    onClick={() => handleNavigate(dep.moduleId)}
                    className="group flex w-full items-center justify-between gap-3 rounded-md border border-[#94B3DB]/14 bg-[#111B2E] px-3 py-2.5 text-left hover:border-[#12B8A6]/45 hover:bg-[#1D2B42] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-[#F1F5F9] group-hover:text-[#5EEAD4]">
                        {dep.label}
                      </div>
                      <div className="mt-0.5 text-[11px] text-[#8DA0BC]">{dep.usageNote}</div>
                    </div>
                    <ArrowUpRight
                      className="h-3.5 w-3.5 shrink-0 text-[#71829C] group-hover:text-[#2DD4BF]"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Drawer>
  );
}
