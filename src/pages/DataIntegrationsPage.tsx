import React, { useCallback, useMemo, useState } from 'react';
import { Shield } from 'lucide-react';
import {
  appendAuditTrailEvent,
  approveAndPromoteStagingBatch,
  buildInitialAuditTrail,
  buildInitialConnectors,
  buildInitialFieldMappings,
  buildInitialSyncJobs,
  computeDataIntegrationsWorkspaceView,
  createSimulatedRetryJob,
  createStagingBatch,
  DEFAULT_ROLE_PERMISSION_MATRIX,
  extractStep9PermissionMatrix,
  getAnalyticsRepository,
  hasRolePermission,
  loadEnterpriseGovernanceState,
  rejectStagingBatch,
  saveEnterpriseGovernanceState,
  transitionSyncJobStatus,
  type AnalyticsFilterState,
  type AuditTrailEntry,
  type ConnectorId,
  type ConnectorStatus,
  type FieldMappingRule,
  type GovernancePermissionKey,
  type GovernanceRole,
  type ImportValidationPreview,
  type RolePermissionMatrix,
  type SourceConnectorRecord,
  type StagingBatch,
  type SyncJobRecord,
} from '../analytics';
import { ModuleProvenanceBar } from '../components/analytics/AnalyticsDrilldown';
import { DataLineageAuditPanel } from '../components/data-integrations/DataLineageAuditPanel';
import { DataQualityReconciliationPanel } from '../components/data-integrations/DataQualityReconciliationPanel';
import { ImportIngestionStudioPanel } from '../components/data-integrations/ImportIngestionStudioPanel';
import { IntegrationCommandCentrePanel } from '../components/data-integrations/IntegrationCommandCentrePanel';
import { SchemaFieldMappingPanel } from '../components/data-integrations/SchemaFieldMappingPanel';
import { SourceConnectorRegistryPanel } from '../components/data-integrations/SourceConnectorRegistryPanel';
import { SyncMonitoringJobHistoryPanel } from '../components/data-integrations/SyncMonitoringJobHistoryPanel';
import { DataOperationsCentre } from '../components/data-ops/DataOperationsCentre';
import { RecordDetailDrawer, type InspectedRecord } from '../components/data-ops/RecordDetailDrawer';
import { PageHeader } from '../components/ui/PageHeader';
import { useRouter } from '../context/RouterContext';
import { useToast } from '../context/ToastContext';
import { useWorkspace } from '../context/WorkspaceContext';
import { getSyntheticDataRepository, type EntityKey } from '../data';
import type { ModuleId } from '../types/platform';

type IntegrationTabId =
  | 'command-centre'
  | 'connector-registry'
  | 'import-studio'
  | 'schema-mapping'
  | 'data-quality'
  | 'sync-jobs'
  | 'lineage-audit';

const WORKSPACE_TABS: { id: IntegrationTabId; label: string }[] = [
  { id: 'command-centre', label: 'Command Centre' },
  { id: 'connector-registry', label: 'Connector Registry' },
  { id: 'import-studio', label: 'Import Studio' },
  { id: 'schema-mapping', label: 'Schema & Mapping' },
  { id: 'data-quality', label: 'Data Quality' },
  { id: 'sync-jobs', label: 'Sync & Jobs' },
  { id: 'lineage-audit', label: 'Lineage & Audit' },
];

const GOVERNANCE_ROLES: GovernanceRole[] = [
  'Data Administrator',
  'CEO',
  'Growth & Marketing',
  'Operations',
  'Customer Experience',
];

export function DataIntegrationsPage() {
  const { dateRange, setInvestigationHandoff } = useWorkspace();
  const { navigateToModule } = useRouter();
  const { pushToast } = useToast();

  const dataRepo = useMemo(() => getSyntheticDataRepository(), []);
  const analyticsRepo = useMemo(() => getAnalyticsRepository(), []);
  const indexed = useMemo(() => analyticsRepo.getIndexedDataset(), [analyticsRepo]);

  const filters = useMemo<AnalyticsFilterState>(
    () => ({
      dateWindow: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        label: dateRange.label,
      },
      channel: 'all',
    }),
    [dateRange]
  );

  const bundle = useMemo(() => analyticsRepo.getAnalyticsBundle(filters), [analyticsRepo, filters]);
  const slice = useMemo(() => analyticsRepo.getFilteredSlice(filters), [analyticsRepo, filters]);

  // Tab & Sub-View State
  const [activeTab, setActiveTab] = useState<IntegrationTabId>('command-centre');
  const [selectedConnectorId, setSelectedConnectorId] = useState<ConnectorId | null>(null);
  const [importInitialSourceId, setImportInitialSourceId] = useState<ConnectorId>('CONN-FRESHDESK');
  const [showBaselineExplorer, setShowBaselineExplorer] = useState(false);

  // Local Prototype State (Strictly isolated from v2.1.0 SyntheticDataset & AnalyticsBundle)
  // Synchronized with Step 10 Enterprise Governance RBAC state in browser localStorage.
  const [activeRole, setActiveRoleState] = useState<GovernanceRole>(() => {
    const gov = loadEnterpriseGovernanceState();
    return gov.activeRole;
  });
  const [permissionMatrix, setPermissionMatrix] = useState<RolePermissionMatrix>(() => {
    const gov = loadEnterpriseGovernanceState();
    return extractStep9PermissionMatrix(gov.rbacMatrix) ?? DEFAULT_ROLE_PERMISSION_MATRIX;
  });

  const setActiveRole = useCallback((nextRole: GovernanceRole) => {
    setActiveRoleState(nextRole);
    const currentGov = loadEnterpriseGovernanceState();
    saveEnterpriseGovernanceState({ ...currentGov, activeRole: nextRole });
  }, []);
  const [connectors, setConnectors] = useState<SourceConnectorRecord[]>(() =>
    buildInitialConnectors(indexed)
  );
  const [fieldMappings, setFieldMappings] = useState<FieldMappingRule[]>(() =>
    buildInitialFieldMappings()
  );
  const [stagingBatches, setStagingBatches] = useState<StagingBatch[]>([]);
  const [syncJobs, setSyncJobs] = useState<SyncJobRecord[]>(() => buildInitialSyncJobs(indexed));
  const [qualityOverrides, setQualityOverrides] = useState<Record<string, string>>({});
  const [auditTrail, setAuditTrail] = useState<AuditTrailEntry[]>(() => buildInitialAuditTrail());

  // Record Inspector Stack (Reuses canonical RecordDetailDrawer)
  const [inspectionStack, setInspectionStack] = useState<InspectedRecord[]>([]);
  const currentInspected =
    inspectionStack.length > 0 ? inspectionStack[inspectionStack.length - 1] : null;
  const relatedLinks = useMemo(() => {
    if (!currentInspected) return [];
    return dataRepo.getRelatedRecords(currentInspected.entityKey, currentInspected.recordId);
  }, [dataRepo, currentInspected]);

  const workspaceView = useMemo(
    () =>
      computeDataIntegrationsWorkspaceView({
        bundle,
        slice,
        indexed,
        connectors,
        stagingBatches,
        syncJobs,
        qualityOverrides,
      }),
    [bundle, slice, indexed, connectors, stagingBatches, syncJobs, qualityOverrides]
  );

  const canUploadFiles = hasRolePermission(permissionMatrix, activeRole, 'upload_files');
  const canModifyMappings = hasRolePermission(permissionMatrix, activeRole, 'modify_mappings');
  const canApproveImports = hasRolePermission(permissionMatrix, activeRole, 'approve_imports');
  const canManageConnectors = hasRolePermission(permissionMatrix, activeRole, 'manage_connectors');

  const handleOpenRecord = useCallback(
    (entityKey: EntityKey, recordId: string) => {
      const rec = dataRepo.getRecordById(entityKey, recordId) as unknown as
        | Record<string, unknown>
        | undefined;
      if (!rec) return;
      setInspectionStack((prev) => [...prev, { entityKey, recordId, record: rec }]);
    },
    [dataRepo]
  );

  const handleNavigateModule = useCallback(
    (moduleId: ModuleId, label: string) => {
      setInvestigationHandoff({
        sourceModule: 'data-integrations',
        sourceLabel: 'Data & Integrations',
        targetModule: moduleId,
        label,
        createdAt: new Date().toISOString(),
      });
      navigateToModule(moduleId);
    },
    [setInvestigationHandoff, navigateToModule]
  );

  const handleUpdateConnector = useCallback(
    (
      connectorId: ConnectorId,
      patch: {
        status?: ConnectorStatus;
        importFrequency?: string;
        scheduleCronLabel?: string;
        note?: string;
      }
    ) => {
      if (!canManageConnectors) {
        pushToast({
          title: 'Connector Change Blocked',
          description: `Role "${activeRole}" does not have permission to manage connectors.`,
          variant: 'error',
        });
        return;
      }
      setConnectors((prev) =>
        prev.map((c) =>
          c.connectorId === connectorId
            ? {
                ...c,
                status: patch.status ?? c.status,
                importFrequency: patch.importFrequency ?? c.importFrequency,
                configSummary: {
                  ...c.configSummary,
                  scheduleCronLabel: patch.scheduleCronLabel ?? c.configSummary.scheduleCronLabel,
                },
              }
            : c
        )
      );
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Connector Config Change',
          actorRole: activeRole,
          actionSummary: `Updated simulated connector ${connectorId}`,
          targetRef: connectorId,
          details:
            patch.note ??
            `Simulated status set to ${patch.status ?? 'unchanged'}, frequency ${patch.importFrequency ?? 'unchanged'}.`,
        })
      );
    },
    [activeRole, canManageConnectors, pushToast]
  );

  const handleRunSimulatedCheck = useCallback(
    (connector: SourceConnectorRecord): string => {
      const msg = `Simulated config check passed for ${connector.sourceName}: proposed mappings verified locally. No live external API call or OAuth token exchange was performed.`;
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Connector Config Change',
          actorRole: activeRole,
          actionSummary: `Ran simulated configuration check on ${connector.sourceName}`,
          targetRef: connector.connectorId,
          details: msg,
        })
      );
      return msg;
    },
    [activeRole]
  );

  const handleStageBatch = useCallback(
    (params: {
      sourceName: string;
      fileName: string;
      fileFormat: 'csv' | 'xlsx';
      validation: ImportValidationPreview;
    }): StagingBatch => {
      const batch = createStagingBatch({
        batchIndex: stagingBatches.length,
        sourceName: params.sourceName,
        fileName: params.fileName,
        fileFormat: params.fileFormat,
        validation: params.validation,
        actorRole: activeRole,
      });
      setStagingBatches((prev) => [batch, ...prev]);

      // Record local staging validation job in Sync Monitoring
      const newJob: SyncJobRecord = {
        jobId: `JOB-STG-${String(syncJobs.length + 1).padStart(4, '0')}`,
        connectorId: params.validation.sourceId,
        connectorName: params.sourceName,
        importType: `Staging ${params.fileFormat.toUpperCase()} Import (${params.validation.importMode})`,
        entityId: params.validation.entityId,
        startTime: batch.createdAt,
        endTime: batch.createdAt,
        durationSec: 2,
        recordsProcessed: params.validation.totalRows,
        recordsAccepted: params.validation.acceptedRows.length,
        recordsRejected: params.validation.rejectedRows.length,
        warningCount: params.validation.warningRowCount,
        errorCount: params.validation.rejectedRows.length,
        status:
          params.validation.rejectedRows.length > 0 || params.validation.warningRowCount > 0
            ? 'Completed with Warnings'
            : 'Completed',
        isSimulated: true,
        triggeredBy: `Simulated Role: ${activeRole}`,
        errorLogs: params.validation.rejectedRows.map((r) => ({
          timestamp: batch.createdAt,
          level: 'ERROR',
          code: r.issues[0]?.code ?? 'VALIDATION_ERROR',
          recordRef: r.primaryKeyValue ?? `Row #${r.rowIndex}`,
          message: r.issues.map((i) => i.message).join(' | '),
        })),
        rejectedSamples: params.validation.rejectedRows.map((r) => ({
          rowNumber: r.rowIndex,
          recordId: r.primaryKeyValue ?? `Row #${r.rowIndex}`,
          reason: r.issues.map((i) => i.message).join('; '),
          rawSnippet: JSON.stringify(r.raw).slice(0, 140),
        })),
      };
      setSyncJobs((prev) => [newJob, ...prev]);

      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'File Import',
          actorRole: activeRole,
          actionSummary: `Staged ${params.fileName} into ${batch.batchId} (${batch.stage})`,
          targetRef: batch.batchId,
          details: `${params.validation.acceptedRows.length} accepted, ${params.validation.rejectedRows.length} rejected, mode=${params.validation.importMode}. Baseline synthetic dataset unchanged.`,
        })
      );
      pushToast({
        title: `Staging Batch ${batch.batchId} Ready`,
        description: `${params.validation.acceptedRows.length} validated rows queued for approval.`,
        variant: 'info',
      });
      return batch;
    },
    [stagingBatches.length, syncJobs.length, activeRole, pushToast]
  );

  const handleApproveBatch = useCallback(
    (batchId: string, approvalNote: string) => {
      const target = stagingBatches.find((b) => b.batchId === batchId);
      if (!target) return;
      const res = approveAndPromoteStagingBatch(target, {
        actorRole: activeRole,
        permissionMatrix,
        approvalNote,
      });
      if (res.error) {
        pushToast({ title: 'Approval Blocked', description: res.error, variant: 'error' });
        return;
      }
      setStagingBatches((prev) => prev.map((b) => (b.batchId === batchId ? res.batch : b)));
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Import Approval',
          actorRole: activeRole,
          actionSummary: `Approved & promoted staging batch ${batchId} to Staging Overlay`,
          targetRef: batchId,
          details: `${res.batch.validation.acceptedRows.length} validated rows promoted into isolated staging overlay. Note: ${res.batch.approvalNote}. v2.1.0 baseline unchanged.`,
        })
      );
      pushToast({
        title: `Batch ${batchId} Approved & Imported`,
        description: 'Promoted to isolated Staging Sandbox Overlay (v2.1.0 baseline preserved).',
        variant: 'success',
      });
    },
    [stagingBatches, activeRole, permissionMatrix, pushToast]
  );

  const handleRejectBatch = useCallback(
    (batchId: string, reason: string) => {
      const target = stagingBatches.find((b) => b.batchId === batchId);
      if (!target) return;
      const res = rejectStagingBatch(target, {
        actorRole: activeRole,
        permissionMatrix,
        reason,
      });
      if (res.error) {
        pushToast({ title: 'Cannot Reject Batch', description: res.error, variant: 'error' });
        return;
      }
      setStagingBatches((prev) => prev.map((b) => (b.batchId === batchId ? res.batch : b)));
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Import Approval',
          actorRole: activeRole,
          actionSummary: `Rejected staging batch ${batchId}`,
          targetRef: batchId,
          details: `Rejection reason: ${res.batch.rejectionReason}`,
        })
      );
    },
    [stagingBatches, activeRole, permissionMatrix, pushToast]
  );

  const handleUpdateMapping = useCallback(
    (mappingId: string, patch: Partial<FieldMappingRule>) => {
      if (!canModifyMappings) return;
      setFieldMappings((prev) =>
        prev.map((m) => (m.mappingId === mappingId ? { ...m, ...patch } : m))
      );
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Field Mapping Change',
          actorRole: activeRole,
          actionSummary: `Edited proposed field mapping ${mappingId}`,
          targetRef: mappingId,
          details: `Updated fields: ${Object.keys(patch).join(', ')}.`,
        })
      );
    },
    [activeRole, canModifyMappings]
  );

  const handleAddMapping = useCallback(
    (rule: Omit<FieldMappingRule, 'mappingId'>) => {
      if (!canModifyMappings) return;
      const mappingId = `MAP-CUST-${String(fieldMappings.length + 1).padStart(2, '0')}`;
      setFieldMappings((prev) => [{ ...rule, mappingId }, ...prev]);
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Field Mapping Change',
          actorRole: activeRole,
          actionSummary: `Added proposed mapping ${mappingId} (${rule.sourceField} -> ${rule.entityId}.${rule.canonicalField})`,
          targetRef: mappingId,
          details: `Source: ${rule.sourceName} · Type: ${rule.canonicalType}`,
        })
      );
    },
    [fieldMappings.length, activeRole, canModifyMappings]
  );

  const handleRecordQualityOverride = useCallback(
    (ruleId: string, note: string) => {
      setQualityOverrides((prev) => ({ ...prev, [ruleId]: note }));
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Data-Quality Override',
          actorRole: activeRole,
          actionSummary: `Logged governance review/override on ${ruleId}`,
          targetRef: ruleId,
          details: note,
        })
      );
    },
    [activeRole]
  );

  const handleRetryJob = useCallback(
    (job: SyncJobRecord) => {
      const retryJob = createSimulatedRetryJob(job, syncJobs.length + 1, activeRole);
      setSyncJobs((prev) => [retryJob, ...prev]);
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Simulated Sync Job',
          actorRole: activeRole,
          actionSummary: `Triggered simulated retry ${retryJob.jobId} from ${job.jobId}`,
          targetRef: retryJob.jobId,
          details: `Simulated status: ${retryJob.status} (${retryJob.recordsAccepted}/${retryJob.recordsProcessed} accepted). No external API called.`,
        })
      );
      pushToast({
        title: `Simulated Retry ${retryJob.jobId}`,
        description: `${retryJob.connectorName}: ${retryJob.status}`,
        variant: 'info',
      });
    },
    [syncJobs.length, activeRole, pushToast]
  );

  const handleCancelJob = useCallback(
    (jobId: string) => {
      setSyncJobs((prev) =>
        prev.map((j) => (j.jobId === jobId ? transitionSyncJobStatus(j, 'Cancelled') : j))
      );
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'Simulated Sync Job',
          actorRole: activeRole,
          actionSummary: `Cancelled simulated sync job ${jobId}`,
          targetRef: jobId,
          details: 'Transitioned job state to Cancelled.',
        })
      );
    },
    [activeRole]
  );

  const handleToggleRolePermission = useCallback(
    (role: GovernanceRole, key: GovernancePermissionKey) => {
      if (activeRole !== 'Data Administrator') {
        pushToast({
          title: 'Permission Matrix Locked',
          description: `Role "${activeRole}" cannot modify role permissions. Only Data Administrator can edit the conceptual RBAC matrix.`,
          variant: 'error',
        });
        return;
      }
      setPermissionMatrix((prev) => {
        const nextVal = !prev[role][key];
        const nextMatrix: RolePermissionMatrix = {
          ...prev,
          [role]: {
            ...prev[role],
            [key]: nextVal,
          },
        };
        const currentGov = loadEnterpriseGovernanceState();
        saveEnterpriseGovernanceState({
          ...currentGov,
          rbacMatrix: {
            ...currentGov.rbacMatrix,
            [role]: {
              ...currentGov.rbacMatrix[role],
              [key]: nextVal,
            },
          },
        });
        return nextMatrix;
      });
    },
    [activeRole, pushToast]
  );

  const handleAddUserAnnotation = useCallback(
    (targetRef: string, note: string) => {
      setAuditTrail((prev) =>
        appendAuditTrailEvent(prev, {
          category: 'User Annotation',
          actorRole: activeRole,
          actionSummary: `Added governance annotation on ${targetRef}`,
          targetRef,
          details: note,
        })
      );
      pushToast({
        title: 'Annotation Logged',
        description: `Recorded under Simulated Role: ${activeRole}.`,
        variant: 'success',
      });
    },
    [activeRole, pushToast]
  );

  if (showBaselineExplorer) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between rounded-lg border border-[#2DD4BF]/35 bg-[#111B2E] px-4 py-2.5 text-xs">
          <span className="text-[#E2E8F0]">
            Viewing Baseline Synthetic Entity Explorer (v{workspaceView.datasetVersion} ·{' '}
            {workspaceView.seedVersion})
          </span>
          <button
            type="button"
            onClick={() => setShowBaselineExplorer(false)}
            className="font-medium text-[#2DD4BF] hover:underline cursor-pointer"
          >
            ← Back to Data Integration Command Centre
          </button>
        </div>
        <DataOperationsCentre />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Data Integration, Connector Management & Data Operations Centre"
        description="Unified data operations workspace connecting Breltz’s 9 commerce, advertising, marketplace, fulfilment, logistics, and CX systems with governed CSV/XLSX staging, schema mapping, 15 data-quality checks, sync monitoring, and 8-hop metric lineage."
        metaItems={[
          `${workspaceView.commandCentre.totalRegisteredSources} Sources (${workspaceView.commandCentre.connectedSources} Live / ${workspaceView.commandCentre.simulatedSources} Simulated)`,
          `Health: ${workspaceView.commandCentre.integrationHealth.overallScore}/100`,
          `${stagingBatches.length} Staging ${stagingBatches.length === 1 ? 'Batch' : 'Batches'}`,
          `Baseline: ${workspaceView.seedVersion}`,
        ]}
        actions={
          <label className="inline-flex items-center gap-2 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1.5 text-xs text-[#CBD5E1]">
            <Shield className="h-3.5 w-3.5 text-[#2DD4BF] shrink-0" aria-hidden="true" />
            <span className="whitespace-nowrap">Role:</span>
            <select
              aria-label="Active simulated governance role"
              value={activeRole}
              onChange={(e) => setActiveRole(e.target.value as GovernanceRole)}
              className="bg-transparent text-xs font-medium text-[#2DD4BF] focus:outline-none cursor-pointer"
            >
              {GOVERNANCE_ROLES.map((r) => (
                <option key={r} value={r} className="bg-[#111B2E] text-[#F1F5F9]">
                  {r}
                </option>
              ))}
            </select>
          </label>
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

      {/* 7 Integrated Workspace Tabs (Single Horizontal Row at 1440px, Zero Overflow) */}
      <div
        role="tablist"
        aria-label="Data Integration and Data Operations workspaces"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#94B3DB]/16 pb-2.5"
      >
        {WORKSPACE_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded border px-2.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'border-[#2DD4BF]/65 bg-[#17243A] text-[#2DD4BF]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:border-[#94B3DB]/35 hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Tab Panel */}
      <div>
        {activeTab === 'command-centre' && (
          <IntegrationCommandCentrePanel
            summary={workspaceView.commandCentre}
            connectors={workspaceView.connectors}
            reportingWindow={workspaceView.reportingWindow}
            onInspectConnector={(id) => {
              setSelectedConnectorId(id);
              setActiveTab('connector-registry');
            }}
            onStartImportForSource={(id) => {
              setImportInitialSourceId(id);
              setActiveTab('import-studio');
            }}
            onJumpToQuality={() => setActiveTab('data-quality')}
            onJumpToJobs={() => setActiveTab('sync-jobs')}
          />
        )}

        {activeTab === 'connector-registry' && (
          <SourceConnectorRegistryPanel
            connectors={workspaceView.connectors}
            selectedConnectorId={selectedConnectorId}
            activeRole={activeRole}
            canManageConnectors={canManageConnectors}
            onSelectConnector={setSelectedConnectorId}
            onUpdateConnector={handleUpdateConnector}
            onRunSimulatedCheck={handleRunSimulatedCheck}
            onJumpToImport={(id) => {
              setImportInitialSourceId(id);
              setActiveTab('import-studio');
            }}
          />
        )}

        {activeTab === 'import-studio' && (
          <ImportIngestionStudioPanel
            connectors={workspaceView.connectors}
            initialSourceId={importInitialSourceId}
            mappingRules={fieldMappings}
            indexed={indexed}
            bundle={bundle}
            stagingBatches={stagingBatches}
            activeRole={activeRole}
            canUploadFiles={canUploadFiles}
            canApproveImports={canApproveImports}
            onStageBatch={handleStageBatch}
            onApproveBatch={handleApproveBatch}
            onRejectBatch={handleRejectBatch}
          />
        )}

        {activeTab === 'schema-mapping' && (
          <SchemaFieldMappingPanel
            mappings={fieldMappings}
            connectors={workspaceView.connectors}
            activeRole={activeRole}
            canModifyMappings={canModifyMappings}
            onUpdateMapping={handleUpdateMapping}
            onAddMapping={handleAddMapping}
            onExploreCanonicalEntity={() => setShowBaselineExplorer(true)}
          />
        )}

        {activeTab === 'data-quality' && (
          <DataQualityReconciliationPanel
            rules={workspaceView.qualityRules}
            health={workspaceView.commandCentre.integrationHealth}
            reportingWindow={workspaceView.reportingWindow}
            onInspectRecord={handleOpenRecord}
            onRecordOverride={handleRecordQualityOverride}
            onNavigateSettingsGovernance={(label) =>
              handleNavigateModule('settings-governance', label)
            }
            onOpenLegacyExplorer={() => setShowBaselineExplorer(true)}
          />
        )}

        {activeTab === 'sync-jobs' && (
          <SyncMonitoringJobHistoryPanel
            jobs={syncJobs}
            onRetryJob={handleRetryJob}
            onCancelJob={handleCancelJob}
          />
        )}

        {activeTab === 'lineage-audit' && (
          <DataLineageAuditPanel
            lineages={workspaceView.lineages}
            auditTrail={auditTrail}
            activeRole={activeRole}
            permissionMatrix={permissionMatrix}
            onChangeActiveRole={setActiveRole}
            onToggleRolePermission={handleToggleRolePermission}
            onInspectRecord={handleOpenRecord}
            onNavigateModule={handleNavigateModule}
            onAddUserAnnotation={handleAddUserAnnotation}
          />
        )}
      </div>

      {/* Canonical Record Detail & Relational Traversal Drawer */}
      <RecordDetailDrawer
        inspected={currentInspected}
        historyDepth={Math.max(0, inspectionStack.length - 1)}
        relatedLinks={relatedLinks}
        onClose={() => setInspectionStack([])}
        onNavigateBack={() => setInspectionStack((prev) => prev.slice(0, -1))}
        onSelectRelated={(entityKey, recordId) => handleOpenRecord(entityKey, recordId)}
      />
    </div>
  );
}
