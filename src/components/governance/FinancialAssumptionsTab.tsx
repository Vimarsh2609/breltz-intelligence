import React, { useMemo, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Lock,
  Trash2,
} from 'lucide-react';
import {
  FINANCIAL_ASSUMPTIONS_REGISTRY,
  formatInrCompact,
  formatInrExact,
  type AnalyticsBundle,
  type AssumptionSignOffRecord,
  type AssumptionSignOffStatus,
  type ContributionSensitivityInput,
  type SensitivityScenarioSnapshot,
} from '../../analytics';
import { SensitivityAnalysisPanel } from './SensitivityAnalysisPanel';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface FinancialAssumptionsTabProps {
  bundle: AnalyticsBundle;
  windowLabel: string;
  assumptionSignOffs: Record<string, AssumptionSignOffRecord>;
  sensitivitySnapshots: SensitivityScenarioSnapshot[];
  canSignOff: boolean;
  onUpdateSignOff: (
    assumptionId: string,
    status: AssumptionSignOffStatus,
    reviewNote: string
  ) => void;
  onSaveSnapshot: (name: string, input: ContributionSensitivityInput) => void;
  onDeleteSnapshot: (snapshotId: string) => void;
}

const SIGN_OFF_STATUSES: readonly AssumptionSignOffStatus[] = [
  'Pending Finance Sign-Off',
  'Under Review',
  'Provisionally Accepted (Prototype)',
  'Requires Live ERP Override',
];

interface AssumptionTableRow extends Record<string, unknown> {
  id: string;
  name: string;
  value: string;
  unit: string;
  classification: string;
  entityRelationship: string;
  calculationMethod: string;
  sourceRationale: string;
  owner: string;
  reportingPeriod: string;
  lastUpdated: string;
  modulesAffectedText: string;
  confidenceClassification: string;
  signOffStatus: AssumptionSignOffStatus;
  reviewerName: string;
  reviewNote: string;
}

export function FinancialAssumptionsTab({
  bundle,
  windowLabel,
  assumptionSignOffs,
  sensitivitySnapshots,
  canSignOff,
  onUpdateSignOff,
  onSaveSnapshot,
  onDeleteSnapshot,
}: FinancialAssumptionsTabProps) {
  const [selectedAssumptionId, setSelectedAssumptionId] = useState<string>('FIN-ASSUMP-03');
  const [draftStatus, setDraftStatus] = useState<AssumptionSignOffStatus>(
    assumptionSignOffs['FIN-ASSUMP-03']?.status ?? 'Pending Finance Sign-Off'
  );
  const [draftNote, setDraftNote] = useState<string>('');

  const handleSelectAssumption = (id: string) => {
    setSelectedAssumptionId(id);
    setDraftStatus(assumptionSignOffs[id]?.status ?? 'Pending Finance Sign-Off');
    setDraftNote('');
  };

  const assumptionRows = useMemo<AssumptionTableRow[]>(
    () =>
      FINANCIAL_ASSUMPTIONS_REGISTRY.map((a) => {
        const signOff = assumptionSignOffs[a.id];
        return {
          id: a.id,
          name: a.name,
          value: a.value,
          unit: a.unit,
          classification: a.classification,
          entityRelationship: a.entityRelationship,
          calculationMethod: a.calculationMethod,
          sourceRationale: a.sourceRationale,
          owner: a.owner,
          reportingPeriod: a.reportingPeriod,
          lastUpdated: a.lastUpdated,
          modulesAffectedText: a.modulesAffected.join(', '),
          confidenceClassification: a.confidenceClassification,
          signOffStatus: signOff?.status ?? 'Pending Finance Sign-Off',
          reviewerName: signOff?.reviewerName ?? 'Awaiting Breltz Finance',
          reviewNote: signOff?.reviewNote ?? '',
        };
      }),
    [assumptionSignOffs]
  );

  const assumptionColumns = useMemo<DataTableColumn<AssumptionTableRow>[]>(
    () => [
      {
        key: 'name',
        label: 'Assumption & Entity Link',
        render: (_v, row) => (
          <div className="max-w-[220px] whitespace-normal">
            <div className="font-mono text-[11px] font-semibold text-[#F5B942]">{row.id}</div>
            <div className="mt-0.5 font-medium text-[#F1F5F9]">{row.name}</div>
            <div className="font-mono text-[10px] text-[#7E92AF]">{row.entityRelationship}</div>
          </div>
        ),
      },
      {
        key: 'value',
        label: 'Value, Unit & Class',
        render: (_v, row) => (
          <div className="max-w-[165px] whitespace-normal">
            <div className="font-mono text-xs font-medium text-[#2DD4BF]">{row.value}</div>
            <div className="text-[10.5px] text-[#8DA0BC]">{row.unit}</div>
            <div className="mt-0.5 font-mono text-[10px] uppercase tracking-[0.04em] text-[#F5B942]">
              {row.classification}
            </div>
          </div>
        ),
      },
      {
        key: 'calculationMethod',
        label: 'Calculation Method & Source Rationale',
        render: (_v, row) => (
          <div className="max-w-[300px] whitespace-normal">
            <div className="text-xs text-[#E2E8F0]">{row.calculationMethod}</div>
            <div className="mt-1 text-[11px] text-[#8DA0BC]">{row.sourceRationale}</div>
          </div>
        ),
      },
      {
        key: 'signOffStatus',
        label: 'Finance Sign-Off Posture',
        render: (_v, row) => {
          const accepted = row.signOffStatus === 'Provisionally Accepted (Prototype)';
          const erpOverride = row.signOffStatus === 'Requires Live ERP Override';
          return (
            <div className="max-w-[205px] whitespace-normal space-y-1">
              <div
                className={`inline-flex items-center gap-1 font-mono text-[11px] font-medium ${
                  accepted
                    ? 'text-[#2DD4BF]'
                    : erpOverride
                      ? 'text-[#A599FF]'
                      : 'text-[#F5B942]'
                }`}
              >
                {accepted ? (
                  <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <Clock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{row.signOffStatus}</span>
              </div>
              <div className="text-[10.5px] text-[#8DA0BC]">{row.reviewerName}</div>
              {row.reviewNote && (
                <div className="text-[10.5px] text-[#94A3B8] italic">“{row.reviewNote}”</div>
              )}
            </div>
          );
        },
      },
      { key: 'confidenceClassification', label: 'Conf.' },
    ],
    []
  );

  const acceptedCount = assumptionRows.filter(
    (r) => r.signOffStatus === 'Provisionally Accepted (Prototype)'
  ).length;
  const activeAssumption = FINANCIAL_ASSUMPTIONS_REGISTRY.find(
    (a) => a.id === selectedAssumptionId
  );

  return (
    <div className="space-y-6">
      {/* Human Finance Sign-Off Control Panel */}
      <section
        aria-labelledby="assumption-signoff-heading"
        className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#94B3DB]/14 pb-3.5">
          <div>
            <h3
              id="assumption-signoff-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
            >
              <BookOpen className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
              <span>Financial Assumption Review &amp; Sign-Off Workflow</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Record provisional Breltz finance governance sign-off on FIN-ASSUMP-01..07. Authorised for CEO and Data Administrator roles; every status change is logged to the Governance Audit Trail.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <span className="font-mono text-xs text-[#2DD4BF]">
              {acceptedCount}/{FINANCIAL_ASSUMPTIONS_REGISTRY.length} Provisionally Accepted
            </span>
            {!canSignOff && (
              <span className="inline-flex items-center gap-1 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-2 py-0.5 text-[11px] text-[#FDE68A]">
                <Lock className="h-3 w-3" aria-hidden="true" />
                <span>Sign-off locked for role</span>
              </span>
            )}
          </div>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            onUpdateSignOff(selectedAssumptionId, draftStatus, draftNote);
            setDraftNote('');
          }}
          className="grid grid-cols-1 gap-3 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-3">
            <label
              htmlFor="signoff-assumption-select"
              className="block text-[11px] font-medium text-[#CBD5E1] mb-1"
            >
              Assumption ID
            </label>
            <select
              id="signoff-assumption-select"
              value={selectedAssumptionId}
              onChange={(e) => handleSelectAssumption(e.target.value)}
              className="w-full rounded-md border border-[#94B3DB]/24 bg-[#111B2E] px-2.5 py-2 text-xs text-[#F1F5F9] focus:border-[#12B8A6]/55 focus:outline-none"
            >
              {FINANCIAL_ASSUMPTIONS_REGISTRY.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.id} — {a.name}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-3">
            <label
              htmlFor="signoff-status-select"
              className="block text-[11px] font-medium text-[#CBD5E1] mb-1"
            >
              Governance Sign-Off Status
            </label>
            <select
              id="signoff-status-select"
              value={draftStatus}
              onChange={(e) => setDraftStatus(e.target.value as AssumptionSignOffStatus)}
              className="w-full rounded-md border border-[#94B3DB]/24 bg-[#111B2E] px-2.5 py-2 text-xs text-[#F1F5F9] focus:border-[#12B8A6]/55 focus:outline-none"
            >
              {SIGN_OFF_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>

          <div className="lg:col-span-4">
            <label
              htmlFor="signoff-review-note"
              className="block text-[11px] font-medium text-[#CBD5E1] mb-1"
            >
              Finance Review Rationale (Required)
            </label>
            <input
              id="signoff-review-note"
              type="text"
              value={draftNote}
              onChange={(e) => setDraftNote(e.target.value)}
              placeholder="e.g., Confirmed 40% Grade-B outlet write-down with ops..."
              className="w-full rounded-md border border-[#94B3DB]/24 bg-[#111B2E] px-3 py-2 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#12B8A6]/55 focus:outline-none"
            />
          </div>

          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full rounded-md border border-[#12B8A6]/45 bg-[#12B8A6]/18 px-3 py-2 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/26 transition-colors cursor-pointer"
            >
              Record Sign-Off
            </button>
          </div>
        </form>

        {activeAssumption && (
          <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] px-3.5 py-2.5 text-[11.5px] text-[#94A3B8]">
            <span className="font-mono text-[#F5B942]">{activeAssumption.id}</span> ·{' '}
            <strong className="text-[#E2E8F0]">{activeAssumption.value}</strong> —{' '}
            {activeAssumption.impactSummary}
          </div>
        )}
      </section>

      <DataTable
        state="ready"
        title="Financial Assumptions Registry (FIN-ASSUMP-01 to FIN-ASSUMP-07)"
        description="Full governance registry documenting every modelled cost treatment, classification, owner, downstream modules, and live finance sign-off status. Click any row to load it into the sign-off bar above."
        columns={assumptionColumns}
        rows={assumptionRows}
        rowKey={(row) => row.id}
        pageSize={10}
        onRowClick={(row) => handleSelectAssumption(row.id)}
      />

      {/* Interactive Sensitivity Lab + Snapshot Comparison */}
      <SensitivityAnalysisPanel
        contribution={bundle.contribution}
        returns={bundle.returns}
        channels={bundle.channels}
        windowLabel={windowLabel}
        onSaveSnapshot={onSaveSnapshot}
      />

      {/* Saved Scenario Snapshots Comparison */}
      <section
        aria-labelledby="saved-snapshots-heading"
        className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3
              id="saved-snapshots-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9]"
            >
              Saved Sensitivity Scenario Snapshots ({sensitivitySnapshots.length}/6)
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Compare saved stress-test scenarios side-by-side without altering underlying synthetic records.
            </p>
          </div>
        </div>

        {sensitivitySnapshots.length === 0 ? (
          <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-4 text-xs text-[#8DA0BC]">
            No scenario snapshots saved yet. Configure any preset or slider combination in the Sensitivity Lab above and click <strong className="text-[#5EEAD4]">Save Snapshot</strong>.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-md border border-[#94B3DB]/14">
            <table className="w-full text-left text-xs">
              <thead className="bg-[#111B2E] text-[11px] uppercase tracking-[0.04em] text-[#8DA0BC]">
                <tr>
                  <th className="px-3.5 py-2.5">Snapshot</th>
                  <th className="px-3.5 py-2.5">Parameters (Grade-B / Mkt / MP Comm.)</th>
                  <th className="px-3.5 py-2.5 text-right">Scenario Margin</th>
                  <th className="px-3.5 py-2.5 text-right">Contribution After Mkt</th>
                  <th className="px-3.5 py-2.5 text-right">Rupee Delta</th>
                  <th className="px-3.5 py-2.5 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#94B3DB]/12 bg-[#131E32]">
                {sensitivitySnapshots.map((snap) => (
                  <tr key={snap.id}>
                    <td className="px-3.5 py-2.5">
                      <div className="font-medium text-[#F1F5F9]">{snap.name}</div>
                      <div className="font-mono text-[10.5px] text-[#7E92AF]">
                        {snap.id} · {snap.createdByRole} · {snap.windowLabel}
                      </div>
                    </td>
                    <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#CBD5E1]">
                      {snap.input.gradeBWriteDownPct}% / {snap.input.marketingScaleMultiplier.toFixed(2)}× /{' '}
                      {snap.input.illustrativeMarketplaceCommissionPct}%
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono font-semibold text-[#2DD4BF]">
                      {snap.result.scenarioMarginPct !== null
                        ? `${snap.result.scenarioMarginPct.toFixed(1)}%`
                        : 'N/A'}
                    </td>
                    <td className="px-3.5 py-2.5 text-right font-mono text-[#E2E8F0]">
                      {formatInrCompact(snap.result.scenarioContributionAfterMarketing)}
                    </td>
                    <td
                      className={`px-3.5 py-2.5 text-right font-mono ${
                        snap.result.rupeeDeltaAfterMarketing < 0
                          ? 'text-[#FCA5A5]'
                          : 'text-[#2DD4BF]'
                      }`}
                    >
                      {snap.result.rupeeDeltaAfterMarketing === 0
                        ? '₹0'
                        : `${snap.result.rupeeDeltaAfterMarketing > 0 ? '+' : '−'}${formatInrExact(
                            Math.abs(snap.result.rupeeDeltaAfterMarketing)
                          )}`}
                    </td>
                    <td className="px-3.5 py-2.5 text-right">
                      <button
                        type="button"
                        onClick={() => onDeleteSnapshot(snap.id)}
                        aria-label={`Delete snapshot ${snap.name}`}
                        className="inline-flex items-center gap-1 text-[11px] text-[#94A3B8] hover:text-[#FCA5A5] cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Remove</span>
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
