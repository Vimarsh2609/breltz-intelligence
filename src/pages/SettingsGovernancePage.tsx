import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  History,
  Layers,
  Shield,
  ShieldCheck,
  SlidersHorizontal,
  Users,
} from 'lucide-react';
import {
  ALL_GOVERNANCE_ROLES,
  appendManualGovernanceNote,
  buildAuditLogCsv,
  buildCrossModuleGovernanceMatrix,
  buildDefaultEnterpriseGovernanceState,
  buildGovernanceDossierJson,
  buildPriorityGovernanceActions,
  computeGovernanceHealthReport,
  createSensitivitySnapshot,
  evaluateDqThresholdRules,
  FINANCIAL_ASSUMPTIONS_REGISTRY,
  getAnalyticsRepository,
  getStakeholderNameForRole,
  hasEnterprisePermission,
  inspectBreltzBrowserStorage,
  loadEnterpriseGovernanceState,
  saveEnterpriseGovernanceState,
  toggleEnterpriseRolePermission,
  updateDqThresholdPolicy,
  updateFinancialAssumptionSignOff,
  type AnalyticsFilterState,
  type AssumptionSignOffStatus,
  type ContributionSensitivityInput,
  type DataQualityIndicator,
  type EnterpriseGovernanceState,
  type EnterprisePermissionKey,
  type EnterpriseTabId,
  type GovernanceRole,
  type GovernedMetricRow,
  type WorkspacePreferencesConfig,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import { AuditProvenanceTab } from '../components/governance/AuditProvenanceTab';
import { FinancialAssumptionsTab } from '../components/governance/FinancialAssumptionsTab';
import { GovernanceCommandCentreTab } from '../components/governance/GovernanceCommandCentreTab';
import { GovernedMetricsTab } from '../components/governance/GovernedMetricsTab';
import { MetricDependencyDrawer } from '../components/governance/MetricDependencyDrawer';
import { RbacPoliciesTab } from '../components/governance/RbacPoliciesTab';
import { ReconciliationDataQualityTab } from '../components/governance/ReconciliationDataQualityTab';
import { WorkspaceProtectionTab } from '../components/governance/WorkspaceProtectionTab';
import { KpiCard } from '../components/ui/KpiCard';
import { PageHeader } from '../components/ui/PageHeader';
import { useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ModuleId } from '../types/platform';
import { buildPresetDateRange, SYNTHETIC_WINDOW_END_DATE } from '../utils/dateRange';

const ENTERPRISE_TABS: readonly {
  id: EnterpriseTabId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'command-centre', label: 'Governance Command Centre', icon: Shield },
  { id: 'reconciliation-dq', label: 'Reconciliation & DQ Rules', icon: ShieldCheck },
  { id: 'metrics-semantic', label: 'Governed Metrics & Semantic', icon: Layers },
  { id: 'financial-assumptions', label: 'Financial Assumptions & Sensitivity', icon: BookOpen },
  { id: 'rbac-policies', label: 'Access Control & Policies', icon: Users },
  { id: 'workspace-protection', label: 'Workspace & Data Protection', icon: SlidersHorizontal },
  { id: 'audit-provenance', label: 'Audit Trail & Provenance', icon: History },
];

function triggerBrowserDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function SettingsGovernancePage() {
  const { dateRange, setDateRange } = useWorkspace();
  const { navigateToModule } = useRouter();
  const { pushToast } = useToast();
  const analyticsRepo = useMemo(() => getAnalyticsRepository(), []);
  const drilldown = useAnalyticsDrilldown();

  const [activeTab, setActiveTab] = useState<EnterpriseTabId>('command-centre');
  const [selectedMetric, setSelectedMetric] = useState<GovernedMetricRow | null>(null);
  const [govState, setGovState] = useState<EnterpriseGovernanceState>(() =>
    loadEnterpriseGovernanceState()
  );
  const [storageDiagnostics, setStorageDiagnostics] = useState(() =>
    inspectBreltzBrowserStorage()
  );

  useEffect(() => {
    saveEnterpriseGovernanceState(govState);
    setStorageDiagnostics(inspectBreltzBrowserStorage());
  }, [govState]);

  useEffect(() => {
    if (activeTab === 'workspace-protection') {
      setStorageDiagnostics(inspectBreltzBrowserStorage());
    }
  }, [activeTab]);

  const filters = useMemo<AnalyticsFilterState>(
    () => ({
      dateWindow: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        label: dateRange.label,
      },
    }),
    [dateRange]
  );

  const bundle = useMemo(() => analyticsRepo.getAnalyticsBundle(filters), [analyticsRepo, filters]);
  const reconciliation = bundle.reconciliation;
  const windowLabel = `${dateRange.startDate} → ${dateRange.endDate}`;

  const evaluatedDqRules = useMemo(
    () => evaluateDqThresholdRules(bundle, govState.dqThresholds),
    [bundle, govState.dqThresholds]
  );

  const healthReport = useMemo(
    () => computeGovernanceHealthReport(bundle, govState),
    [bundle, govState]
  );

  const moduleMatrix = useMemo(
    () => buildCrossModuleGovernanceMatrix(bundle, govState),
    [bundle, govState]
  );

  const priorityActions = useMemo(
    () => buildPriorityGovernanceActions(bundle, govState, evaluatedDqRules),
    [bundle, govState, evaluatedDqRules]
  );

  const canModifyRbac = hasEnterprisePermission(
    govState.rbacMatrix,
    govState.activeRole,
    'modify_rbac_policies'
  );
  const canSignOffAssumptions = hasEnterprisePermission(
    govState.rbacMatrix,
    govState.activeRole,
    'sign_off_financial_assumptions'
  );
  const canEditDqThresholds = hasEnterprisePermission(
    govState.rbacMatrix,
    govState.activeRole,
    'edit_dq_thresholds'
  );
  const canManagePolicies = hasEnterprisePermission(
    govState.rbacMatrix,
    govState.activeRole,
    'manage_retention_policies'
  );
  const canExportReports = hasEnterprisePermission(
    govState.rbacMatrix,
    govState.activeRole,
    'export_governance_reports'
  );

  const handleChangeActiveRole = useCallback(
    (role: GovernanceRole) => {
      setGovState((prev) => ({ ...prev, activeRole: role }));
      pushToast({
        title: `Switched governance persona to ${role}`,
        description: `Simulated RBAC guards now evaluate permissions for ${role}.`,
        variant: 'info',
      });
    },
    [pushToast]
  );

  const handleTogglePermission = useCallback(
    (targetRole: GovernanceRole, key: EnterprisePermissionKey) => {
      const result = toggleEnterpriseRolePermission(govState, targetRole, key);
      setGovState(result.nextState);
      if (!result.allowed) {
        pushToast({
          title: 'RBAC Policy Locked',
          description: result.reason ?? 'Active role cannot modify permissions.',
          variant: 'warning',
        });
      } else {
        pushToast({
          title: 'RBAC Permission Updated',
          description: result.emittedEvent.summary,
          variant: 'success',
        });
      }
    },
    [govState, pushToast]
  );

  const handleUpdateSignOff = useCallback(
    (assumptionId: string, status: AssumptionSignOffStatus, reviewNote: string) => {
      const result = updateFinancialAssumptionSignOff(govState, {
        assumptionId,
        status,
        reviewNote,
      });
      setGovState(result.nextState);
      if (!result.allowed) {
        pushToast({
          title: 'Financial Sign-Off Blocked',
          description: result.reason ?? 'Unable to record sign-off.',
          variant: 'warning',
        });
      } else {
        pushToast({
          title: `Updated ${assumptionId}`,
          description: result.emittedEvent.summary,
          variant: 'success',
        });
      }
    },
    [govState, pushToast]
  );

  const handleUpdateThreshold = useCallback(
    (policyId: string, warningThreshold: number, breachThreshold: number) => {
      const result = updateDqThresholdPolicy(govState, {
        policyId,
        warningThreshold,
        breachThreshold,
      });
      setGovState(result.nextState);
      if (!result.allowed) {
        pushToast({
          title: 'DQ SLA Update Rejected',
          description: result.reason ?? 'Unable to update threshold.',
          variant: 'warning',
        });
      } else {
        pushToast({
          title: `Updated ${policyId} Thresholds`,
          description: result.emittedEvent.summary,
          variant: 'success',
        });
      }
    },
    [govState, pushToast]
  );

  const handleSaveSnapshot = useCallback(
    (name: string, input: ContributionSensitivityInput) => {
      const result = createSensitivitySnapshot(govState, bundle, {
        name,
        windowLabel,
        input,
      });
      setGovState(result.nextState);
      pushToast({
        title: 'Sensitivity Snapshot Saved',
        description: result.emittedEvent.summary,
        variant: 'success',
      });
    },
    [govState, bundle, windowLabel, pushToast]
  );

  const handleDeleteSnapshot = useCallback(
    (snapshotId: string) => {
      setGovState((prev) => ({
        ...prev,
        sensitivitySnapshots: prev.sensitivitySnapshots.filter((s) => s.id !== snapshotId),
      }));
      pushToast({
        title: 'Snapshot Removed',
        description: `Removed ${snapshotId} from local sensitivity comparisons.`,
        variant: 'info',
      });
    },
    [pushToast]
  );

  const handleToggleApprovalPolicy = useCallback(
    (policyId: string) => {
      if (!canModifyRbac) {
        const denied = toggleEnterpriseRolePermission(
          govState,
          govState.activeRole,
          'modify_rbac_policies'
        );
        setGovState(denied.nextState);
        pushToast({
          title: 'Approval Policy Locked',
          description: `Role "${govState.activeRole}" cannot change approval guardrails. Switch to Data Administrator.`,
          variant: 'warning',
        });
        return;
      }
      setGovState((prev) => {
        const target = prev.approvalPolicies.find((p) => p.id === policyId);
        const nextEnabled = target ? !target.enabled : true;
        const ev = {
          id: `GOV-AUD-${String(prev.auditLog.length + 1).padStart(4, '0')}`,
          timestamp: new Date().toISOString(),
          actorRole: prev.activeRole,
          actorName: getStakeholderNameForRole(prev.activeRole),
          category: 'RBAC Policy' as const,
          severity: 'Info' as const,
          target: policyId,
          summary: `${nextEnabled ? 'Enabled' : 'Paused'} approval policy ${policyId}`,
          detail: target
            ? `Guard "${target.name}" transitioned to ${nextEnabled ? 'Active' : 'Paused'}.`
            : 'Approval workflow policy toggled.',
        };
        return {
          ...prev,
          approvalPolicies: prev.approvalPolicies.map((p) =>
            p.id === policyId ? { ...p, enabled: !p.enabled } : p
          ),
          auditLog: [ev, ...prev.auditLog].slice(0, 120),
        };
      });
      pushToast({
        title: 'Approval Policy Updated',
        description: `Updated guardrail state for ${policyId}.`,
        variant: 'success',
      });
    },
    [canModifyRbac, govState, pushToast]
  );

  const handleUpdatePreferences = useCallback(
    (patch: Partial<WorkspacePreferencesConfig>, applyPresetNow?: boolean) => {
      if (!canManagePolicies) {
        pushToast({
          title: 'Workspace Policy Locked',
          description: `Role "${govState.activeRole}" cannot modify workspace or privacy policies. Switch to Data Administrator.`,
          variant: 'warning',
        });
        return;
      }
      if (applyPresetNow && patch.defaultDatePreset && patch.defaultDatePreset !== 'custom') {
        setDateRange(buildPresetDateRange(patch.defaultDatePreset, SYNTHETIC_WINDOW_END_DATE));
      }
      setGovState((prev) => {
        const keys = Object.keys(patch).join(', ');
        const ev = {
          id: `GOV-AUD-${String(prev.auditLog.length + 1).padStart(4, '0')}`,
          timestamp: new Date().toISOString(),
          actorRole: prev.activeRole,
          actorName: getStakeholderNameForRole(prev.activeRole),
          category: 'Workspace Policy' as const,
          severity: 'Info' as const,
          target: keys,
          summary: `Updated workspace governance preference (${keys})`,
          detail: `Applied preference change: ${JSON.stringify(patch)}.`,
        };
        return {
          ...prev,
          preferences: { ...prev.preferences, ...patch },
          auditLog: [ev, ...prev.auditLog].slice(0, 120),
        };
      });
      pushToast({
        title: 'Workspace Preference Saved',
        description: 'Governance configuration persisted to local browser storage.',
        variant: 'success',
      });
    },
    [canManagePolicies, govState.activeRole, pushToast, setDateRange]
  );

  const handleToggleAlertRule = useCallback(
    (ruleId: string) => {
      if (!canManagePolicies) {
        pushToast({
          title: 'Alert Routing Locked',
          description: `Role "${govState.activeRole}" cannot modify alert routing rules.`,
          variant: 'warning',
        });
        return;
      }
      setGovState((prev) => {
        const target = prev.alertRules.find((r) => r.id === ruleId);
        const nextEnabled = target ? !target.enabled : true;
        const ev = {
          id: `GOV-AUD-${String(prev.auditLog.length + 1).padStart(4, '0')}`,
          timestamp: new Date().toISOString(),
          actorRole: prev.activeRole,
          actorName: getStakeholderNameForRole(prev.activeRole),
          category: 'Workspace Policy' as const,
          severity: 'Info' as const,
          target: ruleId,
          summary: `${nextEnabled ? 'Activated' : 'Paused'} alert rule ${ruleId}`,
          detail: target ? `Alert "${target.name}" set to ${nextEnabled ? 'Active' : 'Paused'}.` : '',
        };
        return {
          ...prev,
          alertRules: prev.alertRules.map((r) =>
            r.id === ruleId ? { ...r, enabled: !r.enabled } : r
          ),
          auditLog: [ev, ...prev.auditLog].slice(0, 120),
        };
      });
    },
    [canManagePolicies, govState.activeRole, pushToast]
  );

  const handleResetGovernanceState = useCallback(() => {
    const fresh = buildDefaultEnterpriseGovernanceState();
    setGovState(fresh);
    pushToast({
      title: 'Governance Defaults Restored',
      description: 'Step 10 policies, sign-offs, and audit log reset. BRELTZ-SYNTH-2026-V1 untouched.',
      variant: 'info',
    });
  }, [pushToast]);

  const handleAddManualNote = useCallback(
    (target: string, note: string) => {
      const result = appendManualGovernanceNote(govState, { target, note });
      setGovState(result.nextState);
      if (!result.allowed) {
        pushToast({
          title: 'Review Note Required',
          description: result.reason ?? 'Please enter at least 4 characters.',
          variant: 'warning',
        });
      } else {
        pushToast({
          title: 'Governance Note Logged',
          description: result.emittedEvent.summary,
          variant: 'success',
        });
      }
    },
    [govState, pushToast]
  );

  const handleExportDossierJson = useCallback(() => {
    if (!canExportReports) {
      pushToast({
        title: 'Export Restricted by RBAC',
        description: `Role "${govState.activeRole}" lacks export_governance_reports permission.`,
        variant: 'warning',
      });
      return;
    }
    const json = buildGovernanceDossierJson(bundle, govState, windowLabel);
    triggerBrowserDownload(
      `breltz-governance-dossier-${dateRange.endDate}.json`,
      json,
      'application/json'
    );
    if (govState.preferences.autoLogExports) {
      setGovState((prev) => ({
        ...prev,
        auditLog: [
          {
            id: `GOV-AUD-${String(prev.auditLog.length + 1).padStart(4, '0')}`,
            timestamp: new Date().toISOString(),
            actorRole: prev.activeRole,
            actorName: getStakeholderNameForRole(prev.activeRole),
            category: 'Governance Export' as const,
            severity: 'Info' as const,
            target: `breltz-governance-dossier-${dateRange.endDate}.json`,
            summary: 'Exported full Enterprise Governance Dossier (JSON)',
            detail: `Includes 19 checks, 8 DQM monitors, 12 governed metrics, 7 assumptions, RBAC matrix, and ${prev.auditLog.length} audit events.`,
          },
          ...prev.auditLog,
        ].slice(0, 120),
      }));
    }
    pushToast({
      title: 'Governance Dossier Exported',
      description: 'Downloaded full JSON governance package.',
      variant: 'success',
    });
  }, [bundle, canExportReports, dateRange.endDate, govState, pushToast, windowLabel]);

  const handleExportAuditCsv = useCallback(() => {
    if (!canExportReports) {
      pushToast({
        title: 'Export Restricted by RBAC',
        description: `Role "${govState.activeRole}" lacks export_governance_reports permission.`,
        variant: 'warning',
      });
      return;
    }
    const csv = buildAuditLogCsv(govState.auditLog);
    triggerBrowserDownload(
      `breltz-governance-audit-${dateRange.endDate}.csv`,
      csv,
      'text/csv;charset=utf-8'
    );
    if (govState.preferences.autoLogExports) {
      setGovState((prev) => ({
        ...prev,
        auditLog: [
          {
            id: `GOV-AUD-${String(prev.auditLog.length + 1).padStart(4, '0')}`,
            timestamp: new Date().toISOString(),
            actorRole: prev.activeRole,
            actorName: getStakeholderNameForRole(prev.activeRole),
            category: 'Governance Export' as const,
            severity: 'Info' as const,
            target: `breltz-governance-audit-${dateRange.endDate}.csv`,
            summary: 'Exported Governance Audit Trail (CSV)',
            detail: `Downloaded ${prev.auditLog.length} audit log records in RFC-4180 CSV format.`,
          },
          ...prev.auditLog,
        ].slice(0, 120),
      }));
    }
    pushToast({
      title: 'Audit Trail CSV Exported',
      description: `Downloaded ${govState.auditLog.length} governance audit events.`,
      variant: 'success',
    });
  }, [canExportReports, dateRange.endDate, govState, pushToast]);

  const openDqmDrilldown = useCallback(
    (dqm: DataQualityIndicator) => {
      if (!dqm.recordEntity || dqm.sampleRecordIds.length === 0) return;
      drilldown.openList({
        title: `${dqm.id} · ${dqm.label}`,
        subtitle: `${dqm.count.toLocaleString('en-IN')} affected records (${dqm.pct !== null ? `${dqm.pct.toFixed(1)}%` : 'N/A'}) · Active Window`,
        entityKey: dqm.recordEntity,
        recordIds: dqm.sampleRecordIds,
        formulaNote: dqm.detail,
      });
    },
    [drilldown]
  );

  const handleNavigateModule = useCallback(
    (moduleId: ModuleId) => {
      navigateToModule(moduleId);
    },
    [navigateToModule]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Enterprise Settings, Governance & Control Centre"
        description="Unified executive governance command, 19 automated integrity checks, configurable data-quality SLAs, governed semantic layer, financial assumption sign-off & sensitivity lab, RBAC policies, and audit provenance."
        metaItems={[
          `Health Index ${healthReport.overallScore}/100`,
          `${healthReport.hardChecksPassedCount}/${healthReport.totalChecksCount} Checks Passed · ${healthReport.failedChecksCount} Failed`,
          `${healthReport.reviewedAssumptionsCount}/${FINANCIAL_ASSUMPTIONS_REGISTRY.length} Assumptions Signed Off`,
          `${govState.auditLog.length} Audit ${govState.auditLog.length === 1 ? 'Event' : 'Events'}`,
        ]}
        actions={
          <div className="flex items-center gap-2 rounded-md border border-[#94B3DB]/24 bg-[#111B2E]/90 px-3 py-1.5">
            <label
              htmlFor="enterprise-active-role-select"
              className="text-[11px] font-medium text-[#8DA0BC] whitespace-nowrap"
            >
              Governance Role:
            </label>
            <select
              id="enterprise-active-role-select"
              value={govState.activeRole}
              onChange={(e) => handleChangeActiveRole(e.target.value as GovernanceRole)}
              className="bg-transparent font-mono text-xs font-medium text-[#5EEAD4] focus:outline-none cursor-pointer"
            >
              {ALL_GOVERNANCE_ROLES.map((r) => (
                <option key={r} value={r} className="bg-[#111B2E] text-[#F1F5F9]">
                  {r}
                </option>
              ))}
            </select>
          </div>
        }
      />

      <ModuleProvenanceBar
        datasetVersion={bundle.datasetVersion}
        seed={bundle.seedVersion}
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        matchedOrders={bundle.commerce.totalOrders}
        comparison={bundle.comparisons}
      />

      {/* Enterprise Governance Summary KPIs (concise labels to prevent truncation at 1440px) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          state="ready"
          label="Governance Health Index"
          value={`${healthReport.overallScore}/100`}
          unitHint={healthReport.dqBreachCount === 0 ? '0 SLA Breaches' : `${healthReport.dqBreachCount} SLA Breach`}
          comparisonHint="5 weighted governance pillars"
          footnote="Automated checks ≠ external audit"
          tone={healthReport.overallScore >= 85 ? 'teal' : 'amber'}
          iconName="CheckCircle2"
        />
        <KpiCard
          state="ready"
          label="Automated Integrity Checks"
          value={`${healthReport.hardChecksPassedCount}/${healthReport.totalChecksCount}`}
          unitHint={healthReport.failedChecksCount === 0 ? '0 Failed' : `${healthReport.failedChecksCount} Failed`}
          comparisonHint={`${healthReport.warningChecksCount} warnings · 5 categories`}
          footnote={`${healthReport.healthyDqmCount}/${healthReport.totalDqmCount} live DQM monitors healthy`}
          tone={healthReport.failedChecksCount === 0 ? 'teal' : 'crimson'}
          iconName="Database"
        />
        <KpiCard
          state="ready"
          label="Financial Sign-Off Posture"
          value={`${healthReport.reviewedAssumptionsCount}/${healthReport.totalAssumptionsCount}`}
          unitHint="Accepted"
          comparisonHint={`${healthReport.totalAssumptionsCount - healthReport.reviewedAssumptionsCount} pending finance review`}
          footnote={`${govState.sensitivitySnapshots.length} saved sensitivity ${govState.sensitivitySnapshots.length === 1 ? 'snapshot' : 'snapshots'}`}
          tone="amber"
          iconName="ShieldAlert"
        />
        <KpiCard
          state="ready"
          label="Governed Metrics & RBAC"
          value={`${reconciliation.governedMetrics.length} Metrics`}
          unitHint="5 Roles"
          comparisonHint={`Active: ${govState.activeRole}`}
          footnote={`${govState.approvalPolicies.filter((p) => p.enabled).length}/${govState.approvalPolicies.length} approval guards · PII ${govState.preferences.piiMaskingForNonCxRoles ? 'ON' : 'OFF'}`}
          tone="indigo"
          iconName="Layers"
        />
      </div>

      {/* 7 Enterprise Governance Tabs */}
      <div
        role="tablist"
        aria-label="Enterprise governance sections"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#94B3DB]/16 pb-2.5"
      >
        {ENTERPRISE_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#17243A] text-[#5EEAD4] border border-[#12B8A6]/40'
                  : 'text-[#A8B6CC] hover:text-[#F1F5F9] hover:bg-[#111B2E] border border-transparent'
              }`}
            >
              <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Governance Command Centre */}
      {activeTab === 'command-centre' && (
        <GovernanceCommandCentreTab
          healthReport={healthReport}
          moduleMatrix={moduleMatrix}
          priorityActions={priorityActions}
          integrityDisclaimer={reconciliation.integrityDisclaimer}
          onSelectTab={setActiveTab}
          onNavigateModule={handleNavigateModule}
        />
      )}

      {/* Tab 2: Reconciliation & Data Quality Rules */}
      {activeTab === 'reconciliation-dq' && (
        <ReconciliationDataQualityTab
          reconciliation={reconciliation}
          evaluatedDqRules={evaluatedDqRules}
          windowLabel={windowLabel}
          canEditThresholds={canEditDqThresholds}
          onUpdateThreshold={handleUpdateThreshold}
          onInspectDqm={openDqmDrilldown}
          onOpenDataIntegrations={() => handleNavigateModule('data-integrations')}
        />
      )}

      {/* Tab 3: Governed Metrics & Semantic Layer */}
      {activeTab === 'metrics-semantic' && (
        <GovernedMetricsTab
          governedMetrics={reconciliation.governedMetrics}
          onSelectMetric={setSelectedMetric}
        />
      )}

      {/* Tab 4: Financial Assumptions & Sensitivity Lab */}
      {activeTab === 'financial-assumptions' && (
        <FinancialAssumptionsTab
          bundle={bundle}
          windowLabel={windowLabel}
          assumptionSignOffs={govState.assumptionSignOffs}
          sensitivitySnapshots={govState.sensitivitySnapshots}
          canSignOff={canSignOffAssumptions}
          onUpdateSignOff={handleUpdateSignOff}
          onSaveSnapshot={handleSaveSnapshot}
          onDeleteSnapshot={handleDeleteSnapshot}
        />
      )}

      {/* Tab 5: Access Control (RBAC) & Approval Policies */}
      {activeTab === 'rbac-policies' && (
        <RbacPoliciesTab
          activeRole={govState.activeRole}
          rbacMatrix={govState.rbacMatrix}
          approvalPolicies={govState.approvalPolicies}
          canModifyRbac={canModifyRbac}
          onChangeActiveRole={handleChangeActiveRole}
          onTogglePermission={handleTogglePermission}
          onToggleApprovalPolicy={handleToggleApprovalPolicy}
        />
      )}

      {/* Tab 6: Workspace Preferences, Notifications & Data Protection */}
      {activeTab === 'workspace-protection' && (
        <WorkspaceProtectionTab
          preferences={govState.preferences}
          alertRules={govState.alertRules}
          storageDiagnostics={storageDiagnostics}
          canManagePolicies={canManagePolicies}
          onUpdatePreferences={handleUpdatePreferences}
          onToggleAlertRule={handleToggleAlertRule}
          onResetGovernanceState={handleResetGovernanceState}
        />
      )}

      {/* Tab 7: Audit Trail, Dataset Provenance & Epistemic Scope */}
      {activeTab === 'audit-provenance' && (
        <AuditProvenanceTab
          bundle={bundle}
          windowLabel={windowLabel}
          auditLog={govState.auditLog}
          canExportReports={canExportReports}
          onAddManualNote={handleAddManualNote}
          onExportDossierJson={handleExportDossierJson}
          onExportAuditCsv={handleExportAuditCsv}
        />
      )}

      {/* Drawers */}
      <MetricDependencyDrawer
        metric={selectedMetric}
        windowLabel={windowLabel}
        onClose={() => setSelectedMetric(null)}
      />
      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
