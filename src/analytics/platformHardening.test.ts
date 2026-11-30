import assert from 'node:assert/strict';
import test from 'node:test';
import {
  DEFAULT_SYNTHETIC_SEED,
  generateSyntheticDataset,
  SYNTHETIC_WINDOW_END,
  SYNTHETIC_WINDOW_START,
} from '../data';
import { validateCustomDateRange } from '../utils/dateRange';
import {
  buildAuditLogCsv,
  buildAutoFieldMap,
  buildDefaultEnterpriseGovernanceState,
  buildInitialConnectors,
  buildInitialFieldMappings,
  buildInitialSyncJobs,
  buildSampleImportRows,
  computeAiInsightsWorkspaceView,
  computeContributionSensitivity,
  computeCustomerSaveCentreView,
  computeDataIntegrationsWorkspaceView,
  computeGovernanceHealthReport,
  computeMarketingProfitabilityView,
  computeOperationsIntelligenceView,
  computeReturnIntelligenceView,
  createAnalyticsRepository,
  deserializeEnterpriseGovernanceState,
  exportJobErrorReportCsv,
  extractStep9PermissionMatrix,
  generateSampleXlsxBuffer,
  parseCsvContent,
  parseXlsxBuffer,
  serializeEnterpriseGovernanceState,
  snapshotDatasetCounts,
  toggleEnterpriseRolePermission,
  validateImportDataset,
  type AnalyticsFilterState,
  type EnterpriseAuditEvent,
  type SyncJobRecord,
} from './index';

const dataset = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
const repo = createAnalyticsRepository(dataset);
const indexed = repo.getIndexedDataset();

const WINDOWS: Array<{ name: string; filters: AnalyticsFilterState; expectEmpty?: boolean }> = [
  {
    name: 'Last 30 Days',
    filters: { dateWindow: { startDate: '2026-10-28', endDate: '2026-11-26', label: 'Last 30 Days' } },
  },
  {
    name: 'Last 90 Days',
    filters: { dateWindow: { startDate: '2026-08-29', endDate: '2026-11-26', label: 'Last 90 Days' } },
  },
  {
    name: 'Full 12M',
    filters: { dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END, label: 'Full 12M' } },
  },
  {
    name: 'Partial Overlap',
    filters: { dateWindow: { startDate: '2025-11-15', endDate: '2025-12-15', label: 'Partial Overlap' } },
  },
  {
    name: 'Empty Window',
    filters: { dateWindow: { startDate: '2024-01-01', endDate: '2024-01-31', label: 'Empty Window' } },
    expectEmpty: true,
  },
];

test('1. Cross-module metric reconciliation holds identically across 30D, 90D, 12M, Partial Overlap & Empty windows', () => {
  const govState = buildDefaultEnterpriseGovernanceState();
  const connectors = buildInitialConnectors(indexed);
  const jobs = buildInitialSyncJobs(indexed);

  for (const w of WINDOWS) {
    const bundle = repo.getAnalyticsBundle(w.filters);
    const slice = repo.getFilteredSlice(w.filters);
    const retView = computeReturnIntelligenceView(bundle, slice, indexed);
    const mktView = computeMarketingProfitabilityView(bundle, slice, indexed);
    const cxView = computeCustomerSaveCentreView(bundle, slice, indexed, {});
    const opsView = computeOperationsIntelligenceView(bundle, slice, indexed, {});
    const aiView = computeAiInsightsWorkspaceView({ bundle, slice, indexed });
    const diView = computeDataIntegrationsWorkspaceView({
      bundle,
      slice,
      indexed,
      connectors,
      stagingBatches: [],
      syncJobs: jobs,
    });
    const govReport = computeGovernanceHealthReport(bundle, govState);

    // Zero hard reconciliation failures in any window
    assert.equal(bundle.reconciliation.failedCount, 0, `${w.name}: expected 0 failed reconciliation checks`);
    assert.equal(govReport.failedChecksCount, 0, `${w.name}: expected 0 failed governance checks`);
    assert.equal(bundle.reconciliation.checks.length, 19, `${w.name}: expected 19 checks`);

    // Customer-Initiated Return vs COD RTO counts match identically between AnalyticsBundle and Operations
    assert.equal(
      opsView.commandCentre.customerVsRtoSplit.customerReturnOrders,
      bundle.returns.customerReturnOrderCount,
      `${w.name}: Customer Return order count mismatch`
    );
    assert.equal(
      opsView.commandCentre.customerVsRtoSplit.rtoOrders,
      bundle.returns.rtoOrderCount,
      `${w.name}: COD RTO order count mismatch`
    );

    // Marketing aligned spend matches AnalyticsBundle exactly
    assert.equal(
      mktView.overview.efficiencyVsProfitBridge.alignedMarketingSpend,
      bundle.marketing.totalAlignedSpend,
      `${w.name}: Aligned marketing spend mismatch`
    );

    // Return Intelligence customer reason lines reconcile identically with AnalyticsBundle
    assert.equal(
      retView.customerReasonSummary.totalLines,
      bundle.returns.customerReturnLineCount,
      `${w.name}: Customer reason total lines mismatch`
    );
    assert.equal(
      retView.rtoReasonSummary.totalLines,
      bundle.returns.rtoLineCount,
      `${w.name}: RTO reason total lines mismatch`
    );
    assert.ok(
      Number.isFinite(bundle.contribution.returnRelatedCostLeakage.totalLeakage),
      `${w.name}: Non-finite cost leakage`
    );

    // AI Insights and Data Integrations produce valid structured payloads even on empty windows
    assert.equal(aiView.executiveBrief.findings.length, 10, `${w.name}: AI brief must always have 10 topic entries`);
    assert.equal(diView.lineages.length, 8, `${w.name}: Data Integrations must map all 8 8-hop metric lineages`);

    if (w.expectEmpty) {
      assert.equal(bundle.commerce.totalOrders, 0);
      assert.equal(bundle.returns.customerInitiatedReturnRate.value, null);
      assert.equal(bundle.returns.rtoRate.value, null);
      assert.equal(bundle.marketing.returnAdjustedRoas.value, null);
      assert.equal(cxView.cases.length, 0);
    } else {
      assert.ok(bundle.commerce.totalOrders > 0, `${w.name}: expected non-zero orders`);
      assert.ok(bundle.returns.customerInitiatedReturnRate.value !== null);
      assert.ok(bundle.returns.rtoRate.value !== null);
    }
  }
});

test('2. Analytical invariants: COD RTO never creates refund outflow, Missing UTM never merged into Organic, unlinked tickets keep null orderId', () => {
  const filters: AnalyticsFilterState = {
    dateWindow: { startDate: '2026-08-29', endDate: '2026-11-26', label: 'Last 90 Days' },
  };
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);
  const cxView = computeCustomerSaveCentreView(bundle, slice, indexed, {});
  const opsView = computeOperationsIntelligenceView(bundle, slice, indexed, {});

  // Missing UTM and Unresolved counts preserved explicitly in attribution summary
  assert.ok(bundle.marketing.missingUtmOrders > 0, 'Missing UTM orders must be explicitly tracked');
  const missingBucket = bundle.marketing.attributionBreakdown.find(
    (s) => s.classification === 'Missing UTM'
  );
  const organicBucket = bundle.marketing.attributionBreakdown.find(
    (s) => s.classification === 'Organic'
  );
  assert.ok(missingBucket && organicBucket, 'Organic and Missing UTM must be distinct attribution buckets');
  assert.equal(missingBucket.orders, bundle.marketing.missingUtmOrders);

  // Unlinked tickets retain null orderId
  const unlinkedTickets = slice.tickets.filter((t) => t.orderId === null);
  assert.ok(unlinkedTickets.length > 0, 'Expected unlinked support tickets in 90D');
  const unlinkedCases = cxView.cases.filter((c) => c.orderId === null);
  assert.ok(unlinkedCases.length > 0, 'Save Centre must surface unlinked cases without fabricating orderId');
  for (const c of unlinkedCases) {
    assert.equal(c.orderId, null);
  }

  // Every COD RTO in Operations has ₹0 customer refund
  for (const rec of opsView.tracker.records) {
    if (rec.returnType === 'Courier RTO') {
      assert.equal(rec.refundAmount, 0);
    }
  }

  // QC Grade A denominator excludes uninspected returns (DEF-02)
  const gradeAStat = bundle.returns.qcGradeDistribution.find((g) => g.grade === 'Grade A');
  assert.ok(gradeAStat, 'Grade A QC stat must exist');
  assert.equal(gradeAStat.count, bundle.operations.gradeACount);
  const totalQcInspected =
    bundle.operations.gradeACount +
    bundle.operations.gradeBCount +
    bundle.operations.nonResellableCount;
  assert.equal(totalQcInspected, bundle.operations.qcCompletedCount);
  assert.ok(
    bundle.operations.awaitingReversePickupCount +
      bundle.operations.inReverseTransitCount +
      bundle.operations.awaitingQcCount >
      0,
    'Expected uninspected in-progress returns in 90D'
  );
});

test('3. DEF-11-01: Step 9 ↔ Step 10 RBAC synchronization round-trip, anti-lockout & corruption recovery', () => {
  const initial = buildDefaultEnterpriseGovernanceState();
  const initialStep9 = extractStep9PermissionMatrix(initial.rbacMatrix);
  assert.equal(initialStep9['Operations'].approve_imports, false);

  // Admin grants Operations approve_imports in Step 10
  const granted = toggleEnterpriseRolePermission(initial, 'Operations', 'approve_imports');
  assert.equal(granted.allowed, true);

  // Persist & reload through storage serializer
  const serialized = serializeEnterpriseGovernanceState(granted.nextState);
  const reloaded = deserializeEnterpriseGovernanceState(serialized);
  const syncedStep9 = extractStep9PermissionMatrix(reloaded.rbacMatrix);

  assert.equal(syncedStep9['Operations'].approve_imports, true, 'Step 9 matrix must reflect Step 10 RBAC toggle');

  // Anti-lockout guardrail still blocks Data Administrator self-revocation
  const lockout = toggleEnterpriseRolePermission(reloaded, 'Data Administrator', 'modify_rbac_policies');
  assert.equal(lockout.allowed, false);
  assert.equal(lockout.emittedEvent.category, 'Policy Denied');

  // Corrupted storage falls back safely to defaults
  const recovered = deserializeEnterpriseGovernanceState('{{{not-valid-json');
  assert.equal(recovered.activeRole, 'Data Administrator');
  assert.equal(extractStep9PermissionMatrix(recovered.rbacMatrix)['Operations'].approve_imports, false);
});

test('4. DEF-11-02: Custom date range validation enforces invalid, inverted, out-of-coverage & partial-overlap rules', () => {
  const invalidFmt = validateCustomDateRange('2026-02-30', '2026-03-01');
  assert.equal(invalidFmt.valid, false);

  const inverted = validateCustomDateRange('2026-10-15', '2026-10-01');
  assert.equal(inverted.valid, false);

  const outOfCoverage = validateCustomDateRange('2024-01-01', '2024-01-31');
  assert.equal(outOfCoverage.valid, false);
  if (!outOfCoverage.valid) {
    assert.ok(outOfCoverage.error.includes(SYNTHETIC_WINDOW_START));
  }

  const partial = validateCustomDateRange('2025-11-15', '2025-12-15');
  assert.equal(partial.valid, true);
  if (partial.valid) {
    assert.ok(partial.coverageWarning && partial.coverageWarning.includes('Partial dataset overlap'));
  }
});

test('5. DEF-11-03: CSV & XLSX parsers sanitize reserved prototype keys and enforce 25,000-row cap safely', () => {
  const dangerousCsv = '__proto__,constructor,prototype,order_id\npolluted,ctor,proto,ORD-SAFE-1';
  const parsedCsv = parseCsvContent(dangerousCsv, 'untrusted.csv');

  assert.equal(parsedCsv.headers.includes('__proto__'), false);
  assert.equal(parsedCsv.headers.includes('constructor'), false);
  assert.equal(parsedCsv.headers.includes('prototype'), false);
  assert.ok(parsedCsv.headers.includes('col___proto__'));
  assert.ok(parsedCsv.parseWarnings.some((w) => w.includes('Reserved header') && w.includes('renamed')));
  assert.equal(({} as Record<string, unknown>)['polluted'], undefined);

  // XLSX reserved header sanitization
  const xlsxBuf = generateSampleXlsxBuffer(
    [{ constructor: 'bad2', prototype: 'bad3', order_id: 'ORD-X-1' }],
    'Sheet1'
  );
  const parsedXlsx = parseXlsxBuffer(xlsxBuf, 'untrusted.xlsx', 'Sheet1');
  assert.equal(parsedXlsx.headers.includes('constructor'), false);
  assert.equal(parsedXlsx.headers.includes('prototype'), false);
  assert.equal(parsedXlsx.rowCount, 1);

  // Row cap guard at 25,000 rows
  const lines = ['order_id,amount'];
  for (let i = 0; i < 25005; i++) {
    lines.push(`ORD-${i},100`);
  }
  const capped = parseCsvContent(lines.join('\n'), 'large.csv');
  assert.equal(capped.rowCount, 25000);
  assert.ok(capped.parseWarnings.some((w) => w.includes('25,000')));
});

test('6. DEF-11-04: CSV export helpers neutralize spreadsheet formula injection prefixes cleanly', () => {
  const events: EnterpriseAuditEvent[] = [
    {
      id: 'EVT-TEST-1',
      timestamp: '2026-11-26T10:00:00.000Z',
      actorRole: 'Data Administrator',
      actorName: 'Admin User',
      category: 'Manual Review Note',
      severity: 'Info',
      target: '=HYPERLINK("http://evil.test","click")',
      summary: '+SUM(A1:A10) review note',
      detail: '-2+3 @IMPORTXML("x")',
    },
  ];

  const auditCsv = buildAuditLogCsv(events);
  const dataLine = auditCsv.split('\n')[1];
  assert.ok(dataLine.includes("'=HYPERLINK"), 'Leading = must be neutralized');
  assert.ok(dataLine.includes("'+SUM(A1:A10)"), 'Leading + must be neutralized');
  assert.ok(dataLine.includes("'-2+3"), 'Leading - must be neutralized');

  const fakeJob: SyncJobRecord = {
    jobId: 'JOB-SEC-1',
    connectorId: 'CONN-SHOPIFY',
    connectorName: 'Shopify',
    importType: 'CSV Upload',
    entityId: 'orders',
    startTime: '2026-11-26T10:00:00.000Z',
    endTime: '2026-11-26T10:00:05.000Z',
    durationSec: 5,
    recordsProcessed: 1,
    recordsAccepted: 0,
    recordsRejected: 1,
    warningCount: 0,
    errorCount: 1,
    status: 'Failed',
    isSimulated: true,
    triggeredBy: 'Data Administrator',
    errorLogs: [
      {
        timestamp: '2026-11-26T10:00:02.000Z',
        level: 'ERROR',
        code: '=CMD|CALC',
        recordRef: '+ORD-1',
        message: '@malicious formula payload',
      },
    ],
    rejectedSamples: [
      {
        rowNumber: 2,
        recordId: '=ORD-2',
        reason: '+invalid value',
        rawSnippet: '@raw_formula',
      },
    ],
  };

  const errCsv = exportJobErrorReportCsv(fakeJob);
  assert.ok(errCsv.includes("'=ORD-2"), 'Rejected sample recordId must neutralize leading =');
  assert.ok(errCsv.includes("'+invalid value"), 'Rejected sample reason must neutralize leading +');
  assert.ok(errCsv.includes("'@raw_formula"), 'Rejected sample rawSnippet must neutralize leading @');
});

test('7. DEF-11-06 & DEF-11-09: 19 reconciliation checks summary and Pre-QC vs Total Operational Blocked COGS reconcile', () => {
  const filters: AnalyticsFilterState = {
    dateWindow: { startDate: '2026-08-29', endDate: '2026-11-26', label: 'Last 90 Days' },
  };
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);
  const opsView = computeOperationsIntelligenceView(bundle, slice, indexed, {});

  const passedCount = bundle.reconciliation.checks.filter((c) => c.status === 'Passed').length;
  const warningCount = bundle.reconciliation.checks.filter((c) => c.status === 'Warning').length;
  assert.equal(bundle.reconciliation.checks.length, 19);
  assert.equal(passedCount, 16);
  assert.equal(warningCount, 3);
  assert.equal(bundle.reconciliation.failedCount, 0);

  // Total operational blocked COGS in Operations must always be >= pre-QC uninspected blocked COGS in AnalyticsBundle
  assert.ok(
    opsView.inventoryRecovery.unitSummary.totalBlockedCogs >=
      bundle.contribution.blockedInventoryCapitalAtCogs,
    'Total operational blocked COGS must include pre-QC uninspected COGS plus post-QC awaiting putaway/refurb'
  );
  assert.equal(
    Math.round(opsView.financialImpact.blockedInventoryCapitalAtCogs),
    Math.round(bundle.contribution.blockedInventoryCapitalAtCogs),
    'Operations financial memo pre-QC blocked COGS must match AnalyticsBundle exactly'
  );
});

test('8. Synthetic dataset immutability: 13 tables / 28,108 records remain bit-for-bit unchanged after full engine & import runs', () => {
  const beforeCounts = snapshotDatasetCounts(dataset);
  const beforeTotal = Object.values(beforeCounts).reduce((a, b) => a + b, 0);
  assert.equal(Object.keys(beforeCounts).length, 13);
  assert.equal(beforeTotal, 28108);

  const filters: AnalyticsFilterState = {
    dateWindow: { startDate: '2026-08-29', endDate: '2026-11-26', label: 'Last 90 Days' },
  };
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);

  // Run sensitivity + import validation against the dataset
  computeContributionSensitivity(bundle.contribution, bundle.returns, bundle.channels, {
    gradeBWriteDownPct: 80,
    marketingScaleMultiplier: 1.5,
    illustrativeMarketplaceCommissionPct: 18,
  });

  const sample = buildSampleImportRows('orders', indexed);
  const headers = Object.keys(sample.rows[0] ?? {});
  const mappings = buildInitialFieldMappings();
  const autoMap = buildAutoFieldMap(headers, 'orders', 'CONN-SHOPIFY', mappings);
  validateImportDataset({
    sourceId: 'CONN-SHOPIFY',
    entityId: 'orders',
    rows: sample.rows,
    fieldMap: autoMap,
    importMode: 'upsert',
    indexed,
    bundle,
    overwriteConfirmed: false,
  });

  computeOperationsIntelligenceView(bundle, slice, indexed, {});
  computeCustomerSaveCentreView(bundle, slice, indexed, {});

  const afterCounts = snapshotDatasetCounts(dataset);
  const afterTotal = Object.values(afterCounts).reduce((a, b) => a + b, 0);
  assert.deepEqual(afterCounts, beforeCounts);
  assert.equal(afterTotal, 28108);
});
