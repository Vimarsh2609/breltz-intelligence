import assert from 'node:assert/strict';
import test from 'node:test';
import {
  buildAiDeterministicFallbackSummary,
  buildSeedDecisions,
  CANONICAL_ACTION_HORIZONS,
  CANONICAL_DECISION_STATUSES,
  CANONICAL_EVIDENCE_CLASSIFICATIONS,
  CANONICAL_RECOMMENDATION_CATEGORIES,
  computeAiInsightsWorkspaceView,
  computeConfidenceFromSample,
  computeDecisionImpact,
  computeOperationsIntelligenceView,
  computeScenarioOutputs,
  createDecisionFromRecommendation,
  DEFAULT_SCENARIO_INPUTS,
  getAnalyticsRepository,
  isValidDecisionStatusTransition,
  RECOMMENDATION_SCORING_WEIGHTS,
  recordMeasuredOutcome,
  transitionDecisionStatus,
  type AnalyticsFilterState,
  type DecisionStatus,
  type RecommendationWorkflowMutation,
  type ScenarioInputMap,
} from './index';

const repo = getAnalyticsRepository();
const indexed = repo.getIndexedDataset();

function runAiView(
  startDate = '2026-08-29',
  endDate = '2026-11-26',
  options: {
    channel?: AnalyticsFilterState['channel'];
    workflowMutations?: Record<string, RecommendationWorkflowMutation>;
    scenarioInputs?: Partial<ScenarioInputMap>;
  } = {}
) {
  const filters: AnalyticsFilterState = {
    dateWindow: { startDate, endDate, label: 'Test Window' },
    channel: options.channel ?? 'all',
  };
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);
  const view = computeAiInsightsWorkspaceView({
    bundle,
    slice,
    indexed,
    workflowMutations: options.workflowMutations,
    scenarioInputs: options.scenarioInputs,
  });
  return { bundle, slice, view };
}

test('1. Evidence provenance: all executive findings & recommendations carry 6-tier classification, source, window & limitations', () => {
  const { view } = runAiView();
  const validTiers = new Set<string>(CANONICAL_EVIDENCE_CLASSIFICATIONS);

  assert.equal(view.executiveBrief.findings.length, 10, 'Executive brief must cover all 10 required business topics');
  assert.ok(view.executiveBrief.topMajorRecommendations.length <= 5, 'Executive summary must cap recommendations at <= 5');
  assert.ok(view.executiveBrief.topMajorRecommendations.length >= 1);

  for (const f of view.executiveBrief.findings) {
    assert.ok(validTiers.has(f.evidenceClassification), `Invalid tier on ${f.id}: ${f.evidenceClassification}`);
    assert.ok(f.source.trim().length > 0, `Missing source on ${f.id}`);
    assert.ok(f.reportingWindow.includes('2026-08-29') && f.reportingWindow.includes('2026-11-26'));
    assert.ok(f.limitations.trim().length > 0, `Missing limitations on ${f.id}`);
    assert.ok(f.numeratorLabel.trim().length > 0);
    assert.ok(f.denominatorLabel.trim().length > 0);
    assert.ok(['High', 'Medium', 'Low'].includes(f.confidence));
    assert.ok(f.linkedModule.targetModule.length > 0);
  }

  for (const rec of view.recommendations) {
    assert.ok(validTiers.has(rec.evidenceClassification));
    assert.ok(rec.source.trim().length > 0);
    assert.ok(rec.reportingWindow.includes('2026-08-29'));
    assert.ok(rec.limitations.trim().length > 0);
    assert.ok(rec.validationMethod.trim().length > 0);
    assert.ok(rec.numeratorDenominator.trim().length > 0);
  }
});

test('2. Metric consistency: Executive Brief & Scenario baselines strictly match central AnalyticsBundle & Step 7 Operations', () => {
  const { bundle, slice, view } = runAiView();
  const opsView = computeOperationsIntelligenceView(bundle, slice, indexed);

  assert.equal(view.executiveBrief.headlineKpis.activeOrders, bundle.commerce.totalOrders);
  assert.equal(
    view.executiveBrief.headlineKpis.customerReturnRateFormatted,
    bundle.returns.customerInitiatedReturnRate.formatted
  );
  assert.equal(
    view.executiveBrief.headlineKpis.codRtoRateFormatted,
    bundle.returns.rtoRate.formatted
  );
  assert.equal(
    view.executiveBrief.headlineKpis.contributionMarginPctFormatted,
    bundle.contribution.contributionAfterMarketingPct.formatted
  );
  assert.equal(
    view.scenarioLab.baselineContributionAfterMarketing,
    bundle.contribution.contributionAfterMarketing
  );
  assert.equal(
    view.scenarioLab.baselineBlockedInventoryCogs,
    opsView.inventoryRecovery.unitSummary.totalBlockedCogs
  );

  // Check EXEC-02 numerator/denominator matches customer-initiated returns strictly isolated from RTO
  const exec02 = view.executiveBrief.findings.find((f) => f.id === 'EXEC-02');
  assert.ok(exec02);
  assert.equal(exec02.numeratorValue, bundle.returns.customerInitiatedReturnRate.numerator);
  assert.equal(exec02.denominatorValue, bundle.returns.customerInitiatedReturnRate.denominator);
});

test('3. Confidence calculation drops appropriately for small samples, data gaps, and unverified hypotheses', () => {
  assert.equal(computeConfidenceFromSample(0, false, false), 'Low');
  assert.equal(computeConfidenceFromSample(10, false, false), 'Low');
  assert.equal(computeConfidenceFromSample(20, false, false), 'Medium');
  assert.equal(computeConfidenceFromSample(50, false, false), 'High');
  assert.equal(computeConfidenceFromSample(50, true, false), 'Medium');
  // Unverified hypotheses can NEVER receive High confidence
  assert.equal(computeConfidenceFromSample(500, false, true), 'Medium');
  assert.equal(computeConfidenceFromSample(500, true, true), 'Low');
  assert.equal(computeConfidenceFromSample(15, false, true), 'Low');
});

test('4. Strict hypothesis separation across all 6 Root Cause Cases (A–F) with non-causal guardrails', () => {
  const { view } = runAiView();
  assert.equal(view.rootCauses.length, 6, 'Must include all 6 required root cause cases A–F');
  assert.deepEqual(
    view.rootCauses.map((rc) => rc.code),
    ['A', 'B', 'C', 'D', 'E', 'F']
  );

  for (const rc of view.rootCauses) {
    assert.ok(rc.observedEvidence.length >= 2, `${rc.id} must have observed evidence`);
    assert.ok(rc.rootCauseHypotheses.length >= 1, `${rc.id} must list hypotheses`);
    assert.ok(rc.alternativeExplanations.length >= 1, `${rc.id} must list alternative explanations`);
    assert.ok(rc.evidenceGaps.length >= 1, `${rc.id} must disclose evidence gaps`);
    assert.ok(rc.nonCausalGuardrail.trim().length > 20, `${rc.id} must enforce non-causal guardrail`);
    assert.ok(rc.validationMethod.trim().length > 10);
    assert.ok(rc.recommendedNextExperiment.trim().length > 10);
    assert.notEqual(rc.confidence, 'High', `Root-cause hypothesis case ${rc.id} must not claim High certainty`);

    for (const hyp of rc.rootCauseHypotheses) {
      assert.equal(hyp.classification, 'Unverified Hypothesis');
    }
  }

  // Case B (Colour Mismatch): explicitly refuses to blame manufacturing quality without dye-lot evidence
  const caseB = view.rootCauses.find((rc) => rc.code === 'B');
  assert.ok(caseB);
  const caseBText = `${caseB.nonCausalGuardrail} ${caseB.evidenceGaps.join(' ')}`.toLowerCase();
  assert.ok(caseBText.includes('manufacturing') || caseBText.includes('dye-lot'));

  // Case D (Attribution): explicitly separates Missing UTM & Unresolved from Organic
  const caseD = view.rootCauses.find((rc) => rc.code === 'D');
  assert.ok(caseD);
  const caseDText = `${caseD.nonCausalGuardrail} ${caseD.problemStatement}`.toLowerCase();
  assert.ok(caseDText.includes('organic') && caseDText.includes('missing utm'));

  // Case F (CX): explicitly refuses to claim causal return prevention without controlled holdout
  const caseF = view.rootCauses.find((rc) => rc.code === 'F');
  assert.ok(caseF);
  const caseFText = `${caseF.nonCausalGuardrail} ${caseF.validationMethod}`.toLowerCase();
  assert.ok(caseFText.includes('causal') || caseFText.includes('holdout') || caseFText.includes('control'));
});

test('5. Transparent 5-factor recommendation scoring (weights=100%, exact composite sum, all 8 categories & 4 horizons)', () => {
  const weightSum = RECOMMENDATION_SCORING_WEIGHTS.reduce((s, w) => s + w.weightPct, 0);
  assert.equal(weightSum, 100, 'Recommendation scoring weights must sum to exactly 100%');

  const { view } = runAiView();
  const coveredCategories = new Set(view.recommendations.map((r) => r.category));
  const coveredHorizons = new Set(view.recommendations.map((r) => r.horizon));

  for (const cat of CANONICAL_RECOMMENDATION_CATEGORIES) {
    assert.ok(coveredCategories.has(cat), `Missing recommendation category: ${cat}`);
  }
  for (const horizon of CANONICAL_ACTION_HORIZONS) {
    assert.ok(coveredHorizons.has(horizon), `Missing action horizon: ${horizon}`);
  }

  // Verify composite score equals exact rounded weighted sum and array is sorted descending
  for (let i = 0; i < view.recommendations.length; i++) {
    const rec = view.recommendations[i];
    assert.equal(rec.scoringBreakdown.length, RECOMMENDATION_SCORING_WEIGHTS.length);
    const sum = Math.round(
      rec.scoringBreakdown.reduce((acc, f) => acc + f.weightedContribution, 0) * 10
    ) / 10;
    assert.equal(rec.compositePriorityScore, sum, `Score mismatch on ${rec.id}`);
    assert.ok(rec.compositePriorityScore >= 0 && rec.compositePriorityScore <= 100);
    if (i > 0) {
      assert.ok(
        view.recommendations[i - 1].compositePriorityScore >= rec.compositePriorityScore,
        'Recommendations must be sorted descending by compositePriorityScore'
      );
    }
  }

  // Top major recommendations in executive brief strictly capped at <= 5
  assert.ok(view.executiveBrief.topMajorRecommendations.length <= 5);
});

test('6. Recommendation & workspace reproducibility: repeated deterministic runs produce identical scores and ordering', () => {
  const run1 = runAiView();
  const run2 = runAiView();

  assert.deepEqual(
    run1.view.recommendations.map((r) => ({
      id: r.id,
      score: r.compositePriorityScore,
      category: r.category,
      horizon: r.horizon,
    })),
    run2.view.recommendations.map((r) => ({
      id: r.id,
      score: r.compositePriorityScore,
      category: r.category,
      horizon: r.horizon,
    }))
  );
  assert.deepEqual(
    run1.view.executiveBrief.findings.map((f) => ({ id: f.id, value: f.metricValue })),
    run2.view.executiveBrief.findings.map((f) => ({ id: f.id, value: f.metricValue }))
  );
});

test('7. Workflow mutations update recommendation state deterministically without mutating analytics evidence', () => {
  const base = runAiView();
  const targetId = base.view.recommendations[0].id;
  const mutated = runAiView('2026-08-29', '2026-11-26', {
    workflowMutations: {
      [targetId]: {
        workflowStatus: 'Accepted',
        assignedOwner: 'Aditya Menon (CEO)',
        managementNote: 'Approved for Q4 sprint.',
        actionCreated: true,
        actionCompleted: false,
        updatedAt: '2026-11-26',
      },
    },
  });

  const updatedRec = mutated.view.recommendations.find((r) => r.id === targetId);
  assert.ok(updatedRec);
  assert.equal(updatedRec.workflowStatus, 'Accepted');
  assert.equal(updatedRec.assignedOwner, 'Aditya Menon (CEO)');
  assert.equal(updatedRec.managementNote, 'Approved for Q4 sprint.');
  assert.equal(updatedRec.actionCreated, true);
  assert.equal(updatedRec.compositePriorityScore, base.view.recommendations[0].compositePriorityScore);
});

test('8. Missing evidence & empty date-range resilience: zero NaN or Infinity values anywhere', () => {
  const { view } = runAiView('2025-01-01', '2025-01-31');

  assert.equal(view.executiveBrief.isEmptyWindow, true);
  assert.equal(view.executiveBrief.headlineKpis.activeOrders, 0);

  const serialized = JSON.stringify(view);
  assert.ok(!serialized.includes('NaN'), 'Serialized view must never contain NaN');
  assert.ok(!serialized.includes('Infinity'), 'Serialized view must never contain Infinity');

  for (const sc of view.scenarioLab.scenarios) {
    assert.ok(Number.isFinite(sc.modelledContributionImpactRupees));
    assert.ok(Number.isFinite(sc.modelledWorkingCapitalReleaseRupees));
  }
});

test('9. Scenario assumptions & monotonic sensitivity across Scenarios A–G', () => {
  const zeroInputs: ScenarioInputMap = {
    commuterFitReductionPct: 0,
    myntraReturnReductionPct: 0,
    colourMismatchReductionPct: 0,
    cxAvoidableReturnReductionPct: 0,
    reverseTransitDaysSaved: 0,
    gradeBImpairmentImprovementPts: 0,
    marketingReallocationSharePct: 0,
  };
  const highInputs: ScenarioInputMap = {
    commuterFitReductionPct: 50,
    myntraReturnReductionPct: 40,
    colourMismatchReductionPct: 50,
    cxAvoidableReturnReductionPct: 30,
    reverseTransitDaysSaved: 4,
    gradeBImpairmentImprovementPts: 16,
    marketingReallocationSharePct: 30,
  };

  const zeroRun = runAiView('2026-08-29', '2026-11-26', { scenarioInputs: zeroInputs });
  const defaultRun = runAiView('2026-08-29', '2026-11-26', { scenarioInputs: DEFAULT_SCENARIO_INPUTS });
  const highRun = runAiView('2026-08-29', '2026-11-26', { scenarioInputs: highInputs });

  assert.equal(defaultRun.view.scenarioLab.scenarios.length, 7, 'Must implement all 7 scenarios A–G');
  assert.deepEqual(
    defaultRun.view.scenarioLab.scenarios.map((s) => s.code),
    ['A', 'B', 'C', 'D', 'E', 'F', 'G']
  );

  // At zero assumptions, all modelled deltas must be exactly 0
  assert.equal(zeroRun.view.scenarioLab.combinedIllustrativeContributionDelta, 0);
  assert.equal(zeroRun.view.scenarioLab.combinedWorkingCapitalLiquidityRelease, 0);

  // Higher assumptions must produce >= impact than default, and default >= zero
  assert.ok(
    highRun.view.scenarioLab.combinedIllustrativeContributionDelta >=
      defaultRun.view.scenarioLab.combinedIllustrativeContributionDelta
  );
  assert.ok(
    defaultRun.view.scenarioLab.combinedIllustrativeContributionDelta > 0
  );
  assert.ok(
    highRun.view.scenarioLab.combinedWorkingCapitalLiquidityRelease >=
      defaultRun.view.scenarioLab.combinedWorkingCapitalLiquidityRelease
  );
  assert.ok(
    defaultRun.view.scenarioLab.combinedWorkingCapitalLiquidityRelease > 0
  );

  for (const sc of defaultRun.view.scenarioLab.scenarios) {
    assert.equal(sc.isIllustrativeSyntheticScenario, true);
    assert.equal(sc.evidenceClassification, 'Modelled Financial Assumption');
    assert.ok(sc.governedAssumptionIds.length >= 1);
    assert.ok(sc.doubleCountingGuardrail.trim().length > 15);
  }
});

test('10. Financial double-counting protection & AnalyticsBundle immutability under Scenario Lab', () => {
  const filters: AnalyticsFilterState = {
    dateWindow: { startDate: '2026-08-29', endDate: '2026-11-26', label: '90D' },
    channel: 'all',
  };
  const bundle = repo.getAnalyticsBundle(filters);
  const slice = repo.getFilteredSlice(filters);
  const beforeSnapshot = JSON.stringify({
    contrib: bundle.contribution.contributionAfterMarketing,
    refunds: bundle.contribution.refunds,
    writeDown: bundle.contribution.returnedInventoryWriteDown,
  });

  const lab = computeScenarioOutputs(bundle, slice, indexed, {
    commuterFitReductionPct: 60,
    reverseTransitDaysSaved: 5,
    gradeBImpairmentImprovementPts: 20,
  });

  // Bundle must remain completely unmutated
  const afterSnapshot = JSON.stringify({
    contrib: bundle.contribution.contributionAfterMarketing,
    refunds: bundle.contribution.refunds,
    writeDown: bundle.contribution.returnedInventoryWriteDown,
  });
  assert.equal(beforeSnapshot, afterSnapshot, 'Scenario simulation must NEVER mutate AnalyticsBundle');

  // Scenario E (Reverse logistics turnaround) unlocks working capital ONLY, strictly ₹0 P&L profit double-count
  const scenE = lab.scenarios.find((s) => s.code === 'E');
  assert.ok(scenE);
  assert.equal(scenE.modelledContributionImpactRupees, 0, 'Scenario E must never double-count working capital as P&L profit');
  assert.ok(scenE.modelledWorkingCapitalReleaseRupees > 0);

  // Combined working capital liquidity must equal Scenario E's release and not be added to combined P&L delta
  assert.equal(lab.combinedWorkingCapitalLiquidityRelease, scenE.modelledWorkingCapitalReleaseRupees);
  const sumPnlScenarios = lab.scenarios
    .filter((s) => s.code !== 'E')
    .reduce((acc, s) => acc + s.modelledContributionImpactRupees, 0);
  assert.equal(lab.combinedIllustrativeContributionDelta, sumPnlScenarios);
});

test('11. Decision status transitions cover all 8 canonical statuses & enforce valid lifecycle rules', () => {
  assert.equal(CANONICAL_DECISION_STATUSES.length, 8);
  const expected: DecisionStatus[] = [
    'Proposed',
    'Under Review',
    'Approved',
    'In Progress',
    'Blocked',
    'Completed',
    'Rejected',
    'Deferred',
  ];
  assert.deepEqual([...CANONICAL_DECISION_STATUSES], expected);

  // Valid transitions
  assert.equal(isValidDecisionStatusTransition('Proposed', 'Under Review'), true);
  assert.equal(isValidDecisionStatusTransition('Under Review', 'Approved'), true);
  assert.equal(isValidDecisionStatusTransition('Approved', 'In Progress'), true);
  assert.equal(isValidDecisionStatusTransition('In Progress', 'Completed'), true);
  assert.equal(isValidDecisionStatusTransition('In Progress', 'Blocked'), true);
  assert.equal(isValidDecisionStatusTransition('Blocked', 'In Progress'), true);
  assert.equal(isValidDecisionStatusTransition('Deferred', 'Approved'), true);

  // Invalid transitions
  assert.equal(isValidDecisionStatusTransition('Proposed', 'Completed'), false);
  assert.equal(isValidDecisionStatusTransition('Completed', 'Proposed'), false);
  assert.equal(isValidDecisionStatusTransition('Rejected', 'Completed'), false);

  const { view } = runAiView();
  const created = createDecisionFromRecommendation(view.recommendations[0], 4, {
    initialStatus: 'Proposed',
  });
  // Attempting invalid Proposed -> Completed must leave decision unchanged
  const invalidAttempt = transitionDecisionStatus(created, 'Completed');
  assert.equal(invalidAttempt.status, 'Proposed');

  // Valid Proposed -> Approved -> In Progress -> Completed
  const approved = transitionDecisionStatus(created, 'Approved');
  const inProgress = transitionDecisionStatus(approved, 'In Progress');
  const completed = transitionDecisionStatus(inProgress, 'Completed');
  assert.equal(completed.status, 'Completed');
});

test('12. Strict separation between acceptance/completion and measured post-action impact', () => {
  const { view } = runAiView();
  const seeds = buildSeedDecisions(view.recommendations);
  const completedSeed = seeds.find((d) => d.status === 'Completed');
  assert.ok(completedSeed, 'Seed decisions should include a Completed action awaiting post-action measurement');
  assert.equal(completedSeed.validationStatus, 'Awaiting Post-Action Measurement');
  assert.equal(completedSeed.evidenceClassification, 'Recommended Action');
  assert.equal(completedSeed.actualMeasuredOutcome, null);

  // Blank measurement must NOT promote decision to Verified
  const rejectedEmptyMeasure = recordMeasuredOutcome(completedSeed, {
    actualMeasuredOutcome: '   ',
    measuredOutcomeEvidenceNote: 'No data yet',
    outcomeDirection: 'positive',
  });
  assert.equal(rejectedEmptyMeasure.validationStatus, 'Awaiting Post-Action Measurement');
  assert.equal(rejectedEmptyMeasure.evidenceClassification, 'Recommended Action');

  // Recording explicit outcome + evidence note promotes validationStatus and classification
  const verified = recordMeasuredOutcome(completedSeed, {
    actualMeasuredOutcome: 'Commuter 28L QC backlog reduced from 6.2d to 2.8d over 30-day cohort',
    measuredOutcomeEvidenceNote: 'Verified against Mumbai warehouse QC timestamp audit (n=84 units).',
    outcomeDirection: 'positive',
    measuredAt: '2026-12-28',
  });
  assert.equal(verified.validationStatus, 'Verified Positive Impact');
  assert.equal(verified.evidenceClassification, 'Measured Post-Action Outcome');

  const summary = computeDecisionImpact([
    ...seeds.filter((d) => d.decisionId !== completedSeed.decisionId),
    verified,
  ]);
  assert.equal(summary.verifiedPositiveImpactCount, 1);
  assert.equal(summary.completedAwaitingMeasurementCount, 0);
});

test('13. Date-range filtering reactivity: 90D vs 30D windows recalculate all 6 tabs consistently', () => {
  const full90 = runAiView('2026-08-29', '2026-11-26');
  const last30 = runAiView('2026-10-28', '2026-11-26');

  assert.equal(full90.view.reportingWindow, '2026-08-29 → 2026-11-26');
  assert.equal(last30.view.reportingWindow, '2026-10-28 → 2026-11-26');
  assert.ok(
    full90.view.executiveBrief.headlineKpis.activeOrders >
      last30.view.executiveBrief.headlineKpis.activeOrders
  );
  assert.ok(
    full90.view.scenarioLab.combinedIllustrativeContributionDelta >=
      last30.view.scenarioLab.combinedIllustrativeContributionDelta
  );
  for (const rc of last30.view.rootCauses) {
    assert.equal(rc.reportingWindow, '2026-10-28 → 2026-11-26');
  }
});

test('14. Cross-functional opportunity chains & cross-module handoffs cover connected modules without inventing missing links', () => {
  const { view } = runAiView();
  assert.ok(view.opportunities.length >= 4, 'Must include at least 4 cross-functional opportunity chains');

  const handoffTargets = new Set<string>();
  for (const f of view.executiveBrief.findings) {
    handoffTargets.add(f.linkedModule.targetModule);
  }
  for (const opp of view.opportunities) {
    assert.ok(opp.steps.length >= 3, `Opportunity ${opp.id} should trace multi-department chain`);
    assert.ok(opp.affectedDepartments.length >= 2);
    assert.ok(opp.missingRelationshipNote.trim().length > 10, `Opportunity ${opp.id} must disclose missing links honestly`);
    handoffTargets.add(opp.primaryHandoff.targetModule);
    for (const step of opp.steps) {
      handoffTargets.add(step.targetModule.targetModule);
    }
  }

  for (const expectedMod of [
    'executive-overview',
    'return-intelligence',
    'marketing-profitability',
    'product-content-audit',
    'customer-save-centre',
    'operations-reverse-logistics',
    'settings-governance',
  ]) {
    assert.ok(handoffTargets.has(expectedMod), `Expected cross-module handoff target: ${expectedMod}`);
  }
});

test('15. Deterministic fallback synthesis works cleanly when live Gemini AI service is unavailable', () => {
  const { view } = runAiView();
  const fallback = buildAiDeterministicFallbackSummary(view.executiveBrief, view.recommendations);

  assert.equal(fallback.mode, 'deterministic-fallback');
  assert.equal(fallback.model, null);
  assert.ok(fallback.label.toLowerCase().includes('deterministic'));
  assert.ok(fallback.executiveSummary.includes('2026-08-29'));
  assert.ok(fallback.hypothesisCaution.toLowerCase().includes('unverified hypotheses'));
  assert.ok(fallback.recommendedManagementDecision.length > 20);
});
