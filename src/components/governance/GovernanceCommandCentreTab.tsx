import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import type {
  EnterpriseTabId,
  GovernanceHealthScoreReport,
  ModuleGovernanceRow,
  PriorityGovernanceAction,
} from '../../analytics';
import type { ModuleId } from '../../types/platform';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface GovernanceCommandCentreTabProps {
  healthReport: GovernanceHealthScoreReport;
  moduleMatrix: ModuleGovernanceRow[];
  priorityActions: PriorityGovernanceAction[];
  integrityDisclaimer: string;
  onSelectTab: (tab: EnterpriseTabId) => void;
  onNavigateModule: (moduleId: ModuleId) => void;
}

interface ModuleTableRow extends Record<string, unknown> {
  moduleId: ModuleId;
  label: string;
  section: string;
  ownerRole: string;
  governedMetricCount: number;
  linkedAssumptionCount: number;
  openGovernanceWarnings: number;
  posture: string;
  epistemicBoundary: string;
}

export function GovernanceCommandCentreTab({
  healthReport,
  moduleMatrix,
  priorityActions,
  integrityDisclaimer,
  onSelectTab,
  onNavigateModule,
}: GovernanceCommandCentreTabProps) {
  const moduleRows = useMemo<ModuleTableRow[]>(
    () =>
      moduleMatrix.map((row) => ({
        moduleId: row.moduleId,
        label: row.label,
        section: row.section,
        ownerRole: row.ownerRole,
        governedMetricCount: row.governedMetricCount,
        linkedAssumptionCount: row.linkedAssumptionCount,
        openGovernanceWarnings: row.openGovernanceWarnings,
        posture: row.posture,
        epistemicBoundary: row.epistemicBoundary,
      })),
    [moduleMatrix]
  );

  const moduleColumns = useMemo<DataTableColumn<ModuleTableRow>[]>(
    () => [
      {
        key: 'label',
        label: 'Breltz Module',
        render: (_v, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">{row.label}</div>
            <div className="text-[11px] text-[#7E92AF]">{row.section}</div>
          </div>
        ),
      },
      {
        key: 'ownerRole',
        label: 'Accountable Role',
        render: (v) => <span className="font-mono text-xs text-[#CBD5E1]">{String(v)}</span>,
      },
      {
        key: 'governedMetricCount',
        label: 'Metrics',
        align: 'right',
        render: (v) => <span className="font-mono text-xs text-[#2DD4BF]">{Number(v)}</span>,
      },
      {
        key: 'linkedAssumptionCount',
        label: 'Assumptions',
        align: 'right',
        render: (v) => <span className="font-mono text-xs text-[#A599FF]">{Number(v)}</span>,
      },
      {
        key: 'posture',
        label: 'Governance Posture',
        render: (_v, row) => {
          const isClean = row.posture === 'Governed';
          const isReview = row.posture === 'Review Needed';
          return (
            <span
              className={`inline-flex items-center gap-1 font-mono text-xs ${
                isClean
                  ? 'text-[#2DD4BF]'
                  : isReview
                    ? 'text-[#FCA5A5]'
                    : 'text-[#F5B942]'
              }`}
            >
              {isClean ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {row.posture}
                {row.openGovernanceWarnings > 0 ? ` (${row.openGovernanceWarnings})` : ''}
              </span>
            </span>
          );
        },
      },
      {
        key: 'epistemicBoundary',
        label: 'Key Governance & Epistemic Boundary',
        render: (v) => (
          <div className="max-w-md whitespace-normal text-[11.5px] leading-relaxed text-[#94A3B8]">
            {String(v)}
          </div>
        ),
      },
      {
        key: 'moduleId',
        label: 'Open',
        align: 'right',
        render: (_v, row) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onNavigateModule(row.moduleId);
            }}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5EEAD4] hover:text-[#2DD4BF] cursor-pointer whitespace-nowrap"
          >
            <span>Open</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        ),
      },
    ],
    [onNavigateModule]
  );

  return (
    <div className="space-y-6">
      {/* Scope Disclaimer */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-lg border border-[#F5B942]/30 bg-[#F5B942]/8 px-4 py-3 text-xs text-[#FDE68A]"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B942]" aria-hidden="true" />
        <div className="space-y-0.5">
          <div className="font-semibold text-[#FEF3C7]">
            Enterprise Control Centre Scope &amp; Prototype Disclosure
          </div>
          <p className="leading-relaxed text-[#E2E8F0]">{integrityDisclaimer}</p>
        </div>
      </div>

      {/* Composite Governance Health Score + 5 Weighted Pillars */}
      <section
        aria-labelledby="governance-health-heading"
        className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#94B3DB]/14 pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <h2
                id="governance-health-heading"
                className="font-display text-sm font-semibold text-[#F1F5F9]"
              >
                Composite Governance Health Index (5 Weighted Pillars)
              </h2>
            </div>
            <p className="text-xs text-[#94A3B8]">
              Deterministic weighted index computed directly from the 19 automated integrity checks, 8 live DQM monitors, custom SLA rules, financial sign-offs, and RBAC/privacy controls.
            </p>
          </div>
          <div className="flex items-baseline gap-3 rounded-md border border-[#12B8A6]/35 bg-[#111B2E] px-4 py-2.5">
            <span className="font-display text-3xl font-semibold tabular-nums text-[#2DD4BF]">
              {healthReport.overallScore}
              <span className="text-sm text-[#8DA0BC]">/100</span>
            </span>
            <span className="text-xs font-medium text-[#E2E8F0]">{healthReport.grade}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {healthReport.pillars.map((pillar) => {
            const barColor =
              pillar.status === 'Strong'
                ? 'bg-[#12B8A6]'
                : pillar.status === 'Attention'
                  ? 'bg-[#F5B942]'
                  : 'bg-[#F87171]';
            const scoreColor =
              pillar.status === 'Strong'
                ? 'text-[#2DD4BF]'
                : pillar.status === 'Attention'
                  ? 'text-[#F5B942]'
                  : 'text-[#FCA5A5]';

            return (
              <button
                key={pillar.id}
                type="button"
                onClick={() => onSelectTab(pillar.targetTab)}
                className="group flex flex-col justify-between rounded-md border border-[#94B3DB]/16 bg-[#111B2E] p-3.5 text-left hover:border-[#12B8A6]/45 transition-colors cursor-pointer"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10.5px] text-[#8DA0BC]">
                      Weight {pillar.weightPct}%
                    </span>
                    <span className={`font-mono text-sm font-semibold tabular-nums ${scoreColor}`}>
                      {pillar.score}%
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-[#F1F5F9] group-hover:text-[#5EEAD4]">
                    {pillar.label}
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-[#1D2B42]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                      style={{ width: `${pillar.score}%` }}
                    />
                  </div>
                </div>
                <p className="mt-2.5 text-[11px] leading-snug text-[#8DA0BC]">{pillar.summary}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Priority Governance Action Queue */}
      <section
        aria-labelledby="priority-governance-queue-heading"
        className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3.5"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3
              id="priority-governance-queue-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9]"
            >
              Priority Governance Action Queue ({priorityActions.length})
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Open sign-offs, intentional synthetic completeness gaps, and SLA items surfaced from the active reporting window.
            </p>
          </div>
        </div>

        {priorityActions.length === 0 ? (
          <div className="rounded-md border border-[#12B8A6]/30 bg-[#111B2E] p-4 text-xs text-[#2DD4BF]">
            All automated checks, custom SLA rules, financial sign-offs, and privacy policies are currently clear.
          </div>
        ) : (
          <div className="divide-y divide-[#94B3DB]/12 rounded-md border border-[#94B3DB]/14 bg-[#111B2E]">
            {priorityActions.map((act) => {
              const prioColor =
                act.priority === 'P1'
                  ? 'text-[#FCA5A5] border-[#F87171]/35 bg-[#F87171]/10'
                  : act.priority === 'P2'
                    ? 'text-[#F5B942] border-[#F5B942]/35 bg-[#F5B942]/10'
                    : 'text-[#A599FF] border-[#7C6CF2]/35 bg-[#7C6CF2]/10';
              return (
                <div
                  key={act.id}
                  className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold ${prioColor}`}
                      >
                        {act.priority}
                      </span>
                      <span className="font-mono text-[10.5px] text-[#8DA0BC]">{act.category}</span>
                      <span className="text-[10.5px] text-[#64748B]">·</span>
                      <span className="font-mono text-[10.5px] text-[#A8B6CC]">
                        Owner: {act.ownerRole}
                      </span>
                    </div>
                    <div className="text-xs font-semibold text-[#F1F5F9]">{act.title}</div>
                    <p className="text-[11.5px] leading-relaxed text-[#94A3B8]">{act.detail}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onSelectTab(act.targetTab)}
                    className="shrink-0 inline-flex items-center gap-1.5 rounded-md border border-[#12B8A6]/40 bg-[#17243A] px-3 py-1.5 text-xs font-medium text-[#5EEAD4] hover:bg-[#1D2B42] transition-colors cursor-pointer self-start sm:self-center"
                  >
                    <span>{act.actionLabel}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Cross-Module Governance Status Matrix (All 9 Modules) */}
      <DataTable
        state="ready"
        title="Cross-Module Governance Status Matrix (All 9 Breltz Workspaces)"
        description="Shows governed metrics consumed, linked financial assumptions, open governance warnings, and epistemic boundaries for every route in the application."
        columns={moduleColumns}
        rows={moduleRows}
        rowKey={(row) => row.moduleId}
        pageSize={10}
      />
    </div>
  );
}
