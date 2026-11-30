import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  GitBranch,
  History,
  MessageSquarePlus,
  Shield,
} from 'lucide-react';
import {
  GOVERNANCE_PERMISSIONS,
  type AuditEventCategory,
  type AuditTrailEntry,
  type GovernancePermissionKey,
  type GovernanceRole,
  type MetricLineageRecord,
  type RolePermissionMatrix,
} from '../../analytics';
import type { EntityKey } from '../../data';
import type { ModuleId } from '../../types/platform';
import { Button } from '../ui/Button';

interface DataLineageAuditPanelProps {
  lineages: MetricLineageRecord[];
  auditTrail: AuditTrailEntry[];
  activeRole: GovernanceRole;
  permissionMatrix: RolePermissionMatrix;
  onChangeActiveRole: (role: GovernanceRole) => void;
  onToggleRolePermission: (role: GovernanceRole, key: GovernancePermissionKey) => void;
  onInspectRecord: (entityKey: EntityKey, recordId: string) => void;
  onNavigateModule: (moduleId: ModuleId, label: string) => void;
  onAddUserAnnotation: (targetRef: string, note: string) => void;
}

const ROLES: GovernanceRole[] = [
  'CEO',
  'Growth & Marketing',
  'Operations',
  'Customer Experience',
  'Data Administrator',
];

const AUDIT_CATEGORIES: (AuditEventCategory | 'all')[] = [
  'all',
  'File Import',
  'Field Mapping Change',
  'Import Approval',
  'Data-Quality Override',
  'Connector Config Change',
  'Simulated Sync Job',
  'User Annotation',
];

export function DataLineageAuditPanel({
  lineages,
  auditTrail,
  activeRole,
  permissionMatrix,
  onChangeActiveRole,
  onToggleRolePermission,
  onInspectRecord,
  onNavigateModule,
  onAddUserAnnotation,
}: DataLineageAuditPanelProps) {
  const [selectedLineageId, setSelectedLineageId] = useState<string>(
    lineages[0]?.lineageId ?? 'LIN-01'
  );
  const [auditCategoryFilter, setAuditCategoryFilter] = useState<AuditEventCategory | 'all'>('all');
  const [annotationTarget, setAnnotationTarget] = useState('MET-RET-01');
  const [annotationText, setAnnotationText] = useState('');

  const selectedLineage = useMemo(
    () => lineages.find((l) => l.lineageId === selectedLineageId) ?? lineages[0],
    [lineages, selectedLineageId]
  );

  const filteredAudit = useMemo(
    () =>
      auditCategoryFilter === 'all'
        ? auditTrail
        : auditTrail.filter((a) => a.category === auditCategoryFilter),
    [auditTrail, auditCategoryFilter]
  );

  const handleSubmitAnnotation = (e: React.FormEvent) => {
    e.preventDefault();
    if (!annotationText.trim()) return;
    onAddUserAnnotation(annotationTarget.trim() || 'GENERAL', annotationText.trim());
    setAnnotationText('');
  };

  return (
    <div className="space-y-6">
      {/* SECTION A: End-to-End 8-Hop Data Lineage Explorer */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
              <GitBranch className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>
                End-to-End 8-Hop Data Lineage Explorer ({lineages.length} Governed Metrics)
              </span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Trace any governed metric from Source System → Imported File / API Dataset → Staging
              Record → Canonical Entity → Analytics Metric → Dashboard → Insight → Recommendation.
            </p>
          </div>
        </div>

        {/* Metric Selector Strip (8 Required Metrics) */}
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {lineages.map((lin) => {
            const active = lin.lineageId === selectedLineage?.lineageId;
            return (
              <button
                key={lin.lineageId}
                type="button"
                onClick={() => setSelectedLineageId(lin.lineageId)}
                aria-pressed={active}
                className={`rounded border p-2.5 text-left transition-colors cursor-pointer ${
                  active
                    ? 'border-[#2DD4BF]/65 bg-[#17243A]'
                    : 'border-[#94B3DB]/14 bg-[#0D1627] hover:border-[#94B3DB]/35'
                }`}
              >
                <div className="text-[11px] font-medium text-[#CBD5E1] truncate">
                  {lin.metricName}
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#2DD4BF] tabular-nums truncate">
                  {lin.currentWindowValue}
                </div>
                <div className="mt-0.5 font-mono text-[10px] text-[#7E92AF] leading-snug">
                  {lin.metricId} · {lin.consumingModuleLabel.replace('Operations & Reverse Logistics', 'Ops & Reverse Logistics')}
                </div>
              </button>
            );
          })}
        </div>

        {/* Selected Metric 8-Hop Chain */}
        {selectedLineage && (
          <div className="space-y-4 pt-2 border-t border-[#94B3DB]/12">
            <div className="grid grid-cols-1 gap-3 lg:grid-cols-4 text-xs">
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/50 p-3">
                <div className="text-[10.5px] text-[#7E92AF]">Active Metric & Value</div>
                <div className="mt-0.5 font-mono text-sm font-semibold text-[#2DD4BF] tabular-nums">
                  {selectedLineage.metricName}: {selectedLineage.currentWindowValue}
                </div>
                <div className="mt-0.5 text-[11px] text-[#A8B6CC]">
                  {selectedLineage.numeratorDenominator}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/50 p-3">
                <div className="text-[10.5px] text-[#7E92AF]">Governed Formula</div>
                <div className="mt-0.5 font-mono text-[11px] text-[#F1F5F9] leading-snug">
                  {selectedLineage.metricFormula}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/50 p-3">
                <div className="text-[10.5px] text-[#7E92AF]">Transformation & Filters</div>
                <div className="mt-0.5 text-[11px] text-[#CBD5E1] leading-snug">
                  {selectedLineage.transformation}
                </div>
                <div className="mt-1 font-mono text-[10.5px] text-[#5EEAD4]">
                  {selectedLineage.appliedFilters}
                </div>
              </div>
              <div className="rounded border border-[#94B3DB]/14 bg-[#17243A]/50 p-3 space-y-1.5">
                <div className="text-[10.5px] text-[#7E92AF]">Clickable Source Record IDs</div>
                <div className="flex flex-wrap gap-2">
                  {selectedLineage.sampleSourceRecordIds.map((id) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => onInspectRecord(selectedLineage.sourceEntityKey, id)}
                      className="font-mono text-[11.5px] text-[#2DD4BF] underline underline-offset-2 hover:text-[#5EEAD4] cursor-pointer"
                    >
                      {id}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateModule(
                      selectedLineage.consumingModule,
                      `Lineage Handoff: ${selectedLineage.metricName}`
                    )
                  }
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A599FF] hover:underline cursor-pointer"
                >
                  <span>Open {selectedLineage.consumingModuleLabel}</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* 8-Step Visual Hop Grid */}
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
              {selectedLineage.hops.map((hop) => (
                <div
                  key={hop.stepNumber}
                  className="rounded border border-[#94B3DB]/14 bg-[#0D1627] p-3 flex flex-col justify-between gap-2"
                >
                  <div>
                    <div className="flex items-center justify-between gap-1 font-mono text-[10.5px] text-[#8DA0BC]">
                      <span>
                        0{hop.stepNumber}. {hop.stageLabel}
                      </span>
                      {hop.stepNumber < 8 && (
                        <ArrowRight className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="mt-1 text-xs font-semibold text-[#F1F5F9] leading-snug">
                      {hop.title}
                    </div>
                    <p className="mt-1 text-[11px] text-[#A8B6CC] leading-snug">{hop.detail}</p>
                  </div>

                  <div className="flex items-center justify-between gap-2 border-t border-[#94B3DB]/10 pt-2">
                    <span className="font-mono text-[10.5px] text-[#7E92AF] truncate">
                      {hop.referenceId}
                    </span>
                    {hop.clickableEntityKey && hop.clickableRecordId && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectRecord(hop.clickableEntityKey!, hop.clickableRecordId!)
                        }
                        className="text-[11px] font-medium text-[#2DD4BF] hover:underline cursor-pointer shrink-0"
                      >
                        Inspect →
                      </button>
                    )}
                    {hop.targetModule && (
                      <button
                        type="button"
                        onClick={() =>
                          onNavigateModule(
                            hop.targetModule!,
                            `Lineage Hop ${hop.stepNumber}: ${hop.title}`
                          )
                        }
                        className="text-[11px] font-medium text-[#5EEAD4] hover:underline cursor-pointer shrink-0"
                      >
                        Open →
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION B: Security & Permissions Governance Panel (Section 11) */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
              <Shield className="h-4 w-4 text-[#A599FF]" aria-hidden="true" />
              <span>Security, Role Permissions & Integration Governance (Simulated Controls)</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Conceptual RBAC controls governing file uploads, mapping edits, import approvals, and
              connector management. Prototype role simulation only—not production IAM/SSO. Zero
              credentials or tokens are logged.
            </p>
          </div>

          <label className="inline-flex items-center gap-2 text-xs text-[#CBD5E1]">
            <span>Active Simulated Role:</span>
            <select
              aria-label="Switch active simulated governance role"
              value={activeRole}
              onChange={(e) => onChangeActiveRole(e.target.value as GovernanceRole)}
              className="h-8 rounded border border-[#2DD4BF]/50 bg-[#17243A] px-2.5 text-xs font-medium text-[#2DD4BF] cursor-pointer"
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="overflow-x-auto rounded border border-[#94B3DB]/14">
          <table className="w-full min-w-[820px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[11px] font-medium text-[#8DA0BC]">
                <th className="px-3 py-2.5">Conceptual Permission</th>
                {ROLES.map((role) => (
                  <th
                    key={role}
                    className={`px-3 py-2.5 text-center ${
                      role === activeRole ? 'text-[#2DD4BF]' : ''
                    }`}
                  >
                    {role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/10">
              {GOVERNANCE_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-[#17243A]/40">
                  <td className="px-3 py-2.5">
                    <div className="font-medium text-[#F1F5F9]">{perm.label}</div>
                    <div className="text-[11px] text-[#8DA0BC]">{perm.description}</div>
                  </td>
                  {ROLES.map((role) => {
                    const enabled = permissionMatrix[role][perm.key];
                    const canEditMatrix = activeRole === 'Data Administrator';
                    return (
                      <td key={role} className="px-3 py-2.5 text-center">
                        <input
                          type="checkbox"
                          aria-label={`${role} permission: ${perm.label}`}
                          checked={enabled}
                          disabled={!canEditMatrix}
                          onChange={() => {
                            if (canEditMatrix) {
                              onToggleRolePermission(role, perm.key);
                            }
                          }}
                          className={`h-4 w-4 accent-[#12B8A6] ${
                            canEditMatrix ? 'cursor-pointer' : 'opacity-50 cursor-not-allowed'
                          }`}
                        />
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {activeRole !== 'Data Administrator' && (
          <div className="text-[11px] text-[#8DA0BC]">
            Read-only view for “{activeRole}”: only Data Administrator can modify the conceptual
            permission matrix (simulated client-side governance only—not production IAM).
          </div>
        )}
      </section>

      {/* SECTION C: Governed Audit Trail + User Annotation Form */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
              <History className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>Data Operations Audit Trail ({auditTrail.length} Events)</span>
            </h2>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Records file imports, mapping edits, import approvals, DQ overrides, simulated
              connector changes, simulated sync jobs, and user annotations. Never fabricates live
              user emails or external system events.
            </p>
          </div>
          <label className="inline-flex items-center gap-2 text-xs text-[#A8B6CC]">
            <span>Category</span>
            <select
              aria-label="Filter audit trail by category"
              value={auditCategoryFilter}
              onChange={(e) =>
                setAuditCategoryFilter(e.target.value as AuditEventCategory | 'all')
              }
              className="h-8 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9]"
            >
              {AUDIT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat === 'all' ? `All Categories (${auditTrail.length})` : cat}
                </option>
              ))}
            </select>
          </label>
        </div>

        {/* Add User Annotation Form */}
        <form
          onSubmit={handleSubmitAnnotation}
          className="rounded border border-[#94B3DB]/14 bg-[#0D1627] p-3 flex flex-col gap-2 sm:flex-row sm:items-end"
        >
          <label className="sm:w-44 space-y-1">
            <span className="text-[11px] text-[#8DA0BC]">Target Reference</span>
            <input
              type="text"
              value={annotationTarget}
              onChange={(e) => setAnnotationTarget(e.target.value)}
              placeholder="e.g. CONN-SHIPROCKET"
              className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2.5 font-mono text-xs text-[#F1F5F9]"
            />
          </label>
          <label className="flex-1 space-y-1">
            <span className="text-[11px] text-[#8DA0BC]">
              Governance / Investigation Annotation (logged as Simulated Role: {activeRole})
            </span>
            <input
              type="text"
              value={annotationText}
              onChange={(e) => setAnnotationText(e.target.value)}
              placeholder="Document a data-ops finding, reconciliation decision, or follow-up note..."
              className="w-full h-8 rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2.5 text-xs text-[#F1F5F9]"
            />
          </label>
          <Button
            type="submit"
            variant="secondary"
            size="sm"
            leftIcon={<MessageSquarePlus className="h-3.5 w-3.5" />}
          >
            Log Annotation
          </Button>
        </form>

        {/* Audit Events Table */}
        <div className="overflow-x-auto rounded border border-[#94B3DB]/14">
          <table className="w-full min-w-[900px] border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[11px] font-medium text-[#8DA0BC]">
                <th className="px-3 py-2">Audit ID & Time</th>
                <th className="px-3 py-2">Category</th>
                <th className="px-3 py-2">Actor (Simulated)</th>
                <th className="px-3 py-2">Target</th>
                <th className="px-3 py-2">Action & Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/10">
              {filteredAudit.map((entry) => (
                <tr key={entry.auditId} className="hover:bg-[#17243A]/40">
                  <td className="px-3 py-2.5 align-top font-mono text-[11px] whitespace-nowrap">
                    <div className="text-[#F1F5F9]">{entry.auditId}</div>
                    <div className="text-[#7E92AF]">{entry.timestamp}</div>
                  </td>
                  <td className="px-3 py-2.5 align-top font-mono text-[11px] text-[#5EEAD4] whitespace-nowrap">
                    {entry.category}
                  </td>
                  <td className="px-3 py-2.5 align-top text-[#CBD5E1] whitespace-nowrap">
                    {entry.actorDisplay}
                  </td>
                  <td className="px-3 py-2.5 align-top font-mono text-[11px] text-[#A599FF] whitespace-nowrap">
                    {entry.targetRef}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <div className="font-medium text-[#F1F5F9]">{entry.actionSummary}</div>
                    <div className="mt-0.5 text-[11px] text-[#8DA0BC]">{entry.details}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
