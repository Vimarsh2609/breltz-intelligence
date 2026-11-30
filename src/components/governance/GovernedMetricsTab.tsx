import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Layers, ShieldCheck } from 'lucide-react';
import type { GovernedMetricRow } from '../../analytics';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface GovernedMetricsTabProps {
  governedMetrics: GovernedMetricRow[];
  onSelectMetric: (metric: GovernedMetricRow) => void;
}

interface GovernedMetricTableRow extends Record<string, unknown> {
  id: string;
  name: string;
  category: string;
  liveValue: string;
  numeratorDenominator: string;
  formula: string;
  recordGrain: string;
  exclusions: string;
  dependentModuleCount: number;
  confidence: string;
}

const SEMANTIC_GUARDRAILS = [
  {
    id: 'SEM-01',
    title: 'Zero-Denominator N/A Safety',
    rule: 'Every rate or ratio uses safePercent() / safeRatio() and returns N/A when denominator = 0 — never Infinity, NaN, or fabricated 0%.',
  },
  {
    id: 'SEM-02',
    title: 'Strict Customer Return vs. COD RTO Isolation',
    rule: 'Customer-Initiated Returns use Eligible Delivered Orders; Courier RTO uses Dispatched COD Orders. Never blended in one rate.',
  },
  {
    id: 'SEM-03',
    title: 'Multi-Variant Basket Overlap Accounting',
    rule: 'Product-line distinct order counts explicitly track multi-variant basket overlap (REC-11) while line-item and unit grains remain 100% additive.',
  },
  {
    id: 'SEM-04',
    title: 'Uninspected Return Isolation',
    rule: 'Pending QC, In-Transit, and Awaiting Pickup units are isolated from QC pass/fail percentages (DEF-02) and tracked separately as Blocked Capital.',
  },
];

export function GovernedMetricsTab({
  governedMetrics,
  onSelectMetric,
}: GovernedMetricsTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  const categories = useMemo(() => {
    const set = new Set<string>();
    for (const gm of governedMetrics) set.add(gm.definition.category);
    return ['All', ...Array.from(set)];
  }, [governedMetrics]);

  const metricById = useMemo(() => {
    const map = new Map<string, GovernedMetricRow>();
    for (const gm of governedMetrics) map.set(gm.definition.id, gm);
    return map;
  }, [governedMetrics]);

  const filteredRows = useMemo<GovernedMetricTableRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return governedMetrics
      .filter((gm) => selectedCategory === 'All' || gm.definition.category === selectedCategory)
      .filter(
        (gm) =>
          !q ||
          gm.definition.id.toLowerCase().includes(q) ||
          gm.definition.name.toLowerCase().includes(q) ||
          gm.definition.formula.toLowerCase().includes(q)
      )
      .map((gm) => ({
        id: gm.definition.id,
        name: gm.definition.name,
        category: gm.definition.category,
        liveValue: gm.liveValue,
        numeratorDenominator: `${gm.numerator.toLocaleString('en-IN')} / ${gm.denominator.toLocaleString('en-IN')}`,
        formula: gm.definition.formula,
        recordGrain: gm.definition.recordGrain,
        exclusions: gm.definition.exclusions,
        dependentModuleCount: gm.definition.dependentModules.length,
        confidence: gm.definition.confidence,
      }));
  }, [governedMetrics, selectedCategory, searchQuery]);

  const columns = useMemo<DataTableColumn<GovernedMetricTableRow>[]>(
    () => [
      {
        key: 'id',
        label: 'Metric ID',
        render: (v) => <span className="font-mono text-xs text-[#A599FF]">{String(v)}</span>,
      },
      {
        key: 'name',
        label: 'Metric & Category',
        render: (_v, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">{row.name}</div>
            <div className="text-[11px] text-[#7E92AF]">{row.category}</div>
          </div>
        ),
      },
      {
        key: 'liveValue',
        label: 'Live Value',
        align: 'right',
        render: (v) => <span className="font-mono font-semibold text-[#2DD4BF]">{String(v)}</span>,
      },
      {
        key: 'numeratorDenominator',
        label: 'Num / Denom',
        align: 'right',
        render: (v) => <span className="font-mono text-[11px] text-[#CBD5E1]">{String(v)}</span>,
      },
      {
        key: 'formula',
        label: 'Formula, Grain & Exclusions',
        render: (_v, row) => (
          <div className="max-w-md whitespace-normal">
            <div className="font-mono text-[11px] text-[#E2E8F0]">{row.formula}</div>
            <div className="text-[11px] text-[#8DA0BC]">
              Grain: {row.recordGrain} · Excl: {row.exclusions}
            </div>
          </div>
        ),
      },
      {
        key: 'dependentModuleCount',
        label: 'Consumers',
        align: 'right',
        render: (v) => (
          <span className="inline-flex items-center gap-1 font-mono text-xs text-[#5EEAD4]">
            <span>
              {Number(v)} {Number(v) === 1 ? 'module' : 'modules'}
            </span>
            <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
          </span>
        ),
      },
      { key: 'confidence', label: 'Confidence' },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Semantic Governance Policy Guardrails */}
      <section className="rounded-lg border border-[#12B8A6]/25 bg-[#17243A] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
            <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>Canonical Semantic Layer Contract (v2.1.0 Single Source of Truth)</span>
          </div>
          <span className="font-mono text-[11px] text-[#8DA0BC]">
            {governedMetrics.length} canonical definitions · Click any row for dependency explorer
          </span>
        </div>

        <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-4">
          {SEMANTIC_GUARDRAILS.map((g) => (
            <div
              key={g.id}
              className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3 space-y-1"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[10px] text-[#A599FF]">{g.id}</span>
                <CheckCircle2 className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              </div>
              <div className="text-xs font-semibold text-[#F1F5F9]">{g.title}</div>
              <p className="text-[11px] leading-relaxed text-[#8DA0BC]">{g.rule}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Layers className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                selectedCategory === cat
                  ? 'border-[#12B8A6]/45 bg-[#12B8A6]/14 text-[#5EEAD4]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
        <div>
          <label htmlFor="metric-search" className="sr-only">
            Search governed metrics
          </label>
          <input
            id="metric-search"
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filter by ID, metric, or formula..."
            className="w-56 rounded-md border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#12B8A6]/55 focus:outline-none"
          />
        </div>
      </div>

      <DataTable
        state="ready"
        title={`Governed Metrics Dictionary & Live Calculation Readout (${filteredRows.length} shown)`}
        description="Click any metric row to open the Metric Impact & Dependency Explorer drawer with formal formulas, linked assumptions, and direct navigation to consuming modules."
        columns={columns}
        rows={filteredRows}
        rowKey={(row) => row.id}
        pageSize={15}
        onRowClick={(row) => {
          const gm = metricById.get(row.id);
          if (gm) onSelectMetric(gm);
        }}
      />
    </div>
  );
}
