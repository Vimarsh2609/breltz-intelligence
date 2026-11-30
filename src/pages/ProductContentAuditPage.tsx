import React, { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Compass, X } from 'lucide-react';
import {
  formatInrCompact,
  getAnalyticsRepository,
  type AnalyticsFilterState,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import { HorizontalComparisonChart } from '../components/charts/AnalyticsCharts';
import { ChartContainer } from '../components/ui/ChartContainer';
import { DataTable, type DataTableColumn } from '../components/ui/DataTable';
import { FilterBar, type FilterDimensionConfig } from '../components/ui/FilterBar';
import { KpiCard } from '../components/ui/KpiCard';
import { PageHeader } from '../components/ui/PageHeader';
import { useWorkspace } from '../context/WorkspaceContext';
import type { ProductCategory, SalesChannel } from '../data';

interface SkuAuditRow extends Record<string, unknown> {
  productId: string;
  sku: string;
  productName: string;
  colour: string;
  category: string;
  officialLaptopCompatibility: string;
  unitsSold: number;
  unitsReturned: number;
  distinctDeliveredOrders: number;
  distinctReturnedOrders: number;
  customerReturnRateVal: number | null;
  customerReturnRateFormatted: string;
  rtoRateFormatted: string;
  topReturnReason: string;
  qcSummary: string;
  retainedRevenue: number;
  hasContentMismatchOrOutdated: boolean;
  hasCreativeClaimMismatch: boolean;
}

interface ContentMatrixRow extends Record<string, unknown> {
  productId: string;
  sku: string;
  productName: string;
  colour: string;
  officialLaptopSpec: string;
  websiteCell: string;
  amazonCell: string;
  myntraCell: string;
  creativeMaxClaim: string;
  auditFlag: string;
  hasDiscrepancy: boolean;
}

export function ProductContentAuditPage() {
  const { dateRange, investigationHandoff, clearInvestigationHandoff } = useWorkspace();
  const analyticsRepo = useMemo(() => getAnalyticsRepository(), []);
  const filterOptions = useMemo(() => analyticsRepo.getFilterOptions(), [analyticsRepo]);
  const drilldown = useAnalyticsDrilldown();

  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [productLineFilter, setProductLineFilter] = useState<string>('all');
  const [colourFilter, setColourFilter] = useState<string>('all');
  const [handoffBannerLabel, setHandoffBannerLabel] = useState<string | null>(null);

  useEffect(() => {
    if (!investigationHandoff || investigationHandoff.targetModule !== 'product-content-audit') {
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
      category: categoryFilter as ProductCategory | 'all',
      productLine: productLineFilter,
      colour: colourFilter,
    }),
    [dateRange, channelFilter, categoryFilter, productLineFilter, colourFilter]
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
        id: 'category',
        label: 'Category',
        options: [
          { value: 'all', label: 'All Categories' },
          ...filterOptions.categories.map((cat) => ({ value: cat, label: cat })),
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
    ],
    [filterOptions]
  );

  const commuterLine = useMemo(
    () => bundle.products.byProductName.find((p) => p.productName.includes('Commuter 28L')) ?? null,
    [bundle.products.byProductName]
  );
  const voyagerLine = bundle.products.voyager40LSummary;
  const sageGreen = useMemo(
    () => bundle.products.byColour.find((c) => c.colour === 'Sage Green') ?? null,
    [bundle.products.byColour]
  );
  const dustyRose = useMemo(
    () => bundle.products.byColour.find((c) => c.colour === 'Dusty Rose') ?? null,
    [bundle.products.byColour]
  );
  const blackColour = useMemo(
    () => bundle.products.byColour.find((c) => c.colour === 'Black') ?? null,
    [bundle.products.byColour]
  );

  const skuRows = useMemo<SkuAuditRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return bundle.products.bySku
      .filter(
        (p) =>
          !q ||
          p.sku.toLowerCase().includes(q) ||
          p.productName.toLowerCase().includes(q) ||
          p.colour.toLowerCase().includes(q) ||
          p.topReturnReason.toLowerCase().includes(q)
      )
      .map((p) => ({
        productId: p.productId,
        sku: p.sku,
        productName: p.productName,
        colour: p.colour,
        category: p.category,
        officialLaptopCompatibility: p.officialLaptopCompatibility,
        unitsSold: p.unitsSold,
        unitsReturned: p.unitsReturned,
        distinctDeliveredOrders: p.distinctDeliveredOrders,
        distinctReturnedOrders: p.distinctReturnedOrders,
        customerReturnRateVal: p.customerReturnRate.value,
        customerReturnRateFormatted: p.customerReturnRate.formatted,
        rtoRateFormatted: p.rtoRate.formatted,
        topReturnReason: p.topReturnReason,
        qcSummary: `A:${p.qcGrades.gradeA} · B:${p.qcGrades.gradeB} · NR:${p.qcGrades.nonResellable}`,
        retainedRevenue: p.retainedRevenue,
        hasContentMismatchOrOutdated: p.hasContentMismatchOrOutdated,
        hasCreativeClaimMismatch: p.hasCreativeClaimMismatch,
      }));
  }, [bundle.products.bySku, searchQuery]);

  const contentMatrixRows = useMemo<ContentMatrixRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return bundle.products.contentConsistencyMatrix
      .filter(
        (row) =>
          !q ||
          row.productName.toLowerCase().includes(q) ||
          row.colour.toLowerCase().includes(q) ||
          row.sku.toLowerCase().includes(q)
      )
      .map((row) => ({
        productId: row.productId,
        sku: row.sku,
        productName: row.productName,
        colour: row.colour,
        officialLaptopSpec: row.officialLaptopSpec,
        websiteCell: row.websiteClaim ? `${row.websiteClaim} (${row.websiteStatus})` : '—',
        amazonCell: row.amazonClaim ? `${row.amazonClaim} (${row.amazonStatus})` : '—',
        myntraCell: row.myntraClaim ? `${row.myntraClaim} (${row.myntraStatus})` : '—',
        creativeMaxClaim: row.creativeMaxClaim ?? 'None active',
        auditFlag: row.hasLaptopDiscrepancy
          ? 'Spec Mismatch'
          : row.hasOutdatedListing
            ? 'Outdated Listing'
            : 'Aligned',
        hasDiscrepancy: row.hasLaptopDiscrepancy || row.hasOutdatedListing,
      }));
  }, [bundle.products.contentConsistencyMatrix, searchQuery]);

  const skuColumns = useMemo<DataTableColumn<SkuAuditRow>[]>(
    () => [
      {
        key: 'productName',
        label: 'SKU & Variant',
        render: (_v, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">
              {row.productName} <span className="text-[#A8B6CC]">· {row.colour}</span>
            </div>
            <div className="font-mono text-[11px] text-[#7E92AF]">
              {row.sku} · Spec {row.officialLaptopCompatibility}
            </div>
          </div>
        ),
      },
      {
        key: 'distinctDeliveredOrders',
        label: 'Delivered Orders',
        align: 'right',
        render: (v) => Number(v).toLocaleString('en-IN'),
      },
      {
        key: 'distinctReturnedOrders',
        label: 'Returned Orders',
        align: 'right',
        render: (v) => Number(v).toLocaleString('en-IN'),
      },
      {
        key: 'customerReturnRateVal',
        label: 'Cust. Return Rate',
        align: 'right',
        render: (_v, row) => (
          <span
            className={
              row.customerReturnRateVal !== null && row.customerReturnRateVal >= 26
                ? 'text-[#FCA5A5] font-semibold'
                : 'text-[#F1F5F9]'
            }
          >
            {row.customerReturnRateFormatted}
          </span>
        ),
      },
      { key: 'rtoRateFormatted', label: 'COD RTO', align: 'right' },
      { key: 'topReturnReason', label: 'Top Return Reason' },
      {
        key: 'qcSummary',
        label: 'QC Grades (A/B/NR)',
        render: (v) => <span className="font-mono text-[11px] text-[#A8B6CC]">{String(v)}</span>,
      },
      {
        key: 'retainedRevenue',
        label: 'Retained Rev',
        align: 'right',
        render: (v) => <span className="text-[#2DD4BF]">{formatInrCompact(Number(v))}</span>,
      },
    ],
    []
  );

  const matrixColumns = useMemo<DataTableColumn<ContentMatrixRow>[]>(
    () => [
      {
        key: 'productName',
        label: 'Product & Colour',
        render: (_v, row) => (
          <div>
            <span className="font-medium text-[#F1F5F9]">{row.productName}</span>
            <span className="ml-1.5 text-xs text-[#8DA0BC]">({row.colour})</span>
          </div>
        ),
      },
      {
        key: 'officialLaptopSpec',
        label: 'Official Spec',
        render: (v) => <span className="font-mono text-xs text-[#2DD4BF]">{String(v)}</span>,
      },
      { key: 'websiteCell', label: 'Website Listing' },
      { key: 'amazonCell', label: 'Amazon Listing' },
      { key: 'myntraCell', label: 'Myntra Listing' },
      { key: 'creativeMaxClaim', label: 'Ad Creative Claim' },
      {
        key: 'auditFlag',
        label: 'Consistency',
        render: (_v, row) => (
          <span
            className={
              row.auditFlag === 'Spec Mismatch'
                ? 'font-mono text-xs text-[#FCA5A5] font-medium'
                : row.auditFlag === 'Outdated Listing'
                  ? 'font-mono text-xs text-[#F5B942]'
                  : 'font-mono text-xs text-[#2DD4BF]'
            }
          >
            {row.auditFlag}
          </span>
        ),
      },
    ],
    []
  );

  const commuterAudit = bundle.products.commuter28LAudit;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Product & Content Audit"
        description="SKU and colour-variant return rates, return reason breakdowns, cross-channel PDP content consistency (Website vs. Amazon vs. Myntra), and Commuter 28L 15.6&quot; vs. 16&quot; claim discrepancy audit."
        metaItems={[
          'Sneha Kulkarni & Pooja Iyer',
          `${bundle.products.bySku.length} active SKUs`,
          `${bundle.products.contentConsistencyMatrix.filter((r) => r.hasLaptopDiscrepancy || r.hasOutdatedListing).length} SKUs flagged for content review`,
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
        searchPlaceholder="Search SKU, product line, colour, or return reason…"
        dimensions={filterDimensions}
        values={{
          channel: channelFilter,
          category: categoryFilter,
          productLine: productLineFilter,
          colour: colourFilter,
        }}
        onFilterChange={(id, val) => {
          if (id === 'channel') setChannelFilter(val);
          if (id === 'category') setCategoryFilter(val);
          if (id === 'productLine') setProductLineFilter(val);
          if (id === 'colour') setColourFilter(val);
        }}
        onReset={() => {
          setSearchQuery('');
          setChannelFilter('all');
          setCategoryFilter('all');
          setProductLineFilter('all');
          setColourFilter('all');
        }}
      />

      {/* Explicit Focus KPIs (Calculated Directly from Active Data) */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          state="ready"
          label="Commuter 28L Return Rate"
          value={commuterLine?.customerReturnRate.formatted ?? 'N/A'}
          unitHint="Spec 15.6&quot;"
          comparisonHint={
            commuterLine
              ? `${commuterLine.distinctReturnedOrders} / ${commuterLine.distinctDeliveredOrders} delivered orders`
              : 'Outside active filter'
          }
          footnote={`Laptop Fit share on Commuter 28L: ${commuterAudit.laptopFitReturnSharePct.formatted}`}
          tone="crimson"
          iconName="ShieldAlert"
        />
        <KpiCard
          state="ready"
          label="Sage Green Return Rate"
          value={sageGreen?.customerReturnRate.formatted ?? 'N/A'}
          unitHint="Colour Cohort"
          comparisonHint={
            sageGreen
              ? `${sageGreen.distinctReturnedOrders} / ${sageGreen.distinctDeliveredOrders} delivered · ${sageGreen.colourMismatchReturnCount} colour mismatch`
              : 'Outside active filter'
          }
          footnote={`Dusty Rose: ${dustyRose?.customerReturnRate.formatted ?? 'N/A'} (${dustyRose?.colourMismatchReturnCount ?? 0} colour mismatch)`}
          tone="amber"
          iconName="RotateCcw"
        />
        <KpiCard
          state="ready"
          label="Black Colour Return Rate"
          value={blackColour?.customerReturnRate.formatted ?? 'N/A'}
          unitHint="Baseline Colour"
          comparisonHint={
            blackColour
              ? `${blackColour.distinctReturnedOrders} / ${blackColour.distinctDeliveredOrders} delivered orders`
              : 'Outside active filter'
          }
          footnote={`Colour mismatch lines: ${blackColour?.colourMismatchReturnCount ?? 0}`}
          tone="teal"
          iconName="CheckCircle2"
        />
        <KpiCard
          state="ready"
          label="Voyager 40L Return Rate"
          value={voyagerLine?.customerReturnRate.formatted ?? 'N/A'}
          unitHint="Travel Line"
          comparisonHint={
            voyagerLine
              ? `${voyagerLine.distinctReturnedOrders} / ${voyagerLine.distinctDeliveredOrders} delivered orders`
              : 'Outside active filter'
          }
          footnote={
            voyagerLine
              ? `Retained ${formatInrCompact(voyagerLine.retainedRevenue)} · COD RTO ${voyagerLine.rtoRate.formatted}`
              : 'Outside active filter'
          }
          tone="indigo"
          iconName="Layers"
        />
      </div>

      {/* Commuter 28L 15.6" vs 16" Discrepancy Audit Spotlight */}
      <section className="rounded-lg border border-[#F5B942]/28 bg-[#131F34] p-5 space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-[#F5B942]">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Commuter 28L Spec & Content Discrepancy Audit</span>
            </div>
            <h2 className="mt-1 font-display text-[15px] font-semibold text-[#F1F5F9]">
              Official Laptop Spec ({commuterAudit.officialSpec}) vs. 16&quot; Ad Claims & Outdated Marketplace Content
            </h2>
          </div>
          <span className="font-mono text-xs text-[#A8B6CC] tabular-nums">
            Laptop Fit share: {commuterAudit.laptopFitReturnSharePct.formatted}
          </span>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
            <div className="text-xs font-semibold text-[#F1F5F9]">
              Flagged Ad Creatives ({commuterAudit.flaggedCreatives.length})
            </div>
            <ul className="mt-2 space-y-2">
              {commuterAudit.flaggedCreatives.map((fc) => (
                <li key={fc.creativeId}>
                  <button
                    type="button"
                    onClick={() => drilldown.openRecord('creatives', fc.creativeId)}
                    className="w-full rounded border border-[#94B3DB]/12 bg-[#17243A] px-3 py-2 text-left hover:border-[#12B8A6]/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F1F5F9]">{fc.creativeName}</span>
                      <span className="font-mono text-xs text-[#FCA5A5]">{fc.returnRate.formatted}</span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#8DA0BC]">
                      {fc.creativeId} · Claims {fc.advertisedClaim} · {fc.attributedOrders} orders ·{' '}
                      {fc.laptopFitReturns} Laptop Fit returns
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
            <div className="text-xs font-semibold text-[#F1F5F9]">
              Outdated / Mismatched Channel Listings ({commuterAudit.flaggedListings.length})
            </div>
            <ul className="mt-2 space-y-2 max-h-48 overflow-y-auto pr-1">
              {commuterAudit.flaggedListings.map((fl) => (
                <li key={fl.contentVersionId}>
                  <button
                    type="button"
                    onClick={() => drilldown.openRecord('productContentVersions', fl.contentVersionId)}
                    className="w-full rounded border border-[#94B3DB]/12 bg-[#17243A] px-3 py-2 text-left hover:border-[#12B8A6]/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-medium text-[#F1F5F9]">
                        {fl.channel} · {fl.contentStatus}
                      </span>
                      <span className="font-mono text-[11px] text-[#F5B942]">
                        Claim: {fl.advertisedClaim}
                      </span>
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-[#8DA0BC]">
                      {fl.contentVersionId} · Dimensions: {fl.dimensionsVisibility} · Updated{' '}
                      {fl.versionDate}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Explicit Product-to-Variant Reconciliation Summary (REC-10 & REC-11) */}
        {commuterLine && commuterAudit.colourBreakdown.length > 0 && (
          <div className="rounded-md border border-[#12B8A6]/22 bg-[#111B2E] p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
                Product-to-Variant Grain Reconciliation (Commuter 28L)
              </div>
              <span className="font-mono text-[11px] text-[#A8B6CC] tabular-nums">
                Line-Item Rate: {commuterLine.returnLineItemRate.formatted} ({commuterLine.returnedLineItems}/{commuterLine.deliveredLineItems}) · Unit Rate: {commuterLine.returnUnitRate.formatted} ({commuterLine.unitsReturned}/{commuterLine.unitsSold})
              </span>
            </div>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              {commuterAudit.colourBreakdown.map((v) => (
                <div
                  key={v.productId}
                  className="rounded border border-[#94B3DB]/14 bg-[#17243A] px-3 py-2 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-[#F1F5F9]">{v.colour}</span>
                    <span className="font-mono text-[#FCA5A5]">{v.customerReturnRate.formatted}</span>
                  </div>
                  <div className="mt-1 font-mono text-[10.5px] text-[#8DA0BC] tabular-nums">
                    Orders: {v.distinctReturnedOrders}/{v.distinctDeliveredOrders} · Lines: {v.returnedLineItems}/{v.deliveredLineItems} · Units: {v.unitsReturned}/{v.unitsSold}
                  </div>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-[#A8B6CC] leading-relaxed">
              <strong className="text-[#F1F5F9]">Why variant distinct orders sum higher than product distinct orders:</strong>{' '}
              Summing colour-variant orders gives{' '}
              <span className="font-mono text-[#E2E8F0]">
                {commuterLine.sumVariantReturnedOrders}/{commuterLine.sumVariantDeliveredOrders}
              </span>
              , whereas Commuter 28L product-level distinct orders are{' '}
              <span className="font-mono text-[#2DD4BF]">
                {commuterLine.distinctReturnedOrders}/{commuterLine.distinctDeliveredOrders} ({commuterLine.customerReturnRate.formatted})
              </span>
              . Exactly{' '}
              <span className="font-mono text-[#F5B942]">
                {commuterLine.variantOrderOverlapCount} multi-variant delivered orders
              </span>{' '}
              (and {commuterLine.variantReturnedOrderOverlapCount} returned orders) contained ≥2 Commuter 28L colours in the same basket. On strictly additive Line-Item and Unit grains, variants reconcile to the product total with zero delta.
            </p>
          </div>
        )}
      </section>

      {/* Product & Colour Comparison Charts */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartContainer
          state="ready"
          title="Return Rate by Product Line"
          subtitle="Customer-initiated return rate with delivered/returned order counts."
          metaLabel={`${bundle.products.byProductName.length} lines`}
        >
          <HorizontalComparisonChart
            benchmarkValue={bundle.returns.customerInitiatedReturnRate.value ?? undefined}
            benchmarkLabel={`Window Avg ${bundle.returns.customerInitiatedReturnRate.formatted}`}
            items={bundle.products.byProductName.map((p) => ({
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
          />
        </ChartContainer>

        <ChartContainer
          state="ready"
          title="Return Rate by Colour Variant"
          subtitle="Tracks Colour Mismatch return counts alongside overall return rate for each colorway."
          metaLabel={`${bundle.products.byColour.length} colours`}
        >
          <HorizontalComparisonChart
            benchmarkValue={bundle.returns.customerInitiatedReturnRate.value ?? undefined}
            benchmarkLabel={`Window Avg ${bundle.returns.customerInitiatedReturnRate.formatted}`}
            items={bundle.products.byColour.map((c) => ({
              id: c.colour,
              label: c.colour,
              sublabel: `${c.skuCount} SKUs · Colour Mismatch returns: ${c.colourMismatchReturnCount} · Retained ${formatInrCompact(c.retainedRevenue)}`,
              value: c.customerReturnRate.value,
              formattedValue: c.customerReturnRate.formatted,
              secondaryValue: `${c.distinctReturnedOrders}/${c.distinctDeliveredOrders}`,
              tone:
                c.colour === 'Sage Green' || c.colour === 'Dusty Rose'
                  ? 'crimson'
                  : c.colour === 'Black'
                    ? 'teal'
                    : 'indigo',
            }))}
          />
        </ChartContainer>
      </div>

      {/* Cross-Channel Content Consistency Matrix */}
      <DataTable
        state="ready"
        title="Website vs. Amazon vs. Myntra Content Consistency Matrix"
        description="Audits official laptop specification against Website, Amazon, and Myntra product listings and active ad claims. Click any row to inspect the SKU record."
        columns={matrixColumns}
        rows={contentMatrixRows}
        rowKey={(row) => row.productId}
        pageSize={10}
        onRowClick={(row) => drilldown.openRecord('products', row.productId)}
      />

      {/* Full SKU Return & QC Breakdown */}
      <DataTable
        state="ready"
        title="SKU-Level Return Rate, Reason & QC Outcomes"
        description="Complete SKU performance with order/unit counts, top return reason, and QC grade distribution. Click any row to inspect the synthetic product record."
        columns={skuColumns}
        rows={skuRows}
        rowKey={(row) => row.productId}
        pageSize={12}
        onRowClick={(row) => drilldown.openRecord('products', row.productId)}
      />

      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
