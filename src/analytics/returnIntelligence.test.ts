import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getSyntheticDataRepository,
  SYNTHETIC_WINDOW_END,
  SYNTHETIC_WINDOW_START,
  type ReturnReasonCategory,
  type SyntheticDataset,
} from '../data';
import {
  buildPresetDateRange,
  SYNTHETIC_WINDOW_END_DATE,
  validateCustomDateRange,
} from '../utils/dateRange';
import {
  annotateRelatedLinksForWindow,
  computeReturnIntelligenceView,
  createAnalyticsRepository,
  getAnalyticsRepository,
  getRecordWindowContext,
  type AnalyticsFilterState,
} from './index';

const fullWindowFilters: AnalyticsFilterState = {
  dateWindow: {
    startDate: SYNTHETIC_WINDOW_START,
    endDate: SYNTHETIC_WINDOW_END,
    label: 'Full 12M',
  },
};

const ninetyDayFilters: AnalyticsFilterState = {
  dateWindow: {
    startDate: '2026-08-29',
    endDate: '2026-11-26',
    label: 'Last 90 Days',
  },
};

test('Step 4.1–4.4: Command Centre KPIs strictly separate Customer-Initiated Returns (Order/Unit/Line) from COD RTO and reconcile Partial/Full split', () => {
  const repo = getAnalyticsRepository();
  const bundle = repo.getAnalyticsBundle(fullWindowFilters);
  const r = bundle.returns;
  const c = bundle.commerce;

  assert.ok(c.eligibleDeliveredOrderCount > 0, 'eligible delivered orders should be > 0');
  assert.ok(r.customerReturnOrderCount > 0, 'customer returned orders should be > 0');
  assert.ok(r.rtoOrderCount > 0, 'COD RTO orders should be > 0');

  // Exact numerator/denominator checks
  assert.equal(r.customerInitiatedReturnRate.numerator, r.customerReturnOrderCount);
  assert.equal(r.customerInitiatedReturnRate.denominator, c.eligibleDeliveredOrderCount);
  assert.equal(r.returnUnitRate.numerator, r.customerReturnUnitCount);
  assert.equal(r.returnUnitRate.denominator, c.unitsDelivered);
  assert.equal(r.returnLineItemRate.numerator, r.customerReturnLineCount);
  assert.ok(r.returnLineItemRate.denominator >= c.eligibleDeliveredOrderCount);

  // COD RTO strictly separate on Dispatched COD denominator
  assert.equal(r.rtoRate.numerator, r.rtoOrderCount);
  assert.equal(r.rtoRate.denominator, c.dispatchedCodOrderCount);
  assert.notEqual(r.rtoRate.denominator, c.eligibleDeliveredOrderCount);

  // Partial + Full return orders equal total customer-returned orders
  assert.equal(r.partialReturnOrderCount + r.fullReturnOrderCount, r.customerReturnOrderCount);
  const splitSum = (r.partialReturnPct.value ?? 0) + (r.fullReturnPct.value ?? 0);
  assert.ok(Math.abs(splitSum - 100) <= 0.2, `Partial + Full % should sum to ~100%, got ${splitSum}`);
});

test('Step 4.5: Product & Variant analysis supports Product Line, SKU, Category, Colour, Version and Commuter 28L multi-grain overlap', () => {
  const repo = getAnalyticsRepository();
  const bundle = repo.getAnalyticsBundle(fullWindowFilters);
  const slice = repo.getFilteredSlice(fullWindowFilters);
  const view = computeReturnIntelligenceView(bundle, slice, repo.getIndexedDataset());

  assert.ok(bundle.products.byProductName.length >= 4);
  assert.ok(bundle.products.bySku.length >= 10);
  assert.ok(bundle.products.byColour.length >= 4);
  assert.ok(view.byCategory.length >= 3);
  assert.ok(view.byVersion.length >= 1);

  const c28 = bundle.products.byProductName.find((p) => p.productName === 'Commuter 28L');
  assert.ok(c28, 'Commuter 28L should exist in product line breakdown');
  assert.ok(c28.distinctDeliveredOrders > 0);
  assert.ok(c28.deliveredLineItems >= c28.distinctDeliveredOrders);
  assert.ok(c28.unitsSold >= c28.deliveredLineItems);

  // Variant-level delivered orders sum equals distinct product-line orders + overlap
  const c28Skus = bundle.products.bySku.filter((s) => s.productName === 'Commuter 28L');
  const summedSkuDeliveredOrders = c28Skus.reduce((s, x) => s + x.distinctDeliveredOrders, 0);
  assert.ok(
    summedSkuDeliveredOrders >= c28.distinctDeliveredOrders,
    'Sum of variant order counts must never be less than distinct product-line orders'
  );
  if (c28.variantOrderOverlapCount > 0) {
    assert.ok(
      summedSkuDeliveredOrders > c28.distinctDeliveredOrders,
      'When multi-variant baskets exist, naive sum of variant orders exceeds distinct product orders'
    );
  }
});

test('Step 4.6: Customer-Initiated Reasons sum to 100% on Customer denominator and COD RTO Reasons are strictly separated', () => {
  const repo = getAnalyticsRepository();
  const bundle = repo.getAnalyticsBundle(fullWindowFilters);
  const slice = repo.getFilteredSlice(fullWindowFilters);
  const view = computeReturnIntelligenceView(bundle, slice, repo.getIndexedDataset());

  assert.ok(view.customerReasons.length > 0);
  assert.ok(view.rtoReasons.length > 0);

  const custLineSum = view.customerReasons.reduce((s, r) => s + r.lineCount, 0);
  const custShareSum = view.customerReasons.reduce((s, r) => s + (r.sharePct ?? 0), 0);
  assert.equal(custLineSum, bundle.returns.customerReturnLineCount);
  assert.ok(Math.abs(custShareSum - 100) <= 0.3, `Customer reason share sum expected ~100%, got ${custShareSum}`);

  const rtoLineSum = view.rtoReasons.reduce((s, r) => s + r.lineCount, 0);
  const rtoShareSum = view.rtoReasons.reduce((s, r) => s + (r.sharePct ?? 0), 0);
  assert.equal(rtoLineSum, bundle.returns.rtoLineCount);
  assert.ok(Math.abs(rtoShareSum - 100) <= 0.3, `RTO reason share sum expected ~100%, got ${rtoShareSum}`);

  // Verify associations populated
  const laptopFit = view.customerReasons.find((r) => r.reason === 'Laptop Fit Issue');
  assert.ok(laptopFit, 'Laptop Fit Issue should be present');
  assert.notEqual(laptopFit.topProduct, '—');
  assert.notEqual(laptopFit.topChannel, '—');
  assert.ok(laptopFit.sampleReturnIds.length > 0);
});

test('Step 4.7–4.8: Channel comparison and First-Time/Repeat, Segment, Geography cohorts reconcile cleanly', () => {
  const repo = getAnalyticsRepository();
  const bundle = repo.getAnalyticsBundle(fullWindowFilters);
  const slice = repo.getFilteredSlice(fullWindowFilters);
  const view = computeReturnIntelligenceView(bundle, slice, repo.getIndexedDataset());

  assert.equal(bundle.channels.length, 4);
  const chDeliveredSum = bundle.channels.reduce((s, c) => s + c.eligibleDeliveredOrders, 0);
  const chCustRetSum = bundle.channels.reduce((s, c) => s + c.customerReturnedOrders, 0);
  const chRtoSum = bundle.channels.reduce((s, c) => s + c.rtoOrders, 0);
  assert.equal(chDeliveredSum, bundle.commerce.eligibleDeliveredOrderCount);
  assert.equal(chCustRetSum, bundle.returns.customerReturnOrderCount);
  assert.equal(chRtoSum, bundle.returns.rtoOrderCount);

  assert.ok(view.bySegment.length >= 2, 'Customer segments should be populated');
  assert.ok(view.byGeography.length >= 5 && view.byGeography.length <= 12, 'Top geographies bounded to <= 12');

  for (const geo of view.byGeography) {
    assert.equal(geo.lowVolumeCaution, geo.eligibleDeliveredOrders < 25);
  }
});

test('Step 4.9–4.12: Lifecycle funnel, QC uninspected exclusion, Reverse Logistics, and zero-double-counting Financial Impact', () => {
  const repo = getAnalyticsRepository();
  const bundle = repo.getAnalyticsBundle(fullWindowFilters);
  const slice = repo.getFilteredSlice(fullWindowFilters);
  const view = computeReturnIntelligenceView(bundle, slice, repo.getIndexedDataset());

  // Pipeline stages (excluding stage 1 total) sum to totalReturnRecordCount
  const pipelineStages = view.lifecycleStages.filter((s) => s.stageKey !== 'initiated');
  const stageSum = pipelineStages.reduce((s, st) => s + st.totalCount, 0);
  assert.equal(stageSum, bundle.returns.totalReturnRecordCount);

  // Uninspected stages explicitly flagged
  for (const key of ['Awaiting Reverse Pickup', 'In Reverse Transit', 'Awaiting QC']) {
    const st = view.lifecycleStages.find((s) => s.stageKey === key);
    assert.ok(st && st.isUninspected === true, `${key} must be flagged isUninspected=true`);
  }

  // QC denominator uses completed inspections ONLY
  const qc = view.qcUnitSummary;
  assert.equal(
    qc.gradeA.lines + qc.gradeB.lines + qc.nonResellable.lines,
    qc.qcCompletedLines
  );
  assert.equal(
    qc.gradeA.units + qc.gradeB.units + qc.nonResellable.units,
    qc.qcCompletedUnits
  );
  assert.equal(qc.qcCompletedLines + qc.uninspectedLines, bundle.returns.totalReturnRecordCount);
  assert.equal(qc.qcCompletedUnits + qc.uninspectedUnits, qc.totalReturnedUnits);

  // Reverse logistics cost identity (Pickup + Transit/Shipping + Processing)
  assert.equal(
    bundle.returns.reversePickupCost +
      bundle.returns.reverseShippingCost +
      bundle.returns.returnProcessingCost,
    bundle.returns.totalReverseLogisticsCost
  );

  // Financial impact zero double-counting: memo balances are separate from leakage
  const leak = bundle.contribution.returnRelatedCostLeakage;
  assert.equal(leak.refunds, bundle.returns.refundValue);
  assert.equal(leak.reverseLogistics, bundle.returns.totalReverseLogisticsCost);
  assert.equal(leak.inventoryWriteDown, qc.totalWriteDownCost);
  assert.equal(qc.estimatedResaleValueMemo, bundle.contribution.qcEstimatedResaleRecoveryValue);
  assert.equal(qc.blockedInventoryCapitalMemo, bundle.contribution.blockedInventoryCapitalAtCogs);
});

test('Step 4.13–4.14: Investigation Ledger carries all 16 attributes, respects filters, and Record Inspector links all 6 entities', () => {
  const analyticsRepo = getAnalyticsRepository();
  const dataRepo = getSyntheticDataRepository();

  const filteredBundle = analyticsRepo.getAnalyticsBundle({
    ...fullWindowFilters,
    channel: 'Myntra',
    returnType: 'Customer-Initiated Return',
  });

  assert.ok(filteredBundle.returnInvestigations.length > 0);
  for (const row of filteredBundle.returnInvestigations) {
    assert.equal(row.channel, 'Myntra');
    assert.equal(row.returnType, 'Customer-Initiated Return');
    assert.ok(row.returnId.startsWith('RET-'));
    assert.ok(row.orderId.startsWith('ORD-'));
    assert.ok(row.sku.length > 0);
    assert.ok(row.returnStatus.length > 0);
  }

  // Find a QC-completed return to verify all 6 direct entity links in Record Inspector
  const completedRow = filteredBundle.returnInvestigations.find(
    (r) => r.qcLifecycleStatus === 'QC Completed'
  );
  assert.ok(completedRow, 'Should have at least one QC-completed return on Myntra');
  const related = dataRepo.getRelatedRecords('returns', completedRow.returnId);
  const relations = new Set(related.map((l) => l.relationshipLabel));
  for (const expected of [
    'Order',
    'Customer',
    'Product SKU',
    'Order Line Item',
    'QC Inspection',
    'Reverse Logistics',
  ]) {
    assert.ok(
      relations.has(expected),
      `Record Inspector for return ${completedRow.returnId} must link ${expected}; got [${[...relations].join(', ')}]`
    );
  }
});

test('Step 4.15–4.16: Deterministic Investigation Priorities, Action Ranking, and Empty-Slice safety', () => {
  const repo = getAnalyticsRepository();
  const bundle = repo.getAnalyticsBundle(fullWindowFilters);
  const slice = repo.getFilteredSlice(fullWindowFilters);
  const view = computeReturnIntelligenceView(bundle, slice, repo.getIndexedDataset());

  assert.equal(view.investigationPriorities.length, 7, 'All 7 investigation priority rules should fire on full dataset');
  for (const p of view.investigationPriorities) {
    assert.ok(p.verifiedPattern.startsWith('VERIFIED SYNTHETIC PATTERN:'));
    assert.ok(p.hypothesis.startsWith('HYPOTHESIS:'));
    assert.ok(p.recommendation.startsWith('RECOMMENDATION:'));
    assert.ok(p.denominator > 0);
  }

  assert.ok(view.rankedActions.length >= 4);
  for (let i = 1; i < view.rankedActions.length; i++) {
    assert.ok(
      view.rankedActions[i - 1].priorityScore >= view.rankedActions[i].priorityScore,
      'Ranked actions must be sorted descending by priorityScore'
    );
    assert.equal(view.rankedActions[i].rank, i + 1);
  }

  // Empty-slice safety: future dates with 0 matching orders
  const emptyFilters: AnalyticsFilterState = {
    dateWindow: {
      startDate: '2030-01-01',
      endDate: '2030-01-31',
      label: 'Empty Future Window',
    },
  };
  const emptyBundle = repo.getAnalyticsBundle(emptyFilters);
  const emptySlice = repo.getFilteredSlice(emptyFilters);
  const emptyView = computeReturnIntelligenceView(emptyBundle, emptySlice, repo.getIndexedDataset());

  assert.equal(emptyBundle.returns.totalReturnRecordCount, 0);
  assert.equal(emptyBundle.returns.customerInitiatedReturnRate.formatted, 'N/A');
  assert.equal(emptyBundle.returns.rtoRate.formatted, 'N/A');
  assert.equal(emptyView.customerReasons.length, 0);
  assert.equal(emptyView.rtoReasons.length, 0);
  assert.equal(emptyView.investigationPriorities.length, 0);
  assert.equal(emptyView.rankedActions.length, 0);
});

// ============================================================================
// STEP 4 FINAL DATE-RANGE INTEGRITY & QUALITY FIX — 12 REGRESSION TESTS
// ============================================================================

test('Regression 1: Exact startDate boundary inclusion (inclusive startDate semantics)', () => {
  const repo = getAnalyticsRepository();
  const ds = repo.getIndexedDataset().dataset;

  // Pick a real return whose orderDate and returnInitiatedDate are both known
  const targetReturn = ds.returns.find((r) => {
    const ord = repo.getIndexedDataset().orderById.get(r.orderId);
    return ord && ord.orderDate === '2026-08-29' && r.returnInitiatedDate >= '2026-08-29';
  });
  assert.ok(targetReturn, 'Dataset should contain an order on exact 90D startDate (2026-08-29) with a return');

  // Verify the 90D slice includes orders and returns on exact startDate
  const slice90 = repo.getFilteredSlice(ninetyDayFilters);
  const hasStartDateOrder = slice90.orders.some((o) => o.orderDate === '2026-08-29');
  assert.equal(hasStartDateOrder, true, 'Orders on exact startDate 2026-08-29 must be included');

  // Construct an exact-day window pinned on a return whose orderDate === returnInitiatedDate === D
  const sameDayReturn = ds.returns.find((r) => {
    const ord = repo.getIndexedDataset().orderById.get(r.orderId);
    return ord && ord.orderDate <= r.returnInitiatedDate;
  });
  assert.ok(sameDayReturn);
  const sameDayOrd = repo.getIndexedDataset().orderById.get(sameDayReturn.orderId)!;

  // Window starts exactly on sameDayOrd.orderDate and ends on sameDayReturn.returnInitiatedDate
  const exactStartSlice = repo.getFilteredSlice({
    dateWindow: {
      startDate: sameDayOrd.orderDate,
      endDate: sameDayReturn.returnInitiatedDate,
      label: 'Exact Start Boundary',
    },
  });
  assert.ok(
    exactStartSlice.returns.some((r) => r.returnId === sameDayReturn.returnId),
    `Return ${sameDayReturn.returnId} on exact startDate ${sameDayOrd.orderDate} must be included`
  );
});

test('Regression 2: Exact endDate boundary inclusion (inclusive endDate semantics)', () => {
  const repo = getAnalyticsRepository();
  const ds = repo.getIndexedDataset().dataset;

  // Find returns initiated on exact endDate 2026-11-26 whose order is also in 90D
  const exactEndReturns = ds.returns.filter((r) => {
    const ord = repo.getIndexedDataset().orderById.get(r.orderId);
    return (
      r.returnInitiatedDate === '2026-11-26' &&
      ord !== undefined &&
      ord.orderDate >= '2026-08-29' &&
      ord.orderDate <= '2026-11-26'
    );
  });
  assert.ok(exactEndReturns.length > 0, 'Dataset should have at least one return dated exactly 2026-11-26');

  const bundle90 = repo.getAnalyticsBundle(ninetyDayFilters);
  const ledgerIds = new Set(bundle90.returnInvestigations.map((r) => r.returnId));
  for (const ret of exactEndReturns) {
    assert.ok(
      ledgerIds.has(ret.returnId),
      `Return ${ret.returnId} dated exact endDate 2026-11-26 must be included in Ledger`
    );
  }
});

test('Regression 3: startDate - 1 strict exclusion (no pre-window records leak into slice, KPIs, or Ledger)', () => {
  const repo = getAnalyticsRepository();
  const ds = repo.getIndexedDataset().dataset;

  // Confirm there ARE records on 2026-08-28 (startDate - 1 for 90D) in the raw dataset
  const preWindowOrders = ds.orders.filter((o) => o.orderDate === '2026-08-28');
  assert.ok(preWindowOrders.length > 0, 'Raw dataset should have orders on 2026-08-28 (startDate - 1)');

  const slice90 = repo.getFilteredSlice(ninetyDayFilters);
  const bundle90 = repo.getAnalyticsBundle(ninetyDayFilters);

  for (const o of slice90.orders) {
    assert.ok(o.orderDate >= '2026-08-29', `Pre-window order ${o.orderId} (${o.orderDate}) leaked into 90D slice`);
  }
  for (const r of slice90.returns) {
    assert.ok(
      r.returnInitiatedDate >= '2026-08-29',
      `Pre-window return ${r.returnId} (${r.returnInitiatedDate}) leaked into 90D slice`
    );
  }
  for (const row of bundle90.returnInvestigations) {
    assert.ok(row.orderDate >= '2026-08-29', `Pre-window orderDate ${row.orderDate} leaked into Ledger`);
    assert.ok(
      row.returnInitiatedDate >= '2026-08-29',
      `Pre-window returnInitiatedDate ${row.returnInitiatedDate} leaked into Ledger`
    );
  }
});

test('Regression 4: endDate + 1 strict exclusion — RET-01213 (Nov 27), RET-01214 (Nov 27), RET-01215 (Nov 29) excluded when endDate is 2026-11-26', () => {
  const repo = getAnalyticsRepository();
  const ds = repo.getIndexedDataset().dataset;

  // Confirm the 3 post-window RTO records still exist untouched in the underlying synthetic dataset
  const postWindowRaw = ds.returns.filter((r) => r.returnInitiatedDate > '2026-11-26');
  assert.equal(postWindowRaw.length, 3, 'Raw synthetic dataset v2.1.0 must retain its 3 post-Nov-26 records unmodified');
  assert.deepEqual(
    postWindowRaw.map((r) => r.returnId).sort(),
    ['RET-01213', 'RET-01214', 'RET-01215']
  );

  // Check both 90D (2026-08-29 → 2026-11-26) and Full 12M (2025-12-01 → 2026-11-26)
  for (const [label, filters, expectedTotal, expectedRtoOrders] of [
    ['90D', ninetyDayFilters, 341, 58],
    ['12M', fullWindowFilters, 1212, 239],
  ] as const) {
    const slice = repo.getFilteredSlice(filters);
    const bundle = repo.getAnalyticsBundle(filters);

    assert.equal(slice.returns.length, expectedTotal, `${label} slice.returns must exclude post-Nov-26 records`);
    assert.equal(bundle.returns.totalReturnRecordCount, expectedTotal, `${label} totalReturnRecordCount mismatch`);
    assert.equal(bundle.returnInvestigations.length, expectedTotal, `${label} Ledger count mismatch`);
    assert.equal(bundle.returns.rtoOrderCount, expectedRtoOrders, `${label} returns.rtoOrderCount mismatch`);
    assert.equal(bundle.commerce.rtoOrderCount, expectedRtoOrders, `${label} commerce.rtoOrderCount mismatch`);

    for (const r of slice.returns) {
      assert.ok(
        r.returnInitiatedDate <= '2026-11-26',
        `${label} slice leaked post-endDate return ${r.returnId} (${r.returnInitiatedDate})`
      );
    }
    for (const row of bundle.returnInvestigations) {
      assert.ok(
        row.returnInitiatedDate <= '2026-11-26',
        `${label} Ledger leaked post-endDate return ${row.returnId} (${row.returnInitiatedDate})`
      );
      assert.notEqual(row.returnId, 'RET-01213');
      assert.notEqual(row.returnId, 'RET-01214');
      assert.notEqual(row.returnId, 'RET-01215');
    }
  }
});

test('Regression 5: Ledger & KPI window parity — every Ledger row and financial sum reconciles 1:1 with FilteredAnalyticsSlice & KPIs', () => {
  const repo = getAnalyticsRepository();
  const slice = repo.getFilteredSlice(ninetyDayFilters);
  const bundle = repo.getAnalyticsBundle(ninetyDayFilters);

  assert.equal(bundle.returnInvestigations.length, slice.returns.length);
  assert.equal(bundle.returnInvestigations.length, bundle.returns.totalReturnRecordCount);

  const ledgerCustCount = bundle.returnInvestigations.filter(
    (r) => r.returnType === 'Customer-Initiated Return'
  ).length;
  const ledgerRtoCount = bundle.returnInvestigations.filter(
    (r) => r.returnType === 'Courier RTO'
  ).length;
  assert.equal(ledgerCustCount, bundle.returns.customerReturnLineCount);
  assert.equal(ledgerRtoCount, bundle.returns.rtoLineCount);

  const ledgerRefundSum = bundle.returnInvestigations.reduce((s, r) => s + r.refundAmount, 0);
  const ledgerRevLogSum = bundle.returnInvestigations.reduce((s, r) => s + r.reverseCost, 0);
  assert.equal(ledgerRefundSum, bundle.returns.refundValue);
  assert.equal(ledgerRevLogSum, bundle.returns.totalReverseLogisticsCost);

  for (const row of bundle.returnInvestigations) {
    assert.ok(
      row.returnInitiatedDate >= ninetyDayFilters.dateWindow.startDate &&
        row.returnInitiatedDate <= ninetyDayFilters.dateWindow.endDate
    );
    assert.ok(
      row.orderDate >= ninetyDayFilters.dateWindow.startDate &&
        row.orderDate <= ninetyDayFilters.dateWindow.endDate
    );
  }
});

test('Regression 6: Global date-range reactivity & single-population consistency across ALL 5 Return Intelligence tabs + 5-factor explainable scoring', () => {
  const repo = getAnalyticsRepository();
  const windows: AnalyticsFilterState[] = [
    {
      dateWindow: {
        startDate: '2026-10-28',
        endDate: '2026-11-26',
        label: 'Last 30 Days',
      },
    },
    ninetyDayFilters,
    fullWindowFilters,
  ];

  const ledgerCounts: number[] = [];

  for (const filters of windows) {
    const slice = repo.getFilteredSlice(filters);
    const bundle = repo.getAnalyticsBundle(filters);
    const view = computeReturnIntelligenceView(bundle, slice, repo.getIndexedDataset());
    ledgerCounts.push(bundle.returnInvestigations.length);

    // Tab 1 (Overview & Priorities): 5-factor explainable scoring sums to 100% weight & matches priorityScore
    assert.ok(view.rankedActions.length > 0);
    for (const act of view.rankedActions) {
      assert.equal(act.scoreBreakdown.length, 5, `${act.id} must have exactly 5 weighted factors`);
      const weightSum = act.scoreBreakdown.reduce((s, f) => s + f.weightPct, 0);
      assert.equal(weightSum, 100, `${act.id} factor weights must sum to 100%`);
      const contribSum = act.scoreBreakdown.reduce((s, f) => s + f.weightedContribution, 0);
      assert.ok(
        Math.abs(contribSum - act.rawScoreTotal) <= 0.3,
        `${act.id} weighted contributions (${contribSum}) must match rawScoreTotal (${act.rawScoreTotal})`
      );
      assert.equal(act.priorityScore, Math.round(act.rawScoreTotal));
      assert.ok(act.denominator > 0 && act.denominatorLabel.length > 0);
      assert.ok(act.scoringDisclaimer.includes('synthetic'));
    }

    // Tab 2 (Product & Variant): category returned lines reconcile to customerReturnLineCount
    const catRetLines = view.byCategory.reduce((s, c) => s + c.returnedLineItems, 0);
    assert.equal(catRetLines, bundle.returns.customerReturnLineCount);

    // Tab 3 (Reasons & Cohorts): reason totals & channel totals match bundle exactly
    assert.equal(view.customerReasonSummary.totalLines, bundle.returns.customerReturnLineCount);
    assert.equal(view.rtoReasonSummary.totalLines, bundle.returns.rtoLineCount);
    const chRtoSum = bundle.channels.reduce((s, c) => s + c.rtoOrders, 0);
    const chCustRetSum = bundle.channels.reduce((s, c) => s + c.customerReturnedOrders, 0);
    assert.equal(chRtoSum, bundle.returns.rtoOrderCount);
    assert.equal(chCustRetSum, bundle.returns.customerReturnOrderCount);

    // Tab 4 (Lifecycle, QC & Cost): lifecycle stages & QC reconciliation match bundle
    const stageSum = view.lifecycleStages
      .filter((s) => s.stageKey !== 'initiated')
      .reduce((s, st) => s + st.totalCount, 0);
    assert.equal(stageSum, bundle.returns.totalReturnRecordCount);
    assert.equal(
      view.qcUnitSummary.qcCompletedLines + view.qcUnitSummary.uninspectedLines,
      bundle.returns.totalReturnRecordCount
    );
    assert.equal(bundle.reconciliation.failedCount, 0, `${filters.dateWindow.label} must have 0 failed reconciliations`);

    // Tab 5 (Investigation Ledger): exact parity with slice.returns
    assert.equal(bundle.returnInvestigations.length, slice.returns.length);
  }

  // Strictly monotonic growth from 30D < 90D < 12M confirms live reactivity across windows
  assert.ok(
    ledgerCounts[0] < ledgerCounts[1] && ledgerCounts[1] < ledgerCounts[2],
    `Expected strictly increasing return populations across 30D < 90D < 12M, got [${ledgerCounts.join(', ')}]`
  );
});

test('Regression 7: Relational Record Inspector drill-down respects active reporting window and flags outside-window historical links', () => {
  const analyticsRepo = getAnalyticsRepository();
  const dataRepo = getSyntheticDataRepository();
  const indexed = analyticsRepo.getIndexedDataset();
  const dateWindow = ninetyDayFilters.dateWindow;

  // Find a repeat customer who has BOTH an in-window (90D) order and a historical pre-90D order
  const mixedCustomer = indexed.dataset.customers.find((c) => {
    const orders = indexed.ordersByCustomerId.get(c.customerId) ?? [];
    const hasIn = orders.some((o) => o.orderDate >= dateWindow.startDate && o.orderDate <= dateWindow.endDate);
    const hasOut = orders.some((o) => o.orderDate < dateWindow.startDate);
    return hasIn && hasOut;
  });
  assert.ok(mixedCustomer, 'Dataset should contain repeat customers with both in-window and historical orders');

  // Customer master record is classified as 'reference'
  const custCtx = getRecordWindowContext('customers', mixedCustomer.customerId, dateWindow, indexed);
  assert.equal(custCtx.status, 'reference');

  // Annotate related links for this customer under 90D window
  const rawLinks = dataRepo.getRelatedRecords('customers', mixedCustomer.customerId);
  const annotated = annotateRelatedLinksForWindow(rawLinks, dateWindow, indexed);

  const inWindowLinks = annotated.filter((l) => l.windowStatus === 'in-window');
  const outsideWindowLinks = annotated.filter((l) => l.windowStatus === 'outside-window');
  assert.ok(inWindowLinks.length > 0, 'Customer drill-down should have in-window linked records');
  assert.ok(outsideWindowLinks.length > 0, 'Customer drill-down should flag historical orders as outside-window');

  // Verify ordering: in-window links sort before outside-window links
  const lastInIdx = annotated.map((l) => l.windowStatus).lastIndexOf('in-window');
  const firstOutIdx = annotated.findIndex((l) => l.windowStatus === 'outside-window');
  assert.ok(lastInIdx < firstOutIdx, 'In-window linked records must appear before outside-window historical links');

  // Verify an excluded post-window return (RET-01215 on 2026-11-29) is flagged outside-window under 90D
  const postCtx = getRecordWindowContext('returns', 'RET-01215', dateWindow, indexed);
  assert.equal(postCtx.status, 'outside-window');
  assert.equal(postCtx.recordDate, '2026-11-29');
});

test('Regression 8: Cross-module handoff & date-range persistence preserve identical reporting window and slice semantics', () => {
  const default90 = buildPresetDateRange('last-90d', SYNTHETIC_WINDOW_END_DATE);
  assert.equal(default90.startDate, '2026-08-29');
  assert.equal(default90.endDate, '2026-11-26');

  const customValid = validateCustomDateRange('2026-09-01', '2026-10-31');
  assert.equal(customValid.valid, true);
  if (customValid.valid) {
    assert.equal(customValid.selection.startDate, '2026-09-01');
    assert.equal(customValid.selection.endDate, '2026-10-31');
  }

  // Simulate cross-module handoff (Return Intelligence → Product & Content Audit / Customer Save Centre)
  const repo = getAnalyticsRepository();
  const handoffFilters: AnalyticsFilterState = {
    dateWindow: {
      startDate: default90.startDate,
      endDate: default90.endDate,
      label: default90.label,
    },
    channel: 'Website',
    productLine: 'Commuter 28L',
  };

  const bundleA = repo.getAnalyticsBundle(handoffFilters);
  const bundleB = repo.getAnalyticsBundle({ ...handoffFilters });
  assert.equal(bundleA.returns.totalReturnRecordCount, bundleB.returns.totalReturnRecordCount);
  assert.equal(bundleA.returnInvestigations.length, bundleB.returnInvestigations.length);
  assert.ok(bundleA.returnInvestigations.every((r) => r.channel === 'Website' && r.productName === 'Commuter 28L'));
  assert.ok(
    bundleA.returnInvestigations.every(
      (r) => r.returnInitiatedDate >= default90.startDate && r.returnInitiatedDate <= default90.endDate
    )
  );
});

test('Regression 9: Customer-return reason reconciliation — exact 100.0% unrounded total, 99.9% rounding note, and explicit Unclassified bucket', () => {
  const repo = getAnalyticsRepository();
  const bundle90 = repo.getAnalyticsBundle(ninetyDayFilters);
  const slice90 = repo.getFilteredSlice(ninetyDayFilters);
  const view90 = computeReturnIntelligenceView(bundle90, slice90, repo.getIndexedDataset());

  // 90D window exhibits the exact 99.9% 1-decimal rounding sum while exact unrounded shares sum to 100.0%
  assert.equal(view90.customerReasonSummary.totalLines, 264);
  assert.equal(view90.customerReasonSummary.classifiedLines, 264);
  assert.equal(view90.customerReasonSummary.unclassifiedLines, 0);
  assert.equal(view90.customerReasonSummary.exactTotalPct, 100);
  assert.equal(view90.customerReasonSummary.displayedRoundedSumPct, 99.9);
  assert.equal(view90.customerReasonSummary.hasRoundingVariance, true);
  assert.ok(
    view90.customerReasonSummary.roundingNote !== null &&
      view90.customerReasonSummary.roundingNote.includes('99.9%'),
    'Rounding note must transparently explain the 99.9% sum of individually rounded 1-decimal percentages'
  );

  // Verify exact unrounded sum directly across rows without modifying individual category values
  const rawExactSum = view90.customerReasons.reduce((s, r) => s + (r.unroundedSharePct ?? 0), 0);
  assert.ok(Math.abs(rawExactSum - 100) < 0.0001);

  // Synthetic clone test: inject a blank returnReasonCategory on 1 in-window 90D customer return and verify 'Unclassified' bucket
  const baseDataset = repo.getIndexedDataset().dataset;
  const inWindowCustReturn = slice90.returns.find((r) => r.returnType === 'Customer-Initiated Return');
  assert.ok(inWindowCustReturn, '90D slice should contain at least one customer-initiated return');
  const targetIdx = baseDataset.returns.findIndex((r) => r.returnId === inWindowCustReturn.returnId);
  assert.ok(targetIdx >= 0);

  const clonedDataset: SyntheticDataset = {
    ...baseDataset,
    returns: baseDataset.returns.map((r, idx) =>
      idx === targetIdx
        ? { ...r, returnReasonCategory: '' as unknown as ReturnReasonCategory }
        : r
    ),
  };

  const clonedRepo = createAnalyticsRepository(clonedDataset);
  const clonedBundle = clonedRepo.getAnalyticsBundle(ninetyDayFilters);
  const clonedSlice = clonedRepo.getFilteredSlice(ninetyDayFilters);
  const clonedView = computeReturnIntelligenceView(clonedBundle, clonedSlice, clonedRepo.getIndexedDataset());

  const unclassifiedRow = clonedView.customerReasons.find((r) => r.reason === 'Unclassified');
  assert.ok(unclassifiedRow, 'Blank returnReasonCategory must be bucketed explicitly as Unclassified');
  assert.equal(unclassifiedRow.lineCount, 1);
  assert.equal(clonedView.customerReasonSummary.unclassifiedLines, 1);
  assert.equal(clonedView.customerReasonSummary.exactTotalPct, 100);
  assert.equal(clonedBundle.reconciliation.failedCount, 0);
});

test('Regression 10: Strict Customer-Initiated vs. COD RTO isolation across KPIs, Reason Explorer, Channel table, and Action Prioritisation', () => {
  const repo = getAnalyticsRepository();
  const bundle = repo.getAnalyticsBundle(ninetyDayFilters);
  const slice = repo.getFilteredSlice(ninetyDayFilters);
  const view = computeReturnIntelligenceView(bundle, slice, repo.getIndexedDataset());

  const rtoOnlyReasons = new Set([
    'Courier RTO - Customer Unavailable',
    'Courier RTO - Refused at Doorstep',
    'Courier RTO - Address Unreachable',
  ]);

  for (const row of view.customerReasons) {
    assert.equal(row.returnType, 'Customer-Initiated Return');
    assert.equal(rtoOnlyReasons.has(row.reason), false, `RTO reason ${row.reason} leaked into customerReasons`);
  }
  for (const row of view.rtoReasons) {
    assert.equal(row.returnType, 'Courier RTO');
    assert.ok(rtoOnlyReasons.has(row.reason), `Non-RTO reason ${row.reason} leaked into rtoReasons`);
  }

  // Action ACT-03 (COD RTO) must keep refundExposure strictly at ₹0 (COD never collected/refunded)
  const act03 = view.rankedActions.find((a) => a.id === 'ACT-03');
  assert.ok(act03, 'ACT-03 (COD RTO) should exist in ranked actions');
  assert.equal(act03.refundExposure, 0);
  assert.equal(act03.denominator, bundle.commerce.dispatchedCodOrderCount);

  // Denominators strictly separated
  assert.notEqual(
    bundle.returns.customerInitiatedReturnRate.denominator,
    bundle.returns.rtoRate.denominator
  );
});

test('Regression 11: Empty & partially overlapping date ranges behave safely with zero leakage and N/A ratios', () => {
  const repo = getAnalyticsRepository();

  // Case A: Mid-window month (2026-09-01 → 2026-09-30) where Sept orders can have returns initiated in Oct
  const septFilters: AnalyticsFilterState = {
    dateWindow: {
      startDate: '2026-09-01',
      endDate: '2026-09-30',
      label: 'September 2026',
    },
  };
  const septSlice = repo.getFilteredSlice(septFilters);
  const septBundle = repo.getAnalyticsBundle(septFilters);
  for (const r of septSlice.returns) {
    assert.ok(
      r.returnInitiatedDate >= '2026-09-01' && r.returnInitiatedDate <= '2026-09-30',
      `October return ${r.returnId} (${r.returnInitiatedDate}) leaked into September window`
    );
  }
  assert.equal(septBundle.returnInvestigations.length, septSlice.returns.length);
  assert.equal(septBundle.reconciliation.failedCount, 0);

  // Case B: Partially overlapping window extending past Nov 26 (2026-11-20 → 2026-11-30)
  // Because endDate IS 2026-11-30, RET-01213/1214/1215 (Nov 27-29) whose orders are Nov 21-22 SHOULD now be included
  const partialCheck = validateCustomDateRange('2026-11-20', '2026-11-30');
  assert.equal(partialCheck.valid, true);
  if (partialCheck.valid) {
    assert.ok(partialCheck.coverageWarning, 'Partial overlap past SYNTHETIC_WINDOW_END should emit coverageWarning');
  }
  const lateSlice = repo.getFilteredSlice({
    dateWindow: {
      startDate: '2026-11-20',
      endDate: '2026-11-30',
      label: 'Late Nov Partial Overlap',
    },
  });
  const lateIds = new Set(lateSlice.returns.map((r) => r.returnId));
  assert.ok(lateIds.has('RET-01213') && lateIds.has('RET-01214') && lateIds.has('RET-01215'));

  // Case C: Completely empty range returns N/A for all 0-denominator ratios
  const emptyBundle = repo.getAnalyticsBundle({
    dateWindow: { startDate: '2030-01-01', endDate: '2030-01-31', label: 'Empty' },
  });
  assert.equal(emptyBundle.commerce.totalOrders, 0);
  assert.equal(emptyBundle.returns.totalReturnRecordCount, 0);
  assert.equal(emptyBundle.returns.customerInitiatedReturnRate.formatted, 'N/A');
  assert.equal(emptyBundle.returns.rtoRate.formatted, 'N/A');
  assert.equal(emptyBundle.returns.returnUnitRate.formatted, 'N/A');
});

test('Regression 12: Commuter 28L distinct order, line-item, unit, and multi-variant overlap reconciliation remains exact on 90D & 12M', () => {
  const repo = getAnalyticsRepository();

  for (const [label, filters, expRetOrders, expDelivOrders] of [
    ['90D', ninetyDayFilters, 76, 388],
    ['12M', fullWindowFilters, 251, 1365],
  ] as const) {
    const bundle = repo.getAnalyticsBundle(filters);
    const c28 = bundle.products.byProductName.find((p) => p.productName === 'Commuter 28L');
    assert.ok(c28, `${label} Commuter 28L row must exist`);
    assert.equal(c28.distinctReturnedOrders, expRetOrders, `${label} Commuter 28L returned orders mismatch`);
    assert.equal(c28.distinctDeliveredOrders, expDelivOrders, `${label} Commuter 28L delivered orders mismatch`);
    assert.equal(c28.customerReturnRate.numerator, expRetOrders);
    assert.equal(c28.customerReturnRate.denominator, expDelivOrders);

    // Exact multi-variant overlap identity: sum(variant distinctDeliveredOrders) - overlap === product distinctDeliveredOrders
    const c28Skus = bundle.products.bySku.filter((s) => s.productName === 'Commuter 28L');
    const summedVariantDelivered = c28Skus.reduce((s, x) => s + x.distinctDeliveredOrders, 0);
    assert.equal(
      summedVariantDelivered - c28.variantOrderOverlapCount,
      c28.distinctDeliveredOrders,
      `${label} Commuter 28L variant overlap identity failed`
    );

    // Line-item and unit totals match exact SKU sums
    assert.equal(
      c28Skus.reduce((s, x) => s + x.deliveredLineItems, 0),
      c28.deliveredLineItems
    );
    assert.equal(
      c28Skus.reduce((s, x) => s + x.returnedLineItems, 0),
      c28.returnedLineItems
    );
    assert.equal(
      c28Skus.reduce((s, x) => s + x.unitsSold, 0),
      c28.unitsSold
    );
    assert.equal(
      c28Skus.reduce((s, x) => s + x.unitsReturned, 0),
      c28.unitsReturned
    );
  }
});

