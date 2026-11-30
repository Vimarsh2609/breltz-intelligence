import assert from 'node:assert/strict';
import test from 'node:test';
import {
  applyCaseAction,
  buildCaseCrossModuleHandoffs,
  CANONICAL_ISSUE_TAXONOMY,
  CANONICAL_OUTCOME_STATES,
  classifyCustomerMessage,
  computeCustomerSaveCentreView,
  getAnalyticsRepository,
  INTERVENTION_TEMPLATES,
  scoreCustomerCaseRisk,
  type AnalyticsFilterState,
  type CustomerCaseMutation,
} from './index';

const repo = getAnalyticsRepository();
const indexed = repo.getIndexedDataset();

function makeFilters(startDate: string, endDate: string, label = 'Test Window'): AnalyticsFilterState {
  return {
    dateWindow: { startDate, endDate, label },
    channel: 'all',
    productLine: 'all',
  };
}

function getView(
  startDate = '2026-08-29',
  endDate = '2026-11-26',
  mutations: Record<string, CustomerCaseMutation> = {}
) {
  const filters = makeFilters(startDate, endDate);
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);
  return {
    bundle,
    slice,
    view: computeCustomerSaveCentreView(bundle, slice, indexed, mutations),
  };
}

test('1. Deterministic risk score reproducibility & factor explanations', () => {
  const a = getView().view;
  const b = getView().view;
  assert.equal(a.cases.length, b.cases.length);
  assert.ok(a.cases.length > 100, 'Expected substantial 90D case volume');

  for (let i = 0; i < Math.min(25, a.cases.length); i++) {
    assert.equal(a.cases[i].caseId, b.cases[i].caseId);
    assert.equal(a.cases[i].risk.score, b.cases[i].risk.score);
    assert.equal(a.cases[i].risk.category, b.cases[i].risk.category);
    assert.equal(a.cases[i].risk.servicePriority, b.cases[i].risk.servicePriority);
    assert.ok(a.cases[i].risk.reasonForClassification.length > 10);
    if (a.cases[i].risk.score !== null) {
      const sumWeights = a.cases[i].risk.contributingFactors.reduce((s, f) => s + f.weight, 0);
      assert.equal(a.cases[i].risk.score, Math.min(100, sumWeights));
    }
  }
});

test('2. Risk category thresholds & Insufficient Evidence for unlinked minimal-signal tickets', () => {
  const insufficient = scoreCustomerCaseRisk({
    orderId: null,
    order: null,
    fulfilment: null,
    product: null,
    tickets: [
      {
        ticketId: 'TKT-TEST-1',
        customerId: 'CUST-0001',
        orderId: null,
        productId: null,
        ticketDate: '2026-10-10',
        channel: 'Email',
        issueCategory: 'Delivery',
        issueDescription: 'General question',
        resolutionStatus: 'Resolved',
        resolutionType: 'Sizing Guidance Provided',
        returnIntentDetected: false,
        dataProvenance: 'synthetic',
      },
    ],
    issueClassification: classifyCustomerMessage('General question', null),
    flaggedContentVersions: [],
    hasCreativeSpecMismatch: false,
    isCodRtoOrder: false,
    hasCustomerReturn: false,
  });

  assert.equal(insufficient.category, 'Insufficient Evidence');
  assert.equal(insufficient.score, null);
  assert.ok(insufficient.missingInformation.length > 0);
  assert.equal(insufficient.confidence, 'Low');

  const { view } = getView();
  for (const c of view.cases) {
    if (c.risk.category === 'Insufficient Evidence') {
      assert.equal(c.risk.score, null);
    } else {
      assert.ok(c.risk.score !== null);
      if (c.risk.score >= 75) assert.equal(c.risk.category, 'Critical');
      else if (c.risk.score >= 55) assert.equal(c.risk.category, 'High');
      else if (c.risk.score >= 35) assert.equal(c.risk.category, 'Medium');
      else assert.equal(c.risk.category, 'Low');
    }
  }
});

test('3. Missing ticket order IDs remain explicitly unlinked (never guessed)', () => {
  const { slice, view } = getView();
  const rawUnlinked = slice.tickets.filter((t) => t.orderId === null);
  const viewUnlinked = view.cases.filter((c) => c.orderId === null);

  assert.ok(rawUnlinked.length > 0, 'Expected unlinked tickets in 90D slice');
  assert.equal(viewUnlinked.length, rawUnlinked.length);
  assert.equal(view.overview.separationSummary.unlinkedOrderTickets, rawUnlinked.length);

  for (const c of viewUnlinked) {
    assert.ok(c.caseId.startsWith('CASE-UNLINKED-'));
    assert.equal(c.orderId, null);
    assert.equal(c.orderDate, null);
    assert.equal(c.orderValue, null);
    assert.ok(
      c.risk.missingInformation.some((m) => m.toLowerCase().includes('order id')),
      'Missing order ID must be explicitly disclosed in missingInformation'
    );
  }
});

test('4. Duplicate tickets on same order consolidate cleanly without double-counting', () => {
  const { slice, view } = getView('2025-12-01', '2026-11-26');
  const linkedTickets = slice.tickets.filter((t) => t.orderId !== null);
  const distinctCustomerOrderPairs = new Set(
    linkedTickets.map((t) => `${t.customerId}::${t.orderId}`)
  );
  const linkedCases = view.cases.filter((c) => c.orderId !== null);

  assert.equal(linkedCases.length, distinctCustomerOrderPairs.size);
  assert.ok(
    view.overview.separationSummary.duplicateOrderTicketsDeduplicated > 0,
    'Expected duplicate tickets on same order over 12M window'
  );
  assert.equal(
    linkedCases.length + view.overview.separationSummary.duplicateOrderTicketsDeduplicated,
    linkedTickets.length
  );

  const multiTicketCase = linkedCases.find((c) => c.ticketCount > 1);
  assert.ok(multiTicketCase, 'Expected at least one consolidated multi-ticket case');
  assert.equal(multiTicketCase.tickets.length, multiTicketCase.ticketCount);
});

test('5. Customer-level vs order-level aggregation separation (multi-ticket & multi-order customers)', () => {
  const { view } = getView('2025-12-01', '2026-11-26');
  const highRiskCases = view.cases.filter(
    (c) => c.risk.category === 'Critical' || c.risk.category === 'High'
  );
  const uniqueHighRiskCustomers = new Set(highRiskCases.map((c) => c.customerId));

  assert.equal(
    view.overview.separationSummary.potentialReturnRiskCustomers,
    uniqueHighRiskCustomers.size
  );
  assert.ok(
    uniqueHighRiskCustomers.size <= highRiskCases.length,
    'Unique customer count must never exceed order-case count'
  );
});

test('6. Strict Customer-Initiated Return vs Courier RTO separation', () => {
  const { bundle, view } = getView();
  assert.equal(
    view.overview.separationSummary.actualCustomerReturnedOrders,
    bundle.returns.customerReturnOrderCount
  );
  assert.equal(
    view.overview.separationSummary.actualCodRtoOrdersExcluded,
    bundle.returns.rtoOrderCount
  );
  assert.ok(view.overview.separationSummary.actualCodRtoOrdersExcluded > 0);

  for (const c of view.cases) {
    if (c.isCodRtoOrder && c.customerReturnIds.length === 0) {
      assert.equal(c.hasCustomerReturn, false, 'Courier RTO must never set hasCustomerReturn=true');
    }
  }
});

test('7. Deterministic keyword classification preserves verbatim text & routes vague feedback to Unclassified', () => {
  const laptop = classifyCustomerMessage(
    'My 16 inch MacBook Pro laptop sleeve is too tight inside the Commuter 28L',
    null
  );
  assert.equal(laptop.category, 'Laptop Fit');
  assert.equal(
    laptop.rawMessage,
    'My 16 inch MacBook Pro laptop sleeve is too tight inside the Commuter 28L'
  );
  assert.ok(laptop.matchedKeywords.length > 0);

  const colour = classifyCustomerMessage(
    'Dusty Rose colour looks much darker shade in daylight than the listing photo',
    null
  );
  assert.equal(colour.category, 'Colour Mismatch');

  const vague = classifyCustomerMessage("Didn't like product", null);
  assert.equal(vague.category, 'Unclassified');
  assert.equal(vague.rawMessage, "Didn't like product");

  const empty = classifyCustomerMessage('   ', null);
  assert.equal(empty.category, 'Unclassified');

  // Verify 10 canonical taxonomy categories are always returned
  const { slice, view } = getView();
  assert.equal(view.issueIntelligence.byCategory.length, CANONICAL_ISSUE_TAXONOMY.length);
  for (const sample of view.issueIntelligence.verbatimAuditSamples) {
    const rawTicket = slice.tickets.find((t) => t.ticketId === sample.ticketId);
    assert.ok(rawTicket);
    assert.equal(sample.rawMessage, rawTicket.issueDescription);
  }
});

test('8. Policy-safe templates A-G and interactive prototype case workflow transitions', () => {
  assert.equal(INTERVENTION_TEMPLATES.length, 7);
  const codes = INTERVENTION_TEMPLATES.map((t) => t.code);
  assert.deepEqual(codes, ['A', 'B', 'C', 'D', 'E', 'F', 'G']);

  for (const tpl of INTERVENTION_TEMPLATES) {
    const draft = tpl.buildSimulatedDraft({
      customerName: 'Aarav Mehta',
      productName: 'Commuter 28L',
      colour: 'Dusty Rose',
      officialLaptopSpec: 'Up to 15.6"',
      orderId: 'ORD-00001',
    });
    assert.ok(
      draft.includes('[SIMULATED PROTOTYPE DRAFT — NOT SENT]'),
      `Template ${tpl.code} must explicitly mark draft as simulated and not sent`
    );
  }

  const base = getView().view;
  const target = base.cases.find((c) => c.orderId !== null && !c.hasCustomerReturn && !c.isCodRtoOrder);
  assert.ok(target, 'Expected a delivered non-returned linked case');

  let mutations: Record<string, CustomerCaseMutation> = {};
  mutations = applyCaseAction(mutations, target, { type: 'OPEN_CASE', actor: 'Pooja Iyer (CX Lead)' }, '2026-11-26 10:00');
  mutations = applyCaseAction(mutations, target, { type: 'ASSIGN_OWNER', actor: 'Pooja Iyer (CX Lead)', owner: 'Neha Sharma (CX Specialist)' }, '2026-11-26 10:05');
  mutations = applyCaseAction(mutations, target, { type: 'SELECT_INTERVENTION', actor: 'Neha Sharma (CX Specialist)', templateId: 'TPL-A-LAPTOP-FIT' }, '2026-11-26 10:10');
  mutations = applyCaseAction(mutations, target, {
    type: 'RECORD_CONTACT_ATTEMPT',
    actor: 'Neha Sharma (CX Specialist)',
    channel: 'Simulated Email Draft',
    draftMessage: '[SIMULATED PROTOTYPE DRAFT — NOT SENT] Clarifying 15.6" fit spec.',
    customerReached: true,
  }, '2026-11-26 10:15');
  mutations = applyCaseAction(mutations, target, {
    type: 'RECORD_CUSTOMER_RESPONSE',
    actor: 'Neha Sharma (CX Specialist)',
    responseText: 'Thanks for the cm specs — my 15.6" laptop fits cleanly.',
  }, '2026-11-26 11:00');
  mutations = applyCaseAction(mutations, target, { type: 'MARK_ACCEPTED', actor: 'Neha Sharma (CX Specialist)' }, '2026-11-26 11:05');
  mutations = applyCaseAction(mutations, target, {
    type: 'RECORD_RESOLUTION',
    actor: 'Neha Sharma (CX Specialist)',
    resolutionSummary: 'Customer satisfied after laptop sleeve clarification.',
  }, '2026-11-26 11:10');

  const updated = getView('2026-08-29', '2026-11-26', mutations).view;
  const updatedCase = updated.cases.find((c) => c.caseId === target.caseId);
  assert.ok(updatedCase);
  assert.equal(updatedCase.isUserModified, true);
  assert.equal(updatedCase.assignedOwner, 'Neha Sharma (CX Specialist)');
  assert.equal(updatedCase.workflowStatus, 'Resolved');
  assert.equal(updatedCase.outcomeState, 'Customer Retained');
  assert.ok(updatedCase.timeline.filter((e) => e.isSimulatedPrototypeAction).length === 7);

  // Also test MARK_DECLINED and CLOSE_CASE transitions on another case
  const target2 = base.cases.find((c) => c.caseId !== target.caseId);
  assert.ok(target2);
  let m2: Record<string, CustomerCaseMutation> = {};
  m2 = applyCaseAction(m2, target2, { type: 'MARK_DECLINED', actor: 'Pooja Iyer (CX Lead)' }, '2026-11-26 12:00');
  m2 = applyCaseAction(m2, target2, { type: 'CLOSE_CASE', actor: 'Pooja Iyer (CX Lead)', closeReason: 'Return facilitated cleanly (customer choice)' }, '2026-11-26 12:15');
  const updated2 = getView('2026-08-29', '2026-11-26', m2).view.cases.find((c) => c.caseId === target2.caseId);
  assert.ok(updated2);
  assert.equal(updated2.workflowStatus, 'Closed');
  assert.equal(updated2.closeReason, 'Return facilitated cleanly (customer choice)');
});

test('9. 10-state outcome classification, return-after-intervention & unresolved cases', () => {
  const { view } = getView();
  assert.equal(view.outcomes.byOutcomeState.length, CANONICAL_OUTCOME_STATES.length);
  const sumOutcomeCounts = view.outcomes.byOutcomeState.reduce((s, r) => s + r.caseCount, 0);
  assert.equal(sumOutcomeCounts, view.cases.length, 'Every case must belong to exactly one of the 10 outcome states');

  assert.ok(
    view.outcomes.selectionBiasDisclosure.toLowerCase().includes('selection bias'),
    'Selection bias must be explicitly disclosed'
  );
  assert.ok(view.cases.some((c) => c.outcomeState === 'Customer Returned Product'));
  assert.ok(view.cases.some((c) => c.outcomeState === 'Case Unresolved'));
  assert.equal(view.overview.kpis.length, 10, 'Exactly 10 governed KPIs must be exposed');
});

test('10. Date-range consistency (inclusive bounds, monotonic 30D/90D/12M) & empty window safety', () => {
  const w30 = getView('2026-10-28', '2026-11-26').view;
  const w90 = getView('2026-08-29', '2026-11-26').view;
  const w12m = getView('2025-12-01', '2026-11-26').view;

  assert.ok(w30.cases.length <= w90.cases.length);
  assert.ok(w90.cases.length <= w12m.cases.length);

  for (const c of w90.cases) {
    assert.ok(c.latestTicketDate >= '2026-08-29' && c.latestTicketDate <= '2026-11-26');
  }

  // Empty future window: zero NaN, zero Infinity, graceful empty structures
  const empty = getView('2030-01-01', '2030-01-31').view;
  assert.equal(empty.cases.length, 0);
  for (const kpi of empty.overview.kpis) {
    assert.ok(!kpi.value.includes('NaN'), `KPI ${kpi.id} produced NaN`);
    assert.ok(!kpi.value.includes('Infinity'), `KPI ${kpi.id} produced Infinity`);
  }
  assert.equal(empty.outcomes.interventionAcceptanceRate.value, null);
  assert.equal(empty.outcomes.issueResolutionRate.value, null);
});

test('11. Cross-module handoff context generation preserves structured filters', () => {
  const { view } = getView();
  const mismatchCase = view.cases.find(
    (c) => c.hasProductContentDiscrepancy && c.attributedCampaign !== null
  );
  assert.ok(mismatchCase, 'Expected a case with PDP discrepancy and campaign attribution');

  const handoffs = buildCaseCrossModuleHandoffs(mismatchCase);
  const targets = handoffs.map((h) => h.targetModule);
  assert.ok(targets.includes('product-content-audit'));
  assert.ok(targets.includes('marketing-profitability'));
  assert.ok(targets.includes('executive-overview'));
});
