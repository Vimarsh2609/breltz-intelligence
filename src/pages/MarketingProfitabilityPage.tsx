import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, X } from 'lucide-react';
import {
  computeMarketingProfitabilityView,
  formatInrCompact,
  getAnalyticsRepository,
  type AnalyticsFilterState,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import { AttributionIntelligencePanel } from '../components/marketing-profitability/AttributionIntelligencePanel';
import { CampaignProfitabilityPanel } from '../components/marketing-profitability/CampaignProfitabilityPanel';
import { CreativeCreatorPanel } from '../components/marketing-profitability/CreativeCreatorPanel';
import { MarketingOverviewPanel } from '../components/marketing-profitability/MarketingOverviewPanel';
import { MarketingReturnInvestigationPanel } from '../components/marketing-profitability/MarketingReturnInvestigationPanel';
import { FilterBar, type FilterDimensionConfig } from '../components/ui/FilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { useRouter } from '../context/RouterContext';
import { useWorkspace } from '../context/WorkspaceContext';
import type {
  AttributionClassification,
  MarketingPlatform,
  SalesChannel,
} from '../data';
import type { ModuleId } from '../types/platform';

type WorkspaceTabId =
  | 'overview'
  | 'attribution'
  | 'campaigns'
  | 'creatives-creators'
  | 'marketing-returns';

const WORKSPACE_TABS: { id: WorkspaceTabId; label: string }[] = [
  { id: 'overview', label: 'Marketing Overview' },
  { id: 'attribution', label: 'Attribution Intelligence' },
  { id: 'campaigns', label: 'Campaign Profitability' },
  { id: 'creatives-creators', label: 'Creative & Creator Performance' },
  { id: 'marketing-returns', label: 'Marketing-to-Return Investigation' },
];

const CROSS_MODULE_LINKS: {
  moduleId: ModuleId;
  label: string;
  note: string;
}[] = [
  {
    moduleId: 'return-intelligence',
    label: 'Return Intelligence',
    note: 'Inspect return reasons, cohorts & QC',
  },
  {
    moduleId: 'product-content-audit',
    label: 'Product & Content Audit',
    note: 'Audit PDP specs, sizing & colour claims',
  },
  {
    moduleId: 'executive-overview',
    label: 'Executive Overview',
    note: 'Company-wide P&L & margin leakage',
  },
  {
    moduleId: 'settings-governance',
    label: 'Settings & Governance',
    note: 'Metric dictionary & FIN-ASSUMP registry',
  },
];

export function MarketingProfitabilityPage() {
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

  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('overview');

  // Multi-dimension Marketing Profitability filters
  const [searchQuery, setSearchQuery] = useState('');
  const [platformFilter, setPlatformFilter] = useState<string>('all');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [campaignFilter, setCampaignFilter] = useState<string>('all');
  const [creatorFilter, setCreatorFilter] = useState<string>('all');
  const [productLineFilter, setProductLineFilter] = useState<string>('all');
  const [colourFilter, setColourFilter] = useState<string>('all');
  const [attributionFilter, setAttributionFilter] = useState<string>('all');
  const [handoffBannerLabel, setHandoffBannerLabel] = useState<string | null>(null);

  // Consume incoming investigation handoff (e.g. from Return Intelligence)
  useEffect(() => {
    if (!investigationHandoff || investigationHandoff.targetModule !== 'marketing-profitability') {
      return;
    }
    if (investigationHandoff.platform && filterOptions.platforms.includes(investigationHandoff.platform as MarketingPlatform)) {
      setPlatformFilter(investigationHandoff.platform);
    }
    if (investigationHandoff.channel && filterOptions.channels.includes(investigationHandoff.channel as SalesChannel)) {
      setChannelFilter(investigationHandoff.channel);
    }
    if (investigationHandoff.campaignId) {
      setCampaignFilter(investigationHandoff.campaignId);
    }
    if (investigationHandoff.creatorName && filterOptions.creators.includes(investigationHandoff.creatorName)) {
      setCreatorFilter(investigationHandoff.creatorName);
    }
    if (investigationHandoff.productName) {
      const matchedLine = filterOptions.productLines.find(
        (pl) =>
          pl === investigationHandoff.productName ||
          investigationHandoff.productName!.toLowerCase().includes(pl.toLowerCase())
      );
      if (matchedLine) setProductLineFilter(matchedLine);
    }
    if (investigationHandoff.colour && filterOptions.colours.includes(investigationHandoff.colour)) {
      setColourFilter(investigationHandoff.colour);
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
      platform: platformFilter as MarketingPlatform | 'all',
      channel: channelFilter as SalesChannel | 'all',
      campaignId: campaignFilter,
      creatorName: creatorFilter,
      productLine: productLineFilter,
      colour: colourFilter,
      attributionClassification: attributionFilter as AttributionClassification | 'all',
    }),
    [
      dateRange,
      platformFilter,
      channelFilter,
      campaignFilter,
      creatorFilter,
      productLineFilter,
      colourFilter,
      attributionFilter,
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
  const marketingView = useMemo(
    () => computeMarketingProfitabilityView(bundle, filteredSlice, indexed),
    [bundle, filteredSlice, indexed]
  );

  const resetFilters = useCallback(() => {
    setSearchQuery('');
    setPlatformFilter('all');
    setChannelFilter('all');
    setCampaignFilter('all');
    setCreatorFilter('all');
    setProductLineFilter('all');
    setColourFilter('all');
    setAttributionFilter('all');
    setHandoffBannerLabel(null);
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
      }
    ) => {
      setInvestigationHandoff({
        sourceModule: 'marketing-profitability',
        sourceLabel: 'Marketing Profitability',
        targetModule,
        label: context.label,
        channel: context.channel ?? (channelFilter !== 'all' ? channelFilter : undefined),
        platform: platformFilter !== 'all' ? platformFilter : undefined,
        campaignId: campaignFilter !== 'all' ? campaignFilter : undefined,
        creatorName: creatorFilter !== 'all' ? creatorFilter : undefined,
        productName:
          context.productName ?? (productLineFilter !== 'all' ? productLineFilter : undefined),
        colour: context.colour ?? (colourFilter !== 'all' ? colourFilter : undefined),
        reason: context.reason,
        createdAt: new Date().toISOString(),
      });
      navigateToModule(targetModule);
    },
    [
      channelFilter,
      platformFilter,
      campaignFilter,
      creatorFilter,
      productLineFilter,
      colourFilter,
      setInvestigationHandoff,
      navigateToModule,
    ]
  );

  const filterDimensions = useMemo<FilterDimensionConfig[]>(
    () => [
      {
        id: 'platform',
        label: 'Platform',
        options: [
          { value: 'all', label: 'All Platforms' },
          ...filterOptions.platforms.map((p) => ({ value: p, label: p })),
        ],
      },
      {
        id: 'channel',
        label: 'Channel',
        options: [
          { value: 'all', label: 'All Channels' },
          ...filterOptions.channels.map((ch) => ({ value: ch, label: ch })),
        ],
      },
      {
        id: 'campaignId',
        label: 'Campaign',
        options: [
          { value: 'all', label: 'All Campaigns' },
          ...filterOptions.campaigns.map((c) => ({ value: c.id, label: c.label })),
        ],
      },
      {
        id: 'creatorName',
        label: 'Creator',
        options: [
          { value: 'all', label: 'All Creators' },
          ...filterOptions.creators.map((cr) => ({ value: cr, label: cr })),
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
        id: 'colour',
        label: 'Colour',
        options: [
          { value: 'all', label: 'All Colours' },
          ...filterOptions.colours.map((col) => ({ value: col, label: col })),
        ],
      },
      {
        id: 'attribution',
        label: 'Attribution',
        options: [
          { value: 'all', label: 'All States (9)' },
          { value: 'Paid Attributed', label: 'Paid Attributed' },
          { value: 'Assisted Paid', label: 'Assisted Paid' },
          { value: 'Partial UTM', label: 'Partial UTM' },
          { value: 'Marketplace-Originated', label: 'Marketplace-Originated' },
          { value: 'Organic', label: 'Organic' },
          { value: 'Direct', label: 'Direct' },
          { value: 'Corporate', label: 'Corporate' },
          { value: 'Missing UTM', label: 'Missing UTM' },
          { value: 'Unknown / Unresolved', label: 'Unknown / Unresolved' },
        ],
      },
    ],
    [filterOptions]
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Marketing Profitability"
        description="Return-adjusted ROAS, retained revenue vs. modelled contribution, dual attribution governance, campaign override flags, creative & creator separation, and end-to-end marketing-to-return traceability."
        metaItems={[
          'Sneha Kulkarni · Head of Growth',
          `Ret.-Adj. ROAS ${bundle.marketing.returnAdjustedRoas.formatted}`,
          `Company-Scale Spend ${formatInrCompact(bundle.marketing.rawTotalSpendCompanyScale)}`,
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
        extraNote="Return-Adjusted ROAS = Attributed Retained Revenue ÷ Aligned Spend (revenue efficiency only — not net profit)"
      />

      {/* Incoming Handoff Banner */}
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
        searchPlaceholder="Search campaign, creative, creator, SKU, colour, order, or return…"
        dimensions={filterDimensions}
        values={{
          platform: platformFilter,
          channel: channelFilter,
          campaignId: campaignFilter,
          creatorName: creatorFilter,
          productLine: productLineFilter,
          colour: colourFilter,
          attribution: attributionFilter,
        }}
        onFilterChange={(id, val) => {
          if (id === 'platform') setPlatformFilter(val);
          if (id === 'channel') setChannelFilter(val);
          if (id === 'campaignId') setCampaignFilter(val);
          if (id === 'creatorName') setCreatorFilter(val);
          if (id === 'productLine') setProductLineFilter(val);
          if (id === 'colour') setColourFilter(val);
          if (id === 'attribution') setAttributionFilter(val);
        }}
        onReset={resetFilters}
      />

      {/* Five-Tab Workspace Navigation */}
      <div
        role="tablist"
        aria-label="Marketing Profitability Workspace Views"
        className="flex flex-wrap items-center gap-1 border-b border-[#1E2E4A] pb-0"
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
              className={`relative px-4 py-2.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                isActive
                  ? 'text-[#2DD4BF] border-b-2 border-[#2DD4BF] bg-[#0E1626]/70'
                  : 'text-[#8DA0BC] hover:text-[#F1F5F9] border-b-2 border-transparent'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Workspace Tab Panel */}
      {activeTab === 'overview' && (
        <MarketingOverviewPanel
          view={marketingView}
          onInspectRecords={(opts) => drilldown.openList(opts)}
          onNavigateWithContext={handleNavigateWithContext}
        />
      )}

      {activeTab === 'attribution' && (
        <AttributionIntelligencePanel
          view={marketingView}
          activeClassificationFilter={attributionFilter}
          onFilterClassification={(cls) => setAttributionFilter(cls)}
          onInspectRecords={(opts) => drilldown.openList(opts)}
        />
      )}

      {activeTab === 'campaigns' && (
        <CampaignProfitabilityPanel
          view={marketingView}
          slice={filteredSlice}
          indexed={indexed}
          searchQuery={searchQuery}
          onInspectRecord={(entityKey, id) => drilldown.openRecord(entityKey, id)}
          onInspectList={(opts) => drilldown.openList(opts)}
        />
      )}

      {activeTab === 'creatives-creators' && (
        <CreativeCreatorPanel
          view={marketingView}
          slice={filteredSlice}
          indexed={indexed}
          searchQuery={searchQuery}
          onInspectRecord={(entityKey, id) => drilldown.openRecord(entityKey, id)}
          onInspectList={(opts) => drilldown.openList(opts)}
        />
      )}

      {activeTab === 'marketing-returns' && (
        <MarketingReturnInvestigationPanel
          view={marketingView}
          searchQuery={searchQuery}
          onInspectRecord={(entityKey, id) => drilldown.openRecord(entityKey, id)}
          onInspectList={(opts) => drilldown.openList(opts)}
          onNavigateWithContext={handleNavigateWithContext}
        />
      )}

      {/* Cross-Module Investigation Handoff Strip */}
      <section className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
              Cross-Module Investigation Handoff (Active Date Window Preserved)
            </h2>
            <p className="text-[11px] text-[#7E92AF]">
              Carry active channel, product line, and colour context into downstream Breltz modules.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#7E92AF]">
            Window: {dateRange.startDate} → {dateRange.endDate}
          </span>
        </div>
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
          {CROSS_MODULE_LINKS.map((link) => (
            <button
              key={link.moduleId}
              type="button"
              onClick={() =>
                handleNavigateWithContext(link.moduleId, {
                  label: `Active Marketing Profitability filter context (${dateRange.label})`,
                })
              }
              className="rounded border border-[#1E2E4A] bg-[#0B1220] px-3 py-2.5 text-left hover:border-[#2DD4BF]/45 transition-colors cursor-pointer group"
            >
              <div className="flex items-center justify-between text-xs font-medium text-[#F1F5F9] group-hover:text-[#2DD4BF]">
                <span>{link.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#7E92AF] group-hover:text-[#2DD4BF]" />
              </div>
              <div className="mt-0.5 text-[11px] text-[#7E92AF]">{link.note}</div>
            </button>
          ))}
        </div>
      </section>

      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
