import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Lock,
  ShieldAlert,
  Sliders,
} from 'lucide-react';
import type {
  DataQualityIndicator,
  EvaluatedDqThresholdRule,
  MetricReconciliationReport,
  ReconciliationCategory,
} from '../../analytics';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface ReconciliationDataQualityTabProps {
  reconciliation: MetricReconciliationReport;
  evaluatedDqRules: EvaluatedDqThresholdRule[];
  windowLabel: string;
  canEditThresholds: boolean;
  onUpdateThreshold: (policyId: string, warningThreshold: number, breachThreshold: number) => void;
  onInspectDqm: (dqm: DataQualityIndicator) => void;
  onOpenDataIntegrations: () => void;
}

const RECONCILIATION_CATEGORIES: readonly ReconciliationCategory[] = [
  'Mathematical Reconciliation',
  'Referential Integrity',
  'Data Completeness',
  'Metric-Definition Compliance',
  'Financial Assumption Validation',
];

interface ReconciliationTableRow extends Record<string, unknown> {
  id: string;
  category: ReconciliationCategory;
  name: string;
  status: string;
  leftLabel: string;
  leftValue: number;
  rightLabel: string;
  rightValue: number;
  delta: number;
  detail: string;
}

export function ReconciliationDataQualityTab({
  reconciliation,
  evaluatedDqRules,
  windowLabel,
  canEditThresholds,
  onUpdateThreshold,
  onInspectDqm,
  onOpenDataIntegrations,
}: ReconciliationDataQualityTabProps) {
  const [selectedCategory, setSelectedCategory] = useState<'All' | ReconciliationCategory>('All');
  const [statusFilter, setStatusFilter] = useState<'All' | 'Passed' | 'Warning' | 'Failed'>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [editingRuleId, setEditingRuleId] = useState<string | null>(null);
  const [draftWarning, setDraftWarning] = useState<string>('');
  const [draftBreach, setDraftBreach] = useState<string>('');

  const categoryCounts = useMemo(() => {
    const map = new Map<
      ReconciliationCategory,
      { total: number; passed: number; warning: number; failed: number }
    >();
    for (const cat of RECONCILIATION_CATEGORIES) {
      map.set(cat, { total: 0, passed: 0, warning: 0, failed: 0 });
    }
    for (const chk of reconciliation.checks) {
      const entry = map.get(chk.category);
      if (entry) {
        entry.total += 1;
        if (chk.status === 'Passed') entry.passed += 1;
        else if (chk.status === 'Warning') entry.warning += 1;
        else entry.failed += 1;
      }
    }
    return map;
  }, [reconciliation.checks]);

  const reconciliationRows = useMemo<ReconciliationTableRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return reconciliation.checks
      .filter((c) => selectedCategory === 'All' || c.category === selectedCategory)
      .filter((c) => statusFilter === 'All' || c.status === statusFilter)
      .filter(
        (c) =>
          !q ||
          c.id.toLowerCase().includes(q) ||
          c.name.toLowerCase().includes(q) ||
          c.detail.toLowerCase().includes(q)
      )
      .map((c) => ({ ...c }));
  }, [reconciliation.checks, selectedCategory, statusFilter, searchQuery]);

  const reconciliationColumns = useMemo<DataTableColumn<ReconciliationTableRow>[]>(
    () => [
      {
        key: 'id',
        label: 'Check',
        render: (_v, row) => (
          <div className="whitespace-nowrap">
            <div className="font-mono text-xs text-[#2DD4BF]">{row.id}</div>
            <div className="mt-0.5 text-[10.5px] font-medium text-[#A599FF]">{row.category}</div>
          </div>
        ),
      },
      {
        key: 'name',
        label: 'Check Rule & Live Evidence',
        render: (_v, row) => (
          <div className="max-w-md whitespace-normal">
            <div className="font-medium text-[#F1F5F9]">{row.name}</div>
            <div className="text-[11px] text-[#8DA0BC]">{row.detail}</div>
          </div>
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (v) => (
          <span
            className={
              v === 'Passed'
                ? 'inline-flex items-center gap-1 font-mono text-xs text-[#2DD4BF]'
                : v === 'Warning'
                  ? 'inline-flex items-center gap-1 font-mono text-xs text-[#F5B942]'
                  : 'inline-flex items-center gap-1 font-mono text-xs text-[#FCA5A5]'
            }
          >
            {v === 'Passed' ? (
              <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>{String(v)}</span>
          </span>
        ),
      },
      {
        key: 'leftValue',
        label: 'Reconciled Totals (Left vs. Right)',
        align: 'right',
        render: (_v, row) => (
          <div className="text-right space-y-0.5 whitespace-nowrap">
            <div className="font-mono text-xs text-[#E2E8F0]">
              {row.leftValue.toLocaleString('en-IN')}{' '}
              <span className="text-[10.5px] text-[#7E92AF]">({row.leftLabel})</span>
            </div>
            <div className="font-mono text-[11px] text-[#94A3B8]">
              vs. {row.rightValue.toLocaleString('en-IN')}{' '}
              <span className="text-[10px] text-[#64748B]">({row.rightLabel})</span>
            </div>
          </div>
        ),
      },
      {
        key: 'delta',
        label: 'Delta',
        align: 'right',
        render: (v, row) => (
          <span
            className={
              row.status === 'Passed'
                ? 'font-mono text-xs text-[#2DD4BF]'
                : row.status === 'Warning'
                  ? 'font-mono text-xs text-[#F5B942]'
                  : 'font-mono text-xs text-[#FCA5A5]'
            }
          >
            {Number(v).toLocaleString('en-IN')}
          </span>
        ),
      },
    ],
    []
  );

  const startEditRule = (rule: EvaluatedDqThresholdRule) => {
    setEditingRuleId(rule.policy.id);
    setDraftWarning(String(rule.policy.warningThreshold));
    setDraftBreach(String(rule.policy.breachThreshold));
  };

  const commitEditRule = (policyId: string) => {
    const w = Number(draftWarning);
    const b = Number(draftBreach);
    if (!Number.isFinite(w) || !Number.isFinite(b)) return;
    onUpdateThreshold(policyId, w, b);
    setEditingRuleId(null);
  };

  return (
    <div className="space-y-6">
      {/* Scope Disclaimer */}
      <div
        role="note"
        className="flex items-start justify-between gap-4 rounded-lg border border-[#F5B942]/30 bg-[#F5B942]/8 px-4 py-3 text-xs text-[#FDE68A]"
      >
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B942]" aria-hidden="true" />
          <div className="space-y-0.5">
            <div className="font-semibold text-[#FEF3C7]">
              Scope of Automated Integrity Verification (19 Checks · 5 Categories)
            </div>
            <p className="leading-relaxed text-[#E2E8F0]">{reconciliation.integrityDisclaimer}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onOpenDataIntegrations}
          className="shrink-0 inline-flex items-center gap-1 rounded-md border border-[#94B3DB]/28 bg-[#111B2E] px-2.5 py-1.5 text-[11px] font-medium text-[#5EEAD4] hover:border-[#12B8A6]/45 cursor-pointer"
        >
          <span>Step 9 DQ Studio</span>
          <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>

      {/* Category + Status + Search Filter Controls */}
      <div className="space-y-3 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="text-[11px] font-medium uppercase tracking-[0.06em] text-[#8DA0BC]">
            Filter 19 Automated Reconciliation Checks
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="recon-search" className="sr-only">
              Search reconciliation checks
            </label>
            <input
              id="recon-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search check ID or rule..."
              className="w-52 rounded-md border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#12B8A6]/55 focus:outline-none"
            />
            <label htmlFor="recon-status-filter" className="sr-only">
              Filter by check status
            </label>
            <select
              id="recon-status-filter"
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(e.target.value as 'All' | 'Passed' | 'Warning' | 'Failed')
              }
              className="rounded-md border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1 text-xs text-[#E2E8F0] focus:border-[#12B8A6]/55 focus:outline-none"
            >
              <option value="All">All Statuses</option>
              <option value="Passed">Passed Only</option>
              <option value="Warning">Warnings Only</option>
              <option value="Failed">Failed Only</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory('All')}
            className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              selectedCategory === 'All'
                ? 'border-[#12B8A6]/45 bg-[#12B8A6]/14 text-[#5EEAD4]'
                : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
            }`}
          >
            All Categories ({reconciliation.checks.length})
          </button>
          {RECONCILIATION_CATEGORIES.map((cat) => {
            const stats = categoryCounts.get(cat);
            const isSelected = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#12B8A6]/45 bg-[#12B8A6]/14 text-[#5EEAD4]'
                    : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
                }`}
              >
                <span>{cat}</span>
                {stats && (
                  <span className="ml-1.5 font-mono text-[10.5px] text-[#8DA0BC]">
                    ({stats.passed}P{stats.warning > 0 ? `·${stats.warning}W` : ''}
                    {stats.failed > 0 ? `·${stats.failed}F` : ''})
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <DataTable
        state="ready"
        title={`Automated Reconciliation Checks (${selectedCategory} · ${reconciliationRows.length} shown)`}
        description="Verifies Mathematical Reconciliation, Referential Integrity, Data Completeness, Metric-Definition Compliance, and Financial Assumption Validation across the active reporting window."
        columns={reconciliationColumns}
        rows={reconciliationRows}
        rowKey={(row) => row.id}
        pageSize={20}
      />

      {/* Configurable Data-Quality SLA Threshold Policies */}
      <section
        aria-labelledby="custom-dq-sla-heading"
        className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="custom-dq-sla-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
            >
              <Sliders className="h-4 w-4 text-[#A599FF]" aria-hidden="true" />
              <span>Configurable Data-Quality SLA Threshold Policies ({evaluatedDqRules.length})</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Live evaluation of operational and data-completeness tolerances against the active reporting slice. Edits are RBAC-gated to Operations and Data Administrator.
            </p>
          </div>
          {!canEditThresholds && (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-2.5 py-1 text-[11px] text-[#FDE68A]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Read-only for active role</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
          {evaluatedDqRules.map((rule) => {
            const isEditing = editingRuleId === rule.policy.id;
            const statusClasses =
              rule.status === 'Compliant'
                ? 'text-[#2DD4BF] border-[#12B8A6]/30'
                : rule.status === 'Warning'
                  ? 'text-[#F5B942] border-[#F5B942]/35'
                  : rule.status === 'Breach'
                    ? 'text-[#FCA5A5] border-[#F87171]/40'
                    : 'text-[#8DA0BC] border-[#94B3DB]/20';
            const opLabel = rule.policy.direction === 'max' ? '≤' : '≥';

            return (
              <div
                key={rule.policy.id}
                className={`rounded-md border bg-[#111B2E] p-4 space-y-3 ${statusClasses.split(' ')[1]}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[10.5px] text-[#A599FF]">
                        {rule.policy.id}
                      </span>
                      <span className="text-[10.5px] text-[#64748B]">·</span>
                      <span className="font-mono text-[10.5px] text-[#8DA0BC]">
                        Owner: {rule.policy.ownerRole}
                      </span>
                    </div>
                    <h4 className="mt-0.5 text-xs font-semibold text-[#F1F5F9]">
                      {rule.policy.label}
                    </h4>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="font-display text-lg font-semibold tabular-nums text-[#F1F5F9]">
                      {rule.liveFormatted}
                    </div>
                    <div className={`font-mono text-[11px] font-medium ${statusClasses.split(' ')[0]}`}>
                      {rule.status}
                    </div>
                  </div>
                </div>

                <p className="text-[11.5px] leading-relaxed text-[#94A3B8]">{rule.detail}</p>

                {isEditing ? (
                  <div className="flex flex-wrap items-end gap-2.5 border-t border-[#94B3DB]/14 pt-3">
                    <div>
                      <label
                        htmlFor={`warn-${rule.policy.id}`}
                        className="block text-[10.5px] text-[#8DA0BC] mb-1"
                      >
                        Warning ({rule.policy.unit})
                      </label>
                      <input
                        id={`warn-${rule.policy.id}`}
                        type="number"
                        step={rule.policy.unit === 'days' ? '0.5' : '1'}
                        value={draftWarning}
                        onChange={(e) => setDraftWarning(e.target.value)}
                        className="w-24 rounded border border-[#94B3DB]/28 bg-[#17243A] px-2 py-1 font-mono text-xs text-[#F1F5F9]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor={`breach-${rule.policy.id}`}
                        className="block text-[10.5px] text-[#8DA0BC] mb-1"
                      >
                        Breach ({rule.policy.unit})
                      </label>
                      <input
                        id={`breach-${rule.policy.id}`}
                        type="number"
                        step={rule.policy.unit === 'days' ? '0.5' : '1'}
                        value={draftBreach}
                        onChange={(e) => setDraftBreach(e.target.value)}
                        className="w-24 rounded border border-[#94B3DB]/28 bg-[#17243A] px-2 py-1 font-mono text-xs text-[#F1F5F9]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => commitEditRule(rule.policy.id)}
                      className="rounded-md border border-[#12B8A6]/45 bg-[#12B8A6]/18 px-3 py-1 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/25 cursor-pointer"
                    >
                      Save SLA
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingRuleId(null)}
                      className="rounded-md border border-[#94B3DB]/20 px-2.5 py-1 text-xs text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center justify-between gap-3 border-t border-[#94B3DB]/14 pt-2.5 text-[11px]">
                    <span className="font-mono text-[#8DA0BC]">
                      Warn: {opLabel} {rule.policy.warningThreshold}
                      {rule.policy.unit === 'days' ? ' days' : rule.policy.unit} · Breach:{' '}
                      {opLabel} {rule.policy.breachThreshold}
                      {rule.policy.unit === 'days' ? ' days' : rule.policy.unit}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditRule(rule)}
                      className="text-xs font-medium text-[#5EEAD4] hover:text-[#2DD4BF] cursor-pointer"
                    >
                      Edit Thresholds
                    </button>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Live Record-Traceable Data-Quality Monitoring (8 Monitors) */}
      <section className="space-y-3" aria-labelledby="dqm-section-heading">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3
              id="dqm-section-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
            >
              <Activity className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>
                Live Data-Quality Monitoring ({reconciliation.dataQualityIndicators.length} Record-Level Scans)
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Computed directly from active-window synthetic records. Monitors with affected records expose direct drill-down into sample rows.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#8DA0BC]">Window: {windowLabel}</span>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-4">
          {reconciliation.dataQualityIndicators.map((dqm) => {
            const statusColor =
              dqm.status === 'Healthy'
                ? 'text-[#2DD4BF] border-[#12B8A6]/25'
                : dqm.status === 'Warning'
                  ? 'text-[#F5B942] border-[#F5B942]/30'
                  : 'text-[#FCA5A5] border-[#F87171]/35';
            const canInspect = Boolean(dqm.recordEntity && dqm.sampleRecordIds.length > 0);
            return (
              <article
                key={dqm.id}
                className={`flex flex-col justify-between rounded-lg border bg-[#17243A] p-4 ${statusColor.split(' ')[1]}`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#8DA0BC]">{dqm.id}</span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[11px] font-medium ${statusColor.split(' ')[0]}`}
                    >
                      {dqm.status === 'Healthy' ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
                      )}
                      <span>{dqm.status}</span>
                    </span>
                  </div>

                  <h4 className="text-xs font-semibold text-[#F1F5F9] leading-snug">{dqm.label}</h4>

                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-xl font-semibold tabular-nums text-[#F1F5F9]">
                      {dqm.count.toLocaleString('en-IN')}
                    </span>
                    <span className="font-mono text-[11px] text-[#8DA0BC]">
                      / {dqm.totalEvaluated.toLocaleString('en-IN')}
                      {dqm.pct !== null ? ` (${dqm.pct.toFixed(1)}%)` : ''}
                    </span>
                  </div>

                  <div className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#7E92AF]">
                    {dqm.classification}
                  </div>

                  <p className="text-[11.5px] leading-relaxed text-[#94A3B8]">{dqm.detail}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#94B3DB]/12 flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-[#64748B]">{dqm.category}</span>
                  {canInspect ? (
                    <button
                      type="button"
                      onClick={() => onInspectDqm(dqm)}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#5EEAD4] hover:text-[#2DD4BF] cursor-pointer"
                    >
                      <span>Inspect Sample</span>
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </button>
                  ) : (
                    <span className="text-[10.5px] text-[#64748B]">0 anomalies</span>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      </section>
    </div>
  );
}
