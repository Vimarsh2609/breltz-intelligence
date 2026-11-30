import type {
  AttributionClassification,
  EntityKey,
  QcGrade,
  ReturnReasonCategory,
  ReturnType,
} from '../data';
import type { ModuleId } from '../types/platform';
import {
  formatInrCompact,
  formatInrExact,
  safePercent,
  safeRatio,
} from './metrics.calculations';
import type { FilteredAnalyticsSlice, IndexedDataset } from './metrics.filters';
import type {
  AnalyticsBundle,
  ConfidenceLevel,
  SafeMetricResult,
} from './metrics.types';

// ============================================================================
// STEP 5 — MARKETING PROFITABILITY & RETURN-ADJUSTED GROWTH INTELLIGENCE
// Pure, deterministic analytics layer built strictly on top of AnalyticsBundle
// + FilteredAnalyticsSlice + IndexedDataset. Zero duplicated formulas.
// ============================================================================

export type EvidentialClassification =
  | 'transcript-derived'
  | 'synthetic'
  | 'estimated'
  | 'modelled';

export type NonCausalSignalLabel =
  | 'Observed Association'
  | 'Investigation Signal'
  | 'Hypothesis Requiring Validation'
  | 'Insufficient Evidence';

export interface GovernedMarketingKpi {
  id: string;
  label: string;
  value: string;
  unitHint: string;
  comparisonHint: string;
  footnote: string;
  numerator: string;
  denominator: string;
  formula: string;
  grain: string;
  reportingPeriod: string;
  inclusionRules: string;
  exclusions: string;
  confidence: ConfidenceLevel;
  evidentialClassification: EvidentialClassification;
  tone: 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';
  iconName:
    | 'IndianRupee'
    | 'TrendingUp'
    | 'Target'
    | 'Percent'
    | 'CheckCircle2'
    | 'ShieldAlert'
    | 'RotateCcw'
    | 'Truck'
    | 'Layers';
}

export interface RoasVsProfitBridgeStep {
  id: string;
  label: string;
  amount: number | null;
  kind: 'base' | 'deduction' | 'subtotal' | 'total' | 'excluded';
  pctOfAttributedRetained: number | null;
  classification: EvidentialClassification;
  note: string;
}

export interface AttributedProfitabilityBridge {
  attributedOrderCount: number;
  attributedGrossRevenue: number;
  undeliveredExcludedRevenue: number;
  attributedDeliveredNetRevenue: number;
  attributedRefunds: number;
  attributedRetainedRevenue: number;
  alignedMarketingSpend: number;
  rawMarketingSpendCompanyScale: number;
  grossRoas: SafeMetricResult;
  returnAdjustedRoas: SafeMetricResult;
  cogsOnRetainedUnits: number;
  forwardFulfilmentCosts: number;
  paymentCosts: number;
  reverseLogisticsCosts: number;
  returnedInventoryWriteDown: number;
  blockedInventoryCapitalMemo: number;
  modelledContributionBeforeMarketing: number;
  modelledContributionAfterMarketing: number;
  modelledContributionAfterMarketingPct: SafeMetricResult;
  marketplaceAttributedRetainedRevenue: number;
  steps: RoasVsProfitBridgeStep[];
  excludedCostItems: {
    id: string;
    label: string;
    treatment: string;
    assumptionRef: string;
  }[];
}

export interface MarketingSensitivityInput {
  spendScaleMultiplier: number; // Baseline 1.0 (0.5..1.5)
  illustrativeMarketplaceCommissionPct: number; // Baseline 0 (0..25)
}

export interface MarketingSensitivityResult {
  input: MarketingSensitivityInput;
  baselineAlignedSpend: number;
  scenarioAlignedSpend: number;
  baselineReturnAdjustedRoas: SafeMetricResult;
  scenarioReturnAdjustedRoas: SafeMetricResult;
  baselineGrossRoas: SafeMetricResult;
  scenarioGrossRoas: SafeMetricResult;
  illustrativeCommissionCost: number;
  baselineContributionAfterMarketing: number;
  scenarioContributionAfterMarketing: number;
  scenarioContributionMarginPct: SafeMetricResult;
}

export interface DiscoveryTranscriptBenchmark {
  id: string;
  topic: string;
  transcriptFact: string;
  prototypeObserved: string;
  evidentialStatus: 'Transcript Fact' | 'Stakeholder Hypothesis' | 'Operating Rule (Transcript)';
  comparabilityNote: string;
}

export interface AttributionClassificationDetailRow {
  classification: AttributionClassification;
  orders: number;
  orderSharePct: number | null;
  grossRevenue: number;
  deliveredNetRevenue: number;
  refunds: number;
  retainedRevenue: number;
  eligibleDeliveredOrders: number;
  customerReturnedOrders: number;
  customerReturnRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  returnRecordCount: number;
  trackingCategory: 'Paid / UTM' | 'Organic / Owned' | 'Marketplace / B2B' | 'Tracking Gap';
  sampleOrderIds: string[];
  sampleReturnIds: string[];
}

export interface AttributionQualityPoint {
  bucketKey: string;
  label: string;
  startDate: string;
  endDate: string;
  totalOrders: number;
  knownSourceOrders: number;
  paidUtmOrders: number;
  missingUtmOrders: number;
  partialUtmOrders: number;
  unresolvedOrders: number;
  knownSourcePct: number | null;
  paidUtmPct: number | null;
  missingUtmPct: number | null;
  partialUtmPct: number | null;
  unresolvedPct: number | null;
}

export interface AttributionCoverageGovernance {
  discoveryBaselinePct: number;
  discoveryBaselineLabel: string;
  discoveryBaselineSource: string;
  prototypeOverallCoverage: SafeMetricResult;
  prototypePaidUtmCoverage: SafeMetricResult;
  missingUtmOrders: number;
  partialUtmOrders: number;
  unresolvedOrders: number;
  totalOrders: number;
  comparabilityWarning: string;
}

export type HistoricalRuleCategory =
  | 'Historically Scale (>3.0× Gross)'
  | 'Historically Hold (1.8×–3.0× Gross)'
  | 'Historically Stop/Review (<1.8× Gross)'
  | 'Insufficient Spend / Data';

export type CampaignInvestigationFlag =
  | 'Do Not Auto-Scale — Investigate Returns / Tracking'
  | 'Low Gross Efficiency — Review Retained Economics'
  | 'Monitor Tracking / Low Volume'
  | 'Balanced Efficiency Signal';

export interface CampaignInvestigationRow {
  campaignId: string;
  campaignName: string;
  platform: string;
  objective: string;
  campaignType: string;
  status: string;
  startDate: string;
  endDate: string;
  reportingPeriod: string;
  rawSpendCompanyScale: number;
  alignedSpend: number;
  attributedOrders: number;
  ordersMissingCreativeId: number;
  attributedGrossRevenue: number;
  attributedRetainedRevenue: number;
  refundExposure: number;
  reverseLogisticsCost: number;
  grossRoas: SafeMetricResult;
  returnAdjustedRoas: SafeMetricResult;
  roasCompressionPct: number | null;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  customerReturnRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  attributionCoveragePct: SafeMetricResult; // Paid+Assisted (complete) vs Partial UTM within campaign
  creativeLinkageCoveragePct: SafeMetricResult; // Orders with creativeId / campaign attributed orders
  confidence: ConfidenceLevel;
  historicalRuleCategory: HistoricalRuleCategory;
  investigationFlag: CampaignInvestigationFlag;
  investigationNote: string;
  hasSpecMismatchCreative: boolean;
  lowVolumeCaution: boolean;
  creativeCount: number;
  sampleOrderIds: string[];
  sampleReturnIds: string[];
}

export interface CreativeInvestigationRow {
  creativeId: string;
  creativeName: string;
  creatorName: string;
  productionSourceType: 'External Creator' | 'In-House / Agency / Catalog';
  platform: string;
  campaignId: string;
  campaignName: string;
  creativeFormat: string;
  contentVersion: string;
  status: string;
  isDiscoveryInspiredExample: boolean;
  productId: string;
  productName: string;
  promotedColour: string;
  officialLaptopSpec: string;
  advertisedLaptopClaim: string;
  advertisedProductClaim: string;
  hasClaimMismatch: boolean;
  allocatedAlignedSpend: number;
  spendAllocationMethod: string;
  spendAllocationConfidence: ConfidenceLevel;
  attributedOrders: number;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  customerReturnRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  laptopFitReturnCount: number;
  colourMismatchReturnCount: number;
  sizeDimensionReturnCount: number;
  attributedGrossRevenue: number;
  attributedRetainedRevenue: number;
  refundExposure: number;
  reverseLogisticsCost: number;
  grossRoas: SafeMetricResult;
  returnAdjustedRoas: SafeMetricResult;
  parentCampaignCreativeLinkagePct: SafeMetricResult;
  evidenceSignalLabel: NonCausalSignalLabel;
  signalNote: string;
  lowVolumeCaution: boolean;
  sampleOrderIds: string[];
  sampleReturnIds: string[];
}

export interface CreatorInvestigationRow {
  creatorName: string;
  sourceCategory: 'External Creator' | 'In-House / Agency / Catalog';
  creativeCount: number;
  platforms: string[];
  promotedProducts: string[];
  attributedOrders: number;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  customerReturnRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  laptopFitReturnCount: number;
  colourMismatchReturnCount: number;
  sizeDimensionReturnCount: number;
  attributedRetainedRevenue: number;
  refundExposure: number;
  allocatedAlignedSpend: number;
  returnAdjustedRoas: SafeMetricResult;
  attributionConfidence: ConfidenceLevel;
  minCreativeReturnRatePct: number | null;
  maxCreativeReturnRatePct: number | null;
  creativeSpreadNote: string;
  hasClaimMismatch: boolean;
  evidenceSignalLabel: NonCausalSignalLabel;
  creativeIds: string[];
  sampleOrderIds: string[];
  sampleReturnIds: string[];
}

export interface CampaignInvestigationDetail {
  campaign: CampaignInvestigationRow;
  adSetGrainNote: string;
  creatives: CreativeInvestigationRow[];
  linkedOrderIds: string[];
  linkedCustomerReturnIds: string[];
  linkedRtoReturnIds: string[];
  missingCreativeOrderIds: string[];
  productColourBreakdown: {
    productName: string;
    colour: string;
    orders: number;
    returnedOrders: number;
    returnRate: SafeMetricResult;
    retainedRevenue: number;
  }[];
  customerReasonBreakdown: { reason: string; count: number; sharePct: number | null }[];
  rtoReasonBreakdown: { reason: string; count: number; sharePct: number | null }[];
  attributionBreakdown: { classification: AttributionClassification; orders: number; sharePct: number | null }[];
}

export interface CreativeInvestigationDetail {
  creative: CreativeInvestigationRow;
  linkedOrderIds: string[];
  linkedCustomerReturnIds: string[];
  linkedRtoReturnIds: string[];
  reasonBreakdown: { reason: string; returnType: ReturnType; count: number }[];
  skuBreakdown: { sku: string; productName: string; colour: string; orders: number; returnedLines: number }[];
}

export interface CreatorInvestigationDetail {
  creator: CreatorInvestigationRow;
  creatives: CreativeInvestigationRow[];
  linkedOrderIds: string[];
  linkedCustomerReturnIds: string[];
  linkedRtoReturnIds: string[];
  reasonBreakdown: { reason: string; count: number }[];
}

export interface DiscoveryInvestigationCase {
  id: 'INV-FIT' | 'INV-RIYA' | 'INV-COLOUR' | 'INV-MYNTRA';
  code: 'A' | 'B' | 'C' | 'D';
  title: string;
  subtitle: string;
  evidentialBadge: NonCausalSignalLabel;
  verifiedObservation: string;
  epistemicGuardrail: string;
  recommendedNextStep: string;
  affectedOrders: number;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  focusReturnCount: number;
  focusReturnLabel: string;
  returnRateFormatted: string;
  refundExposure: number;
  reverseLogisticsCost: number;
  affectedCreatives: {
    creativeId: string;
    creativeName: string;
    creatorName: string;
    creativeFormat: string;
    promotedColour: string;
    claimSummary: string;
    orders: number;
    focusReturns: number;
  }[];
  affectedListings: {
    contentVersionId: string;
    channel: string;
    productName: string;
    colour: string;
    advertisedClaim: string;
    imageSetVersion: string;
    dimensionsVisibility: string;
    contentStatus: string;
  }[];
  affectedChannels: string[];
  linkedOrderIds: string[];
  linkedReturnIds: string[];
  primaryHandoff: {
    targetModule: ModuleId;
    label: string;
    channel?: string;
    productName?: string;
    colour?: string;
    reason?: string;
  };
  secondaryHandoff?: {
    targetModule: ModuleId;
    label: string;
    channel?: string;
    productName?: string;
    colour?: string;
    reason?: string;
  };
}

export interface MarketingReturnChainRow {
  returnId: string;
  returnInitiatedDate: string;
  campaignId: string;
  campaignName: string;
  platform: string;
  creativeId: string | null;
  creativeName: string;
  creatorName: string;
  orderId: string;
  orderDate: string;
  channel: string;
  attributionClassification: AttributionClassification;
  customerId: string;
  customerName: string;
  productId: string;
  sku: string;
  productName: string;
  colour: string;
  returnType: ReturnType;
  returnReasonCategory: string;
  refundAmount: number;
  reverseLogisticsCost: number;
  qcGrade: QcGrade | 'Pending';
  qcLifecycleStatus: string;
  hasClaimMismatch: boolean;
}

export interface RankedMarketingAction {
  rank: number;
  id: string;
  problemIdentified: string;
  supportingEvidence: string;
  affectedOrders: number;
  retainedRevenueExposure: number;
  returnExposure: number; // Refund + reverse logistics exposure
  confidence: ConfidenceLevel;
  proposedAction: string;
  suggestedOwner: string;
  successMetric: string;
  measurementPeriod: string;
  controlledValidationRequired: boolean;
  validationNote: string;
  targetModule: ModuleId;
  targetModuleLabel: string;
  handoffContext: {
    label: string;
    channel?: string;
    productName?: string;
    colour?: string;
    reason?: string;
  };
  linkedEntity: EntityKey;
  linkedRecordIds: string[];
}

export interface MarketingProfitabilityView {
  overview: {
    kpis: GovernedMarketingKpi[];
    efficiencyVsProfitBridge: AttributedProfitabilityBridge;
    discoveryBenchmarks: DiscoveryTranscriptBenchmark[];
    attributedCustomerReturnRate: SafeMetricResult;
    attributedCodRtoRate: SafeMetricResult;
  };
  attribution: {
    classifications: AttributionClassificationDetailRow[];
    coverageGovernance: AttributionCoverageGovernance;
    qualityOverTime: AttributionQualityPoint[];
  };
  campaigns: CampaignInvestigationRow[];
  creatives: CreativeInvestigationRow[];
  creators: CreatorInvestigationRow[];
  investigations: DiscoveryInvestigationCase[];
  linkageChainRows: MarketingReturnChainRow[];
  rankedActions: RankedMarketingAction[];
}

const ATTRIBUTION_ORDER: readonly AttributionClassification[] = [
  'Paid Attributed',
  'Assisted Paid',
  'Partial UTM',
  'Marketplace-Originated',
  'Organic',
  'Direct',
  'Corporate',
  'Missing UTM',
  'Unknown / Unresolved',
];

function classifyTrackingGroup(
  cls: AttributionClassification
): AttributionClassificationDetailRow['trackingCategory'] {
  if (cls === 'Paid Attributed' || cls === 'Assisted Paid' || cls === 'Partial UTM') {
    return 'Paid / UTM';
  }
  if (cls === 'Organic' || cls === 'Direct') return 'Organic / Owned';
  if (cls === 'Marketplace-Originated' || cls === 'Corporate') return 'Marketplace / B2B';
  return 'Tracking Gap';
}

function isExternalCreator(creatorName: string): boolean {
  const lower = creatorName.toLowerCase();
  if (
    lower.includes('studio') ||
    lower.includes('agency') ||
    lower.includes('catalog') ||
    lower.includes('in-house')
  ) {
    return false;
  }
  return true;
}

function getBucketInfo(
  isoDate: string,
  useWeekly: boolean
): { key: string; label: string; startDate: string; endDate: string } {
  if (!useWeekly) {
    const ym = isoDate.slice(0, 7);
    const [y, m] = ym.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return {
      key: ym,
      label: `${months[Number(m) - 1] ?? m} ${y}`,
      startDate: `${ym}-01`,
      endDate: `${ym}-31`,
    };
  }
  // ISO week Monday anchor in local calendar arithmetic
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dayOfWeek = dt.getDay();
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  const mon = new Date(y, m - 1, d + diffToMonday);
  const sun = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() + 6);
  const toIso = (x: Date) =>
    `${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, '0')}-${String(x.getDate()).padStart(2, '0')}`;
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const startIso = toIso(mon);
  return {
    key: startIso,
    label: `${String(mon.getDate()).padStart(2, '0')} ${months[mon.getMonth()]}`,
    startDate: startIso,
    endDate: toIso(sun),
  };
}

function daysBetween(startIso: string, endIso: string): number {
  const [y1, m1, d1] = startIso.split('-').map(Number);
  const [y2, m2, d2] = endIso.split('-').map(Number);
  const t1 = Date.UTC(y1, m1 - 1, d1);
  const t2 = Date.UTC(y2, m2 - 1, d2);
  return Math.max(1, Math.round((t2 - t1) / 86_400_000) + 1);
}

/**
 * Pure, deterministic Step 5 Marketing Profitability & Return-Adjusted Growth view.
 * Derives 100% of metrics from the active AnalyticsBundle + FilteredAnalyticsSlice.
 */
export function computeMarketingProfitabilityView(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): MarketingProfitabilityView {
  const { dateWindow } = bundle.filters;
  const reportingPeriod = `${dateWindow.startDate} → ${dateWindow.endDate}`;
  const m = bundle.marketing;

  // Eligible delivered orders in slice (identical rule to metrics.calculations.ts)
  const eligibleDeliveredIds = new Set<string>();
  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    if (ful && ful.shipmentStatus === 'Delivered' && ful.rtoStatus === 'None') {
      eligibleDeliveredIds.add(o.orderId);
    }
  }

  // Strictly scope returns & RTO lookups to slice.returns (respecting global date range)
  const sliceReturnByLineItem = new Map(slice.returns.map((r) => [r.lineItemId, r]));
  const sliceReturnsByOrder = new Map<string, typeof slice.returns>();
  const sliceRtoOrderIds = new Set<string>();
  const sliceCustReturnedOrderIds = new Set<string>();
  const orderRefundMap = new Map<string, number>();
  const orderRevLogMap = new Map<string, number>();

  for (const r of slice.returns) {
    const arr = sliceReturnsByOrder.get(r.orderId) ?? [];
    arr.push(r);
    sliceReturnsByOrder.set(r.orderId, arr);

    const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
    orderRevLogMap.set(r.orderId, (orderRevLogMap.get(r.orderId) ?? 0) + (rl?.totalReverseCost ?? 0));

    if (r.returnType === 'Customer-Initiated Return') {
      sliceCustReturnedOrderIds.add(r.orderId);
      orderRefundMap.set(r.orderId, (orderRefundMap.get(r.orderId) ?? 0) + r.refundAmount);
    } else {
      sliceRtoOrderIds.add(r.orderId);
    }
  }

  const lineItemsByOrder = new Map<string, typeof slice.lineItems>();
  for (const li of slice.lineItems) {
    const arr = lineItemsByOrder.get(li.orderId) ?? [];
    arr.push(li);
    lineItemsByOrder.set(li.orderId, arr);
  }

  // =========================================================================
  // 1. ATTRIBUTED ORDERS FINANCIAL BRIDGE & ATTRIBUTION 9-STATE AGGREGATION
  // =========================================================================
  let attrEligibleDeliveredOrders = 0;
  let attrCustReturnedOrders = 0;
  let attrDispatchedCodOrders = 0;
  let attrRtoOrders = 0;

  let attrGrossRevenue = 0;
  let attrUndeliveredExcluded = 0;
  let attrDeliveredNetRevenue = 0;
  let attrRefunds = 0;
  let attrCogsOnRetained = 0;
  let attrForwardFulfilment = 0;
  let attrPaymentCosts = 0;
  let attrReverseLogistics = 0;
  let attrInventoryWriteDown = 0;
  let attrBlockedCapitalMemo = 0;
  let attrMarketplaceRetainedRevenue = 0;

  const attrMap = new Map<
    AttributionClassification,
    {
      orders: number;
      grossRev: number;
      deliveredNetRev: number;
      refunds: number;
      retainedRev: number;
      eligibleDelivered: number;
      custReturned: number;
      dispatchedCod: number;
      rtoOrders: number;
      returnRecordCount: number;
      sampleOrderIds: string[];
      sampleReturnIds: string[];
    }
  >(
    ATTRIBUTION_ORDER.map((cls) => [
      cls,
      {
        orders: 0,
        grossRev: 0,
        deliveredNetRev: 0,
        refunds: 0,
        retainedRev: 0,
        eligibleDelivered: 0,
        custReturned: 0,
        dispatchedCod: 0,
        rtoOrders: 0,
        returnRecordCount: 0,
        sampleOrderIds: [],
        sampleReturnIds: [],
      },
    ])
  );

  // Per-campaign extra stats (complete vs partial UTM, reverse logistics, sample return IDs)
  const campExtraMap = new Map<
    string,
    {
      completeUtmOrders: number;
      reverseLogisticsCost: number;
      sampleReturnIds: string[];
    }
  >();

  // Per-creative extra stats (size/dim returns, RTO, refunds, reverse logistics, sample returns)
  const creativeExtraMap = new Map<
    string,
    {
      dispatchedCod: number;
      rtoOrders: number;
      sizeDimensionReturns: number;
      refunds: number;
      reverseLogisticsCost: number;
      sampleReturnIds: string[];
    }
  >();

  // Attribution quality over time buckets
  const useWeeklyBuckets = daysBetween(dateWindow.startDate, dateWindow.endDate) <= 105;
  const qualityBucketMap = new Map<
    string,
    {
      label: string;
      startDate: string;
      endDate: string;
      totalOrders: number;
      knownSourceOrders: number;
      paidUtmOrders: number;
      missingUtmOrders: number;
      partialUtmOrders: number;
      unresolvedOrders: number;
    }
  >();

  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    const lis = lineItemsByOrder.get(o.orderId) ?? [];
    const orderReturns = sliceReturnsByOrder.get(o.orderId) ?? [];
    const isDelivered = eligibleDeliveredIds.has(o.orderId);
    const isRto = sliceRtoOrderIds.has(o.orderId);
    const isCustReturned = isDelivered && sliceCustReturnedOrderIds.has(o.orderId);
    const isDispatchedCod = o.paymentMode === 'COD' && ful !== undefined && ful.dispatchDate !== null;

    const orderNet = slice.hasLineLevelFilter
      ? lis.reduce((s, l) => s + l.lineRevenue, 0)
      : o.netOrderValue;
    const orderShare =
      slice.hasLineLevelFilter && o.netOrderValue > 0 ? orderNet / o.netOrderValue : 1;
    const orderRefund = isDelivered ? (orderRefundMap.get(o.orderId) ?? 0) : 0;
    const orderRetained = isDelivered ? Math.max(0, orderNet - orderRefund) : 0;
    const orderRevLog = orderRevLogMap.get(o.orderId) ?? 0;

    // Attribution 9-state accumulation
    const cls: AttributionClassification = attr?.attributionClassification ?? 'Unknown / Unresolved';
    const clsAcc = attrMap.get(cls)!;
    clsAcc.orders += 1;
    clsAcc.grossRev += orderNet;
    if (isDelivered) {
      clsAcc.deliveredNetRev += orderNet;
      clsAcc.eligibleDelivered += 1;
      if (isCustReturned) clsAcc.custReturned += 1;
    }
    clsAcc.refunds += orderRefund;
    clsAcc.retainedRev += orderRetained;
    if (isDispatchedCod) {
      clsAcc.dispatchedCod += 1;
      if (isRto) clsAcc.rtoOrders += 1;
    }
    clsAcc.returnRecordCount += orderReturns.length;
    if (clsAcc.sampleOrderIds.length < 25) clsAcc.sampleOrderIds.push(o.orderId);
    for (const ret of orderReturns) {
      if (clsAcc.sampleReturnIds.length < 25) clsAcc.sampleReturnIds.push(ret.returnId);
    }

    // Quality over time bucket
    const bInfo = getBucketInfo(o.orderDate, useWeeklyBuckets);
    const qBucket = qualityBucketMap.get(bInfo.key) ?? {
      label: bInfo.label,
      startDate: bInfo.startDate,
      endDate: bInfo.endDate,
      totalOrders: 0,
      knownSourceOrders: 0,
      paidUtmOrders: 0,
      missingUtmOrders: 0,
      partialUtmOrders: 0,
      unresolvedOrders: 0,
    };
    qBucket.totalOrders += 1;
    if (cls !== 'Missing UTM' && cls !== 'Unknown / Unresolved') qBucket.knownSourceOrders += 1;
    if (cls === 'Paid Attributed' || cls === 'Assisted Paid' || cls === 'Partial UTM') {
      qBucket.paidUtmOrders += 1;
    }
    if (cls === 'Missing UTM') qBucket.missingUtmOrders += 1;
    if (cls === 'Partial UTM') qBucket.partialUtmOrders += 1;
    if (cls === 'Unknown / Unresolved') qBucket.unresolvedOrders += 1;
    qualityBucketMap.set(bInfo.key, qBucket);

    // Campaign-attributed financial bridge & campaign/creative extras
    const campId = attr?.campaignId ?? o.campaignId;
    if (campId && indexed.campaignById.has(campId)) {
      attrGrossRevenue += orderNet;
      if (isDelivered) {
        attrDeliveredNetRevenue += orderNet;
        attrEligibleDeliveredOrders += 1;
        if (isCustReturned) attrCustReturnedOrders += 1;
      } else {
        attrUndeliveredExcluded += orderNet;
      }
      attrRefunds += orderRefund;
      attrReverseLogistics += orderRevLog;

      if (o.channel === 'Amazon' || o.channel === 'Myntra') {
        attrMarketplaceRetainedRevenue += orderRetained;
      }

      if (o.orderStatus !== 'Cancelled') {
        attrPaymentCosts += Math.round(o.paymentFee * orderShare);
      }
      if (ful && ful.dispatchDate !== null) {
        attrForwardFulfilment += Math.round(ful.forwardShippingCost * orderShare);
      }
      if (isDispatchedCod) {
        attrDispatchedCodOrders += 1;
        if (isRto) attrRtoOrders += 1;
      }

      for (const li of lis) {
        const ret = sliceReturnByLineItem.get(li.lineItemId);
        if (ret && ret.returnType === 'Customer-Initiated Return') {
          if (isDelivered) {
            const retainedQty = Math.max(0, li.quantity - ret.returnedQuantity);
            attrCogsOnRetained += retainedQty * li.unitCogs;
          }
        } else if (isDelivered) {
          attrCogsOnRetained += li.quantity * li.unitCogs;
        }

        if (ret) {
          const qc = indexed.qcByReturnId.get(ret.returnId);
          const returnedCogs = ret.returnedQuantity * li.unitCogs;
          if (qc) {
            if (qc.qcGrade === 'Non-Resellable') attrInventoryWriteDown += returnedCogs;
            else if (qc.qcGrade === 'Grade B') attrInventoryWriteDown += Math.round(returnedCogs * 0.4);
          } else {
            attrBlockedCapitalMemo += returnedCogs;
          }
        }
      }

      const cEx = campExtraMap.get(campId) ?? {
        completeUtmOrders: 0,
        reverseLogisticsCost: 0,
        sampleReturnIds: [],
      };
      if (cls !== 'Partial UTM' && cls !== 'Missing UTM' && cls !== 'Unknown / Unresolved') {
        cEx.completeUtmOrders += 1;
      }
      cEx.reverseLogisticsCost += orderRevLog;
      for (const ret of orderReturns) {
        if (cEx.sampleReturnIds.length < 25) cEx.sampleReturnIds.push(ret.returnId);
      }
      campExtraMap.set(campId, cEx);
    }

    if (attr?.creativeId && indexed.creativeById.has(attr.creativeId)) {
      const crEx = creativeExtraMap.get(attr.creativeId) ?? {
        dispatchedCod: 0,
        rtoOrders: 0,
        sizeDimensionReturns: 0,
        refunds: 0,
        reverseLogisticsCost: 0,
        sampleReturnIds: [],
      };
      if (isDispatchedCod) {
        crEx.dispatchedCod += 1;
        if (isRto) crEx.rtoOrders += 1;
      }
      if (
        isDelivered &&
        orderReturns.some(
          (r) =>
            r.returnType === 'Customer-Initiated Return' &&
            r.returnReasonCategory === 'Size & Dimensions'
        )
      ) {
        crEx.sizeDimensionReturns += 1;
      }
      crEx.refunds += orderRefund;
      crEx.reverseLogisticsCost += orderRevLog;
      for (const ret of orderReturns) {
        if (crEx.sampleReturnIds.length < 25) crEx.sampleReturnIds.push(ret.returnId);
      }
      creativeExtraMap.set(attr.creativeId, crEx);
    }
  }

  const attributedCustomerReturnRate = safePercent(
    attrCustReturnedOrders,
    attrEligibleDeliveredOrders,
    1
  );
  const attributedCodRtoRate = safePercent(attrRtoOrders, attrDispatchedCodOrders, 1);

  const attributedRetainedRevenue = m.attributedRetainedRevenue;
  const modelledContributionBeforeMarketing =
    attributedRetainedRevenue -
    attrCogsOnRetained -
    attrForwardFulfilment -
    attrPaymentCosts -
    attrReverseLogistics -
    attrInventoryWriteDown;
  const modelledContributionAfterMarketing =
    modelledContributionBeforeMarketing - m.totalAlignedSpend;

  const pctOfAttrRet = (val: number): number | null =>
    attributedRetainedRevenue > 0
      ? Number(((val / attributedRetainedRevenue) * 100).toFixed(1))
      : null;

  const efficiencyVsProfitBridge: AttributedProfitabilityBridge = {
    attributedOrderCount: m.attributedOrderCount,
    attributedGrossRevenue: m.attributedGrossRevenue,
    undeliveredExcludedRevenue: attrUndeliveredExcluded,
    attributedDeliveredNetRevenue: attrDeliveredNetRevenue,
    attributedRefunds: attrRefunds,
    attributedRetainedRevenue,
    alignedMarketingSpend: m.totalAlignedSpend,
    rawMarketingSpendCompanyScale: m.rawTotalSpendCompanyScale,
    grossRoas: m.revenuePerAdRupee,
    returnAdjustedRoas: m.returnAdjustedRoas,
    cogsOnRetainedUnits: attrCogsOnRetained,
    forwardFulfilmentCosts: attrForwardFulfilment,
    paymentCosts: attrPaymentCosts,
    reverseLogisticsCosts: attrReverseLogistics,
    returnedInventoryWriteDown: attrInventoryWriteDown,
    blockedInventoryCapitalMemo: attrBlockedCapitalMemo,
    modelledContributionBeforeMarketing,
    modelledContributionAfterMarketing,
    modelledContributionAfterMarketingPct: safePercent(
      modelledContributionAfterMarketing,
      attributedRetainedRevenue,
      1
    ),
    marketplaceAttributedRetainedRevenue: attrMarketplaceRetainedRevenue,
    steps: [
      {
        id: 'attr-gross',
        label: 'Attributed Gross Order Revenue (All Campaign-Attributed Orders)',
        amount: m.attributedGrossRevenue,
        kind: 'base',
        pctOfAttributedRetained: pctOfAttrRet(m.attributedGrossRevenue),
        classification: 'synthetic',
        note: `Gross ROAS numerator (${m.revenuePerAdRupee.formatted} ÷ ${formatInrCompact(m.totalAlignedSpend)} aligned spend). Includes Cancelled, RTO & In-Transit orders.`,
      },
      {
        id: 'attr-undelivered',
        label: 'Less: Undelivered Attributed Orders (Cancelled, COD RTO, In-Transit)',
        amount: -attrUndeliveredExcluded,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-attrUndeliveredExcluded),
        classification: 'synthetic',
        note: 'Removed before recognised delivered revenue; never collected on COD RTO or pre-dispatch cancellations.',
      },
      {
        id: 'attr-refunds',
        label: 'Less: Customer Refunds on Attributed Delivered Orders',
        amount: -attrRefunds,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-attrRefunds),
        classification: 'synthetic',
        note: 'Cash refunds issued on Customer-Initiated Returns linked to attributed orders within active window.',
      },
      {
        id: 'attr-retained',
        label: 'Attributed Retained Revenue (Return-Adjusted ROAS Numerator)',
        amount: attributedRetainedRevenue,
        kind: 'subtotal',
        pctOfAttributedRetained: attributedRetainedRevenue > 0 ? 100 : null,
        classification: 'modelled',
        note: `Return-Adjusted ROAS = ${m.returnAdjustedRoas.formatted} (${formatInrCompact(attributedRetainedRevenue)} ÷ ${formatInrCompact(m.totalAlignedSpend)}). Revenue efficiency ONLY — NOT profit.`,
      },
      {
        id: 'attr-cogs',
        label: 'Less: COGS on Retained Attributed Units (Excluded from ROAS)',
        amount: -attrCogsOnRetained,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-attrCogsOnRetained),
        classification: 'synthetic',
        note: 'Historical OrderLineItem.unitCogs × retained quantity (FIN-ASSUMP-06). Returned units excluded here to prevent double-counting.',
      },
      {
        id: 'attr-fwd',
        label: 'Less: Forward Fulfilment Carrier Freight (Excluded from ROAS)',
        amount: -attrForwardFulfilment,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-attrForwardFulfilment),
        classification: 'synthetic',
        note: 'Actual dispatched carrier freight on attributed orders including lost RTO forward freight (FIN-ASSUMP-04).',
      },
      {
        id: 'attr-pay',
        label: 'Less: Payment Gateway MDR & COD Fees (Excluded from ROAS)',
        amount: -attrPaymentCosts,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-attrPaymentCosts),
        classification: 'synthetic',
        note: 'Settled gateway & COD remittance fees on non-cancelled attributed orders (FIN-ASSUMP-02).',
      },
      {
        id: 'attr-revlog',
        label: 'Less: Reverse Logistics Cost on Attributed Returns & RTO (Excluded from ROAS)',
        amount: -attrReverseLogistics,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-attrReverseLogistics),
        classification: 'synthetic',
        note: 'Pickup, reverse transit, and warehouse QC handling across attributed Customer Returns & COD RTO.',
      },
      {
        id: 'attr-writedown',
        label: 'Less: Returned Inventory Write-Down (Grade B 40% + Non-Resellable 100%)',
        amount: -attrInventoryWriteDown,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-attrInventoryWriteDown),
        classification: 'estimated',
        note: `Grade A = ₹0 write-down; uninspected returns (${formatInrCompact(attrBlockedCapitalMemo)}) held as memo blocked capital, not written off (FIN-ASSUMP-03).`,
      },
      {
        id: 'attr-adspend',
        label: 'Less: Sample-Aligned Marketing Spend (FIN-ASSUMP-01)',
        amount: -m.totalAlignedSpend,
        kind: 'deduction',
        pctOfAttributedRetained: pctOfAttrRet(-m.totalAlignedSpend),
        classification: 'estimated',
        note: `Company-scale spend ${formatInrCompact(m.rawTotalSpendCompanyScale)} × ${indexed.sampleScaleFactor.toFixed(6)} sample scale factor. Counted exactly once.`,
      },
      {
        id: 'attr-cam',
        label: 'Modelled Attributed Contribution After Marketing (Pre-Commission / Pre-GST)',
        amount: modelledContributionAfterMarketing,
        kind: 'total',
        pctOfAttributedRetained: pctOfAttrRet(modelledContributionAfterMarketing),
        classification: 'modelled',
        note: 'Unit-variable contribution on attributed orders before unmodelled marketplace commissions, GST, and fixed overheads.',
      },
      {
        id: 'attr-excluded-comm',
        label: 'Excluded Layer: Marketplace Commissions (Amazon / Myntra), GST & Fixed Overheads',
        amount: null,
        kind: 'excluded',
        pctOfAttributedRetained: null,
        classification: 'estimated',
        note: 'Not present in v2.1.0 records and intentionally excluded rather than fabricated (FIN-ASSUMP-07). Testable in Sensitivity panel below.',
      },
    ],
    excludedCostItems: [
      {
        id: 'excl-comm',
        label: 'Amazon & Myntra Referral / Marketplace Commissions',
        treatment: 'Excluded from baseline (₹0); testable via Sensitivity slider',
        assumptionRef: 'FIN-ASSUMP-07',
      },
      {
        id: 'excl-gst',
        label: 'Net GST Output / Input Credit Liability',
        treatment: 'Excluded from baseline (not modelled in v2.1.0 synthetic ledger)',
        assumptionRef: 'FIN-ASSUMP-07',
      },
      {
        id: 'excl-fixed',
        label: 'Warehouse Rent, Salaries, Agency Retainers & Fixed Overheads',
        treatment: 'Excluded from variable contribution bridge (below-the-line fixed cost)',
        assumptionRef: 'FIN-ASSUMP-07',
      },
    ],
  };

  // =========================================================================
  // 2. 10 GOVERNED MARKETING OVERVIEW KPIs
  // =========================================================================
  const totalOrders = slice.orders.length;
  const kpis: GovernedMarketingKpi[] = [
    {
      id: 'total-aligned-spend',
      label: 'Total Aligned Marketing Spend',
      value: formatInrCompact(m.totalAlignedSpend),
      unitHint: 'FIN-ASSUMP-01',
      comparisonHint: `Company-scale: ${formatInrCompact(m.rawTotalSpendCompanyScale)}`,
      footnote: 'Time-prorated & sample-aligned · Counted once',
      numerator: `${formatInrExact(m.totalAlignedSpend)} sample-aligned (${formatInrExact(m.rawTotalSpendCompanyScale)} company-scale)`,
      denominator: `Scale ratio ${indexed.sampleScaleFactor.toFixed(6)}× (₹2.915 Cr dataset ÷ ₹38 Cr discovery revenue)`,
      formula: 'SUM(Campaign.spend × windowOverlapRatio × sampleScaleFactor)',
      grain: 'Campaign-Window Grain (deduplicated per campaign)',
      reportingPeriod,
      inclusionRules: 'All campaigns overlapping the active date window and matching active Platform / Channel / Campaign filters.',
      exclusions: 'Excludes agency retainers & production fees not logged in Campaign.spend; never double-counts spend across creatives.',
      confidence: 'Medium',
      evidentialClassification: 'estimated',
      tone: 'indigo',
      iconName: 'IndianRupee',
    },
    {
      id: 'attributed-gross-revenue',
      label: 'Attributed Gross Revenue',
      value: formatInrCompact(m.attributedGrossRevenue),
      unitHint: 'Pre-Return',
      comparisonHint: `${m.attributedOrderCount.toLocaleString('en-IN')} campaign-attributed orders`,
      footnote: 'Includes Cancelled, RTO & returned value',
      numerator: `${formatInrExact(m.attributedGrossRevenue)} net order value on attributed orders`,
      denominator: `${m.attributedOrderCount.toLocaleString('en-IN')} orders linked to a valid campaignId`,
      formula: 'SUM(Order.netOrderValue [or filtered lineRevenue]) WHERE resolvedCampaignId IS NOT NULL',
      grain: 'Order Grain (Line-Item pro-rata when product/colour filter active)',
      reportingPeriod,
      inclusionRules: 'Includes Paid Attributed, Assisted Paid, Partial UTM (campaignId retained), and Marketplace-Originated campaign orders.',
      exclusions: 'Excludes Organic, Direct, Corporate, Missing UTM, and Unknown / Unresolved orders without a campaignId.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'neutral',
      iconName: 'Layers',
    },
    {
      id: 'attributed-retained-revenue',
      label: 'Attributed Retained Revenue',
      value: formatInrCompact(m.attributedRetainedRevenue),
      unitHint: 'Post-Refund',
      comparisonHint: `After ${formatInrCompact(attrRefunds)} refunds & ${formatInrCompact(attrUndeliveredExcluded)} undelivered`,
      footnote: `${attrEligibleDeliveredOrders.toLocaleString('en-IN')} eligible delivered attributed orders`,
      numerator: `${formatInrExact(attrDeliveredNetRevenue)} delivered net − ${formatInrExact(attrRefunds)} refunds`,
      denominator: `${formatInrExact(m.attributedGrossRevenue)} attributed gross revenue`,
      formula: 'SUM(Delivered Attributed Order Net Revenue) − SUM(Customer Refunds on Attributed Orders)',
      grain: 'Order / Line-Item Reconciled Grain',
      reportingPeriod,
      inclusionRules: 'Eligible delivered campaign-attributed orders net of in-window customer-initiated cash refunds.',
      exclusions: 'Excludes Cancelled, COD RTO, and In-Transit revenue; never subtracts COGS or logistics fees here.',
      confidence: 'High',
      evidentialClassification: 'modelled',
      tone: 'teal',
      iconName: 'TrendingUp',
    },
    {
      id: 'return-adjusted-roas',
      label: 'Return-Adjusted ROAS',
      value: m.returnAdjustedRoas.formatted,
      unitHint: 'Efficiency Only',
      comparisonHint: `vs. Gross ROAS ${m.revenuePerAdRupee.formatted} (Not Profit)`,
      footnote: 'Retained Revenue ÷ Aligned Spend · Excl. COGS',
      numerator: `${formatInrExact(m.attributedRetainedRevenue)} attributed retained revenue`,
      denominator: `${formatInrExact(m.totalAlignedSpend)} sample-aligned advertising spend`,
      formula: 'Attributed Retained Revenue (Post-Refund) ÷ Sample-Aligned Marketing Spend',
      grain: 'Portfolio / Campaign Efficiency Ratio',
      reportingPeriod,
      inclusionRules: 'Uses post-refund retained revenue on attributed orders divided by sample-aligned ad spend.',
      exclusions: 'NOT profit or contribution margin — excludes COGS, forward freight, reverse logistics, payment fees, commissions, GST & fixed overheads.',
      confidence: 'Medium',
      evidentialClassification: 'modelled',
      tone: 'teal',
      iconName: 'Target',
    },
    {
      id: 'gross-roas',
      label: 'Gross ROAS (Pre-Return)',
      value: m.revenuePerAdRupee.formatted,
      unitHint: 'Gross / Spend',
      comparisonHint: `Compression to Ret.-Adj.: ${
        m.revenuePerAdRupee.value && m.returnAdjustedRoas.value !== null
          ? `−${(((m.revenuePerAdRupee.value - m.returnAdjustedRoas.value) / m.revenuePerAdRupee.value) * 100).toFixed(1)}%`
          : 'N/A'
      }`,
      footnote: 'Comparable to platform-reported pre-return view',
      numerator: `${formatInrExact(m.attributedGrossRevenue)} attributed gross revenue`,
      denominator: `${formatInrExact(m.totalAlignedSpend)} sample-aligned advertising spend`,
      formula: 'Attributed Gross Revenue ÷ Sample-Aligned Marketing Spend',
      grain: 'Portfolio / Campaign Efficiency Ratio',
      reportingPeriod,
      inclusionRules: 'All campaign-attributed orders before removing cancellations, COD RTO, and post-delivery refunds.',
      exclusions: 'Internally computed from synthetic ledger (not live Meta 7d-click/1d-view API); ignores return erosion and unit costs.',
      confidence: 'Medium',
      evidentialClassification: 'modelled',
      tone: 'indigo',
      iconName: 'Percent',
    },
    {
      id: 'attribution-coverage',
      label: 'Attribution Coverage (Observed)',
      value: m.attributionCoveragePct.formatted,
      unitHint: 'Transcript ~40%',
      comparisonHint: `Paid UTM: ${m.paidAttributionCoveragePct.formatted} · Discovery Shopify baseline: ~40%`,
      footnote: 'Known source orders · Excl. Missing & Unresolved',
      numerator: `${m.attributionCoveragePct.numerator.toLocaleString('en-IN')} orders with known source (7 governed states)`,
      denominator: `${m.attributionCoveragePct.denominator.toLocaleString('en-IN')} total orders in active window`,
      formula: '(Total Orders − Missing UTM − Unknown/Unresolved) ÷ Total Orders × 100',
      grain: 'Order Grain (9 Canonical Attribution States)',
      reportingPeriod,
      inclusionRules: 'Paid Attributed, Assisted Paid, Partial UTM, Marketplace-Originated, Organic, Direct, Corporate.',
      exclusions: 'Missing UTM and Unknown/Unresolved are NEVER folded into Organic. Not directly comparable to transcript ~40% Shopify UTM/source metric.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'indigo',
      iconName: 'CheckCircle2',
    },
    {
      id: 'missing-utm-orders',
      label: 'Missing UTM Orders',
      value: m.missingUtmOrders.toLocaleString('en-IN'),
      unitHint: safePercent(m.missingUtmOrders, totalOrders, 1).formatted,
      comparisonHint: `Retained Rev: ${formatInrCompact(attrMap.get('Missing UTM')?.retainedRev ?? 0)}`,
      footnote: 'Tracked explicitly · Never merged into Organic',
      numerator: `${m.missingUtmOrders.toLocaleString('en-IN')} orders classified as Missing UTM`,
      denominator: `${totalOrders.toLocaleString('en-IN')} total orders in active window`,
      formula: 'COUNT(Orders WHERE attributionClassification = "Missing UTM")',
      grain: 'Order Grain',
      reportingPeriod,
      inclusionRules: 'Orders whose Attribution record carries trackingCoverageStatus = "Missing UTM".',
      exclusions: 'Strictly separated from Organic, Direct, and Partial UTM (which retains campaignId).',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'amber',
      iconName: 'ShieldAlert',
    },
    {
      id: 'unresolved-attribution-orders',
      label: 'Unresolved Attribution Orders',
      value: m.unresolvedOrders.toLocaleString('en-IN'),
      unitHint: safePercent(m.unresolvedOrders, totalOrders, 1).formatted,
      comparisonHint: `Retained Rev: ${formatInrCompact(attrMap.get('Unknown / Unresolved')?.retainedRev ?? 0)}`,
      footnote: 'Unknown / Unresolved · Requires tracking audit',
      numerator: `${m.unresolvedOrders.toLocaleString('en-IN')} orders classified as Unknown / Unresolved`,
      denominator: `${totalOrders.toLocaleString('en-IN')} total orders in active window`,
      formula: 'COUNT(Orders WHERE attributionClassification = "Unknown / Unresolved" OR attribution IS NULL)',
      grain: 'Order Grain',
      reportingPeriod,
      inclusionRules: 'Orders with unresolved attribution touchpoints or missing attribution metadata.',
      exclusions: 'Never reclassified as Direct or Organic to artificially inflate attribution coverage.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'crimson',
      iconName: 'ShieldAlert',
    },
    {
      id: 'attributed-customer-return-rate',
      label: 'Attributed Customer Return Rate',
      value: attributedCustomerReturnRate.formatted,
      unitHint: 'Excl. COD RTO',
      comparisonHint: `${attrCustReturnedOrders.toLocaleString('en-IN')} / ${attrEligibleDeliveredOrders.toLocaleString('en-IN')} delivered attr. orders`,
      footnote: 'Customer-Initiated only · Reconciles to Step 4',
      numerator: `${attrCustReturnedOrders.toLocaleString('en-IN')} distinct campaign-attributed orders with ≥1 customer return`,
      denominator: `${attrEligibleDeliveredOrders.toLocaleString('en-IN')} eligible delivered campaign-attributed orders`,
      formula: '(Attributed Customer-Returned Orders ÷ Attributed Eligible Delivered Orders) × 100',
      grain: 'Distinct Order Grain (Scoped to Active Window)',
      reportingPeriod,
      inclusionRules: 'Eligible delivered orders with a valid campaignId and ≥1 in-window Customer-Initiated Return.',
      exclusions: 'Strictly excludes Courier RTO, Cancelled, In-Transit, and returns initiated outside the active reporting window.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'crimson',
      iconName: 'RotateCcw',
    },
    {
      id: 'attributed-cod-rto-rate',
      label: 'Attributed COD RTO Rate',
      value: attributedCodRtoRate.formatted,
      unitHint: 'Dispatched COD',
      comparisonHint: `${attrRtoOrders.toLocaleString('en-IN')} / ${attrDispatchedCodOrders.toLocaleString('en-IN')} dispatched attr. COD`,
      footnote: 'Operational pre-handover · Separate from returns',
      numerator: `${attrRtoOrders.toLocaleString('en-IN')} distinct campaign-attributed COD RTO orders in window`,
      denominator: `${attrDispatchedCodOrders.toLocaleString('en-IN')} dispatched COD campaign-attributed orders`,
      formula: '(Attributed COD RTO Orders ÷ Attributed Dispatched COD Orders) × 100',
      grain: 'Dispatched COD Shipment Grain',
      reportingPeriod,
      inclusionRules: 'Dispatched COD orders with a valid campaignId and an in-window Courier RTO record.',
      exclusions: 'Never blended with Customer-Initiated Returns; excludes Prepaid orders and pre-dispatch cancellations.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'amber',
      iconName: 'Truck',
    },
  ];

  // =========================================================================
  // 3. DISCOVERY TRANSCRIPT BENCHMARKS (Transcript vs. Synthetic Separated)
  // =========================================================================
  const discoveryBenchmarks: DiscoveryTranscriptBenchmark[] = [
    {
      id: 'BM-01',
      topic: 'Monthly Marketing Spend & Channel Mix',
      transcriptFact: '~₹45–48L/mo total (Meta ~₹28L, Google ~₹9–10L, Amazon Ads ~₹6L)',
      prototypeObserved: `${formatInrCompact(m.rawTotalSpendCompanyScale)} company-scale in window (${formatInrCompact(m.totalAlignedSpend)} sample-aligned via FIN-ASSUMP-01)`,
      evidentialStatus: 'Transcript Fact',
      comparabilityNote: 'Prototype scales 15 synthetic campaigns (incl. Myntra PLA & Creator Partnerships) to the 5,000-order cohort.',
    },
    {
      id: 'BM-02',
      topic: 'Historical ROAS Operating Decision Rules',
      transcriptFact: 'Scale above 3.0× platform-reported ROAS; consider killing below 1.8× for a week (Meta Advantage+, 7d click / 1d view, no refund feedback)',
      prototypeObserved: `Portfolio Gross ROAS ${m.revenuePerAdRupee.formatted} vs. Return-Adjusted ROAS ${m.returnAdjustedRoas.formatted}`,
      evidentialStatus: 'Operating Rule (Transcript)',
      comparabilityNote: 'Transcript operating rule is evaluated for audit only — NEVER an automatic scaling recommendation when returns or tracking gaps exist.',
    },
    {
      id: 'BM-03',
      topic: 'UTM & Source Attribution Coverage',
      transcriptFact: 'Approx. 40% Shopify UTM/source coverage reported in discovery call',
      prototypeObserved: `Overall known source: ${m.attributionCoveragePct.formatted} · Paid UTM (Paid + Assisted + Partial): ${m.paidAttributionCoveragePct.formatted}`,
      evidentialStatus: 'Transcript Fact',
      comparabilityNote: 'Displayed separately and never overwritten; Shopify UTM coverage and multi-channel 9-state order classification have different denominators.',
    },
    {
      id: 'BM-04',
      topic: 'Creative Spec & Colour Hypotheses',
      transcriptFact: 'Agency 16" claims vs. 15.6" spec; Riya video laptop-size concern; Dusty Rose & Sage Green colour expectation gap',
      prototypeObserved: '4 discovery-inspired synthetic creatives (CRV-001..004) + Myntra/Amazon listing discrepancies tracked in Tab 5',
      evidentialStatus: 'Stakeholder Hypothesis',
      comparabilityNote: 'Treated as verifiable investigation signals, never proven causation; Riya laptop size is not assumed without source evidence.',
    },
  ];

  // =========================================================================
  // 4. ATTRIBUTION INTELLIGENCE (9-STATE TABLE + QUALITY OVER TIME)
  // =========================================================================
  const classifications: AttributionClassificationDetailRow[] = ATTRIBUTION_ORDER.map((cls) => {
    const e = attrMap.get(cls)!;
    return {
      classification: cls,
      orders: e.orders,
      orderSharePct: safePercent(e.orders, totalOrders, 1).value,
      grossRevenue: e.grossRev,
      deliveredNetRevenue: e.deliveredNetRev,
      refunds: e.refunds,
      retainedRevenue: e.retainedRev,
      eligibleDeliveredOrders: e.eligibleDelivered,
      customerReturnedOrders: e.custReturned,
      customerReturnRate: safePercent(e.custReturned, e.eligibleDelivered, 1),
      dispatchedCodOrders: e.dispatchedCod,
      rtoOrders: e.rtoOrders,
      rtoRate: safePercent(e.rtoOrders, e.dispatchedCod, 1),
      returnRecordCount: e.returnRecordCount,
      trackingCategory: classifyTrackingGroup(cls),
      sampleOrderIds: e.sampleOrderIds,
      sampleReturnIds: e.sampleReturnIds,
    };
  });

  const coverageGovernance: AttributionCoverageGovernance = {
    discoveryBaselinePct: 40,
    discoveryBaselineLabel: '~40% Shopify UTM/source coverage',
    discoveryBaselineSource: 'Breltz × Hawky.ai Discovery Transcript (transcript-reported baseline)',
    prototypeOverallCoverage: m.attributionCoveragePct,
    prototypePaidUtmCoverage: m.paidAttributionCoveragePct,
    missingUtmOrders: m.missingUtmOrders,
    partialUtmOrders: m.partialUtmOrders,
    unresolvedOrders: m.unresolvedOrders,
    totalOrders,
    comparabilityWarning:
      'Discovery baseline (~40% Shopify UTM/source coverage) and Prototype observed coverage are displayed separately and are NOT directly comparable unless channel scope (Website-only vs. All Channels) and classification rules match. Missing UTM and Unknown / Unresolved orders are never reclassified as Organic.',
  };

  const qualityOverTime: AttributionQualityPoint[] = [...qualityBucketMap.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([bucketKey, b]) => ({
      bucketKey,
      label: b.label,
      startDate: b.startDate,
      endDate: b.endDate,
      totalOrders: b.totalOrders,
      knownSourceOrders: b.knownSourceOrders,
      paidUtmOrders: b.paidUtmOrders,
      missingUtmOrders: b.missingUtmOrders,
      partialUtmOrders: b.partialUtmOrders,
      unresolvedOrders: b.unresolvedOrders,
      knownSourcePct: safePercent(b.knownSourceOrders, b.totalOrders, 1).value,
      paidUtmPct: safePercent(b.paidUtmOrders, b.totalOrders, 1).value,
      missingUtmPct: safePercent(b.missingUtmOrders, b.totalOrders, 1).value,
      partialUtmPct: safePercent(b.partialUtmOrders, b.totalOrders, 1).value,
      unresolvedPct: safePercent(b.unresolvedOrders, b.totalOrders, 1).value,
    }));

  // =========================================================================
  // 5. CAMPAIGN PROFITABILITY (WITH HISTORICAL RULE VS. INVESTIGATION AUDIT)
  // =========================================================================
  const campaigns: CampaignInvestigationRow[] = m.byCampaign.map((c) => {
    const rawCamp = indexed.campaignById.get(c.campaignId);
    const extra = campExtraMap.get(c.campaignId);
    const campCreatives = indexed.creativesByCampaignId.get(c.campaignId) ?? [];

    const creativeLinkedOrders = Math.max(0, c.attributedOrders - c.ordersMissingCreativeId);
    const creativeLinkageCoveragePct = safePercent(creativeLinkedOrders, c.attributedOrders, 1);
    const attributionCoveragePct = safePercent(
      extra?.completeUtmOrders ?? 0,
      c.attributedOrders,
      1
    );

    const grossVal = c.revenuePerAdRupee.value;
    const retVal = c.returnAdjustedRoas.value;
    const roasCompressionPct =
      grossVal !== null && grossVal > 0 && retVal !== null
        ? Number((((grossVal - retVal) / grossVal) * 100).toFixed(1))
        : null;

    let historicalRuleCategory: HistoricalRuleCategory = 'Insufficient Spend / Data';
    if (grossVal !== null && c.alignedSpend > 0) {
      if (grossVal > 3.0) historicalRuleCategory = 'Historically Scale (>3.0× Gross)';
      else if (grossVal < 1.8) historicalRuleCategory = 'Historically Stop/Review (<1.8× Gross)';
      else historicalRuleCategory = 'Historically Hold (1.8×–3.0× Gross)';
    }

    const highReturnRisk = (c.returnRate.value ?? 0) >= 22 || (c.rtoRate.value ?? 0) >= 20;
    const weakCreativeLinkage = (creativeLinkageCoveragePct.value ?? 100) < 75;
    const highCompression = (roasCompressionPct ?? 0) >= 28;

    let investigationFlag: CampaignInvestigationFlag = 'Balanced Efficiency Signal';
    let investigationNote =
      'Gross and return-adjusted efficiency are directionally aligned; verify unit contribution before any spend change.';

    if (
      grossVal !== null &&
      grossVal > 3.0 &&
      (highReturnRisk || weakCreativeLinkage || highCompression || c.hasSpecMismatchCreative || (retVal ?? 0) < 2.3)
    ) {
      investigationFlag = 'Do Not Auto-Scale — Investigate Returns / Tracking';
      const reasons: string[] = [];
      if (c.hasSpecMismatchCreative) reasons.push('16" spec-claim mismatch creative');
      if (highReturnRisk) reasons.push(`elevated return/RTO (${c.returnRate.formatted} ret / ${c.rtoRate.formatted} RTO)`);
      if (highCompression) reasons.push(`${roasCompressionPct}% ROAS erosion post-returns`);
      if (weakCreativeLinkage) reasons.push(`creative linkage ${creativeLinkageCoveragePct.formatted}`);
      investigationNote = `Crosses historical >3.0× Gross ROAS threshold (${c.revenuePerAdRupee.formatted}) but Return-Adjusted ROAS drops to ${c.returnAdjustedRoas.formatted} due to ${reasons.join('; ')}. Do NOT auto-scale.`;
    } else if (grossVal !== null && grossVal < 1.8) {
      investigationFlag = 'Low Gross Efficiency — Review Retained Economics';
      investigationNote = `Below historical 1.8× Gross ROAS rule (${c.revenuePerAdRupee.formatted} Gross / ${c.returnAdjustedRoas.formatted} Ret.-Adj.). Audit UTM loss (${c.ordersMissingCreativeId} orders missing creativeId) and return drag before cutting spend.`;
    } else if (c.lowVolumeCaution || weakCreativeLinkage || c.hasSpecMismatchCreative) {
      investigationFlag = 'Monitor Tracking / Low Volume';
      investigationNote = c.hasSpecMismatchCreative
        ? 'Contains flagged 16" laptop claim creative; audit claim accuracy alongside return rates.'
        : c.lowVolumeCaution
          ? `Low delivered volume (n = ${c.eligibleDeliveredOrders}); insufficient evidence for spend reallocation.`
          : `Partial UTM / missing creativeId (${c.ordersMissingCreativeId} orders) limits creative-level attribution confidence.`;
    }

    let confidence: ConfidenceLevel = 'High';
    if (c.eligibleDeliveredOrders < 20 || (creativeLinkageCoveragePct.value ?? 0) < 60) {
      confidence = 'Low';
    } else if (c.eligibleDeliveredOrders < 50 || (creativeLinkageCoveragePct.value ?? 0) < 85) {
      confidence = 'Medium';
    }

    return {
      campaignId: c.campaignId,
      campaignName: c.campaignName,
      platform: c.platform,
      objective: rawCamp?.objective ?? 'Conversions',
      campaignType: c.campaignType,
      status: c.status,
      startDate: rawCamp?.startDate ?? dateWindow.startDate,
      endDate: rawCamp?.endDate ?? dateWindow.endDate,
      reportingPeriod,
      rawSpendCompanyScale: c.rawSpendCompanyScale,
      alignedSpend: c.alignedSpend,
      attributedOrders: c.attributedOrders,
      ordersMissingCreativeId: c.ordersMissingCreativeId,
      attributedGrossRevenue: c.attributedGrossRevenue,
      attributedRetainedRevenue: c.attributedRetainedRevenue,
      refundExposure: c.refunds,
      reverseLogisticsCost: extra?.reverseLogisticsCost ?? 0,
      grossRoas: c.revenuePerAdRupee,
      returnAdjustedRoas: c.returnAdjustedRoas,
      roasCompressionPct,
      eligibleDeliveredOrders: c.eligibleDeliveredOrders,
      returnedOrders: c.returnedOrders,
      customerReturnRate: c.returnRate,
      dispatchedCodOrders: c.dispatchedCodOrders,
      rtoOrders: c.rtoOrders,
      rtoRate: c.rtoRate,
      attributionCoveragePct,
      creativeLinkageCoveragePct,
      confidence,
      historicalRuleCategory,
      investigationFlag,
      investigationNote,
      hasSpecMismatchCreative: c.hasSpecMismatchCreative,
      lowVolumeCaution: c.lowVolumeCaution,
      creativeCount: campCreatives.length,
      sampleOrderIds: c.sampleOrderIds,
      sampleReturnIds: extra?.sampleReturnIds ?? [],
    };
  });

  const campaignByIdRow = new Map(campaigns.map((c) => [c.campaignId, c]));

  // =========================================================================
  // 6. CREATIVE & CREATOR PERFORMANCE (SEPARATED, NON-CAUSAL SIGNALS)
  // =========================================================================
  const creatives: CreativeInvestigationRow[] = m.byCreative.map((cr) => {
    const rawCr = indexed.creativeById.get(cr.creativeId);
    const extra = creativeExtraMap.get(cr.creativeId);
    const parentCamp = campaignByIdRow.get(cr.campaignId);
    const parentLinkage = parentCamp?.creativeLinkageCoveragePct ?? safePercent(0, 0, 1);

    const rtoOrders = extra?.rtoOrders ?? 0;
    const dispatchedCod = extra?.dispatchedCod ?? 0;
    const rtoRate = safePercent(rtoOrders, dispatchedCod, 1);
    const sizeDimReturns = extra?.sizeDimensionReturns ?? 0;
    const refunds = extra?.refunds ?? 0;
    const revLog = extra?.reverseLogisticsCost ?? 0;
    const grossRoas = safeRatio(cr.attributedGrossRevenue, cr.allocatedAlignedSpend, 2, '×');

    let evidenceSignalLabel: NonCausalSignalLabel = 'Observed Association';
    let signalNote =
      'Directional creative association within active slice; does not establish individual-order causation.';

    if (cr.eligibleDeliveredOrders < 15) {
      evidenceSignalLabel = 'Insufficient Evidence';
      signalNote = `Small sample size (n = ${cr.eligibleDeliveredOrders} delivered orders). Do not draw causal conclusions or pause/scale on sparse volume.`;
    } else if (cr.hasClaimMismatch) {
      evidenceSignalLabel = 'Investigation Signal';
      signalNote = `Advertised claim (${cr.advertisedLaptopClaim}) conflicts with official SKU spec (${cr.officialLaptopSpec}); observed ${cr.laptopFitReturnCount} Laptop Fit returns — requires claim alignment & controlled review.`;
    } else if (
      (cr.returnRate.value ?? 0) >= 26 ||
      cr.colourMismatchReturnCount >= 3 ||
      cr.laptopFitReturnCount >= 3
    ) {
      evidenceSignalLabel = 'Hypothesis Requiring Validation';
      signalNote = `Elevated observed return signal (${cr.returnRate.formatted}; Fit: ${cr.laptopFitReturnCount}, Colour: ${cr.colourMismatchReturnCount}, Size: ${sizeDimReturns}). Requires creative audit rather than assuming creator fault.`;
    }

    return {
      creativeId: cr.creativeId,
      creativeName: cr.creativeName,
      creatorName: cr.creatorName,
      productionSourceType: isExternalCreator(cr.creatorName)
        ? 'External Creator'
        : 'In-House / Agency / Catalog',
      platform: cr.platform,
      campaignId: cr.campaignId,
      campaignName: cr.campaignName,
      creativeFormat: cr.creativeFormat,
      contentVersion: rawCr?.contentVersion ?? '—',
      status: cr.status,
      isDiscoveryInspiredExample: rawCr?.isDiscoveryInspiredExample ?? false,
      productId: cr.productId,
      productName: cr.productName,
      promotedColour: cr.promotedColour,
      officialLaptopSpec: cr.officialLaptopSpec,
      advertisedLaptopClaim: cr.advertisedLaptopClaim,
      advertisedProductClaim: rawCr?.advertisedProductClaim ?? '—',
      hasClaimMismatch: cr.hasClaimMismatch,
      allocatedAlignedSpend: cr.allocatedAlignedSpend,
      spendAllocationMethod: 'Pro-Rata by Attributed Orders (FIN-ASSUMP-05)',
      spendAllocationConfidence: 'Low',
      attributedOrders: cr.attributedOrders,
      eligibleDeliveredOrders: cr.eligibleDeliveredOrders,
      returnedOrders: cr.returnedOrders,
      customerReturnRate: cr.returnRate,
      dispatchedCodOrders: dispatchedCod,
      rtoOrders,
      rtoRate,
      laptopFitReturnCount: cr.laptopFitReturnCount,
      colourMismatchReturnCount: cr.colourMismatchReturnCount,
      sizeDimensionReturnCount: sizeDimReturns,
      attributedGrossRevenue: cr.attributedGrossRevenue,
      attributedRetainedRevenue: cr.attributedRetainedRevenue,
      refundExposure: refunds,
      reverseLogisticsCost: revLog,
      grossRoas,
      returnAdjustedRoas: cr.returnAdjustedRoas,
      parentCampaignCreativeLinkagePct: parentLinkage,
      evidenceSignalLabel,
      signalNote,
      lowVolumeCaution: cr.lowVolumeCaution,
      sampleOrderIds: cr.sampleOrderIds,
      sampleReturnIds: extra?.sampleReturnIds ?? [],
    };
  });

  // Build ALL Creator / Production Source comparisons separately from creative table
  const creatorMap = new Map<
    string,
    {
      creatives: CreativeInvestigationRow[];
      platforms: Set<string>;
      products: Set<string>;
      orders: number;
      eligibleDelivered: number;
      returnedOrders: number;
      dispatchedCod: number;
      rtoOrders: number;
      laptopFit: number;
      colourMismatch: number;
      sizeDim: number;
      retainedRev: number;
      refunds: number;
      allocatedSpend: number;
      hasMismatch: boolean;
      sampleOrderIds: string[];
      sampleReturnIds: string[];
    }
  >();

  for (const cr of creatives) {
    const entry = creatorMap.get(cr.creatorName) ?? {
      creatives: [],
      platforms: new Set<string>(),
      products: new Set<string>(),
      orders: 0,
      eligibleDelivered: 0,
      returnedOrders: 0,
      dispatchedCod: 0,
      rtoOrders: 0,
      laptopFit: 0,
      colourMismatch: 0,
      sizeDim: 0,
      retainedRev: 0,
      refunds: 0,
      allocatedSpend: 0,
      hasMismatch: false,
      sampleOrderIds: [],
      sampleReturnIds: [],
    };
    entry.creatives.push(cr);
    entry.platforms.add(cr.platform);
    entry.products.add(cr.productName);
    entry.orders += cr.attributedOrders;
    entry.eligibleDelivered += cr.eligibleDeliveredOrders;
    entry.returnedOrders += cr.returnedOrders;
    entry.dispatchedCod += cr.dispatchedCodOrders;
    entry.rtoOrders += cr.rtoOrders;
    entry.laptopFit += cr.laptopFitReturnCount;
    entry.colourMismatch += cr.colourMismatchReturnCount;
    entry.sizeDim += cr.sizeDimensionReturnCount;
    entry.retainedRev += cr.attributedRetainedRevenue;
    entry.refunds += cr.refundExposure;
    entry.allocatedSpend += cr.allocatedAlignedSpend;
    if (cr.hasClaimMismatch) entry.hasMismatch = true;
    for (const id of cr.sampleOrderIds) {
      if (entry.sampleOrderIds.length < 25 && !entry.sampleOrderIds.includes(id)) {
        entry.sampleOrderIds.push(id);
      }
    }
    for (const id of cr.sampleReturnIds) {
      if (entry.sampleReturnIds.length < 25 && !entry.sampleReturnIds.includes(id)) {
        entry.sampleReturnIds.push(id);
      }
    }
    creatorMap.set(cr.creatorName, entry);
  }

  const creators: CreatorInvestigationRow[] = [...creatorMap.entries()]
    .map(([creatorName, e]) => {
      const rate = safePercent(e.returnedOrders, e.eligibleDelivered, 1);
      const rtoRate = safePercent(e.rtoOrders, e.dispatchedCod, 1);
      const validRates = e.creatives
        .map((c) => c.customerReturnRate.value)
        .filter((v): v is number => v !== null);
      const minRate = validRates.length > 0 ? Math.min(...validRates) : null;
      const maxRate = validRates.length > 0 ? Math.max(...validRates) : null;

      let creativeSpreadNote = 'Single creative in active window';
      if (e.creatives.length > 1) {
        if (minRate !== null && maxRate !== null) {
          creativeSpreadNote =
            maxRate - minRate >= 10
              ? `Wide variance across ${e.creatives.length} creatives (${minRate.toFixed(1)}%–${maxRate.toFixed(1)}%) — inspect individual creatives`
              : `${e.creatives.length} creatives (${minRate.toFixed(1)}%–${maxRate.toFixed(1)}% return rate range)`;
        } else {
          creativeSpreadNote = `${e.creatives.length} creatives in window`;
        }
      }

      let attributionConfidence: ConfidenceLevel = 'High';
      if (e.eligibleDelivered < 20) attributionConfidence = 'Low';
      else if (e.eligibleDelivered < 45) attributionConfidence = 'Medium';

      let evidenceSignalLabel: NonCausalSignalLabel = 'Observed Association';
      if (e.eligibleDelivered < 20) evidenceSignalLabel = 'Insufficient Evidence';
      else if (e.hasMismatch) evidenceSignalLabel = 'Investigation Signal';
      else if ((rate.value ?? 0) >= 26) evidenceSignalLabel = 'Hypothesis Requiring Validation';

      return {
        creatorName,
        sourceCategory: isExternalCreator(creatorName)
          ? ('External Creator' as const)
          : ('In-House / Agency / Catalog' as const),
        creativeCount: e.creatives.length,
        platforms: [...e.platforms],
        promotedProducts: [...e.products],
        attributedOrders: e.orders,
        eligibleDeliveredOrders: e.eligibleDelivered,
        returnedOrders: e.returnedOrders,
        customerReturnRate: rate,
        dispatchedCodOrders: e.dispatchedCod,
        rtoOrders: e.rtoOrders,
        rtoRate,
        laptopFitReturnCount: e.laptopFit,
        colourMismatchReturnCount: e.colourMismatch,
        sizeDimensionReturnCount: e.sizeDim,
        attributedRetainedRevenue: e.retainedRev,
        refundExposure: e.refunds,
        allocatedAlignedSpend: e.allocatedSpend,
        returnAdjustedRoas: safeRatio(e.retainedRev, e.allocatedSpend, 2, '×'),
        attributionConfidence,
        minCreativeReturnRatePct: minRate,
        maxCreativeReturnRatePct: maxRate,
        creativeSpreadNote,
        hasClaimMismatch: e.hasMismatch,
        evidenceSignalLabel,
        creativeIds: e.creatives.map((c) => c.creativeId),
        sampleOrderIds: e.sampleOrderIds,
        sampleReturnIds: e.sampleReturnIds,
      };
    })
    .sort((a, b) => b.attributedOrders - a.attributedOrders);

  // =========================================================================
  // 7. END-TO-END MARKETING-TO-RETURN LINKAGE CHAIN
  // Campaign -> Creative -> Creator -> Order -> Customer -> SKU -> Return -> Reason -> Refund/QC
  // =========================================================================
  const linkageChainRows: MarketingReturnChainRow[] = [];
  for (const ret of slice.returns) {
    const ord = indexed.orderById.get(ret.orderId);
    if (!ord) continue;
    const attr = indexed.attributionByOrderId.get(ord.orderId);
    const campId = attr?.campaignId ?? ord.campaignId;
    if (!campId) continue;
    const camp = indexed.campaignById.get(campId);
    if (!camp) continue;

    const crv = attr?.creativeId ? indexed.creativeById.get(attr.creativeId) : undefined;
    const li = indexed.lineItemById.get(ret.lineItemId);
    const prod = li ? indexed.productById.get(li.productId) : undefined;
    const cust = indexed.customerById.get(ord.customerId);
    const qc = indexed.qcByReturnId.get(ret.returnId);
    const rl = indexed.reverseLogisticsByReturnId.get(ret.returnId);

    const hasClaimMismatch = Boolean(
      crv && prod && crv.advertisedLaptopClaim !== prod.officialLaptopCompatibility
    );

    linkageChainRows.push({
      returnId: ret.returnId,
      returnInitiatedDate: ret.returnInitiatedDate,
      campaignId: camp.campaignId,
      campaignName: camp.campaignName,
      platform: camp.platform,
      creativeId: crv?.creativeId ?? null,
      creativeName: crv?.creativeName ?? 'Missing Creative ID (Partial UTM)',
      creatorName: crv?.creatorName ?? 'Unlinked Creative',
      orderId: ord.orderId,
      orderDate: ord.orderDate,
      channel: ord.channel,
      attributionClassification: attr?.attributionClassification ?? 'Unknown / Unresolved',
      customerId: ord.customerId,
      customerName: cust?.customerName ?? ord.customerId,
      productId: prod?.productId ?? li?.productId ?? '',
      sku: prod?.sku ?? '—',
      productName: prod?.productName ?? 'Unknown Product',
      colour: prod?.colour ?? '—',
      returnType: ret.returnType,
      returnReasonCategory: ret.returnReasonCategory?.trim() || 'Unclassified',
      refundAmount: ret.refundAmount,
      reverseLogisticsCost: rl?.totalReverseCost ?? 0,
      qcGrade: qc ? qc.qcGrade : 'Pending',
      qcLifecycleStatus: ret.qcLifecycleStatus,
      hasClaimMismatch,
    });
  }
  linkageChainRows.sort((a, b) => b.returnInitiatedDate.localeCompare(a.returnInitiatedDate));

  // =========================================================================
  // 8. FOUR PRIORITISED DISCOVERY-BACKED INVESTIGATIONS (A, B, C, D)
  // =========================================================================
  const collectOrderStats = (orderIdSet: Set<string>, focusReason: ReturnReasonCategory) => {
    let delivered = 0;
    let custReturned = 0;
    let focusCount = 0;
    let refundSum = 0;
    let revLogSum = 0;
    const channels = new Set<string>();
    const retIds: string[] = [];

    for (const oid of orderIdSet) {
      const ord = indexed.orderById.get(oid);
      if (!ord) continue;
      channels.add(ord.channel);
      const isDeliv = eligibleDeliveredIds.has(oid);
      if (isDeliv) delivered += 1;
      const rets = sliceReturnsByOrder.get(oid) ?? [];
      let orderCustRet = false;
      for (const r of rets) {
        if (r.returnType === 'Customer-Initiated Return') {
          orderCustRet = true;
          refundSum += r.refundAmount;
          if (r.returnReasonCategory === focusReason) {
            focusCount += 1;
            if (retIds.length < 30) retIds.push(r.returnId);
          }
        }
        const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
        revLogSum += rl?.totalReverseCost ?? 0;
      }
      if (isDeliv && orderCustRet) custReturned += 1;
    }
    return {
      affectedOrders: orderIdSet.size,
      delivered,
      custReturned,
      focusCount,
      refundSum,
      revLogSum,
      channels: [...channels],
      linkedOrderIds: [...orderIdSet].slice(0, 30),
      linkedReturnIds: retIds,
    };
  };

  // --- CASE A: Commuter 28L Laptop-Fit Expectation Mismatch (16" Claim vs 15.6" Spec) ---
  const c28MismatchCreatives = creatives.filter(
    (c) => c.hasClaimMismatch && c.productName.startsWith('Commuter 28L')
  );
  const c28MismatchCreativeIds = new Set(c28MismatchCreatives.map((c) => c.creativeId));
  const caseAOrderIds = new Set<string>();
  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    const hasC28Line = (lineItemsByOrder.get(o.orderId) ?? []).some((li) => {
      const p = indexed.productById.get(li.productId);
      return p?.productName === 'Commuter 28L';
    });
    if ((attr?.creativeId && c28MismatchCreativeIds.has(attr.creativeId)) || hasC28Line) {
      caseAOrderIds.add(o.orderId);
    }
  }
  // Also track specifically orders attributed to the flagged 16" creatives
  const flagged16CreativeOrders = new Set<string>();
  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    if (attr?.creativeId && c28MismatchCreativeIds.has(attr.creativeId)) {
      flagged16CreativeOrders.add(o.orderId);
    }
  }
  const caseAStats = collectOrderStats(caseAOrderIds, 'Laptop Fit Issue');
  const flagged16Stats = collectOrderStats(flagged16CreativeOrders, 'Laptop Fit Issue');
  const c28FlaggedListings = indexed.dataset.productContentVersions
    .filter((v) => {
      const p = indexed.productById.get(v.productId);
      return p?.productName === 'Commuter 28L' && v.advertisedLaptopCompatibility !== p.officialLaptopCompatibility;
    })
    .map((v) => {
      const p = indexed.productById.get(v.productId)!;
      return {
        contentVersionId: v.contentVersionId,
        channel: v.channel,
        productName: p.productName,
        colour: p.colour,
        advertisedClaim: v.advertisedLaptopCompatibility,
        imageSetVersion: v.imageSetVersion,
        dimensionsVisibility: v.dimensionsVisibility,
        contentStatus: v.contentStatus,
      };
    });

  const caseA: DiscoveryInvestigationCase = {
    id: 'INV-FIT',
    code: 'A',
    title: 'Commuter 28L Laptop-Fit Expectation Mismatch (16" Claim vs. 15.6" Spec)',
    subtitle: 'Agency creatives & marketplace PDPs advertising up to 16-inch compatibility on a 15.6-inch official sleeve',
    evidentialBadge: 'Investigation Signal',
    verifiedObservation: `Across the active window, ${caseAStats.affectedOrders} Commuter 28L orders (${caseAStats.delivered} delivered) recorded ${caseAStats.focusCount} Laptop Fit return lines and ${formatInrCompact(caseAStats.refundSum)} total customer refunds. Specifically, ${c28MismatchCreatives.length} flagged creatives (${c28MismatchCreatives.map((c) => c.creativeId).join(', ') || 'none in slice'}) claiming "Up to 16 inches" drove ${flagged16Stats.affectedOrders} attributed orders (${flagged16Stats.focusCount} Laptop Fit return lines; ${safePercent(flagged16Stats.custReturned, flagged16Stats.delivered, 1).formatted} return rate), alongside ${c28FlaggedListings.length} mismatched PDP listings (${c28FlaggedListings.map((l) => `${l.channel} ${l.contentVersionId}`).join(', ')}).`,
    epistemicGuardrail:
      'VERIFIED SPEC MISMATCH + OBSERVED ASSOCIATION: Claim conflict (16" vs. 15.6") is verified in synthetic creative and PDP records; individual-order causal attribution requires a controlled pre/post cohort read after copy correction.',
    recommendedNextStep:
      'Correct "Up to 16 inches" claims to exact internal sleeve dimensions (cm + 15.6" max fit) across flagged creatives, Amazon, and Myntra PDPs simultaneously.',
    affectedOrders: caseAStats.affectedOrders,
    eligibleDeliveredOrders: caseAStats.delivered,
    returnedOrders: caseAStats.custReturned,
    focusReturnCount: caseAStats.focusCount,
    focusReturnLabel: 'Laptop Fit Return Lines',
    returnRateFormatted: safePercent(caseAStats.custReturned, caseAStats.delivered, 1).formatted,
    refundExposure: caseAStats.refundSum,
    reverseLogisticsCost: caseAStats.revLogSum,
    affectedCreatives: c28MismatchCreatives.map((c) => ({
      creativeId: c.creativeId,
      creativeName: c.creativeName,
      creatorName: c.creatorName,
      creativeFormat: c.creativeFormat,
      promotedColour: c.promotedColour,
      claimSummary: `${c.advertisedLaptopClaim} vs ${c.officialLaptopSpec} · ${c.advertisedProductClaim}`,
      orders: c.attributedOrders,
      focusReturns: c.laptopFitReturnCount,
    })),
    affectedListings: c28FlaggedListings,
    affectedChannels: caseAStats.channels,
    linkedOrderIds:
      flagged16Stats.linkedOrderIds.length > 0
        ? flagged16Stats.linkedOrderIds
        : caseAStats.linkedOrderIds,
    linkedReturnIds: caseAStats.linkedReturnIds,
    primaryHandoff: {
      targetModule: 'product-content-audit',
      label: 'Open Commuter 28L in Product & Content Audit',
      productName: 'Commuter 28L',
    },
    secondaryHandoff: {
      targetModule: 'return-intelligence',
      label: 'Inspect Laptop Fit Returns in Return Intelligence',
      productName: 'Commuter 28L',
      reason: 'Laptop Fit Issue',
    },
  };

  // --- CASE B: Riya Creator Demonstration (CRV-001 "What's in My Bag") ---
  const riyaCreative = creatives.find((c) => c.creativeId === 'CRV-001');
  const riyaOrderIds = new Set<string>();
  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    if (attr?.creativeId === 'CRV-001') riyaOrderIds.add(o.orderId);
  }
  const caseBStats = collectOrderStats(riyaOrderIds, 'Laptop Fit Issue');
  const riyaRaw = indexed.creativeById.get('CRV-001');
  const riyaInsufficient = caseBStats.delivered < 15;

  const caseB: DiscoveryInvestigationCase = {
    id: 'INV-RIYA',
    code: 'B',
    title: 'Riya Creator Demonstration ("What\'s in My Bag" — CRV-001)',
    subtitle: 'Testing stakeholder hypothesis regarding laptop size demonstrated in creator reel against observed attributed returns',
    evidentialBadge: riyaInsufficient ? 'Insufficient Evidence' : 'Hypothesis Requiring Validation',
    verifiedObservation: `CRV-001 (${riyaRaw?.creatorName ?? 'Riya Deshpande'}, ${riyaRaw?.creativeFormat ?? 'Reels / Short Video'}, Commuter 28L Sage Green) accounts for ${caseBStats.affectedOrders} attributed orders (${caseBStats.delivered} eligible delivered) in the active window, with ${caseBStats.custReturned} customer-returned orders (${safePercent(caseBStats.custReturned, caseBStats.delivered, 1).formatted}) and ${caseBStats.focusCount} Laptop Fit return lines. Official record copy states "${riyaRaw?.advertisedLaptopClaim ?? 'Up to 15.6 inches'}" — "${riyaRaw?.advertisedProductClaim ?? ''}".`,
    epistemicGuardrail:
      'EPISTEMIC GUARDRAIL — DO NOT ASSUME 13 INCHES: Neither the discovery transcript nor CRV-001 metadata establishes that the demonstrated laptop was 13 inches. Stakeholder concern about smaller laptop framing remains an unverified hypothesis requiring manual video frame review before modifying creator spend.',
    recommendedNextStep:
      'Audit the video asset for visual laptop-scale cues and add an on-screen 15.6" max-fit caption overlay in a controlled creative variant test before pausing Riya’s creative.',
    affectedOrders: caseBStats.affectedOrders,
    eligibleDeliveredOrders: caseBStats.delivered,
    returnedOrders: caseBStats.custReturned,
    focusReturnCount: caseBStats.focusCount,
    focusReturnLabel: 'Laptop Fit Return Lines',
    returnRateFormatted: safePercent(caseBStats.custReturned, caseBStats.delivered, 1).formatted,
    refundExposure: caseBStats.refundSum,
    reverseLogisticsCost: caseBStats.revLogSum,
    affectedCreatives: riyaCreative
      ? [
          {
            creativeId: riyaCreative.creativeId,
            creativeName: riyaCreative.creativeName,
            creatorName: riyaCreative.creatorName,
            creativeFormat: riyaCreative.creativeFormat,
            promotedColour: riyaCreative.promotedColour,
            claimSummary: `${riyaCreative.advertisedLaptopClaim} · "${riyaCreative.advertisedProductClaim}" (demonstrated laptop size unspecified)`,
            orders: riyaCreative.attributedOrders,
            focusReturns: riyaCreative.laptopFitReturnCount,
          },
        ]
      : [],
    affectedListings: [],
    affectedChannels: caseBStats.channels,
    linkedOrderIds: caseBStats.linkedOrderIds,
    linkedReturnIds: caseBStats.linkedReturnIds,
    primaryHandoff: {
      targetModule: 'return-intelligence',
      label: 'Inspect Commuter 28L Sage Green Returns',
      productName: 'Commuter 28L',
      colour: 'Sage Green',
    },
  };

  // --- CASE C: Dusty Rose & Sage Green Colour Expectations ---
  const colourTargetCreatives = creatives.filter(
    (c) => c.promotedColour === 'Dusty Rose' || c.promotedColour === 'Sage Green'
  );
  const colourCreativeIds = new Set(colourTargetCreatives.map((c) => c.creativeId));
  const caseCOrderIds = new Set<string>();
  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    if (attr?.creativeId && colourCreativeIds.has(attr.creativeId)) {
      caseCOrderIds.add(o.orderId);
    }
  }
  const caseCStats = collectOrderStats(caseCOrderIds, 'Colour Mismatch');
  const topColourCreatives = [...colourTargetCreatives]
    .sort((a, b) => b.colourMismatchReturnCount - a.colourMismatchReturnCount || b.attributedOrders - a.attributedOrders)
    .slice(0, 6);

  const caseC: DiscoveryInvestigationCase = {
    id: 'INV-COLOUR',
    code: 'C',
    title: 'Dusty Rose & Sage Green Colour Expectation Signals',
    subtitle: 'Connecting studio-lit & creator Reels colour exposure with post-delivery Colour Mismatch returns',
    evidentialBadge: caseCStats.delivered >= 25 ? 'Observed Association' : 'Hypothesis Requiring Validation',
    verifiedObservation: `${colourTargetCreatives.length} active-window creatives promoting Dusty Rose or Sage Green generated ${caseCStats.affectedOrders} attributed orders (${caseCStats.delivered} delivered), ${caseCStats.custReturned} customer returns (${safePercent(caseCStats.custReturned, caseCStats.delivered, 1).formatted}), and ${caseCStats.focusCount} Colour Mismatch return lines (${formatInrCompact(caseCStats.refundSum)} refunds). Notably, CRV-002 (Ananya's Dusty Rose Reel) explicitly uses "Pastel studio-lit Dusty Rose commuter styling" (Reels / Short Video).`,
    epistemicGuardrail:
      'INVESTIGATION SIGNAL — NOT PROVEN CAUSATION: Elevated Colour Mismatch counts on Dusty Rose / Sage Green creatives indicate an expectation gap worth testing with unretouched daylight photography; individual lighting-to-return causation is not proven.',
    recommendedNextStep:
      'Run a controlled creative & PDP imagery test comparing studio-lit Reels against natural-light shade swatches for Dusty Rose and Sage Green variants.',
    affectedOrders: caseCStats.affectedOrders,
    eligibleDeliveredOrders: caseCStats.delivered,
    returnedOrders: caseCStats.custReturned,
    focusReturnCount: caseCStats.focusCount,
    focusReturnLabel: 'Colour Mismatch Return Lines',
    returnRateFormatted: safePercent(caseCStats.custReturned, caseCStats.delivered, 1).formatted,
    refundExposure: caseCStats.refundSum,
    reverseLogisticsCost: caseCStats.revLogSum,
    affectedCreatives: topColourCreatives.map((c) => ({
      creativeId: c.creativeId,
      creativeName: c.creativeName,
      creatorName: c.creatorName,
      creativeFormat: c.creativeFormat,
      promotedColour: c.promotedColour,
      claimSummary: `${c.creativeFormat} · ${c.advertisedProductClaim}`,
      orders: c.attributedOrders,
      focusReturns: c.colourMismatchReturnCount,
    })),
    affectedListings: indexed.dataset.productContentVersions
      .filter((v) => {
        const p = indexed.productById.get(v.productId);
        return (
          p &&
          (p.colour === 'Dusty Rose' || p.colour === 'Sage Green') &&
          (v.contentStatus === 'Outdated' || v.imageSetVersion.includes('legacy'))
        );
      })
      .map((v) => {
        const p = indexed.productById.get(v.productId)!;
        return {
          contentVersionId: v.contentVersionId,
          channel: v.channel,
          productName: p.productName,
          colour: p.colour,
          advertisedClaim: v.advertisedLaptopCompatibility,
          imageSetVersion: v.imageSetVersion,
          dimensionsVisibility: v.dimensionsVisibility,
          contentStatus: v.contentStatus,
        };
      }),
    affectedChannels: caseCStats.channels,
    linkedOrderIds: caseCStats.linkedOrderIds,
    linkedReturnIds: caseCStats.linkedReturnIds,
    primaryHandoff: {
      targetModule: 'return-intelligence',
      label: 'Investigate Colour Mismatch in Return Intelligence',
      colour: 'Dusty Rose',
      reason: 'Colour Mismatch',
    },
    secondaryHandoff: {
      targetModule: 'product-content-audit',
      label: 'Audit Dusty Rose Imagery in Product & Content Audit',
      colour: 'Dusty Rose',
    },
  };

  // --- CASE D: Myntra Content Discrepancy ---
  const myntraDiscrepantListings = indexed.dataset.productContentVersions
    .filter(
      (v) =>
        v.channel === 'Myntra' &&
        (v.contentStatus === 'Outdated' ||
          v.contentStatus === 'Needs Audit' ||
          v.claimConsistencyStatus !== 'Consistent')
    )
    .map((v) => {
      const p = indexed.productById.get(v.productId)!;
      return {
        contentVersionId: v.contentVersionId,
        channel: v.channel,
        productName: p?.productName ?? v.productId,
        colour: p?.colour ?? '—',
        advertisedClaim: v.advertisedLaptopCompatibility,
        imageSetVersion: v.imageSetVersion,
        dimensionsVisibility: v.dimensionsVisibility,
        contentStatus: v.contentStatus,
      };
    });

  const myntraDiscrepantProductIds = new Set(
    indexed.dataset.productContentVersions
      .filter(
        (v) =>
          v.channel === 'Myntra' &&
          (v.contentStatus === 'Outdated' ||
            v.contentStatus === 'Needs Audit' ||
            v.claimConsistencyStatus !== 'Consistent')
      )
      .map((v) => v.productId)
  );

  const caseDOrderIds = new Set<string>();
  for (const o of slice.orders) {
    if (o.channel !== 'Myntra') continue;
    const hasDiscrepantSku = (lineItemsByOrder.get(o.orderId) ?? []).some((li) =>
      myntraDiscrepantProductIds.has(li.productId)
    );
    if (hasDiscrepantSku) caseDOrderIds.add(o.orderId);
  }
  // Collect total customer returns on those Myntra discrepant listings
  let myntraDiscDelivered = 0;
  let myntraDiscReturned = 0;
  let myntraDiscReturnLines = 0;
  let myntraDiscRefunds = 0;
  let myntraDiscRevLog = 0;
  const myntraDiscRetIds: string[] = [];
  for (const oid of caseDOrderIds) {
    const isDeliv = eligibleDeliveredIds.has(oid);
    if (isDeliv) myntraDiscDelivered += 1;
    const rets = sliceReturnsByOrder.get(oid) ?? [];
    let hasCustRet = false;
    for (const r of rets) {
      if (r.returnType === 'Customer-Initiated Return') {
        hasCustRet = true;
        myntraDiscReturnLines += 1;
        myntraDiscRefunds += r.refundAmount;
        if (myntraDiscRetIds.length < 30) myntraDiscRetIds.push(r.returnId);
      }
      myntraDiscRevLog += indexed.reverseLogisticsByReturnId.get(r.returnId)?.totalReverseCost ?? 0;
    }
    if (isDeliv && hasCustRet) myntraDiscReturned += 1;
  }

  const myntraCreatives = creatives.filter((c) => c.platform === 'Myntra PLA');
  const caseD: DiscoveryInvestigationCase = {
    id: 'INV-MYNTRA',
    code: 'D',
    title: 'Myntra Content & Listing Discrepancy (Outdated Spec & Legacy Imagery)',
    subtitle: 'Connecting Myntra PLA visibility spend with outdated Commuter 28L & catalogue PDPs carrying 16" claims and missing dimensions',
    evidentialBadge: 'Investigation Signal',
    verifiedObservation: `${myntraDiscrepantListings.length} Myntra listings carry outdated legacy imagery (img-2024-v1-legacy), hidden/missing dimensions, or mismatched 16" laptop specs — including Commuter 28L Black (PCV-003: "Up to 16 inches", Partially Hidden dimensions) and Commuter 28L Dusty Rose (PCV-009: legacy images, Missing dimensions). Across affected Myntra SKUs in the active window: ${caseDOrderIds.size} orders (${myntraDiscDelivered} delivered), ${myntraDiscReturned} customer-returned orders (${safePercent(myntraDiscReturned, myntraDiscDelivered, 1).formatted}), and ${formatInrCompact(myntraDiscRefunds)} cash refunds.`,
    epistemicGuardrail:
      'VERIFIED CATALOGUE DISCREPANCY + CHANNEL ASSOCIATION: Outdated Myntra listings are verified in ProductContentVersion records. Updating listing hygiene before increasing Myntra PLA budgets is a low-risk prerequisite; magnitude of return reduction requires post-update tracking.',
    recommendedNextStep:
      'Refresh Myntra Commuter 28L & flagged listings to img-2026-v3 with explicit 15.6" internal dimension tables before scaling Myntra PLA campaigns (CMP-008 / CMP-009).',
    affectedOrders: caseDOrderIds.size,
    eligibleDeliveredOrders: myntraDiscDelivered,
    returnedOrders: myntraDiscReturned,
    focusReturnCount: myntraDiscReturnLines,
    focusReturnLabel: 'Customer Return Lines on Discrepant Listings',
    returnRateFormatted: safePercent(myntraDiscReturned, myntraDiscDelivered, 1).formatted,
    refundExposure: myntraDiscRefunds,
    reverseLogisticsCost: myntraDiscRevLog,
    affectedCreatives: myntraCreatives.slice(0, 4).map((c) => ({
      creativeId: c.creativeId,
      creativeName: c.creativeName,
      creatorName: c.creatorName,
      creativeFormat: c.creativeFormat,
      promotedColour: c.promotedColour,
      claimSummary: `${c.campaignName} · ${c.advertisedLaptopClaim}`,
      orders: c.attributedOrders,
      focusReturns: c.returnedOrders,
    })),
    affectedListings: myntraDiscrepantListings,
    affectedChannels: ['Myntra'],
    linkedOrderIds: [...caseDOrderIds].slice(0, 30),
    linkedReturnIds: myntraDiscRetIds,
    primaryHandoff: {
      targetModule: 'product-content-audit',
      label: 'Open Myntra Audit in Product & Content Audit',
      channel: 'Myntra',
      productName: 'Commuter 28L',
    },
    secondaryHandoff: {
      targetModule: 'return-intelligence',
      label: 'Inspect Myntra Returns in Return Intelligence',
      channel: 'Myntra',
    },
  };

  const investigations: DiscoveryInvestigationCase[] = [caseA, caseB, caseC, caseD];

  // =========================================================================
  // 9. RANKED MARKETING DECISION SUPPORT & ACTION TABLE (SECTION 8)
  // Zero fabricated savings; zero return-obstructing tactics.
  // =========================================================================
  const missingTrackingOrders = m.missingUtmOrders + m.partialUtmOrders + m.unresolvedOrders;
  const missingTrackingRetained =
    (attrMap.get('Missing UTM')?.retainedRev ?? 0) +
    (attrMap.get('Partial UTM')?.retainedRev ?? 0) +
    (attrMap.get('Unknown / Unresolved')?.retainedRev ?? 0);
  const missingTrackingReturnExp =
    (attrMap.get('Missing UTM')?.refunds ?? 0) +
    (attrMap.get('Partial UTM')?.refunds ?? 0) +
    (attrMap.get('Unknown / Unresolved')?.refunds ?? 0);

  const highGrossReturnTrapCampaigns = campaigns.filter(
    (c) => c.investigationFlag === 'Do Not Auto-Scale — Investigate Returns / Tracking'
  );
  const trapOrders = highGrossReturnTrapCampaigns.reduce((s, c) => s + c.attributedOrders, 0);
  const trapRetained = highGrossReturnTrapCampaigns.reduce((s, c) => s + c.attributedRetainedRevenue, 0);
  const trapReturnExp = highGrossReturnTrapCampaigns.reduce(
    (s, c) => s + c.refundExposure + c.reverseLogisticsCost,
    0
  );

  const rawActions: Omit<RankedMarketingAction, 'rank'>[] = [];

  if (caseAStats.affectedOrders > 0) {
    rawActions.push({
      id: 'MKT-ACT-01',
      problemIdentified: 'Misleading 16-inch laptop compatibility claims on Commuter 28L creatives & PDPs (official spec: 15.6 inches)',
      supportingEvidence: `${c28MismatchCreatives.length} flagged creatives (${c28MismatchCreatives.map((c) => c.creativeId).join(', ') || 'none'}) and ${c28FlaggedListings.length} PDPs claim "Up to 16 inches"; ${caseAStats.focusCount} Laptop Fit return lines across ${caseAStats.affectedOrders} Commuter 28L orders.`,
      affectedOrders: caseAStats.affectedOrders,
      retainedRevenueExposure: Math.max(
        0,
        [...caseAOrderIds].reduce((s, id) => {
          const ord = indexed.orderById.get(id);
          if (!ord || !eligibleDeliveredIds.has(id)) return s;
          return s + Math.max(0, ord.netOrderValue - (orderRefundMap.get(id) ?? 0));
        }, 0)
      ),
      returnExposure: caseAStats.refundSum + caseAStats.revLogSum,
      confidence: caseAStats.delivered >= 40 ? 'High' : 'Medium',
      proposedAction:
        'Pause or revise 16-inch claim copy on CRV-003/CRV-004 pending spec alignment; publish exact cm internal compartment measurements and 15.6" max fit badges across ads and PDPs without restricting customer return rights.',
      suggestedOwner: 'Sneha Kulkarni (Growth) & Catalog Lead',
      successMetric: 'Commuter 28L Laptop Fit return rate & post-refund Return-Adjusted ROAS on CMP-001 / CMP-013',
      measurementPeriod: '6 weeks post-revision (cohort by delivery date)',
      controlledValidationRequired: true,
      validationNote: 'Compare pre/post delivery cohorts and run holdout creative copy test to isolate spec-clarity impact.',
      targetModule: 'product-content-audit',
      targetModuleLabel: 'Product & Content Audit',
      handoffContext: { label: 'Audit Commuter 28L 16" Spec Claims', productName: 'Commuter 28L' },
      linkedEntity: 'orders',
      linkedRecordIds: caseA.linkedOrderIds,
    });
  }

  if (caseDOrderIds.size > 0) {
    rawActions.push({
      id: 'MKT-ACT-02',
      problemIdentified: 'Outdated Myntra listings with legacy imagery, missing dimensions, and 16" spec mismatch receiving PLA traffic',
      supportingEvidence: `${myntraDiscrepantListings.length} Myntra listings flagged (incl. PCV-003 & PCV-009); ${myntraDiscReturned}/${myntraDiscDelivered} delivered orders returned (${safePercent(myntraDiscReturned, myntraDiscDelivered, 1).formatted}).`,
      affectedOrders: caseDOrderIds.size,
      retainedRevenueExposure: Math.max(
        0,
        [...caseDOrderIds].reduce((s, id) => {
          const ord = indexed.orderById.get(id);
          if (!ord || !eligibleDeliveredIds.has(id)) return s;
          return s + Math.max(0, ord.netOrderValue - (orderRefundMap.get(id) ?? 0));
        }, 0)
      ),
      returnExposure: myntraDiscRefunds + myntraDiscRevLog,
      confidence: myntraDiscDelivered >= 30 ? 'High' : 'Medium',
      proposedAction:
        'Update outdated Myntra listings to img-2026-v3 with complete dimension diagrams and 15.6" specs before approving incremental Myntra PLA spend.',
      suggestedOwner: 'Marketplace Operations & Sneha Kulkarni',
      successMetric: 'Myntra Commuter 28L customer return rate & retained revenue per Myntra PLA rupee',
      measurementPeriod: '8 weeks post-catalog refresh',
      controlledValidationRequired: true,
      validationNote: 'Track updated SKUs against unaffected Myntra control SKUs to separate seasonality from listing refresh.',
      targetModule: 'product-content-audit',
      targetModuleLabel: 'Product & Content Audit',
      handoffContext: { label: 'Fix Outdated Myntra Listings', channel: 'Myntra', productName: 'Commuter 28L' },
      linkedEntity: 'orders',
      linkedRecordIds: caseD.linkedOrderIds,
    });
  }

  if (missingTrackingOrders > 0) {
    rawActions.push({
      id: 'MKT-ACT-03',
      problemIdentified: 'UTM & Creative-ID tracking gaps (Missing UTM, Partial UTM, Unresolved) obscure true campaign & creative ROAS',
      supportingEvidence: `${m.missingUtmOrders} Missing UTM + ${m.partialUtmOrders} Partial UTM (creativeId null) + ${m.unresolvedOrders} Unknown/Unresolved orders (${safePercent(missingTrackingOrders, totalOrders, 1).formatted} of slice); discovery transcript reports ~40% Shopify UTM/source coverage.`,
      affectedOrders: missingTrackingOrders,
      retainedRevenueExposure: missingTrackingRetained,
      returnExposure: missingTrackingReturnExp,
      confidence: 'High',
      proposedAction:
        'Enforce mandatory UTM templates (utm_campaign + utm_content creative IDs) across Meta Advantage+, Google, and creator links; preserve first-touch checkout parameters into Shopify order metadata.',
      suggestedOwner: 'Sneha Kulkarni (Growth) & Analytics Engineering',
      successMetric: 'Share of website orders with complete campaign + creative ID attribution & drop in Missing/Partial UTM %',
      measurementPeriod: '4 weeks post-instrumentation rollout',
      controlledValidationRequired: false,
      validationNote: 'Instrumentation verification via order-tag QA audit rather than A/B experiment.',
      targetModule: 'settings-governance',
      targetModuleLabel: 'Settings & Governance',
      handoffContext: { label: 'Review Attribution Coverage Governance' },
      linkedEntity: 'orders',
      linkedRecordIds: [
        ...(attrMap.get('Missing UTM')?.sampleOrderIds ?? []).slice(0, 10),
        ...(attrMap.get('Partial UTM')?.sampleOrderIds ?? []).slice(0, 10),
      ],
    });
  }

  if (highGrossReturnTrapCampaigns.length > 0 || m.attributedOrderCount > 0) {
    const scopeCampaigns =
      highGrossReturnTrapCampaigns.length > 0 ? highGrossReturnTrapCampaigns : campaigns.slice(0, 3);
    const scopeOrders = highGrossReturnTrapCampaigns.length > 0 ? trapOrders : m.attributedOrderCount;
    const scopeRetained =
      highGrossReturnTrapCampaigns.length > 0 ? trapRetained : m.attributedRetainedRevenue;
    const scopeReturnExp =
      highGrossReturnTrapCampaigns.length > 0 ? trapReturnExp : attrRefunds + attrReverseLogistics;

    rawActions.push({
      id: 'MKT-ACT-04',
      problemIdentified: 'Platform-reported Gross ROAS ignores post-delivery refunds (no return/refund feedback loop to Meta)',
      supportingEvidence: `${highGrossReturnTrapCampaigns.length} campaign(s) cross historical >3.0× Gross ROAS while carrying elevated returns or tracking gaps; portfolio Gross ROAS (${m.revenuePerAdRupee.formatted}) compresses to ${m.returnAdjustedRoas.formatted} Return-Adjusted ROAS.`,
      affectedOrders: scopeOrders,
      retainedRevenueExposure: scopeRetained,
      returnExposure: scopeReturnExp,
      confidence: 'Medium',
      proposedAction:
        'Introduce server-side return/refund value adjustments into internal ROAS reporting and ad-platform conversion feedback; replace automatic >3.0× Gross ROAS scaling with Return-Adjusted ROAS + unit contribution gates.',
      suggestedOwner: 'Sneha Kulkarni (Growth) & Aditya Menon (CEO)',
      successMetric: 'Gap between Gross ROAS and Return-Adjusted ROAS; Attributed Contribution After Marketing %',
      measurementPeriod: '1 quarter (12 weeks) with bi-weekly cohort review',
      controlledValidationRequired: true,
      validationNote: 'Run geo or campaign-split validation before reallocating budget away from high-volume Advantage+ campaigns.',
      targetModule: 'return-intelligence',
      targetModuleLabel: 'Return Intelligence',
      handoffContext: { label: 'Review Return Cost Leakage by Channel' },
      linkedEntity: 'campaigns',
      linkedRecordIds: scopeCampaigns.map((c) => c.campaignId),
    });
  }

  if (caseCStats.affectedOrders > 0) {
    rawActions.push({
      id: 'MKT-ACT-05',
      problemIdentified: 'Colour Mismatch association on Dusty Rose & Sage Green studio-lit creator creatives',
      supportingEvidence: `${caseCStats.focusCount} Colour Mismatch return lines across ${caseCStats.affectedOrders} Dusty Rose/Sage Green creative-attributed orders (${safePercent(caseCStats.custReturned, caseCStats.delivered, 1).formatted} return rate), led by CRV-002 (pastel studio lighting).`,
      affectedOrders: caseCStats.affectedOrders,
      retainedRevenueExposure: Math.max(
        0,
        [...caseCOrderIds].reduce((s, id) => {
          const ord = indexed.orderById.get(id);
          if (!ord || !eligibleDeliveredIds.has(id)) return s;
          return s + Math.max(0, ord.netOrderValue - (orderRefundMap.get(id) ?? 0));
        }, 0)
      ),
      returnExposure: caseCStats.refundSum + caseCStats.revLogSum,
      confidence: caseCStats.delivered >= 25 ? 'Medium' : 'Low',
      proposedAction:
        'Run a controlled creative experiment pairing natural-daylight colour reference shots alongside creator styling reels for Dusty Rose and Sage Green; offer frictionless colour-swap exchanges in Customer Save Centre.',
      suggestedOwner: 'Sneha Kulkarni (Growth) & Pooja Iyer (CX)',
      successMetric: 'Colour Mismatch return rate on Dusty Rose & Sage Green creative cohorts',
      measurementPeriod: '6 weeks (minimum 40 delivered orders per variant)',
      controlledValidationRequired: true,
      validationNote: 'Required because current data shows an observed association, not proven studio-lighting causation.',
      targetModule: 'return-intelligence',
      targetModuleLabel: 'Return Intelligence',
      handoffContext: {
        label: 'Investigate Dusty Rose Colour Mismatch Returns',
        colour: 'Dusty Rose',
        reason: 'Colour Mismatch',
      },
      linkedEntity: 'orders',
      linkedRecordIds: caseC.linkedOrderIds,
    });
  }

  // Sort deterministically by returnExposure descending (then affectedOrders)
  const rankedActions: RankedMarketingAction[] = rawActions
    .sort((a, b) => b.returnExposure - a.returnExposure || b.affectedOrders - a.affectedOrders)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  return {
    overview: {
      kpis,
      efficiencyVsProfitBridge,
      discoveryBenchmarks,
      attributedCustomerReturnRate,
      attributedCodRtoRate,
    },
    attribution: {
      classifications,
      coverageGovernance,
      qualityOverTime,
    },
    campaigns,
    creatives,
    creators,
    investigations,
    linkageChainRows,
    rankedActions,
  };
}

/**
 * Interactive Sensitivity Simulator for FIN-ASSUMP-01 (Marketing Spend Scale Alignment)
 * and FIN-ASSUMP-07 (Illustrative Marketplace Commissions) on the attributed order slice.
 */
export function computeMarketingSensitivity(
  bridge: AttributedProfitabilityBridge,
  input: MarketingSensitivityInput
): MarketingSensitivityResult {
  const spendMult = Math.min(1.5, Math.max(0.5, input.spendScaleMultiplier));
  const commPct = Math.min(25, Math.max(0, input.illustrativeMarketplaceCommissionPct));

  const scenarioAlignedSpend = Math.round(bridge.alignedMarketingSpend * spendMult);
  const illustrativeCommissionCost = Math.round(
    bridge.marketplaceAttributedRetainedRevenue * (commPct / 100)
  );
  const scenarioContributionAfterMarketing =
    bridge.modelledContributionBeforeMarketing -
    scenarioAlignedSpend -
    illustrativeCommissionCost;

  return {
    input: {
      spendScaleMultiplier: spendMult,
      illustrativeMarketplaceCommissionPct: commPct,
    },
    baselineAlignedSpend: bridge.alignedMarketingSpend,
    scenarioAlignedSpend,
    baselineReturnAdjustedRoas: bridge.returnAdjustedRoas,
    scenarioReturnAdjustedRoas: safeRatio(bridge.attributedRetainedRevenue, scenarioAlignedSpend, 2, '×'),
    baselineGrossRoas: bridge.grossRoas,
    scenarioGrossRoas: safeRatio(bridge.attributedGrossRevenue, scenarioAlignedSpend, 2, '×'),
    illustrativeCommissionCost,
    baselineContributionAfterMarketing: bridge.modelledContributionAfterMarketing,
    scenarioContributionAfterMarketing,
    scenarioContributionMarginPct: safePercent(
      scenarioContributionAfterMarketing,
      bridge.attributedRetainedRevenue,
      1
    ),
  };
}

/**
 * Campaign Detail Drawer builder — scoped strictly to the active FilteredAnalyticsSlice.
 */
export function getCampaignInvestigationDetail(
  campaignId: string,
  view: MarketingProfitabilityView,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): CampaignInvestigationDetail | null {
  const campaign = view.campaigns.find((c) => c.campaignId === campaignId);
  if (!campaign) return null;

  const eligibleDeliveredIds = new Set<string>();
  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    if (ful && ful.shipmentStatus === 'Delivered' && ful.rtoStatus === 'None') {
      eligibleDeliveredIds.add(o.orderId);
    }
  }

  const sliceReturnsByOrder = new Map<string, typeof slice.returns>();
  for (const r of slice.returns) {
    const arr = sliceReturnsByOrder.get(r.orderId) ?? [];
    arr.push(r);
    sliceReturnsByOrder.set(r.orderId, arr);
  }
  const lineItemsByOrder = new Map<string, typeof slice.lineItems>();
  for (const li of slice.lineItems) {
    const arr = lineItemsByOrder.get(li.orderId) ?? [];
    arr.push(li);
    lineItemsByOrder.set(li.orderId, arr);
  }

  const linkedOrderIds: string[] = [];
  const linkedCustomerReturnIds: string[] = [];
  const linkedRtoReturnIds: string[] = [];
  const missingCreativeOrderIds: string[] = [];

  const prodColMap = new Map<
    string,
    {
      productName: string;
      colour: string;
      orders: Set<string>;
      deliveredOrders: Set<string>;
      returnedOrders: Set<string>;
      retainedRev: number;
    }
  >();
  const custReasonMap = new Map<string, number>();
  const rtoReasonMap = new Map<string, number>();
  const attrClassMap = new Map<AttributionClassification, number>();

  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    const resolvedCampId = attr?.campaignId ?? o.campaignId;
    if (resolvedCampId !== campaignId) continue;

    linkedOrderIds.push(o.orderId);
    if (!attr?.creativeId) missingCreativeOrderIds.push(o.orderId);

    const cls: AttributionClassification = attr?.attributionClassification ?? 'Unknown / Unresolved';
    attrClassMap.set(cls, (attrClassMap.get(cls) ?? 0) + 1);

    const isDeliv = eligibleDeliveredIds.has(o.orderId);
    const rets = sliceReturnsByOrder.get(o.orderId) ?? [];
    const retByLi = new Map(rets.map((r) => [r.lineItemId, r]));

    for (const r of rets) {
      const reason = r.returnReasonCategory?.trim() || 'Unclassified';
      if (r.returnType === 'Customer-Initiated Return') {
        linkedCustomerReturnIds.push(r.returnId);
        custReasonMap.set(reason, (custReasonMap.get(reason) ?? 0) + 1);
      } else {
        linkedRtoReturnIds.push(r.returnId);
        rtoReasonMap.set(reason, (rtoReasonMap.get(reason) ?? 0) + 1);
      }
    }

    for (const li of lineItemsByOrder.get(o.orderId) ?? []) {
      const p = indexed.productById.get(li.productId);
      if (!p) continue;
      const key = `${p.productName}|||${p.colour}`;
      const entry = prodColMap.get(key) ?? {
        productName: p.productName,
        colour: p.colour,
        orders: new Set<string>(),
        deliveredOrders: new Set<string>(),
        returnedOrders: new Set<string>(),
        retainedRev: 0,
      };
      entry.orders.add(o.orderId);
      if (isDeliv) {
        entry.deliveredOrders.add(o.orderId);
        const r = retByLi.get(li.lineItemId);
        const ref = r && r.returnType === 'Customer-Initiated Return' ? r.refundAmount : 0;
        if (r && r.returnType === 'Customer-Initiated Return') {
          entry.returnedOrders.add(o.orderId);
        }
        entry.retainedRev += Math.max(0, li.lineRevenue - ref);
      }
      prodColMap.set(key, entry);
    }
  }

  const totalCustRets = linkedCustomerReturnIds.length;
  const totalRtoRets = linkedRtoReturnIds.length;

  return {
    campaign,
    adSetGrainNote:
      'Synthetic dataset v2.1.0 models Campaign → Creative directly (separate AdSet entity is not modelled; creative spend is allocated pro-rata per FIN-ASSUMP-05).',
    creatives: view.creatives.filter((c) => c.campaignId === campaignId),
    linkedOrderIds,
    linkedCustomerReturnIds,
    linkedRtoReturnIds,
    missingCreativeOrderIds,
    productColourBreakdown: [...prodColMap.values()]
      .map((x) => ({
        productName: x.productName,
        colour: x.colour,
        orders: x.orders.size,
        returnedOrders: x.returnedOrders.size,
        returnRate: safePercent(x.returnedOrders.size, x.deliveredOrders.size, 1),
        retainedRevenue: x.retainedRev,
      }))
      .sort((a, b) => b.orders - a.orders),
    customerReasonBreakdown: [...custReasonMap.entries()]
      .map(([reason, count]) => ({
        reason,
        count,
        sharePct: safePercent(count, totalCustRets, 1).value,
      }))
      .sort((a, b) => b.count - a.count),
    rtoReasonBreakdown: [...rtoReasonMap.entries()]
      .map(([reason, count]) => ({
        reason,
        count,
        sharePct: safePercent(count, totalRtoRets, 1).value,
      }))
      .sort((a, b) => b.count - a.count),
    attributionBreakdown: [...attrClassMap.entries()]
      .map(([classification, orders]) => ({
        classification,
        orders,
        sharePct: safePercent(orders, linkedOrderIds.length, 1).value,
      }))
      .sort((a, b) => b.orders - a.orders),
  };
}

/**
 * Creative Detail Drawer builder — scoped strictly to the active FilteredAnalyticsSlice.
 */
export function getCreativeInvestigationDetail(
  creativeId: string,
  view: MarketingProfitabilityView,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): CreativeInvestigationDetail | null {
  const creative = view.creatives.find((c) => c.creativeId === creativeId);
  if (!creative) return null;

  const sliceReturnsByOrder = new Map<string, typeof slice.returns>();
  for (const r of slice.returns) {
    const arr = sliceReturnsByOrder.get(r.orderId) ?? [];
    arr.push(r);
    sliceReturnsByOrder.set(r.orderId, arr);
  }
  const lineItemsByOrder = new Map<string, typeof slice.lineItems>();
  for (const li of slice.lineItems) {
    const arr = lineItemsByOrder.get(li.orderId) ?? [];
    arr.push(li);
    lineItemsByOrder.set(li.orderId, arr);
  }

  const linkedOrderIds: string[] = [];
  const linkedCustomerReturnIds: string[] = [];
  const linkedRtoReturnIds: string[] = [];
  const reasonMap = new Map<string, { reason: string; returnType: ReturnType; count: number }>();
  const skuMap = new Map<
    string,
    { sku: string; productName: string; colour: string; orders: Set<string>; returnedLines: number }
  >();

  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    if (attr?.creativeId !== creativeId) continue;

    linkedOrderIds.push(o.orderId);
    const rets = sliceReturnsByOrder.get(o.orderId) ?? [];
    const retByLi = new Map(rets.map((r) => [r.lineItemId, r]));

    for (const r of rets) {
      const reason = r.returnReasonCategory?.trim() || 'Unclassified';
      const rKey = `${r.returnType}|||${reason}`;
      const existing = reasonMap.get(rKey) ?? { reason, returnType: r.returnType, count: 0 };
      existing.count += 1;
      reasonMap.set(rKey, existing);
      if (r.returnType === 'Customer-Initiated Return') linkedCustomerReturnIds.push(r.returnId);
      else linkedRtoReturnIds.push(r.returnId);
    }

    for (const li of lineItemsByOrder.get(o.orderId) ?? []) {
      const p = indexed.productById.get(li.productId);
      if (!p) continue;
      const sEntry = skuMap.get(p.sku) ?? {
        sku: p.sku,
        productName: p.productName,
        colour: p.colour,
        orders: new Set<string>(),
        returnedLines: 0,
      };
      sEntry.orders.add(o.orderId);
      const r = retByLi.get(li.lineItemId);
      if (r && r.returnType === 'Customer-Initiated Return') sEntry.returnedLines += 1;
      skuMap.set(p.sku, sEntry);
    }
  }

  return {
    creative,
    linkedOrderIds,
    linkedCustomerReturnIds,
    linkedRtoReturnIds,
    reasonBreakdown: [...reasonMap.values()].sort((a, b) => b.count - a.count),
    skuBreakdown: [...skuMap.values()]
      .map((s) => ({
        sku: s.sku,
        productName: s.productName,
        colour: s.colour,
        orders: s.orders.size,
        returnedLines: s.returnedLines,
      }))
      .sort((a, b) => b.orders - a.orders),
  };
}

/**
 * Creator Detail Drawer builder — separates individual creatives for a creator so
 * disparate creative outcomes are never averaged away silently.
 */
export function getCreatorInvestigationDetail(
  creatorName: string,
  view: MarketingProfitabilityView,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): CreatorInvestigationDetail | null {
  const creator = view.creators.find((c) => c.creatorName === creatorName);
  if (!creator) return null;

  const creatorCreativeIdSet = new Set(creator.creativeIds);
  const sliceReturnsByOrder = new Map<string, typeof slice.returns>();
  for (const r of slice.returns) {
    const arr = sliceReturnsByOrder.get(r.orderId) ?? [];
    arr.push(r);
    sliceReturnsByOrder.set(r.orderId, arr);
  }

  const linkedOrderIds: string[] = [];
  const linkedCustomerReturnIds: string[] = [];
  const linkedRtoReturnIds: string[] = [];
  const reasonMap = new Map<string, number>();

  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    if (!attr?.creativeId || !creatorCreativeIdSet.has(attr.creativeId)) continue;
    linkedOrderIds.push(o.orderId);
    for (const r of sliceReturnsByOrder.get(o.orderId) ?? []) {
      if (r.returnType === 'Customer-Initiated Return') {
        linkedCustomerReturnIds.push(r.returnId);
        const reason = r.returnReasonCategory?.trim() || 'Unclassified';
        reasonMap.set(reason, (reasonMap.get(reason) ?? 0) + 1);
      } else {
        linkedRtoReturnIds.push(r.returnId);
      }
    }
  }

  return {
    creator,
    creatives: view.creatives.filter((c) => c.creatorName === creatorName),
    linkedOrderIds,
    linkedCustomerReturnIds,
    linkedRtoReturnIds,
    reasonBreakdown: [...reasonMap.entries()]
      .map(([reason, count]) => ({ reason, count }))
      .sort((a, b) => b.count - a.count),
  };
}
