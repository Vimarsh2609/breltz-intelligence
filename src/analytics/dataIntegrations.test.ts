import test from 'node:test';
import assert from 'node:assert/strict';
import { getSyntheticDataRepository } from '../data';
import {
  appendAuditTrailEvent,
  approveAndPromoteStagingBatch,
  applyFieldTransformation,
  buildAutoFieldMap,
  buildInitialAuditTrail,
  buildInitialConnectors,
  buildInitialFieldMappings,
  buildInitialSyncJobs,
  buildSampleImportRows,
  CANONICAL_ENTITY_SPECS,
  computeDataIntegrationsWorkspaceView,
  computeDataQualityRules,
  computeMetricLineages,
  computeRepresentativeMetricImpactReconciliation,
  computeStagingOverlaySummary,
  createAnalyticsRepository,
  createSimulatedRetryJob,
  createStagingBatch,
  DEFAULT_ROLE_PERMISSION_MATRIX,
  detectColumnProfiles,
  exportJobErrorReportCsv,
  generateSampleXlsxBuffer,
  hasRolePermission,
  isValidStagingStageTransition,
  isValidSyncJobStatusTransition,
  parseCsvContent,
  parseStrictDateValue,
  parseXlsxBuffer,
  rejectStagingBatch,
  snapshotDatasetCounts,
  transitionSyncJobStatus,
  validateImportDataset,
  type AnalyticsFilterState,
} from './index';

const dataRepo = getSyntheticDataRepository();
const dataset = dataRepo.getDataset();
const analyticsRepo = createAnalyticsRepository(dataset);
const indexed = analyticsRepo.getIndexedDataset();

const DEFAULT_FILTERS: AnalyticsFilterState = {
  dateWindow: {
    startDate: '2026-08-29',
    endDate: '2026-11-26',
    label: 'Last 90 Days',
  },
  channel: 'all',
};

const bundle = analyticsRepo.getAnalyticsBundle(DEFAULT_FILTERS);
const slice = analyticsRepo.getFilteredSlice(DEFAULT_FILTERS);

test('1. CSV parsing handles quoted fields, embedded commas, escaped quotes, BOM, and CRLF', () => {
  const csv = [
    '\uFEFFticket_id,customer_id,order_id,description',
    'TKT-901,CUST-0001,ORD-00001,"Fits 15.6"" laptop, not 16-inch"',
    'TKT-902,CUST-0002,,"Colour darker, indoor lighting"',
  ].join('\r\n');

  const parsed = parseCsvContent(csv, 'freshdesk_export.csv');
  assert.equal(parsed.fileFormat, 'csv');
  assert.equal(parsed.rowCount, 2);
  assert.deepEqual(parsed.headers, ['ticket_id', 'customer_id', 'order_id', 'description']);
  assert.equal(parsed.rows[0].description, 'Fits 15.6" laptop, not 16-inch');
  assert.equal(parsed.rows[1].order_id, '');
});

test('2. XLSX parsing reads real binary Excel workbooks accurately', () => {
  const sampleRows = [
    { order_id: 'ORD-XLSX-1', customer_id: dataset.customers[0].customerId, total_price: '₹4,499', created_at: '2026-11-25' },
    { order_id: 'ORD-XLSX-2', customer_id: dataset.customers[1].customerId, total_price: '₹3,299', created_at: '2026-11-26' },
  ];
  const xlsxBuf = generateSampleXlsxBuffer(sampleRows, 'ShopifyOrders');
  const parsed = parseXlsxBuffer(xlsxBuf, 'shopify_nov.xlsx', 'ShopifyOrders');

  assert.equal(parsed.fileFormat, 'xlsx');
  assert.equal(parsed.activeSheet, 'ShopifyOrders');
  assert.equal(parsed.rowCount, 2);
  assert.equal(parsed.rows[0].order_id, 'ORD-XLSX-1');
  assert.equal(parsed.rows[1].total_price, '₹3,299');
});

test('3. Schema detection identifies identifier, date, currency, integer, percentage, boolean, and string types', () => {
  const headers = ['order_id', 'order_date', 'total_price', 'quantity', 'discount_pct', 'is_cod', 'city'];
  const rows = [
    { order_id: 'ORD-1001', order_date: '2026-11-20', total_price: '₹4,499', quantity: '2', discount_pct: '12.5%', is_cod: 'true', city: 'Mumbai' },
    { order_id: 'ORD-1002', order_date: '2026-11-21', total_price: '₹3,999.50', quantity: '1', discount_pct: '0%', is_cod: 'false', city: 'Bengaluru' },
  ];
  const profiles = detectColumnProfiles(headers, rows);
  const byName = new Map(profiles.map((p) => [p.columnName, p.detectedType]));

  assert.equal(byName.get('order_id'), 'identifier');
  assert.equal(byName.get('order_date'), 'date');
  assert.equal(byName.get('total_price'), 'currency');
  assert.equal(byName.get('quantity'), 'integer');
  assert.equal(byName.get('discount_pct'), 'percentage');
  assert.equal(byName.get('is_cod'), 'boolean');
  assert.equal(byName.get('city'), 'string');
});

test('4. Field mapping auto-maps Shopify & Freshdesk proposed illustrative schemas and covers all 14 entities', () => {
  assert.equal(CANONICAL_ENTITY_SPECS.length, 14);
  const mappings = buildInitialFieldMappings();
  assert.ok(mappings.every((m) => m.isProposedIllustrative === true));

  const autoOrders = buildAutoFieldMap(
    ['order_id', 'customer_id', 'created_at', 'sales_channel', 'payment_gateway', 'total_price'],
    'orders',
    'CONN-SHOPIFY',
    mappings
  );
  assert.equal(autoOrders.orderId, 'order_id');
  assert.equal(autoOrders.customerId, 'customer_id');
  assert.equal(autoOrders.orderDate, 'created_at');
  assert.equal(autoOrders.netOrderValue, 'total_price');
});

test('5. Data type conversion handles valid/invalid dates, currency, integers, percentages, and booleans', () => {
  assert.equal(parseStrictDateValue('26/11/2026').normalized, '2026-11-26');
  assert.equal(parseStrictDateValue('2026-02-30').valid, false);
  assert.equal(parseStrictDateValue('2026-13-01').valid, false);

  assert.equal(applyFieldTransformation('₹4,499.50', 'currency').value, 4499.5);
  assert.equal(applyFieldTransformation('NOT_INR', 'currency').valid, false);
  assert.equal(applyFieldTransformation('-120', 'currency', { allowNegative: false }).valid, false);

  assert.equal(applyFieldTransformation('3', 'integer', { isQuantityField: true }).value, 3);
  assert.equal(applyFieldTransformation('-2', 'integer', { isQuantityField: true }).valid, false);
  assert.equal(applyFieldTransformation('0', 'integer', { isQuantityField: true }).valid, false);

  assert.equal(applyFieldTransformation('18.5%', 'percentage').value, 18.5);
  assert.equal(applyFieldTransformation('yes', 'boolean').value, true);
  assert.equal(applyFieldTransformation('maybe', 'boolean').valid, false);
});

test('6. Required-field validation, duplicate primary keys, missing Order IDs, and referential integrity', () => {
  const validCust = dataset.customers[0].customerId;
  const validOrd = dataset.orders[0].orderId;
  const mappings = buildInitialFieldMappings();

  const rows = [
    // Valid ticket with Order ID
    { ticket_id: 'TKT-T1', customer_id: validCust, order_id: validOrd, created_date: '2026-11-25', issue_category: 'Laptop Fit', description: 'Tight 16-inch fit' },
    // Valid ticket with Missing Order ID (warning only, accepted)
    { ticket_id: 'TKT-T2', customer_id: validCust, order_id: '', created_date: '2026-11-25', issue_category: 'Colour Mismatch', description: 'Shade darker indoors' },
    // Duplicate PK in file -> Rejected
    { ticket_id: 'TKT-T1', customer_id: validCust, order_id: validOrd, created_date: '2026-11-25', issue_category: 'Laptop Fit', description: 'Duplicate row' },
    // Missing required field + unmatched customer FK + invalid date -> Rejected
    { ticket_id: 'TKT-T4', customer_id: 'CUST-DOES-NOT-EXIST', order_id: validOrd, created_date: '2026-02-31', issue_category: '', description: 'Broken row' },
  ];

  const fieldMap = buildAutoFieldMap(Object.keys(rows[0]), 'supportTickets', 'CONN-FRESHDESK', mappings);
  const preview = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows,
    fieldMap,
    importMode: 'append',
    indexed,
    bundle,
  });

  assert.equal(preview.acceptedRows.length, 2);
  assert.equal(preview.rejectedRows.length, 2);
  assert.equal(preview.missingOrderIdCount, 1);
  assert.equal(preview.duplicateInFileCount, 1);
  assert.equal(preview.unmatchedFkCount, 1);
  assert.equal(preview.invalidDateCount, 1);
  assert.equal(preview.missingRequiredCount, 1);
  assert.ok(preview.acceptedRows[1].issues.some((i) => i.code === 'MISSING_ORDER_ID_WARNING'));
});

test('7. Import modes: Preview-only, Append duplicate prevention, Update, and Upsert overwrite confirmation', () => {
  const validCust = dataset.customers[0].customerId;
  const existingOrd = dataset.orders[0].orderId;
  const mappings = buildInitialFieldMappings();

  const rows = [
    { order_id: 'ORD-NEW-9901', customer_id: validCust, created_at: '2026-11-25', sales_channel: 'Website', payment_gateway: 'Prepaid', total_price: '₹4,499', line_item_count: '1' },
    { order_id: existingOrd, customer_id: validCust, created_at: '2026-11-20', sales_channel: 'Website', payment_gateway: 'Prepaid', total_price: '₹4,299', line_item_count: '1' },
  ];
  const fieldMap = buildAutoFieldMap(Object.keys(rows[0]), 'orders', 'CONN-SHOPIFY', mappings);

  // Preview only: validates but cannot stage
  const previewOnly = validateImportDataset({
    sourceId: 'CONN-SHOPIFY',
    entityId: 'orders',
    rows,
    fieldMap,
    importMode: 'preview-only',
    indexed,
    bundle,
  });
  assert.equal(previewOnly.canStageForApproval, false);
  assert.ok(previewOnly.metricImpactPreview.length >= 2);

  // Append mode: blocks existing PK to prevent silent duplicates
  const appendRes = validateImportDataset({
    sourceId: 'CONN-SHOPIFY',
    entityId: 'orders',
    rows,
    fieldMap,
    importMode: 'append',
    indexed,
    bundle,
  });
  assert.equal(appendRes.acceptedRows.length, 1);
  assert.equal(appendRes.rejectedRows.length, 1);
  assert.equal(appendRes.duplicateBaselineCount, 1);

  // Update mode: rejects new unmatched PK, accepts matched existing PK only with overwrite confirmation
  const updateUnconfirmed = validateImportDataset({
    sourceId: 'CONN-SHOPIFY',
    entityId: 'orders',
    rows,
    fieldMap,
    importMode: 'update',
    indexed,
    bundle,
    overwriteConfirmed: false,
  });
  assert.equal(updateUnconfirmed.acceptedRows.length, 1);
  assert.equal(updateUnconfirmed.rejectedRows.length, 1);
  assert.equal(updateUnconfirmed.requiresOverwriteConfirmation, true);
  assert.equal(updateUnconfirmed.canStageForApproval, false);

  // Upsert mode: accepts both (1 insert + 1 update), unblocked only when overwriteConfirmed=true
  const upsertUnconfirmed = validateImportDataset({
    sourceId: 'CONN-SHOPIFY',
    entityId: 'orders',
    rows,
    fieldMap,
    importMode: 'upsert',
    indexed,
    bundle,
    overwriteConfirmed: false,
  });
  assert.equal(upsertUnconfirmed.acceptedRows.length, 2);
  assert.equal(upsertUnconfirmed.canStageForApproval, false);

  const upsertConfirmed = validateImportDataset({
    sourceId: 'CONN-SHOPIFY',
    entityId: 'orders',
    rows,
    fieldMap,
    importMode: 'upsert',
    indexed,
    bundle,
    overwriteConfirmed: true,
  });
  assert.equal(upsertConfirmed.canStageForApproval, true);
});

test('8. Staging isolation, approval workflow, RBAC gating, rejection, and synthetic dataset immutability', () => {
  const countsBefore = snapshotDatasetCounts(dataset);
  const bundleOrdersBefore = bundle.commerce.totalOrders;

  const sample = buildSampleImportRows('supportTickets', indexed);
  const mappings = buildInitialFieldMappings();
  const fieldMap = buildAutoFieldMap(Object.keys(sample.rows[0]), 'supportTickets', 'CONN-FRESHDESK', mappings);
  const validation = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: sample.rows,
    fieldMap,
    importMode: 'append',
    indexed,
    bundle,
  });

  const batch = createStagingBatch({
    batchIndex: 0,
    sourceName: 'Freshdesk',
    fileName: sample.fileName,
    fileFormat: 'csv',
    validation,
    actorRole: 'Operations',
  });
  assert.equal(batch.stage, 'Awaiting Approval');
  assert.equal(batch.isStagingIsolated, true);

  // Invalid direct transition check
  assert.equal(isValidStagingStageTransition('Uploaded', 'Imported'), false);
  assert.equal(isValidStagingStageTransition('Awaiting Approval', 'Approved'), true);

  // Role without approve_imports cannot approve
  assert.equal(hasRolePermission(DEFAULT_ROLE_PERMISSION_MATRIX, 'Operations', 'approve_imports'), false);
  const denied = approveAndPromoteStagingBatch(batch, {
    actorRole: 'Operations',
    permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
    approvalNote: 'Trying to approve without permission',
  });
  assert.ok(denied.error);
  assert.equal(denied.batch.stage, 'Awaiting Approval');

  // Data Administrator CAN approve
  const approved = approveAndPromoteStagingBatch(batch, {
    actorRole: 'Data Administrator',
    permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
    approvalNote: 'Reviewed metric-impact preview and approved into staging overlay.',
  });
  assert.equal(approved.error, undefined);
  assert.equal(approved.batch.stage, 'Imported');

  // Reject path works on Awaiting Approval batch
  const rejected = rejectStagingBatch(batch, {
    actorRole: 'Data Administrator',
    reason: 'Hold until agent fixes missing Order IDs.',
  });
  assert.equal(rejected.batch.stage, 'Rejected');

  // Prove v2.1.0 synthetic dataset & AnalyticsBundle remain 100% immutable!
  const countsAfter = snapshotDatasetCounts(dataset);
  assert.deepEqual(countsAfter, countsBefore);
  assert.equal(analyticsRepo.getAnalyticsBundle(DEFAULT_FILTERS).commerce.totalOrders, bundleOrdersBefore);
  assert.equal(dataset.metadata.seedVersion, 'BRELTZ-SYNTH-2026-V1');
});

test('9. Sync job state transitions, simulated retry, and downloadable CSV error report', () => {
  assert.equal(isValidSyncJobStatusTransition('Queued', 'Running'), true);
  assert.equal(isValidSyncJobStatusTransition('Queued', 'Completed'), false);
  assert.equal(isValidSyncJobStatusTransition('Running', 'Failed'), true);
  assert.equal(isValidSyncJobStatusTransition('Completed', 'Running'), false);

  const jobs = buildInitialSyncJobs(indexed);
  assert.ok(jobs.every((j) => j.isSimulated === true));

  const queuedJob = jobs.find((j) => j.status === 'Queued')!;
  const runningJob = transitionSyncJobStatus(queuedJob, 'Running');
  assert.equal(runningJob.status, 'Running');
  const completedJob = transitionSyncJobStatus(runningJob, 'Completed');
  assert.equal(completedJob.status, 'Completed');

  const failedJob = jobs.find((j) => j.status === 'Failed')!;
  const retryJob = createSimulatedRetryJob(failedJob, 1, 'Data Administrator');
  assert.equal(retryJob.isSimulated, true);
  assert.equal(retryJob.retriedFromJobId, failedJob.jobId);
  assert.ok(retryJob.status === 'Completed' || retryJob.status === 'Completed with Warnings');

  const errorCsv = exportJobErrorReportCsv(failedJob);
  assert.ok(errorCsv.includes('AWB-SR-99412'));
  assert.ok(errorCsv.includes('SIMULATED'));
});

test('10. Audit trail recording redacts credential-like tokens and never fabricates live user identities', () => {
  const initial = buildInitialAuditTrail();
  const next = appendAuditTrailEvent(initial, {
    category: 'Connector Config Change',
    actorRole: 'Data Administrator',
    actionSummary: 'Updated simulated sync schedule for Shiprocket',
    targetRef: 'CONN-SHIPROCKET',
    details: 'Tested config; api_key=SECRET12345 should never appear in logs.',
  });
  assert.equal(next.length, initial.length + 1);
  assert.equal(next[0].actorDisplay, 'Simulated Role: Data Administrator');
  assert.equal(next[0].isSimulatedEvent, true);
  assert.ok(!next[0].details.includes('SECRET12345'));
  assert.ok(next[0].details.includes('[REDACTED_SENSITIVE_VALUE]'));
});

test('11. Data quality rules cover all 5 categories, 15 rules, intentional scenarios, and zero fake live connectors', () => {
  const connectors = buildInitialConnectors(indexed);
  assert.equal(connectors.length, 9);
  assert.equal(connectors.filter((c) => c.status === 'Connected').length, 0);

  const { rules, health } = computeDataQualityRules(indexed, slice, []);
  assert.equal(rules.length, 15);
  const categories = new Set(rules.map((r) => r.category));
  assert.deepEqual(
    categories,
    new Set(['Completeness', 'Uniqueness', 'Referential Integrity', 'Validity', 'Consistency'])
  );

  // Intentional synthetic scenarios explicitly explained (not misclassified as Critical failures)
  const missingOrderIdRule = rules.find((r) => r.ruleId === 'DQ-CMP-02')!;
  const missingUtmRule = rules.find((r) => r.ruleId === 'DQ-CMP-04')!;
  assert.equal(missingOrderIdRule.isIntentionalSyntheticScenario, true);
  assert.equal(missingUtmRule.isIntentionalSyntheticScenario, true);
  assert.ok(missingOrderIdRule.affectedRecords > 0);
  assert.ok(missingUtmRule.affectedRecords > 0);

  // Transparent health score weights sum to 100%
  const weightSum = health.components.reduce((sum, c) => sum + c.weightPct, 0);
  assert.equal(weightSum, 100);
  assert.ok(health.overallScore >= 0 && health.overallScore <= 100);
});

test('12. Data lineage covers all 8 governed metrics with 8 hops & preserves cross-module date-range integrity', () => {
  const lineages90d = computeMetricLineages(bundle, slice, indexed);
  assert.equal(lineages90d.length, 8);
  for (const lin of lineages90d) {
    assert.equal(lin.hops.length, 8);
    assert.equal(lin.hops[0].stageLabel, 'Source System');
    assert.equal(lin.hops[7].stageLabel, 'Recommendation');
    assert.ok(lin.appliedFilters.includes('2026-08-29 → 2026-11-26'));
  }

  // Narrow date window to 30 days and confirm workspace metrics & quality counts update strictly within window
  const filters30d: AnalyticsFilterState = {
    dateWindow: {
      startDate: '2026-10-28',
      endDate: '2026-11-26',
      label: 'Last 30 Days',
    },
    channel: 'all',
  };
  const bundle30d = analyticsRepo.getAnalyticsBundle(filters30d);
  const slice30d = analyticsRepo.getFilteredSlice(filters30d);
  const connectors = buildInitialConnectors(indexed);
  const jobs = buildInitialSyncJobs(indexed);

  const view90d = computeDataIntegrationsWorkspaceView({
    bundle,
    slice,
    indexed,
    connectors,
    stagingBatches: [],
    syncJobs: jobs,
  });
  const view30d = computeDataIntegrationsWorkspaceView({
    bundle: bundle30d,
    slice: slice30d,
    indexed,
    connectors,
    stagingBatches: [],
    syncJobs: jobs,
  });

  assert.equal(view30d.reportingWindow.startDate, '2026-10-28');
  assert.equal(view30d.reportingWindow.endDate, '2026-11-26');
  assert.ok(view30d.commandCentre.missingOrderIds <= view90d.commandCentre.missingOrderIds);
  assert.ok(view30d.commandCentre.missingUtmRecords <= view90d.commandCentre.missingUtmRecords);
  assert.ok(view30d.lineages[0].appliedFilters.includes('2026-10-28 → 2026-11-26'));
});

test('13. Final Verification — Staging isolation preserves exact v2.1.0 baseline counts and Steps 1–8 outputs', () => {
  const countsBefore = snapshotDatasetCounts(dataset);
  const totalBefore = Object.values(countsBefore).reduce((s, n) => s + n, 0);
  const bundleBefore = analyticsRepo.getAnalyticsBundle(DEFAULT_FILTERS);
  const sliceBefore = analyticsRepo.getFilteredSlice(DEFAULT_FILTERS);

  const sample = buildSampleImportRows('supportTickets', indexed);
  const fieldMap = buildAutoFieldMap(
    Object.keys(sample.rows[0]),
    'supportTickets',
    'CONN-FRESHDESK',
    buildInitialFieldMappings()
  );

  // Sample contains both valid and invalid rows
  const validation = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: sample.rows,
    fieldMap,
    importMode: 'append',
    indexed,
    bundle,
  });
  assert.ok(validation.acceptedRows.length > 0);
  assert.ok(validation.rejectedRows.length > 0);

  const staged = createStagingBatch({
    batchIndex: 0,
    sourceName: 'Freshdesk',
    fileName: sample.fileName,
    fileFormat: 'csv',
    validation,
    actorRole: 'Data Administrator',
  });
  const promoted = approveAndPromoteStagingBatch(staged, {
    actorRole: 'Data Administrator',
    permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
    approvalNote: 'Verification promotion test',
  });
  assert.equal(promoted.error, undefined);
  assert.equal(promoted.batch.stage, 'Imported');
  assert.equal(promoted.batch.isStagingIsolated, true);

  // Confirm exact baseline record counts across all 13 canonical entities are unchanged
  const countsAfter = snapshotDatasetCounts(dataset);
  const totalAfter = Object.values(countsAfter).reduce((s, n) => s + n, 0);
  assert.deepEqual(countsAfter, countsBefore);
  assert.equal(totalAfter, totalBefore);
  assert.equal(dataset.metadata.totalRecordCount, totalBefore);
  assert.equal(dataset.metadata.seedVersion, 'BRELTZ-SYNTH-2026-V1');

  // Confirm Steps 1–8 AnalyticsBundle and FilteredAnalyticsSlice do not silently consume promoted staging records
  const bundleAfter = analyticsRepo.getAnalyticsBundle(DEFAULT_FILTERS);
  const sliceAfter = analyticsRepo.getFilteredSlice(DEFAULT_FILTERS);
  assert.equal(sliceAfter.orders.length, sliceBefore.orders.length);
  assert.equal(sliceAfter.returns.length, sliceBefore.returns.length);
  assert.equal(sliceAfter.tickets.length, sliceBefore.tickets.length);
  assert.equal(
    bundleAfter.returns.customerInitiatedReturnRate.numerator,
    bundleBefore.returns.customerInitiatedReturnRate.numerator
  );
  assert.equal(
    bundleAfter.returns.rtoRate.numerator,
    bundleBefore.returns.rtoRate.numerator
  );
  assert.equal(
    bundleAfter.marketing.returnAdjustedRoas.numerator,
    bundleBefore.marketing.returnAdjustedRoas.numerator
  );
});

test('14. Final Verification — Repeat-import safety across Append, Update, and Upsert modes prevents duplicates and silent overwrites', () => {
  const countsBefore = snapshotDatasetCounts(dataset);
  const sample = buildSampleImportRows('supportTickets', indexed);
  const fieldMap = buildAutoFieldMap(
    Object.keys(sample.rows[0]),
    'supportTickets',
    'CONN-FRESHDESK',
    buildInitialFieldMappings()
  );

  // Run 1: Append — inserts 2 valid new PKs, rejects 2 invalid rows
  const run1Val = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: sample.rows,
    fieldMap,
    importMode: 'append',
    indexed,
    bundle,
  });
  assert.equal(run1Val.acceptedRows.length, 2);
  assert.equal(run1Val.rejectedRows.length, 2);
  const batch1 = approveAndPromoteStagingBatch(
    createStagingBatch({
      batchIndex: 0,
      sourceName: 'Freshdesk',
      fileName: sample.fileName,
      fileFormat: 'csv',
      validation: run1Val,
      actorRole: 'Data Administrator',
    }),
    {
      actorRole: 'Data Administrator',
      permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
      approvalNote: 'Initial Append batch',
    }
  ).batch;
  assert.equal(batch1.stage, 'Imported');

  // Re-approving an already Imported batch must fail and produce zero duplicate approvals
  const duplicateApprove = approveAndPromoteStagingBatch(batch1, {
    actorRole: 'Data Administrator',
    permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
    approvalNote: 'Duplicate click attempt',
  });
  assert.ok(duplicateApprove.error);
  assert.equal(duplicateApprove.batch.stageHistory.length, batch1.stageHistory.length);

  const promotedPksAfterRun1 = new Set(
    batch1.validation.acceptedRows.map((r) => r.primaryKeyValue!).filter(Boolean)
  );

  // Run 2: Same batch in Append mode -> previously promoted PKs blocked as DUPLICATE_PK_IN_BASELINE
  const run2Append = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: sample.rows,
    fieldMap,
    importMode: 'append',
    indexed,
    bundle,
    existingStagedPrimaryKeys: promotedPksAfterRun1,
  });
  assert.equal(run2Append.acceptedRows.length, 0);
  assert.equal(run2Append.rejectedRows.length, 4);
  assert.ok(run2Append.duplicateBaselineCount >= 2);
  assert.equal(run2Append.canStageForApproval, false);

  // Run 3: Same batch in Update mode WITHOUT overwrite confirmation -> blocked (no silent overwrite)
  const run3UpdateNoConfirm = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: sample.rows,
    fieldMap,
    importMode: 'update',
    indexed,
    bundle,
    existingStagedPrimaryKeys: promotedPksAfterRun1,
    overwriteConfirmed: false,
  });
  assert.equal(run3UpdateNoConfirm.requiresOverwriteConfirmation, true);
  assert.equal(run3UpdateNoConfirm.canStageForApproval, false);

  // Run 4: Same batch in Update mode WITH explicit overwrite confirmation -> promotes cleanly without duplicate overlay count
  const run4UpdateConfirmed = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: sample.rows,
    fieldMap,
    importMode: 'update',
    indexed,
    bundle,
    existingStagedPrimaryKeys: promotedPksAfterRun1,
    overwriteConfirmed: true,
  });
  assert.equal(run4UpdateConfirmed.requiresOverwriteConfirmation, true);
  assert.equal(run4UpdateConfirmed.canStageForApproval, true);
  assert.ok(run4UpdateConfirmed.acceptedRows.every((r) => r.operation === 'update'));
  const batch2 = approveAndPromoteStagingBatch(
    createStagingBatch({
      batchIndex: 1,
      sourceName: 'Freshdesk',
      fileName: sample.fileName,
      fileFormat: 'csv',
      validation: run4UpdateConfirmed,
      actorRole: 'Data Administrator',
    }),
    {
      actorRole: 'Data Administrator',
      permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
      approvalNote: 'Confirmed Update batch',
    }
  ).batch;
  assert.equal(batch2.stage, 'Imported');

  // Verify overlay deduplication: still 2 distinct new staged PKs (NOT 4!)
  const overlayAfterUpdate = computeStagingOverlaySummary([batch2, batch1], indexed);
  assert.equal(overlayAfterUpdate.distinctNewRecordCount, 2);

  // Run 5: Upsert with same batch + 1 brand-new PK -> requires confirmation; after promotion has 3 distinct new PKs
  const upsertRows = [
    ...sample.rows,
    {
      ...sample.rows[0],
      ticket_id: 'TKT-9909',
    },
  ];
  const run5UpsertNoConfirm = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: upsertRows,
    fieldMap,
    importMode: 'upsert',
    indexed,
    bundle,
    existingStagedPrimaryKeys: promotedPksAfterRun1,
    overwriteConfirmed: false,
  });
  assert.equal(run5UpsertNoConfirm.requiresOverwriteConfirmation, true);
  assert.equal(run5UpsertNoConfirm.canStageForApproval, false);

  const run5UpsertConfirmed = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: upsertRows,
    fieldMap,
    importMode: 'upsert',
    indexed,
    bundle,
    existingStagedPrimaryKeys: promotedPksAfterRun1,
    overwriteConfirmed: true,
  });
  assert.equal(run5UpsertConfirmed.canStageForApproval, true);
  const batch3 = approveAndPromoteStagingBatch(
    createStagingBatch({
      batchIndex: 2,
      sourceName: 'Freshdesk',
      fileName: 'freshdesk_upsert_repeat.csv',
      fileFormat: 'csv',
      validation: run5UpsertConfirmed,
      actorRole: 'Data Administrator',
    }),
    {
      actorRole: 'Data Administrator',
      permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
      approvalNote: 'Confirmed Upsert batch',
    }
  ).batch;

  const overlayAfterUpsert = computeStagingOverlaySummary([batch3, batch2, batch1], indexed);
  assert.equal(overlayAfterUpsert.distinctNewRecordCount, 3);

  // Workspace view recordsIngested must equal baseline + 3 distinct new staged PKs (zero double-counting!)
  const viewAfterRepeat = computeDataIntegrationsWorkspaceView({
    bundle,
    slice,
    indexed,
    connectors: buildInitialConnectors(indexed),
    stagingBatches: [batch3, batch2, batch1],
    syncJobs: buildInitialSyncJobs(indexed),
  });
  assert.equal(viewAfterRepeat.commandCentre.stagingApprovedRecords, 3);
  assert.equal(
    viewAfterRepeat.commandCentre.recordsIngested,
    dataset.metadata.totalRecordCount + 3
  );

  // Baseline remains 100% immutable after all rejected & promoted batches
  assert.deepEqual(snapshotDatasetCounts(dataset), countsBefore);
});

test('15. Final Verification — Metric-impact reconciliation for Customer Return Rate, COD RTO Rate, and Return-Adjusted ROAS enforces strict isolation', () => {
  // Find a paid-attributed delivered order in active slice for deterministic Customer Return test
  const paidOrder = slice.orders.find((o) => {
    const attr = indexed.attributionByOrderId.get(o.orderId);
    return (
      o.orderStatus === 'Delivered' &&
      attr &&
      (attr.attributionClassification === 'Paid Attributed' ||
        attr.attributionClassification === 'Assisted Paid')
    );
  })!;
  assert.ok(paidOrder);

  // Scenario A: 1 staged Customer-Initiated Return on paid order -> Customer Return Rate changes, COD RTO Rate unchanged, ROAS reflects refund deduction
  const custReturnImpact = computeRepresentativeMetricImpactReconciliation(
    'returns',
    [
      {
        rowIndex: 1,
        primaryKeyValue: 'RET-STG-9001',
        raw: {},
        transformed: {
          returnId: 'RET-STG-9001',
          orderId: paidOrder.orderId,
          returnType: 'Customer-Initiated Return',
          refundAmount: 4499,
        },
        status: 'accepted',
        operation: 'insert',
        issues: [],
      },
    ],
    bundle,
    indexed
  );
  const crA = custReturnImpact.find((m) => m.metricId === 'MET-RET-01')!;
  const rtoA = custReturnImpact.find((m) => m.metricId === 'MET-RET-02')!;
  const roasA = custReturnImpact.find((m) => m.metricId === 'MET-MKT-02')!;

  assert.equal(crA.afterNumerator, crA.beforeNumerator + 1);
  assert.equal(crA.afterDenominator, crA.beforeDenominator);
  assert.equal(rtoA.afterNumerator, rtoA.beforeNumerator); // Strictly isolated!
  assert.equal(rtoA.afterDenominator, rtoA.beforeDenominator);
  assert.equal(rtoA.deltaSummary, '+0.00 pp');
  assert.equal(roasA.afterNumerator, roasA.beforeNumerator - 4499);
  assert.equal(crA.dataSourceVersion, 'v2.1.0 (BRELTZ-SYNTH-2026-V1)');

  // Scenario B: 1 staged Courier RTO -> COD RTO Rate changes, Customer Return Rate strictly unchanged
  const rtoImpact = computeRepresentativeMetricImpactReconciliation(
    'returns',
    [
      {
        rowIndex: 1,
        primaryKeyValue: 'RET-STG-9002',
        raw: {},
        transformed: {
          returnId: 'RET-STG-9002',
          orderId: paidOrder.orderId,
          returnType: 'Courier RTO',
          refundAmount: 0,
        },
        status: 'accepted',
        operation: 'insert',
        issues: [],
      },
    ],
    bundle,
    indexed
  );
  const crB = rtoImpact.find((m) => m.metricId === 'MET-RET-01')!;
  const rtoB = rtoImpact.find((m) => m.metricId === 'MET-RET-02')!;
  assert.equal(crB.afterNumerator, crB.beforeNumerator); // Strictly isolated!
  assert.equal(crB.deltaSummary, '+0.00 pp');
  assert.equal(rtoB.afterNumerator, rtoB.beforeNumerator + 1);

  // Scenario C: Staged Campaign Spend -> Return-Adjusted ROAS denominator increments by scaled spend; Return & RTO unchanged
  const campImpact = computeRepresentativeMetricImpactReconciliation(
    'campaigns',
    [
      {
        rowIndex: 1,
        primaryKeyValue: 'CMP-STG-9001',
        raw: {},
        transformed: {
          campaignId: 'CMP-STG-9001',
          spend: 100000,
        },
        status: 'accepted',
        operation: 'insert',
        issues: [],
      },
    ],
    bundle,
    indexed
  );
  const crC = campImpact.find((m) => m.metricId === 'MET-RET-01')!;
  const rtoC = campImpact.find((m) => m.metricId === 'MET-RET-02')!;
  const roasC = campImpact.find((m) => m.metricId === 'MET-MKT-02')!;
  assert.equal(crC.deltaSummary, '+0.00 pp');
  assert.equal(rtoC.deltaSummary, '+0.00 pp');
  assert.ok(roasC.afterDenominator > roasC.beforeDenominator);
});

test('16. Final Verification — Non-approving roles are blocked from approving AND rejecting staging batches', () => {
  const sample = buildSampleImportRows('supportTickets', indexed);
  const fieldMap = buildAutoFieldMap(
    Object.keys(sample.rows[0]),
    'supportTickets',
    'CONN-FRESHDESK',
    buildInitialFieldMappings()
  );
  const val = validateImportDataset({
    sourceId: 'CONN-FRESHDESK',
    entityId: 'supportTickets',
    rows: sample.rows,
    fieldMap,
    importMode: 'append',
    indexed,
    bundle,
  });
  const staged = createStagingBatch({
    batchIndex: 0,
    sourceName: 'Freshdesk',
    fileName: sample.fileName,
    fileFormat: 'csv',
    validation: val,
    actorRole: 'Customer Experience',
  });

  const nonApprovingRoles = ['Growth & Marketing', 'Operations', 'Customer Experience'] as const;
  for (const role of nonApprovingRoles) {
    assert.equal(hasRolePermission(DEFAULT_ROLE_PERMISSION_MATRIX, role, 'approve_imports'), false);
    const appRes = approveAndPromoteStagingBatch(staged, {
      actorRole: role,
      permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
      approvalNote: 'Attempt by non-approving role',
    });
    assert.ok(appRes.error);
    assert.equal(appRes.batch.stage, 'Awaiting Approval');

    const rejRes = rejectStagingBatch(staged, {
      actorRole: role,
      permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
      reason: 'Reject attempt by non-approving role',
    });
    assert.ok(rejRes.error);
    assert.equal(rejRes.batch.stage, 'Awaiting Approval');
  }

  // Approving roles succeed
  for (const role of ['Data Administrator', 'CEO'] as const) {
    assert.equal(hasRolePermission(DEFAULT_ROLE_PERMISSION_MATRIX, role, 'approve_imports'), true);
    const okRes = approveAndPromoteStagingBatch(staged, {
      actorRole: role,
      permissionMatrix: DEFAULT_ROLE_PERMISSION_MATRIX,
      approvalNote: `Approved by ${role}`,
    });
    assert.equal(okRes.error, undefined);
    assert.equal(okRes.batch.stage, 'Imported');
  }
});
