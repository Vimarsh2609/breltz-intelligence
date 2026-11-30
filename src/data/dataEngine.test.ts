import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createSyntheticDataRepository,
  DATASET_VERSION,
  DEFAULT_SYNTHETIC_SEED,
  generateSyntheticDataset,
  SYNTHETIC_REFERENCE_DATE,
  SYNTHETIC_WINDOW_END,
  validateSyntheticDataset,
} from './index';

test('1. Deterministic generation produces bit-for-bit identical datasets for the same seed and carries v2.1.0 metadata', () => {
  const dsA = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const dsB = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);

  assert.equal(dsA.metadata.seedVersion, DEFAULT_SYNTHETIC_SEED);
  assert.equal(dsA.metadata.datasetVersion, DATASET_VERSION);
  assert.equal(dsA.metadata.datasetVersion, '2.1.0');
  assert.equal(dsA.metadata.lifecycleAsOfDate, SYNTHETIC_REFERENCE_DATE);
  assert.equal(dsA.metadata.totalRecordCount, dsB.metadata.totalRecordCount);
  assert.deepEqual(dsA.customers.slice(0, 25), dsB.customers.slice(0, 25));
  assert.deepEqual(dsA.orders.slice(0, 50), dsB.orders.slice(0, 50));
  assert.deepEqual(dsA.returns.slice(0, 50), dsB.returns.slice(0, 50));
  assert.deepEqual(dsA.supportTickets.slice(0, 50), dsB.supportTickets.slice(0, 50));
  assert.equal(JSON.stringify(dsA), JSON.stringify(dsB));
});

test('2. Record counts meet exact Stage 2 / 2.1 synthetic dataset targets', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);

  assert.equal(ds.customers.length, 2000);
  assert.equal(ds.orders.length, 5000);
  assert.ok(ds.products.length >= 18 && ds.products.length <= 24, `Expected ~20 SKUs, got ${ds.products.length}`);
  assert.equal(ds.campaigns.length, 15);
  assert.equal(ds.creatives.length, 40);
  assert.equal(ds.supportTickets.length, 1000);
  assert.equal(ds.attributions.length, 5000);
  assert.equal(ds.fulfilments.length, 5000);
  assert.ok(ds.orderLineItems.length > 5000, 'Expected multi-item orders to push line items > 5000');
  assert.ok(ds.returns.length > 0, 'Expected return and RTO records');
  assert.ok(ds.qcInspections.length > 0, 'Expected QC inspection records');
  assert.equal(ds.reverseLogistics.length, ds.returns.length, 'Each return/RTO has a reverse-logistics record');
  assert.ok(ds.productContentVersions.length > 0, 'Expected product content version records');
});

test('3. Foreign-key referential integrity passes with zero orphaned or mismatched links', () => {
  const repo = createSyntheticDataRepository(DEFAULT_SYNTHETIC_SEED);
  const report = repo.getDataQualityReport();

  const pkCheck = report.checks.find((c) => c.id === 'DQ-01');
  const fkCheck = report.checks.find((c) => c.id === 'DQ-02');

  assert.ok(pkCheck && pkCheck.status === 'passed' && pkCheck.issueCount === 0);
  assert.ok(fkCheck && fkCheck.status === 'passed' && fkCheck.issueCount === 0);
  assert.equal(report.referentialIntegrityStatus, 'Intact');
});

test('4. Strict separation between Customer-Initiated Returns and Courier RTO', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const fulfilmentByOrder = new Map(ds.fulfilments.map((f) => [f.orderId, f]));
  const orderMap = new Map(ds.orders.map((o) => [o.orderId, o]));

  const customerReturns = ds.returns.filter((r) => r.returnType === 'Customer-Initiated Return');
  const courierRtos = ds.returns.filter((r) => r.returnType === 'Courier RTO');

  assert.ok(customerReturns.length > 0, 'Expected Customer-Initiated Returns');
  assert.ok(courierRtos.length > 0, 'Expected Courier RTO records');

  for (const r of customerReturns) {
    const ful = fulfilmentByOrder.get(r.orderId)!;
    assert.equal(ful.shipmentStatus, 'Delivered');
    assert.equal(ful.rtoStatus, 'None');
    assert.ok(ful.deliveryDate !== null);
  }

  for (const r of courierRtos) {
    const ful = fulfilmentByOrder.get(r.orderId)!;
    const ord = orderMap.get(r.orderId)!;
    assert.equal(ful.shipmentStatus, 'RTO');
    assert.notEqual(ful.rtoStatus, 'None');
    assert.equal(ful.deliveryDate, null);
    assert.equal(ord.paymentMode, 'COD');
    assert.equal(r.refundAmount, 0);
  }
});

test('5. Multi-line orders, partial returns, and Order vs Line-Item vs Unit return grains are reconciled', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const report = validateSyntheticDataset(ds);
  const grain = report.integrityAudit.returnGrain;

  const multiLineOrders = ds.orders.filter((o) => o.lineItemCount > 1);
  const partiallyReturnedOrders = ds.orders.filter((o) => o.orderStatus === 'Partially Returned');

  assert.ok(multiLineOrders.length > 500, 'Expected substantial multi-line orders');
  assert.ok(partiallyReturnedOrders.length > 20, 'Expected realistic partial returns');

  // Verify Order Grain < Line-Item Grain < Unit Grain where multi-line/multi-qty returns exist
  assert.ok(grain.customerInitiatedDistinctOrders < grain.customerInitiatedLineItems);
  assert.ok(grain.customerInitiatedLineItems < grain.customerInitiatedUnits);
  assert.ok(grain.customerMultiLineReturnedOrders > 0);
  assert.equal(grain.partiallyReturnedOrders, partiallyReturnedOrders.length);
  assert.ok(grain.courierRtoDistinctOrders < grain.courierRtoLineItems);
  assert.ok(grain.courierRtoLineItems < grain.courierRtoUnits);
  assert.equal(grain.grainIntegrityPassed, true);

  const grainCheck = report.checks.find((c) => c.id === 'DQ-15');
  assert.ok(grainCheck && grainCheck.status === 'passed' && grainCheck.issueCount === 0);

  // Verify every partial return actually returned fewer units than ordered
  const lineItemsByOrder = new Map<string, number>();
  for (const li of ds.orderLineItems) {
    lineItemsByOrder.set(li.orderId, (lineItemsByOrder.get(li.orderId) ?? 0) + li.quantity);
  }
  const returnedQtyByOrder = new Map<string, number>();
  for (const r of ds.returns) {
    if (r.returnType === 'Customer-Initiated Return') {
      returnedQtyByOrder.set(r.orderId, (returnedQtyByOrder.get(r.orderId) ?? 0) + r.returnedQuantity);
    }
  }

  for (const o of partiallyReturnedOrders) {
    const orderedQty = lineItemsByOrder.get(o.orderId) ?? 0;
    const returnedQty = returnedQtyByOrder.get(o.orderId) ?? 0;
    assert.ok(returnedQty > 0 && returnedQty < orderedQty, `Order ${o.orderId} partial return mismatch`);
  }
});

test('6. Deliberate missing attribution and missing ticket order IDs exist as warnings, not errors', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const report = validateSyntheticDataset(ds);

  const missingUtms = ds.attributions.filter((a) => a.attributionClassification === 'Missing UTM');
  const unresolvedUtms = ds.attributions.filter((a) => a.attributionClassification === 'Unknown / Unresolved');
  const partialUtms = ds.attributions.filter((a) => a.attributionClassification === 'Partial UTM');
  const ticketsMissingOrder = ds.supportTickets.filter((t) => t.orderId === null);

  assert.ok(missingUtms.length > 100, 'Expected realistic missing UTM records');
  assert.ok(unresolvedUtms.length > 20, 'Expected explicit Unknown / Unresolved records');
  assert.ok(partialUtms.length > 50, 'Expected realistic partial UTM records');
  assert.ok(ticketsMissingOrder.length > 50, 'Expected support tickets without orderId');

  const attrCheck = report.checks.find((c) => c.id === 'DQ-09');
  const ticketCheck = report.checks.find((c) => c.id === 'DQ-10');
  assert.equal(attrCheck?.status, 'warning');
  assert.equal(attrCheck?.severity, 'warning');
  assert.equal(ticketCheck?.status, 'warning');
  assert.equal(ticketCheck?.severity, 'warning');
});

test('7. Discovery-inspired synthetic creatives and outdated Myntra listings are present and flagged', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);

  assert.ok(ds.creatives.some((c) => c.creativeName.includes("Riya's What's in My Bag")));
  assert.ok(ds.creatives.some((c) => c.creativeName.includes("Ananya's Dusty Rose Reel")));
  assert.ok(
    ds.creatives.some(
      (c) => c.productId === 'PROD-001' && c.advertisedLaptopClaim === 'Up to 16 inches'
    )
  );
  assert.ok(
    ds.productContentVersions.some(
      (p) => p.channel === 'Myntra' && p.contentStatus === 'Outdated'
    )
  );

  const report = validateSyntheticDataset(ds);
  const claimCheck = report.checks.find((c) => c.id === 'DQ-11');
  const contentCheck = report.checks.find((c) => c.id === 'DQ-12');
  assert.equal(claimCheck?.status, 'warning');
  assert.ok((claimCheck?.issueCount ?? 0) >= 3);
  assert.equal(contentCheck?.status, 'warning');
  assert.ok((contentCheck?.issueCount ?? 0) >= 3);
});

test('8. Temporal chronology holds across order, fulfilment, return, physical receipt, QC (<= window end), and linked tickets', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const report = validateSyntheticDataset(ds);

  const dateCheck = report.checks.find((c) => c.id === 'DQ-03');
  assert.ok(dateCheck && dateCheck.status === 'passed' && dateCheck.issueCount === 0);

  // Every QC inspection must be >= physicalReceiptDate and <= SYNTHETIC_WINDOW_END
  const returnMap = new Map(ds.returns.map((r) => [r.returnId, r]));
  for (const qc of ds.qcInspections) {
    const ret = returnMap.get(qc.returnId)!;
    assert.ok(ret.isPhysicallyReceived && ret.physicalReceiptDate !== null);
    assert.ok(
      qc.inspectionDate >= ret.physicalReceiptDate,
      `QC ${qc.inspectionId} (${qc.inspectionDate}) preceded physical receipt (${ret.physicalReceiptDate})`
    );
    assert.ok(
      qc.inspectionDate <= SYNTHETIC_WINDOW_END,
      `QC ${qc.inspectionId} (${qc.inspectionDate}) exceeded dataset window end (${SYNTHETIC_WINDOW_END})`
    );
  }

  // Verify QC grades cover all three required categories
  const grades = new Set(ds.qcInspections.map((q) => q.qcGrade));
  assert.ok(grades.has('Grade A'));
  assert.ok(grades.has('Grade B'));
  assert.ok(grades.has('Non-Resellable'));
});

test('9. Stage 2.1 Audit — CUST-0995 and ORD-00007 lifecycle classification reconciles to actual eligible orders', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const cust = ds.customers.find((c) => c.customerId === 'CUST-0995');
  assert.ok(cust, 'CUST-0995 must exist');

  const custOrders = ds.orders
    .filter((o) => o.customerId === 'CUST-0995')
    .sort((a, b) => a.orderDate.localeCompare(b.orderDate));
  const eligibleOrders = custOrders.filter(
    (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'RTO'
  );

  assert.equal(custOrders.length, 4);
  assert.equal(custOrders[0].orderId, 'ORD-00007');
  assert.equal(custOrders[0].orderDate, '2025-12-01');
  assert.equal(cust.firstOrderDate, '2025-12-01');
  assert.equal(cust.firstEligibleOrderDate, '2025-12-01');
  assert.equal(cust.totalOrderCount, 4);
  assert.equal(cust.eligiblePurchaseCount, eligibleOrders.length);
  assert.equal(cust.eligiblePurchaseCount, 4);
  assert.equal(cust.preWindowPurchaseCount, 0);
  assert.equal(cust.lifecycleAsOfDate, SYNTHETIC_REFERENCE_DATE);
  assert.equal(cust.customerType, 'Repeat');
});

test('10. Stage 2.1 Audit — All 2,000 customers reconcile firstOrderDate, eligible counts, Cancelled/RTO exclusion, and same-day detection', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const report = validateSyntheticDataset(ds);
  const lc = report.integrityAudit.customerLifecycle;

  assert.equal(lc.totalCustomersAudited, 2000);
  assert.equal(lc.firstOrderDateDiscrepancies, 0);
  assert.equal(lc.classificationDiscrepancies, 0);
  assert.equal(lc.ordersBeforeFirstOrderDate, 0);
  assert.equal(lc.customersWithPreWindowHistory, 0);
  assert.equal(
    lc.firstTimeCustomers + lc.repeatCustomers + lc.noEligiblePurchaseCustomers,
    2000
  );
  assert.ok(lc.noEligiblePurchaseCustomers > 0, 'Cancelled/RTO-only customers must be explicitly surfaced');
  assert.ok(lc.sameDayMultiPurchaseCustomers > 0, 'Same-day multi-purchase customers must be explicitly tracked');

  const ordersByCust = new Map<string, typeof ds.orders>();
  for (const o of ds.orders) {
    const arr = ordersByCust.get(o.customerId) ?? [];
    arr.push(o);
    ordersByCust.set(o.customerId, arr);
  }

  for (const cust of ds.customers) {
    const allOrders = ordersByCust.get(cust.customerId) ?? [];
    const eligible = allOrders.filter(
      (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'RTO'
    );
    const earliestActual = allOrders.map((o) => o.orderDate).sort()[0];
    const earliestEligible =
      eligible.length > 0 ? eligible.map((o) => o.orderDate).sort()[0] : null;

    assert.equal(cust.firstOrderDate, earliestActual);
    assert.equal(cust.firstEligibleOrderDate, earliestEligible);
    assert.equal(cust.totalOrderCount, allOrders.length);
    assert.equal(cust.eligiblePurchaseCount, eligible.length);

    // Cancelled and RTO orders never inflate customerType
    if (eligible.length === 0) {
      assert.equal(cust.customerType, 'No Eligible Purchase');
    } else if (eligible.length === 1) {
      assert.equal(cust.customerType, 'First-Time');
    } else {
      assert.equal(cust.customerType, 'Repeat');
    }
  }

  assert.equal(report.checks.find((c) => c.id === 'DQ-13')?.status, 'passed');
  assert.equal(report.checks.find((c) => c.id === 'DQ-14')?.status, 'passed');
  assert.equal(report.checks.find((c) => c.id === 'DQ-17')?.status, 'warning');
  assert.equal(report.checks.find((c) => c.id === 'DQ-18')?.status, 'warning');
});

test('11. Stage 2.1 Audit — Return & QC Inspection 10-state reconciliation balances to 100% with 0 unexplained missing QC', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const report = validateSyntheticDataset(ds);
  const qcRec = report.integrityAudit.qcReconciliation;

  assert.equal(qcRec.isBalanced, true);
  assert.equal(qcRec.unexplainedMissingQc, 0);
  assert.equal(qcRec.totalReturnRecords, ds.returns.length);
  assert.equal(qcRec.customerInitiatedReturns + qcRec.courierRtos, ds.returns.length);
  assert.equal(qcRec.qcCompleted, ds.qcInspections.length);
  assert.equal(qcRec.qcCompleted + qcRec.awaitingQc, qcRec.physicallyReceived);
  assert.equal(
    qcRec.qcCompleted +
      qcRec.awaitingQc +
      qcRec.inReverseTransit +
      qcRec.awaitingReversePickup +
      qcRec.qcNotRequired +
      qcRec.returnCancelledOrNotReceived +
      qcRec.unexplainedMissingQc,
    qcRec.totalReturnRecords
  );
  assert.ok(qcRec.awaitingQc > 0, 'Boundary-received returns awaiting QC should be explicitly tracked');

  const qcCheck = report.checks.find((c) => c.id === 'DQ-08');
  assert.ok(qcCheck && qcCheck.status === 'passed' && qcCheck.issueCount === 0);
});

test('12. Stage 2.1 Audit — Attribution 9-category classification reconciles to 5,000 and never folds Missing UTM or Unresolved into Organic', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const report = validateSyntheticDataset(ds);
  const attrAudit = report.integrityAudit.attributionAudit;

  assert.equal(attrAudit.totalAttributionRecords, 5000);
  assert.equal(attrAudit.buckets.length, 9);
  assert.equal(attrAudit.sumReconciles, true);
  assert.equal(attrAudit.missingUtmMisclassifiedAsOrganic, 0);
  assert.equal(attrAudit.unresolvedMisclassifiedAsOrganic, 0);

  const sum = attrAudit.buckets.reduce((acc, b) => acc + b.count, 0);
  assert.equal(sum, 5000);

  // Every one of the 9 classifications is represented explicitly
  for (const bucket of attrAudit.buckets) {
    assert.ok(bucket.count > 0, `Expected non-zero count for attribution class ${bucket.classification}`);
  }

  for (const a of ds.attributions) {
    if (a.trackingCoverageStatus === 'Missing UTM') {
      assert.equal(a.attributionClassification, 'Missing UTM');
      assert.notEqual(a.attributionClassification, 'Organic');
    }
    if (a.trackingCoverageStatus === 'Unresolved') {
      assert.equal(a.attributionClassification, 'Unknown / Unresolved');
      assert.notEqual(a.attributionClassification, 'Organic');
    }
  }

  const attrClassCheck = report.checks.find((c) => c.id === 'DQ-16');
  assert.ok(attrClassCheck && attrClassCheck.status === 'passed' && attrClassCheck.issueCount === 0);
});

test('13. Validator detects injected Stage 2 & Stage 2.1 corruptions (FK, Return/RTO, Customer lifecycle, QC before receipt, future QC, Missing UTM as Organic)', () => {
  const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
  const cleanReport = validateSyntheticDataset(ds);

  assert.equal(cleanReport.failedChecks, 0);
  assert.equal(cleanReport.totalErrorIssues, 0);
  assert.equal(cleanReport.overallStatus, 'Passed with Warnings');
  assert.ok(cleanReport.warningChecks >= 6);

  // Inject multiple distinct integrity violations
  const mutated = structuredClone(ds);
  mutated.orders[0].customerId = 'CUST-999999';
  const rtoOrder = mutated.orders.find((o) => o.orderStatus === 'RTO')!;
  const rtoReturn = mutated.returns.find((r) => r.orderId === rtoOrder.orderId)!;
  rtoReturn.returnType = 'Customer-Initiated Return';

  // Bad customer classification
  const firstTimeCust = mutated.customers.find((c) => c.customerType === 'First-Time')!;
  firstTimeCust.customerType = 'Repeat';

  // QC inspection dated before physical receipt and future-dated QC
  mutated.qcInspections[0].inspectionDate = '2025-01-01';
  mutated.qcInspections[1].inspectionDate = '2026-12-15';

  // Missing UTM misclassified as Organic
  const missingAttr = mutated.attributions.find((a) => a.trackingCoverageStatus === 'Missing UTM')!;
  missingAttr.attributionClassification = 'Organic';

  const brokenReport = validateSyntheticDataset(mutated);
  assert.equal(brokenReport.overallStatus, 'Failed');
  assert.equal(brokenReport.referentialIntegrityStatus, 'Broken');
  assert.equal(brokenReport.checks.find((c) => c.id === 'DQ-02')?.status, 'failed');
  assert.equal(brokenReport.checks.find((c) => c.id === 'DQ-03')?.status, 'failed');
  assert.equal(brokenReport.checks.find((c) => c.id === 'DQ-07')?.status, 'failed');
  assert.equal(brokenReport.checks.find((c) => c.id === 'DQ-08')?.status, 'failed');
  assert.equal(brokenReport.checks.find((c) => c.id === 'DQ-14')?.status, 'failed');
  assert.equal(brokenReport.checks.find((c) => c.id === 'DQ-16')?.status, 'failed');
  assert.ok(brokenReport.failedChecks >= 6);
});
