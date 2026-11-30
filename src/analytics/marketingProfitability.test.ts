import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildReturnInvestigationRows,
  computeMarketingProfitabilityView,
  computeMarketingSensitivity,
  getAnalyticsRepository,
  getCampaignInvestigationDetail,
  getCreativeInvestigationDetail,
  getCreatorInvestigationDetail,
  type AnalyticsFilterState,
} from './index';

const repo = getAnalyticsRepository();
const indexed = repo.getIndexedDataset();

const WINDOW_90D: AnalyticsFilterState = {
  dateWindow: {
    startDate: '2026-08-29',
    endDate: '2026-11-26',
    label: 'Last 90 Days',
  },
};

const WINDOW_30D: AnalyticsFilterState = {
  dateWindow: {
    startDate: '2026-10-28',
    endDate: '2026-11-26',
    label: 'Last 30 Days',
  },
};

const WINDOW_12M: AnalyticsFilterState = {
  dateWindow: {
    startDate: '2025-11-27',
    endDate: '2026-11-26',
    label: 'Last 12 Months',
  },
};

const WINDOW_EMPTY: AnalyticsFilterState = {
  dateWindow: {
    startDate: '2030-01-01',
    endDate: '2030-01-31',
    label: 'Future Empty Window',
  },
};

function buildView(filters: AnalyticsFilterState) {
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);
  const view = computeMarketingProfitabilityView(bundle, slice, indexed);
  return { bundle, slice, view };
}

test('1 & 2. Return-Adjusted ROAS and Gross ROAS exact calculations, compression, and zero-spend N/A safety', () => {
  const { bundle, view } = buildView(WINDOW_90D);
  const bridge = view.overview.efficiencyVsProfitBridge;

  assert.ok(bridge.alignedMarketingSpend > 0);
  const expectedGrossRoas = bridge.attributedGrossRevenue / bridge.alignedMarketingSpend;
  const expectedRetAdjRoas = bridge.attributedRetainedRevenue / bridge.alignedMarketingSpend;

  assert.ok(bridge.grossRoas.value !== null);
  assert.ok(bridge.returnAdjustedRoas.value !== null);
  assert.ok(Math.abs(bridge.grossRoas.value - expectedGrossRoas) <= 0.0051);
  assert.ok(Math.abs(bridge.returnAdjustedRoas.value - expectedRetAdjRoas) <= 0.0051);
  assert.ok(
    bridge.returnAdjustedRoas.value < bridge.grossRoas.value,
    'Return-Adjusted ROAS must compress below Gross ROAS once undelivered orders and refunds are deducted'
  );
  assert.equal(bundle.marketing.returnAdjustedRoas.formatted, bridge.returnAdjustedRoas.formatted);

  // Governed KPI deck exposes all 10 required KPIs with explicit formula metadata
  assert.equal(view.overview.kpis.length, 10);
  for (const kpi of view.overview.kpis) {
    assert.ok(kpi.formula.length > 0);
    assert.ok(kpi.numerator.length > 0);
    assert.ok(kpi.denominator.length > 0);
    assert.ok(kpi.grain.length > 0);
  }
});

test('3. Retained revenue reconciliation and zero double-counting in ROAS-to-Contribution bridge', () => {
  const { view } = buildView(WINDOW_90D);
  const b = view.overview.efficiencyVsProfitBridge;

  assert.equal(
    b.attributedGrossRevenue - b.undeliveredExcludedRevenue,
    b.attributedDeliveredNetRevenue,
    'Attributed Delivered Net must equal Gross minus Undelivered/Cancelled/RTO'
  );
  assert.equal(
    b.attributedDeliveredNetRevenue - b.attributedRefunds,
    b.attributedRetainedRevenue,
    'Attributed Retained Revenue must equal Delivered Net minus Attributed Refunds'
  );

  // Modelled contribution before marketing subtracts COGS on retained units, forward fulfilment, payment, reverse logistics, write-down
  const expectedContribBeforeMkt =
    b.attributedRetainedRevenue -
    b.cogsOnRetainedUnits -
    b.forwardFulfilmentCosts -
    b.paymentCosts -
    b.reverseLogisticsCosts -
    b.returnedInventoryWriteDown;
  assert.equal(b.modelledContributionBeforeMarketing, expectedContribBeforeMkt);

  // Subtracting aligned marketing spend exactly once yields contribution after marketing
  assert.equal(
    b.modelledContributionBeforeMarketing - b.alignedMarketingSpend,
    b.modelledContributionAfterMarketing
  );

  // Blocked inventory capital is tracked separately as memo / excluded from P&L cash expense
  assert.ok(b.excludedCostItems.some((item) => item.assumptionRef.includes('FIN-ASSUMP-07')));
});

test('4. Spend counted exactly once across campaigns and pro-rata creative allocations (FIN-ASSUMP-05)', () => {
  const { bundle, view } = buildView(WINDOW_90D);

  const sumCampaignAlignedSpend = view.campaigns.reduce((s, c) => s + c.alignedSpend, 0);
  assert.equal(
    sumCampaignAlignedSpend,
    bundle.marketing.totalAlignedSpend,
    'Sum of campaign aligned spend must equal total aligned marketing spend exactly'
  );

  // Group creatives by campaignId and verify pro-rata allocation sums to parent campaign aligned spend
  const creativesByCampaign = new Map<string, number>();
  const ordersByCampaignCreatives = new Map<string, number>();
  for (const cr of view.creatives) {
    creativesByCampaign.set(
      cr.campaignId,
      (creativesByCampaign.get(cr.campaignId) ?? 0) + cr.allocatedAlignedSpend
    );
    ordersByCampaignCreatives.set(
      cr.campaignId,
      (ordersByCampaignCreatives.get(cr.campaignId) ?? 0) + cr.attributedOrders
    );
  }

  for (const camp of view.campaigns) {
    const allocatedSum = creativesByCampaign.get(camp.campaignId) ?? 0;
    const creativeOrderCount = ordersByCampaignCreatives.get(camp.campaignId) ?? 0;
    if (camp.alignedSpend > 0 && creativeOrderCount > 0) {
      assert.equal(
        allocatedSum,
        camp.alignedSpend,
        `Creative pro-rata spend for ${camp.campaignId} must reconcile exactly to parent alignedSpend`
      );
    } else {
      assert.ok(
        allocatedSum <= camp.alignedSpend,
        `Creative spend for ${camp.campaignId} must never exceed parent alignedSpend`
      );
    }
  }
});

test('5, 6, 7 & 8. Attribution 9-state completeness, Missing UTM, Partial UTM, and Unresolved transparency', () => {
  const { slice, view } = buildView(WINDOW_90D);
  const rows = view.attribution.classifications;

  assert.equal(rows.length, 9, 'All 9 canonical attribution classifications must be present');

  const totalOrdersAcrossStates = rows.reduce((s, r) => s + r.orders, 0);
  assert.equal(
    totalOrdersAcrossStates,
    slice.orders.length,
    'Sum of orders across the 9 attribution states must equal total filtered orders'
  );

  const missingUtm = rows.find((r) => r.classification === 'Missing UTM');
  const partialUtm = rows.find((r) => r.classification === 'Partial UTM');
  const unresolved = rows.find((r) => r.classification === 'Unknown / Unresolved');
  const organic = rows.find((r) => r.classification === 'Organic');

  assert.ok(missingUtm && missingUtm.orders > 0 && missingUtm.trackingCategory === 'Tracking Gap');
  assert.ok(partialUtm && partialUtm.orders > 0 && partialUtm.trackingCategory === 'Paid / UTM');
  assert.ok(unresolved && unresolved.orders > 0 && unresolved.trackingCategory === 'Tracking Gap');
  assert.ok(organic && organic.trackingCategory === 'Organic / Owned');

  // Known-source coverage explicitly excludes Missing UTM and Unknown / Unresolved
  const gov = view.attribution.coverageGovernance;
  assert.equal(gov.missingUtmOrders, missingUtm.orders);
  assert.equal(gov.partialUtmOrders, partialUtm.orders);
  assert.equal(gov.unresolvedOrders, unresolved.orders);
  const expectedKnownOrders = slice.orders.length - missingUtm.orders - unresolved.orders;
  assert.equal(gov.prototypeOverallCoverage.numerator, expectedKnownOrders);
  assert.equal(gov.prototypeOverallCoverage.denominator, slice.orders.length);

  // Partial UTM preserves campaign attribution while tracking missing creativeId orders
  const partialWithCampaignNoCreative = slice.orders.filter((o) => {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    return (
      attr?.attributionClassification === 'Partial UTM' &&
      o.campaignId !== null &&
      attr.creativeId === null
    );
  });
  assert.ok(
    partialWithCampaignNoCreative.length > 0,
    'Partial UTM orders must preserve campaignId even when creativeId is null'
  );
  const totalMissingCreativeAcrossCampaigns = view.campaigns.reduce(
    (s, c) => s + c.ordersMissingCreativeId,
    0
  );
  assert.ok(totalMissingCreativeAcrossCampaigns >= partialWithCampaignNoCreative.length);
});

test('9 & 10. Campaign-to-creative hierarchy and single-touch creative-to-order integrity', () => {
  const { slice, view } = buildView(WINDOW_90D);
  assert.ok(view.campaigns.length > 0);

  const targetCampaign = view.campaigns.find((c) => c.attributedOrders > 0 && c.creativeCount > 0);
  assert.ok(targetCampaign);

  const campDetail = getCampaignInvestigationDetail(
    targetCampaign.campaignId,
    view,
    slice,
    indexed
  );
  assert.ok(campDetail);
  assert.equal(campDetail.campaign.campaignId, targetCampaign.campaignId);
  assert.ok(campDetail.creatives.every((cr) => cr.campaignId === targetCampaign.campaignId));
  assert.equal(campDetail.linkedOrderIds.length, targetCampaign.attributedOrders);
  assert.equal(campDetail.missingCreativeOrderIds.length, targetCampaign.ordersMissingCreativeId);

  // Single-touch attribution: no order appears under more than one creative
  const seenOrderIds = new Set<string>();
  for (const cr of view.creatives) {
    const crDetail = getCreativeInvestigationDetail(cr.creativeId, view, slice, indexed);
    assert.ok(crDetail);
    assert.equal(crDetail.linkedOrderIds.length, cr.attributedOrders);
    for (const oid of crDetail.linkedOrderIds) {
      assert.ok(
        !seenOrderIds.has(oid),
        `Order ${oid} must not be double-attributed across multiple creatives`
      );
      seenOrderIds.add(oid);
    }
  }
});

test('11. Return linkage reconciles 1:1 with FilteredAnalyticsSlice and Return Intelligence', () => {
  const { slice, view } = buildView(WINDOW_90D);
  const riLedger = buildReturnInvestigationRows(slice, indexed);

  const sliceReturnIds = new Set(slice.returns.map((r) => r.returnId));
  const riReturnIds = new Set(riLedger.map((r) => r.returnId));

  // Every linkage chain row must exist in both slice.returns and Return Intelligence ledger
  for (const row of view.linkageChainRows) {
    assert.ok(sliceReturnIds.has(row.returnId), `Chain return ${row.returnId} must be in active slice`);
    assert.ok(riReturnIds.has(row.returnId), `Chain return ${row.returnId} must exist in Return Intelligence`);
    const order = indexed.orderById.get(row.orderId);
    assert.ok(order && order.campaignId === row.campaignId);
  }

  // Count of campaign-attributed returns in slice equals linkageChainRows length
  const expectedCampaignAttributedReturns = slice.returns.filter((r) => {
    const order = indexed.orderById.get(r.orderId);
    return order?.campaignId !== null && order?.campaignId !== undefined;
  });
  assert.equal(view.linkageChainRows.length, expectedCampaignAttributedReturns.length);
});

test('12. Creator aggregation stays separated from individual creatives and enforces non-causal labels', () => {
  const { slice, view } = buildView(WINDOW_90D);
  assert.ok(view.creators.length > 0);

  const allowedLabels = new Set([
    'Observed Association',
    'Investigation Signal',
    'Hypothesis Requiring Validation',
    'Insufficient Evidence',
  ]);

  for (const cr of view.creatives) {
    assert.ok(allowedLabels.has(cr.evidenceSignalLabel));
  }
  for (const creator of view.creators) {
    assert.ok(allowedLabels.has(creator.evidenceSignalLabel));
    const detail = getCreatorInvestigationDetail(creator.creatorName, view, slice, indexed);
    assert.ok(detail);
    assert.equal(detail.creatives.length, creator.creativeCount);
    const sumOrders = detail.creatives.reduce((s, c) => s + c.attributedOrders, 0);
    assert.equal(sumOrders, creator.attributedOrders);
  }

  // Verify at least one creator has multiple creatives so per-creative separation is exercised
  const multiCreativeCreator = view.creators.find((c) => c.creativeCount >= 2);
  assert.ok(multiCreativeCreator, 'Dataset should include a creator/studio with >=2 creatives');
});

test('13. Customer-Initiated Returns and COD RTO are strictly isolated across Overview, Attribution, Campaigns, and Creatives', () => {
  const { slice, view } = buildView(WINDOW_90D);

  // Overview attributed rates use disjoint denominators (Delivered orders vs Dispatched COD orders)
  assert.notEqual(
    view.overview.attributedCustomerReturnRate.denominator,
    view.overview.attributedCodRtoRate.denominator
  );

  // Attribution table: no COD RTO order is counted as a customer-returned order
  for (const row of view.attribution.classifications) {
    if (row.customerReturnRate.numerator !== null) {
      assert.equal(row.customerReturnRate.numerator, row.customerReturnedOrders);
    }
    if (row.rtoRate.numerator !== null) {
      assert.equal(row.rtoRate.numerator, row.rtoOrders);
    }
  }

  // Campaign detail splits linkedCustomerReturnIds and linkedRtoReturnIds cleanly with zero overlap
  const camp = view.campaigns.find((c) => c.returnedOrders > 0 && c.rtoOrders > 0);
  if (camp) {
    const detail = getCampaignInvestigationDetail(camp.campaignId, view, slice, indexed);
    assert.ok(detail);
    const custSet = new Set(detail.linkedCustomerReturnIds);
    for (const rtoId of detail.linkedRtoReturnIds) {
      assert.ok(!custSet.has(rtoId), `Return ${rtoId} cannot be in both Customer Returns and COD RTO`);
    }
  }
});

test('14. Date-range consistency: inclusive bounds, post-cutoff exclusion, and monotonic 30D < 90D < 12M reactivity', () => {
  const v30 = buildView(WINDOW_30D);
  const v90 = buildView(WINDOW_90D);
  const v12 = buildView(WINDOW_12M);

  assert.ok(v30.bundle.marketing.attributedOrderCount < v90.bundle.marketing.attributedOrderCount);
  assert.ok(v90.bundle.marketing.attributedOrderCount < v12.bundle.marketing.attributedOrderCount);
  assert.ok(v30.bundle.marketing.totalAlignedSpend < v90.bundle.marketing.totalAlignedSpend);
  assert.ok(v90.bundle.marketing.totalAlignedSpend < v12.bundle.marketing.totalAlignedSpend);

  // Post-cutoff returns (2026-11-27 / 2026-11-29) must NEVER leak into 90D or 12M marketing linkage
  for (const row of v90.view.linkageChainRows) {
    assert.ok(row.returnInitiatedDate >= '2026-08-29' && row.returnInitiatedDate <= '2026-11-26');
    assert.ok(!['RET-01213', 'RET-01214', 'RET-01215'].includes(row.returnId));
  }
  for (const row of v12.view.linkageChainRows) {
    assert.ok(row.returnInitiatedDate >= '2025-11-27' && row.returnInitiatedDate <= '2026-11-26');
    assert.ok(!['RET-01213', 'RET-01214', 'RET-01215'].includes(row.returnId));
  }
});

test('15 & 16. Platform, Creator, Product, and Colour filter consistency + multi-line order revenue scoping', () => {
  const metaFiltered = buildView({
    ...WINDOW_90D,
    platform: 'Meta Ads',
  });
  assert.ok(metaFiltered.view.campaigns.length > 0);
  assert.ok(metaFiltered.view.campaigns.every((c) => c.platform === 'Meta Ads'));
  assert.ok(metaFiltered.view.creatives.every((c) => c.platform === 'Meta Ads'));

  const riyaFiltered = buildView({
    ...WINDOW_90D,
    creatorName: 'Riya Deshpande (Synthetic Creator)',
  });
  assert.ok(riyaFiltered.view.creatives.length > 0);
  assert.ok(
    riyaFiltered.view.creatives.every(
      (c) => c.creatorName === 'Riya Deshpande (Synthetic Creator)'
    )
  );

  // Product + Colour filter activates line-level scoping without overstating multi-line basket revenue
  const base90 = buildView(WINDOW_90D);
  const sageFiltered = buildView({
    ...WINDOW_90D,
    productLine: 'Commuter',
    colour: 'Sage Green',
  });
  assert.equal(sageFiltered.slice.hasLineLevelFilter, true);
  assert.ok(sageFiltered.bundle.commerce.totalOrders > 0);
  assert.ok(
    sageFiltered.bundle.marketing.attributedRetainedRevenue <
      base90.bundle.marketing.attributedRetainedRevenue
  );
  // Every linkage chain row under the filter must match Commuter + Sage Green
  for (const row of sageFiltered.view.linkageChainRows) {
    assert.ok(row.productName.includes('Commuter'));
    assert.equal(row.colour, 'Sage Green');
  }
});

test('17. Empty and low-volume states produce zero NaN/Infinity and proper N/A + Insufficient Evidence guards', () => {
  const { view } = buildView(WINDOW_EMPTY);
  const b = view.overview.efficiencyVsProfitBridge;

  assert.equal(b.attributedOrderCount, 0);
  assert.equal(b.alignedMarketingSpend, 0);
  assert.equal(b.grossRoas.formatted, 'N/A');
  assert.equal(b.returnAdjustedRoas.formatted, 'N/A');
  assert.equal(b.modelledContributionAfterMarketingPct.formatted, 'N/A');
  assert.equal(view.linkageChainRows.length, 0);

  for (const kpi of view.overview.kpis) {
    assert.ok(!kpi.value.includes('NaN'), `KPI ${kpi.id} must not render NaN`);
    assert.ok(!kpi.value.includes('Infinity'), `KPI ${kpi.id} must not render Infinity`);
  }

  for (const cr of view.creatives) {
    assert.equal(cr.lowVolumeCaution, true);
    assert.equal(cr.evidenceSignalLabel, 'Insufficient Evidence');
  }
});

test('18. Financial sensitivity (FIN-ASSUMP-01/07), Discovery ~40% vs Prototype separation, and Riya non-13-inch guardrail', () => {
  const { view } = buildView(WINDOW_90D);
  const b = view.overview.efficiencyVsProfitBridge;

  // Baseline sensitivity (1.0x spend, 0% commission) must match bridge exactly
  const baseSens = computeMarketingSensitivity(b, {
    spendScaleMultiplier: 1,
    illustrativeMarketplaceCommissionPct: 0,
  });
  assert.equal(baseSens.scenarioAlignedSpend, b.alignedMarketingSpend);
  assert.equal(
    baseSens.scenarioContributionAfterMarketing,
    b.modelledContributionAfterMarketing
  );

  // Higher spend multiplier lowers ROAS and contribution; illustrative commission lowers contribution further
  const stressSens = computeMarketingSensitivity(b, {
    spendScaleMultiplier: 1.25,
    illustrativeMarketplaceCommissionPct: 18,
  });
  assert.ok(stressSens.scenarioAlignedSpend > baseSens.baselineAlignedSpend);
  assert.ok(
    (stressSens.scenarioReturnAdjustedRoas.value ?? 0) <
      (baseSens.baselineReturnAdjustedRoas.value ?? 0)
  );
  assert.ok(
    stressSens.scenarioContributionAfterMarketing < baseSens.baselineContributionAfterMarketing
  );
  if (b.marketplaceAttributedRetainedRevenue > 0) {
    assert.ok(stressSens.illustrativeCommissionCost > 0);
  }

  // Dual coverage governance preserves Discovery ~40% Shopify baseline separately from prototype coverage
  const gov = view.attribution.coverageGovernance;
  assert.equal(gov.discoveryBaselinePct, 40);
  assert.ok(gov.discoveryBaselineLabel.includes('~40%'));
  assert.ok(gov.comparabilityWarning.length > 20);

  // Case B (Riya CRV-001) explicitly enforces non-13-inch guardrail
  const riyaCase = view.investigations.find((inv) => inv.id === 'INV-RIYA');
  assert.ok(riyaCase, 'Case B (INV-RIYA) must exist');
  assert.ok(
    riyaCase.epistemicGuardrail.toLowerCase().includes('13'),
    'Riya guardrail must explicitly warn against assuming a 13-inch laptop'
  );
  assert.ok(
    riyaCase.epistemicGuardrail.toLowerCase().includes('not'),
    'Riya guardrail must explicitly reject the unsupported 13-inch assumption'
  );
});
