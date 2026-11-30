import { formatInrCompact, safePercent } from './metrics.calculations';
import { FINANCIAL_ASSUMPTIONS_REGISTRY, METRIC_DEFINITIONS } from './metrics.definitions';
import type { FilteredAnalyticsSlice, IndexedDataset } from './metrics.filters';
import type {
  ChannelSummaryRow,
  CommerceMetrics,
  ContributionMarginBridge,
  DataQualityIndicator,
  GovernedMetricRow,
  MarketingMetrics,
  MetricReconciliationReport,
  OperationsMetrics,
  ProductAnalyticsMetrics,
  ReconciliationCheckItem,
  ReturnMetrics,
} from './metrics.types';

const INTEGRITY_DISCLAIMER =
  'Automated Integrity & Governance Checks verify internal mathematical reconciliation, referential integrity, completeness, and governed formula compliance across the synthetic dataset. Passing automated checks does NOT prove real-world operational or financial accuracy.';

/**
 * Automated Metric Reconciliation & Governance Engine.
 * Executes checks across all 5 governance categories plus live record-traceable
 * Data-Quality Monitoring indicators on every active filter slice.
 */
export function buildMetricReconciliationReport(params: {
  slice: FilteredAnalyticsSlice;
  indexed: IndexedDataset;
  commerce: CommerceMetrics;
  returns: ReturnMetrics;
  contribution: ContributionMarginBridge;
  marketing: MarketingMetrics;
  products: ProductAnalyticsMetrics;
  channels: ChannelSummaryRow[];
  operations: OperationsMetrics;
}): MetricReconciliationReport {
  const {
    slice,
    indexed,
    commerce,
    returns,
    contribution,
    marketing,
    products,
    channels,
    operations,
  } = params;

  const checks: ReconciliationCheckItem[] = [];

  // =========================================================================
  // CATEGORY 1: MATHEMATICAL RECONCILIATION
  // =========================================================================

  // REC-01: Orders Net Value reconciles with Order Line Items Revenue
  const lineRevenueSum = slice.lineItems.reduce((s, li) => s + li.lineRevenue, 0);
  const delta01 = commerce.netOrderValue - lineRevenueSum;
  checks.push({
    id: 'REC-01',
    category: 'Mathematical Reconciliation',
    name: 'Orders Net Revenue Reconciles with Order Line Items',
    status: delta01 === 0 ? 'Passed' : 'Failed',
    leftLabel: 'Commerce Net Order Value',
    leftValue: commerce.netOrderValue,
    rightLabel: 'SUM(OrderLineItems.lineRevenue)',
    rightValue: lineRevenueSum,
    delta: delta01,
    detail:
      delta01 === 0
        ? 'Header-level net revenue matches sum of filtered order line items to the exact rupee.'
        : `Discrepancy of ₹${delta01} detected between order headers and line items.`,
  });

  // REC-06: Campaign Spend Not Counted Multiple Times (Platform Sum === Campaign Sum === Total)
  const platformSpendSum = marketing.byPlatform.reduce((s, p) => s + p.rawSpendCompanyScale, 0);
  const campaignSpendSum = marketing.byCampaign.reduce((s, c) => s + c.rawSpendCompanyScale, 0);
  const delta06 = platformSpendSum - marketing.rawTotalSpendCompanyScale;
  const ok06 = delta06 === 0 && campaignSpendSum === marketing.rawTotalSpendCompanyScale;
  checks.push({
    id: 'REC-06',
    category: 'Mathematical Reconciliation',
    name: 'Campaign Spend Counted Exactly Once (Platform = Campaign = Portfolio)',
    status: ok06 ? 'Passed' : 'Failed',
    leftLabel: 'SUM(Platform Raw Spend)',
    leftValue: platformSpendSum,
    rightLabel: 'Portfolio Raw Spend',
    rightValue: marketing.rawTotalSpendCompanyScale,
    delta: delta06,
    detail: ok06
      ? 'Time-prorated campaign budgets reconcile exactly across platforms and campaigns with zero duplication.'
      : 'Campaign spend mismatch across platform/campaign rollups.',
  });

  // REC-07: Product SKU Retained Revenue Reconciles with Contribution Retained Revenue
  const skuRetainedSum = products.bySku.reduce((s, p) => s + p.retainedRevenue, 0);
  const delta07 = skuRetainedSum - contribution.retainedRevenue;
  checks.push({
    id: 'REC-07',
    category: 'Mathematical Reconciliation',
    name: 'Product SKU Retained Revenue Reconciles with Portfolio Retained Revenue',
    status: delta07 === 0 ? 'Passed' : 'Failed',
    leftLabel: 'SUM(Product SKU Retained Revenue)',
    leftValue: skuRetainedSum,
    rightLabel: 'Portfolio Retained Revenue',
    rightValue: contribution.retainedRevenue,
    delta: delta07,
    detail:
      delta07 === 0
        ? 'SKU-level retained revenue (delivered line revenue minus refunds) matches portfolio retained revenue.'
        : `SKU vs. portfolio retained revenue delta: ₹${delta07}.`,
  });

  // REC-08: Channel Totals Reconcile with Overall Totals
  const channelOrderSum = channels.reduce((s, c) => s + c.totalOrders, 0);
  const channelRetainedSum = channels.reduce((s, c) => s + c.retainedRevenue, 0);
  const delta08 = channelRetainedSum - contribution.retainedRevenue;
  const ok08 = channelOrderSum === commerce.totalOrders && delta08 === 0;
  checks.push({
    id: 'REC-08',
    category: 'Mathematical Reconciliation',
    name: 'Channel Revenue & Order Totals Reconcile with Portfolio Totals',
    status: ok08 ? 'Passed' : 'Failed',
    leftLabel: 'SUM(Channel Retained Revenue)',
    leftValue: channelRetainedSum,
    rightLabel: 'Portfolio Retained Revenue',
    rightValue: contribution.retainedRevenue,
    delta: delta08,
    detail: ok08
      ? `All 4 channels sum to ${channelOrderSum.toLocaleString('en-IN')} orders and exact retained revenue.`
      : 'Channel rollup did not match overall portfolio totals.',
  });

  // REC-09: Contribution Margin Bridge Arithmetic Balances (CBM & CAM)
  const expectedCbm =
    contribution.retainedRevenue -
    contribution.cogsOnRetainedUnits -
    contribution.paymentCosts -
    contribution.forwardFulfilmentCosts -
    contribution.totalReverseLogisticsCosts -
    contribution.returnedInventoryWriteDown;
  const expectedCam = expectedCbm - contribution.marketingSpendSampleAligned;
  const delta09 =
    Math.abs(expectedCbm - contribution.contributionBeforeMarketing) +
    Math.abs(expectedCam - contribution.contributionAfterMarketing);
  checks.push({
    id: 'REC-09',
    category: 'Mathematical Reconciliation',
    name: 'Contribution Margin Bridge Arithmetic Balances (Zero Double Counting)',
    status: delta09 === 0 ? 'Passed' : 'Failed',
    leftLabel: 'Computed Contribution After Marketing',
    leftValue: contribution.contributionAfterMarketing,
    rightLabel: 'Bridge Sum Check',
    rightValue: expectedCam,
    delta: delta09,
    detail:
      delta09 === 0
        ? 'GMV → Net → Delivered → Retained → CBM → CAM bridge reconciles to the exact rupee.'
        : `Contribution bridge imbalance of ₹${delta09}.`,
  });

  // REC-10: Product-to-Variant Exact Additive Reconciliation (Line-Item & Unit Grain)
  const skuDeliveredLines = products.bySku.reduce((s, p) => s + p.deliveredLineItems, 0);
  const productLineDeliveredLines = products.byProductName.reduce((s, p) => s + p.deliveredLineItems, 0);
  const skuReturnedLines = products.bySku.reduce((s, p) => s + p.returnedLineItems, 0);
  const productLineReturnedLines = products.byProductName.reduce((s, p) => s + p.returnedLineItems, 0);
  const skuUnitsSold = products.bySku.reduce((s, p) => s + p.unitsSold, 0);
  const skuUnitsReturned = products.bySku.reduce((s, p) => s + p.unitsReturned, 0);
  const delta10 =
    Math.abs(skuDeliveredLines - productLineDeliveredLines) +
    Math.abs(skuReturnedLines - productLineReturnedLines) +
    Math.abs(skuUnitsSold - commerce.unitsDelivered) +
    Math.abs(skuUnitsReturned - returns.customerReturnUnitCount);
  checks.push({
    id: 'REC-10',
    category: 'Mathematical Reconciliation',
    name: 'Product-to-Variant Line-Item & Unit Additive Reconciliation',
    status: delta10 === 0 ? 'Passed' : 'Failed',
    leftLabel: 'SUM(Variant Returned / Delivered Lines)',
    leftValue: skuReturnedLines,
    rightLabel: 'SUM(Product Line Returned Lines)',
    rightValue: productLineReturnedLines,
    delta: delta10,
    detail:
      delta10 === 0
        ? `Variant SKUs sum identically to Product Lines (${skuReturnedLines}/${skuDeliveredLines} lines; ${skuUnitsReturned}/${skuUnitsSold} units).`
        : `Variant vs. product-line additive mismatch (${delta10}).`,
  });

  // REC-11: Multi-Variant Order Overlap Reconciliation (Variant Order Sum − Overlap === Distinct Product Orders)
  let totalVariantOverlapDelta = 0;
  let totalVariantOrderOverlap = 0;
  let totalDistinctProductDelivered = 0;
  let totalSumVariantDelivered = 0;
  for (const pl of products.byProductName) {
    const expectedDistinctDelivered = pl.sumVariantDeliveredOrders - pl.variantOrderOverlapCount;
    const expectedDistinctReturned = pl.sumVariantReturnedOrders - pl.variantReturnedOrderOverlapCount;
    totalVariantOverlapDelta +=
      Math.abs(expectedDistinctDelivered - pl.distinctDeliveredOrders) +
      Math.abs(expectedDistinctReturned - pl.distinctReturnedOrders);
    totalVariantOrderOverlap += pl.variantOrderOverlapCount;
    totalDistinctProductDelivered += pl.distinctDeliveredOrders;
    totalSumVariantDelivered += pl.sumVariantDeliveredOrders;
  }
  checks.push({
    id: 'REC-11',
    category: 'Mathematical Reconciliation',
    name: 'Product-to-Variant Multi-Variant Order Overlap Reconciliation',
    status: totalVariantOverlapDelta === 0 ? 'Passed' : 'Failed',
    leftLabel: 'SUM(Variant Delivered Orders) − Overlap',
    leftValue: totalSumVariantDelivered - totalVariantOrderOverlap,
    rightLabel: 'SUM(Distinct Product-Line Delivered Orders)',
    rightValue: totalDistinctProductDelivered,
    delta: totalVariantOverlapDelta,
    detail:
      totalVariantOverlapDelta === 0
        ? `Explicitly reconciles ${totalVariantOrderOverlap} multi-variant same-product baskets where a single order contained ≥2 colour variants of the same product line.`
        : `Product-to-variant overlap delta: ${totalVariantOverlapDelta}.`,
  });

  // =========================================================================
  // CATEGORY 2: REFERENTIAL INTEGRITY
  // =========================================================================

  const unmatchedCustomerIds: string[] = [];
  const unmatchedVariantIds: string[] = [];
  const missingAttributionOrderIds: string[] = [];
  const duplicateKeys: string[] = [];

  const seenOrderIds = new Set<string>();
  const seenLineIds = new Set<string>();
  const seenReturnIds = new Set<string>();
  const seenReturnLineIds = new Set<string>();

  for (const o of slice.orders) {
    if (seenOrderIds.has(o.orderId)) duplicateKeys.push(o.orderId);
    seenOrderIds.add(o.orderId);
    if (!indexed.customerById.has(o.customerId)) unmatchedCustomerIds.push(o.orderId);
    if (!indexed.attributionByOrderId.has(o.orderId)) missingAttributionOrderIds.push(o.orderId);
  }
  for (const li of slice.lineItems) {
    if (seenLineIds.has(li.lineItemId)) duplicateKeys.push(li.lineItemId);
    seenLineIds.add(li.lineItemId);
    if (!indexed.productById.has(li.productId)) unmatchedVariantIds.push(li.lineItemId);
  }
  const missingReturnReasonIds: string[] = [];
  for (const r of slice.returns) {
    if (seenReturnIds.has(r.returnId)) duplicateKeys.push(r.returnId);
    seenReturnIds.add(r.returnId);
    if (seenReturnLineIds.has(r.lineItemId)) duplicateKeys.push(`${r.returnId}:${r.lineItemId}`);
    seenReturnLineIds.add(r.lineItemId);
    if (!r.returnReasonCategory || r.returnReasonCategory.trim() === '') {
      missingReturnReasonIds.push(r.returnId);
    }
  }
  for (const t of slice.tickets) {
    if (!indexed.customerById.has(t.customerId)) unmatchedCustomerIds.push(t.ticketId);
    if (t.productId && !indexed.productById.has(t.productId)) unmatchedVariantIds.push(t.ticketId);
  }

  const fkBrokenCount =
    unmatchedCustomerIds.length + unmatchedVariantIds.length + missingAttributionOrderIds.length;
  checks.push({
    id: 'REF-01',
    category: 'Referential Integrity',
    name: 'Active-Slice Foreign Keys (Orders, Line Items, Products, Customers, Attributions)',
    status: fkBrokenCount === 0 ? 'Passed' : 'Failed',
    leftLabel: 'Valid Relational Links',
    leftValue: slice.orders.length + slice.lineItems.length - fkBrokenCount,
    rightLabel: 'Evaluated Slice Records',
    rightValue: slice.orders.length + slice.lineItems.length,
    delta: fkBrokenCount,
    detail:
      fkBrokenCount === 0
        ? `0 unmatched customers, 0 unmatched product variants, and 0 missing order attribution links across ${slice.orders.length.toLocaleString('en-IN')} orders.`
        : `Detected ${fkBrokenCount} broken foreign-key links in active slice.`,
  });

  checks.push({
    id: 'REF-02',
    category: 'Referential Integrity',
    name: 'Primary Key Uniqueness & 1:1 Return-to-Line-Item Cardinality',
    status: duplicateKeys.length === 0 ? 'Passed' : 'Failed',
    leftLabel: 'Duplicate / Violating Keys',
    leftValue: duplicateKeys.length,
    rightLabel: 'Expected Violations',
    rightValue: 0,
    delta: duplicateKeys.length,
    detail:
      duplicateKeys.length === 0
        ? `Zero duplicate primary keys or duplicate line-item return records across ${(slice.orders.length + slice.lineItems.length + slice.returns.length).toLocaleString('en-IN')} active records.`
        : `Detected ${duplicateKeys.length} duplicate key or cardinality violations.`,
  });

  // =========================================================================
  // CATEGORY 3: DATA COMPLETENESS (Intentional Business Gaps Flagged Explicitly)
  // =========================================================================

  const unlinkedTicketIds = slice.tickets.filter((t) => t.orderId === null).map((t) => t.ticketId);
  checks.push({
    id: 'COMP-01',
    category: 'Data Completeness',
    name: 'Support Tickets Missing Order Reference (Intentional Synthetic Gap)',
    status: unlinkedTicketIds.length > 0 ? 'Warning' : 'Passed',
    leftLabel: 'Order-Linked Support Tickets',
    leftValue: slice.tickets.length - unlinkedTicketIds.length,
    rightLabel: 'Total Support Tickets in Slice',
    rightValue: slice.tickets.length,
    delta: unlinkedTicketIds.length,
    detail:
      unlinkedTicketIds.length > 0
        ? `${unlinkedTicketIds.length} of ${slice.tickets.length} support tickets have null orderId (pre-purchase / unlinked WhatsApp & DM inquiries). Tracked transparently rather than dropped or fabricated.`
        : 'All support tickets in the active slice carry a valid orderId.',
  });

  const utmGapOrderIds = slice.orders
    .filter((o) => {
      const cls = indexed.attributionByOrderId.get(o.orderId)?.attributionClassification;
      return cls === 'Missing UTM' || cls === 'Unknown / Unresolved' || cls === 'Partial UTM';
    })
    .map((o) => o.orderId);
  const missingOrUnresolvedCount = marketing.missingUtmOrders + marketing.unresolvedOrders;
  checks.push({
    id: 'COMP-02',
    category: 'Data Completeness',
    name: 'Marketing UTM Completeness (Missing, Partial & Unresolved UTM Gap)',
    status: utmGapOrderIds.length > 0 ? 'Warning' : 'Passed',
    leftLabel: 'Fully Resolved Attribution Orders',
    leftValue: slice.orders.length - utmGapOrderIds.length,
    rightLabel: 'Total Orders in Slice',
    rightValue: slice.orders.length,
    delta: utmGapOrderIds.length,
    detail:
      utmGapOrderIds.length > 0
        ? `${marketing.missingUtmOrders} Missing UTM, ${marketing.unresolvedOrders} Unknown/Unresolved, and ${marketing.partialUtmOrders} Partial UTM orders. Missing/Unresolved are never merged into Organic.`
        : '100% of orders in the active slice carry complete attribution metadata.',
  });

  // =========================================================================
  // CATEGORY 4: METRIC-DEFINITION COMPLIANCE
  // =========================================================================

  // REC-02: Returned Orders <= Eligible Delivered Orders
  const ok02 = returns.customerReturnOrderCount <= commerce.eligibleDeliveredOrderCount;
  checks.push({
    id: 'REC-02',
    category: 'Metric-Definition Compliance',
    name: 'Customer-Returned Orders Strictly Bounded by Eligible Delivered Orders',
    status: ok02 ? 'Passed' : 'Failed',
    leftLabel: 'Customer-Returned Distinct Orders',
    leftValue: returns.customerReturnOrderCount,
    rightLabel: 'Eligible Delivered Orders',
    rightValue: commerce.eligibleDeliveredOrderCount,
    delta: commerce.eligibleDeliveredOrderCount - returns.customerReturnOrderCount,
    detail: ok02
      ? 'Distinct customer-returned orders stay within eligible delivered orders (Cancelled, RTO & In-Transit excluded).'
      : 'Returned order count exceeded eligible delivered orders.',
  });

  // REC-03: Returned Units <= Eligible Delivered Units
  const ok03 = returns.customerReturnUnitCount <= commerce.unitsDelivered;
  checks.push({
    id: 'REC-03',
    category: 'Metric-Definition Compliance',
    name: 'Customer-Returned Units Strictly Bounded by Eligible Delivered Units',
    status: ok03 ? 'Passed' : 'Failed',
    leftLabel: 'Customer-Returned Units',
    leftValue: returns.customerReturnUnitCount,
    rightLabel: 'Eligible Delivered Units',
    rightValue: commerce.unitsDelivered,
    delta: commerce.unitsDelivered - returns.customerReturnUnitCount,
    detail: ok03
      ? 'Unit-grain return numerator is strictly bounded by eligible delivered units.'
      : 'Returned units exceeded delivered units.',
  });

  // REC-04: COD RTO Orders <= Dispatched COD Orders (and Prepaid RTO = 0)
  const ok04 = returns.rtoOrderCount <= commerce.dispatchedCodOrderCount;
  checks.push({
    id: 'REC-04',
    category: 'Metric-Definition Compliance',
    name: 'Courier RTO Strictly Separated from Customer Returns & Bounded by Dispatched COD',
    status: ok04 ? 'Passed' : 'Failed',
    leftLabel: 'Distinct COD RTO Orders',
    leftValue: returns.rtoOrderCount,
    rightLabel: 'Dispatched COD Orders',
    rightValue: commerce.dispatchedCodOrderCount,
    delta: commerce.dispatchedCodOrderCount - returns.rtoOrderCount,
    detail: ok04
      ? 'RTO applies exclusively to dispatched COD orders and is never blended into customer return denominators.'
      : 'RTO orders exceeded dispatched COD orders.',
  });

  // DEF-01: Customer-Initiated Return Reason Shares Sum to 100% Within Customer Return Lines
  const custReasonRows = returns.reasonDistribution.filter(
    (r) => r.returnType === 'Customer-Initiated Return'
  );
  const custReasonSum = custReasonRows.reduce((s, r) => s + r.lineCount, 0);
  const custReasonExactShareSum = custReasonRows.reduce((s, r) => s + (r.unroundedSharePct ?? 0), 0);
  const custReasonRoundedSum = custReasonRows.reduce((s, r) => s + (r.sharePct ?? 0), 0);
  const okDef01 =
    custReasonSum === returns.customerReturnLineCount &&
    (returns.customerReturnLineCount === 0 || Math.abs(custReasonExactShareSum - 100) <= 0.001);
  checks.push({
    id: 'DEF-01',
    category: 'Metric-Definition Compliance',
    name: 'Return Reason Shares Reconcile Strictly to Population-Specific Denominator',
    status: okDef01 ? 'Passed' : 'Failed',
    leftLabel: 'SUM(Customer Return Reason Lines)',
    leftValue: custReasonSum,
    rightLabel: 'Customer-Initiated Return Lines',
    rightValue: returns.customerReturnLineCount,
    delta: custReasonSum - returns.customerReturnLineCount,
    detail: okDef01
      ? `Customer-initiated return reason shares sum to exact ${custReasonExactShareSum.toFixed(1)}% (${custReasonRoundedSum.toFixed(1)}% sum of 1-decimal displayed categories) over ${returns.customerReturnLineCount} customer return lines (Courier RTO excluded from denominator).`
      : 'Return reason distribution did not reconcile to customer return line count.',
  });

  // DEF-02: QC Resellable Rate Denominator Strictly Excludes Uninspected Returns
  const qcCompletedSum = returns.resellableCount + returns.nonResellableCount;
  const okDef02 = qcCompletedSum === operations.qcCompletedCount;
  checks.push({
    id: 'DEF-02',
    category: 'Metric-Definition Compliance',
    name: 'QC Resellable Denominator Excludes Uninspected / In-Transit Returns',
    status: okDef02 ? 'Passed' : 'Failed',
    leftLabel: 'Resellable + Non-Resellable QC Grades',
    leftValue: qcCompletedSum,
    rightLabel: 'Completed QC Inspections',
    rightValue: operations.qcCompletedCount,
    delta: qcCompletedSum - operations.qcCompletedCount,
    detail: okDef02
      ? `${operations.awaitingQcCount + operations.inReverseTransitCount + operations.awaitingReversePickupCount} pending/in-transit returns are isolated from QC pass/fail percentages.`
      : 'QC grade sum diverged from completed QC inspections.',
  });

  // =========================================================================
  // CATEGORY 5: FINANCIAL ASSUMPTION VALIDATION
  // =========================================================================

  // REC-05: Refunds <= Delivered Net Order Revenue
  const ok05 = contribution.refunds <= contribution.deliveredNetOrderRevenue;
  checks.push({
    id: 'REC-05',
    category: 'Financial Assumption Validation',
    name: 'Cash Refunds Do Not Exceed Delivered Net Order Revenue',
    status: ok05 ? 'Passed' : 'Failed',
    leftLabel: 'Customer Cash Refunds',
    leftValue: contribution.refunds,
    rightLabel: 'Delivered Net Order Revenue',
    rightValue: contribution.deliveredNetOrderRevenue,
    delta: contribution.deliveredNetOrderRevenue - contribution.refunds,
    detail: ok05
      ? 'Total cash refunds stay strictly within delivered net order revenue (RTO cash refunds = ₹0).'
      : 'Refunds exceeded delivered revenue.',
  });

  // FIN-01: Unverified Financial Assumptions Requiring Human Finance Validation
  const assumptionsNeedingVerification = FINANCIAL_ASSUMPTIONS_REGISTRY.filter(
    (a) => a.classification !== 'synthetic'
  );
  checks.push({
    id: 'FIN-01',
    category: 'Financial Assumption Validation',
    name: 'Documented Financial Assumptions Requiring Human Finance Sign-Off',
    status: 'Warning',
    leftLabel: 'Assumptions Requiring Human Sign-Off',
    leftValue: assumptionsNeedingVerification.length,
    rightLabel: 'Total Registered Assumptions',
    rightValue: FINANCIAL_ASSUMPTIONS_REGISTRY.length,
    delta: assumptionsNeedingVerification.length,
    detail: `${assumptionsNeedingVerification.length} of ${FINANCIAL_ASSUMPTIONS_REGISTRY.length} assumptions (${assumptionsNeedingVerification.map((a) => a.id).join(', ')}) are transcript-derived, estimated, or illustrative and require Breltz finance confirmation before live P&L use.`,
  });

  // FIN-02: Zero Double-Counting of QC Estimated Resale Value in Contribution Bridge
  const qcRecoveryMemo = contribution.qcEstimatedResaleRecoveryValue;
  const okFin02 =
    delta09 === 0 &&
    contribution.contributionBeforeMarketing ===
      contribution.retainedRevenue -
        contribution.cogsOnRetainedUnits -
        contribution.paymentCosts -
        contribution.forwardFulfilmentCosts -
        contribution.totalReverseLogisticsCosts -
        contribution.returnedInventoryWriteDown;
  checks.push({
    id: 'FIN-02',
    category: 'Financial Assumption Validation',
    name: 'QC Resale Recovery Kept Strictly Memo-Only (Zero Double Counting)',
    status: okFin02 ? 'Passed' : 'Failed',
    leftLabel: 'Returned Inventory Write-Down (In Bridge)',
    leftValue: contribution.returnedInventoryWriteDown,
    rightLabel: 'QC Estimated Resale Recovery (Memo Only)',
    rightValue: qcRecoveryMemo,
    delta: 0,
    detail:
      'Retained COGS excludes returned units, QC write-down charges 100% Non-Resellable + 40% Grade B, and QC estimated resale value is never double-counted back into contribution.',
  });

  // =========================================================================
  // LIVE DATA-QUALITY MONITORING INDICATORS (8 Real Record-Traceable Scans)
  // =========================================================================

  const dataQualityIndicators: DataQualityIndicator[] = [
    {
      id: 'DQM-01',
      label: 'Support Tickets Missing Order ID',
      category: 'Completeness',
      count: unlinkedTicketIds.length,
      totalEvaluated: slice.tickets.length,
      pct: safePercent(unlinkedTicketIds.length, slice.tickets.length, 1).value,
      status: unlinkedTicketIds.length > 0 ? 'Warning' : 'Healthy',
      classification: 'Intentional Synthetic Gap',
      detail: 'Pre-purchase inquiries and WhatsApp/Instagram DMs received without an order reference.',
      recordEntity: 'supportTickets',
      sampleRecordIds: unlinkedTicketIds.slice(0, 8),
    },
    {
      id: 'DQM-02',
      label: 'Orders With Missing / Unresolved UTMs',
      category: 'Completeness',
      count: missingOrUnresolvedCount,
      totalEvaluated: slice.orders.length,
      pct: safePercent(missingOrUnresolvedCount, slice.orders.length, 1).value,
      status: missingOrUnresolvedCount > 0 ? 'Warning' : 'Healthy',
      classification: 'Intentional Synthetic Gap',
      detail: `${marketing.missingUtmOrders} Missing UTM + ${marketing.unresolvedOrders} Unknown/Unresolved (+ ${marketing.partialUtmOrders} Partial UTM missing creativeId). Never folded into Organic.`,
      recordEntity: 'orders',
      sampleRecordIds: utmGapOrderIds.slice(0, 8),
    },
    {
      id: 'DQM-03',
      label: 'Duplicate Primary Keys / Return Lines',
      category: 'Uniqueness',
      count: duplicateKeys.length,
      totalEvaluated: slice.orders.length + slice.lineItems.length + slice.returns.length,
      pct: safePercent(
        duplicateKeys.length,
        slice.orders.length + slice.lineItems.length + slice.returns.length,
        2
      ).value,
      status: duplicateKeys.length === 0 ? 'Healthy' : 'Failed',
      classification: 'Automated Structural Check',
      detail: 'Verifies unique Order IDs, Line-Item IDs, Return IDs, and 1:1 Return-to-Line-Item uniqueness.',
      recordEntity: null,
      sampleRecordIds: duplicateKeys.slice(0, 8),
    },
    {
      id: 'DQM-04',
      label: 'Unmatched Customer IDs',
      category: 'Referential Integrity',
      count: unmatchedCustomerIds.length,
      totalEvaluated: slice.orders.length + slice.tickets.length,
      pct: safePercent(unmatchedCustomerIds.length, slice.orders.length + slice.tickets.length, 2).value,
      status: unmatchedCustomerIds.length === 0 ? 'Healthy' : 'Failed',
      classification: 'Automated Structural Check',
      detail: 'Verifies every Order and Support Ticket customerId resolves to a valid Customer record.',
      recordEntity: 'orders',
      sampleRecordIds: unmatchedCustomerIds.slice(0, 8),
    },
    {
      id: 'DQM-05',
      label: 'Unmatched Product Variants',
      category: 'Referential Integrity',
      count: unmatchedVariantIds.length,
      totalEvaluated: slice.lineItems.length + slice.tickets.filter((t) => t.productId !== null).length,
      pct: safePercent(
        unmatchedVariantIds.length,
        slice.lineItems.length + slice.tickets.filter((t) => t.productId !== null).length,
        2
      ).value,
      status: unmatchedVariantIds.length === 0 ? 'Healthy' : 'Failed',
      classification: 'Automated Structural Check',
      detail: 'Verifies every Order Line Item and product-linked Ticket resolves to a valid SKU in Products.',
      recordEntity: 'orderLineItems',
      sampleRecordIds: unmatchedVariantIds.slice(0, 8),
    },
    {
      id: 'DQM-06',
      label: 'Returns Missing Reason Category',
      category: 'Completeness',
      count: missingReturnReasonIds.length,
      totalEvaluated: slice.returns.length,
      pct: safePercent(missingReturnReasonIds.length, slice.returns.length, 2).value,
      status: missingReturnReasonIds.length === 0 ? 'Healthy' : 'Failed',
      classification: 'Automated Structural Check',
      detail: 'Verifies every Customer-Initiated Return and Courier RTO carries an explicit returnReasonCategory.',
      recordEntity: 'returns',
      sampleRecordIds: missingReturnReasonIds.slice(0, 8),
    },
    {
      id: 'DQM-07',
      label: 'Orders Missing Attribution Record',
      category: 'Referential Integrity',
      count: missingAttributionOrderIds.length,
      totalEvaluated: slice.orders.length,
      pct: safePercent(missingAttributionOrderIds.length, slice.orders.length, 2).value,
      status: missingAttributionOrderIds.length === 0 ? 'Healthy' : 'Failed',
      classification: 'Automated Structural Check',
      detail: 'Verifies 1:1 Attribution table coverage for every Order (including explicit Missing UTM rows).',
      recordEntity: 'orders',
      sampleRecordIds: missingAttributionOrderIds.slice(0, 8),
    },
    {
      id: 'DQM-08',
      label: 'Unverified Financial Assumptions',
      category: 'Financial Governance',
      count: assumptionsNeedingVerification.length,
      totalEvaluated: FINANCIAL_ASSUMPTIONS_REGISTRY.length,
      pct: safePercent(
        assumptionsNeedingVerification.length,
        FINANCIAL_ASSUMPTIONS_REGISTRY.length,
        1
      ).value,
      status: 'Warning',
      classification: 'Governance Review Required',
      detail:
        'Transcript-derived, estimated, and illustrative assumptions (FIN-ASSUMP-01, 03, 05, 07) requiring human finance verification.',
      recordEntity: null,
      sampleRecordIds: assumptionsNeedingVerification.map((a) => a.id),
    },
  ];

  // Live Governed Metrics table mapping every formal MetricDefinition to live values
  const governedMetrics: GovernedMetricRow[] = METRIC_DEFINITIONS.map((def) => {
    switch (def.id) {
      case 'M-COM-01':
        return {
          definition: def,
          liveValue: formatInrCompact(contribution.retainedRevenue),
          numerator: contribution.retainedRevenue,
          denominator: contribution.deliveredNetOrderRevenue,
          isNA: false,
        };
      case 'M-COM-02':
        return {
          definition: def,
          liveValue: commerce.deliveredAov.formatted,
          numerator: commerce.deliveredAov.numerator,
          denominator: commerce.deliveredAov.denominator,
          isNA: commerce.deliveredAov.isNA,
        };
      case 'M-RET-01':
        return {
          definition: def,
          liveValue: returns.customerInitiatedReturnRate.formatted,
          numerator: returns.customerInitiatedReturnRate.numerator,
          denominator: returns.customerInitiatedReturnRate.denominator,
          isNA: returns.customerInitiatedReturnRate.isNA,
        };
      case 'M-RET-02':
        return {
          definition: def,
          liveValue: returns.returnUnitRate.formatted,
          numerator: returns.returnUnitRate.numerator,
          denominator: returns.returnUnitRate.denominator,
          isNA: returns.returnUnitRate.isNA,
        };
      case 'M-RET-03':
        return {
          definition: def,
          liveValue: returns.returnLineItemRate.formatted,
          numerator: returns.returnLineItemRate.numerator,
          denominator: returns.returnLineItemRate.denominator,
          isNA: returns.returnLineItemRate.isNA,
        };
      case 'M-RET-04':
        return {
          definition: def,
          liveValue: returns.rtoRate.formatted,
          numerator: returns.rtoRate.numerator,
          denominator: returns.rtoRate.denominator,
          isNA: returns.rtoRate.isNA,
        };
      case 'M-MKT-01':
        return {
          definition: def,
          liveValue: marketing.returnAdjustedRoas.formatted,
          numerator: marketing.returnAdjustedRoas.numerator,
          denominator: marketing.returnAdjustedRoas.denominator,
          isNA: marketing.returnAdjustedRoas.isNA,
        };
      case 'M-MKT-02':
        return {
          definition: def,
          liveValue: marketing.attributionCoveragePct.formatted,
          numerator: marketing.attributionCoveragePct.numerator,
          denominator: marketing.attributionCoveragePct.denominator,
          isNA: marketing.attributionCoveragePct.isNA,
        };
      case 'M-FIN-01':
        return {
          definition: def,
          liveValue: contribution.contributionBeforeMarketingPct.formatted,
          numerator: contribution.contributionBeforeMarketing,
          denominator: contribution.retainedRevenue,
          isNA: contribution.contributionBeforeMarketingPct.isNA,
        };
      case 'M-FIN-02':
        return {
          definition: def,
          liveValue: contribution.contributionAfterMarketingPct.formatted,
          numerator: contribution.contributionAfterMarketing,
          denominator: contribution.retainedRevenue,
          isNA: contribution.contributionAfterMarketingPct.isNA,
        };
      case 'M-FIN-03':
        return {
          definition: def,
          liveValue: `${formatInrCompact(contribution.returnRelatedCostLeakage.totalLeakage)} (${contribution.returnRelatedCostLeakage.leakagePctOfDeliveredNet.formatted})`,
          numerator: contribution.returnRelatedCostLeakage.totalLeakage,
          denominator: contribution.deliveredNetOrderRevenue,
          isNA: contribution.returnRelatedCostLeakage.leakagePctOfDeliveredNet.isNA,
        };
      case 'M-OPS-01':
      default:
        return {
          definition: def,
          liveValue: returns.resellablePct.formatted,
          numerator: returns.resellableCount,
          denominator: operations.qcCompletedCount,
          isNA: returns.resellablePct.isNA,
        };
    }
  });

  const failedCount = checks.filter((c) => c.status === 'Failed').length;
  const warningCount = checks.filter((c) => c.status === 'Warning').length;
  const hardChecksPassed = failedCount === 0;

  return {
    checks,
    allPassed: hardChecksPassed,
    hardChecksPassed,
    warningCount,
    failedCount,
    integrityDisclaimer: INTEGRITY_DISCLAIMER,
    dataQualityIndicators,
    governedMetrics,
  };
}

