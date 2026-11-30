import React, { useMemo, useState } from 'react';
import { ArrowUpRight, AlertTriangle } from 'lucide-react';
import { useRouter } from '../context/RouterContext';
import {
  formatInrCompact,
  formatInrExact,
  getAnalyticsRepository,
  type AnalyticsFilterState,
  type PeriodDeltaResult,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import {
  HorizontalComparisonChart,
  TrajectoryChart,
  WaterfallBridgeChart,
} from '../components/charts/AnalyticsCharts';
import { Button } from '../components/ui/Button';
import { ChartContainer } from '../components/ui/ChartContainer';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { FilterBar, type FilterDimensionConfig } from '../components/ui/FilterBar';
import { KpiCard } from '../components/ui/KpiCard';
import { PageHeader } from '../components/ui/PageHeader';
import { useWorkspace } from '../context/WorkspaceContext';
import type { CustomerType, PaymentMode, SalesChannel } from '../data';

function formatDeltaBadge(
  delta: PeriodDeltaResult,
  mode: 'pct' | 'pp' | 'ratio',
  lowerIsBetter = false
): {
  text?: string;
  direction: 'up' | 'down' | 'neutral';
  positive: boolean;
  hint: string;
} {
  if (!delta.comparableWindowAvailable || delta.absoluteChange === null) {
    return {
      text: undefined,
      direction: 'neutral',
      positive: true,
      hint: delta.incompletenessNote ?? 'Prior window outside dataset coverage',
    };
  }

  const val = mode === 'pct' ? delta.percentageChange : delta.absoluteChange;
  if (val === null) {
    return {
      text: 'N/A',
      direction: 'neutral',
      positive: true,
      hint: `Prior: ${delta.previousWindow?.startDate} → ${delta.previousWindow?.endDate}`,
    };
  }

  const direction = val > 0 ? 'up' : val < 0 ? 'down' : 'neutral';
  const sign = val > 0 ? '+' : '';
  const text =
    mode === 'pct'
      ? `${sign}${val.toFixed(1)}%`
      : mode === 'pp'
        ? `${sign}${val.toFixed(1)} pp`
        : `${sign}${val.toFixed(2)}×`;
  const positive = direction === 'neutral' ? true : lowerIsBetter ? val < 0 : val > 0;

  return {
    text,
    direction,
    positive,
    hint: `vs ${delta.previousWindow?.startDate} → ${delta.previousWindow?.endDate}`,
  };
}

interface ChannelTableRow extends Record<string, unknown> {
  channel: string;
  totalOrders: number;
  eligibleDeliveredOrders: number;
  retainedRevenue: number;
  refunds: number;
  customerReturnRatePct: number | null;
  customerReturnRateFormatted: string;
  customerReturnedOrders: number;
  rtoRatePct: number | null;
  rtoRateFormatted: string;
  rtoOrders: number;
  reverseLogisticsCost: number;
  sampleOrderIds: string[];
}

export function ExecutiveOverviewPage() {
  const { dateRange } = useWorkspace();
  const { navigateToModule } = useRouter();
  const analyticsRepo = useMemo(() => getAnalyticsRepository(), []);
  const filterOptions = useMemo(() => analyticsRepo.getFilterOptions(), [analyticsRepo]);
  const drilldown = useAnalyticsDrilldown();

  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<string>('all');
  const [customerTypeFilter, setCustomerTypeFilter] = useState<string>('all');

  const filters = useMemo<AnalyticsFilterState>(
    () => ({
      dateWindow: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        label: dateRange.label,
      },
      channel: channelFilter as SalesChannel | 'all',
      paymentMode: paymentFilter as PaymentMode | 'all',
      customerType: customerTypeFilter as CustomerType | 'all',
    }),
    [dateRange, channelFilter, paymentFilter, customerTypeFilter]
  );

  const bundle = useMemo(() => analyticsRepo.getAnalyticsBundle(filters), [analyticsRepo, filters]);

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
        id: 'paymentMode',
        label: 'Payment',
        options: [
          { value: 'all', label: 'All Modes' },
          ...filterOptions.paymentModes.map((pm) => ({ value: pm, label: pm })),
        ],
      },
      {
        id: 'customerType',
        label: 'Customer',
        options: [
          { value: 'all', label: 'All Cohorts' },
          { value: 'First-Time', label: 'First-Time' },
          { value: 'Repeat', label: 'Repeat' },
          { value: 'No Eligible Purchase', label: 'No Eligible Purchase' },
        ],
      },
    ],
    [filterOptions]
  );

  const channelTableRows = useMemo<ChannelTableRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return bundle.channels
      .filter((row) => !q || row.channel.toLowerCase().includes(q))
      .map((row) => ({
        channel: row.channel,
        totalOrders: row.totalOrders,
        eligibleDeliveredOrders: row.eligibleDeliveredOrders,
        retainedRevenue: row.retainedRevenue,
        refunds: row.refunds,
        customerReturnRatePct: row.customerReturnRate.value,
        customerReturnRateFormatted: row.customerReturnRate.formatted,
        customerReturnedOrders: row.customerReturnedOrders,
        rtoRatePct: row.rtoRate.value,
        rtoRateFormatted: row.rtoRate.formatted,
        rtoOrders: row.rtoOrders,
        reverseLogisticsCost: row.reverseLogisticsCost,
        sampleOrderIds: row.sampleOrderIds,
      }));
  }, [bundle.channels, searchQuery]);

  const channelColumns = useMemo<DataTableColumn<ChannelTableRow>[]>(
    () => [
      {
        key: 'channel',
        label: 'Channel',
        render: (val) => <span className="font-medium text-[#F1F5F9]">{String(val)}</span>,
      },
      {
        key: 'eligibleDeliveredOrders',
        label: 'Delivered Orders',
        align: 'right',
        render: (val) => Number(val).toLocaleString('en-IN'),
      },
      {
        key: 'retainedRevenue',
        label: 'Retained Revenue',
        align: 'right',
        render: (val) => (
          <span className="text-[#2DD4BF] font-medium">{formatInrCompact(Number(val))}</span>
        ),
      },
      {
        key: 'refunds',
        label: 'Refunds',
        align: 'right',
        render: (val) => formatInrCompact(Number(val)),
      },
      {
        key: 'customerReturnRatePct',
        label: 'Cust. Return Rate',
        align: 'right',
        render: (_val, row) => (
          <span
            className={
              row.customerReturnRatePct !== null && row.customerReturnRatePct >= 25
                ? 'text-[#FCA5A5] font-medium'
                : 'text-[#F1F5F9]'
            }
          >
            {row.customerReturnRateFormatted}
          </span>
        ),
      },
      {
        key: 'rtoRatePct',
        label: 'COD RTO Rate',
        align: 'right',
        render: (_val, row) => (
          <span
            className={
              row.rtoRatePct !== null && row.rtoRatePct >= 14 ? 'text-[#F5B942]' : 'text-[#CBD5E1]'
            }
          >
            {row.rtoRateFormatted}
          </span>
        ),
      },
      {
        key: 'reverseLogisticsCost',
        label: 'Reverse Logistics',
        align: 'right',
        render: (val) => formatInrCompact(Number(val)),
      },
    ],
    []
  );

  const retainedDelta = formatDeltaBadge(bundle.comparisons.retainedRevenue, 'pct', false);
  const custReturnDelta = formatDeltaBadge(bundle.comparisons.customerReturnRate, 'pp', true);
  const codRtoDelta = formatDeltaBadge(bundle.comparisons.codRtoRate, 'pp', true);
  const contribDelta = formatDeltaBadge(
    bundle.comparisons.contributionAfterMarketingPct,
    'pp',
    false
  );
  const leakageDelta = formatDeltaBadge(bundle.comparisons.returnCostLeakage, 'pct', true);
  const roasDelta = formatDeltaBadge(bundle.comparisons.returnAdjustedRoas, 'ratio', false);

  const topProducts = useMemo(
    () =>
      [...bundle.products.byProductName]
        .filter((p) => p.distinctDeliveredOrders > 0)
        .sort((a, b) => (b.customerReturnRate.value ?? -1) - (a.customerReturnRate.value ?? -1))
        .slice(0, 6),
    [bundle.products.byProductName]
  );

  const watchlistItems = useMemo(() => bundle.insights.slice(0, 4), [bundle.insights]);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Executive Overview"
        description="Retained revenue, customer-initiated returns vs. COD RTO, modelled contribution margin bridge, and cross-functional return cost leakage."
        metaItems={[
          'Aditya Menon · CEO',
          `${bundle.commerce.totalOrders.toLocaleString('en-IN')} orders in window`,
          `Reconciliation: ${bundle.reconciliation.checks.filter((c) => c.status === 'Passed').length}/${bundle.reconciliation.checks.length} Checks Passed · ${bundle.reconciliation.failedCount} Failed`,
        ]}
        actions={
          <Button
            variant="secondary"
            size="sm"
            onClick={() => navigateToModule('settings-governance')}
            rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
          >
            Metric Governance
          </Button>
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

      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Filter channels in breakdown table…"
        dimensions={filterDimensions}
        values={{
          channel: channelFilter,
          paymentMode: paymentFilter,
          customerType: customerTypeFilter,
        }}
        onFilterChange={(id, val) => {
          if (id === 'channel') setChannelFilter(val);
          if (id === 'paymentMode') setPaymentFilter(val);
          if (id === 'customerType') setCustomerTypeFilter(val);
        }}
        onReset={() => {
          setSearchQuery('');
          setChannelFilter('all');
          setPaymentFilter('all');
          setCustomerTypeFilter('all');
        }}
      />

      {/* 6 Executive KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          state="ready"
          label="Retained Revenue"
          value={formatInrCompact(bundle.contribution.retainedRevenue)}
          unitHint="INR"
          delta={retainedDelta.text}
          deltaDirection={retainedDelta.direction}
          deltaPositive={retainedDelta.positive}
          comparisonHint={retainedDelta.hint}
          footnote={`Delivered Net ${formatInrCompact(bundle.contribution.deliveredNetOrderRevenue)} − Refunds ${formatInrCompact(bundle.contribution.refunds)}`}
          tone="teal"
          iconName="IndianRupee"
        />
        <KpiCard
          state="ready"
          label="Customer-Initiated Return Rate"
          value={bundle.returns.customerInitiatedReturnRate.formatted}
          unitHint="Order-level"
          delta={custReturnDelta.text}
          deltaDirection={custReturnDelta.direction}
          deltaPositive={custReturnDelta.positive}
          comparisonHint={custReturnDelta.hint}
          footnote={`${bundle.returns.customerReturnOrderCount} returned / ${bundle.commerce.eligibleDeliveredOrderCount} delivered orders (excl. RTO)`}
          tone="crimson"
          iconName="RotateCcw"
        />
        <KpiCard
          state="ready"
          label="COD RTO Rate"
          value={bundle.returns.rtoRate.formatted}
          unitHint="COD Dispatched"
          delta={codRtoDelta.text}
          deltaDirection={codRtoDelta.direction}
          deltaPositive={codRtoDelta.positive}
          comparisonHint={codRtoDelta.hint}
          footnote={`${bundle.returns.rtoOrderCount} COD RTO / ${bundle.commerce.dispatchedCodOrderCount} dispatched COD orders`}
          tone="amber"
          iconName="Truck"
        />
        <KpiCard
          state="ready"
          label="Modelled Contribution Margin"
          value={bundle.contribution.contributionAfterMarketingPct.formatted}
          unitHint={formatInrCompact(bundle.contribution.contributionAfterMarketing)}
          delta={contribDelta.text}
          deltaDirection={contribDelta.direction}
          deltaPositive={contribDelta.positive}
          comparisonHint={contribDelta.hint}
          footnote={`Before Mktg ${bundle.contribution.contributionBeforeMarketingPct.formatted} · Excl. commissions/GST/fixed (FIN-ASSUMP-07)`}
          tone="indigo"
          iconName="Percent"
        />
        <KpiCard
          state="ready"
          label="Return & RTO Cost Leakage"
          value={formatInrCompact(bundle.contribution.returnRelatedCostLeakage.totalLeakage)}
          unitHint={bundle.contribution.returnRelatedCostLeakage.leakagePctOfDeliveredNet.formatted}
          delta={leakageDelta.text}
          deltaDirection={leakageDelta.direction}
          deltaPositive={leakageDelta.positive}
          comparisonHint={leakageDelta.hint}
          footnote={`Refunds + RTO freight + Reverse logistics + Inventory write-down`}
          tone="crimson"
          iconName="ShieldAlert"
        />
        <KpiCard
          state="ready"
          label="Return-Adjusted ROAS"
          value={bundle.marketing.returnAdjustedRoas.formatted}
          unitHint={`Cov ${bundle.marketing.attributionCoveragePct.formatted}`}
          delta={roasDelta.text}
          deltaDirection={roasDelta.direction}
          deltaPositive={roasDelta.positive}
          comparisonHint={roasDelta.hint}
          footnote={`Attributed retained rev / aligned spend ${formatInrCompact(bundle.marketing.totalAlignedSpend)} (not net profit)`}
          tone="teal"
          iconName="TrendingUp"
        />
      </div>

      {/* Contribution Margin Bridge */}
      <ChartContainer
        state="ready"
        title="Modelled Contribution Margin Bridge"
        subtitle="Sequential accounting from Gross Merchandise Value to Retained Revenue, variable costs, returned inventory write-downs, and sample-aligned marketing spend."
        metaLabel="FIN-ASSUMP-01 to 07"
        actions={
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigateToModule('settings-governance')}
          >
            View Financial Assumptions
          </Button>
        }
      >
        <WaterfallBridgeChart
          steps={bundle.contribution.steps}
          onSelectStep={(step) => {
            if (step.id === 'refunds' || step.id === 'reverse-logistics' || step.id === 'inventory-writedown') {
              drilldown.openList({
                title: `${step.label} — Underlying Return Records`,
                subtitle: `${formatInrExact(Math.abs(step.amount))} · ${step.note}`,
                entityKey: 'returns',
                recordIds: bundle.returnInvestigations.map((r) => r.returnId),
                formulaNote: step.note,
              });
            } else {
              drilldown.openList({
                title: `${step.label} — Sample Orders in Slice`,
                subtitle: `${formatInrExact(Math.abs(step.amount))} · ${step.note}`,
                entityKey: 'orders',
                recordIds: bundle.channels.flatMap((c) => c.sampleOrderIds),
                formulaNote: step.note,
              });
            }
          }}
        />
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#94B3DB]/10 pt-2.5 text-[11px] text-[#8DA0BC]">
          <span>
            Memo only (not double-counted): QC Estimated Resale Value{' '}
            <strong className="font-mono text-[#CBD5E1]">
              {formatInrCompact(bundle.contribution.qcEstimatedResaleRecoveryValue)}
            </strong>{' '}
            · Blocked Inventory Capital at COGS{' '}
            <strong className="font-mono text-[#CBD5E1]">
              {formatInrCompact(bundle.contribution.blockedInventoryCapitalAtCogs)}
            </strong>
          </span>
          <span className="font-mono text-[10.5px] text-[#7E92AF]">
            Company-scale spend {formatInrCompact(bundle.contribution.rawMarketingSpendCompanyScale)} ×{' '}
            {bundle.contribution.sampleScaleFactor.toFixed(4)} scale
          </span>
        </div>
      </ChartContainer>

      {/* Trajectory + Product Return Performance */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ChartContainer
            state="ready"
            title="Customer Return Rate vs. COD RTO Trajectory"
            subtitle="Strictly separated customer-initiated return rate (delivered order denominator) and courier COD RTO rate (dispatched COD denominator)."
            metaLabel={`${bundle.trajectory.length} ${bundle.trajectory[0]?.label.startsWith('W') ? 'weekly' : 'monthly'} buckets`}
          >
            <TrajectoryChart
              labels={bundle.trajectory.map((pt) => pt.label)}
              yUnit="%"
              series={[
                {
                  id: 'cust-ret',
                  label: 'Customer Return Rate',
                  color: '#F87171',
                  unit: '%',
                  values: bundle.trajectory.map((pt) => pt.customerReturnRatePct),
                  detailFormatter: (idx) => {
                    const pt = bundle.trajectory[idx];
                    return pt.customerReturnRatePct === null
                      ? 'N/A'
                      : `${pt.customerReturnRatePct.toFixed(1)}% (${pt.customerReturnedOrders}/${pt.eligibleDeliveredOrders})`;
                  },
                },
                {
                  id: 'cod-rto',
                  label: 'COD RTO Rate',
                  color: '#F5B942',
                  unit: '%',
                  values: bundle.trajectory.map((pt) => pt.rtoRatePct),
                  detailFormatter: (idx) => {
                    const pt = bundle.trajectory[idx];
                    return pt.rtoRatePct === null
                      ? 'N/A'
                      : `${pt.rtoRatePct.toFixed(1)}% (${pt.rtoOrders}/${pt.dispatchedCodOrders})`;
                  },
                },
              ]}
              onSelectBucket={(idx) => {
                const pt = bundle.trajectory[idx];
                if (!pt) return;
                drilldown.openList({
                  title: `Orders in ${pt.label}`,
                  subtitle: `${pt.startDate} → ${pt.endDate} · ${pt.totalOrders} orders`,
                  entityKey: 'orders',
                  recordIds: pt.sampleOrderIds,
                  formulaNote: `Retained Revenue: ${formatInrExact(pt.retainedRevenue)} · Customer Returns: ${pt.customerReturnedOrders}/${pt.eligibleDeliveredOrders} · COD RTO: ${pt.rtoOrders}/${pt.dispatchedCodOrders}`,
                });
              }}
            />
          </ChartContainer>
        </div>

        <div className="xl:col-span-5">
          <ChartContainer
            state="ready"
            title="Product Line Return Performance"
            subtitle="Customer-initiated return rate ranked highest to lowest with absolute counts. Click any line to inspect in Product & Content Audit."
            metaLabel="Order-level"
            actions={
              <Button variant="ghost" size="sm" onClick={() => navigateToModule('product-content-audit')}>
                Full Audit
              </Button>
            }
          >
            <HorizontalComparisonChart
              benchmarkValue={bundle.returns.customerInitiatedReturnRate.value ?? undefined}
              benchmarkLabel={`Window Avg ${bundle.returns.customerInitiatedReturnRate.formatted}`}
              items={topProducts.map((p) => ({
                id: p.productName,
                label: p.productName,
                sublabel: `${p.category} · Spec ${p.officialLaptopCompatibility} · Retained ${formatInrCompact(p.retainedRevenue)}`,
                value: p.customerReturnRate.value,
                formattedValue: p.customerReturnRate.formatted,
                secondaryValue: `${p.distinctReturnedOrders}/${p.distinctDeliveredOrders}`,
                tone:
                  (p.customerReturnRate.value ?? 0) >= 25
                    ? 'crimson'
                    : (p.customerReturnRate.value ?? 0) >= 18
                      ? 'amber'
                      : 'teal',
              }))}
              onSelectItem={() => navigateToModule('product-content-audit')}
            />
          </ChartContainer>
        </div>
      </div>

      {/* Marketing Snapshot + Executive Priority Watchlist */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ChartContainer
            state="ready"
            title="Marketing Profitability Snapshot"
            subtitle="Attributed retained revenue and return-adjusted ROAS by platform. Low-coverage attribution gaps are explicitly tracked."
            metaLabel={`Coverage ${bundle.marketing.attributionCoveragePct.formatted}`}
            actions={
              <Button variant="ghost" size="sm" onClick={() => navigateToModule('marketing-profitability')}>
                Explore Marketing
              </Button>
            }
          >
            <div className="space-y-3">
              {bundle.marketing.byPlatform.map((plat) => (
                <div
                  key={plat.platform}
                  className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] px-3.5 py-2.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-[#F1F5F9]">{plat.platform}</div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#8DA0BC] tabular-nums">
                      Aligned Spend {formatInrCompact(plat.alignedSpend)} · Retained{' '}
                      {formatInrCompact(plat.attributedRetainedRevenue)}
                    </div>
                  </div>
                  <div className="text-right font-mono tabular-nums shrink-0">
                    <div className="text-sm font-semibold text-[#2DD4BF]">
                      {plat.returnAdjustedRoas.formatted}
                    </div>
                    <div className="text-[11px] text-[#8DA0BC]">
                      Ret. {plat.returnRate.formatted}
                    </div>
                  </div>
                </div>
              ))}
              <div className="rounded-md border border-[#F5B942]/25 bg-[#F5B942]/8 px-3 py-2 text-[11.5px] text-[#CBD5E1]">
                Attribution Transparency: {bundle.marketing.missingUtmOrders} Missing UTM +{' '}
                {bundle.marketing.unresolvedOrders} Unresolved orders are excluded from paid ROAS and
                never folded into Organic.
              </div>
            </div>
          </ChartContainer>
        </div>

        <div className="xl:col-span-7">
          <ChartContainer
            state="ready"
            title="Executive Priority Watchlist"
            subtitle="Deterministic rule-based alerts grounded directly in active-window numerators and denominators. Click any card to inspect records."
            metaLabel="Evidence-Backed"
            actions={
              <Button variant="ghost" size="sm" onClick={() => navigateToModule('ai-insights')}>
                All Insights
              </Button>
            }
          >
            <div className="space-y-2.5">
              {watchlistItems.map((ins) => (
                <button
                  key={ins.id}
                  type="button"
                  onClick={() =>
                    drilldown.openList({
                      title: ins.title,
                      subtitle: `${ins.classification} · ${ins.stakeholder} · ${ins.supportingMetricName}: ${ins.supportingMetricValue}`,
                      entityKey: ins.supportingRecordEntity,
                      recordIds: ins.supportingRecordIds,
                      formulaNote: `${ins.numeratorLabel} (${ins.numeratorValue.toLocaleString('en-IN')}) / ${ins.denominatorLabel} (${ins.denominatorValue.toLocaleString('en-IN')})`,
                    })
                  }
                  className="group w-full rounded-md border border-[#94B3DB]/14 bg-[#111B2E] px-3.5 py-3 text-left hover:border-[#12B8A6]/38 hover:bg-[#17243A] transition-colors cursor-pointer"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-[11px] font-mono text-[#8DA0BC]">
                        <AlertTriangle className="h-3 w-3 text-[#F5B942] shrink-0" aria-hidden="true" />
                        <span className="text-[#CBD5E1]">{ins.classification}</span>
                        <span>·</span>
                        <span>{ins.stakeholder}</span>
                      </div>
                      <div className="mt-1 text-xs font-semibold text-[#F1F5F9] group-hover:text-[#5EEAD4]">
                        {ins.title}
                      </div>
                      <p className="mt-0.5 text-[11.5px] text-[#A8B6CC] line-clamp-2">
                        {ins.finding}
                      </p>
                    </div>
                    <div className="text-right font-mono shrink-0">
                      <div className="text-sm font-semibold text-[#F1F5F9] tabular-nums">
                        {ins.supportingMetricValue}
                      </div>
                      <div className="text-[10.5px] text-[#7E92AF] tabular-nums">
                        {ins.supportingRecordIds.length} linked IDs
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          </ChartContainer>
        </div>
      </div>

      {/* Revenue & Returns by Channel Table */}
      <DataTable
        state="ready"
        title="Revenue & Returns by Sales Channel"
        description="Channel-level retained revenue, customer-initiated return rate, COD RTO rate, and reverse logistics cost. Click any row to inspect underlying orders."
        columns={channelColumns}
        rows={channelTableRows}
        rowKey={(row) => row.channel}
        pageSize={10}
        onRowClick={(row) =>
          drilldown.openList({
            title: `${row.channel} — Sample Orders`,
            subtitle: `${row.totalOrders} orders in active window · Retained ${formatInrExact(row.retainedRevenue)}`,
            entityKey: 'orders',
            recordIds: row.sampleOrderIds,
            formulaNote: `Customer Return Rate: ${row.customerReturnRateFormatted} (${row.customerReturnedOrders}/${row.eligibleDeliveredOrders}) · COD RTO: ${row.rtoRateFormatted}`,
          })
        }
      />

      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
