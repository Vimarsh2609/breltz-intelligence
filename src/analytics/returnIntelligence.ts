import type {
  CustomerSegment,
  EntityKey,
  ProductCategory,
  QcLifecycleStatus,
  RelatedRecordLink,
  ReturnReasonCategory,
  ReturnType,
} from '../data';
import type { ModuleId } from '../types/platform';
import { formatInrCompact, safePercent } from './metrics.calculations';
import type { FilteredAnalyticsSlice, IndexedDataset } from './metrics.filters';
import type {
  AnalyticsBundle,
  AnalyticsDateWindow,
  ConfidenceLevel,
  SafeMetricResult,
} from './metrics.types';

// ============================================================================
// STEP 4 — RETURN INTELLIGENCE DEEP-ANALYTICS TYPES
// Strictly derived from the central AnalyticsBundle + FilteredAnalyticsSlice.
// Zero duplicated metric definitions; zero independent datasets.
// ============================================================================

export interface ReasonExplorerRow {
  reason: ReturnReasonCategory | 'Unclassified';
  returnType: ReturnType;
  lineCount: number;
  distinctOrders: number;
  units: number;
  denominatorCount: number;
  denominatorLabel: string;
  sharePct: number | null;
  unroundedSharePct: number | null;
  refundValue: number;
  reverseLogisticsCost: number;
  topProduct: string;
  topProductCount: number;
  topColour: string;
  topColourCount: number;
  topChannel: string;
  topChannelCount: number;
  sampleReturnIds: string[];
}

export interface ReasonDistributionSummary {
  totalLines: number;
  classifiedLines: number;
  unclassifiedLines: number;
  exactTotalPct: number | null;
  displayedRoundedSumPct: number | null;
  hasRoundingVariance: boolean;
  roundingNote: string | null;
}

export interface CategoryReturnRow {
  category: ProductCategory;
  skuCount: number;
  distinctDeliveredOrders: number;
  distinctReturnedOrders: number;
  deliveredUnits: number;
  returnedUnits: number;
  deliveredLineItems: number;
  returnedLineItems: number;
  customerReturnRate: SafeMetricResult;
  returnUnitRate: SafeMetricResult;
  refundValue: number;
  retainedRevenue: number;
  topReason: string;
  qcGrades: { gradeA: number; gradeB: number; nonResellable: number };
}

export interface VersionReturnRow {
  productVersion: string;
  skuCount: number;
  productNames: string[];
  distinctDeliveredOrders: number;
  distinctReturnedOrders: number;
  deliveredUnits: number;
  returnedUnits: number;
  customerReturnRate: SafeMetricResult;
  returnUnitRate: SafeMetricResult;
  refundValue: number;
  retainedRevenue: number;
  topReason: string;
  qcGrades: { gradeA: number; gradeB: number; nonResellable: number };
}

export interface SegmentCohortRow {
  segment: CustomerSegment;
  distinctCustomers: number;
  eligibleDeliveredOrders: number;
  customerReturnedOrders: number;
  customerReturnRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  refundValue: number;
  reverseLogisticsCost: number;
  lowVolumeCaution: boolean;
}

export interface GeographyCohortRow {
  city: string;
  state: string;
  eligibleDeliveredOrders: number;
  customerReturnedOrders: number;
  customerReturnRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  refundValue: number;
  reverseLogisticsCost: number;
  lowVolumeCaution: boolean;
}

export interface ReturnLifecycleStageRow {
  stageKey: string;
  label: string;
  description: string;
  totalCount: number;
  customerInitiatedCount: number;
  courierRtoCount: number;
  sharePct: number | null;
  isUninspected: boolean;
  sampleReturnIds: string[];
}

export interface QcUnitOutcomeSummary {
  totalReturnedUnits: number;
  customerReturnedUnits: number;
  rtoReturnedUnits: number;
  qcCompletedLines: number;
  qcCompletedUnits: number;
  uninspectedLines: number;
  uninspectedUnits: number;
  gradeA: { lines: number; units: number; sharePct: number | null; recoveryValue: number };
  gradeB: { lines: number; units: number; sharePct: number | null; writeDownCost: number; recoveryValue: number };
  nonResellable: { lines: number; units: number; sharePct: number | null; writeDownCost: number };
  damagedInTransit: { lines: number; units: number; shareOfCompletedPct: number | null; sampleReturnIds: string[] };
  resellableUnits: number;
  resellableUnitSharePct: SafeMetricResult;
  totalWriteDownCost: number;
  estimatedResaleValueMemo: number;
  blockedInventoryCapitalMemo: number;
}

export interface ReturnInvestigationPriorityItem {
  id: string;
  area:
    | 'Laptop Fit Concentration'
    | 'Colour Mismatch Concentration'
    | 'Product Return Spike'
    | 'Channel Return Divergence'
    | 'Customer Cohort Difference'
    | 'QC Grade B & Write-Off Exposure'
    | 'Reverse Logistics Bottleneck';
  title: string;
  verifiedPattern: string; // VERIFIED SYNTHETIC PATTERN
  hypothesis: string; // HYPOTHESIS requiring validation
  recommendation: string; // RECOMMENDATION (non-obstructive action)
  evidenceSummary: string;
  metricValue: string;
  numerator: number;
  denominator: number;
  denominatorLabel: string;
  sampleSize: number;
  smallSampleWarning: boolean;
  confidence: ConfidenceLevel;
  linkedEntity: EntityKey;
  linkedRecordIds: string[];
  targetModule: ModuleId;
  targetModuleLabel: string;
  contextHint: {
    channel?: string;
    productName?: string;
    colour?: string;
    reason?: string;
    label: string;
  };
}

export interface ActionScoreFactor {
  factorId: 'volume' | 'rate' | 'exposure' | 'importance' | 'confidence';
  label: string;
  weightPct: number;
  observedValue: string;
  normalisedScore: number; // 0-100 scale (1 decimal)
  weightedContribution: number; // (normalisedScore * weightPct) / 100 (1 decimal)
  formulaNote: string;
}

export interface RankedReturnActionItem {
  rank: number;
  id: string;
  issueTitle: string;
  scopeLabel: string;
  returnVolume: number; // return lines or orders
  volumeUnit: string;
  numerator: number;
  denominator: number;
  denominatorLabel: string;
  returnRateFormatted: string;
  returnRateValue: number | null;
  refundExposure: number;
  reverseLogisticsCost: number;
  totalFinancialExposure: number;
  importanceLabel: string;
  confidence: ConfidenceLevel;
  priorityScore: number; // Reproducible rounded sum of weighted factor contributions (0-100)
  rawScoreTotal: number; // Unrounded sum of weighted factor contributions
  scoreBreakdown: ActionScoreFactor[];
  scoringDisclaimer: string;
  rationale: string;
  recommendedFirstStep: string;
  targetModule: ModuleId;
  targetModuleLabel: string;
  linkedEntity: EntityKey;
  linkedRecordIds: string[];
}

export interface ReturnIntelligenceView {
  customerReasons: ReasonExplorerRow[];
  rtoReasons: ReasonExplorerRow[];
  customerReasonSummary: ReasonDistributionSummary;
  rtoReasonSummary: ReasonDistributionSummary;
  byCategory: CategoryReturnRow[];
  byVersion: VersionReturnRow[];
  bySegment: SegmentCohortRow[];
  byGeography: GeographyCohortRow[];
  lifecycleStages: ReturnLifecycleStageRow[];
  qcUnitSummary: QcUnitOutcomeSummary;
  investigationPriorities: ReturnInvestigationPriorityItem[];
  rankedActions: RankedReturnActionItem[];
}

export type RelatedRecordWindowStatus = 'in-window' | 'outside-window' | 'reference';

export interface RecordWindowContext {
  status: RelatedRecordWindowStatus;
  recordDate: string | null;
  windowNote: string;
}

export interface AnnotatedRelatedRecordLink extends RelatedRecordLink {
  windowStatus: RelatedRecordWindowStatus;
  recordDate: string | null;
  windowNote: string;
}

function pickTopEntry(counts: Map<string, number>): { label: string; count: number } {
  let bestLabel = '—';
  let bestCount = 0;
  for (const [k, v] of counts.entries()) {
    if (v > bestCount) {
      bestLabel = k;
      bestCount = v;
    }
  }
  return { label: bestLabel, count: bestCount };
}

/**
 * Pure, deterministic Step 4 Return Intelligence computation built strictly on
 * top of the shared AnalyticsBundle and FilteredAnalyticsSlice.
 */
export function computeReturnIntelligenceView(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): ReturnIntelligenceView {
  // Eligible delivered orders in active slice (exact same rule as computeReturnMetrics)
  const eligibleDeliveredIds = new Set<string>();
  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    if (ful && ful.shipmentStatus === 'Delivered' && ful.rtoStatus === 'None') {
      eligibleDeliveredIds.add(o.orderId);
    }
  }

  const returnByLineItem = new Map(slice.returns.map((r) => [r.lineItemId, r]));

  // =========================================================================
  // 1. ENHANCED REASON EXPLORER (Product, Colour, Channel Associations)
  // =========================================================================
  const reasonAssoc = new Map<
    string,
    {
      products: Map<string, number>;
      colours: Map<string, number>;
      channels: Map<string, number>;
      reverseCost: number;
      sampleIds: string[];
    }
  >();

  for (const r of slice.returns) {
    const li = indexed.lineItemById.get(r.lineItemId);
    const prod = li ? indexed.productById.get(li.productId) : undefined;
    const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
    const rawReason = r.returnReasonCategory?.trim();
    const reasonValue = rawReason && rawReason.length > 0 ? rawReason : 'Unclassified';
    const assocKey = `${r.returnType}|||${reasonValue}`;
    const entry = reasonAssoc.get(assocKey) ?? {
      products: new Map<string, number>(),
      colours: new Map<string, number>(),
      channels: new Map<string, number>(),
      reverseCost: 0,
      sampleIds: [] as string[],
    };
    if (prod) {
      entry.products.set(prod.productName, (entry.products.get(prod.productName) ?? 0) + 1);
      entry.colours.set(prod.colour, (entry.colours.get(prod.colour) ?? 0) + 1);
    }
    entry.channels.set(r.returnChannel, (entry.channels.get(r.returnChannel) ?? 0) + 1);
    entry.reverseCost += rl?.totalReverseCost ?? 0;
    if (entry.sampleIds.length < 25) entry.sampleIds.push(r.returnId);
    reasonAssoc.set(assocKey, entry);
  }

  const mapReasonRow = (stat: AnalyticsBundle['returns']['reasonDistribution'][number]): ReasonExplorerRow => {
    const assoc = reasonAssoc.get(`${stat.returnType}|||${stat.reason}`);
    const topProd = assoc ? pickTopEntry(assoc.products) : { label: '—', count: 0 };
    const topCol = assoc ? pickTopEntry(assoc.colours) : { label: '—', count: 0 };
    const topCh = assoc ? pickTopEntry(assoc.channels) : { label: '—', count: 0 };
    return {
      reason: stat.reason,
      returnType: stat.returnType,
      lineCount: stat.lineCount,
      distinctOrders: stat.distinctOrders,
      units: stat.units,
      denominatorCount: stat.denominatorCount,
      denominatorLabel: stat.denominatorLabel,
      sharePct: stat.sharePct,
      unroundedSharePct: stat.unroundedSharePct,
      refundValue: stat.refundValue,
      reverseLogisticsCost: assoc?.reverseCost ?? 0,
      topProduct: topProd.label,
      topProductCount: topProd.count,
      topColour: topCol.label,
      topColourCount: topCol.count,
      topChannel: topCh.label,
      topChannelCount: topCh.count,
      sampleReturnIds: assoc?.sampleIds.length ? assoc.sampleIds : stat.sampleReturnIds,
    };
  };

  const buildReasonSummary = (
    rows: ReasonExplorerRow[],
    totalLines: number,
    populationLabel: string
  ): ReasonDistributionSummary => {
    if (totalLines <= 0 || rows.length === 0) {
      return {
        totalLines: 0,
        classifiedLines: 0,
        unclassifiedLines: 0,
        exactTotalPct: null,
        displayedRoundedSumPct: null,
        hasRoundingVariance: false,
        roundingNote: null,
      };
    }
    const unclassifiedLines = rows
      .filter((r) => r.reason === 'Unclassified')
      .reduce((s, r) => s + r.lineCount, 0);
    const classifiedLines = totalLines - unclassifiedLines;
    const exactRaw = rows.reduce((s, r) => s + (r.unroundedSharePct ?? 0), 0);
    const exactTotalPct = Number(exactRaw.toFixed(1));
    const displayedRoundedSumPct = Number(
      rows.reduce((s, r) => s + (r.sharePct ?? 0), 0).toFixed(1)
    );
    const hasRoundingVariance = Math.abs(displayedRoundedSumPct - exactTotalPct) >= 0.05;
    const roundingNote = hasRoundingVariance
      ? `Individual ${populationLabel} category percentages are rounded to 1 decimal place without artificial adjustment (displayed sum: ${displayedRoundedSumPct.toFixed(1)}%); exact unrounded total is ${exactTotalPct.toFixed(1)}% across ${classifiedLines.toLocaleString('en-IN')}/${totalLines.toLocaleString('en-IN')} classified lines (${unclassifiedLines} unclassified).`
      : null;

    return {
      totalLines,
      classifiedLines,
      unclassifiedLines,
      exactTotalPct,
      displayedRoundedSumPct,
      hasRoundingVariance,
      roundingNote,
    };
  };

  const customerReasons = bundle.returns.reasonDistribution
    .filter((r) => r.returnType === 'Customer-Initiated Return')
    .map(mapReasonRow);
  const rtoReasons = bundle.returns.reasonDistribution
    .filter((r) => r.returnType === 'Courier RTO')
    .map(mapReasonRow);
  const customerReasonSummary = buildReasonSummary(
    customerReasons,
    bundle.returns.customerReturnLineCount,
    'Customer-Initiated'
  );
  const rtoReasonSummary = buildReasonSummary(
    rtoReasons,
    bundle.returns.rtoLineCount,
    'COD RTO'
  );

  // =========================================================================
  // 2. PRODUCT CATEGORY & PRODUCT VERSION RETURN BREAKDOWNS
  // =========================================================================
  interface DimAcc {
    skus: Set<string>;
    productNames: Set<string>;
    deliveredOrders: Set<string>;
    returnedOrders: Set<string>;
    deliveredUnits: number;
    returnedUnits: number;
    deliveredLines: number;
    returnedLines: number;
    grossDeliveredLineRev: number;
    refundValue: number;
    reasons: Map<string, number>;
    qcGrades: { gradeA: number; gradeB: number; nonResellable: number };
  }

  const newDimAcc = (): DimAcc => ({
    skus: new Set(),
    productNames: new Set(),
    deliveredOrders: new Set(),
    returnedOrders: new Set(),
    deliveredUnits: 0,
    returnedUnits: 0,
    deliveredLines: 0,
    returnedLines: 0,
    grossDeliveredLineRev: 0,
    refundValue: 0,
    reasons: new Map(),
    qcGrades: { gradeA: 0, gradeB: 0, nonResellable: 0 },
  });

  const catAcc = new Map<ProductCategory, DimAcc>();
  const verAcc = new Map<string, DimAcc>();

  for (const li of slice.lineItems) {
    const prod = indexed.productById.get(li.productId);
    if (!prod) continue;
    const isDeliv = eligibleDeliveredIds.has(li.orderId);
    const ret = returnByLineItem.get(li.lineItemId);
    const qc = ret ? indexed.qcByReturnId.get(ret.returnId) : undefined;

    for (const [map, key] of [
      [catAcc, prod.category],
      [verAcc, prod.productVersion],
    ] as [Map<string, DimAcc>, string][]) {
      const a = map.get(key) ?? newDimAcc();
      a.skus.add(prod.sku);
      a.productNames.add(prod.productName);
      if (isDeliv) {
        a.deliveredOrders.add(li.orderId);
        a.deliveredUnits += li.quantity;
        a.deliveredLines += 1;
        a.grossDeliveredLineRev += li.lineRevenue;
      }
      if (ret && ret.returnType === 'Customer-Initiated Return') {
        a.returnedOrders.add(ret.orderId);
        a.returnedUnits += ret.returnedQuantity;
        a.returnedLines += 1;
        a.refundValue += ret.refundAmount;
        a.reasons.set(ret.returnReasonCategory, (a.reasons.get(ret.returnReasonCategory) ?? 0) + 1);
      }
      if (qc) {
        if (qc.qcGrade === 'Grade A') a.qcGrades.gradeA += 1;
        else if (qc.qcGrade === 'Grade B') a.qcGrades.gradeB += 1;
        else a.qcGrades.nonResellable += 1;
      }
      map.set(key, a);
    }
  }

  const byCategory: CategoryReturnRow[] = [...catAcc.entries()]
    .map(([category, a]) => ({
      category,
      skuCount: a.skus.size,
      distinctDeliveredOrders: a.deliveredOrders.size,
      distinctReturnedOrders: a.returnedOrders.size,
      deliveredUnits: a.deliveredUnits,
      returnedUnits: a.returnedUnits,
      deliveredLineItems: a.deliveredLines,
      returnedLineItems: a.returnedLines,
      customerReturnRate: safePercent(a.returnedOrders.size, a.deliveredOrders.size, 1),
      returnUnitRate: safePercent(a.returnedUnits, a.deliveredUnits, 1),
      refundValue: a.refundValue,
      retainedRevenue: Math.max(0, a.grossDeliveredLineRev - a.refundValue),
      topReason: pickTopEntry(a.reasons).label,
      qcGrades: a.qcGrades,
    }))
    .sort((a, b) => (b.customerReturnRate.value ?? -1) - (a.customerReturnRate.value ?? -1));

  const byVersion: VersionReturnRow[] = [...verAcc.entries()]
    .map(([productVersion, a]) => ({
      productVersion,
      skuCount: a.skus.size,
      productNames: [...a.productNames].sort(),
      distinctDeliveredOrders: a.deliveredOrders.size,
      distinctReturnedOrders: a.returnedOrders.size,
      deliveredUnits: a.deliveredUnits,
      returnedUnits: a.returnedUnits,
      customerReturnRate: safePercent(a.returnedOrders.size, a.deliveredOrders.size, 1),
      returnUnitRate: safePercent(a.returnedUnits, a.deliveredUnits, 1),
      refundValue: a.refundValue,
      retainedRevenue: Math.max(0, a.grossDeliveredLineRev - a.refundValue),
      topReason: pickTopEntry(a.reasons).label,
      qcGrades: a.qcGrades,
    }))
    .sort((a, b) => a.productVersion.localeCompare(b.productVersion));

  // =========================================================================
  // 3. CUSTOMER SEGMENT & GEOGRAPHY COHORTS (Non-Causal)
  // =========================================================================
  const custReturnedOrders = new Set<string>();
  const rtoOrderIds = new Set<string>();
  const refundsByOrder = new Map<string, number>();
  const revCostByOrder = new Map<string, number>();

  for (const r of slice.returns) {
    const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
    if (rl) revCostByOrder.set(r.orderId, (revCostByOrder.get(r.orderId) ?? 0) + rl.totalReverseCost);
    if (r.returnType === 'Customer-Initiated Return') {
      custReturnedOrders.add(r.orderId);
      refundsByOrder.set(r.orderId, (refundsByOrder.get(r.orderId) ?? 0) + r.refundAmount);
    } else {
      rtoOrderIds.add(r.orderId);
    }
  }

  interface CohortAcc {
    customers: Set<string>;
    eligibleDelivered: number;
    custReturned: number;
    dispatchedCod: number;
    rtoOrders: number;
    refunds: number;
    reverseCost: number;
    state?: string;
  }

  const segMap = new Map<CustomerSegment, CohortAcc>();
  const geoMap = new Map<string, CohortAcc>();

  for (const o of slice.orders) {
    const cust = indexed.customerById.get(o.customerId);
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    const isDeliv = eligibleDeliveredIds.has(o.orderId);
    const isDispCod = Boolean(o.paymentMode === 'COD' && ful && ful.dispatchDate !== null);
    const isRto = rtoOrderIds.has(o.orderId);
    const ordRefund = refundsByOrder.get(o.orderId) ?? 0;
    const ordRevCost = revCostByOrder.get(o.orderId) ?? 0;

    if (cust) {
      const s = segMap.get(cust.customerSegment) ?? {
        customers: new Set(),
        eligibleDelivered: 0,
        custReturned: 0,
        dispatchedCod: 0,
        rtoOrders: 0,
        refunds: 0,
        reverseCost: 0,
      };
      s.customers.add(o.customerId);
      if (isDeliv) {
        s.eligibleDelivered += 1;
        if (custReturnedOrders.has(o.orderId)) s.custReturned += 1;
      }
      if (isDispCod) {
        s.dispatchedCod += 1;
        if (isRto) s.rtoOrders += 1;
      }
      s.refunds += ordRefund;
      s.reverseCost += ordRevCost;
      segMap.set(cust.customerSegment, s);
    }

    const gKey = `${o.city}|||${o.state}`;
    const g = geoMap.get(gKey) ?? {
      customers: new Set(),
      eligibleDelivered: 0,
      custReturned: 0,
      dispatchedCod: 0,
      rtoOrders: 0,
      refunds: 0,
      reverseCost: 0,
      state: o.state,
    };
    g.customers.add(o.customerId);
    if (isDeliv) {
      g.eligibleDelivered += 1;
      if (custReturnedOrders.has(o.orderId)) g.custReturned += 1;
    }
    if (isDispCod) {
      g.dispatchedCod += 1;
      if (isRto) g.rtoOrders += 1;
    }
    g.refunds += ordRefund;
    g.reverseCost += ordRevCost;
    geoMap.set(gKey, g);
  }

  const bySegment: SegmentCohortRow[] = [...segMap.entries()]
    .map(([segment, s]) => ({
      segment,
      distinctCustomers: s.customers.size,
      eligibleDeliveredOrders: s.eligibleDelivered,
      customerReturnedOrders: s.custReturned,
      customerReturnRate: safePercent(s.custReturned, s.eligibleDelivered, 1),
      dispatchedCodOrders: s.dispatchedCod,
      rtoOrders: s.rtoOrders,
      rtoRate: safePercent(s.rtoOrders, s.dispatchedCod, 1),
      refundValue: s.refunds,
      reverseLogisticsCost: s.reverseCost,
      lowVolumeCaution: s.eligibleDelivered < 25,
    }))
    .sort((a, b) => (b.customerReturnRate.value ?? -1) - (a.customerReturnRate.value ?? -1));

  const byGeography: GeographyCohortRow[] = [...geoMap.entries()]
    .map(([key, g]) => {
      const [city, state] = key.split('|||');
      return {
        city,
        state,
        eligibleDeliveredOrders: g.eligibleDelivered,
        customerReturnedOrders: g.custReturned,
        customerReturnRate: safePercent(g.custReturned, g.eligibleDelivered, 1),
        dispatchedCodOrders: g.dispatchedCod,
        rtoOrders: g.rtoOrders,
        rtoRate: safePercent(g.rtoOrders, g.dispatchedCod, 1),
        refundValue: g.refunds,
        reverseLogisticsCost: g.reverseCost,
        lowVolumeCaution: g.eligibleDelivered < 25,
      };
    })
    .sort((a, b) => b.eligibleDeliveredOrders - a.eligibleDeliveredOrders)
    .slice(0, 12);

  // =========================================================================
  // 4. END-TO-END RETURN LIFECYCLE & UNIT-LEVEL QC SUMMARY
  // =========================================================================
  const totalReturnLines = slice.returns.length;
  const stageBuckets: Record<
    QcLifecycleStatus,
    { cust: number; rto: number; sampleIds: string[] }
  > = {
    'Awaiting Reverse Pickup': { cust: 0, rto: 0, sampleIds: [] },
    'In Reverse Transit': { cust: 0, rto: 0, sampleIds: [] },
    'Awaiting QC': { cust: 0, rto: 0, sampleIds: [] },
    'QC Completed': { cust: 0, rto: 0, sampleIds: [] },
    'QC Not Required': { cust: 0, rto: 0, sampleIds: [] },
    'Return Cancelled / Not Received': { cust: 0, rto: 0, sampleIds: [] },
  };

  let qcCompletedUnits = 0;
  let uninspectedLines = 0;
  let uninspectedUnits = 0;
  let gradeAUnits = 0;
  let gradeBUnits = 0;
  let nonResellableUnits = 0;
  let damagedInTransitLines = 0;
  let damagedInTransitUnits = 0;
  const damagedInTransitSampleIds: string[] = [];

  for (const r of slice.returns) {
    const b = stageBuckets[r.qcLifecycleStatus];
    if (r.returnType === 'Customer-Initiated Return') b.cust += 1;
    else b.rto += 1;
    if (b.sampleIds.length < 25) b.sampleIds.push(r.returnId);

    const qc = indexed.qcByReturnId.get(r.returnId);
    if (qc) {
      qcCompletedUnits += r.returnedQuantity;
      if (qc.qcGrade === 'Grade A') gradeAUnits += r.returnedQuantity;
      else if (qc.qcGrade === 'Grade B') gradeBUnits += r.returnedQuantity;
      else nonResellableUnits += r.returnedQuantity;

      if (
        r.returnReasonCategory === 'Damaged in Transit' ||
        qc.damageCategory === 'Transit Water Damage' ||
        qc.damageCategory === 'Packaging Damaged Only'
      ) {
        damagedInTransitLines += 1;
        damagedInTransitUnits += r.returnedQuantity;
        if (damagedInTransitSampleIds.length < 20) damagedInTransitSampleIds.push(r.returnId);
      }
    } else {
      uninspectedLines += 1;
      uninspectedUnits += r.returnedQuantity;
    }
  }

  const totalCustInitiated = slice.returns.filter((r) => r.returnType === 'Customer-Initiated Return').length;
  const totalCourierRto = slice.returns.filter((r) => r.returnType === 'Courier RTO').length;

  const lifecycleStages: ReturnLifecycleStageRow[] = [
    {
      stageKey: 'initiated',
      label: '1. Return / RTO Initiated',
      description: 'All customer-initiated returns and courier RTO line records created in the active window.',
      totalCount: totalReturnLines,
      customerInitiatedCount: totalCustInitiated,
      courierRtoCount: totalCourierRto,
      sharePct: totalReturnLines > 0 ? 100 : null,
      isUninspected: false,
      sampleReturnIds: slice.returns.slice(0, 25).map((r) => r.returnId),
    },
    {
      stageKey: 'Awaiting Reverse Pickup',
      label: '2. Pickup Pending',
      description: 'Scheduled for doorstep reverse pickup; not yet handed to courier (excluded from QC failure rates).',
      totalCount:
        stageBuckets['Awaiting Reverse Pickup'].cust + stageBuckets['Awaiting Reverse Pickup'].rto,
      customerInitiatedCount: stageBuckets['Awaiting Reverse Pickup'].cust,
      courierRtoCount: stageBuckets['Awaiting Reverse Pickup'].rto,
      sharePct: safePercent(
        stageBuckets['Awaiting Reverse Pickup'].cust + stageBuckets['Awaiting Reverse Pickup'].rto,
        totalReturnLines,
        1
      ).value,
      isUninspected: true,
      sampleReturnIds: stageBuckets['Awaiting Reverse Pickup'].sampleIds,
    },
    {
      stageKey: 'In Reverse Transit',
      label: '3. In Reverse Transit',
      description: 'Currently travelling back to warehouse (excluded from QC failure rates; tracked as blocked capital).',
      totalCount: stageBuckets['In Reverse Transit'].cust + stageBuckets['In Reverse Transit'].rto,
      customerInitiatedCount: stageBuckets['In Reverse Transit'].cust,
      courierRtoCount: stageBuckets['In Reverse Transit'].rto,
      sharePct: safePercent(
        stageBuckets['In Reverse Transit'].cust + stageBuckets['In Reverse Transit'].rto,
        totalReturnLines,
        1
      ).value,
      isUninspected: true,
      sampleReturnIds: stageBuckets['In Reverse Transit'].sampleIds,
    },
    {
      stageKey: 'Awaiting QC',
      label: '4. QC Pending at Warehouse',
      description: 'Physically received at warehouse and queued for inspection (excluded from QC pass/fail denominator).',
      totalCount: stageBuckets['Awaiting QC'].cust + stageBuckets['Awaiting QC'].rto,
      customerInitiatedCount: stageBuckets['Awaiting QC'].cust,
      courierRtoCount: stageBuckets['Awaiting QC'].rto,
      sharePct: safePercent(
        stageBuckets['Awaiting QC'].cust + stageBuckets['Awaiting QC'].rto,
        totalReturnLines,
        1
      ).value,
      isUninspected: true,
      sampleReturnIds: stageBuckets['Awaiting QC'].sampleIds,
    },
    {
      stageKey: 'QC Completed',
      label: '5. QC Completed → Final Disposition',
      description: 'Physically inspected and graded into Grade A (Primary Stock), Grade B (Refurbish/Outlet), or Non-Resellable Write-Off.',
      totalCount: stageBuckets['QC Completed'].cust + stageBuckets['QC Completed'].rto,
      customerInitiatedCount: stageBuckets['QC Completed'].cust,
      courierRtoCount: stageBuckets['QC Completed'].rto,
      sharePct: safePercent(
        stageBuckets['QC Completed'].cust + stageBuckets['QC Completed'].rto,
        totalReturnLines,
        1
      ).value,
      isUninspected: false,
      sampleReturnIds: stageBuckets['QC Completed'].sampleIds,
    },
    {
      stageKey: 'Return Cancelled / Not Received',
      label: '6. Cancelled / QC Not Required',
      description: 'Cancelled return requests, unreceived items, or lines exempt from warehouse QC.',
      totalCount:
        stageBuckets['Return Cancelled / Not Received'].cust +
        stageBuckets['Return Cancelled / Not Received'].rto +
        stageBuckets['QC Not Required'].cust +
        stageBuckets['QC Not Required'].rto,
      customerInitiatedCount:
        stageBuckets['Return Cancelled / Not Received'].cust +
        stageBuckets['QC Not Required'].cust,
      courierRtoCount:
        stageBuckets['Return Cancelled / Not Received'].rto +
        stageBuckets['QC Not Required'].rto,
      sharePct: safePercent(
        stageBuckets['Return Cancelled / Not Received'].cust +
          stageBuckets['Return Cancelled / Not Received'].rto +
          stageBuckets['QC Not Required'].cust +
          stageBuckets['QC Not Required'].rto,
        totalReturnLines,
        1
      ).value,
      isUninspected: true,
      sampleReturnIds: [
        ...stageBuckets['Return Cancelled / Not Received'].sampleIds,
        ...stageBuckets['QC Not Required'].sampleIds,
      ].slice(0, 25),
    },
  ];

  const gradeAStat = bundle.returns.qcGradeDistribution.find((g) => g.grade === 'Grade A');
  const gradeBStat = bundle.returns.qcGradeDistribution.find((g) => g.grade === 'Grade B');
  const nonResStat = bundle.returns.qcGradeDistribution.find((g) => g.grade === 'Non-Resellable');
  const qcCompletedLines = (gradeAStat?.count ?? 0) + (gradeBStat?.count ?? 0) + (nonResStat?.count ?? 0);

  const qcUnitSummary: QcUnitOutcomeSummary = {
    totalReturnedUnits: bundle.returns.customerReturnUnitCount + bundle.returns.rtoUnitCount,
    customerReturnedUnits: bundle.returns.customerReturnUnitCount,
    rtoReturnedUnits: bundle.returns.rtoUnitCount,
    qcCompletedLines,
    qcCompletedUnits,
    uninspectedLines,
    uninspectedUnits,
    gradeA: {
      lines: gradeAStat?.count ?? 0,
      units: gradeAUnits,
      sharePct: gradeAStat?.sharePct ?? null,
      recoveryValue: gradeAStat?.recoveryValue ?? 0,
    },
    gradeB: {
      lines: gradeBStat?.count ?? 0,
      units: gradeBUnits,
      sharePct: gradeBStat?.sharePct ?? null,
      writeDownCost: gradeBStat?.writeDownCost ?? 0,
      recoveryValue: gradeBStat?.recoveryValue ?? 0,
    },
    nonResellable: {
      lines: nonResStat?.count ?? 0,
      units: nonResellableUnits,
      sharePct: nonResStat?.sharePct ?? null,
      writeDownCost: nonResStat?.writeDownCost ?? 0,
    },
    damagedInTransit: {
      lines: damagedInTransitLines,
      units: damagedInTransitUnits,
      shareOfCompletedPct: safePercent(damagedInTransitLines, qcCompletedLines, 1).value,
      sampleReturnIds: damagedInTransitSampleIds,
    },
    resellableUnits: gradeAUnits + gradeBUnits,
    resellableUnitSharePct: safePercent(gradeAUnits + gradeBUnits, qcCompletedUnits, 1),
    totalWriteDownCost: bundle.contribution.returnedInventoryWriteDown,
    estimatedResaleValueMemo: bundle.contribution.qcEstimatedResaleRecoveryValue,
    blockedInventoryCapitalMemo: bundle.contribution.blockedInventoryCapitalAtCogs,
  };

  // =========================================================================
  // 5. RETURN INVESTIGATION PRIORITIES (Deterministic Rules — Section 10)
  // =========================================================================
  const investigationPriorities: ReturnInvestigationPriorityItem[] = [];

  // P1: Laptop Fit Concentration
  const laptopFitReason = customerReasons.find((r) => r.reason === 'Laptop Fit Issue');
  const c28 = bundle.products.byProductName.find((p) => p.productName === 'Commuter 28L');
  if (laptopFitReason && laptopFitReason.lineCount > 0) {
    const flaggedCreatives = bundle.products.commuter28LAudit.flaggedCreatives.length;
    const flaggedListings = bundle.products.commuter28LAudit.flaggedListings.length;
    investigationPriorities.push({
      id: 'RIP-01',
      area: 'Laptop Fit Concentration',
      title: `Laptop Fit Issue Drives ${laptopFitReason.sharePct?.toFixed(1) ?? 'N/A'}% of Customer Return Lines`,
      verifiedPattern: `VERIFIED SYNTHETIC PATTERN: ${laptopFitReason.lineCount} of ${laptopFitReason.denominatorCount} customer-initiated return lines (${laptopFitReason.distinctOrders} orders, ${laptopFitReason.units} units, ${formatInrCompact(laptopFitReason.refundValue)} refunded) cite Laptop Fit Issue. Top associated product is ${laptopFitReason.topProduct} (${laptopFitReason.topProductCount} lines) on ${laptopFitReason.topChannel}. Content audit confirms ${flaggedCreatives} ad creatives and ${flaggedListings} channel PDPs state "Up to 16 inches" vs. Commuter 28L’s 15.6" official spec.`,
      hypothesis: `HYPOTHESIS: Updating 16-inch ad claims and outdated marketplace listings to exact internal compartment dimensions (cm + 15.6" maximum) may reduce avoidable Laptop Fit returns, but causal magnitude requires a controlled pre/post cohort check (correlation with creatives does not prove individual-order causation).`,
      recommendation: `RECOMMENDATION: Standardise laptop-sleeve internal measurements and 15.6" max fit badges across Website, Amazon, Myntra PDPs, and active paid creatives; add an optional fit-check guide before checkout without restricting returns.`,
      evidenceSummary: `${laptopFitReason.lineCount}/${laptopFitReason.denominatorCount} customer return lines · ${formatInrCompact(laptopFitReason.refundValue)} refunds · ${formatInrCompact(laptopFitReason.reverseLogisticsCost)} reverse logistics`,
      metricValue: laptopFitReason.sharePct !== null ? `${laptopFitReason.sharePct.toFixed(1)}%` : 'N/A',
      numerator: laptopFitReason.lineCount,
      denominator: laptopFitReason.denominatorCount,
      denominatorLabel: 'Customer-Initiated Return Lines',
      sampleSize: laptopFitReason.denominatorCount,
      smallSampleWarning: laptopFitReason.lineCount < 30,
      confidence: laptopFitReason.lineCount >= 30 ? 'High' : 'Medium',
      linkedEntity: 'returns',
      linkedRecordIds: laptopFitReason.sampleReturnIds,
      targetModule: 'product-content-audit',
      targetModuleLabel: 'Product & Content Audit',
      contextHint: {
        productName: laptopFitReason.topProduct !== '—' ? laptopFitReason.topProduct : undefined,
        reason: 'Laptop Fit Issue',
        label: 'Investigate Laptop Fit Spec & Listing Claims',
      },
    });
  }

  // P2: Colour Mismatch Concentration
  const colourReason = customerReasons.find((r) => r.reason === 'Colour Mismatch');
  if (colourReason && colourReason.lineCount > 0) {
    investigationPriorities.push({
      id: 'RIP-02',
      area: 'Colour Mismatch Concentration',
      title: `Colour Mismatch Concentrated in ${colourReason.topColour} (${colourReason.sharePct?.toFixed(1) ?? 'N/A'}% of Customer Return Lines)`,
      verifiedPattern: `VERIFIED SYNTHETIC PATTERN: ${colourReason.lineCount} of ${colourReason.denominatorCount} customer return lines (${colourReason.units} units, ${formatInrCompact(colourReason.refundValue)} refunds) record Colour Mismatch. ${colourReason.topColour} accounts for ${colourReason.topColourCount} of those lines, led by ${colourReason.topProduct} on ${colourReason.topChannel}.`,
      hypothesis: `HYPOTHESIS: Warm studio lighting or colour-graded creator reels on ${colourReason.topColour} variants may create shade expectation gaps compared to indoor daylight delivery; requires comparing return rates across updated natural-light PDP imagery.`,
      recommendation: `RECOMMENDATION: Add unretouched natural-light colour swatches and side-by-side shade comparison photos on ${colourReason.topColour} PDPs and offer effortless colour-swap exchanges in Customer Save Centre.`,
      evidenceSummary: `${colourReason.lineCount}/${colourReason.denominatorCount} customer return lines · Top colour: ${colourReason.topColour} (${colourReason.topColourCount})`,
      metricValue: colourReason.sharePct !== null ? `${colourReason.sharePct.toFixed(1)}%` : 'N/A',
      numerator: colourReason.lineCount,
      denominator: colourReason.denominatorCount,
      denominatorLabel: 'Customer-Initiated Return Lines',
      sampleSize: colourReason.denominatorCount,
      smallSampleWarning: colourReason.lineCount < 30,
      confidence: colourReason.lineCount >= 25 ? 'Medium' : 'Low',
      linkedEntity: 'returns',
      linkedRecordIds: colourReason.sampleReturnIds,
      targetModule: 'marketing-profitability',
      targetModuleLabel: 'Marketing Profitability',
      contextHint: {
        colour: colourReason.topColour !== '—' ? colourReason.topColour : undefined,
        reason: 'Colour Mismatch',
        label: `Audit ${colourReason.topColour} Creator & Ad Visuals`,
      },
    });
  }

  // P3: Product-Specific Return Spike
  const topProdLine = [...bundle.products.byProductName]
    .filter((p) => p.distinctDeliveredOrders > 0 && p.customerReturnRate.value !== null)
    .sort((a, b) => (b.customerReturnRate.value ?? 0) - (a.customerReturnRate.value ?? 0))[0];
  if (topProdLine) {
    const sampleProdReturns = bundle.products.bySku
      .filter((s) => s.productName === topProdLine.productName)
      .flatMap((s) => s.sampleReturnIds)
      .slice(0, 12);
    investigationPriorities.push({
      id: 'RIP-03',
      area: 'Product Return Spike',
      title: `${topProdLine.productName} Leads Product-Line Return Rate at ${topProdLine.customerReturnRate.formatted}`,
      verifiedPattern: `VERIFIED SYNTHETIC PATTERN: ${topProdLine.productName} recorded ${topProdLine.distinctReturnedOrders} distinct returned orders out of ${topProdLine.distinctDeliveredOrders} eligible delivered orders (${topProdLine.customerReturnRate.formatted}; Line-Item Rate ${topProdLine.returnLineItemRate.formatted}; Unit Rate ${topProdLine.returnUnitRate.formatted}), driving ${formatInrCompact(topProdLine.refundValue)} in cash refunds${topProdLine.variantOrderOverlapCount > 0 ? ` (${topProdLine.variantOrderOverlapCount} multi-variant baskets reconciled cleanly)` : ''}.`,
      hypothesis: `HYPOTHESIS: Elevated return rate on ${topProdLine.productName} reflects compounding PDP clarity gaps and colour/fit expectations across its SKUs rather than a single defect.`,
      recommendation: `RECOMMENDATION: Prioritise a full SKU-by-SKU merchandising & fit audit on ${topProdLine.productName} (including exact H×W×D diagrams and interior layout photos) and monitor weekly post-update return cohorts.`,
      evidenceSummary: `${topProdLine.distinctReturnedOrders}/${topProdLine.distinctDeliveredOrders} distinct orders · ${topProdLine.unitsReturned}/${topProdLine.unitsSold} units · ${formatInrCompact(topProdLine.refundValue)} refunds`,
      metricValue: topProdLine.customerReturnRate.formatted,
      numerator: topProdLine.distinctReturnedOrders,
      denominator: topProdLine.distinctDeliveredOrders,
      denominatorLabel: `${topProdLine.productName} Eligible Delivered Orders`,
      sampleSize: topProdLine.distinctDeliveredOrders,
      smallSampleWarning: topProdLine.distinctDeliveredOrders < 30,
      confidence: topProdLine.distinctDeliveredOrders >= 50 ? 'High' : 'Medium',
      linkedEntity: 'returns',
      linkedRecordIds: sampleProdReturns,
      targetModule: 'product-content-audit',
      targetModuleLabel: 'Product & Content Audit',
      contextHint: {
        productName: topProdLine.productName,
        label: `Deep-Dive ${topProdLine.productName} SKUs & Content`,
      },
    });
  }

  // P4: Channel-Specific Return Divergence
  const activeChannels = [...bundle.channels]
    .filter((c) => c.eligibleDeliveredOrders > 0 && c.customerReturnRate.value !== null)
    .sort((a, b) => (b.customerReturnRate.value ?? 0) - (a.customerReturnRate.value ?? 0));
  if (activeChannels.length >= 2) {
    const worstCh = activeChannels[0];
    const bestCh = activeChannels[activeChannels.length - 1];
    const gapPP = Number(
      ((worstCh.customerReturnRate.value ?? 0) - (bestCh.customerReturnRate.value ?? 0)).toFixed(1)
    );
    const chReturns = slice.returns
      .filter((r) => r.returnChannel === worstCh.channel && r.returnType === 'Customer-Initiated Return')
      .slice(0, 15)
      .map((r) => r.returnId);
    investigationPriorities.push({
      id: 'RIP-04',
      area: 'Channel Return Divergence',
      title: `${worstCh.channel} Return Rate (${worstCh.customerReturnRate.formatted}) Exceeds ${bestCh.channel} by ${gapPP.toFixed(1)} pp`,
      verifiedPattern: `VERIFIED SYNTHETIC PATTERN: ${worstCh.channel} logged ${worstCh.customerReturnedOrders}/${worstCh.eligibleDeliveredOrders} customer-returned orders (${worstCh.customerReturnRate.formatted}), with ${formatInrCompact(worstCh.refunds)} in cash refunds and ${formatInrCompact(worstCh.reverseLogisticsCost)} in reverse logistics. Separate COD RTO on ${worstCh.channel} is ${worstCh.rtoRate.formatted} (${worstCh.rtoOrders}/${worstCh.dispatchedCodOrders}).`,
      hypothesis: `HYPOTHESIS: Differences in marketplace listing freshness, missing dimension visuals, and fashion-marketplace browsing behaviour may contribute to ${worstCh.channel}’s higher rate—channel alone does not prove causality.`,
      recommendation: `RECOMMENDATION: Refresh outdated ${worstCh.channel} catalog listings, add dimension diagrams to gallery slots 2–3, and track channel-specific refund leakage alongside Executive Overview contribution impact.`,
      evidenceSummary: `${worstCh.customerReturnedOrders}/${worstCh.eligibleDeliveredOrders} delivered orders · ${formatInrCompact(worstCh.refunds)} refunds · ${formatInrCompact(worstCh.reverseLogisticsCost)} reverse cost`,
      metricValue: worstCh.customerReturnRate.formatted,
      numerator: worstCh.customerReturnedOrders,
      denominator: worstCh.eligibleDeliveredOrders,
      denominatorLabel: `${worstCh.channel} Eligible Delivered Orders`,
      sampleSize: worstCh.eligibleDeliveredOrders,
      smallSampleWarning: worstCh.eligibleDeliveredOrders < 30,
      confidence: worstCh.eligibleDeliveredOrders >= 50 ? 'High' : 'Medium',
      linkedEntity: 'returns',
      linkedRecordIds: chReturns,
      targetModule: 'executive-overview',
      targetModuleLabel: 'Executive Overview',
      contextHint: {
        channel: worstCh.channel,
        label: `Review ${worstCh.channel} Portfolio Margin Impact`,
      },
    });
  }

  // P5: First-Time vs Repeat Cohort Difference
  const firstTime = bundle.commerce.newVsRepeatDistribution.find((c) => c.customerType === 'First-Time');
  const repeat = bundle.commerce.newVsRepeatDistribution.find((c) => c.customerType === 'Repeat');
  if (
    firstTime &&
    repeat &&
    firstTime.eligibleDeliveredOrders > 0 &&
    repeat.eligibleDeliveredOrders > 0 &&
    firstTime.customerReturnRate.value !== null &&
    repeat.customerReturnRate.value !== null
  ) {
    const higherCohort =
      firstTime.customerReturnRate.value >= repeat.customerReturnRate.value ? firstTime : repeat;
    const lowerCohort = higherCohort === firstTime ? repeat : firstTime;
    const diffPP = Math.abs(
      Number((firstTime.customerReturnRate.value - repeat.customerReturnRate.value).toFixed(1))
    );
    const cohortSampleIds = slice.returns
      .filter((r) => {
        const c = indexed.customerById.get(r.customerId);
        return c?.customerType === higherCohort.customerType && r.returnType === 'Customer-Initiated Return';
      })
      .slice(0, 15)
      .map((r) => r.returnId);
    investigationPriorities.push({
      id: 'RIP-05',
      area: 'Customer Cohort Difference',
      title: `${higherCohort.customerType} Customers Return at ${higherCohort.customerReturnRate.formatted} vs. ${lowerCohort.customerReturnRate.formatted} for ${lowerCohort.customerType}`,
      verifiedPattern: `VERIFIED SYNTHETIC PATTERN: Across Stage 2.1 audited cohorts, ${higherCohort.customerType} buyers returned ${higherCohort.customerReturnedOrders}/${higherCohort.eligibleDeliveredOrders} delivered orders (${higherCohort.customerReturnRate.formatted}) compared with ${lowerCohort.customerReturnedOrders}/${lowerCohort.eligibleDeliveredOrders} (${lowerCohort.customerReturnRate.formatted}) for ${lowerCohort.customerType} buyers (${diffPP.toFixed(1)} pp spread).`,
      hypothesis:
        higherCohort.customerType === 'First-Time'
          ? `HYPOTHESIS: First-time buyers may have less physical familiarity with Breltz sizing, weight, and compartment capacity—however, cohort differences are observational and may also reflect channel or SKU mix differences.`
          : `HYPOTHESIS: Repeat buyers’ higher observed return rate in this window may reflect broader multi-item basket testing or trying new silhouettes/colourways—cohort differences are strictly observational and may reflect channel or SKU mix.`,
      recommendation: `RECOMMENDATION: Strengthen pre-purchase sizing clarity and post-delivery onboarding guidance (e.g., WhatsApp compartment-fit guide & voluntary exchange options in Customer Save Centre) for ${higherCohort.customerType} shoppers.`,
      evidenceSummary: `${higherCohort.customerReturnedOrders}/${higherCohort.eligibleDeliveredOrders} ${higherCohort.customerType} vs. ${lowerCohort.customerReturnedOrders}/${lowerCohort.eligibleDeliveredOrders} ${lowerCohort.customerType}`,
      metricValue: higherCohort.customerReturnRate.formatted,
      numerator: higherCohort.customerReturnedOrders,
      denominator: higherCohort.eligibleDeliveredOrders,
      denominatorLabel: `${higherCohort.customerType} Eligible Delivered Orders`,
      sampleSize: higherCohort.eligibleDeliveredOrders,
      smallSampleWarning: higherCohort.eligibleDeliveredOrders < 30 || lowerCohort.eligibleDeliveredOrders < 30,
      confidence: higherCohort.eligibleDeliveredOrders >= 50 && lowerCohort.eligibleDeliveredOrders >= 50 ? 'High' : 'Medium',
      linkedEntity: 'returns',
      linkedRecordIds: cohortSampleIds,
      targetModule: 'customer-save-centre',
      targetModuleLabel: 'Customer Save Centre',
      contextHint: {
        label: `Inspect ${higherCohort.customerType} Support & Exchange Queue`,
      },
    });
  }

  // P6: QC Grade B & Non-Resellable Write-Off Exposure
  if (qcUnitSummary.qcCompletedLines > 0) {
    const impairedLines = qcUnitSummary.gradeB.lines + qcUnitSummary.nonResellable.lines;
    const impairedShare = safePercent(impairedLines, qcUnitSummary.qcCompletedLines, 1);
    const impairedIds = [
      ...(nonResStat?.sampleInspectionIds ?? []),
      ...(gradeBStat?.sampleInspectionIds ?? []),
    ].slice(0, 12);
    investigationPriorities.push({
      id: 'RIP-06',
      area: 'QC Grade B & Write-Off Exposure',
      title: `${impairedShare.formatted} of Completed QC Returns Are Grade B or Non-Resellable (${formatInrCompact(qcUnitSummary.totalWriteDownCost)} Modelled Write-Down)`,
      verifiedPattern: `VERIFIED SYNTHETIC PATTERN: Of ${qcUnitSummary.qcCompletedLines} completed QC inspections (${qcUnitSummary.qcCompletedUnits} units), ${qcUnitSummary.gradeB.lines} graded Grade B (${qcUnitSummary.gradeB.units} units) and ${qcUnitSummary.nonResellable.lines} graded Non-Resellable (${qcUnitSummary.nonResellable.units} units), including ${qcUnitSummary.damagedInTransit.lines} transit/packaging-damaged returns. Modelled inventory write-down is ${formatInrCompact(qcUnitSummary.totalWriteDownCost)} under FIN-ASSUMP-03. ${qcUnitSummary.uninspectedLines} uninspected returns are excluded from this denominator.`,
      hypothesis: `HYPOTHESIS: Protective transit polybags/carton reinforcement and clearer unboxing/repacking instructions for return pickups could shift a share of Grade B scuffs and transit-damaged items back to Grade A.`,
      recommendation: `RECOMMENDATION: Audit transit-damage and Grade B scuff root causes by courier partner in Operations & Reverse Logistics, and validate the 40% Grade-B impairment assumption with Breltz Finance in Settings & Governance.`,
      evidenceSummary: `${impairedLines}/${qcUnitSummary.qcCompletedLines} completed QC inspections · Write-down ${formatInrCompact(qcUnitSummary.totalWriteDownCost)} · Resale memo ${formatInrCompact(qcUnitSummary.estimatedResaleValueMemo)}`,
      metricValue: impairedShare.formatted,
      numerator: impairedLines,
      denominator: qcUnitSummary.qcCompletedLines,
      denominatorLabel: 'Completed QC Inspections Only',
      sampleSize: qcUnitSummary.qcCompletedLines,
      smallSampleWarning: qcUnitSummary.qcCompletedLines < 30,
      confidence: qcUnitSummary.qcCompletedLines >= 30 ? 'Medium' : 'Low',
      linkedEntity: 'qcInspections',
      linkedRecordIds: impairedIds,
      targetModule: 'operations-reverse-logistics',
      targetModuleLabel: 'Operations & Reverse Logistics',
      contextHint: {
        label: 'Inspect QC Grade B & Transit-Damage Warehouse Queue',
      },
    });
  }

  // P7: Reverse Logistics Bottleneck
  if (totalReturnLines > 0) {
    const pendingTotal =
      stageBuckets['Awaiting Reverse Pickup'].cust +
      stageBuckets['Awaiting Reverse Pickup'].rto +
      stageBuckets['In Reverse Transit'].cust +
      stageBuckets['In Reverse Transit'].rto +
      stageBuckets['Awaiting QC'].cust +
      stageBuckets['Awaiting QC'].rto;
    const pendingShare = safePercent(pendingTotal, totalReturnLines, 1);
    const pendingSampleIds = [
      ...stageBuckets['Awaiting Reverse Pickup'].sampleIds,
      ...stageBuckets['In Reverse Transit'].sampleIds,
      ...stageBuckets['Awaiting QC'].sampleIds,
    ].slice(0, 15);
    investigationPriorities.push({
      id: 'RIP-07',
      area: 'Reverse Logistics Bottleneck',
      title: `${pendingTotal} Returns (${pendingShare.formatted}) Still in Reverse Pipeline · Avg Transit ${bundle.returns.avgReverseTransitDays.formatted}`,
      verifiedPattern: `VERIFIED SYNTHETIC PATTERN: ${pendingTotal} of ${totalReturnLines} return lines are currently uninspected (${stageBuckets['Awaiting Reverse Pickup'].cust + stageBuckets['Awaiting Reverse Pickup'].rto} pickup pending, ${stageBuckets['In Reverse Transit'].cust + stageBuckets['In Reverse Transit'].rto} in reverse transit, ${stageBuckets['Awaiting QC'].cust + stageBuckets['Awaiting QC'].rto} awaiting QC), tying up ${formatInrCompact(qcUnitSummary.blockedInventoryCapitalMemo)} in blocked inventory capital at COGS. Average reverse transit is ${bundle.returns.avgReverseTransitDays.formatted} and total reverse logistics cost is ${formatInrCompact(bundle.returns.totalReverseLogisticsCost)}.`,
      hypothesis: `HYPOTHESIS: Pickup delays and multi-day QC queues extend working-capital lockup and increase follow-up "Refund Status" support tickets, especially on long-haul lanes.`,
      recommendation: `RECOMMENDATION: Track courier pickup SLA exceptions and warehouse QC turnaround separately by partner in Operations & Reverse Logistics to clear pending-QC inventory back into Grade A stock faster.`,
      evidenceSummary: `${pendingTotal}/${totalReturnLines} uninspected lines · Blocked COGS ${formatInrCompact(qcUnitSummary.blockedInventoryCapitalMemo)} · Avg blocked ${bundle.returns.avgInventoryBlockedDays.formatted}`,
      metricValue: pendingShare.formatted,
      numerator: pendingTotal,
      denominator: totalReturnLines,
      denominatorLabel: 'Total Return & RTO Lines',
      sampleSize: totalReturnLines,
      smallSampleWarning: totalReturnLines < 30,
      confidence: totalReturnLines >= 30 ? 'High' : 'Low',
      linkedEntity: 'returns',
      linkedRecordIds: pendingSampleIds,
      targetModule: 'operations-reverse-logistics',
      targetModuleLabel: 'Operations & Reverse Logistics',
      contextHint: {
        label: 'Inspect Reverse Pickup & Pending QC Queue',
      },
    });
  }

  // =========================================================================
  // 6. BUSINESS ACTION PRIORITISATION RANKING (Section 11 — Fully Explainable)
  // Deterministic 5-factor weighted model summing to 100% weight with zero
  // arbitrary offsets:
  //   - Return Volume Share:          20%
  //   - Return / Impairment Rate:     25%
  //   - Financial Exposure Share:     30%
  //   - Strategic Importance Tier:    15%
  //   - Evidence Confidence:          10%
  // =========================================================================
  const SCORING_DISCLAIMER =
    'Deterministic priority-ranking aid derived from synthetic prototype metrics (sum of weighted normalised factors). Does not represent forecasted financial savings or audited ROI.';

  const CONFIDENCE_SCORE_100: Record<ConfidenceLevel, number> = {
    High: 100,
    Medium: 70,
    Low: 40,
  };

  const totalPortfolioLeakage = Math.max(
    1,
    bundle.contribution.returnRelatedCostLeakage.totalLeakage
  );

  const buildFactor = (
    factorId: ActionScoreFactor['factorId'],
    label: string,
    weightPct: number,
    observedValue: string,
    rawNormalised: number,
    formulaNote: string
  ): ActionScoreFactor => {
    const normalisedScore = Number(Math.max(0, Math.min(100, rawNormalised)).toFixed(1));
    const weightedContribution = Number(((normalisedScore * weightPct) / 100).toFixed(1));
    return {
      factorId,
      label,
      weightPct,
      observedValue,
      normalisedScore,
      weightedContribution,
      formulaNote,
    };
  };

  const computeWeightedScore = (factors: ActionScoreFactor[]) => {
    const rawScoreTotal = Number(
      factors.reduce((sum, f) => sum + f.weightedContribution, 0).toFixed(1)
    );
    const priorityScore = Math.min(100, Math.max(0, Math.round(rawScoreTotal)));
    return { rawScoreTotal, priorityScore };
  };

  const rawActionCandidates: Omit<RankedReturnActionItem, 'rank'>[] = [];

  // Candidate A: Commuter 28L Laptop Fit & Spec Alignment
  if (c28 && c28.distinctReturnedOrders > 0) {
    const c28RevCost = slice.returns.reduce((sum, r) => {
      const li = indexed.lineItemById.get(r.lineItemId);
      const p = li ? indexed.productById.get(li.productId) : undefined;
      if (p?.productName !== 'Commuter 28L') return sum;
      return sum + (indexed.reverseLogisticsByReturnId.get(r.returnId)?.totalReverseCost ?? 0);
    }, 0);
    const totalExposure = c28.refundValue + c28RevCost;
    const volSharePct =
      bundle.returns.customerReturnOrderCount > 0
        ? (c28.distinctReturnedOrders / bundle.returns.customerReturnOrderCount) * 100
        : 0;
    const exposureSharePct = (totalExposure / totalPortfolioLeakage) * 100;
    const rateVal = c28.customerReturnRate.value ?? 0;
    const conf: ConfidenceLevel = c28.distinctDeliveredOrders >= 50 ? 'High' : 'Medium';

    const scoreBreakdown: ActionScoreFactor[] = [
      buildFactor(
        'volume',
        'Return Volume Share',
        20,
        `${c28.distinctReturnedOrders}/${bundle.returns.customerReturnOrderCount} cust. returned orders (${volSharePct.toFixed(1)}%)`,
        volSharePct * 2,
        'min(100, share of customer-returned orders × 2)'
      ),
      buildFactor(
        'rate',
        'Return Rate Intensity',
        25,
        `${c28.customerReturnRate.formatted} (${c28.distinctReturnedOrders}/${c28.distinctDeliveredOrders} delivered orders)`,
        (rateVal / 35) * 100,
        'min(100, observed return rate ÷ 35% benchmark × 100)'
      ),
      buildFactor(
        'exposure',
        'Financial Exposure Share',
        30,
        `${formatInrCompact(totalExposure)} (${exposureSharePct.toFixed(1)}% of ${formatInrCompact(totalPortfolioLeakage)} leakage)`,
        exposureSharePct * 2,
        'min(100, (refunds + reverse cost) ÷ total return leakage × 200)'
      ),
      buildFactor(
        'importance',
        'Strategic Importance',
        15,
        'Tier 1 — Hero Product Line',
        100,
        'Fixed governance tier: Hero SKU with highest revenue concentration (100/100)'
      ),
      buildFactor(
        'confidence',
        'Evidence Confidence',
        10,
        `${conf} (n = ${c28.distinctDeliveredOrders} delivered orders)`,
        CONFIDENCE_SCORE_100[conf],
        'High = 100 (n ≥ 50), Medium = 70, Low = 40'
      ),
    ];
    const { rawScoreTotal, priorityScore } = computeWeightedScore(scoreBreakdown);

    rawActionCandidates.push({
      id: 'ACT-01',
      issueTitle: 'Commuter 28L Laptop-Fit & Spec Expectation Alignment',
      scopeLabel: 'Hero Product Line · Website / Amazon / Myntra',
      returnVolume: c28.distinctReturnedOrders,
      volumeUnit: 'distinct orders',
      numerator: c28.distinctReturnedOrders,
      denominator: c28.distinctDeliveredOrders,
      denominatorLabel: 'eligible delivered orders',
      returnRateFormatted: c28.customerReturnRate.formatted,
      returnRateValue: c28.customerReturnRate.value,
      refundExposure: c28.refundValue,
      reverseLogisticsCost: c28RevCost,
      totalFinancialExposure: totalExposure,
      importanceLabel: 'Hero Product Line (Highest Revenue Concentration)',
      confidence: conf,
      priorityScore,
      rawScoreTotal,
      scoreBreakdown,
      scoringDisclaimer: SCORING_DISCLAIMER,
      rationale: `Combines high order volume (${c28.distinctReturnedOrders}/${c28.distinctDeliveredOrders} distinct orders), verified 16" vs. 15.6" claim mismatch across creatives/PDPs, and ${formatInrCompact(c28.refundValue)} in direct refund exposure.`,
      recommendedFirstStep:
        'Correct 16" laptop claims to 15.6" + exact internal cm dimensions across creatives and PDPs; never restrict return eligibility.',
      targetModule: 'product-content-audit',
      targetModuleLabel: 'Product & Content Audit',
      linkedEntity: 'returns',
      linkedRecordIds: bundle.products.bySku
        .filter((s) => s.productName === 'Commuter 28L')
        .flatMap((s) => s.sampleReturnIds)
        .slice(0, 15),
    });
  }

  // Candidate B: Highest-Return Marketplace Channel (Myntra)
  const myntraCh = bundle.channels.find((c) => c.channel === 'Myntra');
  if (myntraCh && myntraCh.customerReturnedOrders > 0) {
    const totalExposure = myntraCh.refunds + myntraCh.reverseLogisticsCost;
    const volSharePct =
      bundle.returns.customerReturnOrderCount > 0
        ? (myntraCh.customerReturnedOrders / bundle.returns.customerReturnOrderCount) * 100
        : 0;
    const exposureSharePct = (totalExposure / totalPortfolioLeakage) * 100;
    const rateVal = myntraCh.customerReturnRate.value ?? 0;
    const conf: ConfidenceLevel = myntraCh.eligibleDeliveredOrders >= 50 ? 'High' : 'Medium';

    const scoreBreakdown: ActionScoreFactor[] = [
      buildFactor(
        'volume',
        'Return Volume Share',
        20,
        `${myntraCh.customerReturnedOrders}/${bundle.returns.customerReturnOrderCount} cust. returned orders (${volSharePct.toFixed(1)}%)`,
        volSharePct * 2,
        'min(100, share of customer-returned orders × 2)'
      ),
      buildFactor(
        'rate',
        'Return Rate Intensity',
        25,
        `${myntraCh.customerReturnRate.formatted} (${myntraCh.customerReturnedOrders}/${myntraCh.eligibleDeliveredOrders} delivered orders)`,
        (rateVal / 35) * 100,
        'min(100, observed channel return rate ÷ 35% benchmark × 100)'
      ),
      buildFactor(
        'exposure',
        'Financial Exposure Share',
        30,
        `${formatInrCompact(totalExposure)} (${exposureSharePct.toFixed(1)}% of ${formatInrCompact(totalPortfolioLeakage)} leakage)`,
        exposureSharePct * 2,
        'min(100, (refunds + reverse cost) ÷ total return leakage × 200)'
      ),
      buildFactor(
        'importance',
        'Strategic Importance',
        15,
        'Tier 2 — Highest Return-Rate Channel',
        85,
        'Fixed governance tier: Marketplace channel with elevated return spread (85/100)'
      ),
      buildFactor(
        'confidence',
        'Evidence Confidence',
        10,
        `${conf} (n = ${myntraCh.eligibleDeliveredOrders} delivered orders)`,
        CONFIDENCE_SCORE_100[conf],
        'High = 100 (n ≥ 50), Medium = 70, Low = 40'
      ),
    ];
    const { rawScoreTotal, priorityScore } = computeWeightedScore(scoreBreakdown);

    const myntraReturns = slice.returns
      .filter((r) => r.returnChannel === 'Myntra' && r.returnType === 'Customer-Initiated Return')
      .slice(0, 15)
      .map((r) => r.returnId);
    rawActionCandidates.push({
      id: 'ACT-02',
      issueTitle: 'Myntra Outdated Listings & Size/Appearance Clarity Overhaul',
      scopeLabel: 'Channel: Myntra',
      returnVolume: myntraCh.customerReturnedOrders,
      volumeUnit: 'returned orders',
      numerator: myntraCh.customerReturnedOrders,
      denominator: myntraCh.eligibleDeliveredOrders,
      denominatorLabel: 'eligible delivered orders',
      returnRateFormatted: myntraCh.customerReturnRate.formatted,
      returnRateValue: myntraCh.customerReturnRate.value,
      refundExposure: myntraCh.refunds,
      reverseLogisticsCost: myntraCh.reverseLogisticsCost,
      totalFinancialExposure: totalExposure,
      importanceLabel: 'Highest Return-Rate Marketplace Channel',
      confidence: conf,
      priorityScore,
      rawScoreTotal,
      scoreBreakdown,
      scoringDisclaimer: SCORING_DISCLAIMER,
      rationale: `Highest channel customer return rate (${myntraCh.customerReturnRate.formatted} across ${myntraCh.eligibleDeliveredOrders} delivered orders) with ${formatInrCompact(myntraCh.refunds)} refunds and ${formatInrCompact(myntraCh.reverseLogisticsCost)} reverse logistics spend.`,
      recommendedFirstStep:
        'Update outdated Myntra PDP titles, dimension tables, and lifestyle scale shots so shoppers accurately judge bag size before ordering.',
      targetModule: 'product-content-audit',
      targetModuleLabel: 'Product & Content Audit',
      linkedEntity: 'returns',
      linkedRecordIds: myntraReturns,
    });
  }

  // Candidate C: COD RTO Prevention (Strictly Operational — Separated from Customer Returns)
  if (bundle.returns.rtoOrderCount > 0) {
    const rtoCost =
      bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost +
      slice.returns.reduce((s, r) => {
        if (r.returnType !== 'Courier RTO') return s;
        return s + (indexed.reverseLogisticsByReturnId.get(r.returnId)?.totalReverseCost ?? 0);
      }, 0);
    const totalAllReturnOrders = Math.max(
      1,
      bundle.returns.customerReturnOrderCount + bundle.returns.rtoOrderCount
    );
    const volSharePct = (bundle.returns.rtoOrderCount / totalAllReturnOrders) * 100;
    const exposureSharePct = (rtoCost / totalPortfolioLeakage) * 100;
    const rateVal = bundle.returns.rtoRate.value ?? 0;
    const conf: ConfidenceLevel = bundle.commerce.dispatchedCodOrderCount >= 50 ? 'High' : 'Medium';

    const scoreBreakdown: ActionScoreFactor[] = [
      buildFactor(
        'volume',
        'Return Volume Share',
        20,
        `${bundle.returns.rtoOrderCount}/${totalAllReturnOrders} total return/RTO orders (${volSharePct.toFixed(1)}%)`,
        volSharePct * 2,
        'min(100, RTO share of combined return + RTO orders × 2)'
      ),
      buildFactor(
        'rate',
        'COD RTO Rate Intensity',
        25,
        `${bundle.returns.rtoRate.formatted} (${bundle.returns.rtoOrderCount}/${bundle.commerce.dispatchedCodOrderCount} dispatched COD)`,
        (rateVal / 35) * 100,
        'min(100, observed COD RTO rate ÷ 35% benchmark × 100)'
      ),
      buildFactor(
        'exposure',
        'Financial Exposure Share',
        30,
        `${formatInrCompact(rtoCost)} (${exposureSharePct.toFixed(1)}% of ${formatInrCompact(totalPortfolioLeakage)} leakage)`,
        exposureSharePct * 2,
        'min(100, (lost forward freight + RTO reverse cost) ÷ total return leakage × 200)'
      ),
      buildFactor(
        'importance',
        'Strategic Importance',
        15,
        'Tier 2 — Pure Operational Freight Loss',
        80,
        'Fixed governance tier: Direct freight loss with ₹0 realised revenue (80/100)'
      ),
      buildFactor(
        'confidence',
        'Evidence Confidence',
        10,
        `${conf} (n = ${bundle.commerce.dispatchedCodOrderCount} dispatched COD orders)`,
        CONFIDENCE_SCORE_100[conf],
        'High = 100 (n ≥ 50), Medium = 70, Low = 40'
      ),
    ];
    const { rawScoreTotal, priorityScore } = computeWeightedScore(scoreBreakdown);

    const rtoSample = slice.returns
      .filter((r) => r.returnType === 'Courier RTO')
      .slice(0, 15)
      .map((r) => r.returnId);
    rawActionCandidates.push({
      id: 'ACT-03',
      issueTitle: 'COD RTO Pre-Dispatch Confirmation & Courier Lane Triage',
      scopeLabel: 'Operational COD RTO (Excluded from Customer Returns)',
      returnVolume: bundle.returns.rtoOrderCount,
      volumeUnit: 'RTO orders',
      numerator: bundle.returns.rtoOrderCount,
      denominator: bundle.commerce.dispatchedCodOrderCount,
      denominatorLabel: 'dispatched COD orders',
      returnRateFormatted: bundle.returns.rtoRate.formatted,
      returnRateValue: bundle.returns.rtoRate.value,
      refundExposure: 0, // Unpaid COD RTO has ₹0 cash refund
      reverseLogisticsCost: rtoCost,
      totalFinancialExposure: rtoCost,
      importanceLabel: 'Pure Margin Leakage (Lost Forward + Reverse Freight)',
      confidence: conf,
      priorityScore,
      rawScoreTotal,
      scoreBreakdown,
      scoringDisclaimer: SCORING_DISCLAIMER,
      rationale: `${bundle.returns.rtoOrderCount}/${bundle.commerce.dispatchedCodOrderCount} dispatched COD shipments (${bundle.returns.rtoRate.formatted}) failed before delivery, incurring ${formatInrCompact(bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost)} lost forward freight plus reverse transit costs with ₹0 revenue realised.`,
      recommendedFirstStep:
        'Deploy optional WhatsApp address/intent confirmation on high-RTO COD pincodes and review carrier delivery-attempt SLA.',
      targetModule: 'operations-reverse-logistics',
      targetModuleLabel: 'Operations & Reverse Logistics',
      linkedEntity: 'returns',
      linkedRecordIds: rtoSample,
    });
  }

  // Candidate D: Colour Mismatch Photography & Voluntary Exchange Workflow
  if (colourReason && colourReason.lineCount > 0) {
    const totalExposure = colourReason.refundValue + colourReason.reverseLogisticsCost;
    const volSharePct = colourReason.unroundedSharePct ?? 0;
    const exposureSharePct = (totalExposure / totalPortfolioLeakage) * 100;
    const conf: ConfidenceLevel = colourReason.lineCount >= 25 ? 'Medium' : 'Low';

    const scoreBreakdown: ActionScoreFactor[] = [
      buildFactor(
        'volume',
        'Return Volume Share',
        20,
        `${colourReason.lineCount}/${colourReason.denominatorCount} cust. return lines (${volSharePct.toFixed(1)}%)`,
        volSharePct * 2,
        'min(100, Colour Mismatch share of customer return lines × 2)'
      ),
      buildFactor(
        'rate',
        'Reason Share Intensity',
        25,
        `${colourReason.sharePct !== null ? `${colourReason.sharePct.toFixed(1)}%` : 'N/A'} (${colourReason.lineCount}/${colourReason.denominatorCount} cust. lines)`,
        (volSharePct / 35) * 100,
        'min(100, reason share ÷ 35% benchmark × 100)'
      ),
      buildFactor(
        'exposure',
        'Financial Exposure Share',
        30,
        `${formatInrCompact(totalExposure)} (${exposureSharePct.toFixed(1)}% of ${formatInrCompact(totalPortfolioLeakage)} leakage)`,
        exposureSharePct * 2,
        'min(100, (refunds + reverse cost) ÷ total return leakage × 200)'
      ),
      buildFactor(
        'importance',
        'Strategic Importance',
        15,
        'Tier 3 — Visual Expectation Gap',
        75,
        'Fixed governance tier: Avoidable colour-expectation gap across PDP & reels (75/100)'
      ),
      buildFactor(
        'confidence',
        'Evidence Confidence',
        10,
        `${conf} (n = ${colourReason.lineCount} colour-mismatch lines)`,
        CONFIDENCE_SCORE_100[conf],
        'High = 100, Medium = 70 (n ≥ 25), Low = 40'
      ),
    ];
    const { rawScoreTotal, priorityScore } = computeWeightedScore(scoreBreakdown);

    rawActionCandidates.push({
      id: 'ACT-04',
      issueTitle: `${colourReason.topColour} Colour Calibration & Daylight Photography Upgrade`,
      scopeLabel: `Reason: Colour Mismatch · Top Colour: ${colourReason.topColour}`,
      returnVolume: colourReason.lineCount,
      volumeUnit: 'return lines',
      numerator: colourReason.lineCount,
      denominator: colourReason.denominatorCount,
      denominatorLabel: 'customer-initiated return lines',
      returnRateFormatted: colourReason.sharePct !== null ? `${colourReason.sharePct.toFixed(1)}% share` : 'N/A',
      returnRateValue: colourReason.sharePct,
      refundExposure: colourReason.refundValue,
      reverseLogisticsCost: colourReason.reverseLogisticsCost,
      totalFinancialExposure: totalExposure,
      importanceLabel: 'Avoidable Visual Expectation Gap',
      confidence: conf,
      priorityScore,
      rawScoreTotal,
      scoreBreakdown,
      scoringDisclaimer: SCORING_DISCLAIMER,
      rationale: `Colour Mismatch accounts for ${colourReason.lineCount}/${colourReason.denominatorCount} customer return lines (${formatInrCompact(colourReason.refundValue)} refunds), heavily concentrated in ${colourReason.topColour} (${colourReason.topColourCount} lines).`,
      recommendedFirstStep:
        'Replace studio-tinted swatches with daylight colour comparisons and offer frictionless voluntary colour exchanges in Customer Save Centre.',
      targetModule: 'customer-save-centre',
      targetModuleLabel: 'Customer Save Centre',
      linkedEntity: 'returns',
      linkedRecordIds: colourReason.sampleReturnIds,
    });
  }

  // Candidate E: QC Grade B / Transit-Damage Packaging Protection
  if (qcUnitSummary.totalWriteDownCost > 0) {
    const damagedVol = qcUnitSummary.gradeB.lines + qcUnitSummary.nonResellable.lines;
    const impairedRate = safePercent(damagedVol, qcUnitSummary.qcCompletedLines, 1);
    const totalExposure = qcUnitSummary.totalWriteDownCost + bundle.returns.returnProcessingCost;
    const volSharePct =
      bundle.returns.totalReturnRecordCount > 0
        ? (damagedVol / bundle.returns.totalReturnRecordCount) * 100
        : 0;
    const exposureSharePct = (totalExposure / totalPortfolioLeakage) * 100;
    const conf: ConfidenceLevel = qcUnitSummary.qcCompletedLines >= 30 ? 'Medium' : 'Low';

    const scoreBreakdown: ActionScoreFactor[] = [
      buildFactor(
        'volume',
        'Impaired Return Volume Share',
        20,
        `${damagedVol}/${bundle.returns.totalReturnRecordCount} return lines (${volSharePct.toFixed(1)}%)`,
        volSharePct * 2,
        'min(100, impaired QC lines ÷ total return lines × 200)'
      ),
      buildFactor(
        'rate',
        'QC Impairment Rate Intensity',
        25,
        `${impairedRate.formatted} (${damagedVol}/${qcUnitSummary.qcCompletedLines} completed QC)`,
        ((impairedRate.value ?? 0) / 35) * 100,
        'min(100, (Grade B + Non-Resellable) ÷ completed QC ÷ 35% × 100)'
      ),
      buildFactor(
        'exposure',
        'Financial Exposure Share',
        30,
        `${formatInrCompact(totalExposure)} (${exposureSharePct.toFixed(1)}% of ${formatInrCompact(totalPortfolioLeakage)} leakage)`,
        exposureSharePct * 2,
        'min(100, (write-down + processing cost) ÷ total return leakage × 200)'
      ),
      buildFactor(
        'importance',
        'Strategic Importance',
        15,
        'Tier 3 — Inventory Recovery & Working Capital',
        70,
        'Fixed governance tier: Direct COGS write-off & blocked stock reduction (70/100)'
      ),
      buildFactor(
        'confidence',
        'Evidence Confidence',
        10,
        `${conf} (n = ${qcUnitSummary.qcCompletedLines} completed QC inspections; FIN-ASSUMP-03)`,
        CONFIDENCE_SCORE_100[conf],
        'Medium = 70 (includes modelled 40% Grade-B impairment assumption), Low = 40'
      ),
    ];
    const { rawScoreTotal, priorityScore } = computeWeightedScore(scoreBreakdown);

    rawActionCandidates.push({
      id: 'ACT-05',
      issueTitle: 'Reverse Packaging Protection & QC Turnaround Acceleration',
      scopeLabel: 'Warehouse QC & Reverse Transit',
      returnVolume: damagedVol,
      volumeUnit: 'impaired QC lines',
      numerator: damagedVol,
      denominator: qcUnitSummary.qcCompletedLines,
      denominatorLabel: 'completed QC inspections',
      returnRateFormatted: impairedRate.formatted,
      returnRateValue: impairedRate.value,
      refundExposure: qcUnitSummary.totalWriteDownCost, // Inventory impairment exposure
      reverseLogisticsCost: bundle.returns.returnProcessingCost,
      totalFinancialExposure: totalExposure,
      importanceLabel: 'Direct Inventory Write-Off & Working Capital Recovery',
      confidence: conf,
      priorityScore,
      rawScoreTotal,
      scoreBreakdown,
      scoringDisclaimer: SCORING_DISCLAIMER,
      rationale: `${damagedVol}/${qcUnitSummary.qcCompletedLines} inspected returns graded Grade B or Non-Resellable (${formatInrCompact(qcUnitSummary.totalWriteDownCost)} modelled COGS write-down under FIN-ASSUMP-03), while ${formatInrCompact(qcUnitSummary.blockedInventoryCapitalMemo)} sits blocked awaiting pickup/QC.`,
      recommendedFirstStep:
        'Upgrade reusable return-shipping polybags to curb transit scuffs and accelerate warehouse QC intake SLA.',
      targetModule: 'operations-reverse-logistics',
      targetModuleLabel: 'Operations & Reverse Logistics',
      linkedEntity: 'returns',
      linkedRecordIds: qcUnitSummary.damagedInTransit.sampleReturnIds,
    });
  }

  const rankedActions: RankedReturnActionItem[] = rawActionCandidates
    .sort((a, b) => b.priorityScore - a.priorityScore || b.totalFinancialExposure - a.totalFinancialExposure)
    .map((item, idx) => ({ ...item, rank: idx + 1 }));

  return {
    customerReasons,
    rtoReasons,
    customerReasonSummary,
    rtoReasonSummary,
    byCategory,
    byVersion,
    bySegment,
    byGeography,
    lifecycleStages,
    qcUnitSummary,
    investigationPriorities,
    rankedActions,
  };
}

// ============================================================================
// DRILL-DOWN REPORTING-WINDOW CONTEXT CLASSIFICATION (PURE & DETERMINISTIC)
// Ensures relational traversal distinguishes records inside the active
// reporting window from historical / outside-window records without ever
// expanding the active analytical population.
// ============================================================================

function isIsoWithinWindow(isoDate: string, window: AnalyticsDateWindow): boolean {
  return isoDate >= window.startDate && isoDate <= window.endDate;
}

export function getRecordWindowContext(
  entityKey: EntityKey,
  recordId: string,
  dateWindow: AnalyticsDateWindow,
  indexed: IndexedDataset
): RecordWindowContext {
  const windowLabel = `${dateWindow.startDate} → ${dateWindow.endDate}`;

  switch (entityKey) {
    case 'orders': {
      const ord = indexed.orderById.get(recordId);
      if (!ord) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const inWin = isIsoWithinWindow(ord.orderDate, dateWindow);
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: ord.orderDate,
        windowNote: inWin
          ? `Order date ${ord.orderDate} is inside active window (${windowLabel}).`
          : `Historical / outside active window (${ord.orderDate} outside ${windowLabel}) — relational context only, excluded from active metrics.`,
      };
    }

    case 'returns': {
      const ret = indexed.dataset.returns.find((r) => r.returnId === recordId);
      if (!ret) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const ord = indexed.orderById.get(ret.orderId);
      const retInWin = isIsoWithinWindow(ret.returnInitiatedDate, dateWindow);
      const ordInWin = ord ? isIsoWithinWindow(ord.orderDate, dateWindow) : true;
      const inWin = retInWin && ordInWin;
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: ret.returnInitiatedDate,
        windowNote: inWin
          ? `Return initiated ${ret.returnInitiatedDate} (order ${ord?.orderDate ?? '—'}) is inside active window (${windowLabel}).`
          : `Outside active window (return ${ret.returnInitiatedDate}, order ${ord?.orderDate ?? '—'} vs. ${windowLabel}) — excluded from active calculations.`,
      };
    }

    case 'supportTickets': {
      const tkt = indexed.dataset.supportTickets.find((t) => t.ticketId === recordId);
      if (!tkt) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const inWin = isIsoWithinWindow(tkt.ticketDate, dateWindow);
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: tkt.ticketDate,
        windowNote: inWin
          ? `Ticket date ${tkt.ticketDate} is inside active window (${windowLabel}).`
          : `Outside active window (${tkt.ticketDate} outside ${windowLabel}) — relational context only, excluded from active metrics.`,
      };
    }

    case 'qcInspections': {
      const qc = indexed.dataset.qcInspections.find((q) => q.inspectionId === recordId);
      if (!qc) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const ret = indexed.dataset.returns.find((r) => r.returnId === qc.returnId);
      const ord = ret ? indexed.orderById.get(ret.orderId) : undefined;
      const inWin = Boolean(
        ret &&
          isIsoWithinWindow(ret.returnInitiatedDate, dateWindow) &&
          (!ord || isIsoWithinWindow(ord.orderDate, dateWindow))
      );
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: qc.inspectionDate,
        windowNote: inWin
          ? `QC inspection (${qc.inspectionDate}) belongs to an in-window return (${windowLabel}).`
          : `QC inspection (${qc.inspectionDate}) belongs to an outside-window return — excluded from active QC metrics.`,
      };
    }

    case 'reverseLogistics': {
      const rl = indexed.dataset.reverseLogistics.find((x) => x.reverseLogisticsId === recordId);
      if (!rl) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const ret = indexed.dataset.returns.find((r) => r.returnId === rl.returnId);
      const ord = ret ? indexed.orderById.get(ret.orderId) : undefined;
      const inWin = Boolean(
        ret &&
          isIsoWithinWindow(ret.returnInitiatedDate, dateWindow) &&
          (!ord || isIsoWithinWindow(ord.orderDate, dateWindow))
      );
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: ret?.returnInitiatedDate ?? null,
        windowNote: inWin
          ? `Reverse logistics record belongs to an in-window return (${windowLabel}).`
          : `Reverse logistics record belongs to an outside-window return — excluded from active cost totals.`,
      };
    }

    case 'orderLineItems': {
      const li = indexed.lineItemById.get(recordId);
      const ord = li ? indexed.orderById.get(li.orderId) : undefined;
      if (!ord) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const inWin = isIsoWithinWindow(ord.orderDate, dateWindow);
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: ord.orderDate,
        windowNote: inWin
          ? `Line item belongs to in-window order (${ord.orderDate}).`
          : `Line item belongs to historical / outside-window order (${ord.orderDate}) — excluded from active metrics.`,
      };
    }

    case 'fulfilments': {
      const ful = indexed.dataset.fulfilments.find((f) => f.fulfilmentId === recordId);
      const ord = ful ? indexed.orderById.get(ful.orderId) : undefined;
      if (!ord) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const inWin = isIsoWithinWindow(ord.orderDate, dateWindow);
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: ord.orderDate,
        windowNote: inWin
          ? `Fulfilment belongs to in-window order (${ord.orderDate}).`
          : `Fulfilment belongs to historical / outside-window order (${ord.orderDate}) — excluded from active metrics.`,
      };
    }

    case 'attributions': {
      const attr = indexed.dataset.attributions.find((a) => a.attributionId === recordId);
      const ord = attr ? indexed.orderById.get(attr.orderId) : undefined;
      if (!ord) return { status: 'reference', recordDate: null, windowNote: 'Reference record' };
      const inWin = isIsoWithinWindow(ord.orderDate, dateWindow);
      return {
        status: inWin ? 'in-window' : 'outside-window',
        recordDate: ord.orderDate,
        windowNote: inWin
          ? `Attribution belongs to in-window order (${ord.orderDate}).`
          : `Attribution belongs to historical / outside-window order (${ord.orderDate}) — excluded from active metrics.`,
      };
    }

    default:
      return {
        status: 'reference',
        recordDate: null,
        windowNote: 'Reference entity (master catalog, customer profile, or marketing metadata).',
      };
  }
}

export function annotateRelatedLinksForWindow(
  links: RelatedRecordLink[],
  dateWindow: AnalyticsDateWindow,
  indexed: IndexedDataset
): AnnotatedRelatedRecordLink[] {
  const rankOrder: Record<RelatedRecordWindowStatus, number> = {
    'in-window': 0,
    reference: 1,
    'outside-window': 2,
  };

  return links
    .map((link) => {
      const ctx = getRecordWindowContext(link.entityKey, link.recordId, dateWindow, indexed);
      return {
        ...link,
        windowStatus: ctx.status,
        recordDate: ctx.recordDate,
        windowNote: ctx.windowNote,
      };
    })
    .sort((a, b) => rankOrder[a.windowStatus] - rankOrder[b.windowStatus]);
}
