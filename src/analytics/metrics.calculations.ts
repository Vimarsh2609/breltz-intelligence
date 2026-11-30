import type {
  AttributionClassification,
  CustomerType,
  OrderLineItem,
  QcGrade,
  QcLifecycleStatus,
  SalesChannel,
} from '../data';
import {
  computeCampaignWindowOverlapRatio,
  countInclusiveDays,
  type FilteredAnalyticsSlice,
  type IndexedDataset,
} from './metrics.filters';
import type {
  AnalyticsFilterState,
  CampaignPerformanceRow,
  ChannelContentConsistencyRow,
  ChannelSummaryRow,
  ColourPerformanceRow,
  CommerceMetrics,
  ContributionBridgeStep,
  ContributionMarginBridge,
  ContributionSensitivityInput,
  ContributionSensitivityResult,
  CreativePerformanceRow,
  CreatorPerformanceRow,
  MarketingMetrics,
  OperationsMetrics,
  PlatformMarketingRow,
  ProductAnalyticsMetrics,
  ProductLineSummaryRow,
  ProductPerformanceRow,
  QcGradeStat,
  ReturnMetrics,
  ReturnReasonStat,
  SafeMetricResult,
} from './metrics.types';

/** Safe formatting utilities — never emit Infinity, NaN, or fabricated 0% on zero denominators. */
export function formatInrCompact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  const sign = value < 0 ? '-' : '';
  const abs = Math.abs(value);
  if (abs >= 10_000_000) return `${sign}₹${(abs / 10_000_000).toFixed(2)} Cr`;
  if (abs >= 100_000) return `${sign}₹${(abs / 100_000).toFixed(2)} L`;
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

export function formatInrExact(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return 'N/A';
  const sign = value < 0 ? '-' : '';
  return `${sign}₹${Math.round(Math.abs(value)).toLocaleString('en-IN')}`;
}

export function safePercent(
  numerator: number,
  denominator: number,
  decimals = 1
): SafeMetricResult {
  if (denominator <= 0 || !Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    return { value: null, numerator, denominator, isNA: true, formatted: 'N/A' };
  }
  const value = Number(((numerator / denominator) * 100).toFixed(decimals));
  return {
    value,
    numerator,
    denominator,
    isNA: false,
    formatted: `${value.toFixed(decimals)}%`,
  };
}

export function safeRatio(
  numerator: number,
  denominator: number,
  decimals = 2,
  suffix = '×'
): SafeMetricResult {
  if (denominator <= 0 || !Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    return { value: null, numerator, denominator, isNA: true, formatted: 'N/A' };
  }
  const value = Number((numerator / denominator).toFixed(decimals));
  return {
    value,
    numerator,
    denominator,
    isNA: false,
    formatted: `${value.toFixed(decimals)}${suffix}`,
  };
}

export function safeAverage(
  numerator: number,
  denominator: number,
  decimals = 1,
  unit = ''
): SafeMetricResult {
  if (denominator <= 0 || !Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    return { value: null, numerator, denominator, isNA: true, formatted: 'N/A' };
  }
  const value = Number((numerator / denominator).toFixed(decimals));
  return {
    value,
    numerator,
    denominator,
    isNA: false,
    formatted: unit ? `${value.toFixed(decimals)}${unit}` : value.toFixed(decimals),
  };
}

export function safeCurrencyAverage(numerator: number, denominator: number): SafeMetricResult {
  if (denominator <= 0 || !Number.isFinite(numerator) || !Number.isFinite(denominator)) {
    return { value: null, numerator, denominator, isNA: true, formatted: 'N/A' };
  }
  const value = Math.round(numerator / denominator);
  return {
    value,
    numerator,
    denominator,
    isNA: false,
    formatted: formatInrExact(value),
  };
}

function getEligibleDeliveredOrderIds(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): Set<string> {
  const set = new Set<string>();
  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    if (ful && ful.shipmentStatus === 'Delivered' && ful.rtoStatus === 'None') {
      set.add(o.orderId);
    }
  }
  return set;
}

/**
 * A. Commerce Metrics
 * Treatment:
 * - Partial deliveries: Breltz synthetic orders ship complete per order; partial returns are delivered orders where 0 < returnedUnits < orderedUnits.
 * - Cancelled orders: Included in totalOrders & GMV/NetOrderValue audit totals, excluded from Eligible Delivered Orders, Units Delivered, and Delivered AOV.
 * - RTO orders: Included in totalOrders & Dispatched COD Orders, strictly excluded from Eligible Delivered Orders and Delivered Revenue.
 */
export function computeCommerceMetrics(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): CommerceMetrics {
  let grossOrderValue = 0;
  let discountValue = 0;
  let netOrderValue = 0;
  let deliveredOrderCount = 0;
  let eligibleDeliveredOrderCount = 0;
  let cancelledOrderCount = 0;
  let inTransitOrderCount = 0;
  let rtoOrderCount = 0;
  let codOrderCount = 0;
  let dispatchedCodOrderCount = 0;
  let prepaidOrderCount = 0;
  let deliveredNetSum = 0;
  let customerShippingChargesCollected = 0;

  const eligibleDeliveredIds = getEligibleDeliveredOrderIds(slice, indexed);

  // Customer-returned and Courier RTO distinct orders strictly within active filtered slice
  const customerReturnedOrderIds = new Set<string>();
  const rtoOrderIds = new Set<string>();
  for (const r of slice.returns) {
    if (r.returnType === 'Customer-Initiated Return') {
      customerReturnedOrderIds.add(r.orderId);
    } else {
      rtoOrderIds.add(r.orderId);
    }
  }

  const cohortMap = new Map<
    CustomerType,
    {
      customers: Set<string>;
      orders: number;
      eligibleDeliveredOrders: number;
      customerReturnedOrders: number;
    }
  >([
    ['First-Time', { customers: new Set(), orders: 0, eligibleDeliveredOrders: 0, customerReturnedOrders: 0 }],
    ['Repeat', { customers: new Set(), orders: 0, eligibleDeliveredOrders: 0, customerReturnedOrders: 0 }],
    ['No Eligible Purchase', { customers: new Set(), orders: 0, eligibleDeliveredOrders: 0, customerReturnedOrders: 0 }],
  ]);

  // If line-level filters are active, aggregate order values strictly from matching line items so product/colour slices never inflate revenue
  const lineSumsByOrder = new Map<string, { gross: number; discount: number; net: number }>();
  if (slice.hasLineLevelFilter) {
    for (const li of slice.lineItems) {
      const cur = lineSumsByOrder.get(li.orderId) ?? { gross: 0, discount: 0, net: 0 };
      cur.gross += li.quantity * li.unitPrice;
      cur.discount += li.discount;
      cur.net += li.lineRevenue;
      lineSumsByOrder.set(li.orderId, cur);
    }
  }

  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    const sums = slice.hasLineLevelFilter ? lineSumsByOrder.get(o.orderId) : null;
    const oGross = sums ? sums.gross : o.grossOrderValue;
    const oDisc = sums ? sums.discount : o.discount;
    const oNet = sums ? sums.net : o.netOrderValue;

    grossOrderValue += oGross;
    discountValue += oDisc;
    netOrderValue += oNet;
    if (o.orderStatus !== 'Cancelled') {
      customerShippingChargesCollected += o.shippingFee;
    }

    if (o.paymentMode === 'COD') {
      codOrderCount += 1;
      if (ful && ful.dispatchDate !== null) dispatchedCodOrderCount += 1;
    } else {
      prepaidOrderCount += 1;
    }

    if (o.orderStatus === 'Cancelled') cancelledOrderCount += 1;
    else if (rtoOrderIds.has(o.orderId)) rtoOrderCount += 1;
    else if (o.orderStatus === 'In Transit' || o.orderStatus === 'RTO') inTransitOrderCount += 1;

    const isEligibleDelivered = eligibleDeliveredIds.has(o.orderId);
    if (isEligibleDelivered) {
      deliveredOrderCount += 1;
      eligibleDeliveredOrderCount += 1;
      deliveredNetSum += oNet;
    }

    const cust = indexed.customerById.get(o.customerId);
    const cType: CustomerType = cust?.customerType ?? 'First-Time';
    const bucket = cohortMap.get(cType)!;
    bucket.customers.add(o.customerId);
    bucket.orders += 1;
    if (isEligibleDelivered) {
      bucket.eligibleDeliveredOrders += 1;
      if (customerReturnedOrderIds.has(o.orderId)) {
        bucket.customerReturnedOrders += 1;
      }
    }
  }

  let unitsOrdered = 0;
  let unitsDelivered = 0;
  for (const li of slice.lineItems) {
    unitsOrdered += li.quantity;
    if (eligibleDeliveredIds.has(li.orderId)) {
      unitsDelivered += li.quantity;
    }
  }

  const newVsRepeatDistribution = (
    ['First-Time', 'Repeat', 'No Eligible Purchase'] as const
  ).map((customerType) => {
    const b = cohortMap.get(customerType)!;
    const share = safePercent(b.orders, slice.orders.length, 1);
    return {
      customerType,
      distinctCustomers: b.customers.size,
      orders: b.orders,
      orderSharePct: share.value,
      eligibleDeliveredOrders: b.eligibleDeliveredOrders,
      customerReturnedOrders: b.customerReturnedOrders,
      customerReturnRate: safePercent(b.customerReturnedOrders, b.eligibleDeliveredOrders, 1),
    };
  });

  return {
    totalOrders: slice.orders.length,
    grossOrderValue,
    discountValue,
    netOrderValue,
    deliveredOrderCount,
    eligibleDeliveredOrderCount,
    cancelledOrderCount,
    inTransitOrderCount,
    rtoOrderCount,
    codOrderCount,
    dispatchedCodOrderCount,
    prepaidOrderCount,
    unitsOrdered,
    unitsDelivered,
    averageOrderValue: safeCurrencyAverage(netOrderValue, slice.orders.length),
    deliveredAov: safeCurrencyAverage(deliveredNetSum, eligibleDeliveredOrderCount),
    customerShippingChargesCollected,
    newVsRepeatDistribution,
  };
}

/**
 * B. Return & RTO Metrics
 * Strictly separates Customer-Initiated Returns (denominator: Eligible Delivered Orders/Units/Line-Items)
 * from Courier RTO (denominator: Dispatched COD Orders).
 */
export function computeReturnMetrics(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): ReturnMetrics {
  const eligibleDeliveredIds = getEligibleDeliveredOrderIds(slice, indexed);
  const eligibleDeliveredOrderCount = eligibleDeliveredIds.size;

  let eligibleDeliveredUnits = 0;
  let eligibleDeliveredLineItems = 0;
  const orderedUnitsByOrder = new Map<string, number>();

  for (const li of slice.lineItems) {
    if (eligibleDeliveredIds.has(li.orderId)) {
      eligibleDeliveredUnits += li.quantity;
      eligibleDeliveredLineItems += 1;
      orderedUnitsByOrder.set(li.orderId, (orderedUnitsByOrder.get(li.orderId) ?? 0) + li.quantity);
    }
  }

  let dispatchedCodOrders = 0;
  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    if (o.paymentMode === 'COD' && ful && ful.dispatchDate !== null) {
      dispatchedCodOrders += 1;
    }
  }

  const custReturnOrders = new Set<string>();
  const rtoOrders = new Set<string>();
  const custReturnedUnitsByOrder = new Map<string, number>();

  let custLineCount = 0;
  let custUnitCount = 0;
  let rtoLineCount = 0;
  let rtoUnitCount = 0;
  let customerReturnValue = 0;
  let refundValue = 0;
  let reversePickupCost = 0;
  let reverseShippingCost = 0;
  let returnProcessingCost = 0;
  let totalReverseLogisticsCost = 0;

  let revTransitDaysSum = 0;
  let revTransitCount = 0;
  let blockedDaysSum = 0;
  let blockedDaysCount = 0;

  const reasonAcc = new Map<
    string,
    {
      reason: ReturnReasonStat['reason'];
      returnType: ReturnReasonStat['returnType'];
      lineCount: number;
      orders: Set<string>;
      units: number;
      refundValue: number;
      sampleReturnIds: string[];
    }
  >();

  const qcGradeAcc = new Map<
    QcGrade,
    { count: number; recoveryValue: number; returnedCogs: number; writeDownCost: number; sampleIds: string[] }
  >([
    ['Grade A', { count: 0, recoveryValue: 0, returnedCogs: 0, writeDownCost: 0, sampleIds: [] }],
    ['Grade B', { count: 0, recoveryValue: 0, returnedCogs: 0, writeDownCost: 0, sampleIds: [] }],
    ['Non-Resellable', { count: 0, recoveryValue: 0, returnedCogs: 0, writeDownCost: 0, sampleIds: [] }],
  ]);

  const lifecycleOrder: QcLifecycleStatus[] = [
    'QC Completed',
    'Awaiting QC',
    'In Reverse Transit',
    'Awaiting Reverse Pickup',
    'QC Not Required',
    'Return Cancelled / Not Received',
  ];
  const lifecycleAcc = new Map<QcLifecycleStatus, { count: number; sampleIds: string[] }>(
    lifecycleOrder.map((s) => [s, { count: 0, sampleIds: [] }])
  );

  for (const r of slice.returns) {
    const li = indexed.lineItemById.get(r.lineItemId);
    const ful = indexed.fulfilmentByOrderId.get(r.orderId);
    const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
    const qc = indexed.qcByReturnId.get(r.returnId);

    const lcBucket = lifecycleAcc.get(r.qcLifecycleStatus)!;
    lcBucket.count += 1;
    if (lcBucket.sampleIds.length < 5) lcBucket.sampleIds.push(r.returnId);

    if (r.returnType === 'Customer-Initiated Return') {
      custReturnOrders.add(r.orderId);
      custLineCount += 1;
      custUnitCount += r.returnedQuantity;
      custReturnedUnitsByOrder.set(
        r.orderId,
        (custReturnedUnitsByOrder.get(r.orderId) ?? 0) + r.returnedQuantity
      );
      refundValue += r.refundAmount;
      if (li && li.quantity > 0) {
        customerReturnValue += Math.round((li.lineRevenue / li.quantity) * r.returnedQuantity);
      } else {
        customerReturnValue += r.refundAmount;
      }
    } else {
      rtoOrders.add(r.orderId);
      rtoLineCount += 1;
      rtoUnitCount += r.returnedQuantity;
    }

    const rawReason = r.returnReasonCategory?.trim();
    const reasonValue = (
      rawReason && rawReason.length > 0 ? rawReason : 'Unclassified'
    ) as ReturnReasonStat['reason'];
    const reasonAccKey = `${r.returnType}|||${reasonValue}`;
    const rEntry = reasonAcc.get(reasonAccKey) ?? {
      reason: reasonValue,
      returnType: r.returnType,
      lineCount: 0,
      orders: new Set<string>(),
      units: 0,
      refundValue: 0,
      sampleReturnIds: [],
    };
    rEntry.lineCount += 1;
    rEntry.orders.add(r.orderId);
    rEntry.units += r.returnedQuantity;
    rEntry.refundValue += r.refundAmount;
    if (rEntry.sampleReturnIds.length < 5) rEntry.sampleReturnIds.push(r.returnId);
    reasonAcc.set(reasonAccKey, rEntry);

    if (rl) {
      reversePickupCost += rl.pickupCost;
      reverseShippingCost += rl.reverseShippingCost;
      returnProcessingCost += rl.processingCost;
      totalReverseLogisticsCost += rl.totalReverseCost;
      blockedDaysSum += rl.inventoryBlockedDays;
      blockedDaysCount += 1;
    }

    if (ful && ful.reverseTransitDays !== null) {
      revTransitDaysSum += ful.reverseTransitDays;
      revTransitCount += 1;
    }

    if (qc) {
      const g = qcGradeAcc.get(qc.qcGrade)!;
      const retCogs = li ? li.unitCogs * r.returnedQuantity : 0;
      const writeDown =
        qc.qcGrade === 'Non-Resellable'
          ? retCogs
          : qc.qcGrade === 'Grade B'
            ? Math.round(retCogs * 0.4)
            : 0;
      g.count += 1;
      g.recoveryValue += qc.recoveryValue;
      g.returnedCogs += retCogs;
      g.writeDownCost += writeDown;
      if (g.sampleIds.length < 5) g.sampleIds.push(qc.inspectionId);
    }
  }

  let partialReturnOrderCount = 0;
  let fullReturnOrderCount = 0;
  for (const orderId of custReturnOrders) {
    const orderedUnits = orderedUnitsByOrder.get(orderId) ?? 0;
    const returnedUnits = custReturnedUnitsByOrder.get(orderId) ?? 0;
    if (returnedUnits > 0 && returnedUnits < orderedUnits) {
      partialReturnOrderCount += 1;
    } else if (returnedUnits >= orderedUnits && orderedUnits > 0) {
      fullReturnOrderCount += 1;
    }
  }

  const totalReturnRecords = slice.returns.length;
  const reasonDistribution: ReturnReasonStat[] = [...reasonAcc.values()]
    .map((stats) => {
      const denominatorCount =
        stats.returnType === 'Customer-Initiated Return' ? custLineCount : rtoLineCount;
      const denominatorLabel =
        stats.returnType === 'Customer-Initiated Return'
          ? 'Customer-Initiated Return Lines'
          : 'Courier RTO Lines';
      const unroundedSharePct =
        denominatorCount > 0 ? (stats.lineCount / denominatorCount) * 100 : null;
      return {
        reason: stats.reason,
        returnType: stats.returnType,
        lineCount: stats.lineCount,
        distinctOrders: stats.orders.size,
        units: stats.units,
        denominatorCount,
        denominatorLabel,
        sharePct: safePercent(stats.lineCount, denominatorCount, 1).value,
        unroundedSharePct,
        shareOfAllReturnRecordsPct: safePercent(stats.lineCount, totalReturnRecords, 1).value,
        refundValue: stats.refundValue,
        sampleReturnIds: stats.sampleReturnIds,
      };
    })
    .sort((a, b) => b.lineCount - a.lineCount);

  const totalCompletedQc =
    qcGradeAcc.get('Grade A')!.count +
    qcGradeAcc.get('Grade B')!.count +
    qcGradeAcc.get('Non-Resellable')!.count;

  const qcGradeDistribution: QcGradeStat[] = (['Grade A', 'Grade B', 'Non-Resellable'] as const).map(
    (grade) => {
      const g = qcGradeAcc.get(grade)!;
      return {
        grade,
        count: g.count,
        sharePct: safePercent(g.count, totalCompletedQc, 1).value,
        recoveryValue: g.recoveryValue,
        returnedCogs: g.returnedCogs,
        writeDownCost: g.writeDownCost,
        sampleInspectionIds: g.sampleIds,
      };
    }
  );

  const resellableCount = qcGradeAcc.get('Grade A')!.count + qcGradeAcc.get('Grade B')!.count;
  const nonResellableCount = qcGradeAcc.get('Non-Resellable')!.count;

  const lifecycleBreakdown = lifecycleOrder.map((status) => {
    const entry = lifecycleAcc.get(status)!;
    return {
      status,
      count: entry.count,
      sharePct: safePercent(entry.count, totalReturnRecords, 1).value,
      sampleReturnIds: entry.sampleIds,
    };
  });

  return {
    customerInitiatedReturnRate: safePercent(custReturnOrders.size, eligibleDeliveredOrderCount, 1),
    returnUnitRate: safePercent(custUnitCount, eligibleDeliveredUnits, 1),
    returnLineItemRate: safePercent(custLineCount, eligibleDeliveredLineItems, 1),
    rtoRate: safePercent(rtoOrders.size, dispatchedCodOrders, 1),
    customerReturnOrderCount: custReturnOrders.size,
    customerReturnLineCount: custLineCount,
    customerReturnUnitCount: custUnitCount,
    rtoOrderCount: rtoOrders.size,
    rtoLineCount,
    rtoUnitCount,
    totalReturnRecordCount: totalReturnRecords,
    customerReturnValue,
    refundValue,
    partialReturnOrderCount,
    fullReturnOrderCount,
    partialReturnPct: safePercent(partialReturnOrderCount, custReturnOrders.size, 1),
    fullReturnPct: safePercent(fullReturnOrderCount, custReturnOrders.size, 1),
    reasonDistribution,
    qcGradeDistribution,
    resellableCount,
    nonResellableCount,
    resellablePct: safePercent(resellableCount, totalCompletedQc, 1),
    nonResellablePct: safePercent(nonResellableCount, totalCompletedQc, 1),
    avgReverseTransitDays: safeAverage(revTransitDaysSum, revTransitCount, 1, 'd'),
    avgInventoryBlockedDays: safeAverage(blockedDaysSum, blockedDaysCount, 1, 'd'),
    returnProcessingCost,
    reversePickupCost,
    reverseShippingCost,
    totalReverseLogisticsCost,
    lifecycleBreakdown,
  };
}

/**
 * Computes time-prorated campaign spend for the active window & filters without double-counting.
 */
function computeFilteredCampaignSpend(
  indexed: IndexedDataset,
  filters: AnalyticsFilterState
): { rawCompanyScaleSpend: number; sampleAlignedSpend: number; campaignSpendMap: Map<string, { raw: number; aligned: number }> } {
  const campaignSpendMap = new Map<string, { raw: number; aligned: number }>();
  let rawCompanyScaleSpend = 0;

  // Map channel filters cleanly to relevant marketing platforms when channel filter is applied
  const allowedPlatformsForChannel = (channel: SalesChannel | 'all' | undefined): Set<string> | null => {
    if (!channel || channel === 'all') return null;
    switch (channel) {
      case 'Website':
        return new Set(['Meta Ads', 'Google Ads', 'Creator Partnerships']);
      case 'Amazon':
        return new Set(['Amazon Ads']);
      case 'Myntra':
        return new Set(['Myntra PLA']);
      case 'Corporate & Pop-Up':
        return new Set(); // No paid ad campaigns target Corporate & Pop-Up
    }
  };

  const allowedPlatforms = allowedPlatformsForChannel(filters.channel);

  for (const camp of indexed.dataset.campaigns) {
    if (filters.campaignId && filters.campaignId !== 'all' && camp.campaignId !== filters.campaignId) {
      continue;
    }
    if (filters.platform && filters.platform !== 'all' && camp.platform !== filters.platform) {
      continue;
    }
    if (allowedPlatforms && !allowedPlatforms.has(camp.platform)) {
      continue;
    }
    if (filters.creatorName && filters.creatorName !== 'all') {
      const campCreatives = indexed.creativesByCampaignId.get(camp.campaignId) ?? [];
      if (!campCreatives.some((cr) => cr.creatorName === filters.creatorName)) {
        continue;
      }
    }
    const overlap = computeCampaignWindowOverlapRatio(
      camp.startDate,
      camp.endDate,
      filters.dateWindow.startDate,
      filters.dateWindow.endDate
    );
    if (overlap <= 0) continue;
    const raw = Math.round(camp.spend * overlap);
    const aligned = Math.round(raw * indexed.sampleScaleFactor);
    campaignSpendMap.set(camp.campaignId, { raw, aligned });
    rawCompanyScaleSpend += raw;
  }

  const sampleAlignedSpend = [...campaignSpendMap.values()].reduce((s, v) => s + v.aligned, 0);
  return { rawCompanyScaleSpend, sampleAlignedSpend, campaignSpendMap };
}

/**
 * E. Contribution Margin & Financial Bridge (Modelled)
 * Zero double-counting architecture:
 * - Retained Revenue = Delivered Net Order Revenue - Customer Refunds
 * - COGS on Retained Units = SUM(retainedQty * lineItem.unitCogs)
 * - Returned Inventory Write-Down = 100% COGS on Non-Resellable + 40% COGS on Grade B (Grade A restocked at cost = 0 write-off; QcInspection.recoveryValue kept strictly as memo resale potential)
 * - Forward Fulfilment Cost = SUM(forwardShippingCost) where dispatchDate != null
 * - Payment Costs = SUM(paymentFee) where orderStatus != Cancelled
 * - Marketing Spend = time-prorated campaign spend × sampleScaleFactor (FIN-ASSUMP-01)
 */
export function computeContributionMargin(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  filters: AnalyticsFilterState
): ContributionMarginBridge {
  const eligibleDeliveredIds = getEligibleDeliveredOrderIds(slice, indexed);

  // Strictly scope return & RTO lookups to the active filtered slice (never pull out-of-window returns)
  const sliceReturnByLineItemId = new Map(slice.returns.map((r) => [r.lineItemId, r]));
  const sliceRtoOrderIds = new Set(
    slice.returns.filter((r) => r.returnType === 'Courier RTO').map((r) => r.orderId)
  );

  const lineItemsByOrder = new Map<string, OrderLineItem[]>();
  for (const li of slice.lineItems) {
    const arr = lineItemsByOrder.get(li.orderId) ?? [];
    arr.push(li);
    lineItemsByOrder.set(li.orderId, arr);
  }

  let grossMerchandiseValue = 0;
  let discounts = 0;
  let netOrderRevenueAllOrders = 0;
  let cancelledRev = 0;
  let rtoRev = 0;
  let inTransitRev = 0;
  let deliveredNetOrderRevenue = 0;
  let refunds = 0;
  let cogsOnRetainedUnits = 0;
  let paymentCosts = 0;
  let forwardFulfilmentCosts = 0;
  let rtoForwardFreightLost = 0;
  let reversePickupCosts = 0;
  let reverseTransitCosts = 0;
  let returnProcessingCosts = 0;
  let returnedInventoryWriteDown = 0;
  let qcEstimatedResaleRecoveryValue = 0;
  let blockedInventoryCapitalAtCogs = 0;
  let customerShippingChargesMemo = 0;

  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    const lis = lineItemsByOrder.get(o.orderId) ?? [];
    const orderGross = slice.hasLineLevelFilter
      ? lis.reduce((s, l) => s + l.quantity * l.unitPrice, 0)
      : o.grossOrderValue;
    const orderDiscount = slice.hasLineLevelFilter
      ? lis.reduce((s, l) => s + l.discount, 0)
      : o.discount;
    const orderNet = slice.hasLineLevelFilter
      ? lis.reduce((s, l) => s + l.lineRevenue, 0)
      : o.netOrderValue;

    // Pro-rata ratio when line-level filter isolates subset of an order's basket
    const orderShare =
      slice.hasLineLevelFilter && o.netOrderValue > 0 ? orderNet / o.netOrderValue : 1;

    grossMerchandiseValue += orderGross;
    discounts += orderDiscount;
    netOrderRevenueAllOrders += orderNet;

    if (o.orderStatus === 'Cancelled') {
      cancelledRev += orderNet;
    } else if (sliceRtoOrderIds.has(o.orderId)) {
      rtoRev += orderNet;
    } else if (o.orderStatus === 'In Transit' || o.orderStatus === 'RTO') {
      inTransitRev += orderNet;
    } else if (eligibleDeliveredIds.has(o.orderId)) {
      deliveredNetOrderRevenue += orderNet;
    }

    if (o.orderStatus !== 'Cancelled') {
      paymentCosts += Math.round(o.paymentFee * orderShare);
      customerShippingChargesMemo += Math.round(o.shippingFee * orderShare);
    }

    if (ful && ful.dispatchDate !== null) {
      const fwd = Math.round(ful.forwardShippingCost * orderShare);
      forwardFulfilmentCosts += fwd;
      if (sliceRtoOrderIds.has(o.orderId)) {
        rtoForwardFreightLost += fwd;
      }
    }

    const isDelivered = eligibleDeliveredIds.has(o.orderId);
    for (const li of lis) {
      const ret = sliceReturnByLineItemId.get(li.lineItemId);
      if (ret && ret.returnType === 'Customer-Initiated Return') {
        refunds += ret.refundAmount;
        if (isDelivered) {
          const retainedQty = Math.max(0, li.quantity - ret.returnedQuantity);
          cogsOnRetainedUnits += retainedQty * li.unitCogs;
        }
      } else if (isDelivered) {
        cogsOnRetainedUnits += li.quantity * li.unitCogs;
      }

      if (ret) {
        const rl = indexed.reverseLogisticsByReturnId.get(ret.returnId);
        if (rl) {
          reversePickupCosts += rl.pickupCost;
          reverseTransitCosts += rl.reverseShippingCost;
          returnProcessingCosts += rl.processingCost;
        }
        const qc = indexed.qcByReturnId.get(ret.returnId);
        const returnedCogs = ret.returnedQuantity * li.unitCogs;
        if (qc) {
          qcEstimatedResaleRecoveryValue += qc.recoveryValue;
          if (qc.qcGrade === 'Non-Resellable') {
            returnedInventoryWriteDown += returnedCogs;
          } else if (qc.qcGrade === 'Grade B') {
            returnedInventoryWriteDown += Math.round(returnedCogs * 0.4);
          }
        } else {
          // Pending inspection / in reverse transit: capital blocked at COGS, 0 write-off yet
          blockedInventoryCapitalAtCogs += returnedCogs;
        }
      }
    }
  }

  const retainedRevenue = deliveredNetOrderRevenue - refunds;
  const totalReverseLogisticsCosts =
    reversePickupCosts + reverseTransitCosts + returnProcessingCosts;

  const contributionBeforeMarketing =
    retainedRevenue -
    cogsOnRetainedUnits -
    paymentCosts -
    forwardFulfilmentCosts -
    totalReverseLogisticsCosts -
    returnedInventoryWriteDown;

  const { rawCompanyScaleSpend, sampleAlignedSpend } = computeFilteredCampaignSpend(
    indexed,
    filters
  );
  // When a product/return/customer sub-filter is active, scale campaign spend proportionally by order revenue share so portfolio spend isn't over-allocated to a single SKU
  const marketingSpendSampleAligned = slice.hasLineLevelFilter
    ? 0
    : sampleAlignedSpend;

  const contributionAfterMarketing = contributionBeforeMarketing - marketingSpendSampleAligned;

  const totalReturnLeakage =
    refunds + rtoForwardFreightLost + totalReverseLogisticsCosts + returnedInventoryWriteDown;

  const pctRet = (amt: number) =>
    retainedRevenue > 0 ? Number(((amt / retainedRevenue) * 100).toFixed(1)) : null;

  const steps: ContributionBridgeStep[] = [
    {
      id: 'delivered-net',
      label: 'Delivered Net Revenue',
      amount: deliveredNetOrderRevenue,
      kind: 'base',
      pctOfRetainedRevenue: pctRet(deliveredNetOrderRevenue),
      note: 'Net order revenue on eligible delivered orders (excl. Cancelled, RTO & In-Transit)',
    },
    {
      id: 'refunds',
      label: 'Customer Refunds',
      amount: -refunds,
      kind: 'deduction',
      pctOfRetainedRevenue: pctRet(-refunds),
      note: 'Cash refunds issued on Customer-Initiated Returns (RTO refund = ₹0)',
    },
    {
      id: 'retained-rev',
      label: 'Net Realised Revenue',
      amount: retainedRevenue,
      kind: 'subtotal',
      pctOfRetainedRevenue: retainedRevenue > 0 ? 100.0 : null,
      note: 'Retained revenue after applicable refunds',
    },
    {
      id: 'retained-cogs',
      label: 'COGS (Retained Units)',
      amount: -cogsOnRetainedUnits,
      kind: 'deduction',
      pctOfRetainedRevenue: pctRet(-cogsOnRetainedUnits),
      note: 'Historical OrderLineItem.unitCogs × retained quantities only (no returned COGS double-count)',
    },
    {
      id: 'payment-costs',
      label: 'Payment & COD Fees',
      amount: -paymentCosts,
      kind: 'deduction',
      pctOfRetainedRevenue: pctRet(-paymentCosts),
      note: 'Gateway MDR & COD collection charges on non-Cancelled orders (FIN-ASSUMP-02)',
    },
    {
      id: 'forward-freight',
      label: 'Forward Fulfilment',
      amount: -forwardFulfilmentCosts,
      kind: 'deduction',
      pctOfRetainedRevenue: pctRet(-forwardFulfilmentCosts),
      note: 'Actual carrier forward shipping on dispatched orders (separate from customer shipping fee)',
    },
    {
      id: 'reverse-logistics',
      label: 'Reverse Logistics',
      amount: -totalReverseLogisticsCosts,
      kind: 'deduction',
      pctOfRetainedRevenue: pctRet(-totalReverseLogisticsCosts),
      note: 'Reverse pickup + reverse transit + warehouse return processing costs',
    },
    {
      id: 'inventory-writedown',
      label: 'Returned Inv. Write-Down',
      amount: -returnedInventoryWriteDown,
      kind: 'deduction',
      pctOfRetainedRevenue: pctRet(-returnedInventoryWriteDown),
      note: '100% COGS on Non-Resellable + 40% COGS impairment on Grade B (FIN-ASSUMP-03)',
    },
    {
      id: 'cbm',
      label: 'Contribution Before Mktg',
      amount: contributionBeforeMarketing,
      kind: 'subtotal',
      pctOfRetainedRevenue: pctRet(contributionBeforeMarketing),
      note: 'Modelled variable unit contribution prior to advertising spend',
    },
    {
      id: 'marketing-spend',
      label: 'Marketing Spend (Aligned)',
      amount: -marketingSpendSampleAligned,
      kind: 'deduction',
      pctOfRetainedRevenue: pctRet(-marketingSpendSampleAligned),
      note: slice.hasLineLevelFilter
        ? 'Not allocated on single-SKU/return-filtered slice (avoid arbitrary SKU spend splitting)'
        : 'Time-prorated campaign spend aligned to 5,000-order sample scale (FIN-ASSUMP-01)',
    },
    {
      id: 'cam',
      label: 'Contribution After Mktg',
      amount: contributionAfterMarketing,
      kind: 'total',
      pctOfRetainedRevenue: pctRet(contributionAfterMarketing),
      note: 'Modelled Contribution After Marketing (excl. marketplace commissions, GST & fixed overheads)',
    },
  ];

  return {
    sampleScaleFactor: indexed.sampleScaleFactor,
    grossMerchandiseValue,
    discounts,
    netOrderRevenueAllOrders,
    undeliveredExcludedRevenue: {
      cancelled: cancelledRev,
      rto: rtoRev,
      inTransit: inTransitRev,
      total: cancelledRev + rtoRev + inTransitRev,
    },
    deliveredNetOrderRevenue,
    refunds,
    retainedRevenue,
    cogsOnRetainedUnits,
    paymentCosts,
    forwardFulfilmentCosts,
    reversePickupCosts,
    reverseTransitCosts,
    returnProcessingCosts,
    totalReverseLogisticsCosts,
    returnedInventoryWriteDown,
    qcEstimatedResaleRecoveryValue,
    blockedInventoryCapitalAtCogs,
    customerShippingChargesMemo,
    rawMarketingSpendCompanyScale: rawCompanyScaleSpend,
    marketingSpendSampleAligned,
    contributionBeforeMarketing,
    contributionBeforeMarketingPct: safePercent(contributionBeforeMarketing, retainedRevenue, 1),
    contributionAfterMarketing,
    contributionAfterMarketingPct: safePercent(contributionAfterMarketing, retainedRevenue, 1),
    returnRelatedCostLeakage: {
      refunds,
      rtoForwardFreightLost,
      reverseLogistics: totalReverseLogisticsCosts,
      inventoryWriteDown: returnedInventoryWriteDown,
      totalLeakage: totalReturnLeakage,
      leakagePctOfDeliveredNet: safePercent(totalReturnLeakage, deliveredNetOrderRevenue, 1),
    },
    steps,
  };
}

const ATTRIBUTION_ORDER: readonly AttributionClassification[] = [
  'Paid Attributed',
  'Assisted Paid',
  'Direct',
  'Organic',
  'Marketplace-Originated',
  'Corporate',
  'Missing UTM',
  'Partial UTM',
  'Unknown / Unresolved',
];

/**
 * C. Marketing Profitability Metrics
 * - Single-touch attribution: no order's revenue is ever allocated to multiple creatives.
 * - Preserves campaign attribution even when creativeId is null (Partial UTM).
 * - Return-Adjusted ROAS = Attributed Retained Revenue / Sample-Aligned Ad Spend (explicitly NOT profit).
 */
export function computeMarketingMetrics(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  filters: AnalyticsFilterState
): MarketingMetrics {
  const eligibleDeliveredIds = getEligibleDeliveredOrderIds(slice, indexed);
  const { rawCompanyScaleSpend, sampleAlignedSpend, campaignSpendMap } =
    computeFilteredCampaignSpend(indexed, filters);

  // Precompute customer refund & return flags per order in slice
  const refundByOrder = new Map<string, number>();
  const custReturnedOrders = new Set<string>();
  const rtoOrders = new Set<string>();
  const laptopFitReturnOrders = new Set<string>();
  const colourMismatchReturnOrders = new Set<string>();

  for (const r of slice.returns) {
    if (r.returnType === 'Customer-Initiated Return') {
      custReturnedOrders.add(r.orderId);
      refundByOrder.set(r.orderId, (refundByOrder.get(r.orderId) ?? 0) + r.refundAmount);
      if (r.returnReasonCategory === 'Laptop Fit Issue') laptopFitReturnOrders.add(r.orderId);
      if (r.returnReasonCategory === 'Colour Mismatch') colourMismatchReturnOrders.add(r.orderId);
    } else {
      rtoOrders.add(r.orderId);
    }
  }

  const attrClassAcc = new Map<
    AttributionClassification,
    { orders: number; retainedRevenue: number; sampleOrderIds: string[] }
  >(ATTRIBUTION_ORDER.map((c) => [c, { orders: 0, retainedRevenue: 0, sampleOrderIds: [] }]));

  const campOrderAcc = new Map<
    string,
    {
      orders: number;
      missingCreative: number;
      grossRev: number;
      retainedRev: number;
      refunds: number;
      eligibleDelivered: number;
      returnedOrders: number;
      dispatchedCod: number;
      rtoOrders: number;
      sampleOrderIds: string[];
    }
  >();

  const creativeOrderAcc = new Map<
    string,
    {
      orders: number;
      eligibleDelivered: number;
      returnedOrders: number;
      laptopFitReturns: number;
      colourMismatchReturns: number;
      grossRev: number;
      retainedRev: number;
      sampleOrderIds: string[];
    }
  >();

  let attributedOrderCount = 0;
  let attributedGrossRevenue = 0;
  let attributedRetainedRevenue = 0;
  let coveredOrderCount = 0;
  let paidCoverageCount = 0;
  let paidOrders = 0;
  let assistedPaidOrders = 0;
  let missingUtmOrders = 0;
  let partialUtmOrders = 0;
  let unresolvedOrders = 0;

  const lineRevByOrder = new Map<string, number>();
  if (slice.hasLineLevelFilter) {
    for (const li of slice.lineItems) {
      lineRevByOrder.set(li.orderId, (lineRevByOrder.get(li.orderId) ?? 0) + li.lineRevenue);
    }
  }

  for (const o of slice.orders) {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    const isDelivered = eligibleDeliveredIds.has(o.orderId);
    const orderNet = slice.hasLineLevelFilter
      ? (lineRevByOrder.get(o.orderId) ?? 0)
      : o.netOrderValue;
    const orderRefund = refundByOrder.get(o.orderId) ?? 0;
    const orderRetained = isDelivered ? Math.max(0, orderNet - orderRefund) : 0;

    const cls: AttributionClassification = attr?.attributionClassification ?? 'Unknown / Unresolved';
    const clsEntry = attrClassAcc.get(cls)!;
    clsEntry.orders += 1;
    clsEntry.retainedRevenue += orderRetained;
    if (clsEntry.sampleOrderIds.length < 5) clsEntry.sampleOrderIds.push(o.orderId);

    if (cls !== 'Missing UTM' && cls !== 'Unknown / Unresolved') coveredOrderCount += 1;
    if (cls === 'Paid Attributed') {
      paidOrders += 1;
      paidCoverageCount += 1;
    } else if (cls === 'Assisted Paid') {
      assistedPaidOrders += 1;
      paidCoverageCount += 1;
    } else if (cls === 'Partial UTM') {
      partialUtmOrders += 1;
      paidCoverageCount += 1;
    } else if (cls === 'Missing UTM') {
      missingUtmOrders += 1;
    } else if (cls === 'Unknown / Unresolved') {
      unresolvedOrders += 1;
    }

    // Campaign attribution preserved even when creativeId is null
    const campId = attr?.campaignId ?? o.campaignId;
    if (campId && indexed.campaignById.has(campId)) {
      attributedOrderCount += 1;
      attributedGrossRevenue += orderNet;
      attributedRetainedRevenue += orderRetained;

      const cAcc = campOrderAcc.get(campId) ?? {
        orders: 0,
        missingCreative: 0,
        grossRev: 0,
        retainedRev: 0,
        refunds: 0,
        eligibleDelivered: 0,
        returnedOrders: 0,
        dispatchedCod: 0,
        rtoOrders: 0,
        sampleOrderIds: [],
      };
      cAcc.orders += 1;
      if (!attr?.creativeId) cAcc.missingCreative += 1;
      cAcc.grossRev += orderNet;
      cAcc.retainedRev += orderRetained;
      cAcc.refunds += isDelivered ? orderRefund : 0;
      if (isDelivered) {
        cAcc.eligibleDelivered += 1;
        if (custReturnedOrders.has(o.orderId)) cAcc.returnedOrders += 1;
      }
      if (o.paymentMode === 'COD' && ful && ful.dispatchDate !== null) {
        cAcc.dispatchedCod += 1;
        if (rtoOrders.has(o.orderId)) cAcc.rtoOrders += 1;
      }
      if (cAcc.sampleOrderIds.length < 5) cAcc.sampleOrderIds.push(o.orderId);
      campOrderAcc.set(campId, cAcc);
    }

    // Creative attribution (single-touch: at most 1 creative per order)
    if (attr?.creativeId && indexed.creativeById.has(attr.creativeId)) {
      const crAcc = creativeOrderAcc.get(attr.creativeId) ?? {
        orders: 0,
        eligibleDelivered: 0,
        returnedOrders: 0,
        laptopFitReturns: 0,
        colourMismatchReturns: 0,
        grossRev: 0,
        retainedRev: 0,
        sampleOrderIds: [],
      };
      crAcc.orders += 1;
      crAcc.grossRev += orderNet;
      crAcc.retainedRev += orderRetained;
      if (isDelivered) {
        crAcc.eligibleDelivered += 1;
        if (custReturnedOrders.has(o.orderId)) crAcc.returnedOrders += 1;
        if (laptopFitReturnOrders.has(o.orderId)) crAcc.laptopFitReturns += 1;
        if (colourMismatchReturnOrders.has(o.orderId)) crAcc.colourMismatchReturns += 1;
      }
      if (crAcc.sampleOrderIds.length < 5) crAcc.sampleOrderIds.push(o.orderId);
      creativeOrderAcc.set(attr.creativeId, crAcc);
    }
  }

  // Build Campaign rows
  const byCampaign: CampaignPerformanceRow[] = [];
  const platformAcc = new Map<
    string,
    {
      rawSpend: number;
      alignedSpend: number;
      orders: number;
      grossRev: number;
      retainedRev: number;
      eligibleDelivered: number;
      returnedOrders: number;
      sampleCampaignIds: string[];
    }
  >();

  for (const camp of indexed.dataset.campaigns) {
    const spend = campaignSpendMap.get(camp.campaignId);
    const cAcc = campOrderAcc.get(camp.campaignId);
    if (!spend && !cAcc) continue;

    const rawSpend = spend?.raw ?? 0;
    const alignedSpend = spend?.aligned ?? 0;
    const creatives = indexed.creativesByCampaignId.get(camp.campaignId) ?? [];
    const hasSpecMismatchCreative = creatives.some((crv) => {
      const p = indexed.productById.get(crv.productId);
      return Boolean(p && crv.advertisedLaptopClaim !== p.officialLaptopCompatibility);
    });

    const orders = cAcc?.orders ?? 0;
    const grossRev = cAcc?.grossRev ?? 0;
    const retainedRev = cAcc?.retainedRev ?? 0;
    const eligibleDelivered = cAcc?.eligibleDelivered ?? 0;
    const returnedOrders = cAcc?.returnedOrders ?? 0;

    byCampaign.push({
      campaignId: camp.campaignId,
      campaignName: camp.campaignName,
      platform: camp.platform,
      campaignType: camp.campaignType,
      status: camp.status,
      rawSpendCompanyScale: rawSpend,
      alignedSpend,
      attributedOrders: orders,
      ordersMissingCreativeId: cAcc?.missingCreative ?? 0,
      attributedGrossRevenue: grossRev,
      attributedRetainedRevenue: retainedRev,
      refunds: cAcc?.refunds ?? 0,
      returnAdjustedRoas: safeRatio(retainedRev, alignedSpend, 2, '×'),
      revenuePerAdRupee: safeRatio(grossRev, alignedSpend, 2, '×'),
      eligibleDeliveredOrders: eligibleDelivered,
      returnedOrders,
      returnRate: safePercent(returnedOrders, eligibleDelivered, 1),
      rtoOrders: cAcc?.rtoOrders ?? 0,
      dispatchedCodOrders: cAcc?.dispatchedCod ?? 0,
      rtoRate: safePercent(cAcc?.rtoOrders ?? 0, cAcc?.dispatchedCod ?? 0, 1),
      hasSpecMismatchCreative,
      lowVolumeCaution: eligibleDelivered < 20,
      sampleOrderIds: cAcc?.sampleOrderIds ?? [],
    });

    const pAcc = platformAcc.get(camp.platform) ?? {
      rawSpend: 0,
      alignedSpend: 0,
      orders: 0,
      grossRev: 0,
      retainedRev: 0,
      eligibleDelivered: 0,
      returnedOrders: 0,
      sampleCampaignIds: [],
    };
    pAcc.rawSpend += rawSpend;
    pAcc.alignedSpend += alignedSpend;
    pAcc.orders += orders;
    pAcc.grossRev += grossRev;
    pAcc.retainedRev += retainedRev;
    pAcc.eligibleDelivered += eligibleDelivered;
    pAcc.returnedOrders += returnedOrders;
    pAcc.sampleCampaignIds.push(camp.campaignId);
    platformAcc.set(camp.platform, pAcc);
  }
  byCampaign.sort((a, b) => b.attributedRetainedRevenue - a.attributedRetainedRevenue);

  const byPlatform: PlatformMarketingRow[] = [...platformAcc.entries()]
    .map(([platform, p]) => ({
      platform,
      rawSpendCompanyScale: p.rawSpend,
      alignedSpend: p.alignedSpend,
      attributedOrders: p.orders,
      attributedGrossRevenue: p.grossRev,
      attributedRetainedRevenue: p.retainedRev,
      returnAdjustedRoas: safeRatio(p.retainedRev, p.alignedSpend, 2, '×'),
      revenuePerAdRupee: safeRatio(p.grossRev, p.alignedSpend, 2, '×'),
      eligibleDeliveredOrders: p.eligibleDelivered,
      returnedOrders: p.returnedOrders,
      returnRate: safePercent(p.returnedOrders, p.eligibleDelivered, 1),
      sampleCampaignIds: p.sampleCampaignIds,
    }))
    .sort((a, b) => b.alignedSpend - a.alignedSpend);

  // Build Creative rows with pro-rata spend allocation (FIN-ASSUMP-05, never exceeding parent campaign spend)
  const creativeOrdersSumByCampaign = new Map<string, number>();
  for (const crv of indexed.dataset.creatives) {
    const orders = creativeOrderAcc.get(crv.creativeId)?.orders ?? 0;
    creativeOrdersSumByCampaign.set(
      crv.campaignId,
      (creativeOrdersSumByCampaign.get(crv.campaignId) ?? 0) + orders
    );
  }

  const byCreative: CreativePerformanceRow[] = [];
  const creatorAcc = new Map<
    string,
    {
      creativeCount: number;
      orders: number;
      eligibleDelivered: number;
      returnedOrders: number;
      retainedRev: number;
      colourMismatch: number;
      laptopFit: number;
      hasMismatch: boolean;
    }
  >();

  // Pre-allocate pro-rata creative spend per campaign using floor + largest-remainder
  // so SUM(creative.allocatedAlignedSpend) === campaign.alignedSpend (never exceeds parent spend)
  const creativeAllocatedSpendMap = new Map<string, number>();
  for (const [campId, campSpend] of campaignSpendMap.entries()) {
    const campCreatives = indexed.creativesByCampaignId.get(campId) ?? [];
    if (campCreatives.length === 0) continue;
    const totalOrders = creativeOrdersSumByCampaign.get(campId) ?? 0;
    const shares = campCreatives.map((crv) => {
      const exact =
        totalOrders > 0
          ? campSpend.aligned * ((creativeOrderAcc.get(crv.creativeId)?.orders ?? 0) / totalOrders)
          : campSpend.aligned / campCreatives.length;
      const base = Math.floor(exact);
      return { creativeId: crv.creativeId, base, remainder: exact - base };
    });
    let remaining = campSpend.aligned - shares.reduce((s, x) => s + x.base, 0);
    const byRemainder = [...shares].sort((a, b) => b.remainder - a.remainder);
    for (let i = 0; i < remaining && i < byRemainder.length; i += 1) {
      byRemainder[i].base += 1;
    }
    for (const s of shares) {
      creativeAllocatedSpendMap.set(s.creativeId, s.base);
    }
  }

  for (const crv of indexed.dataset.creatives) {
    if (filters.creatorName && filters.creatorName !== 'all' && crv.creatorName !== filters.creatorName) {
      continue;
    }
    const camp = indexed.campaignById.get(crv.campaignId);
    const prod = indexed.productById.get(crv.productId);
    const crAcc = creativeOrderAcc.get(crv.creativeId);
    const campSpend = campaignSpendMap.get(crv.campaignId);
    if (!campSpend && !crAcc) continue;

    const allocatedAlignedSpend = creativeAllocatedSpendMap.get(crv.creativeId) ?? 0;

    const hasClaimMismatch = Boolean(
      prod && crv.advertisedLaptopClaim !== prod.officialLaptopCompatibility
    );
    const orders = crAcc?.orders ?? 0;
    const eligibleDelivered = crAcc?.eligibleDelivered ?? 0;
    const returnedOrders = crAcc?.returnedOrders ?? 0;
    const retainedRev = crAcc?.retainedRev ?? 0;

    byCreative.push({
      creativeId: crv.creativeId,
      creativeName: crv.creativeName,
      campaignId: crv.campaignId,
      campaignName: camp?.campaignName ?? crv.campaignId,
      platform: camp?.platform ?? 'Unknown',
      creatorName: crv.creatorName,
      creativeFormat: crv.creativeFormat,
      productId: crv.productId,
      productName: prod ? `${prod.productName} (${prod.colour})` : crv.productId,
      promotedColour: crv.promotedColour,
      officialLaptopSpec: prod?.officialLaptopCompatibility ?? 'Unknown',
      advertisedLaptopClaim: crv.advertisedLaptopClaim,
      hasClaimMismatch,
      status: crv.status,
      allocatedAlignedSpend,
      attributedOrders: orders,
      eligibleDeliveredOrders: eligibleDelivered,
      returnedOrders,
      returnRate: safePercent(returnedOrders, eligibleDelivered, 1),
      laptopFitReturnCount: crAcc?.laptopFitReturns ?? 0,
      colourMismatchReturnCount: crAcc?.colourMismatchReturns ?? 0,
      attributedGrossRevenue: crAcc?.grossRev ?? 0,
      attributedRetainedRevenue: retainedRev,
      returnAdjustedRoas: safeRatio(retainedRev, allocatedAlignedSpend, 2, '×'),
      lowVolumeCaution: eligibleDelivered < 15,
      sampleOrderIds: crAcc?.sampleOrderIds ?? [],
    });

    const isCreator =
      camp?.platform === 'Creator Partnerships' ||
      crv.creativeFormat === 'Reels / Short Video' ||
      crv.creativeFormat === 'UGC Story';
    if (isCreator) {
      const cEntry = creatorAcc.get(crv.creatorName) ?? {
        creativeCount: 0,
        orders: 0,
        eligibleDelivered: 0,
        returnedOrders: 0,
        retainedRev: 0,
        colourMismatch: 0,
        laptopFit: 0,
        hasMismatch: false,
      };
      cEntry.creativeCount += 1;
      cEntry.orders += orders;
      cEntry.eligibleDelivered += eligibleDelivered;
      cEntry.returnedOrders += returnedOrders;
      cEntry.retainedRev += retainedRev;
      cEntry.colourMismatch += crAcc?.colourMismatchReturns ?? 0;
      cEntry.laptopFit += crAcc?.laptopFitReturns ?? 0;
      if (hasClaimMismatch) cEntry.hasMismatch = true;
      creatorAcc.set(crv.creatorName, cEntry);
    }
  }
  byCreative.sort((a, b) => b.attributedOrders - a.attributedOrders);

  const byCreator: CreatorPerformanceRow[] = [...creatorAcc.entries()]
    .map(([creatorName, c]) => ({
      creatorName,
      creativeCount: c.creativeCount,
      attributedOrders: c.orders,
      eligibleDeliveredOrders: c.eligibleDelivered,
      returnedOrders: c.returnedOrders,
      returnRate: safePercent(c.returnedOrders, c.eligibleDelivered, 1),
      attributedRetainedRevenue: c.retainedRev,
      colourMismatchReturns: c.colourMismatch,
      laptopFitReturns: c.laptopFit,
      hasClaimMismatch: c.hasMismatch,
    }))
    .sort((a, b) => b.attributedOrders - a.attributedOrders);

  const attributionBreakdown = ATTRIBUTION_ORDER.map((classification) => {
    const e = attrClassAcc.get(classification)!;
    return {
      classification,
      orders: e.orders,
      sharePct: safePercent(e.orders, slice.orders.length, 1).value,
      retainedRevenue: e.retainedRevenue,
      sampleOrderIds: e.sampleOrderIds,
    };
  });

  return {
    rawTotalSpendCompanyScale: rawCompanyScaleSpend,
    totalAlignedSpend: sampleAlignedSpend,
    attributedOrderCount,
    attributedGrossRevenue,
    attributedRetainedRevenue,
    returnAdjustedRoas: safeRatio(attributedRetainedRevenue, sampleAlignedSpend, 2, '×'),
    revenuePerAdRupee: safeRatio(attributedGrossRevenue, sampleAlignedSpend, 2, '×'),
    attributionCoveragePct: safePercent(coveredOrderCount, slice.orders.length, 1),
    paidAttributionCoveragePct: safePercent(paidCoverageCount, slice.orders.length, 1),
    paidOrders,
    assistedPaidOrders,
    missingUtmOrders,
    partialUtmOrders,
    unresolvedOrders,
    attributionBreakdown,
    byPlatform,
    byCampaign,
    byCreative,
    byCreator,
  };
}

/**
 * D. Product, Colour, Variant & Channel Content Analytics
 * Calculates every SKU, product line, colour, and content consistency metric purely from records.
 */
export function computeProductAnalytics(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  marketing: MarketingMetrics
): ProductAnalyticsMetrics {
  const eligibleDeliveredIds = getEligibleDeliveredOrderIds(slice, indexed);
  const sliceReturnByLineItemId = new Map(slice.returns.map((r) => [r.lineItemId, r]));
  const sliceRtoOrderIds = new Set(
    slice.returns.filter((r) => r.returnType === 'Courier RTO').map((r) => r.orderId)
  );

  const skuAcc = new Map<
    string,
    {
      unitsSold: number;
      unitsReturned: number;
      deliveredLineItems: number;
      returnedLineItems: number;
      deliveredOrders: Set<string>;
      returnedOrders: Set<string>;
      dispatchedCodOrders: Set<string>;
      rtoOrders: Set<string>;
      grossLineRevenue: number;
      refundValue: number;
      reasonCounts: Record<string, number>;
      qcGrades: { gradeA: number; gradeB: number; nonResellable: number };
      sampleReturnIds: string[];
    }
  >();

  for (const p of indexed.dataset.products) {
    skuAcc.set(p.productId, {
      unitsSold: 0,
      unitsReturned: 0,
      deliveredLineItems: 0,
      returnedLineItems: 0,
      deliveredOrders: new Set(),
      returnedOrders: new Set(),
      dispatchedCodOrders: new Set(),
      rtoOrders: new Set(),
      grossLineRevenue: 0,
      refundValue: 0,
      reasonCounts: {},
      qcGrades: { gradeA: 0, gradeB: 0, nonResellable: 0 },
      sampleReturnIds: [],
    });
  }

  for (const li of slice.lineItems) {
    const acc = skuAcc.get(li.productId);
    if (!acc) continue;
    const ord = indexed.orderById.get(li.orderId);
    const ful = indexed.fulfilmentByOrderId.get(li.orderId);
    const ret = sliceReturnByLineItemId.get(li.lineItemId);

    if (eligibleDeliveredIds.has(li.orderId)) {
      acc.unitsSold += li.quantity;
      acc.deliveredLineItems += 1;
      acc.deliveredOrders.add(li.orderId);
      acc.grossLineRevenue += li.lineRevenue;
    }

    if (ord?.paymentMode === 'COD' && ful && ful.dispatchDate !== null) {
      acc.dispatchedCodOrders.add(li.orderId);
      if (sliceRtoOrderIds.has(li.orderId)) {
        acc.rtoOrders.add(li.orderId);
      }
    }

    if (ret) {
      if (ret.returnType === 'Customer-Initiated Return') {
        acc.unitsReturned += ret.returnedQuantity;
        acc.returnedLineItems += 1;
        acc.returnedOrders.add(li.orderId);
        acc.refundValue += ret.refundAmount;
        acc.reasonCounts[ret.returnReasonCategory] =
          (acc.reasonCounts[ret.returnReasonCategory] ?? 0) + 1;
        if (acc.sampleReturnIds.length < 5) acc.sampleReturnIds.push(ret.returnId);
      }
      const qc = indexed.qcByReturnId.get(ret.returnId);
      if (qc) {
        if (qc.qcGrade === 'Grade A') acc.qcGrades.gradeA += 1;
        else if (qc.qcGrade === 'Grade B') acc.qcGrades.gradeB += 1;
        else acc.qcGrades.nonResellable += 1;
      }
    }
  }

  const bySku: ProductPerformanceRow[] = [];
  const lineAcc = new Map<
    string,
    {
      category: ProductLineSummaryRow['category'];
      spec: string;
      skuCount: number;
      unitsSold: number;
      unitsReturned: number;
      deliveredLineItems: number;
      returnedLineItems: number;
      sumVariantDeliveredOrders: number;
      sumVariantReturnedOrders: number;
      deliveredOrders: Set<string>;
      returnedOrders: Set<string>;
      dispatchedCod: Set<string>;
      rtoOrders: Set<string>;
      retainedRev: number;
      refundValue: number;
    }
  >();

  const colourAcc = new Map<
    string,
    {
      skuCount: number;
      unitsSold: number;
      unitsReturned: number;
      deliveredOrders: Set<string>;
      returnedOrders: Set<string>;
      colourMismatch: number;
      retainedRev: number;
      refundValue: number;
    }
  >();

  for (const p of indexed.dataset.products) {
    const a = skuAcc.get(p.productId)!;
    const topReason =
      Object.entries(a.reasonCounts).sort((x, y) => y[1] - x[1])[0]?.[0] ?? 'None';
    const creatives = indexed.creativesByProductId.get(p.productId) ?? [];
    const contents = indexed.contentByProductId.get(p.productId) ?? [];
    const hasCreativeClaimMismatch = creatives.some(
      (c) => c.advertisedLaptopClaim !== p.officialLaptopCompatibility
    );
    const hasContentMismatchOrOutdated = contents.some(
      (pcv) => pcv.claimConsistencyStatus !== 'Consistent'
    );
    const retainedRev = Math.max(0, a.grossLineRevenue - a.refundValue);

    const row: ProductPerformanceRow = {
      productId: p.productId,
      sku: p.sku,
      productName: p.productName,
      productLine: p.productLine,
      variant: p.variant,
      colour: p.colour,
      category: p.category,
      officialLaptopCompatibility: p.officialLaptopCompatibility,
      listPrice: p.listPrice,
      unitCogs: p.unitCogs,
      unitsSold: a.unitsSold,
      unitsReturned: a.unitsReturned,
      deliveredLineItems: a.deliveredLineItems,
      returnedLineItems: a.returnedLineItems,
      distinctDeliveredOrders: a.deliveredOrders.size,
      distinctReturnedOrders: a.returnedOrders.size,
      customerReturnRate: safePercent(a.returnedOrders.size, a.deliveredOrders.size, 1),
      returnLineItemRate: safePercent(a.returnedLineItems, a.deliveredLineItems, 1),
      returnUnitRate: safePercent(a.unitsReturned, a.unitsSold, 1),
      dispatchedCodOrders: a.dispatchedCodOrders.size,
      rtoOrders: a.rtoOrders.size,
      rtoRate: safePercent(a.rtoOrders.size, a.dispatchedCodOrders.size, 1),
      grossLineRevenue: a.grossLineRevenue,
      refundValue: a.refundValue,
      retainedRevenue: retainedRev,
      topReturnReason: topReason,
      reasonCounts: a.reasonCounts,
      qcGrades: a.qcGrades,
      hasCreativeClaimMismatch,
      hasContentMismatchOrOutdated,
      lowVolumeCaution: a.deliveredOrders.size < 25,
      sampleReturnIds: a.sampleReturnIds,
    };
    bySku.push(row);

    const pl = lineAcc.get(p.productName) ?? {
      category: p.category,
      spec: p.officialLaptopCompatibility,
      skuCount: 0,
      unitsSold: 0,
      unitsReturned: 0,
      deliveredLineItems: 0,
      returnedLineItems: 0,
      sumVariantDeliveredOrders: 0,
      sumVariantReturnedOrders: 0,
      deliveredOrders: new Set(),
      returnedOrders: new Set(),
      dispatchedCod: new Set(),
      rtoOrders: new Set(),
      retainedRev: 0,
      refundValue: 0,
    };
    pl.skuCount += 1;
    pl.unitsSold += a.unitsSold;
    pl.unitsReturned += a.unitsReturned;
    pl.deliveredLineItems += a.deliveredLineItems;
    pl.returnedLineItems += a.returnedLineItems;
    pl.sumVariantDeliveredOrders += a.deliveredOrders.size;
    pl.sumVariantReturnedOrders += a.returnedOrders.size;
    for (const id of a.deliveredOrders) pl.deliveredOrders.add(id);
    for (const id of a.returnedOrders) pl.returnedOrders.add(id);
    for (const id of a.dispatchedCodOrders) pl.dispatchedCod.add(id);
    for (const id of a.rtoOrders) pl.rtoOrders.add(id);
    pl.retainedRev += retainedRev;
    pl.refundValue += a.refundValue;
    lineAcc.set(p.productName, pl);

    const cl = colourAcc.get(p.colour) ?? {
      skuCount: 0,
      unitsSold: 0,
      unitsReturned: 0,
      deliveredOrders: new Set(),
      returnedOrders: new Set(),
      colourMismatch: 0,
      retainedRev: 0,
      refundValue: 0,
    };
    cl.skuCount += 1;
    cl.unitsSold += a.unitsSold;
    cl.unitsReturned += a.unitsReturned;
    for (const id of a.deliveredOrders) cl.deliveredOrders.add(id);
    for (const id of a.returnedOrders) cl.returnedOrders.add(id);
    cl.colourMismatch += a.reasonCounts['Colour Mismatch'] ?? 0;
    cl.retainedRev += retainedRev;
    cl.refundValue += a.refundValue;
    colourAcc.set(p.colour, cl);
  }

  bySku.sort((a, b) => b.retainedRevenue - a.retainedRevenue);

  const byProductName: ProductLineSummaryRow[] = [...lineAcc.entries()]
    .map(([productName, pl]) => ({
      productName,
      category: pl.category,
      officialLaptopCompatibility: pl.spec,
      skuCount: pl.skuCount,
      unitsSold: pl.unitsSold,
      unitsReturned: pl.unitsReturned,
      deliveredLineItems: pl.deliveredLineItems,
      returnedLineItems: pl.returnedLineItems,
      distinctDeliveredOrders: pl.deliveredOrders.size,
      distinctReturnedOrders: pl.returnedOrders.size,
      sumVariantDeliveredOrders: pl.sumVariantDeliveredOrders,
      sumVariantReturnedOrders: pl.sumVariantReturnedOrders,
      variantOrderOverlapCount: pl.sumVariantDeliveredOrders - pl.deliveredOrders.size,
      variantReturnedOrderOverlapCount: pl.sumVariantReturnedOrders - pl.returnedOrders.size,
      customerReturnRate: safePercent(pl.returnedOrders.size, pl.deliveredOrders.size, 1),
      returnLineItemRate: safePercent(pl.returnedLineItems, pl.deliveredLineItems, 1),
      returnUnitRate: safePercent(pl.unitsReturned, pl.unitsSold, 1),
      rtoRate: safePercent(pl.rtoOrders.size, pl.dispatchedCod.size, 1),
      retainedRevenue: pl.retainedRev,
      refundValue: pl.refundValue,
    }))
    .sort((a, b) => b.retainedRevenue - a.retainedRevenue);

  const byColour: ColourPerformanceRow[] = [...colourAcc.entries()]
    .map(([colour, cl]) => ({
      colour,
      skuCount: cl.skuCount,
      unitsSold: cl.unitsSold,
      unitsReturned: cl.unitsReturned,
      distinctDeliveredOrders: cl.deliveredOrders.size,
      distinctReturnedOrders: cl.returnedOrders.size,
      customerReturnRate: safePercent(cl.returnedOrders.size, cl.deliveredOrders.size, 1),
      colourMismatchReturnCount: cl.colourMismatch,
      retainedRevenue: cl.retainedRev,
      refundValue: cl.refundValue,
    }))
    .sort((a, b) => b.unitsSold - a.unitsSold);

  // Content consistency matrix across Website / Amazon / Myntra vs Official Spec & Creatives
  const contentConsistencyMatrix: ChannelContentConsistencyRow[] = indexed.dataset.products.map(
    (p) => {
      const versions = indexed.contentByProductId.get(p.productId) ?? [];
      const web = versions.find((v) => v.channel === 'Website');
      const amz = versions.find((v) => v.channel === 'Amazon');
      const myn = versions.find((v) => v.channel === 'Myntra');
      const creatives = indexed.creativesByProductId.get(p.productId) ?? [];
      const flaggedCreatives = creatives.filter(
        (c) => c.advertisedLaptopClaim !== p.officialLaptopCompatibility
      );
      const hasListingMismatch = versions.some(
        (v) => v.advertisedLaptopCompatibility !== p.officialLaptopCompatibility
      );
      const hasOutdatedListing = versions.some(
        (v) => v.contentStatus === 'Outdated' || v.claimConsistencyStatus === 'Outdated Listing'
      );

      return {
        productId: p.productId,
        sku: p.sku,
        productName: p.productName,
        colour: p.colour,
        officialLaptopSpec: p.officialLaptopCompatibility,
        websiteClaim: web?.advertisedLaptopCompatibility ?? null,
        websiteStatus: web?.contentStatus ?? null,
        websiteDimensions: web?.dimensionsVisibility ?? null,
        websiteImageVersion: web?.imageSetVersion ?? null,
        amazonClaim: amz?.advertisedLaptopCompatibility ?? null,
        amazonStatus: amz?.contentStatus ?? null,
        amazonDimensions: amz?.dimensionsVisibility ?? null,
        amazonImageVersion: amz?.imageSetVersion ?? null,
        myntraClaim: myn?.advertisedLaptopCompatibility ?? null,
        myntraStatus: myn?.contentStatus ?? null,
        myntraDimensions: myn?.dimensionsVisibility ?? null,
        myntraImageVersion: myn?.imageSetVersion ?? null,
        creativeMaxClaim: flaggedCreatives[0]?.advertisedLaptopClaim ?? creatives[0]?.advertisedLaptopClaim ?? null,
        flaggedCreativeIds: flaggedCreatives.map((c) => c.creativeId),
        hasLaptopDiscrepancy: flaggedCreatives.length > 0 || hasListingMismatch,
        hasOutdatedListing,
        contentVersionIds: versions.map((v) => v.contentVersionId),
      };
    }
  );

  // Explicit Commuter 28L 15.6" vs 16" discrepancy audit from actual records
  const commuter28LSkus = bySku.filter((s) => s.productName === 'Commuter 28L');
  const commuter28LIds = new Set(commuter28LSkus.map((s) => s.productId));
  const flaggedCreatives = marketing.byCreative
    .filter((c) => commuter28LIds.has(c.productId) && c.hasClaimMismatch)
    .map((c) => ({
      creativeId: c.creativeId,
      creativeName: c.creativeName,
      advertisedClaim: c.advertisedLaptopClaim,
      attributedOrders: c.attributedOrders,
      returnRate: c.returnRate,
      laptopFitReturns: c.laptopFitReturnCount,
    }));

  const flaggedListings = indexed.dataset.productContentVersions
    .filter(
      (pcv) =>
        commuter28LIds.has(pcv.productId) &&
        (pcv.claimConsistencyStatus !== 'Consistent' ||
          pcv.advertisedLaptopCompatibility !== 'Up to 15.6 inches')
    )
    .map((pcv) => ({
      contentVersionId: pcv.contentVersionId,
      channel: pcv.channel,
      advertisedClaim: pcv.advertisedLaptopCompatibility,
      contentStatus: pcv.contentStatus,
      dimensionsVisibility: pcv.dimensionsVisibility,
      versionDate: pcv.versionDate,
    }));

  const c28TotalReturns = commuter28LSkus.reduce(
    (s, r) => s + Object.values(r.reasonCounts).reduce((a, b) => a + b, 0),
    0
  );
  const c28LaptopFit = commuter28LSkus.reduce(
    (s, r) => s + (r.reasonCounts['Laptop Fit Issue'] ?? 0),
    0
  );

  return {
    bySku,
    byProductName,
    byColour,
    contentConsistencyMatrix,
    commuter28LAudit: {
      officialSpec: commuter28LSkus[0]?.officialLaptopCompatibility ?? 'Up to 15.6 inches',
      flaggedCreatives,
      flaggedListings,
      colourBreakdown: commuter28LSkus,
      laptopFitReturnSharePct: safePercent(c28LaptopFit, c28TotalReturns, 1),
    },
    voyager40LSummary: byProductName.find((p) => p.productName === 'Voyager 40L') ?? null,
  };
}

/**
 * Operations & Reverse Logistics Metrics (strictly using Stage 2.1 QC lifecycle states).
 */
export function computeOperationsMetrics(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  returns: ReturnMetrics
): OperationsMetrics {
  const partnerAcc = new Map<
    string,
    {
      totalShipments: number;
      dispatchedCod: number;
      rtoOrders: number;
      revTransitSum: number;
      revTransitCount: number;
      forwardCost: number;
    }
  >();

  const sliceRtoOrderIds = new Set(
    slice.returns.filter((r) => r.returnType === 'Courier RTO').map((r) => r.orderId)
  );

  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    if (!ful) continue;
    const p = partnerAcc.get(ful.fulfilmentPartner) ?? {
      totalShipments: 0,
      dispatchedCod: 0,
      rtoOrders: 0,
      revTransitSum: 0,
      revTransitCount: 0,
      forwardCost: 0,
    };
    p.totalShipments += 1;
    if (ful.dispatchDate !== null) {
      p.forwardCost += ful.forwardShippingCost;
      if (o.paymentMode === 'COD') {
        p.dispatchedCod += 1;
        if (sliceRtoOrderIds.has(o.orderId)) p.rtoOrders += 1;
      }
    }
    if (ful.reverseTransitDays !== null) {
      p.revTransitSum += ful.reverseTransitDays;
      p.revTransitCount += 1;
    }
    partnerAcc.set(ful.fulfilmentPartner, p);
  }

  let processingDaysSum = 0;
  let processingDaysCount = 0;

  const attentionQueue: OperationsMetrics['attentionQueue'] = [];

  for (const r of slice.returns) {
    const qc = indexed.qcByReturnId.get(r.returnId);
    const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
    const cust = indexed.customerById.get(r.customerId);

    if (qc && r.physicalReceiptDate) {
      const days = Math.max(0, countInclusiveDays(r.physicalReceiptDate, qc.inspectionDate) - 1);
      processingDaysSum += days;
      processingDaysCount += 1;
    }

    let priorityReason: string | null = null;
    if (r.qcLifecycleStatus === 'Awaiting QC') {
      priorityReason = 'Physically received at warehouse — QC inspection pending';
    } else if (r.qcLifecycleStatus === 'Awaiting Reverse Pickup') {
      priorityReason = 'Reverse pickup not yet completed by courier';
    } else if (r.qcLifecycleStatus === 'In Reverse Transit') {
      priorityReason = 'In reverse transit — inventory blocked prior to warehouse receipt';
    } else if (qc?.qcGrade === 'Non-Resellable') {
      priorityReason = `QC Non-Resellable write-off (${qc.damageCategory})`;
    }

    if (priorityReason) {
      attentionQueue.push({
        returnId: r.returnId,
        orderId: r.orderId,
        customerName: cust?.customerName ?? r.customerId,
        channel: r.returnChannel,
        returnType: r.returnType,
        qcLifecycleStatus: r.qcLifecycleStatus,
        qcGrade: qc?.qcGrade ?? 'Pending',
        priorityReason,
        initiatedDate: r.returnInitiatedDate,
        physicalReceiptDate: r.physicalReceiptDate,
        inventoryBlockedDays: rl?.inventoryBlockedDays ?? 0,
        reverseCost: rl?.totalReverseCost ?? 0,
      });
    }
  }

  const priorityOrder: Record<string, number> = {
    'Awaiting QC': 1,
    'Awaiting Reverse Pickup': 2,
    'In Reverse Transit': 3,
    'QC Completed': 4,
  };
  attentionQueue.sort(
    (a, b) =>
      (priorityOrder[a.qcLifecycleStatus] ?? 9) - (priorityOrder[b.qcLifecycleStatus] ?? 9) ||
      b.inventoryBlockedDays - a.inventoryBlockedDays
  );

  const countLifecycle = (status: QcLifecycleStatus) =>
    returns.lifecycleBreakdown.find((l) => l.status === status)?.count ?? 0;

  return {
    codRtoRate: returns.rtoRate,
    rtoOrderCount: returns.rtoOrderCount,
    dispatchedCodOrderCount: returns.rtoRate.denominator,
    awaitingReversePickupCount: countLifecycle('Awaiting Reverse Pickup'),
    inReverseTransitCount: countLifecycle('In Reverse Transit'),
    awaitingQcCount: countLifecycle('Awaiting QC'),
    qcCompletedCount: countLifecycle('QC Completed'),
    gradeACount: returns.qcGradeDistribution.find((g) => g.grade === 'Grade A')?.count ?? 0,
    gradeBCount: returns.qcGradeDistribution.find((g) => g.grade === 'Grade B')?.count ?? 0,
    nonResellableCount:
      returns.qcGradeDistribution.find((g) => g.grade === 'Non-Resellable')?.count ?? 0,
    totalReverseLogisticsCost: returns.totalReverseLogisticsCost,
    pickupCost: returns.reversePickupCost,
    reverseShippingCost: returns.reverseShippingCost,
    processingCost: returns.returnProcessingCost,
    avgInventoryBlockedDays: returns.avgInventoryBlockedDays,
    avgReverseTransitDays: returns.avgReverseTransitDays,
    avgReturnProcessingDays: safeAverage(processingDaysSum, processingDaysCount, 1, 'd'),
    byPartner: [...partnerAcc.entries()]
      .map(([partner, p]) => ({
        partner,
        totalShipments: p.totalShipments,
        dispatchedCod: p.dispatchedCod,
        rtoOrders: p.rtoOrders,
        rtoRate: safePercent(p.rtoOrders, p.dispatchedCod, 1),
        avgReverseTransitDays: safeAverage(p.revTransitSum, p.revTransitCount, 1, 'd'),
        forwardCost: p.forwardCost,
      }))
      .sort((a, b) => b.totalShipments - a.totalShipments),
    attentionQueue,
  };
}

/**
 * Pure, deterministic Sensitivity Analysis over modelled Financial Assumptions
 * (FIN-ASSUMP-01, FIN-ASSUMP-03, FIN-ASSUMP-07).
 * Outputs are strictly illustrative scenario deltas over the synthetic dataset —
 * never audited accounting figures.
 */
export function computeContributionSensitivity(
  contribution: ContributionMarginBridge,
  returns: ReturnMetrics,
  channels: ChannelSummaryRow[],
  input: ContributionSensitivityInput
): ContributionSensitivityResult {
  const gradeBWriteDownPct = Math.min(100, Math.max(0, input.gradeBWriteDownPct));
  const marketingScaleMultiplier = Math.min(2.0, Math.max(0.25, input.marketingScaleMultiplier));
  const illustrativeMarketplaceCommissionPct = Math.min(
    35,
    Math.max(0, input.illustrativeMarketplaceCommissionPct)
  );

  const gradeBStat = returns.qcGradeDistribution.find((g) => g.grade === 'Grade B');
  const gradeBReturnedCogs = gradeBStat?.returnedCogs ?? 0;
  const baselineGradeBWriteDown = gradeBStat?.writeDownCost ?? 0;
  const scenarioGradeBWriteDown = Math.round(gradeBReturnedCogs * (gradeBWriteDownPct / 100));
  const gradeBWriteDownDelta = scenarioGradeBWriteDown - baselineGradeBWriteDown;

  const marketplaceRetainedRevenueBase = channels
    .filter((c) => c.channel === 'Amazon' || c.channel === 'Myntra')
    .reduce((sum, c) => sum + c.retainedRevenue, 0);
  const illustrativeMarketplaceCommissionCost = Math.round(
    marketplaceRetainedRevenueBase * (illustrativeMarketplaceCommissionPct / 100)
  );

  const baselineMarketingSpend = contribution.marketingSpendSampleAligned;
  const scenarioMarketingSpend = Math.round(baselineMarketingSpend * marketingScaleMultiplier);

  const scenarioContributionBeforeMarketing =
    contribution.contributionBeforeMarketing -
    gradeBWriteDownDelta -
    illustrativeMarketplaceCommissionCost;
  const scenarioContributionAfterMarketing =
    scenarioContributionBeforeMarketing - scenarioMarketingSpend;

  const baselineMarginPct = contribution.contributionAfterMarketingPct.value;
  const scenarioMarginPct = safePercent(
    scenarioContributionAfterMarketing,
    contribution.retainedRevenue,
    1
  ).value;

  const marginDeltaPctPts =
    baselineMarginPct !== null && scenarioMarginPct !== null
      ? Number((scenarioMarginPct - baselineMarginPct).toFixed(1))
      : null;
  const marginDeltaBps =
    marginDeltaPctPts !== null ? Math.round(marginDeltaPctPts * 100) : null;

  return {
    input: {
      gradeBWriteDownPct,
      marketingScaleMultiplier,
      illustrativeMarketplaceCommissionPct,
    },
    baselineContributionBeforeMarketing: contribution.contributionBeforeMarketing,
    scenarioContributionBeforeMarketing,
    baselineContributionAfterMarketing: contribution.contributionAfterMarketing,
    scenarioContributionAfterMarketing,
    baselineMarginPct,
    scenarioMarginPct,
    marginDeltaBps,
    marginDeltaPctPts,
    rupeeDeltaAfterMarketing:
      scenarioContributionAfterMarketing - contribution.contributionAfterMarketing,
    scenarioGradeBWriteDown,
    baselineGradeBWriteDown,
    scenarioMarketingSpend,
    baselineMarketingSpend,
    illustrativeMarketplaceCommissionCost,
    marketplaceRetainedRevenueBase,
  };
}

