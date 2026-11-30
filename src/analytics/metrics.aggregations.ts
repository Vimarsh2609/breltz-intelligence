import type { SalesChannel } from '../data';
import {
  formatInrCompact,
  safePercent,
} from './metrics.calculations';
import {
  countInclusiveDays,
  type FilteredAnalyticsSlice,
  type IndexedDataset,
} from './metrics.filters';
import type {
  AnalyticsFilterState,
  ChannelSummaryRow,
  CommerceMetrics,
  ContributionMarginBridge,
  CustomerSaveQueueItem,
  DeterministicInsight,
  MarketingMetrics,
  OperationsMetrics,
  ProductAnalyticsMetrics,
  ReturnInvestigationRow,
  ReturnMetrics,
  TrajectoryPoint,
} from './metrics.types';

const CHANNELS: readonly SalesChannel[] = ['Website', 'Amazon', 'Myntra', 'Corporate & Pop-Up'];
const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/**
 * Channel-level Revenue, Customer Return Rate, COD RTO Rate, and Reverse Cost aggregation.
 * Reconciles cleanly with overall totals across identical populations.
 */
export function computeChannelSummaries(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): ChannelSummaryRow[] {
  const acc = new Map<
    SalesChannel,
    {
      totalOrders: number;
      eligibleDeliveredOrders: number;
      grossOrderValue: number;
      netOrderValue: number;
      deliveredNetRevenue: number;
      refunds: number;
      custReturnOrders: Set<string>;
      dispatchedCodOrders: number;
      rtoOrders: Set<string>;
      reverseLogisticsCost: number;
      sampleOrderIds: string[];
    }
  >(
    CHANNELS.map((ch) => [
      ch,
      {
        totalOrders: 0,
        eligibleDeliveredOrders: 0,
        grossOrderValue: 0,
        netOrderValue: 0,
        deliveredNetRevenue: 0,
        refunds: 0,
        custReturnOrders: new Set(),
        dispatchedCodOrders: 0,
        rtoOrders: new Set(),
        reverseLogisticsCost: 0,
        sampleOrderIds: [],
      },
    ])
  );

  const lineSumsByOrder = new Map<string, { gross: number; net: number }>();
  if (slice.hasLineLevelFilter) {
    for (const li of slice.lineItems) {
      const cur = lineSumsByOrder.get(li.orderId) ?? { gross: 0, net: 0 };
      cur.gross += li.quantity * li.unitPrice;
      cur.net += li.lineRevenue;
      lineSumsByOrder.set(li.orderId, cur);
    }
  }

  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    const entry = acc.get(o.channel)!;
    const sums = slice.hasLineLevelFilter ? lineSumsByOrder.get(o.orderId) : null;
    const gross = sums ? sums.gross : o.grossOrderValue;
    const net = sums ? sums.net : o.netOrderValue;

    entry.totalOrders += 1;
    entry.grossOrderValue += gross;
    entry.netOrderValue += net;
    if (entry.sampleOrderIds.length < 6) entry.sampleOrderIds.push(o.orderId);

    if (ful && ful.shipmentStatus === 'Delivered' && ful.rtoStatus === 'None') {
      entry.eligibleDeliveredOrders += 1;
      entry.deliveredNetRevenue += net;
    }
    if (o.paymentMode === 'COD' && ful && ful.dispatchDate !== null) {
      entry.dispatchedCodOrders += 1;
    }
  }

  for (const r of slice.returns) {
    const entry = acc.get(r.returnChannel);
    if (!entry) continue;
    const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
    if (rl) entry.reverseLogisticsCost += rl.totalReverseCost;
    if (r.returnType === 'Customer-Initiated Return') {
      entry.custReturnOrders.add(r.orderId);
      entry.refunds += r.refundAmount;
    } else {
      entry.rtoOrders.add(r.orderId);
    }
  }

  return CHANNELS.map((channel) => {
    const e = acc.get(channel)!;
    return {
      channel,
      totalOrders: e.totalOrders,
      eligibleDeliveredOrders: e.eligibleDeliveredOrders,
      grossOrderValue: e.grossOrderValue,
      netOrderValue: e.netOrderValue,
      deliveredNetRevenue: e.deliveredNetRevenue,
      refunds: e.refunds,
      retainedRevenue: Math.max(0, e.deliveredNetRevenue - e.refunds),
      customerReturnedOrders: e.custReturnOrders.size,
      customerReturnRate: safePercent(e.custReturnOrders.size, e.eligibleDeliveredOrders, 1),
      dispatchedCodOrders: e.dispatchedCodOrders,
      rtoOrders: e.rtoOrders.size,
      rtoRate: safePercent(e.rtoOrders.size, e.dispatchedCodOrders, 1),
      reverseLogisticsCost: e.reverseLogisticsCost,
      sampleOrderIds: e.sampleOrderIds,
    };
  });
}

/**
 * Time-series trajectory for Customer Return Rate, COD RTO Rate, Retained Revenue, and Refunds.
 * Automatically aggregates by Week for windows <= 105 days and by Month for longer windows.
 */
export function computeTrajectory(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  filters: AnalyticsFilterState
): TrajectoryPoint[] {
  const spanDays = countInclusiveDays(filters.dateWindow.startDate, filters.dateWindow.endDate);
  const useWeekly = spanDays <= 105;

  const getBucketMeta = (isoDate: string): { key: string; label: string } => {
    if (!useWeekly) {
      const [y, m] = isoDate.split('-');
      const monthIdx = Math.max(0, Math.min(11, Number(m) - 1));
      return { key: `${y}-${m}`, label: `${MONTH_NAMES[monthIdx]} ${y.slice(2)}` };
    }
    // 7-day rolling bucket anchored to window startDate so every bucket has clean chronological order
    const offset = Math.max(0, countInclusiveDays(filters.dateWindow.startDate, isoDate) - 1);
    const weekIndex = Math.floor(offset / 7);
    const key = `W${String(weekIndex + 1).padStart(2, '0')}`;
    const [, m, d] = isoDate.split('-');
    const monthLabel = MONTH_NAMES[Math.max(0, Math.min(11, Number(m) - 1))];
    return { key, label: `${key} (${d} ${monthLabel})` };
  };

  const refundByOrder = new Map<string, number>();
  const custReturnedOrders = new Set<string>();
  const rtoOrderIds = new Set<string>();
  for (const r of slice.returns) {
    if (r.returnType === 'Customer-Initiated Return') {
      custReturnedOrders.add(r.orderId);
      refundByOrder.set(r.orderId, (refundByOrder.get(r.orderId) ?? 0) + r.refundAmount);
    } else {
      rtoOrderIds.add(r.orderId);
    }
  }

  const buckets = new Map<
    string,
    {
      label: string;
      startDate: string;
      endDate: string;
      totalOrders: number;
      eligibleDeliveredOrders: number;
      customerReturnedOrders: number;
      dispatchedCodOrders: number;
      rtoOrders: number;
      retainedRevenue: number;
      refunds: number;
      sampleOrderIds: string[];
    }
  >();

  const lineRevByOrder = new Map<string, number>();
  if (slice.hasLineLevelFilter) {
    for (const li of slice.lineItems) {
      lineRevByOrder.set(li.orderId, (lineRevByOrder.get(li.orderId) ?? 0) + li.lineRevenue);
    }
  }

  for (const o of slice.orders) {
    const ful = indexed.fulfilmentByOrderId.get(o.orderId);
    const meta = getBucketMeta(o.orderDate);
    const b = buckets.get(meta.key) ?? {
      label: meta.label,
      startDate: o.orderDate,
      endDate: o.orderDate,
      totalOrders: 0,
      eligibleDeliveredOrders: 0,
      customerReturnedOrders: 0,
      dispatchedCodOrders: 0,
      rtoOrders: 0,
      retainedRevenue: 0,
      refunds: 0,
      sampleOrderIds: [],
    };
    if (o.orderDate < b.startDate) b.startDate = o.orderDate;
    if (o.orderDate > b.endDate) b.endDate = o.orderDate;
    b.totalOrders += 1;
    if (b.sampleOrderIds.length < 6) b.sampleOrderIds.push(o.orderId);

    const isDelivered = Boolean(ful && ful.shipmentStatus === 'Delivered' && ful.rtoStatus === 'None');
    if (isDelivered) {
      b.eligibleDeliveredOrders += 1;
      const ref = refundByOrder.get(o.orderId) ?? 0;
      const orderNet = slice.hasLineLevelFilter
        ? (lineRevByOrder.get(o.orderId) ?? 0)
        : o.netOrderValue;
      b.refunds += ref;
      b.retainedRevenue += Math.max(0, orderNet - ref);
      if (custReturnedOrders.has(o.orderId)) b.customerReturnedOrders += 1;
    }

    if (o.paymentMode === 'COD' && ful && ful.dispatchDate !== null) {
      b.dispatchedCodOrders += 1;
      if (rtoOrderIds.has(o.orderId)) b.rtoOrders += 1;
    }

    buckets.set(meta.key, b);
  }

  return [...buckets.entries()]
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([bucketKey, b]) => ({
      bucketKey,
      label: b.label,
      startDate: b.startDate,
      endDate: b.endDate,
      totalOrders: b.totalOrders,
      eligibleDeliveredOrders: b.eligibleDeliveredOrders,
      customerReturnedOrders: b.customerReturnedOrders,
      customerReturnRatePct: safePercent(b.customerReturnedOrders, b.eligibleDeliveredOrders, 1).value,
      dispatchedCodOrders: b.dispatchedCodOrders,
      rtoOrders: b.rtoOrders,
      rtoRatePct: safePercent(b.rtoOrders, b.dispatchedCodOrders, 1).value,
      retainedRevenue: b.retainedRevenue,
      refunds: b.refunds,
      sampleOrderIds: b.sampleOrderIds,
    }));
}

/**
 * Joined Return Investigation Table: Order -> Customer -> Product -> Return -> QC -> Reverse Logistics
 */
export function buildReturnInvestigationRows(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): ReturnInvestigationRow[] {
  return slice.returns
    .map((r) => {
      const ord = indexed.orderById.get(r.orderId);
      const cust = indexed.customerById.get(r.customerId);
      const li = indexed.lineItemById.get(r.lineItemId);
      const prod = li ? indexed.productById.get(li.productId) : undefined;
      const qc = indexed.qcByReturnId.get(r.returnId);
      const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
      const ful = indexed.fulfilmentByOrderId.get(r.orderId);

      return {
        returnId: r.returnId,
        orderId: r.orderId,
        lineItemId: r.lineItemId,
        orderDate: ord?.orderDate ?? r.returnInitiatedDate,
        customerId: r.customerId,
        customerName: cust?.customerName ?? r.customerId,
        customerType: cust?.customerType ?? 'First-Time',
        channel: r.returnChannel,
        paymentMode: ord?.paymentMode ?? 'Prepaid',
        productId: prod?.productId ?? li?.productId ?? 'Unknown',
        sku: prod?.sku ?? '—',
        productName: prod?.productName ?? 'Unknown Product',
        productVersion: prod?.productVersion ?? '—',
        category: prod?.category ?? 'Commuter Bags',
        colour: prod?.colour ?? '—',
        returnType: r.returnType,
        returnStatus: r.returnStatus,
        returnInitiatedDate: r.returnInitiatedDate,
        physicalReceiptDate: r.physicalReceiptDate,
        returnReasonCategory: r.returnReasonCategory,
        qcLifecycleStatus: r.qcLifecycleStatus,
        qcGrade: (qc?.qcGrade ?? 'Pending') as ReturnInvestigationRow['qcGrade'],
        resellableStatus: qc?.resellableStatus ?? 'Inspection Pending',
        damageCategory: qc?.damageCategory ?? 'Awaiting Inspection',
        returnedQuantity: r.returnedQuantity,
        refundAmount: r.refundAmount,
        reverseCost: rl?.totalReverseCost ?? 0,
        inventoryBlockedDays: rl?.inventoryBlockedDays ?? 0,
        reverseTransitDays: ful?.reverseTransitDays ?? null,
      };
    })
    .sort((a, b) => b.returnInitiatedDate.localeCompare(a.returnInitiatedDate));
}

/**
 * Customer Save Centre deterministic queue from synthetic support tickets.
 * Rule-based prototype action categories — never blocks, delays, or manipulates legitimate return rights.
 */
export function buildCustomerSaveCentreQueue(
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): CustomerSaveQueueItem[] {
  const qualifyingCategories = new Set([
    'Laptop Fit',
    'Colour Mismatch',
    'Product Dimensions',
    'Refund Status',
  ]);

  const items: CustomerSaveQueueItem[] = [];

  for (const t of slice.tickets) {
    if (!qualifyingCategories.has(t.issueCategory) && !t.returnIntentDetected) continue;

    const cust = indexed.customerById.get(t.customerId);
    const ord = t.orderId ? indexed.orderById.get(t.orderId) : undefined;
    const prod = t.productId ? indexed.productById.get(t.productId) : undefined;
    const custTickets = indexed.ticketsByCustomerId.get(t.customerId)?.length ?? 1;
    const custOrders = indexed.ordersByCustomerId.get(t.customerId)?.length ?? 0;

    let suggestedActionCategory = 'Transparent Return / Exchange Support';
    let suggestedActionRationale =
      'Prototype rule: Confirm customer preference for immediate refund or voluntary exchange without delaying return eligibility.';
    let priorityTier: CustomerSaveQueueItem['priorityTier'] = 'Standard';

    if (t.issueCategory === 'Laptop Fit') {
      suggestedActionCategory = 'Voluntary Size Upgrade / Voyager 40L Exchange Option';
      suggestedActionRationale =
        'Prototype rule: Share verified laptop-compartment internal dimensions (cm) and offer optional exchange to 17-inch Voyager 40L alongside frictionless return.';
      priorityTier = t.returnIntentDetected || t.resolutionStatus !== 'Resolved' ? 'High' : 'Medium';
    } else if (t.issueCategory === 'Colour Mismatch') {
      suggestedActionCategory = 'Natural-Light Colour Swap Option (e.g., Black / Sage Green)';
      suggestedActionRationale =
        'Prototype rule: Offer voluntary colour-variant exchange with daylight reference photos while preserving full refund option.';
      priorityTier = t.returnIntentDetected ? 'High' : 'Medium';
    } else if (t.issueCategory === 'Product Dimensions') {
      suggestedActionCategory = 'Verified Dimension Spec Sheet & Capacity Guidance';
      suggestedActionRationale =
        'Prototype rule: Provide exact H×W×D dimension diagram and compartment layout; offer easy exchange if capacity differs from use case.';
      priorityTier = t.returnIntentDetected ? 'Medium' : 'Standard';
    } else if (t.issueCategory === 'Refund Status') {
      suggestedActionCategory = 'Proactive Refund SLA Status & Receipt Transparency';
      suggestedActionRationale =
        'Prototype rule: Surface warehouse receipt timestamp and refund settlement status to reduce repeat follow-ups and preserve trust.';
      priorityTier = t.resolutionStatus === 'Escalated' || t.resolutionStatus === 'Open' ? 'High' : 'Medium';
    } else if (t.returnIntentDetected) {
      suggestedActionCategory = 'Frictionless Assisted Return / Exchange Triage';
      suggestedActionRationale =
        'Prototype rule: Acknowledge return intent promptly; capture structured root cause for merchandising feedback.';
      priorityTier = t.resolutionStatus !== 'Resolved' ? 'High' : 'Medium';
    }

    items.push({
      ticketId: t.ticketId,
      ticketDate: t.ticketDate,
      customerId: t.customerId,
      customerName: cust?.customerName ?? t.customerId,
      customerType: cust?.customerType ?? 'First-Time',
      city: cust?.city ?? '—',
      communicationPreference: cust?.communicationPreference ?? 'Email',
      orderId: t.orderId,
      orderStatus: ord?.orderStatus ?? 'Unlinked / Pre-Purchase',
      channel: ord?.channel ?? t.channel,
      productId: t.productId,
      productName: prod?.productName ?? 'Unidentified SKU',
      colour: prod?.colour ?? '—',
      issueCategory: t.issueCategory,
      issueDescription: t.issueDescription,
      resolutionStatus: t.resolutionStatus,
      resolutionType: t.resolutionType,
      returnIntentDetected: t.returnIntentDetected,
      customerTotalTickets: custTickets,
      customerTotalOrders: custOrders,
      suggestedActionCategory,
      suggestedActionRationale,
      priorityTier,
    });
  }

  const tierRank = { High: 1, Medium: 2, Standard: 3 };
  return items.sort(
    (a, b) =>
      tierRank[a.priorityTier] - tierRank[b.priorityTier] ||
      b.ticketDate.localeCompare(a.ticketDate)
  );
}

/**
 * Deterministic, Evidence-Grounded Rule-Based Insights Engine (Stage 3 Foundation — NO LLM calls).
 * Every insight carries exact numerator, denominator, affected entity, supporting record IDs,
 * explicit classification (Verified Finding / Statistical Pattern / Hypothesis Requiring Validation),
 * and disciplined non-causal phrasing.
 */
export function generateDeterministicInsights(params: {
  commerce: CommerceMetrics;
  returns: ReturnMetrics;
  contribution: ContributionMarginBridge;
  marketing: MarketingMetrics;
  products: ProductAnalyticsMetrics;
  channels: ChannelSummaryRow[];
  operations: OperationsMetrics;
}): DeterministicInsight[] {
  const { returns, contribution, marketing, products, channels, operations } = params;
  const insights: DeterministicInsight[] = [];

  // 1. Verified Finding: Commuter 28L Laptop Claim Mismatch (16" vs 15.6")
  // Always sourced from governed byProductName distinct-order grain (never summing overlapping colour-variant orders)
  const c28 = products.commuter28LAudit;
  const c28ProductLine = products.byProductName.find((p) => p.productName === 'Commuter 28L');
  const flaggedCount = c28.flaggedCreatives.length + c28.flaggedListings.length;
  if (flaggedCount > 0 && c28ProductLine) {
    const c28Deliv = c28ProductLine.distinctDeliveredOrders;
    const c28Ret = c28ProductLine.distinctReturnedOrders;
    const c28Rate = c28ProductLine.customerReturnRate;
    const overlapNote =
      c28ProductLine.variantOrderOverlapCount > 0
        ? ` (${c28ProductLine.returnedLineItems}/${c28ProductLine.deliveredLineItems} line items; ${c28ProductLine.variantOrderOverlapCount} multi-variant orders contained ≥2 Commuter 28L colours)`
        : '';
    insights.push({
      id: 'INS-01',
      title: 'Verified Commuter 28L Laptop Spec Mismatch (16" Claim vs. 15.6" Official Spec)',
      classification: 'Verified Finding',
      stakeholder: 'Growth & Marketing',
      finding: `Auditing synthetic creatives and channel PDPs confirmed ${c28.flaggedCreatives.length} active/flagged ad creatives and ${c28.flaggedListings.length} channel listings advertising "Up to 16 inches" against Commuter 28L’s official "${c28.officialSpec}" specification. Across the active window, Commuter 28L recorded a ${c28Rate.formatted} customer return rate (${c28Ret} of ${c28Deliv} distinct delivered orders${overlapNote}), with Laptop Fit accounting for ${c28.laptopFitReturnSharePct.formatted} of its return lines.`,
      supportingMetricName: 'Commuter 28L Customer Return Rate (Order Grain)',
      supportingMetricValue: c28Rate.formatted,
      numeratorLabel: 'Commuter 28L Distinct Returned Orders',
      numeratorValue: c28Ret,
      denominatorLabel: 'Commuter 28L Distinct Delivered Orders',
      denominatorValue: c28Deliv,
      affectedDimension: 'Product: Commuter 28L (PROD-001/002/003)',
      supportingRecordEntity: 'creatives',
      supportingRecordIds: c28.flaggedCreatives.map((c) => c.creativeId).slice(0, 4),
      confidence: 'High',
      businessImplication:
        'Directly verifiable spec discrepancy between marketing/PDP copy and product engineering specification creates avoidable expectation gaps.',
      suggestedNextInvestigation:
        'Audit flagged creatives and PDP copy immediately; compare post-correction Laptop Fit return rates on subsequent order cohorts.',
    });
  }

  // 2. Verified Finding: Highest-Return Channel Divergence (Myntra vs Overall)
  const sortedChannels = [...channels]
    .filter((c) => c.eligibleDeliveredOrders >= 20 && c.customerReturnRate.value !== null)
    .sort((a, b) => (b.customerReturnRate.value ?? 0) - (a.customerReturnRate.value ?? 0));
  if (sortedChannels.length >= 2) {
    const topCh = sortedChannels[0];
    const lowestCh = sortedChannels[sortedChannels.length - 1];
    insights.push({
      id: 'INS-02',
      title: `${topCh.channel} Exhibits the Highest Channel Customer Return Rate (${topCh.customerReturnRate.formatted})`,
      classification: 'Verified Finding',
      stakeholder: 'CEO',
      finding: `${topCh.channel} recorded ${topCh.customerReturnedOrders} customer-returned orders across ${topCh.eligibleDeliveredOrders} eligible delivered orders (${topCh.customerReturnRate.formatted}), compared with ${lowestCh.customerReturnRate.formatted} on ${lowestCh.channel} and ${returns.customerInitiatedReturnRate.formatted} portfolio-wide. Cash refunds on ${topCh.channel} totalled ${formatInrCompact(topCh.refunds)}.`,
      supportingMetricName: `${topCh.channel} Customer-Initiated Return Rate`,
      supportingMetricValue: topCh.customerReturnRate.formatted,
      numeratorLabel: `${topCh.channel} Returned Orders`,
      numeratorValue: topCh.customerReturnedOrders,
      denominatorLabel: `${topCh.channel} Eligible Delivered Orders`,
      denominatorValue: topCh.eligibleDeliveredOrders,
      affectedDimension: `Channel: ${topCh.channel}`,
      supportingRecordEntity: 'orders',
      supportingRecordIds: topCh.sampleOrderIds.slice(0, 4),
      confidence: 'High',
      businessImplication:
        'Elevated channel return rates compress net realised revenue and multiply reverse pickup and QC processing costs.',
      suggestedNextInvestigation:
        'Inspect outdated Myntra listings and dimension-table visibility in Product & Content Audit to assess whether listing freshness correlates with appearance/size returns.',
    });
  }

  // 3. Statistical Pattern: Colour-Level Return Dispersion (Data-derived, never hardcoded)
  const qualifyingColours = products.byColour.filter(
    (c) => c.distinctDeliveredOrders >= 30 && c.customerReturnRate.value !== null
  );
  const topColour = [...qualifyingColours].sort(
    (a, b) => (b.customerReturnRate.value ?? 0) - (a.customerReturnRate.value ?? 0)
  )[0];
  if (topColour) {
    const sampleReturns = products.bySku
      .filter((s) => s.colour === topColour.colour)
      .flatMap((s) => s.sampleReturnIds)
      .slice(0, 4);
    insights.push({
      id: 'INS-03',
      title: `${topColour.colour} Variants Show Elevated Return Concentration (${topColour.customerReturnRate.formatted})`,
      classification: 'Statistical Pattern',
      stakeholder: 'Customer Experience',
      finding: `Across colourways with ≥30 delivered orders, ${topColour.colour} recorded the highest observed customer return rate at ${topColour.customerReturnRate.formatted} (${topColour.distinctReturnedOrders} returned orders / ${topColour.distinctDeliveredOrders} delivered orders), including ${topColour.colourMismatchReturnCount} Colour Mismatch line returns. Correlation with colourway does not by itself prove studio-lighting causation.`,
      supportingMetricName: `${topColour.colour} Customer Return Rate`,
      supportingMetricValue: topColour.customerReturnRate.formatted,
      numeratorLabel: `${topColour.colour} Returned Orders`,
      numeratorValue: topColour.distinctReturnedOrders,
      denominatorLabel: `${topColour.colour} Delivered Orders`,
      denominatorValue: topColour.distinctDeliveredOrders,
      affectedDimension: `Colour: ${topColour.colour}`,
      supportingRecordEntity: 'returns',
      supportingRecordIds: sampleReturns,
      confidence: 'Medium',
      businessImplication:
        'Concentrated colour-variant returns create disproportionate refund leakage and Grade B/Non-Resellable stock exposure.',
      suggestedNextInvestigation:
        'Cross-check studio creator reels vs. daylight PDP photography on this colourway and review Colour Mismatch tickets in Customer Save Centre.',
    });
  }

  // 4. Verified Finding: Return-Related Cost Leakage Impact on Contribution Margin
  const leak = contribution.returnRelatedCostLeakage;
  insights.push({
    id: 'INS-04',
    title: `Return & RTO Cost Leakage Absorbed ${leak.leakagePctOfDeliveredNet.formatted} of Delivered Net Revenue`,
    classification: 'Verified Finding',
    stakeholder: 'CEO',
    finding: `Combined return-related leakage totalled ${formatInrCompact(leak.totalLeakage)} — comprising ${formatInrCompact(leak.refunds)} in cash refunds, ${formatInrCompact(leak.rtoForwardFreightLost)} in lost COD RTO forward freight, ${formatInrCompact(leak.reverseLogistics)} in reverse logistics, and ${formatInrCompact(leak.inventoryWriteDown)} in QC Non-Resellable/Grade B COGS write-downs. Modelled Contribution After Marketing stands at ${contribution.contributionAfterMarketingPct.formatted} (${formatInrCompact(contribution.contributionAfterMarketing)}).`,
    supportingMetricName: 'Return-Related Cost Leakage %',
    supportingMetricValue: leak.leakagePctOfDeliveredNet.formatted,
    numeratorLabel: 'Total Return Cost Leakage (INR)',
    numeratorValue: leak.totalLeakage,
    denominatorLabel: 'Delivered Net Order Revenue (INR)',
    denominatorValue: contribution.deliveredNetOrderRevenue,
    affectedDimension: 'Portfolio Contribution Bridge',
    supportingRecordEntity: 'returns',
    supportingRecordIds: returns.reasonDistribution[0]?.sampleReturnIds.slice(0, 4) ?? [],
    confidence: 'Medium',
    businessImplication:
      'Reducing avoidable expectation-mismatch returns and COD RTO improves contribution margin directly across revenue retention, courier spend, and inventory write-offs.',
    suggestedNextInvestigation:
      'Review unit-economics assumptions in Settings & Governance (FIN-ASSUMP-01 to FIN-ASSUMP-07) and prioritise top return reasons by total refund + logistics cost.',
  });

  // 5. Statistical Pattern: COD RTO Exposure & Courier Partner Dispersion
  const worstPartner = [...operations.byPartner]
    .filter((p) => p.dispatchedCod >= 25 && p.rtoRate.value !== null)
    .sort((a, b) => (b.rtoRate.value ?? 0) - (a.rtoRate.value ?? 0))[0];
  if (worstPartner && operations.dispatchedCodOrderCount > 0) {
    insights.push({
      id: 'INS-05',
      title: `COD RTO Reached ${operations.codRtoRate.formatted} Overall (${worstPartner.rtoRate.formatted} via ${worstPartner.partner})`,
      classification: 'Statistical Pattern',
      stakeholder: 'Operations & Supply Chain',
      finding: `Across ${operations.dispatchedCodOrderCount} dispatched COD orders, ${operations.rtoOrderCount} returned to origin (${operations.codRtoRate.formatted}), strictly tracked separately from delivered customer returns. ${worstPartner.partner} showed the highest courier-level COD RTO rate at ${worstPartner.rtoRate.formatted} (${worstPartner.rtoOrders}/${worstPartner.dispatchedCod}). Additionally, ${operations.awaitingReversePickupCount} returns await pickup and ${operations.awaitingQcCount} physically received returns await QC.`,
      supportingMetricName: 'COD RTO Rate',
      supportingMetricValue: operations.codRtoRate.formatted,
      numeratorLabel: 'Distinct COD RTO Orders',
      numeratorValue: operations.rtoOrderCount,
      denominatorLabel: 'Dispatched COD Orders',
      denominatorValue: operations.dispatchedCodOrderCount,
      affectedDimension: `Fulfilment Partner: ${worstPartner.partner}`,
      supportingRecordEntity: 'returns',
      supportingRecordIds: operations.attentionQueue.slice(0, 4).map((q) => q.returnId),
      confidence: 'High',
      businessImplication:
        'Each COD RTO incurs non-recoverable forward freight, reverse transit cost, and blocked working capital without realising revenue.',
      suggestedNextInvestigation:
        'Evaluate address-verification and COD confirmation steps on high-RTO pincodes/lanes rather than attributing RTO solely to courier execution.',
    });
  }

  // 6. Hypothesis Requiring Validation: Attribution Gaps & Marketing Profitability Sensitivity
  const unattributedCount = marketing.missingUtmOrders + marketing.unresolvedOrders;
  if (unattributedCount > 0) {
    const gapPct = safePercent(unattributedCount, params.commerce.totalOrders, 1);
    const missingSample =
      marketing.attributionBreakdown.find((b) => b.classification === 'Missing UTM')
        ?.sampleOrderIds ?? [];
    insights.push({
      id: 'INS-06',
      title: `${gapPct.formatted} of Orders Lack Identifiable Attribution — ROAS Precision Caution`,
      classification: 'Hypothesis Requiring Validation',
      stakeholder: 'Growth & Marketing',
      finding: `${unattributedCount} of ${params.commerce.totalOrders} orders (${marketing.missingUtmOrders} Missing UTM + ${marketing.unresolvedOrders} Unknown/Unresolved) cannot be assigned to paid or organic channels without assumption, while ${marketing.partialUtmOrders} Partial UTM orders lack creative IDs. Portfolio Return-Adjusted ROAS is ${marketing.returnAdjustedRoas.formatted} on covered campaign-attributed orders (${marketing.attributionCoveragePct.formatted} overall source coverage).`,
      supportingMetricName: 'Unattributed Order Share (Missing UTM + Unresolved)',
      supportingMetricValue: gapPct.formatted,
      numeratorLabel: 'Missing UTM + Unresolved Orders',
      numeratorValue: unattributedCount,
      denominatorLabel: 'Total Filtered Orders',
      denominatorValue: params.commerce.totalOrders,
      affectedDimension: 'Attribution Tracking Hygiene',
      supportingRecordEntity: 'orders',
      supportingRecordIds: missingSample.slice(0, 4),
      confidence: 'Medium',
      businessImplication:
        'Low-ROAS campaigns could be under-credited if Missing UTM traffic originates from paid social or creator links; pausing campaigns solely on observed ROAS risks cutting profitable demand.',
      suggestedNextInvestigation:
        'Audit UTM parameter persistence across mobile checkout redirects and Instagram creator bio/story links before reallocating paid spend.',
    });
  }

  return insights;
}
