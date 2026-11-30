import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Database,
  FileCode2,
  Layers,
  RefreshCw,
  ShieldCheck,
} from 'lucide-react';
import {
  getSyntheticDataRepository,
  type EntityKey,
} from '../../data';
import { useToast } from '../../context/ToastContext';
import { Button } from '../ui/Button';
import { DataTable } from '../ui/DataTable';
import { FilterBar } from '../ui/FilterBar';
import { KpiCard } from '../ui/KpiCard';
import { PageHeader } from '../ui/PageHeader';
import { DataDictionaryPanel } from './DataDictionaryPanel';
import { DataQualityPanel } from './DataQualityPanel';
import { ENTITY_TABLE_CONFIGS } from './entityTableConfigs';
import { ProvenanceAndFactsPanel } from './ProvenanceAndFactsPanel';
import { RecordDetailDrawer, type InspectedRecord } from './RecordDetailDrawer';

type DataOpsTab = 'explorer' | 'quality' | 'reference-facts' | 'dictionary';

export function DataOperationsCentre() {
  const { pushToast } = useToast();
  const repo = useMemo(() => getSyntheticDataRepository(), []);

  const metadata = repo.getMetadata();
  const entitySummaries = useMemo(() => repo.getEntitySummaries(), [repo]);
  const [qualityReport, setQualityReport] = useState(() => repo.getDataQualityReport());
  const [isRevalidating, setIsRevalidating] = useState(false);

  const [activeTab, setActiveTab] = useState<DataOpsTab>('explorer');
  const [activeEntity, setActiveEntity] = useState<EntityKey>('orders');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [pageSize, setPageSize] = useState(15);

  const [inspectionStack, setInspectionStack] = useState<InspectedRecord[]>([]);

  const currentInspected =
    inspectionStack.length > 0 ? inspectionStack[inspectionStack.length - 1] : null;

  const relatedLinks = useMemo(() => {
    if (!currentInspected) return [];
    return repo.getRelatedRecords(currentInspected.entityKey, currentInspected.recordId);
  }, [repo, currentInspected]);

  const entityConfig = ENTITY_TABLE_CONFIGS[activeEntity];
  const activeSummary = entitySummaries.find((e) => e.key === activeEntity)!;

  const rawRows = useMemo(
    () => repo.getEntityRecords(activeEntity) as unknown as Record<string, unknown>[],
    [repo, activeEntity]
  );

  const filteredRows = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return rawRows.filter((row) => {
      for (const dim of entityConfig.filters) {
        const selected = filterValues[dim.id];
        if (!selected || selected === 'all') continue;
        if (dim.id === '__missingOrderId') {
          const hasOrder = row.orderId !== null && row.orderId !== undefined;
          if (selected === 'missing' && hasOrder) return false;
          if (selected === 'linked' && !hasOrder) return false;
        } else if (String(row[dim.id] ?? '') !== selected) {
          return false;
        }
      }

      if (!q) return true;
      return entityConfig.searchFields.some((field) => {
        const val = row[field];
        return val !== null && val !== undefined && String(val).toLowerCase().includes(q);
      });
    });
  }, [rawRows, searchQuery, filterValues, entityConfig]);

  const handleSelectEntity = (key: EntityKey, presetFilters?: Record<string, string>) => {
    setActiveEntity(key);
    setSearchQuery('');
    setFilterValues(presetFilters ?? {});
    setActiveTab('explorer');
  };

  const handleOpenRecord = (entityKey: EntityKey, recordId: string) => {
    const record = repo.getRecordById(entityKey, recordId) as unknown as
      | Record<string, unknown>
      | undefined;
    if (!record) return;
    setInspectionStack((prev) => [...prev, { entityKey, recordId, record }]);
  };

  const handleRevalidate = () => {
    setIsRevalidating(true);
    window.setTimeout(() => {
      const nextReport = repo.revalidate();
      setQualityReport(nextReport);
      setIsRevalidating(false);
      pushToast({
        title: `Data Quality Validation: ${nextReport.overallStatus}`,
        description: `${nextReport.totalRecordsChecked.toLocaleString('en-IN')} records verified · ${nextReport.failedChecks} errors · ${nextReport.warningChecks} intentional warning checks.`,
        variant: nextReport.failedChecks === 0 ? 'success' : 'error',
      });
    }, 320);
  };

  const domainGroups = [
    'Core Commerce',
    'Marketing & Attribution',
    'Fulfilment & Returns',
    'Customer & Content',
  ] as const;

  const tabItems: { id: DataOpsTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'explorer', label: 'Entity & Record Explorer', icon: Database },
    { id: 'quality', label: `Data Quality (${qualityReport.warningChecks} Warnings)`, icon: ShieldCheck },
    { id: 'reference-facts', label: 'Discovery Call Reference Facts', icon: BookOpen },
    { id: 'dictionary', label: 'Data Dictionary & Schema', icon: FileCode2 },
  ];

  return (
    <div className="space-y-6">
      {/* Mandatory Provenance Banner */}
      <div
        role="status"
        aria-label="Synthetic dataset provenance notice"
        className="flex flex-col gap-2.5 rounded-lg border border-[#F5B942]/35 bg-gradient-to-r from-[#F5B942]/14 via-[#1B2235] to-[#111B2E] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
      >
        <div className="flex items-start sm:items-center gap-2.5">
          <AlertTriangle className="mt-0.5 sm:mt-0 h-4 w-4 shrink-0 text-[#F5B942]" aria-hidden="true" />
          <div className="min-w-0">
            <div className="font-mono text-xs font-semibold tracking-wide text-[#F5B942]">
              {metadata.provenanceBanner}
            </div>
            <div className="mt-0.5 text-[11.5px] text-[#CBD5E1]">
              Dataset <span className="font-mono text-[#5EEAD4]">v{metadata.datasetVersion}</span> ·
              Deterministic seed <span className="font-mono text-[#F1F5F9]">{metadata.seedVersion}</span> ·
              Window <span className="font-mono text-[#F1F5F9]">{metadata.windowStart} → {metadata.windowEnd}</span> ·
              Lifecycle as of <span className="font-mono text-[#F1F5F9]">{metadata.lifecycleAsOfDate}</span>
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setActiveTab('reference-facts')}
          className="self-start sm:self-center shrink-0 rounded-md border border-[#F5B942]/35 bg-[#F5B942]/10 px-3 py-1.5 text-xs font-medium text-[#FDE68A] hover:bg-[#F5B942]/20 transition-colors cursor-pointer"
        >
          View Discovery Reference Facts
        </button>
      </div>

      {/* Page Header */}
      <PageHeader
        title="Data & Integrations — Data Operations Centre"
        description="Deterministic, normalized synthetic business data engine serving as the single relational source of truth across all nine BRELTZ INTELLIGENCE modules."
        metaItems={[
          `Version: v${metadata.datasetVersion}`,
          `Seed: ${metadata.seedVersion}`,
          `PRNG: ${metadata.prngAlgorithm}`,
          `Status: ${metadata.status}`,
        ]}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRevalidate}
              leftIcon={
                <RefreshCw className={`h-3.5 w-3.5 ${isRevalidating ? 'animate-spin' : ''}`} />
              }
            >
              Re-run Validation
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => setActiveTab('dictionary')}
              leftIcon={<Layers className="h-3.5 w-3.5" />}
            >
              Schema Dictionary
            </Button>
          </>
        }
      />

      {/* A. Dataset Overview KPI Strip */}
      <section aria-label="Synthetic dataset overview metrics">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Normalized Entities"
            value={String(metadata.entityCount)}
            unitHint="Relational tables"
            comparisonHint="12 primary views + order line items"
            footnote={`Seed: ${metadata.seedVersion}`}
            tone="teal"
            iconName="Database"
            state={isRevalidating ? 'loading' : 'ready'}
          />
          <KpiCard
            label="Total Synthetic Records"
            value={metadata.totalRecordCount.toLocaleString('en-IN')}
            unitHint="Deterministic rows"
            comparisonHint="2k customers · 5k orders · 1k tickets"
            footnote={`Window: ${metadata.windowStart} to ${metadata.windowEnd}`}
            tone="indigo"
            iconName="Layers"
            state={isRevalidating ? 'loading' : 'ready'}
          />
          <KpiCard
            label="Referential Integrity"
            value={qualityReport.referentialIntegrityStatus === 'Intact' ? '100%' : 'Broken'}
            unitHint={`${qualityReport.passedChecks}/${qualityReport.passedChecks + qualityReport.failedChecks} hard rules`}
            comparisonHint={`${qualityReport.totalErrorIssues} broken foreign keys or errors`}
            footnote="PK, FK, dates, financials & Return/RTO"
            tone="teal"
            iconName="CheckCircle2"
            state={isRevalidating ? 'loading' : 'ready'}
          />
          <KpiCard
            label="Intentional Data Warnings"
            value={qualityReport.totalWarningIssues.toLocaleString('en-IN')}
            unitHint={`${qualityReport.warningChecks} warning rules`}
            comparisonHint="UTMs, unlinked tickets & claim gaps"
            footnote="Realistic gaps preserved as warnings"
            tone="amber"
            iconName="ShieldAlert"
            state={isRevalidating ? 'loading' : 'ready'}
          />
        </div>
      </section>

      {/* Sub-navigation Tabs */}
      <div
        role="tablist"
        aria-label="Data Operations Centre sections"
        className="flex flex-wrap items-center gap-2 border-b border-[#94B3DB]/14 pb-3"
      >
        {tabItems.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 rounded-md border px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'border-[#12B8A6]/45 bg-[#12B8A6]/15 text-[#5EEAD4]'
                  : 'border-[#94B3DB]/14 bg-[#111B2E] text-[#A8B6CC] hover:border-[#94B3DB]/28 hover:text-[#F1F5F9]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: Entity & Record Explorer */}
      {activeTab === 'explorer' && (
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {/* B. Entity Explorer Rail */}
          <aside
            aria-label="Synthetic entities explorer"
            className="xl:col-span-3 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5 h-fit"
          >
            <div className="flex items-center justify-between px-1.5 pb-2.5 border-b border-[#94B3DB]/12">
              <span className="font-display text-xs font-semibold text-[#F1F5F9]">
                Entity Explorer
              </span>
              <span className="font-mono text-[10.5px] text-[#8DA0BC]">
                {entitySummaries.length} tables
              </span>
            </div>

            <div className="mt-3 space-y-4">
              {domainGroups.map((group) => {
                const items = entitySummaries.filter((e) => e.domainGroup === group);
                return (
                  <div key={group}>
                    <div className="px-2 pb-1.5 text-[10.5px] font-medium uppercase tracking-wider text-[#71829C]">
                      {group}
                    </div>
                    <ul className="space-y-1">
                      {items.map((item) => {
                        const isSelected = item.key === activeEntity;
                        return (
                          <li key={item.key}>
                            <button
                              type="button"
                              onClick={() => handleSelectEntity(item.key)}
                              aria-current={isSelected ? 'true' : undefined}
                              className={`flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                                isSelected
                                  ? 'border border-[#12B8A6]/35 bg-[#12B8A6]/14 text-[#F1F5F9] font-medium'
                                  : 'border border-transparent text-[#A8B6CC] hover:bg-[#17243A] hover:text-[#F1F5F9]'
                              }`}
                            >
                              <span className="truncate">{item.label}</span>
                              <span
                                className={`font-mono text-[11px] tabular-nums shrink-0 ${
                                  isSelected ? 'text-[#5EEAD4]' : 'text-[#71829C]'
                                }`}
                              >
                                {item.recordCount.toLocaleString('en-IN')}
                              </span>
                            </button>
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* D. Record Explorer */}
          <div className="xl:col-span-9 space-y-4 min-w-0">
            <FilterBar
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
              searchPlaceholder={entityConfig.searchPlaceholder}
              dimensions={entityConfig.filters}
              values={filterValues}
              onFilterChange={(dimId, val) =>
                setFilterValues((prev) => ({ ...prev, [dimId]: val }))
              }
              onReset={() => {
                setSearchQuery('');
                setFilterValues({});
              }}
              rightSlot={
                <label className="inline-flex items-center gap-1.5 text-xs text-[#8DA0BC]">
                  <span>Rows:</span>
                  <select
                    aria-label="Rows per page"
                    value={pageSize}
                    onChange={(e) => setPageSize(Number(e.target.value))}
                    className="h-7 rounded border border-[#94B3DB]/16 bg-[#17243A] px-2 text-xs text-[#E2E8F0] focus:border-[#12B8A6] focus:outline-none cursor-pointer"
                  >
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </label>
              }
            />

            <DataTable
              key={activeEntity}
              title={activeSummary.label}
              description={`${activeSummary.description} Click any row to inspect full fields and traverse linked records.`}
              columns={entityConfig.columns}
              rows={filteredRows}
              rowKey={(row) => String(row[entityConfig.primaryKey])}
              state={isRevalidating ? 'loading' : 'ready'}
              pageSize={pageSize}
              emptyTitle="No matching synthetic records"
              emptyDescription="Adjust or reset the active search query or dropdown filters to view records in this entity."
              emptyActionLabel="Reset Filters"
              onEmptyAction={() => {
                setSearchQuery('');
                setFilterValues({});
              }}
              onRowClick={(row) =>
                handleOpenRecord(activeEntity, String(row[entityConfig.primaryKey]))
              }
              headerActions={
                <span className="font-mono text-[11px] text-[#8DA0BC]">
                  PK: {activeSummary.primaryKey}
                </span>
              }
            />
          </div>
        </div>
      )}

      {/* TAB 2: Data Quality & Validation */}
      {activeTab === 'quality' && (
        <DataQualityPanel
          report={qualityReport}
          onJumpToEntity={(entityKey, presetFilter) =>
            handleSelectEntity(entityKey, presetFilter)
          }
          onInspectRecord={(entityKey, recordId) => handleOpenRecord(entityKey, recordId)}
        />
      )}

      {/* TAB 3: Discovery Call Reference Facts & Provenance Separation */}
      {activeTab === 'reference-facts' && (
        <ProvenanceAndFactsPanel
          referenceFacts={repo.getReferenceFacts()}
          syntheticAssumptions={repo.getSyntheticAssumptions()}
          futureMetricContracts={repo.getFutureMetricContracts()}
          unverifiedHypotheses={repo.getUnverifiedHypotheses()}
        />
      )}

      {/* TAB 4: Data Dictionary */}
      {activeTab === 'dictionary' && (
        <DataDictionaryPanel
          dictionary={repo.getDataDictionary()}
          summaries={entitySummaries}
          onExploreEntity={(entityKey) => handleSelectEntity(entityKey)}
        />
      )}

      {/* Record Detail & Relational Traversal Drawer */}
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
