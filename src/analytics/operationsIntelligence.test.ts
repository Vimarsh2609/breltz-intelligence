import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildOpsRecordCrossModuleHandoffs,
  CANONICAL_AGEING_BUCKETS,
  CANONICAL_LIFECYCLE_STAGES,
  computeOperationsIntelligenceView,
  getAnalyticsRepository,
  getOpsRecordEntityLinks,
  type AnalyticsFilterState,
  type OpsCaseMutation,
} from './index';

const repo = getAnalyticsRepository();
const indexed = repo.getIndexedDataset();

function runOpsView(
  startDate = '2026-08-29',
  endDate = '2026-11-26',
  mutations: Record<string, OpsCaseMutation> = {},
  extraFilters: Partial<AnalyticsFilterState> = {}
) {
  const filters: AnalyticsFilterState = {
    dateWindow: { startDate, endDate, label: 'Test Window' },
    channel: 'all',
    productLine: 'all',
    ...extraFilters,
  };
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);
  const view = computeOperationsIntelligenceView(bundle, slice, indexed, mutations);
  return { bundle, slice, view };
}

test('1. Strict Customer-Initiated Return vs Courier RTO separation across KPIs, tracker, refunds & costs', () => {
  const { bundle, view } = runOpsView();
  const records = view.tracker.records;
  const cust = records.filter((r) => r.returnType === 'Customer-Initiated Return');
  const rto = records.filter((r) => r.returnType === 'Courier RTO');

  assert.equal(cust.length + rto.length, records.length);
  assert.equal(view.commandCentre.kpis.length, 16, 'Must expose all 16 governed Command Centre KPIs');
  assert.equal(view.commandCentre.customerVsRtoSplit.customerReturnLines, cust.length);
  assert.equal(view.commandCentre.customerVsRtoSplit.rtoLines, rto.length);
  assert.equal(
    view.commandCentre.customerVsRtoSplit.customerReturnOrders,
    bundle.returns.customerReturnOrderCount
  );
  assert.equal(
    view.commandCentre.customerVsRtoSplit.rtoOrders,
    bundle.returns.rtoOrderCount
  );

  // Every COD RTO record must NEVER have customer refund outflow or Refund Pending/Completed status
  for (const r of rto) {
    assert.equal(r.refundAmount, 0, `COD RTO ${r.returnId} must have ₹0 customer refund`);
    assert.equal(r.refundStatus, 'Not Applicable (COD RTO)');
  }

  // Every KPI must include full governance metadata
  for (const kpi of view.commandCentre.kpis) {
    assert.ok(kpi.numerator.length > 0);
    assert.ok(kpi.denominator.length > 0);
    assert.ok(kpi.formula.length > 0);
    assert.ok(kpi.grain.length > 0);
    assert.ok(kpi.reportingWindow.includes('2026-08-29'));
    assert.ok(kpi.exclusions.length > 0);
    assert.ok(['High', 'Medium', 'Low'].includes(kpi.confidence));
  }
});

test('2. Return initiation date filtering, exact inclusive boundaries & zero out-of-window leakage', () => {
  const startDate = '2026-08-29';
  const endDate = '2026-11-26';
  const { view } = runOpsView(startDate, endDate);

  assert.ok(view.tracker.records.length > 0);
  for (const r of view.tracker.records) {
    assert.ok(
      r.returnInitiatedDate >= startDate && r.returnInitiatedDate <= endDate,
      `Out-of-window record ${r.returnId} initiated ${r.returnInitiatedDate}`
    );
    // Downstream timestamps must not leak past active reporting endDate
    if (r.warehouseReceiptDate) {
      assert.ok(r.warehouseReceiptDate <= endDate);
    }
    if (r.qcInspectionDate) {
      assert.ok(r.qcInspectionDate <= endDate);
    }
  }

  // Exact inclusive boundary test: [orderDate, returnInitiatedDate] includes the record,
  // while ending 1 day earlier excludes it
  const sample = view.tracker.records[0];
  const sampleOrder = indexed.orderById.get(sample.orderId);
  assert.ok(sampleOrder);
  const exactWindow = runOpsView(sampleOrder.orderDate, sample.returnInitiatedDate).view;
  assert.ok(
    exactWindow.tracker.records.some((r) => r.returnId === sample.returnId),
    'Exact inclusive window [orderDate, returnInitiatedDate] must include the return record'
  );
  const prevDay = new Date(`${sample.returnInitiatedDate}T00:00:00Z`);
  prevDay.setUTCDate(prevDay.getUTCDate() - 1);
  const prevDayIso = prevDay.toISOString().slice(0, 10);
  if (prevDayIso >= sampleOrder.orderDate) {
    const truncatedWindow = runOpsView(sampleOrder.orderDate, prevDayIso).view;
    assert.ok(
      !truncatedWindow.tracker.records.some((r) => r.returnId === sample.returnId),
      'Shrinking endDate by 1 day before returnInitiatedDate must exclude the return record'
    );
  }
});

test('3. Multiple return lines per order & multiple units per return line reconcile accurately', () => {
  const { view } = runOpsView('2025-12-01', '2026-11-26');
  const byOrder = new Map<string, typeof view.tracker.records>();
  for (const r of view.tracker.records) {
    const arr = byOrder.get(r.orderId) ?? [];
    arr.push(r);
    byOrder.set(r.orderId, arr);
  }
  const multiLineEntry = [...byOrder.entries()].find(([, rows]) => rows.length > 1);
  assert.ok(multiLineEntry, 'Expected at least one multi-line return order in 12M window');

  // Pro-rated forward shipping must sum back to order fulfilment forwardShippingCost without double-counting
  const [orderId, rows] = multiLineEntry;
  const ful = indexed.fulfilmentByOrderId.get(orderId);
  assert.ok(ful);
  const sumShare = rows.reduce((s, r) => s + r.forwardShippingCostOrderShare, 0);
  assert.ok(
    Math.abs(sumShare - ful.forwardShippingCost) <= 0.05,
    `Expected pro-rated forward shipping sum ${sumShare} to match ${ful.forwardShippingCost}`
  );

  // Total returned units must match exact sum of returnedQuantity
  const sumUnits = view.tracker.records.reduce((s, r) => s + r.returnedQuantity, 0);
  assert.equal(view.inventoryRecovery.unitSummary.returnedUnits, sumUnits);
  assert.equal(
    view.inventoryRecovery.unitSummary.customerReturnedUnits +
      view.inventoryRecovery.unitSummary.rtoReturnedUnits,
    sumUnits
  );
  assert.ok(sumUnits >= view.tracker.records.length);
});

test('4. QC Pending / Uninspected strictly excluded from QC pass/fail grade denominators; never infer defects', () => {
  const { view } = runOpsView();
  const qcSummary = view.qcWorkspace.summary;

  assert.equal(
    qcSummary.qcCompletedRecords + qcSummary.qcPendingRecords,
    qcSummary.physicallyReceivedRecords
  );
  assert.equal(
    qcSummary.gradeARecords + qcSummary.gradeBRecords + qcSummary.nonResellableRecords,
    qcSummary.qcCompletedRecords
  );
  // Denominator of QC workspace Grade A / B / Non-Resellable rates must equal completed QC inspections ONLY (never pending QC)
  assert.equal(qcSummary.gradeARate.denominator, qcSummary.qcCompletedRecords);
  assert.equal(qcSummary.gradeBRate.denominator, qcSummary.qcCompletedRecords);
  assert.equal(qcSummary.nonResellableRate.denominator, qcSummary.qcCompletedRecords);

  // Unit-grain Command Centre KPIs must use total inspected units ONLY (excluding pendingQcUnits)
  const inspectedUnits =
    qcSummary.gradeAUnits + qcSummary.gradeBUnits + qcSummary.nonResellableUnits;
  const gradeAKpi = view.commandCentre.kpis.find((k) => k.id === 'OPS-KPI-09');
  assert.ok(gradeAKpi);
  assert.ok(gradeAKpi.denominator.includes(String(inspectedUnits)));

  // Pending QC records must explicitly carry 'QC Pending / Uninspected' and NEVER a defect grade
  const pendingInspections = view.qcWorkspace.inspections.filter(
    (i) => i.inspectionStatus === 'QC Pending / Uninspected'
  );
  assert.equal(pendingInspections.length, qcSummary.qcPendingRecords);
  for (const pi of pendingInspections) {
    assert.equal(pi.inspectionId, null);
    assert.equal(pi.qcGrade, 'QC Pending / Uninspected');
    assert.equal(pi.damageCategory, 'Pending Inspection');
    assert.equal(pi.damageInTransit, false);
  }
});

test('5. Grade A, Grade B & Non-Resellable disposition + Grade A restocking verification guardrail', () => {
  const { view } = runOpsView();
  const u = view.inventoryRecovery.unitSummary;

  // Grade A split: restocked + awaiting restocking verification = total Grade A units
  assert.equal(u.restockedToSellableUnits + u.awaitingRestockingUnits, u.gradeARecoverableUnits);
  // Grade B split: allocated to outlet + awaiting refurbishment = total Grade B units
  assert.equal(u.allocatedToOutletUnits + u.awaitingRefurbishmentUnits, u.gradeBUnits);
  // Non-resellable units = written off units
  assert.equal(u.writtenOffUnits, u.nonResellableUnits);
  // Complete unit conservation across every disposition state
  assert.equal(
    u.awaitingInspectionUnits +
      u.awaitingRestockingUnits +
      u.restockedToSellableUnits +
      u.awaitingRefurbishmentUnits +
      u.allocatedToOutletUnits +
      u.writtenOffUnits,
    u.returnedUnits
  );

  // Guardrail: Grade A units awaiting restocking verification MUST be marked Unavailable / Blocked
  const awaitingRestock = view.tracker.records.filter(
    (r) => r.inventoryDisposition === 'Awaiting Restocking Verification'
  );
  for (const r of awaitingRestock) {
    assert.equal(r.qcGrade, 'Grade A');
    assert.equal(r.isBlockedInReverseOps, true);
    assert.equal(r.inventoryAvailability, 'Unavailable — Blocked in Reverse Ops');
  }
});

test('6. Damage-in-transit classification, reverse transit & pickup ageing buckets, and 9 lifecycle stages', () => {
  const { view } = runOpsView();
  const records = view.tracker.records;

  // Every record maps to one of the 9 canonical lifecycle stages
  assert.equal(view.commandCentre.lifecycleStageCounts.length, CANONICAL_LIFECYCLE_STAGES.length);
  const stageTotal = view.commandCentre.lifecycleStageCounts.reduce((s, r) => s + r.totalRecords, 0);
  assert.equal(stageTotal, records.length);

  // Every record maps to one of the 5 ageing buckets
  assert.equal(view.tracker.ageingDistribution.length, CANONICAL_AGEING_BUCKETS.length);
  const ageingTotal = view.tracker.ageingDistribution.reduce((s, r) => s + r.totalRecords, 0);
  assert.equal(ageingTotal, records.length);

  // Damage-in-transit rate uses completed QC inspections as denominator
  assert.equal(
    view.qcWorkspace.summary.damageInTransitRate.denominator,
    view.qcWorkspace.summary.qcCompletedRecords
  );
  // Delay summary counts reconcile 1:1 with record boolean flags
  assert.equal(
    view.tracker.delaySummary.delayedPickupCount,
    records.filter((r) => r.isPickupDelayed).length
  );
  assert.equal(
    view.tracker.delaySummary.delayedReverseTransitCount,
    records.filter((r) => r.isReverseTransitDelayed).length
  );
  assert.equal(
    view.tracker.delaySummary.delayedWarehouseReceiptCount,
    records.filter((r) => r.isWarehouseReceiptDelayed).length
  );
  assert.equal(
    view.tracker.delaySummary.delayedRefundCount,
    records.filter((r) => r.isRefundDelayed).length
  );
});

test('7. Cost reconciliation with central bundle.contribution & zero double-counting guarantee', () => {
  const { bundle, view } = runOpsView();
  const fin = view.financialImpact;

  // Reverse logistics total reconciles with bundle.contribution
  assert.ok(
    Math.abs(fin.totalReverseLogisticsCost - bundle.contribution.totalReverseLogisticsCosts) <= 1,
    `Reverse cost ${fin.totalReverseLogisticsCost} must match bundle ${bundle.contribution.totalReverseLogisticsCosts}`
  );
  assert.ok(
    Math.abs(
      fin.reversePickupCost + fin.reverseTransitCost + fin.qcProcessingCost - fin.totalReverseLogisticsCost
    ) <= 1
  );

  // Inventory write-downs reconcile with bundle.contribution (Grade B 40% + Non-Resellable 100%)
  assert.ok(
    Math.abs(fin.totalReturnedInventoryWriteDown - bundle.contribution.returnedInventoryWriteDown) <= 1
  );
  assert.ok(
    Math.abs(
      fin.gradeBImpairmentCost + fin.nonResellableWriteDownCost - fin.totalReturnedInventoryWriteDown
    ) <= 1
  );

  // Blocked inventory capital at COGS (uninspected) matches central bundle
  assert.ok(
    Math.abs(
      view.inventoryRecovery.unitSummary.uninspectedBlockedCogs -
        bundle.contribution.blockedInventoryCapitalAtCogs
    ) <= 1
  );
  assert.equal(
    fin.blockedInventoryCapitalAtCogs,
    bundle.contribution.blockedInventoryCapitalAtCogs
  );

  // Memo resale recovery matches central bundle and is strictly tagged as Memo Only
  assert.ok(
    Math.abs(fin.memoResaleRecoveryValue - bundle.contribution.qcEstimatedResaleRecoveryValue) <= 1
  );
  const memoRows = fin.costComponents.filter(
    (c) => c.provenanceClass === 'Memo Only (Zero Double Count)'
  );
  assert.ok(memoRows.length >= 2, 'Expected both resale recovery and blocked COGS marked as Memo Only');

  // COD RTO forward freight lost matches central contribution leakage
  assert.ok(
    Math.abs(
      fin.rtoForwardFreightLost - bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost
    ) <= 1
  );

  // FIN-ASSUMP references present
  const assumptionIds = new Set(fin.applicableAssumptions.map((a) => a.id));
  assert.ok(assumptionIds.has('FIN-ASSUMP-03'));
  assert.ok(assumptionIds.has('FIN-ASSUMP-04'));
  assert.ok(assumptionIds.has('FIN-ASSUMP-06'));
});

test('8. Empty date-range state returns safe zeroes / N/A with zero NaN or Infinity', () => {
  const { view } = runOpsView('2030-01-01', '2030-01-31');

  assert.equal(view.tracker.records.length, 0);
  assert.equal(view.commandCentre.kpis.length, 16);
  assert.equal(view.inventoryRecovery.unitSummary.returnedUnits, 0);
  assert.equal(view.inventoryRecovery.unitSummary.totalBlockedUnits, 0);
  assert.equal(view.financialImpact.totalReverseLogisticsCost, 0);
  assert.equal(view.qcWorkspace.summary.qcCompletionRate.value, null);
  assert.equal(view.qcWorkspace.summary.qcCompletionRate.formatted, 'N/A');

  const serialized = JSON.stringify(view);
  assert.ok(!serialized.includes('NaN'), 'Empty view must never emit NaN');
  assert.ok(!serialized.includes('Infinity'), 'Empty view must never emit Infinity');
});

test('9. Prototype case mutations, missing relationship transparency & cross-module handoffs', () => {
  const { view: baseline } = runOpsView();
  assert.ok(baseline.tracker.records.length > 0);
  const sample = baseline.tracker.records[0];

  // Missing fields explicitly null (no fabricated AWB / pickup schedule)
  assert.equal(sample.pickupScheduledDate, null);
  assert.equal(sample.reverseAwbReference, null);

  // Prototype owner & note mutation applies deterministically
  const { view: updated } = runOpsView('2026-08-29', '2026-11-26', {
    [sample.returnId]: {
      returnId: sample.returnId,
      assignedOwner: 'Farhan Qureshi (Head of Ops)',
      statusNote: 'Escalated courier dock reconciliation',
      updatedAt: '2026-11-26T10:00:00.000Z',
    },
  });
  const mutatedRec = updated.tracker.records.find((r) => r.returnId === sample.returnId);
  assert.ok(mutatedRec);
  assert.equal(mutatedRec.assignedOwner, 'Farhan Qureshi (Head of Ops)');
  assert.equal(mutatedRec.statusNote, 'Escalated courier dock reconciliation');
  assert.equal(mutatedRec.isUserModified, true);

  // Relational entity links & cross-module handoffs
  const entityLinks = getOpsRecordEntityLinks(mutatedRec, indexed);
  assert.ok(entityLinks.some((e) => e.entityKey === 'returns'));
  assert.ok(entityLinks.some((e) => e.entityKey === 'orders'));
  assert.ok(entityLinks.some((e) => e.entityKey === 'customers'));
  assert.ok(entityLinks.some((e) => e.entityKey === 'orderLineItems'));

  const handoffs = buildOpsRecordCrossModuleHandoffs(mutatedRec);
  assert.ok(handoffs.length >= 2);
  assert.ok(handoffs.some((h) => h.targetModule === 'executive-overview'));
  assert.ok(handoffs.some((h) => h.targetModule === 'marketing-profitability'));

  // COD RTO record must NOT link into Customer Return Intelligence as a customer return
  const rtoSample = baseline.tracker.records.find((r) => r.returnType === 'Courier RTO');
  assert.ok(rtoSample);
  const rtoHandoffs = buildOpsRecordCrossModuleHandoffs(rtoSample);
  assert.ok(!rtoHandoffs.some((h) => h.targetModule === 'return-intelligence'));
});

test('10. Commuter 28L overlap, operational alerts evidential tags & blocked inventory breakdown', () => {
  const { view } = runOpsView();

  // Blocked inventory breakdown sums strictly to totalBlockedUnits
  const breakdownUnits = view.inventoryRecovery.blockageBreakdown.reduce((s, r) => s + r.units, 0);
  assert.equal(breakdownUnits, view.inventoryRecovery.unitSummary.totalBlockedUnits);

  // Commuter 28L overlap data present and transcript note clearly distinguishes transcript vs window
  assert.ok(view.inventoryRecovery.commuter28LHighlight.deliveredUnits > 0);
  assert.ok(
    view.inventoryRecovery.commuter28LHighlight.transcriptNote.includes('300'),
    'Transcript note should preserve historical ~300 unit discovery context'
  );

  // Alerts strictly ranked descending by priorityScore and tagged with valid evidentialClass
  assert.ok(view.alerts.length > 0);
  for (let i = 1; i < view.alerts.length; i++) {
    assert.ok(view.alerts[i - 1].priorityScore >= view.alerts[i].priorityScore);
  }
  const validClasses = new Set([
    'Verified Synthetic Observation',
    'Discovery-Transcript Fact',
    'Hypothesis',
    'Recommended Investigation',
  ]);
  for (const a of view.alerts) {
    assert.ok(validClasses.has(a.evidentialClass));
    assert.ok(a.handoff.targetModule.length > 0);
  }
});
