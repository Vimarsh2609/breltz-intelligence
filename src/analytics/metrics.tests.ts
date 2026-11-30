import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SYNTHETIC_SEED,
  generateSyntheticDataset,
  SYNTHETIC_WINDOW_END,
  SYNTHETIC_WINDOW_START,
  type SyntheticDataset,
} from '../data';
import {
  computeComparablePriorWindow,
  computeContributionSensitivity,
  createAnalyticsRepository,
  safePercent,
  safeRatio,
  type AnalyticsFilterState,
} from './index';

/**
 * Independently constructed mini synthetic fixture with hand-verifiable arithmetic
 * for testing every core Stage 3 formula without circular dependence on generator.ts.
 */
function buildHandCalculatedFixture(): SyntheticDataset {
  return {
    metadata: {
      datasetName: 'Hand-Calculated Fixture',
      datasetVersion: '2.1.0',
      seedVersion: 'FIXTURE-V1',
      prngAlgorithm: 'Static Fixture',
      generatedAt: '2026-11-27T00:00:00.000Z',
      lifecycleAsOfDate: '2026-11-27',
      windowStart: '2026-09-01',
      windowEnd: '2026-10-31',
      provenanceBanner: 'SYNTHETIC FIXTURE',
      status: 'Validated · Synthetic Prototype',
      entityCount: 13,
      totalRecordCount: 25,
    },
    customers: [
      {
        customerId: 'CUST-1',
        customerName: 'Aarav Mehta',
        customerSegment: 'Urban Commuter',
        firstOrderDate: '2026-09-10',
        firstEligibleOrderDate: '2026-09-10',
        acquisitionChannel: 'Meta Ads',
        city: 'Mumbai',
        state: 'Maharashtra',
        customerType: 'Repeat',
        totalOrderCount: 2,
        eligiblePurchaseCount: 2,
        preWindowPurchaseCount: 0,
        lifecycleAsOfDate: '2026-11-27',
        emailConsent: true,
        whatsappConsent: true,
        smsConsent: true,
        communicationPreference: 'WhatsApp',
        dataProvenance: 'synthetic',
      },
      {
        customerId: 'CUST-2',
        customerName: 'Diya Nair',
        customerSegment: 'Frequent Traveller',
        firstOrderDate: '2026-10-05',
        firstEligibleOrderDate: '2026-10-05',
        acquisitionChannel: 'Google Search',
        city: 'Bengaluru',
        state: 'Karnataka',
        customerType: 'First-Time',
        totalOrderCount: 1,
        eligiblePurchaseCount: 1,
        preWindowPurchaseCount: 0,
        lifecycleAsOfDate: '2026-11-27',
        emailConsent: true,
        whatsappConsent: true,
        smsConsent: false,
        communicationPreference: 'Email',
        dataProvenance: 'synthetic',
      },
      {
        customerId: 'CUST-3',
        customerName: 'Rohan Kapoor',
        customerSegment: 'Value Shopper',
        firstOrderDate: '2026-10-12',
        firstEligibleOrderDate: null,
        acquisitionChannel: 'Meta Ads',
        city: 'Delhi',
        state: 'Delhi',
        customerType: 'No Eligible Purchase',
        totalOrderCount: 2,
        eligiblePurchaseCount: 0,
        preWindowPurchaseCount: 0,
        lifecycleAsOfDate: '2026-11-27',
        emailConsent: true,
        whatsappConsent: false,
        smsConsent: true,
        communicationPreference: 'SMS',
        dataProvenance: 'synthetic',
      },
    ],
    products: [
      {
        productId: 'PROD-A',
        productName: 'Commuter 28L',
        category: 'Commuter Bags',
        productLine: 'Commuter',
        sku: 'C28-BLK',
        variant: '28L',
        colour: 'Black',
        listPrice: 3000,
        unitCogs: 1000,
        productVersion: 'v2',
        officialLaptopCompatibility: 'Up to 15.6 inches',
        productStatus: 'Active',
        dataProvenance: 'synthetic',
      },
      {
        productId: 'PROD-B',
        productName: 'Commuter 28L',
        category: 'Commuter Bags',
        productLine: 'Commuter',
        sku: 'C28-DR',
        variant: '28L',
        colour: 'Dusty Rose',
        listPrice: 4000,
        unitCogs: 1500,
        productVersion: 'v2',
        officialLaptopCompatibility: 'Up to 15.6 inches',
        productStatus: 'Active',
        dataProvenance: 'synthetic',
      },
    ],
    campaigns: [
      {
        campaignId: 'CMP-1',
        platform: 'Meta Ads',
        campaignName: 'Hero Meta Campaign',
        objective: 'Conversions',
        campaignType: 'Performance',
        spend: 100_000_000, // scaled deterministically by fullDatasetNetOrderValue / 380,000,000
        startDate: '2026-10-01',
        endDate: '2026-10-31',
        status: 'Active',
        dataProvenance: 'synthetic',
      },
    ],
    creatives: [
      {
        creativeId: 'CRV-1',
        campaignId: 'CMP-1',
        creativeName: '16-inch Claim Reel',
        creatorName: 'Riya',
        creativeFormat: 'Reels / Short Video',
        productId: 'PROD-A',
        promotedColour: 'Black',
        advertisedLaptopClaim: 'Up to 16 inches',
        advertisedProductClaim: 'Fits 16-inch MacBook',
        contentVersion: 'v1',
        status: 'Flagged for Review',
        isDiscoveryInspiredExample: true,
        dataProvenance: 'synthetic',
      },
    ],
    orders: [
      // ORD-1 (Oct, Website, Prepaid, Delivered, 2 line items = 3 units, PARTIALLY returned 1 unit of PROD-A)
      {
        orderId: 'ORD-1',
        customerId: 'CUST-1',
        orderDate: '2026-10-02',
        channel: 'Website',
        paymentMode: 'Prepaid',
        orderStatus: 'Partially Returned',
        grossOrderValue: 10000,
        discount: 0,
        netOrderValue: 10000,
        shippingFee: 0,
        paymentFee: 200,
        city: 'Mumbai',
        state: 'Maharashtra',
        campaignId: 'CMP-1',
        lineItemCount: 2,
        dataProvenance: 'synthetic',
      },
      // ORD-2 (Oct, Myntra, COD, Delivered, 1 unit, FULLY returned — Non-Resellable)
      {
        orderId: 'ORD-2',
        customerId: 'CUST-2',
        orderDate: '2026-10-05',
        channel: 'Myntra',
        paymentMode: 'COD',
        orderStatus: 'Returned',
        grossOrderValue: 4000,
        discount: 0,
        netOrderValue: 4000,
        shippingFee: 50,
        paymentFee: 100,
        city: 'Bengaluru',
        state: 'Karnataka',
        campaignId: 'CMP-1',
        lineItemCount: 1,
        dataProvenance: 'synthetic',
      },
      // ORD-3 (Oct, Website, COD, RTO — never delivered, refund = 0)
      {
        orderId: 'ORD-3',
        customerId: 'CUST-3',
        orderDate: '2026-10-12',
        channel: 'Website',
        paymentMode: 'COD',
        orderStatus: 'RTO',
        grossOrderValue: 3000,
        discount: 0,
        netOrderValue: 3000,
        shippingFee: 50,
        paymentFee: 50,
        city: 'Delhi',
        state: 'Delhi',
        campaignId: null,
        lineItemCount: 1,
        dataProvenance: 'synthetic',
      },
      // ORD-4 (Oct, Website, Prepaid, Cancelled — excluded from forward cost & payment fee)
      {
        orderId: 'ORD-4',
        customerId: 'CUST-3',
        orderDate: '2026-10-15',
        channel: 'Website',
        paymentMode: 'Prepaid',
        orderStatus: 'Cancelled',
        grossOrderValue: 3000,
        discount: 0,
        netOrderValue: 3000,
        shippingFee: 0,
        paymentFee: 999, // Must be excluded!
        city: 'Delhi',
        state: 'Delhi',
        campaignId: null,
        lineItemCount: 1,
        dataProvenance: 'synthetic',
      },
      // ORD-5 (Sept — prior period! Website, Prepaid, Delivered, Retained)
      {
        orderId: 'ORD-5',
        customerId: 'CUST-1',
        orderDate: '2026-09-10',
        channel: 'Website',
        paymentMode: 'Prepaid',
        orderStatus: 'Delivered',
        grossOrderValue: 3000,
        discount: 0,
        netOrderValue: 3000,
        shippingFee: 0,
        paymentFee: 60,
        city: 'Mumbai',
        state: 'Maharashtra',
        campaignId: null,
        lineItemCount: 1,
        dataProvenance: 'synthetic',
      },
    ],
    orderLineItems: [
      // ORD-1: 2x PROD-A (6000) + 1x PROD-B (4000) = 10000
      { lineItemId: 'LI-1', orderId: 'ORD-1', productId: 'PROD-A', quantity: 2, unitPrice: 3000, discount: 0, lineRevenue: 6000, unitCogs: 1000, dataProvenance: 'synthetic' },
      { lineItemId: 'LI-2', orderId: 'ORD-1', productId: 'PROD-B', quantity: 1, unitPrice: 4000, discount: 0, lineRevenue: 4000, unitCogs: 1500, dataProvenance: 'synthetic' },
      // ORD-2: 1x PROD-B (4000)
      { lineItemId: 'LI-3', orderId: 'ORD-2', productId: 'PROD-B', quantity: 1, unitPrice: 4000, discount: 0, lineRevenue: 4000, unitCogs: 1500, dataProvenance: 'synthetic' },
      // ORD-3: 1x PROD-A (3000)
      { lineItemId: 'LI-4', orderId: 'ORD-3', productId: 'PROD-A', quantity: 1, unitPrice: 3000, discount: 0, lineRevenue: 3000, unitCogs: 1000, dataProvenance: 'synthetic' },
      // ORD-4: 1x PROD-A (3000)
      { lineItemId: 'LI-5', orderId: 'ORD-4', productId: 'PROD-A', quantity: 1, unitPrice: 3000, discount: 0, lineRevenue: 3000, unitCogs: 1000, dataProvenance: 'synthetic' },
      // ORD-5: 1x PROD-A (3000)
      { lineItemId: 'LI-6', orderId: 'ORD-5', productId: 'PROD-A', quantity: 1, unitPrice: 3000, discount: 0, lineRevenue: 3000, unitCogs: 1000, dataProvenance: 'synthetic' },
    ],
    attributions: [
      { attributionId: 'ATTR-1', orderId: 'ORD-1', campaignId: 'CMP-1', creativeId: 'CRV-1', source: 'meta', medium: 'paid_social', touchpointType: 'Paid Click', attributionModel: 'Last Non-Direct Click', attributionConfidence: 'High', isAssisted: false, trackingCoverageStatus: 'Complete', attributionClassification: 'Paid Attributed', dataProvenance: 'synthetic' },
      { attributionId: 'ATTR-2', orderId: 'ORD-2', campaignId: 'CMP-1', creativeId: null, source: 'meta', medium: 'paid_social', touchpointType: 'Paid Click', attributionModel: 'Last Non-Direct Click', attributionConfidence: 'Medium', isAssisted: false, trackingCoverageStatus: 'Partial UTM', attributionClassification: 'Partial UTM', dataProvenance: 'synthetic' },
      { attributionId: 'ATTR-3', orderId: 'ORD-3', campaignId: null, creativeId: null, source: null, medium: null, touchpointType: 'Direct / Unattributed', attributionModel: 'Unattributed', attributionConfidence: 'None', isAssisted: false, trackingCoverageStatus: 'Missing UTM', attributionClassification: 'Missing UTM', dataProvenance: 'synthetic' },
      { attributionId: 'ATTR-4', orderId: 'ORD-4', campaignId: null, creativeId: null, source: 'organic_search', medium: 'organic', touchpointType: 'Direct / Unattributed', attributionModel: 'Last Non-Direct Click', attributionConfidence: 'Medium', isAssisted: false, trackingCoverageStatus: 'Direct / Organic', attributionClassification: 'Organic', dataProvenance: 'synthetic' },
      { attributionId: 'ATTR-5', orderId: 'ORD-5', campaignId: null, creativeId: null, source: 'direct', medium: 'none', touchpointType: 'Direct / Unattributed', attributionModel: 'Last Non-Direct Click', attributionConfidence: 'Medium', isAssisted: false, trackingCoverageStatus: 'Direct / Organic', attributionClassification: 'Direct', dataProvenance: 'synthetic' },
    ],
    fulfilments: [
      { fulfilmentId: 'FUL-1', orderId: 'ORD-1', fulfilmentPartner: 'Blue Dart Express', dispatchDate: '2026-10-03', deliveryDate: '2026-10-05', shipmentStatus: 'Delivered', deliveryAttemptCount: 1, rtoStatus: 'None', rtoDate: null, reversePickupDate: '2026-10-08', reverseTransitDays: 6, forwardShippingCost: 120, dataProvenance: 'synthetic' },
      { fulfilmentId: 'FUL-2', orderId: 'ORD-2', fulfilmentPartner: 'Myntra Logistics', dispatchDate: '2026-10-06', deliveryDate: '2026-10-08', shipmentStatus: 'Delivered', deliveryAttemptCount: 1, rtoStatus: 'None', rtoDate: null, reversePickupDate: '2026-10-10', reverseTransitDays: 8, forwardShippingCost: 110, dataProvenance: 'synthetic' },
      { fulfilmentId: 'FUL-3', orderId: 'ORD-3', fulfilmentPartner: 'Delhivery Surface', dispatchDate: '2026-10-13', deliveryDate: null, shipmentStatus: 'RTO', deliveryAttemptCount: 3, rtoStatus: 'RTO Delivered to Origin', rtoDate: '2026-10-16', reversePickupDate: null, reverseTransitDays: 10, forwardShippingCost: 100, dataProvenance: 'synthetic' },
      { fulfilmentId: 'FUL-4', orderId: 'ORD-4', fulfilmentPartner: 'Blue Dart Express', dispatchDate: null, deliveryDate: null, shipmentStatus: 'Cancelled', deliveryAttemptCount: 0, rtoStatus: 'None', rtoDate: null, reversePickupDate: null, reverseTransitDays: null, forwardShippingCost: 999, dataProvenance: 'synthetic' }, // Must be excluded since dispatchDate === null!
      { fulfilmentId: 'FUL-5', orderId: 'ORD-5', fulfilmentPartner: 'Blue Dart Express', dispatchDate: '2026-09-11', deliveryDate: '2026-09-13', shipmentStatus: 'Delivered', deliveryAttemptCount: 1, rtoStatus: 'None', rtoDate: null, reversePickupDate: null, reverseTransitDays: null, forwardShippingCost: 100, dataProvenance: 'synthetic' },
    ],
    returns: [
      // RET-1: Partial return of 1 of 2 units on LI-1 (refund 3000), Grade B -> 40% COGS write-down = 400
      { returnId: 'RET-1', orderId: 'ORD-1', lineItemId: 'LI-1', customerId: 'CUST-1', returnType: 'Customer-Initiated Return', returnInitiatedDate: '2026-10-07', physicalReceiptDate: '2026-10-14', isPhysicallyReceived: true, qcRequired: true, qcLifecycleStatus: 'QC Completed', returnReasonCategory: 'Laptop Fit Issue', returnReasonText: '16-inch laptop too tight', returnStatus: 'Refund Completed', refundAmount: 3000, returnedQuantity: 1, returnChannel: 'Website', dataProvenance: 'synthetic' },
      // RET-2: Full return of LI-3 (refund 4000), Non-Resellable -> 100% COGS write-down = 1500
      { returnId: 'RET-2', orderId: 'ORD-2', lineItemId: 'LI-3', customerId: 'CUST-2', returnType: 'Customer-Initiated Return', returnInitiatedDate: '2026-10-09', physicalReceiptDate: '2026-10-18', isPhysicallyReceived: true, qcRequired: true, qcLifecycleStatus: 'QC Completed', returnReasonCategory: 'Colour Mismatch', returnReasonText: 'Dusty Rose darker in person', returnStatus: 'Refund Completed', refundAmount: 4000, returnedQuantity: 1, returnChannel: 'Myntra', dataProvenance: 'synthetic' },
      // RET-3: Courier RTO of LI-4 (refund 0), Grade A -> 0% COGS write-down
      { returnId: 'RET-3', orderId: 'ORD-3', lineItemId: 'LI-4', customerId: 'CUST-3', returnType: 'Courier RTO', returnInitiatedDate: '2026-10-16', physicalReceiptDate: '2026-10-26', isPhysicallyReceived: true, qcRequired: true, qcLifecycleStatus: 'QC Completed', returnReasonCategory: 'Courier RTO - Customer Unavailable', returnReasonText: '3 failed delivery attempts', returnStatus: 'RTO Closed at Origin', refundAmount: 0, returnedQuantity: 1, returnChannel: 'Website', dataProvenance: 'synthetic' },
    ],
    qcInspections: [
      { inspectionId: 'QCI-1', returnId: 'RET-1', inspectionDate: '2026-10-15', qcGrade: 'Grade B', condition: 'Minor scuff', resellableStatus: 'Resellable - Refurbished / Outlet', damageCategory: 'Minor Scuff / Dust', recoveryValue: 1740, dataProvenance: 'synthetic' },
      { inspectionId: 'QCI-2', returnId: 'RET-2', inspectionDate: '2026-10-19', qcGrade: 'Non-Resellable', condition: 'Stained fabric', resellableStatus: 'Non-Resellable - Write-off', damageCategory: 'Fabric Tear / Stain', recoveryValue: 0, dataProvenance: 'synthetic' },
      { inspectionId: 'QCI-3', returnId: 'RET-3', inspectionDate: '2026-10-27', qcGrade: 'Grade A', condition: 'Mint', resellableStatus: 'Resellable - Primary Stock', damageCategory: 'None (Mint Condition)', recoveryValue: 2760, dataProvenance: 'synthetic' },
    ],
    reverseLogistics: [
      { reverseLogisticsId: 'RVL-1', returnId: 'RET-1', pickupCost: 150, reverseShippingCost: 90, processingCost: 60, totalReverseCost: 300, inventoryBlockedDays: 10, dataProvenance: 'synthetic' },
      { reverseLogisticsId: 'RVL-2', returnId: 'RET-2', pickupCost: 160, reverseShippingCost: 100, processingCost: 70, totalReverseCost: 330, inventoryBlockedDays: 12, dataProvenance: 'synthetic' },
      { reverseLogisticsId: 'RVL-3', returnId: 'RET-3', pickupCost: 0, reverseShippingCost: 80, processingCost: 40, totalReverseCost: 120, inventoryBlockedDays: 14, dataProvenance: 'synthetic' },
    ],
    supportTickets: [
      { ticketId: 'TKT-1', customerId: 'CUST-1', orderId: 'ORD-1', productId: 'PROD-A', ticketDate: '2026-10-06', channel: 'WhatsApp', issueCategory: 'Laptop Fit', issueDescription: 'Does not fit 16-inch laptop', resolutionStatus: 'Open', resolutionType: 'Awaiting Resolution', returnIntentDetected: true, dataProvenance: 'synthetic' },
    ],
    productContentVersions: [
      { contentVersionId: 'PCV-1', productId: 'PROD-A', channel: 'Myntra', versionDate: '2026-03-01', productTitle: 'Commuter 28L Black', advertisedLaptopCompatibility: 'Up to 16 inches', imageSetVersion: 'v1.0', dimensionsVisibility: 'Missing', contentStatus: 'Outdated', claimConsistencyStatus: 'Claim Mismatch', dataProvenance: 'synthetic' },
    ],
  };
}

test('1. Hand-calculated fixture verifies Return Rate, Return Unit Rate, Line-Item Rate, RTO Rate, Partial Returns & Zero Double-Counting', () => {
  const repo = createAnalyticsRepository(buildHandCalculatedFixture());
  const octBundle = repo.getAnalyticsBundle({
    dateWindow: { startDate: '2026-10-01', endDate: '2026-10-31' },
  });

  // Oct orders: ORD-1 (Delivered, Partial Return), ORD-2 (Delivered, Full Return), ORD-3 (COD RTO), ORD-4 (Cancelled)
  assert.equal(octBundle.commerce.totalOrders, 4);
  assert.equal(octBundle.commerce.eligibleDeliveredOrderCount, 2); // ORD-1 & ORD-2
  assert.equal(octBundle.commerce.cancelledOrderCount, 1);
  assert.equal(octBundle.commerce.rtoOrderCount, 1);
  assert.equal(octBundle.commerce.dispatchedCodOrderCount, 2); // ORD-2 & ORD-3

  // Customer-Initiated Return Rate = 2 distinct returned orders / 2 eligible delivered = 100.0%
  assert.equal(octBundle.returns.customerInitiatedReturnRate.numerator, 2);
  assert.equal(octBundle.returns.customerInitiatedReturnRate.denominator, 2);
  assert.equal(octBundle.returns.customerInitiatedReturnRate.value, 100.0);

  // Return Unit Rate = 2 returned units (1 on ORD-1 + 1 on ORD-2) / 4 eligible delivered units (3 on ORD-1 + 1 on ORD-2) = 50.0%
  assert.equal(octBundle.returns.returnUnitRate.numerator, 2);
  assert.equal(octBundle.returns.returnUnitRate.denominator, 4);
  assert.equal(octBundle.returns.returnUnitRate.value, 50.0);

  // Return Line-Item Rate = 2 returned line items / 3 delivered line items = 66.7%
  assert.equal(octBundle.returns.returnLineItemRate.numerator, 2);
  assert.equal(octBundle.returns.returnLineItemRate.denominator, 3);
  assert.equal(octBundle.returns.returnLineItemRate.value, 66.7);

  // COD RTO Rate = 1 RTO order (ORD-3) / 2 dispatched COD orders (ORD-2, ORD-3) = 50.0%
  assert.equal(octBundle.returns.rtoRate.numerator, 1);
  assert.equal(octBundle.returns.rtoRate.denominator, 2);
  assert.equal(octBundle.returns.rtoRate.value, 50.0);

  // Partial vs Full return split: ORD-1 partial (1/3 units), ORD-2 full (1/1 units) -> 50% / 50%
  assert.equal(octBundle.returns.partialReturnOrderCount, 1);
  assert.equal(octBundle.returns.fullReturnOrderCount, 1);
  assert.equal(octBundle.returns.partialReturnPct.value, 50.0);
  assert.equal(octBundle.returns.fullReturnPct.value, 50.0);
});

test('2. Hand-calculated fixture verifies Contribution Margin Bridge, Cancelled Exclusions & Returned Inventory Accounting', () => {
  const repo = createAnalyticsRepository(buildHandCalculatedFixture());
  const octBundle = repo.getAnalyticsBundle({
    dateWindow: { startDate: '2026-10-01', endDate: '2026-10-31' },
  });
  const c = octBundle.contribution;

  // Delivered Net Revenue = ORD-1 (10,000) + ORD-2 (4,000) = 14,000
  assert.equal(c.deliveredNetOrderRevenue, 14000);
  // Refunds = RET-1 (3,000) + RET-2 (4,000) = 7,000 (RET-3 RTO = 0)
  assert.equal(c.refunds, 7000);
  // Retained Revenue = 14,000 - 7,000 = 7,000
  assert.equal(c.retainedRevenue, 7000);
  // COGS on Retained Units: ORD-1 keeps 1x PROD-A (1,000) + 1x PROD-B (1,500) = 2,500; ORD-2 keeps 0
  assert.equal(c.cogsOnRetainedUnits, 2500);
  // Payment Costs (excl. Cancelled ORD-4's 999!): ORD-1 (200) + ORD-2 (100) + ORD-3 (50) = 350
  assert.equal(c.paymentCosts, 350);
  // Forward Fulfilment (excl. Cancelled ORD-4's 999 because dispatchDate === null!): 120 + 110 + 100 = 330
  assert.equal(c.forwardFulfilmentCosts, 330);
  // Reverse Logistics: 300 + 330 + 120 = 750
  assert.equal(c.totalReverseLogisticsCosts, 750);
  // Returned Inventory Write-Down: Grade B RET-1 (40% of 1000 = 400) + Non-Resellable RET-2 (100% of 1500 = 1500) + Grade A RET-3 (0) = 1,900
  assert.equal(c.returnedInventoryWriteDown, 1900);
  // Contribution Before Marketing = 7000 - 2500 - 350 - 330 - 750 - 1900 = 1,170
  assert.equal(c.contributionBeforeMarketing, 1170);
  assert.equal(c.contributionAfterMarketing, c.contributionBeforeMarketing - c.marketingSpendSampleAligned);
  // QC estimated resale recovery (1740 + 0 + 2760 = 4500) tracked separately as memo, NEVER double-counted into CBM!
  assert.equal(c.qcEstimatedResaleRecoveryValue, 4500);
  assert.equal(octBundle.reconciliation.allPassed, true);
});

test('3. Hand-calculated fixture verifies Marketing Campaign Attribution (even without Creative), Attribution Gaps & Return-Adjusted ROAS', () => {
  const repo = createAnalyticsRepository(buildHandCalculatedFixture());
  const octBundle = repo.getAnalyticsBundle({
    dateWindow: { startDate: '2026-10-01', endDate: '2026-10-31' },
  });
  const m = octBundle.marketing;

  // Both ORD-1 (Paid Attributed) and ORD-2 (Partial UTM, creativeId=null) carry CMP-1
  assert.equal(m.attributedOrderCount, 2);
  assert.equal(m.byCampaign.length, 1);
  assert.equal(m.byCampaign[0].ordersMissingCreativeId, 1);
  // Attributed Retained Revenue = ORD-1 (10000-3000=7000) + ORD-2 (4000-4000=0) = 7000
  assert.equal(m.attributedRetainedRevenue, 7000);
  assert.equal(m.missingUtmOrders, 1); // ORD-3
  assert.equal(m.partialUtmOrders, 1); // ORD-2
  // Attribution Coverage = 3 covered (Paid + Partial UTM + Organic) / 4 Oct orders = 75.0%
  assert.equal(m.attributionCoveragePct.value, 75.0);
  // Return-Adjusted ROAS = 7000 / alignedSpend (never NaN or double-counted)
  assert.equal(m.returnAdjustedRoas.numerator, 7000);
  assert.equal(m.returnAdjustedRoas.denominator, m.totalAlignedSpend);
  assert.ok(m.returnAdjustedRoas.value !== null && m.returnAdjustedRoas.value > 0);
});

test('4. Zero Denominator Handling returns N/A rather than Infinity, NaN, or fabricated 0%', () => {
  assert.equal(safePercent(5, 0).isNA, true);
  assert.equal(safePercent(5, 0).formatted, 'N/A');
  assert.equal(safePercent(0, 0).value, null);
  assert.equal(safeRatio(1000, 0).isNA, true);
  assert.equal(safeRatio(1000, 0).formatted, 'N/A');

  const repo = createAnalyticsRepository(buildHandCalculatedFixture());
  // Prepaid-only filter -> 0 Dispatched COD Orders -> COD RTO Rate must be N/A!
  const prepaidBundle = repo.getAnalyticsBundle({
    dateWindow: { startDate: '2026-10-01', endDate: '2026-10-31' },
    paymentMode: 'Prepaid',
  });
  assert.equal(prepaidBundle.returns.rtoRate.isNA, true);
  assert.equal(prepaidBundle.returns.rtoRate.formatted, 'N/A');
  assert.equal(prepaidBundle.returns.rtoRate.value, null);
});

test('5. Period-over-Period Comparison aligns equal-length windows and rejects incomplete windows', () => {
  // Complete 30d window inside dataset: 2026-10-28 -> 2026-11-26 has prior 2026-09-28 -> 2026-10-27
  const complete = computeComparablePriorWindow(
    { startDate: '2026-10-28', endDate: '2026-11-26' },
    SYNTHETIC_WINDOW_START,
    SYNTHETIC_WINDOW_END
  );
  assert.equal(complete.comparableWindowAvailable, true);
  assert.equal(complete.previousWindow?.startDate, '2026-09-28');
  assert.equal(complete.previousWindow?.endDate, '2026-10-27');

  // Full 12M window has no prior complete 12M window -> comparableWindowAvailable MUST be false
  const full12m = computeComparablePriorWindow(
    { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
    SYNTHETIC_WINDOW_START,
    SYNTHETIC_WINDOW_END
  );
  assert.equal(full12m.comparableWindowAvailable, false);
  assert.ok(full12m.incompletenessNote !== null);

  // Trailing date beyond dataset end -> rejected as incomplete
  const beyondEnd = computeComparablePriorWindow(
    { startDate: '2026-11-01', endDate: '2026-11-30' },
    SYNTHETIC_WINDOW_START,
    SYNTHETIC_WINDOW_END
  );
  assert.equal(beyondEnd.comparableWindowAvailable, false);
});

test('6. Full Stage 2.1 Deterministic Dataset — All 9 Reconciliation Checks Pass & Cross-Module Consistency Holds', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const repo = createAnalyticsRepository(ds);

  const fullWindow: AnalyticsFilterState = {
    dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
  };
  const bundle = repo.getAnalyticsBundle(fullWindow);

  // All hard automated reconciliation checks pass (0 failed) across all 5 governance categories
  assert.equal(bundle.reconciliation.allPassed, true);
  assert.equal(bundle.reconciliation.hardChecksPassed, true);
  assert.equal(bundle.reconciliation.failedCount, 0);
  for (const chk of bundle.reconciliation.checks) {
    assert.notEqual(chk.status, 'Failed', `Reconciliation ${chk.id} failed: ${chk.detail}`);
  }
  const categories = new Set(bundle.reconciliation.checks.map((c) => c.category));
  assert.equal(categories.size, 5);
  assert.ok(bundle.reconciliation.warningCount >= 3); // COMP-01, COMP-02, FIN-01 intentional warnings

  // Exact known Stage 2.1 denominator invariants
  assert.equal(bundle.commerce.totalOrders, 5000);
  assert.equal(bundle.commerce.eligibleDeliveredOrderCount, 4545);
  assert.equal(bundle.commerce.dispatchedCodOrderCount, 1309);
  assert.equal(bundle.returns.customerReturnOrderCount, 800);
  assert.equal(bundle.returns.customerReturnLineCount, 904);
  assert.equal(bundle.returns.customerReturnUnitCount, 996);
  // 239 COD RTO orders have returnInitiatedDate <= 2026-11-26 (3 post-window RTOs RET-01213/1214/1215 dated Nov 27–29 are strictly excluded)
  assert.equal(bundle.returns.rtoOrderCount, 239);
  assert.equal(bundle.commerce.rtoOrderCount, 239);
  assert.equal(bundle.returns.partialReturnOrderCount, 141);

  // Multi-line order grain: 800 distinct returned orders < 904 return line items < 996 units
  assert.ok(
    bundle.returns.customerReturnOrderCount < bundle.returns.customerReturnLineCount &&
      bundle.returns.customerReturnLineCount < bundle.returns.customerReturnUnitCount
  );

  // Channel totals reconcile with overall totals
  const channelOrderSum = bundle.channels.reduce((s, c) => s + c.totalOrders, 0);
  const channelDeliveredSum = bundle.channels.reduce((s, c) => s + c.eligibleDeliveredOrders, 0);
  const channelRetainedSum = bundle.channels.reduce((s, c) => s + c.retainedRevenue, 0);
  assert.equal(channelOrderSum, bundle.commerce.totalOrders);
  assert.equal(channelDeliveredSum, bundle.commerce.eligibleDeliveredOrderCount);
  assert.equal(channelRetainedSum, bundle.contribution.retainedRevenue);

  // Product & colour aggregations include Commuter 28L, Voyager 40L, Black, Sage Green, Dusty Rose
  assert.ok(bundle.products.byProductName.some((p) => p.productName === 'Commuter 28L'));
  assert.ok(bundle.products.voyager40LSummary !== null);
  assert.ok(bundle.products.byColour.some((c) => c.colour === 'Black'));
  assert.ok(bundle.products.byColour.some((c) => c.colour === 'Sage Green'));
  assert.ok(bundle.products.byColour.some((c) => c.colour === 'Dusty Rose'));
  assert.ok(bundle.products.commuter28LAudit.flaggedCreatives.length >= 2);
});

test('7. Filter Consistency, 90-Day Period Comparison & Drill-Down Record Consistency on Stage 2.1 Dataset', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const repo = createAnalyticsRepository(ds);

  // 90-day window ending 2026-11-26 has complete prior 90-day comparison window
  const b90 = repo.getAnalyticsBundle({
    dateWindow: { startDate: '2026-08-29', endDate: '2026-11-26' },
  });
  assert.equal(b90.comparisons.comparableWindowAvailable, true);
  assert.equal(b90.comparisons.previousWindow?.startDate, '2026-05-31');
  assert.equal(b90.comparisons.previousWindow?.endDate, '2026-08-28');
  assert.ok(b90.comparisons.retainedRevenue.absoluteChange !== null);
  assert.equal(b90.reconciliation.allPassed, true);

  // Channel-filtered slice matches Myntra row from unfiltered full window
  const full = repo.getAnalyticsBundle({
    dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
  });
  const myntraSlice = repo.getAnalyticsBundle({
    dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
    channel: 'Myntra',
  });
  const myntraFromFull = full.channels.find((c) => c.channel === 'Myntra')!;
  assert.equal(myntraSlice.commerce.totalOrders, myntraFromFull.totalOrders);
  assert.equal(myntraSlice.commerce.eligibleDeliveredOrderCount, myntraFromFull.eligibleDeliveredOrders);
  assert.equal(myntraSlice.contribution.retainedRevenue, myntraFromFull.retainedRevenue);
  assert.equal(
    myntraSlice.returns.customerInitiatedReturnRate.value,
    myntraFromFull.customerReturnRate.value
  );

  // Drill-down record consistency: every return investigation row resolves to valid Order, Customer, Product
  for (const row of myntraSlice.returnInvestigations.slice(0, 25)) {
    assert.equal(row.channel, 'Myntra');
    assert.ok(repo.getIndexedDataset().orderById.has(row.orderId));
    assert.ok(repo.getIndexedDataset().customerById.has(row.customerId));
    assert.ok(repo.getIndexedDataset().productById.has(row.productId));
  }
});

test('8. Commuter 28L Product-to-Variant Reconciliation & INS-01 Cross-Module Agreement (90D & 12M)', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const repo = createAnalyticsRepository(ds);

  for (const window of [
    { startDate: '2026-08-29', endDate: '2026-11-26', expectedRate: 19.6, expectedNum: 76, expectedDen: 388 },
    { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END, expectedRate: 18.4, expectedNum: 251, expectedDen: 1365 },
  ]) {
    const b = repo.getAnalyticsBundle({ dateWindow: { startDate: window.startDate, endDate: window.endDate } });
    const comm28 = b.products.byProductName.find((p) => p.productName === 'Commuter 28L')!;
    const variants = b.products.bySku.filter((p) => p.productName === 'Commuter 28L');

    assert.equal(comm28.distinctReturnedOrders, window.expectedNum);
    assert.equal(comm28.distinctDeliveredOrders, window.expectedDen);
    assert.equal(comm28.customerReturnRate.value, window.expectedRate);

    // Line-Item and Unit grains are strictly 100% additive across variants
    const sumVariantDelLines = variants.reduce((s, v) => s + v.deliveredLineItems, 0);
    const sumVariantRetLines = variants.reduce((s, v) => s + v.returnedLineItems, 0);
    const sumVariantDelUnits = variants.reduce((s, v) => s + v.unitsSold, 0);
    const sumVariantRetUnits = variants.reduce((s, v) => s + v.unitsReturned, 0);
    assert.equal(sumVariantDelLines, comm28.deliveredLineItems);
    assert.equal(sumVariantRetLines, comm28.returnedLineItems);
    assert.equal(sumVariantDelUnits, comm28.unitsSold);
    assert.equal(sumVariantRetUnits, comm28.unitsReturned);

    // Multi-variant basket overlap reconciles sum(variant orders) - overlap === distinct product orders
    assert.equal(comm28.sumVariantDeliveredOrders - comm28.variantOrderOverlapCount, comm28.distinctDeliveredOrders);
    assert.equal(comm28.sumVariantReturnedOrders - comm28.variantReturnedOrderOverlapCount, comm28.distinctReturnedOrders);

    // INS-01 agrees exactly with Product & Content Audit distinct-order rate (no inflated variant sums)
    const ins01 = b.insights.find((i) => i.id === 'INS-01');
    assert.ok(ins01, 'INS-01 must be generated');
    assert.equal(ins01.supportingMetricValue, `${window.expectedRate.toFixed(1)}%`);
    assert.equal(ins01.numeratorValue, window.expectedNum);
    assert.equal(ins01.denominatorValue, window.expectedDen);
  }
});

test('9. Return Reason Distribution Uses Population-Specific Denominators (Customer Returns Sum to 100%, RTO Excluded)', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const repo = createAnalyticsRepository(ds);
  const full = repo.getAnalyticsBundle({
    dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
  });

  const custReasons = full.returns.reasonDistribution.filter((r) => r.returnType === 'Customer-Initiated Return');
  const rtoReasons = full.returns.reasonDistribution.filter((r) => r.returnType === 'Courier RTO');

  assert.ok(custReasons.length > 0);
  assert.ok(rtoReasons.length > 0);

  // Every customer reason uses customerReturnLineCount (904) as denominator
  for (const r of custReasons) {
    assert.equal(r.denominatorCount, full.returns.customerReturnLineCount);
  }
  const custShareSum = custReasons.reduce((s, r) => s + (r.sharePct ?? 0), 0);
  assert.ok(Math.abs(custShareSum - 100) <= 0.5, `Customer reason share sum was ${custShareSum}`);

  // Every RTO reason uses rtoLineCount as denominator
  for (const r of rtoReasons) {
    assert.equal(r.denominatorCount, full.returns.rtoLineCount);
  }
  const rtoShareSum = rtoReasons.reduce((s, r) => s + (r.sharePct ?? 0), 0);
  assert.ok(Math.abs(rtoShareSum - 100) <= 0.5, `RTO reason share sum was ${rtoShareSum}`);
});

test('10. Exact Attribution Literal Filtering & Line-Level Revenue Consistency Across Trajectory and Marketing', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const repo = createAnalyticsRepository(ds);

  // Exact attribution literals must return non-zero slices
  for (const attr of ['Paid Attributed', 'Missing UTM', 'Unknown / Unresolved'] as const) {
    const sliced = repo.getAnalyticsBundle({
      dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
      attributionClassification: attr,
    });
    assert.ok(sliced.commerce.totalOrders > 0, `Expected orders for attribution "${attr}"`);
    assert.equal(sliced.reconciliation.failedCount, 0);
  }

  // Line-level product filter: trajectory retainedRevenue sum must equal contribution.retainedRevenue
  const dustyRoseSlice = repo.getAnalyticsBundle({
    dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
    colour: 'Dusty Rose',
  });
  const trajRetainedSum = dustyRoseSlice.trajectory.reduce((s, p) => s + p.retainedRevenue, 0);
  assert.equal(trajRetainedSum, dustyRoseSlice.contribution.retainedRevenue);
  // Attributed retained revenue cannot exceed total filtered retained revenue
  assert.ok(dustyRoseSlice.marketing.attributedRetainedRevenue <= dustyRoseSlice.contribution.retainedRevenue);
});

test('11. Live Data-Quality Monitoring & Deterministic Contribution Margin Sensitivity Lab Math', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const repo = createAnalyticsRepository(ds);
  const full = repo.getAnalyticsBundle({
    dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
  });

  // 8 live DQM monitors: real intentional missing UTMs & unlinked tickets, zero duplicates & zero broken FKs
  assert.equal(full.reconciliation.dataQualityIndicators.length, 8);
  const dqmById = new Map(full.reconciliation.dataQualityIndicators.map((d) => [d.id, d]));
  assert.ok((dqmById.get('DQM-01')?.count ?? 0) > 100); // Unlinked support tickets
  assert.ok((dqmById.get('DQM-02')?.count ?? 0) > 500); // Missing/Unresolved UTMs
  assert.equal(dqmById.get('DQM-03')?.count, 0); // Duplicate IDs / return lines
  assert.equal(dqmById.get('DQM-04')?.count, 0); // Unmatched Customer IDs
  assert.equal(dqmById.get('DQM-05')?.count, 0); // Unmatched Product Variants
  assert.equal(dqmById.get('DQM-06')?.count, 0); // Missing return reasons
  assert.equal(dqmById.get('DQM-07')?.count, 0); // Missing attribution records
  assert.equal(dqmById.get('DQM-08')?.count, 4); // Unverified financial assumptions (01, 03, 05, 07)

  // Baseline sensitivity yields exact 0 delta
  const baseSens = computeContributionSensitivity(full.contribution, full.returns, full.channels, {
    gradeBWriteDownPct: 40,
    marketingScaleMultiplier: 1.0,
    illustrativeMarketplaceCommissionPct: 0,
  });
  assert.equal(baseSens.rupeeDeltaAfterMarketing, 0);
  assert.equal(baseSens.marginDeltaPctPts, 0);
  assert.equal(baseSens.illustrativeMarketplaceCommissionCost, 0);

  // Conservative Marketplace 15% Commission reduces contribution by exactly round(0.15 * (Amazon + Myntra retained))
  const mpSens = computeContributionSensitivity(full.contribution, full.returns, full.channels, {
    gradeBWriteDownPct: 40,
    marketingScaleMultiplier: 1.0,
    illustrativeMarketplaceCommissionPct: 15,
  });
  const expectedMpBase = full.channels
    .filter((c) => c.channel === 'Amazon' || c.channel === 'Myntra')
    .reduce((s, c) => s + c.retainedRevenue, 0);
  assert.equal(mpSens.marketplaceRetainedRevenueBase, expectedMpBase);
  assert.equal(mpSens.illustrativeMarketplaceCommissionCost, Math.round(expectedMpBase * 0.15));
  assert.equal(mpSens.rupeeDeltaAfterMarketing, -mpSens.illustrativeMarketplaceCommissionCost);
  assert.ok((mpSens.marginDeltaPctPts ?? 0) < 0);
});
