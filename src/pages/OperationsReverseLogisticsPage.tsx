import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, X } from 'lucide-react';
import {
  computeOperationsIntelligenceView,
  formatInrCompact,
  getAnalyticsRepository,
  type AnalyticsFilterState,
  type OperationalReturnRecord,
  type OperationsHandoffLink,
  type OpsCaseMutation,
  type ReverseLifecycleStage,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import { CostFinancialImpactPanel } from '../components/operations-intelligence/CostFinancialImpactPanel';
import { InventoryRecoveryPanel } from '../components/operations-intelligence/InventoryRecoveryPanel';
import { OperationalLedgerPanel } from '../components/operations-intelligence/OperationalLedgerPanel';
import { OperationalRecordDrawer } from '../components/operations-intelligence/OperationalRecordDrawer';
import { OperationsCommandCentrePanel } from '../components/operations-intelligence/OperationsCommandCentrePanel';
import { ReverseLogisticsTrackerPanel } from '../components/operations-intelligence/ReverseLogisticsTrackerPanel';
import { WarehouseQcPanel } from '../components/operations-intelligence/WarehouseQcPanel';
import { FilterBar, type FilterDimensionConfig } from '../components/ui/FilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { useRouter } from '../context/RouterContext';
import { useWorkspace } from '../context/WorkspaceContext';
import type { QcGrade, ReturnType, SalesChannel } from '../data';
import type { ModuleId } from '../types/platform';

type OpsTabId = 'command' | 'tracker' | 'qc' | 'inventory' | 'financial' | 'ledger';

const WORKSPACE_TABS: { id: OpsTabId; label: string }[] = [
  { id: 'command', label: 'Operations Command Centre' },
  { id: 'tracker', label: 'Reverse Logistics Tracker' },
  { id: 'qc', label: 'Warehouse QC & Inspection' },
  { id: 'inventory', label: 'Inventory Recovery & Disposition' },
  { id: 'financial', label: 'Cost & Financial Impact' },
  { id: 'ledger', label: 'Operational Investigation Ledger' },
];

const CONNECTED_MODULES: {
  moduleId: ModuleId;
  label: string;
  note: string;
}[] = [
  {
    moduleId: 'return-intelligence',
    label: 'Return Intelligence',
    note: 'Return reasons, channel rates & customer cohorts',
  },
  {
    moduleId: 'customer-save-centre',
    label: 'Customer Save Centre',
    note: 'Pre-return tickets, friction signals & save workflows',
  },
  {
    moduleId: 'product-content-audit',
    label: 'Product & Content Audit',
    note: 'Commuter 28L laptop specs, sizing & colour accuracy',
  },
  {
    moduleId: 'marketing-profitability',
    label: 'Marketing Profitability',
    note: 'Return-adjusted campaign ROAS & creative alignment',
  },
  {
    moduleId: 'executive-overview',
    label: 'Executive Overview',
    note: 'Contribution margin bridge & blocked working capital',
  },
  {
    moduleId: 'settings-governance',
    label: 'Settings & Governance',
    note: 'FIN-ASSUMP-02/03/04/06/07 & reconciliation checks',
  },
];

export function OperationsReverseLogisticsPage() {
  const {
    dateRange,
    investigationHandoff,
    setInvestigationHandoff,
    clearInvestigationHandoff,
  } = useWorkspace();
  const { navigateToModule } = useRouter();
  const analyticsRepo = useMemo(() => getAnalyticsRepository(), []);
  const filterOptions = useMemo(() => analyticsRepo.getFilterOptions(), [analyticsRepo]);
  const indexed = useMemo(() => analyticsRepo.getIndexedDataset(), [analyticsRepo]);
  const drilldown = useAnalyticsDrilldown();

  const [activeTab, setActiveTab] = useState<OpsTabId>('command');

  // Section 12: Multi-dimension filters + Search
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [productLineFilter, setProductLineFilter] = useState<string>('all');
  const [returnTypeFilter, setReturnTypeFilter] = useState<string>('all');
  const [courierFilter, setCourierFilter] = useState<string>('all');
  const [qcGradeFilter, setQcGradeFilter] = useState<string>('all');
  const [lifecycleFilter, setLifecycleFilter] = useState<string>('all');
  const [refundFilter, setRefundFilter] = useState<string>('all');
  const [handoffBannerLabel, setHandoffBannerLabel] = useState<string | null>(null);

  // Prototype local operational case mutations & 9-entity relational drawer state
  const [opsMutations, setOpsMutations] = useState<Record<string, OpsCaseMutation>>({});
  const [selectedReturnId, setSelectedReturnId] = useState<string | null>(null);

  // Consume incoming investigation handoffs while strictly preserving global dateRange
  useEffect(() => {
    if (
      !investigationHandoff ||
      investigationHandoff.targetModule !== 'operations-reverse-logistics'
    ) {
      return;
    }
    if (
      investigationHandoff.channel &&
      filterOptions.channels.includes(investigationHandoff.channel as SalesChannel)
    ) {
      setChannelFilter(investigationHandoff.channel);
    }
    if (investigationHandoff.productName) {
      const matchedLine = filterOptions.productLines.find(
        (pl) =>
          pl === investigationHandoff.productName ||
          investigationHandoff.productName!.toLowerCase().includes(pl.toLowerCase())
      );
      if (matchedLine) setProductLineFilter(matchedLine);
    }
    if (investigationHandoff.returnId) {
      setSelectedReturnId(investigationHandoff.returnId);
      setActiveTab('ledger');
    }
    setHandoffBannerLabel(
      `From ${investigationHandoff.sourceLabel}: ${investigationHandoff.label}`
    );
    clearInvestigationHandoff();
  }, [investigationHandoff, filterOptions, clearInvestigationHandoff]);

  // Propagate central AnalyticsFilterState dimensions into the single-source AnalyticsBundle
  const engineQcGrade: QcGrade | 'all' =
    qcGradeFilter === 'Grade A' ||
    qcGradeFilter === 'Grade B' ||
    qcGradeFilter === 'Non-Resellable'
      ? qcGradeFilter
      : 'all';

  const filters = useMemo<AnalyticsFilterState>(
    () => ({
      dateWindow: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        label: dateRange.label,
      },
      channel: channelFilter as SalesChannel | 'all',
      productLine: productLineFilter,
      returnType: returnTypeFilter as ReturnType | 'all',
      qcGrade: engineQcGrade,
    }),
    [dateRange, channelFilter, productLineFilter, returnTypeFilter, engineQcGrade]
  );

  const bundle = useMemo(
    () => analyticsRepo.getAnalyticsBundle(filters),
    [analyticsRepo, filters]
  );
  const filteredSlice = useMemo(
    () => analyticsRepo.getFilteredSlice(filters),
    [analyticsRepo, filters]
  );

  const opsView = useMemo(
    () => computeOperationsIntelligenceView(bundle, filteredSlice, indexed, opsMutations),
    [bundle, filteredSlice, indexed, opsMutations]
  );

  // Full index of active operational records for live drawer resolution & QC click-through
  const recordById = useMemo(() => {
    const map = new Map<string, OperationalReturnRecord>();
    for (const r of opsView.tracker.records) {
      map.set(r.returnId, r);
    }
    return map;
  }, [opsView.tracker.records]);

  // Client-side filtering for Courier, Pending/Unreceived QC statuses, Lifecycle Stage, Refund Status, and Search
  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return opsView.tracker.records.filter((r) => {
      if (courierFilter !== 'all' && r.courierPartner !== courierFilter) return false;
      if (
        qcGradeFilter === 'QC Pending / Uninspected' &&
        r.qcStatus !== 'QC Pending / Uninspected'
      ) {
        return false;
      }
      if (qcGradeFilter === 'Not Yet Received' && r.qcStatus !== 'Not Yet Received') {
        return false;
      }
      if (lifecycleFilter !== 'all' && r.lifecycleStage !== lifecycleFilter) return false;
      if (refundFilter !== 'all' && r.refundStatus !== refundFilter) return false;
      if (!q) return true;
      return (
        r.returnId.toLowerCase().includes(q) ||
        r.orderId.toLowerCase().includes(q) ||
        r.customerName.toLowerCase().includes(q) ||
        r.customerId.toLowerCase().includes(q) ||
        r.sku.toLowerCase().includes(q) ||
        r.productName.toLowerCase().includes(q) ||
        r.courierPartner.toLowerCase().includes(q) ||
        r.returnReasonCategory.toLowerCase().includes(q) ||
        r.lifecycleStage.toLowerCase().includes(q) ||
        r.inventoryDisposition.toLowerCase().includes(q) ||
        r.assignedOwner.toLowerCase().includes(q) ||
        (r.qcInspectionId ?? '').toLowerCase().includes(q)
      );
    });
  }, [
    opsView.tracker.records,
    courierFilter,
    qcGradeFilter,
    lifecycleFilter,
    refundFilter,
    searchQuery,
  ]);

  const selectedRecord = useMemo(
    () => (selectedReturnId ? recordById.get(selectedReturnId) ?? null : null),
    [selectedReturnId, recordById]
  );

  const filterDimensions = useMemo<FilterDimensionConfig[]>(
    () => [
      {
        id: 'channel',
        label: 'Channel',
        options: [
          { value: 'all', label: 'All Channels' },
          ...filterOptions.channels.map((ch) => ({ value: ch, label: ch })),
        ],
      },
      {
        id: 'productLine',
        label: 'Product Line',
        options: [
          { value: 'all', label: 'All Lines' },
          ...filterOptions.productLines.map((pl) => ({ value: pl, label: pl })),
        ],
      },
      {
        id: 'returnType',
        label: 'Return Type',
        options: [
          { value: 'all', label: 'All Types' },
          { value: 'Customer-Initiated Return', label: 'Customer-Initiated Return' },
          { value: 'Courier RTO', label: 'Courier RTO (COD)' },
        ],
      },
      {
        id: 'courier',
        label: 'Courier',
        options: [
          { value: 'all', label: 'All Couriers' },
          ...opsView.filterOptions.couriers.map((c) => ({ value: c, label: c })),
        ],
      },
      {
        id: 'qcGrade',
        label: 'QC Grade',
        options: [
          { value: 'all', label: 'All QC Outcomes' },
          ...opsView.filterOptions.qcGrades.map((g) => ({ value: g, label: g })),
        ],
      },
      {
        id: 'lifecycle',
        label: 'Lifecycle Stage',
        options: [
          { value: 'all', label: 'All 9 Stages' },
          ...opsView.filterOptions.lifecycleStages.map((s) => ({ value: s, label: s })),
        ],
      },
      {
        id: 'refund',
        label: 'Refund Status',
        options: [
          { value: 'all', label: 'All Refund States' },
          ...opsView.filterOptions.refundStatuses.map((s) => ({ value: s, label: s })),
        ],
      },
    ],
    [filterOptions, opsView.filterOptions]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setChannelFilter('all');
    setProductLineFilter('all');
    setReturnTypeFilter('all');
    setCourierFilter('all');
    setQcGradeFilter('all');
    setLifecycleFilter('all');
    setRefundFilter('all');
  }, []);

  const handleSelectRecord = useCallback((record: OperationalReturnRecord) => {
    setSelectedReturnId(record.returnId);
  }, []);

  const handleJumpToTrackerStage = useCallback((stage: ReverseLifecycleStage) => {
    setLifecycleFilter(stage);
    setActiveTab('tracker');
  }, []);

  const handleUpdateOpsRecord = useCallback(
    (returnId: string, owner: string, note: string) => {
      setOpsMutations((prev) => ({
        ...prev,
        [returnId]: {
          returnId,
          assignedOwner: owner,
          statusNote: note.trim() ? note.trim() : undefined,
          updatedAt: new Date().toISOString(),
        },
      }));
    },
    []
  );

  const handleCrossModuleHandoff = useCallback(
    (link: OperationsHandoffLink) => {
      setInvestigationHandoff({
        sourceModule: 'operations-reverse-logistics',
        sourceLabel: 'Operations & Reverse Logistics',
        targetModule: link.targetModule,
        label: link.context.label,
        channel: link.context.channel,
        productName: link.context.productName,
        colour: link.context.colour,
        reason: link.context.reason,
        returnId: link.context.returnId,
        ticketId: link.context.ticketId,
        createdAt: new Date().toISOString(),
      });
      navigateToModule(link.targetModule);
    },
    [setInvestigationHandoff, navigateToModule]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Operations & Reverse Logistics Intelligence"
        description="End-to-end reverse logistics intelligence connecting return initiation, courier pickup, reverse transit, warehouse receipt, QC inspection, inventory recovery, refund status, and FIN-ASSUMP cost reconciliation."
        metaItems={[
          'Farhan Qureshi · Head of Operations & Supply Chain',
          `${opsView.tracker.records.length} active return & RTO lines`,
          `Blocked COGS: ${formatInrCompact(opsView.inventoryRecovery.unitSummary.totalBlockedCogs)} (${formatInrCompact(bundle.contribution.blockedInventoryCapitalAtCogs)} pre-QC)`,
        ]}
      />

      <ModuleProvenanceBar
        datasetVersion={bundle.datasetVersion}
        seed={bundle.seedVersion}
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        matchedOrders={bundle.commerce.totalOrders}
        comparison={bundle.comparisons}
      />

      {handoffBannerLabel && (
        <div className="rounded-lg border border-[#2DD4BF]/35 bg-[#0E1E28] px-4 py-2.5 flex items-center justify-between gap-3 text-xs">
          <div className="flex items-center gap-2 text-[#CBD5E1]">
            <Compass className="h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-[#F1F5F9]">Active Investigation Context:</strong>{' '}
              {handoffBannerLabel} (Reporting window preserved: {dateRange.startDate} →{' '}
              {dateRange.endDate})
            </span>
          </div>
          <button
            type="button"
            onClick={() => setHandoffBannerLabel(null)}
            aria-label="Dismiss investigation context banner"
            className="text-[#8DA0BC] hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Multi-Dimension Filter Bar (7 Operational Dimensions + Search) */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search Return ID, Order ID, Customer, SKU, Courier, QC ID, Owner, or Disposition…"
        dimensions={filterDimensions}
        values={{
          channel: channelFilter,
          productLine: productLineFilter,
          returnType: returnTypeFilter,
          courier: courierFilter,
          qcGrade: qcGradeFilter,
          lifecycle: lifecycleFilter,
          refund: refundFilter,
        }}
        onFilterChange={(id, val) => {
          if (id === 'channel') setChannelFilter(val);
          if (id === 'productLine') setProductLineFilter(val);
          if (id === 'returnType') setReturnTypeFilter(val);
          if (id === 'courier') setCourierFilter(val);
          if (id === 'qcGrade') setQcGradeFilter(val);
          if (id === 'lifecycle') setLifecycleFilter(val);
          if (id === 'refund') setRefundFilter(val);
        }}
        onReset={handleResetFilters}
      />

      {/* Six-Tab Workspace Navigation */}
      <div
        role="tablist"
        aria-label="Operations and Reverse Logistics workspace views"
        className="flex flex-wrap items-center gap-1 border-b border-[#94B3DB]/16 pb-2"
      >
        {WORKSPACE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded-md px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#12B8A6]/18 text-[#F1F5F9] border border-[#2DD4BF]/50'
                  : 'text-[#A8B6CC] border border-transparent hover:bg-[#111B2E] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
              {tab.id === 'ledger' && (
                <span className="ml-1 font-mono text-[11px] text-[#8DA0BC] tabular-nums">
                  ({filteredRecords.length})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Workspace Tab Panel */}
      <div>
        {activeTab === 'command' && (
          <OperationsCommandCentrePanel
            view={opsView}
            onJumpToTrackerStage={handleJumpToTrackerStage}
            onJumpToTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'tracker' && (
          <ReverseLogisticsTrackerPanel
            view={opsView}
            records={filteredRecords}
            onSelectRecord={handleSelectRecord}
            onResetFilters={handleResetFilters}
          />
        )}

        {activeTab === 'qc' && (
          <WarehouseQcPanel
            view={opsView}
            recordById={recordById}
            onSelectRecord={handleSelectRecord}
          />
        )}

        {activeTab === 'inventory' && (
          <InventoryRecoveryPanel
            view={opsView}
            records={filteredRecords}
            onSelectRecord={handleSelectRecord}
            onCrossModuleHandoff={handleCrossModuleHandoff}
          />
        )}

        {activeTab === 'financial' && (
          <CostFinancialImpactPanel
            view={opsView}
            onCrossModuleHandoff={handleCrossModuleHandoff}
          />
        )}

        {activeTab === 'ledger' && (
          <OperationalLedgerPanel
            view={opsView}
            records={filteredRecords}
            onSelectRecord={handleSelectRecord}
            onCrossModuleHandoff={handleCrossModuleHandoff}
            onResetFilters={handleResetFilters}
          />
        )}
      </div>

      {/* Connected Modules Cross-Handoff Rail */}
      <section className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#F1F5F9]">
            Connected Breltz Intelligence Modules (Active Window &amp; Operational Context Preserved)
          </h3>
          <span className="font-mono text-[11px] text-[#7E92AF]">
            {dateRange.startDate} → {dateRange.endDate}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
          {CONNECTED_MODULES.map((m) => (
            <button
              key={m.moduleId}
              type="button"
              onClick={() =>
                handleCrossModuleHandoff({
                  targetModule: m.moduleId,
                  label: m.label,
                  description: m.note,
                  context: {
                    label:
                      productLineFilter !== 'all'
                        ? `Operations ${productLineFilter} reverse logistics context`
                        : 'Operations & Reverse Logistics investigation handoff',
                    channel: channelFilter !== 'all' ? channelFilter : undefined,
                    productName: productLineFilter !== 'all' ? productLineFilter : undefined,
                  },
                })
              }
              className="rounded-md border border-[#94B3DB]/16 bg-[#17243A] px-3 py-2.5 text-left transition-colors hover:border-[#2DD4BF]/45 hover:bg-[#1B2A44] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1.5 text-xs font-medium text-[#2DD4BF]">
                <span className="truncate">{m.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </div>
              <div className="mt-0.5 text-[11px] text-[#8DA0BC] line-clamp-2">{m.note}</div>
            </button>
          ))}
        </div>
      </section>

      {/* 9-Entity Relational Operational Record Inspector Drawer */}
      <OperationalRecordDrawer
        record={selectedRecord}
        indexed={indexed}
        onClose={() => setSelectedReturnId(null)}
        onUpdateOpsRecord={handleUpdateOpsRecord}
        onInspectEntity={(entityKey, recordId) => drilldown.openRecord(entityKey, recordId)}
        onCrossModuleHandoff={handleCrossModuleHandoff}
      />

      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
