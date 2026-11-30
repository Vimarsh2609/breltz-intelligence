import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, ShieldCheck, X } from 'lucide-react';
import {
  applyCaseAction,
  computeCustomerSaveCentreView,
  getAnalyticsRepository,
  type AnalyticsFilterState,
  type CaseHandoffLink,
  type CustomerCaseAction,
  type CustomerCaseMutation,
  type CustomerIssueTaxonomyCategory,
  type CustomerSaveCaseRecord,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import {
  AtRiskCustomerQueuePanel,
  type QueueQuickPreset,
} from '../components/customer-save/AtRiskCustomerQueuePanel';
import { CustomerIssueIntelligencePanel } from '../components/customer-save/CustomerIssueIntelligencePanel';
import { CustomerSaveOverviewPanel } from '../components/customer-save/CustomerSaveOverviewPanel';
import { InterventionWorkspacePanel } from '../components/customer-save/InterventionWorkspacePanel';
import { SaveOutcomesLearningPanel } from '../components/customer-save/SaveOutcomesLearningPanel';
import { FilterBar, type FilterDimensionConfig } from '../components/ui/FilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { useRouter } from '../context/RouterContext';
import { useWorkspace } from '../context/WorkspaceContext';
import type { SalesChannel } from '../data';
import type { ModuleId } from '../types/platform';

type SaveTabId = 'overview' | 'queue' | 'issues' | 'workspace' | 'outcomes';

const WORKSPACE_TABS: { id: SaveTabId; label: string }[] = [
  { id: 'overview', label: 'Customer Save Overview' },
  { id: 'queue', label: 'At-Risk Customer Queue' },
  { id: 'issues', label: 'Customer Issue Intelligence' },
  { id: 'workspace', label: 'Intervention Workspace' },
  { id: 'outcomes', label: 'Save Outcomes & Learning' },
];

const CROSS_MODULE_SHORTCUTS: {
  moduleId: ModuleId;
  label: string;
  note: string;
}[] = [
  {
    moduleId: 'return-intelligence',
    label: 'Return Intelligence',
    note: 'Inspect actual returns, QC & root causes',
  },
  {
    moduleId: 'product-content-audit',
    label: 'Product & Content Audit',
    note: 'Audit PDP laptop specs, sizing & colours',
  },
  {
    moduleId: 'marketing-profitability',
    label: 'Marketing Profitability',
    note: 'Check ad claims & creative return links',
  },
  {
    moduleId: 'operations-reverse-logistics',
    label: 'Operations & Reverse Logistics',
    note: 'Separate COD RTO & courier escalations',
  },
];

export function CustomerSaveCentrePage() {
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

  const [activeTab, setActiveTab] = useState<SaveTabId>('overview');
  const [quickPreset, setQuickPreset] = useState<QueueQuickPreset>('all');

  // 6 Filter dimensions + free-text search
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [productLineFilter, setProductLineFilter] = useState<string>('all');
  const [issueFilter, setIssueFilter] = useState<string>('all');
  const [riskFilter, setRiskFilter] = useState<string>('all');
  const [workflowFilter, setWorkflowFilter] = useState<string>('all');
  const [ownerFilter, setOwnerFilter] = useState<string>('all');
  const [handoffBannerLabel, setHandoffBannerLabel] = useState<string | null>(null);

  // Local prototype workflow state (simulated actions only — never mutates synthetic dataset)
  const [caseMutations, setCaseMutations] = useState<Record<string, CustomerCaseMutation>>({});
  const [selectedCaseId, setSelectedCaseId] = useState<string | null>(null);

  // Receive incoming investigation handoffs from other modules while preserving dateRange
  useEffect(() => {
    if (!investigationHandoff || investigationHandoff.targetModule !== 'customer-save-centre') {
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
    if (investigationHandoff.ticketId) {
      setSearchQuery(investigationHandoff.ticketId);
      setActiveTab('queue');
    } else if (investigationHandoff.reason) {
      const r = investigationHandoff.reason.toLowerCase();
      if (r.includes('laptop')) setIssueFilter('Laptop Fit');
      else if (r.includes('colour') || r.includes('color')) setIssueFilter('Colour Mismatch');
      else if (r.includes('size') || r.includes('dimension')) setIssueFilter('Size & Dimensions');
      setActiveTab('queue');
    }
    setHandoffBannerLabel(
      `From ${investigationHandoff.sourceLabel}: ${investigationHandoff.label}`
    );
    clearInvestigationHandoff();
  }, [investigationHandoff, filterOptions, clearInvestigationHandoff]);

  const filters = useMemo<AnalyticsFilterState>(
    () => ({
      dateWindow: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        label: dateRange.label,
      },
      channel: channelFilter as SalesChannel | 'all',
      productLine: productLineFilter,
    }),
    [dateRange, channelFilter, productLineFilter]
  );

  const bundle = useMemo(
    () => analyticsRepo.getAnalyticsBundle(filters),
    [analyticsRepo, filters]
  );
  const filteredSlice = useMemo(
    () => analyticsRepo.getFilteredSlice(filters),
    [analyticsRepo, filters]
  );

  const saveView = useMemo(
    () => computeCustomerSaveCentreView(bundle, filteredSlice, indexed, caseMutations),
    [bundle, filteredSlice, indexed, caseMutations]
  );

  // Client-side case filtering for Issue Category, Risk Category, Workflow Status, Support Owner, and Search
  const filteredCases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return saveView.cases.filter((c) => {
      if (issueFilter !== 'all' && c.issueClassification.category !== issueFilter) return false;
      if (riskFilter !== 'all' && c.risk.category !== riskFilter) return false;
      if (workflowFilter !== 'all' && c.workflowStatus !== workflowFilter) return false;
      if (ownerFilter !== 'all' && c.assignedOwner !== ownerFilter) return false;
      if (!q) return true;
      return (
        c.caseId.toLowerCase().includes(q) ||
        c.primaryTicketId.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        c.customerId.toLowerCase().includes(q) ||
        (c.orderId ?? '').toLowerCase().includes(q) ||
        c.productName.toLowerCase().includes(q) ||
        c.sku.toLowerCase().includes(q) ||
        c.issueClassification.category.toLowerCase().includes(q) ||
        c.rawComplaintMessage.toLowerCase().includes(q)
      );
    });
  }, [saveView.cases, issueFilter, riskFilter, workflowFilter, ownerFilter, searchQuery]);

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
        id: 'issue',
        label: 'Issue',
        options: [
          { value: 'all', label: 'All Issues' },
          ...saveView.filterOptions.issueCategories.map((cat) => ({ value: cat, label: cat })),
        ],
      },
      {
        id: 'risk',
        label: 'Risk',
        options: [
          { value: 'all', label: 'All Risk Levels' },
          ...saveView.filterOptions.riskCategories.map((rk) => ({ value: rk, label: rk })),
        ],
      },
      {
        id: 'workflow',
        label: 'Workflow',
        options: [
          { value: 'all', label: 'All Statuses' },
          ...saveView.filterOptions.workflowStatuses.map((st) => ({ value: st, label: st })),
        ],
      },
      {
        id: 'owner',
        label: 'Owner',
        options: [
          { value: 'all', label: 'All Owners' },
          ...saveView.filterOptions.owners.map((ow) => ({ value: ow, label: ow })),
        ],
      },
    ],
    [filterOptions, saveView.filterOptions]
  );

  const handleResetFilters = useCallback(() => {
    setSearchQuery('');
    setChannelFilter('all');
    setProductLineFilter('all');
    setIssueFilter('all');
    setRiskFilter('all');
    setWorkflowFilter('all');
    setOwnerFilter('all');
    setQuickPreset('all');
  }, []);

  const handleDispatchCaseAction = useCallback(
    (targetCase: CustomerSaveCaseRecord, action: CustomerCaseAction) => {
      setCaseMutations((prev) => applyCaseAction(prev, targetCase, action));
    },
    []
  );

  const handleOpenInWorkspace = useCallback((caseId: string) => {
    setSelectedCaseId(caseId);
    setActiveTab('workspace');
  }, []);

  const handleCrossModuleHandoff = useCallback(
    (link: CaseHandoffLink) => {
      setInvestigationHandoff({
        sourceModule: 'customer-save-centre',
        sourceLabel: 'Customer Save Centre',
        targetModule: link.targetModule,
        label: link.context.label,
        channel: link.context.channel,
        productName: link.context.productName,
        colour: link.context.colour,
        reason: link.context.reason,
        campaignId: link.context.campaignId,
        creativeId: link.context.creativeId,
        returnId: link.context.returnId,
        createdAt: new Date().toISOString(),
      });
      navigateToModule(link.targetModule);
    },
    [setInvestigationHandoff, navigateToModule]
  );

  const handleFilterByIssueCategory = useCallback((cat: CustomerIssueTaxonomyCategory) => {
    setIssueFilter(cat);
    setActiveTab('queue');
  }, []);

  const modifiedCasesCount = Object.keys(caseMutations).length;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Customer Save Centre"
        description="Pre-return customer experience intelligence: deterministic return-risk triage, verbatim issue taxonomy, policy-safe intervention workspace, and bias-disclosed save outcomes."
        metaItems={[
          'Pooja Iyer · Customer Experience Lead',
          `${saveView.cases.length} deduplicated cases`,
          modifiedCasesCount > 0
            ? `${modifiedCasesCount} prototype workflow update${modifiedCasesCount > 1 ? 's' : ''}`
            : 'Simulated Prototype · Zero Outbound Messaging',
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

      {/* Incoming Cross-Module Handoff Banner */}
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

      {/* Non-Blocking Customer Return Rights Guardrail */}
      <div className="rounded-lg border border-[#12B8A6]/28 bg-[#111B2E] px-4 py-3 flex items-start gap-3 text-xs text-[#CBD5E1]">
        <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
        <p className="leading-relaxed">
          <strong className="text-[#F1F5F9]">Customer Return Rights Guardrail:</strong> Interventions
          assist customers with honest laptop-fit specs, sizing clarity, natural-light colour photos,
          and courier updates — they <strong className="text-[#F1F5F9]">never block, delay, or gate</strong>{' '}
          any legitimate return or refund. All message drafts and workflow logs are local prototype
          simulations; zero real emails, WhatsApp messages, SMS, or calls are sent.
        </p>
      </div>

      {/* Multi-Dimension Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search customer, order ID, ticket ID, SKU, issue, or verbatim text…"
        dimensions={filterDimensions}
        values={{
          channel: channelFilter,
          productLine: productLineFilter,
          issue: issueFilter,
          risk: riskFilter,
          workflow: workflowFilter,
          owner: ownerFilter,
        }}
        onFilterChange={(id, val) => {
          if (id === 'channel') setChannelFilter(val);
          if (id === 'productLine') setProductLineFilter(val);
          if (id === 'issue') setIssueFilter(val);
          if (id === 'risk') setRiskFilter(val);
          if (id === 'workflow') setWorkflowFilter(val);
          if (id === 'owner') setOwnerFilter(val);
        }}
        onReset={handleResetFilters}
      />

      {/* Five-Tab Workspace Navigation */}
      <div
        role="tablist"
        aria-label="Customer Save Centre views"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#94B3DB]/16 pb-2.5"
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
                  ? 'bg-[#12B8A6]/18 text-[#F1F5F9] border border-[#2DD4BF]/50'
                  : 'text-[#A8B6CC] border border-transparent hover:bg-[#111B2E] hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
              {tab.id === 'queue' && (
                <span className="ml-1.5 font-mono text-[11px] text-[#8DA0BC] tabular-nums">
                  ({filteredCases.length})
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Active Workspace Tab Panel */}
      <div>
        {activeTab === 'overview' && (
          <CustomerSaveOverviewPanel
            view={saveView}
            onOpenQueueFilter={(preset) => {
              setQuickPreset(preset);
              setActiveTab('queue');
            }}
            onOpenTab={(tab) => setActiveTab(tab)}
          />
        )}

        {activeTab === 'queue' && (
          <AtRiskCustomerQueuePanel
            cases={filteredCases}
            quickPreset={quickPreset}
            onQuickPresetChange={setQuickPreset}
            onOpenInWorkspace={handleOpenInWorkspace}
            onInspectEntity={(entityKey, recordId) => drilldown.openRecord(entityKey, recordId)}
            onCrossModuleHandoff={handleCrossModuleHandoff}
            onResetFilters={handleResetFilters}
          />
        )}

        {activeTab === 'issues' && (
          <CustomerIssueIntelligencePanel
            view={saveView}
            onFilterByIssueCategory={handleFilterByIssueCategory}
            onInspectEntity={(entityKey, recordId) => drilldown.openRecord(entityKey, recordId)}
            onInspectTicketList={(title, subtitle, ticketIds) =>
              drilldown.openList({
                title,
                subtitle,
                entityKey: 'supportTickets',
                recordIds: ticketIds,
              })
            }
          />
        )}

        {activeTab === 'workspace' && (
          <InterventionWorkspacePanel
            cases={filteredCases}
            selectedCaseId={selectedCaseId}
            onSelectCaseId={setSelectedCaseId}
            onDispatchCaseAction={handleDispatchCaseAction}
            onInspectEntity={(entityKey, recordId) => drilldown.openRecord(entityKey, recordId)}
            onCrossModuleHandoff={handleCrossModuleHandoff}
          />
        )}

        {activeTab === 'outcomes' && (
          <SaveOutcomesLearningPanel
            view={saveView}
            onSelectCaseInWorkspace={handleOpenInWorkspace}
          />
        )}
      </div>

      {/* Cross-Module Investigation Rail */}
      <section className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-xs font-semibold text-[#F1F5F9]">
            Connected Breltz Intelligence Modules (Active Window &amp; Filters Preserved)
          </h3>
          <span className="font-mono text-[11px] text-[#7E92AF]">
            {dateRange.startDate} → {dateRange.endDate}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-4">
          {CROSS_MODULE_SHORTCUTS.map((m) => (
            <button
              key={m.moduleId}
              type="button"
              onClick={() => {
                setInvestigationHandoff({
                  sourceModule: 'customer-save-centre',
                  sourceLabel: 'Customer Save Centre',
                  targetModule: m.moduleId,
                  label:
                    issueFilter !== 'all'
                      ? `${issueFilter} customer friction cohort`
                      : productLineFilter !== 'all'
                        ? `${productLineFilter} CX investigation`
                        : 'Customer Save Centre investigation handoff',
                  channel: channelFilter !== 'all' ? channelFilter : undefined,
                  productName: productLineFilter !== 'all' ? productLineFilter : undefined,
                  createdAt: new Date().toISOString(),
                });
                navigateToModule(m.moduleId);
              }}
              className="rounded-md border border-[#94B3DB]/16 bg-[#17243A] px-3.5 py-2.5 text-left transition-colors hover:border-[#2DD4BF]/45 hover:bg-[#1B2A44] cursor-pointer"
            >
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#2DD4BF]">
                <span>{m.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              </div>
              <div className="mt-0.5 text-[11px] text-[#8DA0BC]">{m.note}</div>
            </button>
          ))}
        </div>
      </section>

      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
