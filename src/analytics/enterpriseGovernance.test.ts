import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_SYNTHETIC_SEED,
  generateSyntheticDataset,
  SYNTHETIC_WINDOW_END,
  SYNTHETIC_WINDOW_START,
} from '../data';
import {
  appendManualGovernanceNote,
  buildAuditLogCsv,
  buildCrossModuleGovernanceMatrix,
  buildDefaultEnterpriseGovernanceState,
  buildGovernanceDossierJson,
  buildPriorityGovernanceActions,
  computeContributionSensitivity,
  computeGovernanceHealthReport,
  createAnalyticsRepository,
  createSensitivitySnapshot,
  DEFAULT_ENTERPRISE_RBAC_MATRIX,
  deserializeEnterpriseGovernanceState,
  DQ_THRESHOLD_POLICIES,
  evaluateDqThresholdRules,
  FINANCIAL_ASSUMPTIONS_REGISTRY,
  hasEnterprisePermission,
  METRIC_DEFINITIONS,
  serializeEnterpriseGovernanceState,
  toggleEnterpriseRolePermission,
  updateDqThresholdPolicy,
  updateFinancialAssumptionSignOff,
  verifyStep9PermissionParity,
} from './index';

const ds = generateSyntheticDataset(DEFAULT_SYNTHETIC_SEED);
const repo = createAnalyticsRepository(ds);
const fullBundle = repo.getAnalyticsBundle({
  dateWindow: { startDate: SYNTHETIC_WINDOW_START, endDate: SYNTHETIC_WINDOW_END },
});
const emptyBundle = repo.getAnalyticsBundle({
  dateWindow: { startDate: '2024-01-01', endDate: '2024-01-31' },
});

test('1. Governance Health Score reconciles exact 19 checks, 8 DQM monitors, 7 assumptions & weighted pillars', () => {
  const state = buildDefaultEnterpriseGovernanceState();
  const report = computeGovernanceHealthReport(fullBundle, state);

  assert.equal(report.totalChecksCount, 19);
  assert.equal(report.hardChecksPassedCount, 16);
  assert.equal(report.warningChecksCount, 3);
  assert.equal(report.failedChecksCount, 0);
  assert.equal(report.totalDqmCount, 8);
  assert.equal(report.healthyDqmCount, 5);
  assert.equal(report.totalAssumptionsCount, 7);
  // 3 synthetic-base assumptions (02, 04, 06) provisionally accepted by default; 4 require human sign-off
  assert.equal(report.reviewedAssumptionsCount, 3);

  const weightSum = report.pillars.reduce((s, p) => s + p.weightPct, 0);
  assert.equal(weightSum, 100);
  assert.ok(report.overallScore >= 60 && report.overallScore <= 100);

  // Signing off an assumption raises the Governance Health Score deterministically
  const res = updateFinancialAssumptionSignOff(state, {
    assumptionId: 'FIN-ASSUMP-03',
    status: 'Provisionally Accepted (Prototype)',
    reviewNote: 'Validated 40% Grade-B write-down with ops finance.',
  });
  assert.equal(res.allowed, true);
  const afterReport = computeGovernanceHealthReport(fullBundle, res.nextState);
  assert.equal(afterReport.reviewedAssumptionsCount, 4);
  assert.ok(afterReport.overallScore > report.overallScore);
});

test('2. Cross-Module Governance Matrix covers all 9 Breltz routes and reconciles metric & assumption links', () => {
  const state = buildDefaultEnterpriseGovernanceState();
  const matrix = buildCrossModuleGovernanceMatrix(fullBundle, state);

  assert.equal(matrix.length, 9);
  const ids = new Set(matrix.map((m) => m.moduleId));
  assert.ok(ids.has('executive-overview'));
  assert.ok(ids.has('return-intelligence'));
  assert.ok(ids.has('marketing-profitability'));
  assert.ok(ids.has('product-content-audit'));
  assert.ok(ids.has('customer-save-centre'));
  assert.ok(ids.has('ai-insights'));
  assert.ok(ids.has('operations-reverse-logistics'));
  assert.ok(ids.has('data-integrations'));
  assert.ok(ids.has('settings-governance'));

  // Every metric ID referenced exists in canonical METRIC_DEFINITIONS
  const validMetricIds = new Set(METRIC_DEFINITIONS.map((m) => m.id));
  for (const row of matrix) {
    assert.equal(row.governedMetricCount, row.governedMetricIds.length);
    for (const mid of row.governedMetricIds) {
      assert.ok(validMetricIds.has(mid), `Unknown metric ID ${mid}`);
    }
  }
});

test('3. Custom DQ Threshold Rules evaluate live AnalyticsBundle accurately & handle empty windows safely', () => {
  const state = buildDefaultEnterpriseGovernanceState();
  const evaluated = evaluateDqThresholdRules(fullBundle, state.dqThresholds);

  assert.equal(evaluated.length, DQ_THRESHOLD_POLICIES.length);
  for (const r of evaluated) {
    assert.ok(r.liveValue !== null && Number.isFinite(r.liveValue));
    assert.notEqual(r.status, 'N/A');
  }

  // Tightening DQ-SLA-01 ceiling below live Missing UTM % must flip status to Breach
  const utmRule = evaluated.find((r) => r.policy.id === 'DQ-SLA-01')!;
  assert.ok(utmRule.liveValue !== null && utmRule.liveValue > 5);
  const tight = updateDqThresholdPolicy(state, {
    policyId: 'DQ-SLA-01',
    warningThreshold: 2,
    breachThreshold: 5,
  });
  assert.equal(tight.allowed, true);
  const reEvaluated = evaluateDqThresholdRules(fullBundle, tight.nextState.dqThresholds);
  assert.equal(reEvaluated.find((r) => r.policy.id === 'DQ-SLA-01')?.status, 'Breach');

  // Empty date window produces safe N/A with zero NaN / Infinity
  const emptyEval = evaluateDqThresholdRules(emptyBundle, state.dqThresholds);
  for (const r of emptyEval) {
    assert.equal(r.liveValue, null);
    assert.equal(r.liveFormatted, 'N/A');
    assert.equal(r.status, 'N/A');
  }
});

test('4. Enterprise RBAC parity with Step 9, role-gated edits, anti-lockout guardrail & Policy Denied logging', () => {
  const state = buildDefaultEnterpriseGovernanceState();

  // Verify exact parity with Step 9 permissions
  for (const role of ['CEO', 'Growth & Marketing', 'Operations', 'Customer Experience', 'Data Administrator'] as const) {
    assert.equal(verifyStep9PermissionParity(state.rbacMatrix, role, 'approve_imports'), true);
    assert.equal(verifyStep9PermissionParity(state.rbacMatrix, role, 'upload_files'), true);
  }

  // Data Administrator can grant export_governance_reports to Customer Experience
  assert.equal(hasEnterprisePermission(state.rbacMatrix, 'Customer Experience', 'export_governance_reports'), false);
  const granted = toggleEnterpriseRolePermission(state, 'Customer Experience', 'export_governance_reports');
  assert.equal(granted.allowed, true);
  assert.equal(
    hasEnterprisePermission(granted.nextState.rbacMatrix, 'Customer Experience', 'export_governance_reports'),
    true
  );
  assert.equal(granted.emittedEvent.category, 'RBAC Policy');

  // Anti-lockout guardrail prevents Data Administrator revoking own modify_rbac_policies
  const lockoutAttempt = toggleEnterpriseRolePermission(
    granted.nextState,
    'Data Administrator',
    'modify_rbac_policies'
  );
  assert.equal(lockoutAttempt.allowed, false);
  assert.equal(lockoutAttempt.emittedEvent.category, 'Policy Denied');
  assert.equal(
    hasEnterprisePermission(lockoutAttempt.nextState.rbacMatrix, 'Data Administrator', 'modify_rbac_policies'),
    true
  );

  // Non-admin role (Customer Experience) is blocked from modifying RBAC and from signing off assumptions
  const cxState = { ...state, activeRole: 'Customer Experience' as const };
  const blockedRbac = toggleEnterpriseRolePermission(cxState, 'Operations', 'approve_imports');
  assert.equal(blockedRbac.allowed, false);
  assert.equal(blockedRbac.emittedEvent.category, 'Policy Denied');

  const blockedSignOff = updateFinancialAssumptionSignOff(cxState, {
    assumptionId: 'FIN-ASSUMP-01',
    status: 'Provisionally Accepted (Prototype)',
    reviewNote: 'Unauthorized attempt',
  });
  assert.equal(blockedSignOff.allowed, false);
  assert.equal(blockedSignOff.emittedEvent.category, 'Policy Denied');
});

test('5. Financial Sign-Off note validation, CEO authorization, and Sensitivity Snapshot exact math', () => {
  const ceoState = { ...buildDefaultEnterpriseGovernanceState(), activeRole: 'CEO' as const };

  // Blank note rejected when requireNoteOnAssumptionSignOff is true
  const missingNote = updateFinancialAssumptionSignOff(ceoState, {
    assumptionId: 'FIN-ASSUMP-07',
    status: 'Under Review',
    reviewNote: '  ',
  });
  assert.equal(missingNote.allowed, false);

  // Valid CEO sign-off succeeds and does not mutate FINANCIAL_ASSUMPTIONS_REGISTRY
  const beforeRegistryVal = FINANCIAL_ASSUMPTIONS_REGISTRY.find((a) => a.id === 'FIN-ASSUMP-07')?.value;
  const okSignOff = updateFinancialAssumptionSignOff(ceoState, {
    assumptionId: 'FIN-ASSUMP-07',
    status: 'Requires Live ERP Override',
    reviewNote: 'Awaiting audited Amazon/Myntra fee schedule from CFO.',
  });
  assert.equal(okSignOff.allowed, true);
  assert.equal(okSignOff.nextState.assumptionSignOffs['FIN-ASSUMP-07'].status, 'Requires Live ERP Override');
  assert.equal(FINANCIAL_ASSUMPTIONS_REGISTRY.find((a) => a.id === 'FIN-ASSUMP-07')?.value, beforeRegistryVal);

  // Sensitivity Snapshot matches computeContributionSensitivity to exact rupee
  const sensInput = {
    gradeBWriteDownPct: 70,
    marketingScaleMultiplier: 1.2,
    illustrativeMarketplaceCommissionPct: 15,
  };
  const expected = computeContributionSensitivity(
    fullBundle.contribution,
    fullBundle.returns,
    fullBundle.channels,
    sensInput
  );
  const snapRes = createSensitivitySnapshot(okSignOff.nextState, fullBundle, {
    name: 'Board Stress Case',
    windowLabel: `${SYNTHETIC_WINDOW_START} → ${SYNTHETIC_WINDOW_END}`,
    input: sensInput,
  });
  assert.equal(snapRes.allowed, true);
  assert.equal(snapRes.nextState.sensitivitySnapshots.length, 1);
  assert.equal(
    snapRes.nextState.sensitivitySnapshots[0].result.rupeeDeltaAfterMarketing,
    expected.rupeeDeltaAfterMarketing
  );
  assert.equal(
    snapRes.nextState.sensitivitySnapshots[0].result.marginDeltaBps,
    expected.marginDeltaBps
  );
});

test('6. Priority Action Queue, Manual Review Notes, Export Serializers (JSON/CSV) & Persistence Round-Trip', () => {
  const state = buildDefaultEnterpriseGovernanceState();
  const dqRules = evaluateDqThresholdRules(fullBundle, state.dqThresholds);
  const actions = buildPriorityGovernanceActions(fullBundle, state, dqRules);
  assert.ok(actions.some((a) => a.id === 'ACT-FIN-SIGNOFF'));
  assert.ok(actions.some((a) => a.id === 'ACT-COMP-02'));

  // Manual review note appends to audit log
  const noted = appendManualGovernanceNote(state, {
    target: 'Quarterly Governance Review',
    note: 'Reviewed all 19 reconciliation checks with zero hard failures.',
  });
  assert.equal(noted.allowed, true);
  assert.equal(noted.nextState.auditLog[0].category, 'Manual Review Note');

  // JSON dossier export is valid parseable JSON with all sections
  const jsonStr = buildGovernanceDossierJson(
    fullBundle,
    noted.nextState,
    `${SYNTHETIC_WINDOW_START} → ${SYNTHETIC_WINDOW_END}`
  );
  const parsed = JSON.parse(jsonStr);
  assert.equal(parsed.datasetProvenance.seed, DEFAULT_SYNTHETIC_SEED);
  assert.equal(parsed.reconciliationChecks.length, 19);
  assert.equal(parsed.dataQualityMonitors.length, 8);
  assert.equal(parsed.governedMetricsCount, 12);

  // Audit CSV export is valid RFC-4180 CSV with header + rows
  const csvStr = buildAuditLogCsv(noted.nextState.auditLog);
  const lines = csvStr.split('\n');
  assert.equal(lines.length, noted.nextState.auditLog.length + 1);
  assert.ok(lines[0].startsWith('Event ID,Timestamp (UTC),Actor Role'));

  // Persistence round-trip & corruption resilience
  const serialized = serializeEnterpriseGovernanceState(noted.nextState);
  const restored = deserializeEnterpriseGovernanceState(serialized);
  assert.equal(restored.auditLog.length, noted.nextState.auditLog.length);
  assert.equal(restored.activeRole, noted.nextState.activeRole);
  assert.deepEqual(restored.rbacMatrix.CEO, DEFAULT_ENTERPRISE_RBAC_MATRIX.CEO);

  const fallback = deserializeEnterpriseGovernanceState('{corrupted-json');
  assert.equal(fallback.schemaVersion, 1);
  assert.equal(fallback.activeRole, 'Data Administrator');
});
