import {
  getSyntheticDataRepository,
  SYNTHETIC_WINDOW_END,
  SYNTHETIC_WINDOW_START,
  type SyntheticDataRepository,
  type SyntheticDataset,
} from '../data';
import {
  buildCustomerSaveCentreQueue,
  buildReturnInvestigationRows,
  computeChannelSummaries,
  computeTrajectory,
  generateDeterministicInsights,
} from './metrics.aggregations';
import {
  computeCommerceMetrics,
  computeContributionMargin,
  computeMarketingMetrics,
  computeOperationsMetrics,
  computeProductAnalytics,
  computeReturnMetrics,
} from './metrics.calculations';
import { FINANCIAL_ASSUMPTIONS_REGISTRY, METRIC_DEFINITIONS } from './metrics.definitions';
import {
  buildIndexedDataset,
  computeComparablePriorWindow,
  filterDatasetSlice,
  type IndexedDataset,
} from './metrics.filters';
import { buildMetricReconciliationReport } from './metrics.reconciliation';
import type {
  AnalyticsBundle,
  AnalyticsFilterState,
  ExecutivePeriodComparisons,
  PeriodDeltaResult,
} from './metrics.types';

function buildDelta(
  current: number | null,
  previous: number | null,
  comparableWindowAvailable: boolean,
  previousWindow: ExecutivePeriodComparisons['previousWindow'],
  incompletenessNote: string | null,
  isPercentagePoint = false
): PeriodDeltaResult {
  if (!comparableWindowAvailable || current === null || previous === null) {
    return {
      current,
      previous: comparableWindowAvailable ? previous : null,
      absoluteChange: null,
      percentageChange: null,
      comparableWindowAvailable,
      previousWindow,
      incompletenessNote,
    };
  }

  const absoluteChange = Number((current - previous).toFixed(isPercentagePoint ? 1 : 2));
  const percentageChange =
    previous !== 0 ? Number((((current - previous) / Math.abs(previous)) * 100).toFixed(1)) : null;

  return {
    current,
    previous,
    absoluteChange,
    percentageChange,
    comparableWindowAvailable: true,
    previousWindow,
    incompletenessNote: null,
  };
}

/**
 * Central Memoized Analytics Engine Repository.
 * Single source of truth for all Stage 3 modules — guarantees every module
 * returns identical metrics for identical filter combinations.
 */
export class AnalyticsRepository {
  private readonly indexed: IndexedDataset;
  private readonly cache = new Map<string, AnalyticsBundle>();

  constructor(dataset: SyntheticDataset) {
    this.indexed = buildIndexedDataset(dataset);
  }

  getIndexedDataset(): IndexedDataset {
    return this.indexed;
  }

  getFilteredSlice(filters: AnalyticsFilterState) {
    return filterDatasetSlice(this.indexed, filters);
  }

  getFinancialAssumptions() {
    return FINANCIAL_ASSUMPTIONS_REGISTRY;
  }

  getMetricDefinitions() {
    return METRIC_DEFINITIONS;
  }

  /**
   * Lists distinct filter option values present in the underlying synthetic dataset.
   */
  getFilterOptions() {
    const ds = this.indexed.dataset;
    const uniqueSorted = (arr: string[]) => [...new Set(arr)].sort((a, b) => a.localeCompare(b));
    return {
      channels: ['Website', 'Amazon', 'Myntra', 'Corporate & Pop-Up'] as const,
      platforms: uniqueSorted(ds.campaigns.map((c) => c.platform)),
      creators: uniqueSorted(ds.creatives.map((c) => c.creatorName)),
      paymentModes: ['Prepaid', 'COD'] as const,
      categories: uniqueSorted(ds.products.map((p) => p.category)),
      productLines: uniqueSorted(ds.products.map((p) => p.productLine)),
      colours: uniqueSorted(ds.products.map((p) => p.colour)),
      products: ds.products.map((p) => ({
        id: p.productId,
        label: `${p.productName} — ${p.colour} (${p.sku})`,
      })),
      campaigns: ds.campaigns.map((c) => ({
        id: c.campaignId,
        label: `${c.campaignId}: ${c.campaignName}`,
        platform: c.platform,
      })),
      cities: uniqueSorted(ds.orders.map((o) => o.city)),
      states: uniqueSorted(ds.orders.map((o) => o.state)),
    };
  }

  private serializeFilters(filters: AnalyticsFilterState): string {
    return JSON.stringify([
      filters.dateWindow.startDate,
      filters.dateWindow.endDate,
      filters.channel ?? 'all',
      filters.platform ?? 'all',
      filters.paymentMode ?? 'all',
      filters.productId ?? 'all',
      filters.productLine ?? 'all',
      filters.productVariant ?? 'all',
      filters.colour ?? 'all',
      filters.category ?? 'all',
      filters.customerType ?? 'all',
      filters.campaignId ?? 'all',
      filters.creativeId ?? 'all',
      filters.creatorName ?? 'all',
      filters.attributionClassification ?? 'all',
      filters.returnType ?? 'all',
      filters.returnReason ?? 'all',
      filters.qcGrade ?? 'all',
      filters.city ?? 'all',
      filters.state ?? 'all',
    ]);
  }

  /**
   * Computes (or returns cached) complete AnalyticsBundle for the requested filter state.
   */
  getAnalyticsBundle(filters: AnalyticsFilterState): AnalyticsBundle {
    const key = this.serializeFilters(filters);
    const cached = this.cache.get(key);
    if (cached) return cached;

    const slice = filterDatasetSlice(this.indexed, filters);
    const commerce = computeCommerceMetrics(slice, this.indexed);
    const returns = computeReturnMetrics(slice, this.indexed);
    const contribution = computeContributionMargin(slice, this.indexed, filters);
    const marketing = computeMarketingMetrics(slice, this.indexed, filters);
    const products = computeProductAnalytics(slice, this.indexed, marketing);
    const channels = computeChannelSummaries(slice, this.indexed);
    const trajectory = computeTrajectory(slice, this.indexed, filters);
    const returnInvestigations = buildReturnInvestigationRows(slice, this.indexed);
    const operations = computeOperationsMetrics(slice, this.indexed, returns);
    const saveCentreQueue = buildCustomerSaveCentreQueue(slice, this.indexed);
    const insights = generateDeterministicInsights({
      commerce,
      returns,
      contribution,
      marketing,
      products,
      channels,
      operations,
    });
    const reconciliation = buildMetricReconciliationReport({
      slice,
      indexed: this.indexed,
      commerce,
      returns,
      contribution,
      marketing,
      products,
      channels,
      operations,
    });

    // Period-over-period comparison using exact equal-length aligned prior window
    const priorMeta = computeComparablePriorWindow(
      filters.dateWindow,
      this.indexed.dataset.metadata.windowStart || SYNTHETIC_WINDOW_START,
      this.indexed.dataset.metadata.windowEnd || SYNTHETIC_WINDOW_END
    );

    let prevRetainedRev: number | null = null;
    let prevCustRetRate: number | null = null;
    let prevCodRtoRate: number | null = null;
    let prevCamPct: number | null = null;
    let prevLeakage: number | null = null;
    let prevRoas: number | null = null;

    if (priorMeta.comparableWindowAvailable && priorMeta.previousWindow) {
      const priorFilters: AnalyticsFilterState = {
        ...filters,
        dateWindow: priorMeta.previousWindow,
      };
      const priorSlice = filterDatasetSlice(this.indexed, priorFilters);
      const priorReturns = computeReturnMetrics(priorSlice, this.indexed);
      const priorContrib = computeContributionMargin(priorSlice, this.indexed, priorFilters);
      const priorMkt = computeMarketingMetrics(priorSlice, this.indexed, priorFilters);

      prevRetainedRev = priorContrib.retainedRevenue;
      prevCustRetRate = priorReturns.customerInitiatedReturnRate.value;
      prevCodRtoRate = priorReturns.rtoRate.value;
      prevCamPct = priorContrib.contributionAfterMarketingPct.value;
      prevLeakage = priorContrib.returnRelatedCostLeakage.totalLeakage;
      prevRoas = priorMkt.returnAdjustedRoas.value;
    }

    const comparisons: ExecutivePeriodComparisons = {
      comparableWindowAvailable: priorMeta.comparableWindowAvailable,
      currentWindow: filters.dateWindow,
      previousWindow: priorMeta.previousWindow,
      incompletenessNote: priorMeta.incompletenessNote,
      retainedRevenue: buildDelta(
        contribution.retainedRevenue,
        prevRetainedRev,
        priorMeta.comparableWindowAvailable,
        priorMeta.previousWindow,
        priorMeta.incompletenessNote
      ),
      customerReturnRate: buildDelta(
        returns.customerInitiatedReturnRate.value,
        prevCustRetRate,
        priorMeta.comparableWindowAvailable,
        priorMeta.previousWindow,
        priorMeta.incompletenessNote,
        true
      ),
      codRtoRate: buildDelta(
        returns.rtoRate.value,
        prevCodRtoRate,
        priorMeta.comparableWindowAvailable,
        priorMeta.previousWindow,
        priorMeta.incompletenessNote,
        true
      ),
      contributionAfterMarketingPct: buildDelta(
        contribution.contributionAfterMarketingPct.value,
        prevCamPct,
        priorMeta.comparableWindowAvailable,
        priorMeta.previousWindow,
        priorMeta.incompletenessNote,
        true
      ),
      returnCostLeakage: buildDelta(
        contribution.returnRelatedCostLeakage.totalLeakage,
        prevLeakage,
        priorMeta.comparableWindowAvailable,
        priorMeta.previousWindow,
        priorMeta.incompletenessNote
      ),
      returnAdjustedRoas: buildDelta(
        marketing.returnAdjustedRoas.value,
        prevRoas,
        priorMeta.comparableWindowAvailable,
        priorMeta.previousWindow,
        priorMeta.incompletenessNote
      ),
    };

    const bundle: AnalyticsBundle = {
      filters,
      datasetVersion: this.indexed.dataset.metadata.datasetVersion,
      seedVersion: this.indexed.dataset.metadata.seedVersion,
      commerce,
      returns,
      contribution,
      marketing,
      products,
      channels,
      trajectory,
      returnInvestigations,
      operations,
      saveCentreQueue,
      insights,
      reconciliation,
      comparisons,
    };

    // Bounded memo cache (max 40 distinct filter slices)
    if (this.cache.size >= 40) {
      const oldestKey = this.cache.keys().next().value;
      if (oldestKey) this.cache.delete(oldestKey);
    }
    this.cache.set(key, bundle);
    return bundle;
  }
}

let singletonAnalyticsRepo: AnalyticsRepository | null = null;

export function getAnalyticsRepository(
  dataRepo: SyntheticDataRepository = getSyntheticDataRepository()
): AnalyticsRepository {
  if (!singletonAnalyticsRepo) {
    singletonAnalyticsRepo = new AnalyticsRepository(dataRepo.getDataset());
  }
  return singletonAnalyticsRepo;
}

export function createAnalyticsRepository(dataset: SyntheticDataset): AnalyticsRepository {
  return new AnalyticsRepository(dataset);
}
