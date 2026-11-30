import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowUpRight,
  Compass,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  computeReturnIntelligenceView,
  formatInrExact,
  getAnalyticsRepository,
  type AnalyticsFilterState,
  type ReturnInvestigationRow,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import { ChannelCohortPanel } from '../components/return-intelligence/ChannelCohortPanel';
import { InvestigationPrioritiesPanel } from '../components/return-intelligence/InvestigationPrioritiesPanel';
import { LifecycleQcFinancialPanel } from '../components/return-intelligence/LifecycleQcFinancialPanel';
import { ProductVariantReturnsPanel } from '../components/return-intelligence/ProductVariantReturnsPanel';
import { ReturnCommandCenterKpis } from '../components/return-intelligence/ReturnCommandCenterKpis';
import { ReturnReasonExplorerPanel } from '../components/return-intelligence/ReturnReasonExplorerPanel';
import { Button } from '../components/ui/Button';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { FilterBar, type FilterDimensionConfig } from '../components/ui/FilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { useRouter } from '../context/RouterContext';
import { useWorkspace } from '../context/WorkspaceContext';
import type {
  CustomerType,
  PaymentMode,
  QcGrade,
  ReturnReasonCategory,
  ReturnType,
  SalesChannel,
} from '../data';
import type { ModuleId } from '../types/platform';

type WorkspaceTabId =
  | 'overview-priorities'
  | 'product-variants'
  | 'reasons-cohorts'
  | 'lifecycle-qc-cost'
  | 'investigation-ledger';

interface LedgerRow extends Record<string, unknown> {
  returnId: string;
  orderId: string;
  lineItemId: string;
  customerId: string;
  customerName: string;
  customerType: string;
  channel: string;
  paymentMode: string;
  productId: string;
  sku: string;
  productName: string;
  productVersion: string;
  category: string;
  colour: string;
  returnType: string;
  returnStatus: string;
  returnInitiatedDate: string;
  returnReasonCategory: string;
  qcLifecycleStatus: string;
  qcGrade: string;
  returnedQuantity: number;
  refundAmount: number;
  reverseCost: number;
  inventoryBlockedDays: number;
}

const WORKSPACE_TABS: { id: WorkspaceTabId; label: string }[] = [
  { id: 'overview-priorities', label: 'Overview & Priorities' },
  { id: 'product-variants', label: 'Product & Variant Analysis' },
  { id: 'reasons-cohorts', label: 'Reasons & Cohorts' },
  { id: 'lifecycle-qc-cost', label: 'Lifecycle, QC & Cost Impact' },
  { id: 'investigation-ledger', label: 'Investigation Ledger' },
];

const CROSS_MODULE_LINKS: {
  moduleId: ModuleId;
  label: string;
  note: string;
}[] = [
  {
    moduleId: 'executive-overview',
    label: 'Executive Overview',
    note: 'Contribution margin & portfolio leakage',
  },
  {
    moduleId: 'marketing-profitability',
    label: 'Marketing Profitability',
    note: 'Creative claims & return-adjusted ROAS',
  },
  {
    moduleId: 'product-content-audit',
    label: 'Product & Content Audit',
    note: 'PDP specs, sizing & colour accuracy',
  },
  {
    moduleId: 'customer-save-centre',
    label: 'Customer Save Centre',
    note: 'Voluntary exchanges & CX save queue',
  },
  {
    moduleId: 'operations-reverse-logistics',
    label: 'Operations & Reverse Logistics',
    note: 'Pickup SLAs, QC grading & COD RTO lanes',
  },
  {
    moduleId: 'settings-governance',
    label: 'Settings & Governance',
    note: 'Metric dictionary & FIN-ASSUMP registry',
  },
];

export function ReturnIntelligencePage() {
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

  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('overview-priorities');

  // Multi-dimension Return Intelligence filters (Section 9)
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [productLineFilter, setProductLineFilter] = useState<string>('all');
  const [colourFilter, setColourFilter] = useState<string>('all');
  const [returnTypeFilter, setReturnTypeFilter] = useState<string>('all');
  const [reasonFilter, setReasonFilter] = useState<string>('all');
  const [qcGradeFilter, setQcGradeFilter] = useState<string>('all');
  const [customerTypeFilter, setCustomerTypeFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [handoffBannerLabel, setHandoffBannerLabel] = useState<string | null>(null);

  const availableReasons = useMemo(() => {
    const set = new Set<string>();
    for (const r of indexed.dataset.returns) {
      set.add(r.returnReasonCategory);
    }
    return [...set].sort((a, b) => a.localeCompare(b));
  }, [indexed]);

  useEffect(() => {
    if (!investigationHandoff || investigationHandoff.targetModule !== 'return-intelligence') {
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
    if (
      investigationHandoff.colour &&
      filterOptions.colours.includes(investigationHandoff.colour)
    ) {
      setColourFilter(investigationHandoff.colour);
    }
    if (
      investigationHandoff.reason &&
      availableReasons.includes(investigationHandoff.reason)
    ) {
      setReasonFilter(investigationHandoff.reason);
    }
    setHandoffBannerLabel(
      `From ${investigationHandoff.sourceLabel}: ${investigationHandoff.label}`
    );
    clearInvestigationHandoff();
  }, [investigationHandoff, filterOptions, availableReasons, clearInvestigationHandoff]);

  const filters = useMemo<AnalyticsFilterState>(
    () => ({
      dateWindow: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        label: dateRange.label,
      },
      channel: channelFilter as SalesChannel | 'all',
      productLine: productLineFilter,
      colour: colourFilter,
      returnType: returnTypeFilter as ReturnType | 'all',
      returnReason: reasonFilter as ReturnReasonCategory | 'all',
      qcGrade: qcGradeFilter as QcGrade | 'all',
      customerType: customerTypeFilter as CustomerType | 'all',
      paymentMode: paymentFilter as PaymentMode | 'all',
    }),
    [
      dateRange,
      channelFilter,
      productLineFilter,
      colourFilter,
      returnTypeFilter,
      reasonFilter,
      qcGradeFilter,
      customerTypeFilter,
      paymentFilter,
    ]
  );

  const bundle = useMemo(
    () => analyticsRepo.getAnalyticsBundle(filters),
    [analyticsRepo, filters]
  );
  const filteredSlice = useMemo(
    () => analyticsRepo.getFilteredSlice(filters),
    [analyticsRepo, filters]
  );
  const returnView = useMemo(
    () => computeReturnIntelligenceView(bundle, filteredSlice, indexed),
    [bundle, filteredSlice, indexed]
  );

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setChannelFilter('all');
    setProductLineFilter('all');
    setColourFilter('all');
    setReturnTypeFilter('all');
    setReasonFilter('all');
    setQcGradeFilter('all');
    setCustomerTypeFilter('all');
    setPaymentFilter('all');
  }, []);

  const handleNavigateWithContext = useCallback(
    (
      targetModule: ModuleId,
      context: {
        label: string;
        channel?: string;
        productName?: string;
        colour?: string;
        reason?: string;
        returnId?: string;
      }
    ) => {
      setInvestigationHandoff({
        sourceModule: 'return-intelligence',
        sourceLabel: 'Return Intelligence',
        targetModule,
        label: context.label,
        channel: context.channel ?? (channelFilter !== 'all' ? channelFilter : undefined),
        productName:
          context.productName ?? (productLineFilter !== 'all' ? productLineFilter : undefined),
        colour: context.colour ?? (colourFilter !== 'all' ? colourFilter : undefined),
        reason: context.reason ?? (reasonFilter !== 'all' ? reasonFilter : undefined),
        returnId: context.returnId,
        createdAt: new Date().toISOString(),
      });
      navigateToModule(targetModule);
    },
    [
      setInvestigationHandoff,
      navigateToModule,
      channelFilter,
      productLineFilter,
      colourFilter,
      reasonFilter,
    ]
  );

  const filterDimensions = useMemo<FilterDimensionConfig[]>(
    () => [
      {
        id: 'channel',
        label: 'Channel',
        options: [
          { value: 'all', label: 'All' },
          ...filterOptions.channels.map((ch) => ({ value: ch, label: ch })),
        ],
      },
      {
        id: 'productLine',
        label: 'Product',
        options: [
          { value: 'all', label: 'All' },
          ...filterOptions.productLines.map((pl) => ({ value: pl, label: pl })),
        ],
      },
      {
        id: 'colour',
        label: 'Colour',
        options: [
          { value: 'all', label: 'All' },
          ...filterOptions.colours.map((c) => ({ value: c, label: c })),
        ],
      },
      {
        id: 'returnType',
        label: 'Return Type',
        options: [
          { value: 'all', label: 'All' },
          { value: 'Customer-Initiated Return', label: 'Customer-Initiated Return' },
          { value: 'Courier RTO', label: 'Courier RTO' },
        ],
      },
      {
        id: 'returnReason',
        label: 'Reason',
        options: [
          { value: 'all', label: 'All' },
          ...availableReasons.map((r) => ({ value: r, label: r })),
        ],
      },
      {
        id: 'qcGrade',
        label: 'QC Grade',
        options: [
          { value: 'all', label: 'All' },
          { value: 'Grade A', label: 'Grade A' },
          { value: 'Grade B', label: 'Grade B' },
          { value: 'Non-Resellable', label: 'Non-Resellable' },
        ],
      },
      {
        id: 'customerType',
        label: 'Cohort',
        options: [
          { value: 'all', label: 'All' },
          { value: 'First-Time', label: 'First-Time' },
          { value: 'Repeat', label: 'Repeat' },
        ],
      },
      {
        id: 'paymentMode',
        label: 'Payment',
        options: [
          { value: 'all', label: 'All' },
          ...filterOptions.paymentModes.map((pm) => ({ value: pm, label: pm })),
        ],
      },
    ],
    [filterOptions, availableReasons]
  );

  // Section 9: Return Investigation Ledger rows (all 16 required fields)
  const ledgerRows = useMemo<LedgerRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return bundle.returnInvestigations
      .filter((r: ReturnInvestigationRow) => {
        if (!q) return true;
        return (
          r.returnId.toLowerCase().includes(q) ||
          r.orderId.toLowerCase().includes(q) ||
          r.customerName.toLowerCase().includes(q) ||
          r.productName.toLowerCase().includes(q) ||
          r.sku.toLowerCase().includes(q) ||
          r.colour.toLowerCase().includes(q) ||
          r.channel.toLowerCase().includes(q) ||
          r.returnReasonCategory.toLowerCase().includes(q) ||
          r.returnStatus.toLowerCase().includes(q)
        );
      })
      .map((r) => ({ ...r }));
  }, [bundle.returnInvestigations, searchQuery]);

  // 7 clean, zero-overflow grouped columns displaying all 16 Section 9 fields
  const ledgerColumns = useMemo<DataTableColumn<LedgerRow>[]>(
    () => [
      {
        key: 'returnId',
        label: 'Return / Order',
        render: (_val, row) => (
          <div className="whitespace-nowrap">
            <div className="font-mono text-xs text-[#2DD4BF]">{row.returnId}</div>
            <div className="font-mono text-[10px] text-[#8DA0BC]">
              {row.orderId} · {row.returnInitiatedDate}
            </div>
          </div>
        ),
      },
      {
        key: 'customerName',
        label: 'Customer',
        render: (_val, row) => (
          <div className="max-w-[125px] whitespace-normal leading-snug">
            <div className="text-xs font-medium text-[#F1F5F9]">{row.customerName}</div>
            <div className="text-[10px] text-[#7E92AF]">{row.customerType}</div>
          </div>
        ),
      },
      {
        key: 'productName',
        label: 'Product & SKU',
        render: (_val, row) => (
          <div className="max-w-[170px] whitespace-normal leading-snug">
            <div className="text-xs text-[#E2E8F0]">
              {row.productName}{' '}
              <span className="text-[#8DA0BC]">· {row.colour}</span>
            </div>
            <div className="font-mono text-[10px] text-[#7E92AF]">{row.sku}</div>
          </div>
        ),
      },
      {
        key: 'channel',
        label: 'Channel',
        render: (_val, row) => (
          <div className="whitespace-nowrap">
            <div className="text-xs text-[#CBD5E1]">{row.channel}</div>
            <div className="font-mono text-[10px] text-[#7E92AF]">{row.paymentMode}</div>
          </div>
        ),
      },
      {
        key: 'returnReasonCategory',
        label: 'Type & Reason',
        render: (_val, row) => (
          <div className="max-w-[180px] whitespace-normal leading-snug">
            <div
              className={`text-[10px] font-medium ${
                row.returnType === 'Courier RTO' ? 'text-[#F5B942]' : 'text-[#FCA5A5]'
              }`}
            >
              {row.returnType === 'Courier RTO' ? 'Courier RTO' : 'Customer Return'}
            </div>
            <div className="text-xs text-[#E2E8F0]">{row.returnReasonCategory}</div>
          </div>
        ),
      },
      {
        key: 'qcGrade',
        label: 'QC & Status',
        render: (_val, row) => (
          <div className="max-w-[165px] whitespace-normal leading-snug">
            <div
              className={`text-xs font-medium ${
                row.qcGrade === 'Grade A'
                  ? 'text-[#2DD4BF]'
                  : row.qcGrade === 'Non-Resellable'
                    ? 'text-[#FCA5A5]'
                    : row.qcGrade === 'Grade B'
                      ? 'text-[#F5B942]'
                      : 'text-[#A599FF]'
              }`}
            >
              {row.qcGrade}{' '}
              <span className="font-normal text-[10px] text-[#8DA0BC]">
                ({row.qcLifecycleStatus})
              </span>
            </div>
            <div className="text-[10px] text-[#7E92AF]">{row.returnStatus}</div>
          </div>
        ),
      },
      {
        key: 'refundAmount',
        label: 'Refund / Ops',
        align: 'right',
        render: (_val, row) => (
          <div className="tabular-nums whitespace-nowrap">
            <div className="text-xs font-medium text-[#FCA5A5]">
              {formatInrExact(row.refundAmount)}
            </div>
            <div className="text-[10px] text-[#8DA0BC]">
              Rev {formatInrExact(row.reverseCost)}
            </div>
          </div>
        ),
      },
    ],
    []
  );

  const isInsufficientSlice = bundle.returns.totalReturnRecordCount === 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Return Intelligence"
        description="Root-cause investigation across product lines, SKU variants, colours, return reasons, channels, customer cohorts, warehouse QC lifecycle, and return cost impact — strictly separating Customer-Initiated Returns from COD RTO."
        metaItems={[
          'All Stakeholders',
          `${bundle.returns.customerReturnOrderCount.toLocaleString('en-IN')} customer-returned orders`,
          `${bundle.returns.rtoOrderCount.toLocaleString('en-IN')} COD RTO orders`,
          `Dataset v${bundle.datasetVersion}`,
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
        <div className="rounded-lg border border-[#2DD4BF]/35 bg-[#0E1626] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E2E8F0]">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
            <span>
              <strong className="text-[#2DD4BF]">Investigation Handoff Active:</strong>{' '}
              {handoffBannerLabel} · Active reporting window ({dateRange.startDate} to{' '}
              {dateRange.endDate}) preserved.
            </span>
          </div>
          <button
            type="button"
            onClick={() => setHandoffBannerLabel(null)}
            className="rounded border border-[#1E2E4A] bg-[#111B2E] p-1 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
            aria-label="Dismiss handoff notice"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search Return ID, Order ID, Customer, Product, SKU, Colour, or Reason…"
        dimensions={filterDimensions}
        values={{
          channel: channelFilter,
          productLine: productLineFilter,
          colour: colourFilter,
          returnType: returnTypeFilter,
          returnReason: reasonFilter,
          qcGrade: qcGradeFilter,
          customerType: customerTypeFilter,
          paymentMode: paymentFilter,
        }}
        onFilterChange={(id, val) => {
          if (id === 'channel') setChannelFilter(val);
          if (id === 'productLine') setProductLineFilter(val);
          if (id === 'colour') setColourFilter(val);
          if (id === 'returnType') setReturnTypeFilter(val);
          if (id === 'returnReason') setReasonFilter(val);
          if (id === 'qcGrade') setQcGradeFilter(val);
          if (id === 'customerType') setCustomerTypeFilter(val);
          if (id === 'paymentMode') setPaymentFilter(val);
        }}
        onReset={resetFilters}
      />

      {/* Section 3: 8-KPI Return Intelligence Command Centre */}
      <ReturnCommandCenterKpis
        bundle={bundle}
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
      />

      {/* Insufficient-Data / Empty-Slice Guardrail */}
      {isInsufficientSlice && (
        <div
          role="status"
          className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F5B942]/30 bg-[#1B1D2C] px-4 py-3.5 text-xs"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 text-[#F5B942] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="font-semibold text-[#F1F5F9]">
                No return records matched this exact filter combination
              </div>
              <p className="mt-0.5 text-[#A8B6CC]">
                All ratio metrics safely return N/A (zero division-by-zero). Broaden the reporting window or clear filters to restore return diagnostics.
              </p>
            </div>
          </div>
          <Button variant="secondary" size="sm" onClick={resetFilters}>
            <RotateCcw className="h-3.5 w-3.5 mr-1.5" aria-hidden="true" />
            Reset Filters
          </Button>
        </div>
      )}

      {/* Workspace Tab Navigation */}
      <div
        role="tablist"
        aria-label="Return Intelligence workspace views"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#94B3DB]/14 pb-2.5"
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
              className={`rounded-md px-3.5 py-2 text-xs font-medium transition-colors cursor-pointer ${
                isActive
                  ? 'bg-[#12B8A6]/18 text-[#2DD4BF] border border-[#12B8A6]/40 shadow-[0_0_14px_-6px_rgba(18,184,166,0.45)]'
                  : 'bg-[#111B2E] text-[#A8B6CC] border border-[#94B3DB]/14 hover:bg-[#17243A] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
              {tab.id === 'investigation-ledger' && (
                <span className="ml-1.5 font-mono text-[10px] text-[#8DA0BC]">
                  ({ledgerRows.length.toLocaleString('en-IN')})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Workspace View */}
      {activeTab === 'overview-priorities' && (
        <InvestigationPrioritiesPanel
          view={returnView}
          onInspectRecords={drilldown.openList}
          onNavigateWithContext={handleNavigateWithContext}
        />
      )}

      {activeTab === 'product-variants' && (
        <ProductVariantReturnsPanel
          bundle={bundle}
          view={returnView}
          onInspectRecords={drilldown.openList}
          onNavigateWithContext={handleNavigateWithContext}
        />
      )}

      {activeTab === 'reasons-cohorts' && (
        <div className="space-y-8">
          <ReturnReasonExplorerPanel
            bundle={bundle}
            view={returnView}
            activeReasonFilter={reasonFilter}
            onFilterByReason={(reason) => {
              setReasonFilter((prev) => (prev === reason ? 'all' : reason));
            }}
            onInspectRecords={drilldown.openList}
          />
          <ChannelCohortPanel
            bundle={bundle}
            view={returnView}
            activeChannelFilter={channelFilter}
            onFilterChannel={(ch) =>
              setChannelFilter((prev) => (prev === ch ? 'all' : ch))
            }
          />
        </div>
      )}

      {activeTab === 'lifecycle-qc-cost' && (
        <LifecycleQcFinancialPanel
          bundle={bundle}
          view={returnView}
          onInspectRecords={drilldown.openList}
          onNavigateWithContext={handleNavigateWithContext}
        />
      )}

      {activeTab === 'investigation-ledger' && (
        <DataTable
          state="ready"
          title="Return Investigation Ledger (Order → Customer → Product SKU → Line Item → QC → Reverse Logistics)"
          description="Displays all 16 investigation attributes. Click any row to open the relational Record Inspector traversing Order, Customer, Product SKU, Order Line Item, QC Inspection, and Reverse Logistics."
          columns={ledgerColumns}
          rows={ledgerRows}
          rowKey={(row) => row.returnId}
          pageSize={12}
          onRowClick={(row) => drilldown.openRecord('returns', row.returnId)}
        />
      )}

      {/* Section 12: Cross-Module Investigation Navigation Strip */}
      <section
        aria-label="Cross-module investigation links"
        className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#94B3DB]/12">
          <div className="flex items-center gap-2">
            <Compass className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#F1F5F9]">
              Cross-Module Investigation Links (Preserves Date Window &amp; Active Context)
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#8DA0BC]">
            Window: {dateRange.startDate} → {dateRange.endDate}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {CROSS_MODULE_LINKS.map((link) => (
            <button
              key={link.moduleId}
              type="button"
              onClick={() =>
                handleNavigateWithContext(link.moduleId, {
                  label: `Continued from Return Intelligence → ${link.label}`,
                })
              }
              className="group flex items-center justify-between gap-3 rounded-md border border-[#94B3DB]/14 bg-[#0D1627] px-3.5 py-2.5 text-left hover:border-[#12B8A6]/40 hover:bg-[#17243A] transition-colors cursor-pointer"
            >
              <div className="min-w-0">
                <div className="text-xs font-medium text-[#F1F5F9] group-hover:text-[#2DD4BF] transition-colors">
                  {link.label}
                </div>
                <div className="text-[11px] text-[#7E92AF] truncate">{link.note}</div>
              </div>
              <ArrowUpRight
                className="h-4 w-4 text-[#7E92AF] group-hover:text-[#2DD4BF] shrink-0 transition-colors"
                aria-hidden="true"
              />
            </button>
          ))}
        </div>
      </section>

      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
