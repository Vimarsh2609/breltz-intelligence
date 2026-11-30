import {
  DISCOVERY_CALL_REFERENCE_FACTS,
  type EntityKey,
} from '../data';
import type { ModuleId } from '../types/platform';
import { formatInrCompact, formatInrExact, safePercent, safeRatio } from './metrics.calculations';
import { FINANCIAL_ASSUMPTIONS_REGISTRY } from './metrics.definitions';
import type { FilteredAnalyticsSlice, IndexedDataset } from './metrics.filters';
import type {
  AnalyticsBundle,
  ConfidenceLevel,
} from './metrics.types';
import {
  computeCustomerSaveCentreView,
  type CustomerSaveCentreView,
} from './customerSave';
import {
  computeOperationsIntelligenceView,
  type OperationsIntelligenceView,
} from './operationsIntelligence';

// ============================================================================
// SECTION 10 — EVIDENCE & CONFIDENCE GOVERNANCE TYPES
// ============================================================================

export type EvidenceClassification =
  | 'Discovery Transcript Fact'
  | 'Directly Counted Synthetic Observation'
  | 'Unverified Hypothesis'
  | 'Modelled Financial Assumption'
  | 'Recommended Action'
  | 'Measured Post-Action Outcome';

export const CANONICAL_EVIDENCE_CLASSIFICATIONS: readonly EvidenceClassification[] = [
  'Discovery Transcript Fact',
  'Directly Counted Synthetic Observation',
  'Unverified Hypothesis',
  'Modelled Financial Assumption',
  'Recommended Action',
  'Measured Post-Action Outcome',
] as const;

export type ExecutiveImpactCategory =
  | 'Most Important Business Finding'
  | 'Top Return Driver'
  | 'Marketing Profitability'
  | 'Product & Content Inconsistency'
  | 'Customer Experience Risk'
  | 'Reverse Logistics Bottleneck'
  | 'Inventory Recovery Opportunity'
  | 'Contribution Margin Opportunity'
  | 'Unresolved Data Quality'
  | 'Management Approval Required';

export type RecommendationCategory =
  | 'Revenue Growth'
  | 'Return Reduction'
  | 'Marketing Efficiency'
  | 'Product & Content Accuracy'
  | 'Customer Experience'
  | 'Operations Efficiency'
  | 'Inventory Recovery'
  | 'Data Quality & Governance';

export const CANONICAL_RECOMMENDATION_CATEGORIES: readonly RecommendationCategory[] = [
  'Revenue Growth',
  'Return Reduction',
  'Marketing Efficiency',
  'Product & Content Accuracy',
  'Customer Experience',
  'Operations Efficiency',
  'Inventory Recovery',
  'Data Quality & Governance',
] as const;

export type ActionHorizon =
  | 'Immediate Corrective Action'
  | 'Short-Term Experiment'
  | 'Medium-Term Improvement'
  | 'Long-Term Strategic Initiative';

export const CANONICAL_ACTION_HORIZONS: readonly ActionHorizon[] = [
  'Immediate Corrective Action',
  'Short-Term Experiment',
  'Medium-Term Improvement',
  'Long-Term Strategic Initiative',
] as const;

export type ImplementationEffort = 'Low' | 'Medium' | 'High';

export type DecisionStatus =
  | 'Proposed'
  | 'Under Review'
  | 'Approved'
  | 'In Progress'
  | 'Blocked'
  | 'Completed'
  | 'Rejected'
  | 'Deferred';

export const CANONICAL_DECISION_STATUSES: readonly DecisionStatus[] = [
  'Proposed',
  'Under Review',
  'Approved',
  'In Progress',
  'Blocked',
  'Completed',
  'Rejected',
  'Deferred',
] as const;

export type OutcomeValidationStatus =
  | 'Not Yet Measured'
  | 'Awaiting Post-Action Measurement'
  | 'Measurement In Progress'
  | 'Verified Positive Impact'
  | 'Verified Neutral / Negative Impact';

export const RECOMMENDATION_OWNERS: readonly string[] = [
  'Aditya Menon (CEO)',
  'Sneha Kulkarni (Growth & Marketing)',
  'Farhan Qureshi (Operations & Supply Chain)',
  'Pooja Iyer (Customer Experience)',
  'Rohan Verma (Product & Merchandising)',
  'Ananya Rao (Warehouse QC)',
  'Meera Nair (Data & Analytics Governance)',
] as const;

export interface EvidenceRecordRef {
  entityKey: EntityKey;
  recordId: string;
  label: string;
}

export interface ModuleHandoffTarget {
  targetModule: ModuleId;
  label: string;
  description: string;
  context: {
    label: string;
    channel?: string;
    platform?: string;
    campaignId?: string;
    creativeId?: string;
    productName?: string;
    colour?: string;
    reason?: string;
    returnId?: string;
    ticketId?: string;
  };
}

// ============================================================================
// TAB 1 — EXECUTIVE INTELLIGENCE BRIEF
// ============================================================================

export interface ExecutiveIntelligenceFinding {
  id: string;
  title: string;
  impactCategory: ExecutiveImpactCategory;
  supportingEvidence: string;
  metricName: string;
  metricValue: string;
  numeratorLabel: string;
  numeratorValue: number | null;
  denominatorLabel: string;
  denominatorValue: number | null;
  reportingWindow: string;
  source: string;
  confidence: ConfidenceLevel;
  evidenceClassification: EvidenceClassification;
  limitations: string;
  recommendedAction: string;
  responsibleTeam: string;
  linkedModule: ModuleHandoffTarget;
  evidenceRecords: EvidenceRecordRef[];
}

export interface ExecutiveIntelligenceBriefView {
  reportingWindow: string;
  isEmptyWindow: boolean;
  headlineKpis: {
    activeOrders: number;
    customerReturnRateFormatted: string;
    codRtoRateFormatted: string;
    contributionAfterMarketingFormatted: string;
    contributionMarginPctFormatted: string;
    returnCostLeakageFormatted: string;
    blockedInventoryCogsFormatted: string;
    dataQualityWarningCount: number;
  };
  findings: ExecutiveIntelligenceFinding[];
  /** Hard cap: strictly at most 5 major recommendations in executive summary */
  topMajorRecommendations: RecommendationItem[];
  decisionsAwaitingApprovalCount: number;
}

// ============================================================================
// TAB 2 — ROOT CAUSE INVESTIGATION
// ============================================================================

export type RootCauseCaseKey =
  | 'RC-A-COMMUTER-FIT'
  | 'RC-B-COLOUR-MISMATCH'
  | 'RC-C-MYNTRA-CONTENT'
  | 'RC-D-ATTRIBUTION-PROFIT'
  | 'RC-E-LOGISTICS-BLOCKAGE'
  | 'RC-F-CX-AVOIDABLE-RETURNS';

export interface RootCauseEvidenceItem {
  id: string;
  statement: string;
  metricValue: string;
  numeratorDenominator: string;
  classification: EvidenceClassification;
  source: string;
}

export interface RootCauseInvestigationCase {
  id: RootCauseCaseKey;
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  title: string;
  problemStatement: string;
  reportingWindow: string;
  source: string;
  observedEvidence: RootCauseEvidenceItem[];
  supportingRecords: EvidenceRecordRef[];
  rootCauseHypotheses: {
    id: string;
    hypothesis: string;
    classification: 'Unverified Hypothesis';
    strengthNote: string;
  }[];
  alternativeExplanations: string[];
  evidenceGaps: string[];
  nonCausalGuardrail: string;
  confidence: ConfidenceLevel;
  limitations: string;
  validationMethod: string;
  recommendedNextExperiment: string;
  linkedModules: ModuleHandoffTarget[];
}

// ============================================================================
// TAB 3 — AI RECOMMENDATION CENTRE (WEIGHTED SCORING)
// ============================================================================

export interface ScoringFactorWeight {
  id:
    | 'financialExposure'
    | 'evidenceStrength'
    | 'strategicImportance'
    | 'urgencyVelocity'
    | 'implementationFeasibility';
  label: string;
  weightPct: number; // Strictly sums to 100
  description: string;
}

export const RECOMMENDATION_SCORING_WEIGHTS: readonly ScoringFactorWeight[] = [
  {
    id: 'financialExposure',
    label: 'Financial & Margin Exposure',
    weightPct: 30,
    description: 'Measurable refund, reverse-logistics, write-down, ad-spend, or blocked-COGS exposure in the active window.',
  },
  {
    id: 'evidenceStrength',
    label: 'Evidence Strength & Confidence',
    weightPct: 25,
    description: 'Sample size sufficiency, direct synthetic record counts, and alignment with discovery facts.',
  },
  {
    id: 'strategicImportance',
    label: 'Strategic Importance',
    weightPct: 20,
    description: 'Alignment with Breltz core goals: website return rate <12%, Commuter 28L recovery, and profitable growth.',
  },
  {
    id: 'urgencyVelocity',
    label: 'Urgency & Velocity Risk',
    weightPct: 15,
    description: 'Rate of ongoing capital leakage, stock-out overlap, or unresolved operational backlog.',
  },
  {
    id: 'implementationFeasibility',
    label: 'Implementation Feasibility',
    weightPct: 10,
    description: 'Inverse implementation effort (Low effort = 90, Medium = 65, High = 40) for speed to validation.',
  },
] as const;

export interface ScoringFactorBreakdown {
  factorId: ScoringFactorWeight['id'];
  label: string;
  weightPct: number;
  rawScore: number; // 0..100
  weightedContribution: number; // rawScore * weightPct / 100
  rationale: string;
}

export type RecommendationWorkflowDecision = 'Pending Review' | 'Accepted' | 'Rejected' | 'Deferred';

export interface RecommendationWorkflowMutation {
  workflowStatus: RecommendationWorkflowDecision;
  assignedOwner?: string;
  managementNote?: string;
  actionCreated?: boolean;
  actionCompleted?: boolean;
  updatedAt: string;
}

export interface RecommendationItem {
  id: string;
  title: string;
  category: RecommendationCategory;
  horizon: ActionHorizon;
  problemAddressed: string;
  evidence: string;
  evidenceClassification: EvidenceClassification;
  source: string;
  reportingWindow: string;
  metricName: string;
  numeratorDenominator: string;
  expectedBusinessBenefit: string;
  affectedEntitiesSummary: string;
  financialExposureRupees: number | null;
  financialExposureLabel: string;
  confidence: ConfidenceLevel;
  strategicImportance: 'Critical' | 'High' | 'Medium';
  implementationEffort: ImplementationEffort;
  urgency: 'Immediate' | 'High' | 'Standard';
  recommendedOwner: string;
  successMetric: string;
  baselineValueFormatted: string;
  targetValueFormatted: string;
  measurementPeriod: string;
  validationMethod: string;
  limitations: string;
  scoringBreakdown: ScoringFactorBreakdown[];
  compositePriorityScore: number; // Exact sum of weightedContribution rounded to 1 decimal
  evidenceRecords: EvidenceRecordRef[];
  linkedModules: ModuleHandoffTarget[];
  // Prototype local workflow state
  workflowStatus: RecommendationWorkflowDecision;
  assignedOwner: string;
  managementNote: string;
  actionCreated: boolean;
  actionCompleted: boolean;
}

// ============================================================================
// TAB 4 — CROSS-FUNCTIONAL OPPORTUNITY EXPLORER
// ============================================================================

export interface OpportunityChainStep {
  stepNumber: number;
  department: string;
  stageLabel: string;
  observedSignal: string;
  metricValue: string;
  classification: EvidenceClassification;
  targetModule: ModuleHandoffTarget;
  recordRef: EvidenceRecordRef | null;
}

export interface CrossFunctionalOpportunity {
  id: string;
  title: string;
  summary: string;
  reportingWindow: string;
  originatingEvidence: string;
  connectedEntityCount: number;
  missingRelationshipNote: string;
  affectedDepartments: string[];
  relatedKpis: { label: string; value: string }[];
  operationalConsequences: string;
  financialImplications: string;
  recommendedIntervention: string;
  confidence: ConfidenceLevel;
  steps: OpportunityChainStep[];
  evidenceRecords: EvidenceRecordRef[];
  primaryHandoff: ModuleHandoffTarget;
}

// ============================================================================
// TAB 5 — SCENARIO & SENSITIVITY LAB
// ============================================================================

export type ScenarioId =
  | 'SCEN-A-COMMUTER-SPEC'
  | 'SCEN-B-MYNTRA-LISTING'
  | 'SCEN-C-COLOUR-PHOTO'
  | 'SCEN-D-CX-INTERVENTION'
  | 'SCEN-E-REVERSE-TURNAROUND'
  | 'SCEN-F-GRADE-B-RECOVERY'
  | 'SCEN-G-MARKETING-REALLOC';

export interface ScenarioControlSpec {
  key: string;
  label: string;
  unit: string;
  min: number;
  max: number;
  step: number;
  defaultValue: number;
  helperText: string;
}

export interface ScenarioInputMap {
  commuterFitReductionPct: number; // 0..60 (% reduction in Commuter 28L laptop-fit returns)
  myntraReturnReductionPct: number; // 0..45 (% reduction in Myntra size/appearance returns)
  colourMismatchReductionPct: number; // 0..55 (% reduction in Dusty Rose & Sage Green colour returns)
  cxAvoidableReturnReductionPct: number; // 0..35 (% illustrative reduction in pre-return friction returns)
  reverseTransitDaysSaved: number; // 0..5 (days shaved off reverse transit + QC dock turnaround)
  gradeBImpairmentImprovementPts: number; // 0..20 (reduction in Grade B COGS impairment % from 40% baseline)
  marketingReallocationSharePct: number; // 0..35 (% of below-threshold spend reallocated to top retained-ROAS campaigns)
}

export const DEFAULT_SCENARIO_INPUTS: ScenarioInputMap = {
  commuterFitReductionPct: 30,
  myntraReturnReductionPct: 20,
  colourMismatchReductionPct: 25,
  cxAvoidableReturnReductionPct: 15,
  reverseTransitDaysSaved: 2,
  gradeBImpairmentImprovementPts: 10,
  marketingReallocationSharePct: 15,
};

export interface ScenarioOutputItem {
  id: ScenarioId;
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  title: string;
  isIllustrativeSyntheticScenario: true;
  evidenceClassification: 'Modelled Financial Assumption';
  reportingWindow: string;
  control: ScenarioControlSpec;
  currentAssumptionValue: number;
  baselineMetricLabel: string;
  baselineMetricValue: string;
  projectedMetricValue: string;
  expectedMetricChangeLabel: string;
  /** P&L contribution delta (zero double-counting; never nets memo recovery twice) */
  modelledContributionImpactRupees: number;
  /** Separate working-capital liquidity release (never added into P&L contribution delta) */
  modelledWorkingCapitalReleaseRupees: number;
  modelledFinancialImpactSummary: string;
  doubleCountingGuardrail: string;
  governedAssumptionIds: string[];
  confidence: ConfidenceLevel;
  limitations: string;
  requiredValidation: string;
  linkedModule: ModuleHandoffTarget;
}

export interface ScenarioLabView {
  reportingWindow: string;
  isIllustrativeDisclaimer: string;
  baselineContributionAfterMarketing: number;
  baselineContributionPct: number | null;
  baselineBlockedInventoryCogs: number;
  scenarios: ScenarioOutputItem[];
  /** Sum of P&L scenarios noting overlap caution; never claims actual cash savings */
  combinedIllustrativeContributionDelta: number;
  combinedWorkingCapitalLiquidityRelease: number;
  overlapWarningNote: string;
}

// ============================================================================
// TAB 6 — DECISION & IMPACT TRACKER
// ============================================================================

export interface DecisionRecord {
  decisionId: string;
  recommendationId: string;
  recommendationTitle: string;
  category: RecommendationCategory;
  evidenceSummary: string;
  approvingStakeholder: string;
  responsibleOwner: string;
  dateAccepted: string | null;
  targetCompletionDate: string;
  status: DecisionStatus;
  successMetric: string;
  baselineValue: string;
  targetValue: string;
  actualMeasuredOutcome: string | null;
  measuredOutcomeEvidenceNote: string | null;
  measuredAt: string | null;
  validationStatus: OutcomeValidationStatus;
  evidenceClassification: 'Recommended Action' | 'Measured Post-Action Outcome';
  notes: string;
  linkedModule: ModuleHandoffTarget;
}

export interface DecisionImpactSummary {
  totalDecisions: number;
  proposedOrReviewCount: number;
  approvedOrActiveCount: number;
  completedCount: number;
  completedAwaitingMeasurementCount: number;
  verifiedPositiveImpactCount: number;
  verifiedNeutralOrNegativeCount: number;
  rejectedOrDeferredCount: number;
  decisions: DecisionRecord[];
}

// ============================================================================
// HYBRID AI LAYER — DETERMINISTIC FALLBACK SYNTHESIS
// ============================================================================

export interface StructuredAiSynthesis {
  mode: 'gemini-server' | 'deterministic-fallback';
  model: string | null;
  label: string;
  generatedAt: string;
  executiveSummary: string;
  keyRiskHighlight: string;
  hypothesisCaution: string;
  recommendedManagementDecision: string;
}

export interface AiInsightsWorkspaceView {
  reportingWindow: string;
  executiveBrief: ExecutiveIntelligenceBriefView;
  rootCauses: RootCauseInvestigationCase[];
  recommendations: RecommendationItem[];
  opportunities: CrossFunctionalOpportunity[];
  scenarioLab: ScenarioLabView;
  decisionTracker: DecisionImpactSummary;
  deterministicFallbackSynthesis: StructuredAiSynthesis;
}

export interface AiModuleSupportViews {
  operationsView: OperationsIntelligenceView;
  customerSaveView: CustomerSaveCentreView;
}

// ============================================================================
// PURE HELPER UTILITIES
// ============================================================================

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function round1(val: number): number {
  return Math.round(val * 10) / 10;
}

export function computeConfidenceFromSample(
  sampleSize: number,
  hasDataGap = false,
  isHypothesis = false
): ConfidenceLevel {
  if (sampleSize <= 0) return 'Low';
  if (isHypothesis) {
    return sampleSize >= 25 && !hasDataGap ? 'Medium' : 'Low';
  }
  if (sampleSize >= 40 && !hasDataGap) return 'High';
  if (sampleSize >= 15) return 'Medium';
  return 'Low';
}

function effortToFeasibilityScore(effort: ImplementationEffort): number {
  if (effort === 'Low') return 90;
  if (effort === 'Medium') return 65;
  return 40;
}

function scoreRecommendationFactors(params: {
  financialExposureRupees: number | null;
  confidence: ConfidenceLevel;
  strategicImportance: 'Critical' | 'High' | 'Medium';
  urgency: 'Immediate' | 'High' | 'Standard';
  implementationEffort: ImplementationEffort;
  financialRationale: string;
  evidenceRationale: string;
  strategicRationale: string;
  urgencyRationale: string;
}): { scoringBreakdown: ScoringFactorBreakdown[]; compositePriorityScore: number } {
  const finRaw =
    params.financialExposureRupees === null
      ? 45
      : params.financialExposureRupees >= 250000
        ? 95
        : params.financialExposureRupees >= 100000
          ? 82
          : params.financialExposureRupees >= 40000
            ? 68
            : params.financialExposureRupees > 0
              ? 52
              : 25;

  const evRaw =
    params.confidence === 'High' ? 90 : params.confidence === 'Medium' ? 68 : 42;
  const stratRaw =
    params.strategicImportance === 'Critical'
      ? 95
      : params.strategicImportance === 'High'
        ? 78
        : 58;
  const urgRaw =
    params.urgency === 'Immediate' ? 92 : params.urgency === 'High' ? 74 : 52;
  const feasRaw = effortToFeasibilityScore(params.implementationEffort);

  const rawMap: Record<ScoringFactorWeight['id'], { score: number; rationale: string }> = {
    financialExposure: { score: finRaw, rationale: params.financialRationale },
    evidenceStrength: { score: evRaw, rationale: params.evidenceRationale },
    strategicImportance: { score: stratRaw, rationale: params.strategicRationale },
    urgencyVelocity: { score: urgRaw, rationale: params.urgencyRationale },
    implementationFeasibility: {
      score: feasRaw,
      rationale: `${params.implementationEffort} implementation effort (${feasRaw}/100 feasibility score).`,
    },
  };

  const scoringBreakdown: ScoringFactorBreakdown[] = RECOMMENDATION_SCORING_WEIGHTS.map((w) => {
    const item = rawMap[w.id];
    const weightedContribution = round1((item.score * w.weightPct) / 100);
    return {
      factorId: w.id,
      label: w.label,
      weightPct: w.weightPct,
      rawScore: item.score,
      weightedContribution,
      rationale: item.rationale,
    };
  });

  const compositePriorityScore = round1(
    scoringBreakdown.reduce((sum, s) => sum + s.weightedContribution, 0)
  );

  return { scoringBreakdown, compositePriorityScore };
}

function getSupportViews(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  provided?: Partial<AiModuleSupportViews>
): AiModuleSupportViews {
  return {
    operationsView:
      provided?.operationsView ?? computeOperationsIntelligenceView(bundle, slice, indexed),
    customerSaveView:
      provided?.customerSaveView ?? computeCustomerSaveCentreView(bundle, slice, indexed),
  };
}

function collectCommuterMetrics(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
) {
  const commuterProductRow =
    bundle.products.byProductName.find((p) =>
      p.productName.toLowerCase().includes('commuter 28l')
    ) ?? null;

  const commuterCustReturns = slice.returns.filter((r) => {
    if (r.returnType !== 'Customer-Initiated Return') return false;
    const li = indexed.lineItemById.get(r.lineItemId);
    const prod = li ? indexed.productById.get(li.productId) : null;
    return Boolean(prod && prod.productName.toLowerCase().includes('commuter 28l'));
  });

  const commuterLaptopFitReturns = commuterCustReturns.filter(
    (r) => r.returnReasonCategory === 'Laptop Fit Issue'
  );
  const commuterFitRefunds = commuterLaptopFitReturns.reduce((s, r) => s + r.refundAmount, 0);
  const commuterFitRevCost = commuterLaptopFitReturns.reduce(
    (s, r) => s + (indexed.reverseLogisticsByReturnId.get(r.returnId)?.totalReverseCost ?? 0),
    0
  );

  const flagged16Creatives = bundle.products.commuter28LAudit.flaggedCreatives;
  const flagged16Orders = flagged16Creatives.reduce((s, c) => s + c.attributedOrders, 0);
  const flagged16FitReturns = flagged16Creatives.reduce((s, c) => s + c.laptopFitReturns, 0);

  return {
    commuterProductRow,
    commuterCustReturns,
    commuterLaptopFitReturns,
    commuterFitRefunds,
    commuterFitRevCost,
    flagged16Creatives,
    flagged16Orders,
    flagged16FitReturns,
  };
}

function collectColourMetrics(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
) {
  const targetColours = new Set(['dusty rose', 'sage green']);
  const colourRows = bundle.products.byColour.filter((c) =>
    targetColours.has(c.colour.toLowerCase())
  );
  const dustyRoseRow =
    bundle.products.byColour.find((c) => c.colour.toLowerCase() === 'dusty rose') ?? null;
  const sageGreenRow =
    bundle.products.byColour.find((c) => c.colour.toLowerCase() === 'sage green') ?? null;

  const colourReturns = slice.returns.filter((r) => {
    if (r.returnType !== 'Customer-Initiated Return') return false;
    const li = indexed.lineItemById.get(r.lineItemId);
    const prod = li ? indexed.productById.get(li.productId) : null;
    return Boolean(prod && targetColours.has(prod.colour.toLowerCase()));
  });

  const colourMismatchReturns = colourReturns.filter(
    (r) => r.returnReasonCategory === 'Colour Mismatch'
  );
  const colourMismatchRefunds = colourMismatchReturns.reduce((s, r) => s + r.refundAmount, 0);
  const colourMismatchRevCost = colourMismatchReturns.reduce(
    (s, r) => s + (indexed.reverseLogisticsByReturnId.get(r.returnId)?.totalReverseCost ?? 0),
    0
  );

  // Check QC Grade A vs structural defects among colour-mismatch returns to avoid blaming manufacturing
  const colourQcInspections = colourMismatchReturns
    .map((r) => indexed.qcByReturnId.get(r.returnId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q));
  const colourStructuralDefects = colourQcInspections.filter(
    (q) =>
      q.damageCategory === 'Zipper / Strap Defect' || q.damageCategory === 'Fabric Tear / Stain'
  ).length;

  return {
    colourRows,
    dustyRoseRow,
    sageGreenRow,
    colourReturns,
    colourMismatchReturns,
    colourMismatchRefunds,
    colourMismatchRevCost,
    colourQcInspections,
    colourStructuralDefects,
  };
}

function collectMyntraMetrics(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
) {
  const myntraChannel = bundle.channels.find((c) => c.channel === 'Myntra') ?? null;
  const websiteChannel = bundle.channels.find((c) => c.channel === 'Website') ?? null;
  const amazonChannel = bundle.channels.find((c) => c.channel === 'Amazon') ?? null;

  const outdatedMyntraRows = bundle.products.contentConsistencyMatrix.filter(
    (row) => row.myntraStatus !== null && row.myntraStatus !== 'Current'
  );
  const myntraCustReturns = slice.returns.filter(
    (r) => r.returnChannel === 'Myntra' && r.returnType === 'Customer-Initiated Return'
  );
  const myntraExpectationReturns = myntraCustReturns.filter(
    (r) =>
      r.returnReasonCategory === 'Size & Dimensions' ||
      r.returnReasonCategory === 'Product Appearance' ||
      r.returnReasonCategory === 'Laptop Fit Issue' ||
      r.returnReasonCategory === 'Colour Mismatch'
  );
  const myntraExpectationRefunds = myntraExpectationReturns.reduce(
    (s, r) => s + r.refundAmount,
    0
  );
  const myntraExpectationRevCost = myntraExpectationReturns.reduce(
    (s, r) => s + (indexed.reverseLogisticsByReturnId.get(r.returnId)?.totalReverseCost ?? 0),
    0
  );

  return {
    myntraChannel,
    websiteChannel,
    amazonChannel,
    outdatedMyntraRows,
    myntraCustReturns,
    myntraExpectationReturns,
    myntraExpectationRefunds,
    myntraExpectationRevCost,
  };
}

// ============================================================================
// SELECTOR 1 — computeExecutiveInsights
// ============================================================================

export function computeExecutiveInsights(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  recommendations: RecommendationItem[],
  provided?: Partial<AiModuleSupportViews>
): ExecutiveIntelligenceBriefView {
  const { startDate, endDate } = bundle.filters.dateWindow;
  const reportingWindow = `${startDate} → ${endDate}`;
  const isEmptyWindow = slice.orders.length === 0 && slice.returns.length === 0;
  const { operationsView, customerSaveView } = getSupportViews(bundle, slice, indexed, provided);

  const commuter = collectCommuterMetrics(bundle, slice, indexed);
  const myntra = collectMyntraMetrics(bundle, slice, indexed);

  const topCustReason =
    bundle.returns.reasonDistribution.find(
      (r) => r.returnType === 'Customer-Initiated Return'
    ) ?? null;

  const belowRuleCampaigns = bundle.marketing.byCampaign.filter(
    (c) => c.returnAdjustedRoas.value !== null && c.returnAdjustedRoas.value < 1.8 && c.alignedSpend > 0
  );
  const belowRuleSpend = belowRuleCampaigns.reduce((s, c) => s + c.alignedSpend, 0);

  const unattributedCount = bundle.marketing.missingUtmOrders + bundle.marketing.unresolvedOrders;
  const missingTicketOrderCount = slice.tickets.filter((t) => t.orderId === null).length;
  const totalDataQualityWarnings = bundle.reconciliation.warningCount;

  const findings: ExecutiveIntelligenceFinding[] = [
    // 1. Most important business finding
    {
      id: 'EXEC-01',
      title: `Return & COD RTO Leakage Absorbs ${bundle.contribution.returnRelatedCostLeakage.leakagePctOfDeliveredNet.formatted} of Delivered Net Revenue`,
      impactCategory: 'Most Important Business Finding',
      supportingEvidence: `Customer refunds (${formatInrCompact(bundle.contribution.refunds)}), reverse logistics (${formatInrCompact(bundle.contribution.totalReverseLogisticsCosts)}), inventory write-downs (${formatInrCompact(bundle.contribution.returnedInventoryWriteDown)}), and COD RTO forward freight lost (${formatInrCompact(bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost)}) total ${formatInrCompact(bundle.contribution.returnRelatedCostLeakage.totalLeakage)} in the active window.`,
      metricName: 'Return-Related Cost Leakage',
      metricValue: formatInrCompact(bundle.contribution.returnRelatedCostLeakage.totalLeakage),
      numeratorLabel: 'Total return & RTO leakage (₹)',
      numeratorValue: Math.round(bundle.contribution.returnRelatedCostLeakage.totalLeakage),
      denominatorLabel: 'Delivered net order revenue (₹)',
      denominatorValue: Math.round(bundle.contribution.deliveredNetOrderRevenue),
      reportingWindow,
      source: 'Central AnalyticsBundle · ContributionMarginBridge',
      confidence: computeConfidenceFromSample(bundle.commerce.eligibleDeliveredOrderCount),
      evidenceClassification: 'Directly Counted Synthetic Observation',
      limitations:
        'Uses documented synthetic financial assumptions (FIN-ASSUMP-01..06); fixed warehouse rent and marketplace commission fees are excluded per FIN-ASSUMP-07.',
      recommendedAction:
        'Coordinate product spec alignment, Myntra content refresh, and reverse-QC acceleration before scaling paid spend further.',
      responsibleTeam: 'Aditya Menon (CEO) + Cross-Functional Leads',
      linkedModule: {
        targetModule: 'executive-overview',
        label: 'Executive Overview',
        description: 'Inspect full contribution-margin bridge & leakage decomposition',
        context: { label: 'Executive Return Cost Leakage Bridge' },
      },
      evidenceRecords: slice.returns.slice(0, 4).map((r) => ({
        entityKey: 'returns' as EntityKey,
        recordId: r.returnId,
        label: `${r.returnId} (${r.returnType})`,
      })),
    },
    // 2. Top return driver
    {
      id: 'EXEC-02',
      title: topCustReason
        ? `Top Customer Return Driver: ${topCustReason.reason} (${topCustReason.sharePct !== null ? `${topCustReason.sharePct.toFixed(1)}%` : 'N/A'} of Customer Returns)`
        : 'Customer-Initiated Return Drivers (No Returns in Active Window)',
      impactCategory: 'Top Return Driver',
      supportingEvidence: topCustReason
        ? `${topCustReason.lineCount} customer-initiated return lines (${topCustReason.units} units, ${formatInrCompact(topCustReason.refundValue)} refunds) cite ${topCustReason.reason}. COD RTO (${bundle.returns.rtoOrderCount} orders, ${bundle.returns.rtoRate.formatted}) is strictly excluded from this rate.`
        : 'No customer-initiated returns fall inside the active reporting window.',
      metricName: 'Customer-Initiated Return Rate',
      metricValue: bundle.returns.customerInitiatedReturnRate.formatted,
      numeratorLabel: 'Distinct customer-returned orders',
      numeratorValue: bundle.returns.customerInitiatedReturnRate.numerator,
      denominatorLabel: 'Eligible delivered orders',
      denominatorValue: bundle.returns.customerInitiatedReturnRate.denominator,
      reportingWindow,
      source: 'AnalyticsBundle · ReturnMetrics (Customer Returns Isolated from RTO)',
      confidence: computeConfidenceFromSample(bundle.returns.customerReturnLineCount),
      evidenceClassification: 'Directly Counted Synthetic Observation',
      limitations:
        'Dropdown return categories can under-specify root friction compared with Freshdesk free-text ticket notes.',
      recommendedAction:
        'Prioritise Commuter 28L laptop-fit and channel expectation-gap fixes to move website customer returns toward the <12% two-quarter objective.',
      responsibleTeam: 'Rohan Verma (Product) + Sneha Kulkarni (Growth)',
      linkedModule: {
        targetModule: 'return-intelligence',
        label: 'Return Intelligence',
        description: 'Inspect customer return reasons, channel mix & cohorts',
        context: {
          label: topCustReason ? `Top Return Driver: ${topCustReason.reason}` : 'Return Intelligence',
          reason: topCustReason?.reason !== 'Unclassified' ? topCustReason?.reason : undefined,
        },
      },
      evidenceRecords: (topCustReason?.sampleReturnIds ?? []).slice(0, 4).map((id) => ({
        entityKey: 'returns' as EntityKey,
        recordId: id,
        label: `${id} (${topCustReason?.reason ?? 'Return'})`,
      })),
    },
    // 3. Marketing profitability concern
    {
      id: 'EXEC-03',
      title: `Return-Adjusted ROAS at ${bundle.marketing.returnAdjustedRoas.formatted} With ${belowRuleCampaigns.length} Campaigns Below 1.8x Threshold`,
      impactCategory: 'Marketing Profitability',
      supportingEvidence: `Sample-aligned paid spend is ${formatInrCompact(bundle.marketing.totalAlignedSpend)} generating ${formatInrCompact(bundle.marketing.attributedRetainedRevenue)} attributed retained revenue (${bundle.marketing.attributionCoveragePct.formatted} attribution coverage). ${belowRuleCampaigns.length} campaigns (${formatInrCompact(belowRuleSpend)} aligned spend) sit below Breltz's 1.8x review guardrail.`,
      metricName: 'Return-Adjusted ROAS',
      metricValue: bundle.marketing.returnAdjustedRoas.formatted,
      numeratorLabel: 'Attributed retained revenue (₹)',
      numeratorValue: Math.round(bundle.marketing.attributedRetainedRevenue),
      denominatorLabel: 'Sample-aligned paid spend (₹)',
      denominatorValue: Math.round(bundle.marketing.totalAlignedSpend),
      reportingWindow,
      source: 'AnalyticsBundle · MarketingMetrics (FIN-ASSUMP-05 Sample Alignment)',
      confidence: computeConfidenceFromSample(
        bundle.marketing.attributedOrderCount,
        unattributedCount > 0
      ),
      evidenceClassification: 'Modelled Financial Assumption',
      limitations: `${unattributedCount} orders have Missing UTM or Unresolved attribution and are strictly excluded from Organic and paid ROAS numerators.`,
      recommendedAction:
        'Review campaigns below 1.8x return-adjusted ROAS and pause or revise creatives advertising conflicting 16-inch Commuter specs.',
      responsibleTeam: 'Sneha Kulkarni (Growth & Marketing)',
      linkedModule: {
        targetModule: 'marketing-profitability',
        label: 'Marketing Profitability',
        description: 'Inspect campaign ROAS, creative claim flags & UTM coverage',
        context: { label: 'Below-Threshold Return-Adjusted ROAS Review' },
      },
      evidenceRecords: belowRuleCampaigns.slice(0, 4).map((c) => ({
        entityKey: 'campaigns' as EntityKey,
        recordId: c.campaignId,
        label: `${c.campaignId} (${c.returnAdjustedRoas.formatted})`,
      })),
    },
    // 4. Product & content inconsistency
    {
      id: 'EXEC-04',
      title: `Commuter 28L Spec Conflict & ${myntra.outdatedMyntraRows.length} Outdated Myntra Listings Drive Expectation Risk`,
      impactCategory: 'Product & Content Inconsistency',
      supportingEvidence: `Official Commuter 28L laptop spec is "${bundle.products.commuter28LAudit.officialSpec}", yet ${commuter.flagged16Creatives.length} creatives advertise up to 16 inches (${commuter.commuterLaptopFitReturns.length} Commuter laptop-fit returns in window). Separately, ${myntra.outdatedMyntraRows.length} Myntra listings carry outdated content vs. ${myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A'} Myntra return rate.`,
      metricName: 'Commuter 28L Laptop-Fit Share',
      metricValue: bundle.products.commuter28LAudit.laptopFitReturnSharePct.formatted,
      numeratorLabel: 'Commuter 28L laptop-fit return lines',
      numeratorValue: commuter.commuterLaptopFitReturns.length,
      denominatorLabel: 'Total Commuter 28L customer return lines',
      denominatorValue: commuter.commuterCustReturns.length,
      reportingWindow,
      source: 'AnalyticsBundle · ProductAnalyticsMetrics & ChannelContentConsistency',
      confidence: computeConfidenceFromSample(commuter.commuterCustReturns.length),
      evidenceClassification: 'Directly Counted Synthetic Observation',
      limitations:
        'Direct count confirms spec discrepancy and return volume; attributing exact causal share requires a controlled creative/listing holdout test.',
      recommendedAction:
        'Correct Commuter 28L ad copy to 15.6" max and refresh all outdated Myntra listing photos, dimensions, and copy immediately.',
      responsibleTeam: 'Rohan Verma (Product & Content) + Sneha Kulkarni (Growth)',
      linkedModule: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Audit Commuter 28L specs, flagged creatives & Myntra listings',
        context: { label: 'Commuter 28L & Myntra Content Consistency', productName: 'Commuter 28L' },
      },
      evidenceRecords: [
        ...commuter.flagged16Creatives.slice(0, 2).map((c) => ({
          entityKey: 'creatives' as EntityKey,
          recordId: c.creativeId,
          label: `${c.creativeId} (${c.advertisedClaim})`,
        })),
        ...myntra.outdatedMyntraRows.slice(0, 2).map((r) => ({
          entityKey: 'products' as EntityKey,
          recordId: r.productId,
          label: `${r.sku} (Myntra: ${r.myntraStatus})`,
        })),
      ],
    },
    // 5. Customer experience risk
    {
      id: 'EXEC-05',
      title: `${customerSaveView.cases.filter((c) => c.risk.category === 'Critical' || c.risk.category === 'High').length} High-Risk Support Cases Identified Across ${slice.tickets.length} Active Tickets`,
      impactCategory: 'Customer Experience Risk',
      supportingEvidence: `${slice.tickets.length} support tickets in window span Laptop Fit, Colour Mismatch, and Sizing inquiries; ${missingTicketOrderCount} tickets lack a linked Order ID (WhatsApp/Instagram/unlinked inquiries).`,
      metricName: 'Unlinked Support Ticket Share',
      metricValue: safePercent(missingTicketOrderCount, slice.tickets.length, 1).formatted,
      numeratorLabel: 'Support tickets missing orderId',
      numeratorValue: missingTicketOrderCount,
      denominatorLabel: 'Total support tickets in window',
      denominatorValue: slice.tickets.length,
      reportingWindow,
      source: 'CustomerSaveCentreView · SupportTicket Records',
      confidence: computeConfidenceFromSample(slice.tickets.length, missingTicketOrderCount > 0),
      evidenceClassification: 'Directly Counted Synthetic Observation',
      limitations:
        'Observational resolution tracking does not prove causal return prevention without a randomized control group.',
      recommendedAction:
        'Require Order ID capture at WhatsApp/Freshdesk intake and test proactive fit/colour guidance templates via an A/B holdout.',
      responsibleTeam: 'Pooja Iyer (Customer Experience)',
      linkedModule: {
        targetModule: 'customer-save-centre',
        label: 'Customer Save Centre',
        description: 'Inspect pre-return friction queue, issue taxonomy & templates',
        context: { label: 'High-Risk CX Queue & Missing Order IDs' },
      },
      evidenceRecords: slice.tickets.slice(0, 4).map((t) => ({
        entityKey: 'supportTickets' as EntityKey,
        recordId: t.ticketId,
        label: `${t.ticketId} (${t.issueCategory})`,
      })),
    },
    // 6. Reverse logistics bottleneck
    {
      id: 'EXEC-06',
      title: `Reverse Transit Averages ${operationsView.commandCentre.kpis.find((k) => k.id === 'OPS-KPI-12')?.value ?? 'N/A'} With ${operationsView.tracker.delaySummary.delayedPickupCount} Overdue Pickups`,
      impactCategory: 'Reverse Logistics Bottleneck',
      supportingEvidence: `${operationsView.tracker.delaySummary.delayedPickupCount} pickups exceed 3 days, ${operationsView.tracker.delaySummary.delayedWarehouseReceiptCount} unreceived shipments exceed 10 days, and ${operationsView.qcWorkspace.summary.qcPendingRecords} physically received lines await dock QC grading (strictly excluded from QC grade pass/fail rates).`,
      metricName: 'Avg Reverse Transit Duration',
      metricValue:
        operationsView.commandCentre.kpis.find((k) => k.id === 'OPS-KPI-12')?.value ?? 'N/A',
      numeratorLabel: 'Completed QC inspections',
      numeratorValue: operationsView.qcWorkspace.summary.qcCompletedRecords,
      denominatorLabel: 'Physically received return & RTO lines',
      denominatorValue: operationsView.qcWorkspace.summary.physicallyReceivedRecords,
      reportingWindow,
      source: 'OperationsIntelligenceView · Fulfilment, Return & QC Records',
      confidence: computeConfidenceFromSample(
        operationsView.qcWorkspace.summary.physicallyReceivedRecords
      ),
      evidenceClassification: 'Directly Counted Synthetic Observation',
      limitations:
        'No live carrier AWB scan API exists in v2.1.0; stage durations reflect synthetic pickup, receipt, and QC timestamps.',
      recommendedAction:
        'Escalate >3d overdue pickups by courier partner and establish daily dock-to-QC SLA triage for flagship SKUs.',
      responsibleTeam: 'Farhan Qureshi (Operations & Supply Chain)',
      linkedModule: {
        targetModule: 'operations-reverse-logistics',
        label: 'Operations & Reverse Logistics',
        description: 'Inspect 9-stage reverse pipeline, ageing & courier performance',
        context: { label: 'Reverse Transit & Pickup Bottlenecks' },
      },
      evidenceRecords: operationsView.tracker.records
        .filter((r) => r.isPickupDelayed || r.isWarehouseReceiptDelayed)
        .slice(0, 4)
        .map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (${r.lifecycleStage})`,
        })),
    },
    // 7. Inventory recovery opportunity
    {
      id: 'EXEC-07',
      title: `${operationsView.inventoryRecovery.unitSummary.totalBlockedUnits} Returned Units (${formatInrCompact(operationsView.inventoryRecovery.unitSummary.totalBlockedCogs)} COGS) Blocked in Reverse Pipeline`,
      impactCategory: 'Inventory Recovery Opportunity',
      supportingEvidence: `${operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits} Commuter 28L units (${formatInrCompact(operationsView.inventoryRecovery.commuter28LHighlight.blockedCogs)} COGS) sit blocked while Grade A stock represents ${operationsView.qcWorkspace.summary.gradeARate.formatted} of completed QC inspections. Grade A units cannot fulfil orders until inspected and restock-verified.`,
      metricName: 'Blocked Inventory Capital (COGS)',
      metricValue: formatInrCompact(operationsView.inventoryRecovery.unitSummary.totalBlockedCogs),
      numeratorLabel: 'Blocked units in reverse pipeline',
      numeratorValue: operationsView.inventoryRecovery.unitSummary.totalBlockedUnits,
      denominatorLabel: 'Total returned & RTO units in window',
      denominatorValue: operationsView.inventoryRecovery.unitSummary.returnedUnits,
      reportingWindow,
      source: 'OperationsIntelligenceView · InventoryRecovery (FIN-ASSUMP-06 COGS)',
      confidence: computeConfidenceFromSample(
        operationsView.inventoryRecovery.unitSummary.returnedUnits
      ),
      evidenceClassification: 'Directly Counted Synthetic Observation',
      limitations:
        'Blocked COGS is a balance-sheet / working-capital memo figure and is never double-counted as a P&L expense.',
      recommendedAction:
        'Fast-track Commuter 28L dock QC and verified bin putaway, and tighten Grade B refurbishment turnaround.',
      responsibleTeam: 'Ananya Rao (Warehouse QC) + Farhan Qureshi (Operations)',
      linkedModule: {
        targetModule: 'operations-reverse-logistics',
        label: 'Operations & Reverse Logistics',
        description: 'Inspect unit recovery funnel & Commuter 28L stock-out overlap',
        context: { label: 'Blocked Inventory & Commuter 28L Recovery', productName: 'Commuter 28L' },
      },
      evidenceRecords: operationsView.tracker.records
        .filter((r) => r.isBlockedInReverseOps)
        .slice(0, 4)
        .map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (${r.inventoryDisposition})`,
        })),
    },
    // 8. Contribution-margin improvement opportunity
    {
      id: 'EXEC-08',
      title: `Contribution After Marketing Stands at ${bundle.contribution.contributionAfterMarketingPct.formatted} (${formatInrCompact(bundle.contribution.contributionAfterMarketing)})`,
      impactCategory: 'Contribution Margin Opportunity',
      supportingEvidence: `Grade B (40% COGS impairment: ${formatInrCompact(operationsView.financialImpact.gradeBImpairmentCost)}) and Non-Resellable write-downs (${formatInrCompact(operationsView.financialImpact.nonResellableWriteDownCost)}) plus reverse logistics (${formatInrCompact(bundle.contribution.totalReverseLogisticsCosts)}) compress contribution margin directly.`,
      metricName: 'Contribution Margin After Marketing',
      metricValue: bundle.contribution.contributionAfterMarketingPct.formatted,
      numeratorLabel: 'Contribution after marketing (₹)',
      numeratorValue: Math.round(bundle.contribution.contributionAfterMarketing),
      denominatorLabel: 'Retained revenue (₹)',
      denominatorValue: Math.round(bundle.contribution.retainedRevenue),
      reportingWindow,
      source: 'AnalyticsBundle · ContributionMarginBridge (FIN-ASSUMP-01..06)',
      confidence: computeConfidenceFromSample(bundle.commerce.eligibleDeliveredOrderCount),
      evidenceClassification: 'Modelled Financial Assumption',
      limitations:
        'Marketing spend is sample-aligned via FIN-ASSUMP-05; marketplace commissions and fixed overhead remain excluded per FIN-ASSUMP-07.',
      recommendedAction:
        'Test combined impact of Commuter spec fixes, Myntra refresh, and Grade B recovery in the Scenario & Sensitivity Lab before budget commitment.',
      responsibleTeam: 'Aditya Menon (CEO) + Finance & Ops',
      linkedModule: {
        targetModule: 'executive-overview',
        label: 'Executive Overview',
        description: 'Review contribution bridge and margin sensitivity',
        context: { label: 'Contribution Margin Improvement Opportunity' },
      },
      evidenceRecords: slice.orders.slice(0, 4).map((o) => ({
        entityKey: 'orders' as EntityKey,
        recordId: o.orderId,
        label: `${o.orderId} (${formatInrExact(o.netOrderValue)})`,
      })),
    },
    // 9. Unresolved data-quality issues
    {
      id: 'EXEC-09',
      title: `${unattributedCount} Orders Lack UTM Attribution & ${missingTicketOrderCount} Support Tickets Miss Order IDs`,
      impactCategory: 'Unresolved Data Quality',
      supportingEvidence: `Missing UTM (${bundle.marketing.missingUtmOrders}) and Unknown/Unresolved (${bundle.marketing.unresolvedOrders}) orders are kept strictly separate from Organic. ${totalDataQualityWarnings} reconciliation warning(s) remain active in Settings & Governance.`,
      metricName: 'Attribution Coverage Rate',
      metricValue: bundle.marketing.attributionCoveragePct.formatted,
      numeratorLabel: 'Orders with resolved attribution source',
      numeratorValue: bundle.marketing.attributionCoveragePct.numerator,
      denominatorLabel: 'Total orders in active window',
      denominatorValue: bundle.marketing.attributionCoveragePct.denominator,
      reportingWindow,
      source: 'AnalyticsBundle · ReconciliationReport & Attribution Governance',
      confidence: computeConfidenceFromSample(slice.orders.length),
      evidenceClassification: 'Directly Counted Synthetic Observation',
      limitations:
        'Intentional v2.1.0 synthetic data gaps mirror Breltz discovery findings (~40% Shopify UTM gap and missing ticket order IDs).',
      recommendedAction:
        'Enforce UTM parameter governance on Meta/creator links and mandatory Order ID validation in Freshdesk/WhatsApp workflows.',
      responsibleTeam: 'Meera Nair (Data & Analytics Governance)',
      linkedModule: {
        targetModule: 'settings-governance',
        label: 'Settings & Governance',
        description: 'Inspect reconciliation checks, data quality warnings & FIN-ASSUMP registry',
        context: { label: 'Unresolved Attribution & Ticket Linking Gaps' },
      },
      evidenceRecords: slice.tickets
        .filter((t) => t.orderId === null)
        .slice(0, 4)
        .map((t) => ({
          entityKey: 'supportTickets' as EntityKey,
          recordId: t.ticketId,
          label: `${t.ticketId} (No Order ID)`,
        })),
    },
    // 10. Decisions requiring management approval
    {
      id: 'EXEC-10',
      title: `${recommendations.filter((r) => r.workflowStatus === 'Pending Review').length} Prioritized Recommendations Awaiting Human Management Approval`,
      impactCategory: 'Management Approval Required',
      supportingEvidence: `Under Breltz's Layer 4 Human-Approval Governance, zero ad spend reallocations, listing updates, or customer interventions execute autonomously. Top-ranked item: "${recommendations[0]?.title ?? 'None'}" (Score ${recommendations[0]?.compositePriorityScore ?? 0}/100).`,
      metricName: 'Pending Executive Decisions',
      metricValue: String(
        recommendations.filter((r) => r.workflowStatus === 'Pending Review').length
      ),
      numeratorLabel: 'Recommendations awaiting management review',
      numeratorValue: recommendations.filter((r) => r.workflowStatus === 'Pending Review').length,
      denominatorLabel: 'Total generated evidence-linked recommendations',
      denominatorValue: recommendations.length,
      reportingWindow,
      source: 'AI Recommendation Centre · Human Governance Queue',
      confidence: 'High',
      evidenceClassification: 'Recommended Action',
      limitations:
        'Prototype approval decisions are stored in local browser session state and do not trigger external ERP/ad-platform mutations.',
      recommendedAction:
        'Review top 5 recommendations in the AI Recommendation Centre, assign accountable owners, and define pre-registered measurement windows.',
      responsibleTeam: 'Aditya Menon (CEO)',
      linkedModule: {
        targetModule: 'ai-insights',
        label: 'AI Recommendation Centre',
        description: 'Review weighted recommendation queue and record approvals',
        context: { label: 'Executive Approval Queue' },
      },
      evidenceRecords: [],
    },
  ];

  // Hard cap: strictly no more than 5 major recommendations in executive summary
  const topMajorRecommendations = recommendations.slice(0, 5);

  return {
    reportingWindow,
    isEmptyWindow,
    headlineKpis: {
      activeOrders: bundle.commerce.totalOrders,
      customerReturnRateFormatted: bundle.returns.customerInitiatedReturnRate.formatted,
      codRtoRateFormatted: bundle.returns.rtoRate.formatted,
      contributionAfterMarketingFormatted: formatInrCompact(
        bundle.contribution.contributionAfterMarketing
      ),
      contributionMarginPctFormatted: bundle.contribution.contributionAfterMarketingPct.formatted,
      returnCostLeakageFormatted: formatInrCompact(
        bundle.contribution.returnRelatedCostLeakage.totalLeakage
      ),
      blockedInventoryCogsFormatted: formatInrCompact(
        operationsView.inventoryRecovery.unitSummary.totalBlockedCogs
      ),
      dataQualityWarningCount: totalDataQualityWarnings,
    },
    findings,
    topMajorRecommendations,
    decisionsAwaitingApprovalCount: recommendations.filter(
      (r) => r.workflowStatus === 'Pending Review'
    ).length,
  };
}

// ============================================================================
// SELECTOR 2 — computeRootCauseInvestigations (6 DISCOVERY-BACKED CASES A–F)
// ============================================================================

export function computeRootCauseInvestigations(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  provided?: Partial<AiModuleSupportViews>
): RootCauseInvestigationCase[] {
  const { startDate, endDate } = bundle.filters.dateWindow;
  const reportingWindow = `${startDate} → ${endDate}`;
  const { operationsView, customerSaveView } = getSupportViews(bundle, slice, indexed, provided);

  const commuter = collectCommuterMetrics(bundle, slice, indexed);
  const colour = collectColourMetrics(bundle, slice, indexed);
  const myntra = collectMyntraMetrics(bundle, slice, indexed);

  const organicRow = bundle.marketing.attributionBreakdown.find(
    (a) => a.classification === 'Organic'
  );
  const missingUtmRow = bundle.marketing.attributionBreakdown.find(
    (a) => a.classification === 'Missing UTM'
  );
  const unresolvedRow = bundle.marketing.attributionBreakdown.find(
    (a) => a.classification === 'Unknown / Unresolved'
  );

  const laptopTickets = slice.tickets.filter((t) => t.issueCategory === 'Laptop Fit');
  const colourTickets = slice.tickets.filter((t) => t.issueCategory === 'Colour Mismatch');
  const saveAttemptedCases = customerSaveView.cases.filter(
    (c) =>
      c.outcomeState === 'Customer Retained' ||
      c.outcomeState === 'Issue Resolved' ||
      c.outcomeState === 'Customer Returned Product' ||
      c.customerReturnAfterIntervention
  );
  const noReturnRecordedAfterGuidance = customerSaveView.cases.filter(
    (c) =>
      (c.outcomeState === 'Customer Retained' || c.outcomeState === 'Issue Resolved') &&
      !c.hasCustomerReturn
  );
  const returnAfterSupport = customerSaveView.cases.filter(
    (c) => c.outcomeState === 'Customer Returned Product' || c.customerReturnAfterIntervention
  );

  const fact13 = DISCOVERY_CALL_REFERENCE_FACTS.find((f) => f.id === 'FACT-13');
  const fact14 = DISCOVERY_CALL_REFERENCE_FACTS.find((f) => f.id === 'FACT-14');
  const fact15 = DISCOVERY_CALL_REFERENCE_FACTS.find((f) => f.id === 'FACT-15');

  return [
    // CASE A — Commuter 28L laptop-fit expectation mismatch
    {
      id: 'RC-A-COMMUTER-FIT',
      code: 'A',
      title: 'Commuter 28L Laptop-Fit Expectation Mismatch',
      problemStatement: `Commuter 28L carries an official specification of "${bundle.products.commuter28LAudit.officialSpec}", yet ${commuter.flagged16Creatives.length} paid creatives advertise up to 16 inches and Myntra listings are flagged outdated. In the active window, ${commuter.commuterLaptopFitReturns.length} Commuter 28L customer returns cite Laptop Fit Issue (${bundle.products.commuter28LAudit.laptopFitReturnSharePct.formatted} of Commuter 28L customer returns).`,
      reportingWindow,
      source: 'AnalyticsBundle · ProductAnalytics, Marketing Creatives & Return Records',
      observedEvidence: [
        {
          id: 'RC-A-EV-1',
          statement: `${fact13?.metric ?? 'Official Commuter 28L Spec'}: ${fact13?.reportedValue ?? 'Up to 15.6 inches'}; ${fact14?.metric ?? 'Conflicting Ad Claim'}: ${fact14?.reportedValue ?? 'Up to 16 inches'}.`,
          metricValue: '15.6" vs 16"',
          numeratorDenominator: 'Discovery Transcript Reference (FACT-13 & FACT-14)',
          classification: 'Discovery Transcript Fact',
          source: 'Breltz × Hawky.ai Discovery Transcript',
        },
        {
          id: 'RC-A-EV-2',
          statement: `Commuter 28L generated ${commuter.commuterLaptopFitReturns.length} Laptop Fit Issue customer returns out of ${commuter.commuterCustReturns.length} Commuter 28L customer return lines (${formatInrCompact(commuter.commuterFitRefunds)} refunds + ${formatInrCompact(commuter.commuterFitRevCost)} reverse logistics).`,
          metricValue: bundle.products.commuter28LAudit.laptopFitReturnSharePct.formatted,
          numeratorDenominator: `${commuter.commuterLaptopFitReturns.length} / ${commuter.commuterCustReturns.length} Commuter 28L customer return lines`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'ReturnRecord + OrderLineItem + Product (v2.1.0)',
        },
        {
          id: 'RC-A-EV-3',
          statement: `${commuter.flagged16Creatives.length} creatives advertising "16 inches" are attributed to ${commuter.flagged16Orders} orders and ${commuter.flagged16FitReturns} laptop-fit returns; ${laptopTickets.length} support tickets report laptop-fit friction.`,
          metricValue: `${commuter.flagged16FitReturns} fit returns`,
          numeratorDenominator: `${commuter.flagged16Orders} attributed orders across ${commuter.flagged16Creatives.length} flagged creatives`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'Attribution + Creative + SupportTicket (v2.1.0)',
        },
      ],
      supportingRecords: [
        ...commuter.commuterLaptopFitReturns.slice(0, 3).map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (Laptop Fit)`,
        })),
        ...commuter.flagged16Creatives.slice(0, 2).map((c) => ({
          entityKey: 'creatives' as EntityKey,
          recordId: c.creativeId,
          label: `${c.creativeId} (${c.advertisedClaim})`,
        })),
        ...laptopTickets.slice(0, 2).map((t) => ({
          entityKey: 'supportTickets' as EntityKey,
          recordId: t.ticketId,
          label: `${t.ticketId} (Laptop Fit Ticket)`,
        })),
      ],
      rootCauseHypotheses: [
        {
          id: 'RC-A-H1',
          hypothesis:
            'Agency creatives claiming "up to 16 inches" attract buyers with 16-inch MacBook Pro / gaming laptops whose chassis thickness exceeds the 15.6-inch padded sleeve.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Supported by co-occurrence of flagged creatives and laptop-fit returns, but requires controlled pre/post creative A/B test.',
        },
        {
          id: 'RC-A-H2',
          hypothesis:
            'Outdated Myntra listings omitting interior sleeve centimetre dimensions leave shoppers guessing laptop fit from exterior bag volume (28L).',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Correlational overlap between outdated listings and marketplace fit returns.',
        },
      ],
      alternativeExplanations: [
        'Wide-bezel 15.6-inch laptops or thick protective sleeves may still feel tight even for buyers who saw accurate 15.6-inch copy.',
        'Unattributed / Missing UTM orders cannot be tied cleanly to the 16-inch creatives, leaving potential selection bias in attributed cohorts.',
      ],
      evidenceGaps: [
        'Exact customer laptop model and diagonal/thickness dimensions are not captured as structured fields in checkout or return forms.',
        `${bundle.marketing.missingUtmOrders + bundle.marketing.unresolvedOrders} orders in window lack full UTM attribution to confirm creative exposure.`,
      ],
      nonCausalGuardrail:
        'Observed overlap between 16-inch creative claims and laptop-fit returns is correlational, not proven sole causation until validated via controlled creative replacement.',
      confidence: computeConfidenceFromSample(commuter.commuterLaptopFitReturns.length, true, true),
      limitations:
        'Synthetic creative attribution does not capture view-through exposure on unattributed direct/organic visits.',
      validationMethod:
        'Replace 16-inch creative copy with exact 15.6-inch (38.5 × 26.5 × 2.5 cm) internal sleeve measurements across 50% of Meta ad sets and measure laptop-fit return rate over 45 days.',
      recommendedNextExperiment:
        'Launch an immediate 15.6-inch spec & dimension-diagram PDP + ad-copy correction test on Commuter 28L (Website + Myntra) and track laptop-fit return share weekly.',
      linkedModules: [
        {
          targetModule: 'product-content-audit',
          label: 'Product & Content Audit',
          description: 'Inspect Commuter 28L spec matrix & flagged listings',
          context: { label: 'RC-A: Commuter 28L Laptop Fit Audit', productName: 'Commuter 28L' },
        },
        {
          targetModule: 'marketing-profitability',
          label: 'Marketing Profitability',
          description: 'Inspect 16-inch flagged creatives & campaign return rates',
          context: { label: 'RC-A: Flagged 16-inch Creatives', productName: 'Commuter 28L' },
        },
        {
          targetModule: 'return-intelligence',
          label: 'Return Intelligence',
          description: 'Inspect Laptop Fit Issue return cohort',
          context: {
            label: 'RC-A: Commuter 28L Laptop Fit Returns',
            productName: 'Commuter 28L',
            reason: 'Laptop Fit Issue',
          },
        },
      ],
    },

    // CASE B — Colour expectation mismatch
    {
      id: 'RC-B-COLOUR-MISMATCH',
      code: 'B',
      title: 'Colour Expectation Mismatch (Dusty Rose & Sage Green)',
      problemStatement: `Dusty Rose and Sage Green recorded ${colour.colourMismatchReturns.length} Colour Mismatch customer returns (${formatInrCompact(colour.colourMismatchRefunds)} refunds) and ${colourTickets.length} colour-related support tickets in the active window. Qualitative feedback highlights perceived shade differences upon delivery.`,
      reportingWindow,
      source: 'AnalyticsBundle · ColourPerformance, QC Inspections & Support Tickets',
      observedEvidence: [
        {
          id: 'RC-B-EV-1',
          statement: `Dusty Rose customer return rate is ${colour.dustyRoseRow?.customerReturnRate.formatted ?? 'N/A'} (${colour.dustyRoseRow?.colourMismatchReturnCount ?? 0} colour-mismatch returns); Sage Green return rate is ${colour.sageGreenRow?.customerReturnRate.formatted ?? 'N/A'} (${colour.sageGreenRow?.colourMismatchReturnCount ?? 0} colour-mismatch returns).`,
          metricValue: `${colour.colourMismatchReturns.length} colour returns`,
          numeratorDenominator: `${colour.colourMismatchReturns.length} colour-mismatch lines / ${colour.colourReturns.length} Dusty Rose & Sage Green customer returns`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'ProductAnalyticsMetrics.byColour + ReturnRecord (v2.1.0)',
        },
        {
          id: 'RC-B-EV-2',
          statement: `Among ${colour.colourQcInspections.length} completed QC inspections of Dusty Rose / Sage Green colour-mismatch returns, only ${colour.colourStructuralDefects} showed structural/fabric defects — providing zero evidence to blame manufacturing dye defects without dye-lot inspection.`,
          metricValue: `${colour.colourStructuralDefects} / ${colour.colourQcInspections.length}`,
          numeratorDenominator: 'Structural defects / completed QC inspections on colour-mismatch returns',
          classification: 'Directly Counted Synthetic Observation',
          source: 'QcInspection Records (v2.1.0)',
        },
      ],
      supportingRecords: [
        ...colour.colourMismatchReturns.slice(0, 3).map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (Colour Mismatch)`,
        })),
        ...colourTickets.slice(0, 2).map((t) => ({
          entityKey: 'supportTickets' as EntityKey,
          recordId: t.ticketId,
          label: `${t.ticketId} (Colour Ticket)`,
        })),
      ],
      rootCauseHypotheses: [
        {
          id: 'RC-B-H1',
          hypothesis:
            'Warm studio lighting, saturation grading, and influencer reels may render Dusty Rose brighter and Sage Green cooler than natural indoor daylight.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Consistent with discovery feedback and high Grade A QC condition on returned units, but requires photo-comparison testing.',
        },
        {
          id: 'RC-B-H2',
          hypothesis:
            'Phone screen colour calibration (OLED vivid mode) and lack of neutral daylight fabric close-ups amplify shade expectations for muted pastel tones.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Plausible expectation mechanism; unmeasured in current clickstream data.',
        },
      ],
      alternativeExplanations: [
        'Customer preference changes ("didn\'t like colour in person") may be logged under Colour Mismatch even when product photography is reasonably accurate.',
        'Factory dye-lot variance across production batches has NOT been ruled out or confirmed because batch/lot IDs are not stored in v2.1.0.',
      ],
      evidenceGaps: [
        'No physical Pantone / spectrophotometer dye-lot QC readings exist in the synthetic schema — do NOT label manufacturing quality as the cause.',
        'Customer return submissions do not capture photo uploads comparing delivered bag vs. PDP image.',
      ],
      nonCausalGuardrail:
        'Manufacturing quality is explicitly NOT attributed as the cause because QC inspections show no dye-lot defect evidence; photography, lighting, and expectation hypotheses must be tested first.',
      confidence: computeConfidenceFromSample(colour.colourMismatchReturns.length, true, true),
      limitations:
        'Synthetic records do not contain raw photo metadata or batch dye-lot identifiers.',
      validationMethod:
        'Add neutral natural-light outdoor/indoor swatch cards to Dusty Rose & Sage Green PDPs (and pause high-filter creator reels in test cohort) and compare colour-mismatch return rate over 30–45 days.',
      recommendedNextExperiment:
        'Run a PDP natural-light photography + fabric close-up gallery test for Dusty Rose & Sage Green alongside pre-dispatch shade-card expectation messaging.',
      linkedModules: [
        {
          targetModule: 'product-content-audit',
          label: 'Product & Content Audit',
          description: 'Inspect Dusty Rose & Sage Green colour return breakdown',
          context: { label: 'RC-B: Dusty Rose & Sage Green Colour Audit', colour: 'Dusty Rose' },
        },
        {
          targetModule: 'return-intelligence',
          label: 'Return Intelligence',
          description: 'Filter Colour Mismatch returns across channels',
          context: { label: 'RC-B: Colour Mismatch Returns', reason: 'Colour Mismatch' },
        },
      ],
    },

    // CASE C — Myntra content inconsistency
    {
      id: 'RC-C-MYNTRA-CONTENT',
      code: 'C',
      title: 'Myntra Content Inconsistency & Outdated Listings',
      problemStatement: `Myntra exhibits the highest channel customer return rate at ${myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A'} (vs. Website ${myntra.websiteChannel?.customerReturnRate.formatted ?? 'N/A'} and Amazon ${myntra.amazonChannel?.customerReturnRate.formatted ?? 'N/A'}), while ${myntra.outdatedMyntraRows.length} SKUs show outdated Myntra listing versions lacking current specs or dimension visuals.`,
      reportingWindow,
      source: 'AnalyticsBundle · ChannelSummaries & ContentConsistencyMatrix',
      observedEvidence: [
        {
          id: 'RC-C-EV-1',
          statement: `${fact15?.metric ?? 'Myntra Listing Freshness'}: ${fact15?.reportedValue ?? 'Potentially outdated listings noted'} alongside ~31% historical Myntra returns in discovery.`,
          metricValue: '~31% (Transcript)',
          numeratorDenominator: 'Discovery Transcript Reference (FACT-10 & FACT-15)',
          classification: 'Discovery Transcript Fact',
          source: 'Breltz × Hawky.ai Discovery Transcript',
        },
        {
          id: 'RC-C-EV-2',
          statement: `Active window Myntra customer return rate is ${myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A'} (${myntra.myntraChannel?.customerReturnedOrders ?? 0} / ${myntra.myntraChannel?.eligibleDeliveredOrders ?? 0} delivered orders); ${myntra.myntraExpectationReturns.length} Myntra return lines cite Size, Appearance, Laptop Fit, or Colour (${formatInrCompact(myntra.myntraExpectationRefunds)} refunds).`,
          metricValue: myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A',
          numeratorDenominator: `${myntra.myntraChannel?.customerReturnedOrders ?? 0} / ${myntra.myntraChannel?.eligibleDeliveredOrders ?? 0} eligible delivered Myntra orders`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'ChannelSummaryRow + ReturnRecord (v2.1.0)',
        },
        {
          id: 'RC-C-EV-3',
          statement: `${myntra.outdatedMyntraRows.length} of ${bundle.products.contentConsistencyMatrix.length} catalog SKUs carry non-current Myntra listing status (Outdated / Spec Mismatch) compared with official product specifications.`,
          metricValue: `${myntra.outdatedMyntraRows.length} SKUs`,
          numeratorDenominator: `${myntra.outdatedMyntraRows.length} outdated / ${bundle.products.contentConsistencyMatrix.length} audited SKUs`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'ChannelContentVersion Audit Matrix (v2.1.0)',
        },
      ],
      supportingRecords: [
        ...myntra.outdatedMyntraRows.slice(0, 3).map((r) => ({
          entityKey: 'products' as EntityKey,
          recordId: r.productId,
          label: `${r.sku} (Myntra: ${r.myntraStatus})`,
        })),
        ...myntra.myntraExpectationReturns.slice(0, 2).map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (Myntra · ${r.returnReasonCategory})`,
        })),
      ],
      rootCauseHypotheses: [
        {
          id: 'RC-C-H1',
          hypothesis:
            'Legacy Myntra image packs, missing centimetre dimension diagrams, and outdated titles create expectation gaps before purchase.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Supported by outdated content flags co-occurring with elevated expectation-gap return categories.',
        },
      ],
      alternativeExplanations: [
        'Myntra fashion-marketplace shoppers structurally exhibit higher bracketing / try-and-return behaviour than Website or Amazon buyers regardless of listing freshness.',
        'Myntra easy-return UX and promotional discounting may independently drive higher return propensity.',
      ],
      evidenceGaps: [
        'PDP image scroll depth and Myntra size-chart interaction telemetry are not present in v2.1.0.',
      ],
      nonCausalGuardrail:
        'Marketplace structural return norms and outdated listings co-exist; refreshing listings is expected to narrow the expectation-gap slice, not eliminate marketplace-inherent returns.',
      confidence: computeConfidenceFromSample(myntra.myntraCustReturns.length, false, true),
      limitations:
        'Myntra marketplace commission & return penalty structures are excluded per FIN-ASSUMP-07.',
      validationMethod:
        'Update half of the outdated Myntra SKUs first (staggered catalog rollout) with current v2 photography, dimension infographics, and verified laptop specs; compare return rate vs. un-updated control SKUs over 45 days.',
      recommendedNextExperiment:
        'Execute an immediate staggered catalog sync on top-volume outdated Myntra SKUs starting with Commuter 28L variants.',
      linkedModules: [
        {
          targetModule: 'product-content-audit',
          label: 'Product & Content Audit',
          description: 'Compare Myntra listing fields against official SKU specs',
          context: { label: 'RC-C: Myntra Content Consistency Audit', channel: 'Myntra' },
        },
        {
          targetModule: 'return-intelligence',
          label: 'Return Intelligence',
          description: 'Inspect Myntra return reasons & refund leakage',
          context: { label: 'RC-C: Myntra Return Drivers', channel: 'Myntra' },
        },
      ],
    },

    // CASE D — Attribution & marketing profitability
    {
      id: 'RC-D-ATTRIBUTION-PROFIT',
      code: 'D',
      title: 'Attribution Gaps & Return-Adjusted Marketing Profitability',
      problemStatement: `Platform-reported purchase ROAS overstates true profitability once refunds and returns are deducted. Active-window Return-Adjusted ROAS is ${bundle.marketing.returnAdjustedRoas.formatted} on ${formatInrCompact(bundle.marketing.totalAlignedSpend)} sample-aligned spend, while ${missingUtmRow?.orders ?? 0} Missing UTM and ${unresolvedRow?.orders ?? 0} Unknown / Unresolved orders remain unattributed (kept strictly separate from ${organicRow?.orders ?? 0} Organic orders).`,
      reportingWindow,
      source: 'AnalyticsBundle · MarketingMetrics & Attribution Governance',
      observedEvidence: [
        {
          id: 'RC-D-EV-1',
          statement: `Attribution breakdown strictly isolates Missing UTM (${missingUtmRow?.orders ?? 0} orders) and Unknown / Unresolved (${unresolvedRow?.orders ?? 0} orders) from Organic (${organicRow?.orders ?? 0} orders). Overall attribution coverage is ${bundle.marketing.attributionCoveragePct.formatted}.`,
          metricValue: bundle.marketing.attributionCoveragePct.formatted,
          numeratorDenominator: `${bundle.marketing.attributionCoveragePct.numerator} resolved / ${bundle.marketing.attributionCoveragePct.denominator} total orders`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'Attribution 9-Category Classification (v2.1.0)',
        },
        {
          id: 'RC-D-EV-2',
          statement: `Attributed Gross Revenue (${formatInrCompact(bundle.marketing.attributedGrossRevenue)}) drops to ${formatInrCompact(bundle.marketing.attributedRetainedRevenue)} Retained Revenue after customer returns — driving ${bundle.marketing.byCampaign.filter((c) => c.returnAdjustedRoas.value !== null && c.returnAdjustedRoas.value < 1.8).length} campaigns below the 1.8x return-adjusted threshold.`,
          metricValue: bundle.marketing.returnAdjustedRoas.formatted,
          numeratorDenominator: `${formatInrCompact(bundle.marketing.attributedRetainedRevenue)} / ${formatInrCompact(bundle.marketing.totalAlignedSpend)} aligned spend`,
          classification: 'Modelled Financial Assumption',
          source: 'MarketingMetrics (FIN-ASSUMP-05 Sample Scale Alignment)',
        },
      ],
      supportingRecords: bundle.marketing.byCampaign.slice(0, 4).map((c) => ({
        entityKey: 'campaigns' as EntityKey,
        recordId: c.campaignId,
        label: `${c.campaignId} (${c.platform} · ${c.returnAdjustedRoas.formatted})`,
      })),
      rootCauseHypotheses: [
        {
          id: 'RC-D-H1',
          hypothesis:
            'Scaling Advantage+ campaigns on 7-day click / 1-day view purchase ROAS rewards high-return creatives (such as 16-inch laptop claims or lifestyle reels) before refund lag settles.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Supported by campaign-level spread between gross ROAS and return-adjusted ROAS.',
        },
        {
          id: 'RC-D-H2',
          hypothesis:
            'Missing UTM parameters on creator links and cross-device checkout journeys under-attribute paid influence without proving those orders are Organic.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Directly reflects unresolved attribution records; never assume Missing UTM = Organic.',
        },
      ],
      alternativeExplanations: [
        'View-through conversions and organic branded search after ad exposure may raise blended contribution even when click-attributed ROAS appears compressed.',
        'Seasonal promotional spikes (Oct–Nov festive demand) temporarily alter return timing relative to ad spend dates.',
      ],
      evidenceGaps: [
        'Multi-touch impression logs and platform-native incrementality lift experiments are not available in v2.1.0.',
        'Company-scale ad spend is scaled proportionally to the 5,000-order synthetic sample via FIN-ASSUMP-05.',
      ],
      nonCausalGuardrail:
        'Missing UTM and Unknown / Unresolved orders are NEVER classified as Organic, and observational ROAS differences do not prove incremental ad lift without a geo or holdout test.',
      confidence: computeConfidenceFromSample(
        bundle.marketing.attributedOrderCount,
        bundle.marketing.missingUtmOrders + bundle.marketing.unresolvedOrders > 0,
        true
      ),
      limitations:
        'Attribution coverage gaps widen confidence intervals on individual low-volume campaigns.',
      validationMethod:
        'Enforce strict UTM tagging across all Meta/Google/Creator links first, then run a 30-day budget reallocation holdout shifting spend from <1.8x return-adjusted campaigns to verified high-retention ad sets.',
      recommendedNextExperiment:
        'Adopt 14-day return-adjusted ROAS as the campaign scaling gate and audit UTM templates across all active Meta & creator campaigns.',
      linkedModules: [
        {
          targetModule: 'marketing-profitability',
          label: 'Marketing Profitability',
          description: 'Inspect campaign ROAS bridge, UTM governance & creative flags',
          context: { label: 'RC-D: Attribution & Return-Adjusted ROAS' },
        },
        {
          targetModule: 'settings-governance',
          label: 'Settings & Governance',
          description: 'Review FIN-ASSUMP-05 spend scaling & attribution rules',
          context: { label: 'RC-D: Attribution & Spend Governance' },
        },
      ],
    },

    // CASE E — Return logistics & inventory blockage
    {
      id: 'RC-E-LOGISTICS-BLOCKAGE',
      code: 'E',
      title: 'Reverse Logistics Turnaround & Inventory Blockage',
      problemStatement: `${operationsView.inventoryRecovery.unitSummary.totalBlockedUnits} returned & RTO units (${formatInrCompact(operationsView.inventoryRecovery.unitSummary.totalBlockedCogs)} COGS) are currently unavailable for fulfilment across pickup pending, inbound transit, dock QC pending, and post-QC verification holds — including ${operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits} flagship Commuter 28L units.`,
      reportingWindow,
      source: 'OperationsIntelligenceView · ReverseLogistics, Fulfilment & QC Records',
      observedEvidence: [
        {
          id: 'RC-E-EV-1',
          statement: `Average pickup-to-dock reverse transit is ${operationsView.commandCentre.kpis.find((k) => k.id === 'OPS-KPI-12')?.value ?? 'N/A'} (transcript context: ~8–10 days) and average dock-to-QC turnaround is ${operationsView.qcWorkspace.summary.avgQcTurnaroundDays.formatted}.`,
          metricValue:
            operationsView.commandCentre.kpis.find((k) => k.id === 'OPS-KPI-12')?.value ?? 'N/A',
          numeratorDenominator: `${operationsView.qcWorkspace.summary.qcCompletedRecords} graded / ${operationsView.qcWorkspace.summary.physicallyReceivedRecords} physically received`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'Fulfilment + ReturnRecord + QcInspection (v2.1.0)',
        },
        {
          id: 'RC-E-EV-2',
          statement: `Completed QC shows ${operationsView.qcWorkspace.summary.gradeARate.formatted} Grade A (${operationsView.qcWorkspace.summary.gradeAUnits} units) and ${operationsView.qcWorkspace.summary.gradeBRate.formatted} Grade B (${operationsView.qcWorkspace.summary.gradeBUnits} units). ${operationsView.qcWorkspace.summary.qcPendingRecords} uninspected dock records are strictly excluded from pass/fail denominators.`,
          metricValue: `${operationsView.inventoryRecovery.unitSummary.totalBlockedUnits} blocked units`,
          numeratorDenominator: `${formatInrExact(operationsView.inventoryRecovery.unitSummary.totalBlockedCogs)} blocked COGS (memo working capital)`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'OperationsIntelligenceView · InventoryRecovery',
        },
      ],
      supportingRecords: operationsView.tracker.records
        .filter((r) => r.isBlockedInReverseOps)
        .slice(0, 5)
        .map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (${r.lifecycleStage})`,
        })),
      rootCauseHypotheses: [
        {
          id: 'RC-E-H1',
          hypothesis:
            'Slow courier reverse pickup handovers (>3d) and surface transit consolidation keep mostly Grade A Commuter 28L inventory trapped off-shelf during peak website demand.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Consistent with high Grade A share and Commuter 28L stock-out overlap, but live carrier hub scan logs are not captured.',
        },
        {
          id: 'RC-E-H2',
          hypothesis:
            'Manual dock receiving and unprioritised FIFO QC benches delay Grade A putaway verification for fast-moving SKUs.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Operational hypothesis testable via SKU-priority dock lane triage.',
        },
      ],
      alternativeExplanations: [
        'Stock-outs on Commuter 28L may primarily stem from upstream procurement lead times and festive demand spikes rather than reverse-logistics lag alone.',
        'Customer pickup rescheduling can extend pre-pickup ageing independently of courier SLA compliance.',
      ],
      evidenceGaps: [
        'Live carrier AWB milestone pings (pickup attempt timestamps, hub arrival scans) and real-time WMS sellable stock counts are not captured in v2.1.0.',
      ],
      nonCausalGuardrail:
        'Grade A stock is never assumed immediately sellable before QC inspection and restocking verification, and reverse blockage is evaluated alongside procurement planning rather than treated as the sole cause of stock-outs.',
      confidence: computeConfidenceFromSample(operationsView.tracker.records.length, true, true),
      limitations:
        'Does not model live WMS stock levels or carrier SLA penalty clauses.',
      validationMethod:
        'Pilot a dedicated fast-track QC + putaway lane for Commuter 28L returns and track dock-to-restocked hours and weekly stock-out days over 30 days.',
      recommendedNextExperiment:
        'Prioritise Commuter 28L dock triage (<24h QC + putaway verification) and audit courier partners with highest >3d pickup delays.',
      linkedModules: [
        {
          targetModule: 'operations-reverse-logistics',
          label: 'Operations & Reverse Logistics',
          description: 'Inspect reverse transit tracker, QC queue & Commuter overlap',
          context: { label: 'RC-E: Reverse Logistics & Inventory Blockage' },
        },
      ],
    },

    // CASE F — Customer support & avoidable returns
    {
      id: 'RC-F-CX-AVOIDABLE-RETURNS',
      code: 'F',
      title: 'Customer Support Friction & Pre-Return Intervention Signals',
      problemStatement: `Across ${slice.tickets.length} active support tickets, pre-return complaints cluster around Laptop Fit (${laptopTickets.length}), Colour Mismatch (${colourTickets.length}), and Sizing/Dimensions, while ${slice.tickets.filter((t) => t.orderId === null).length} tickets lack a linked Order ID. Observational data tracks subsequent return status without proving causal return prevention.`,
      reportingWindow,
      source: 'CustomerSaveCentreView · SupportTicket & Linked Return Records',
      observedEvidence: [
        {
          id: 'RC-F-EV-1',
          statement: `Of ${saveAttemptedCases.length} tracked intervention/guidance cases, ${noReturnRecordedAfterGuidance.length} had no subsequent return recorded in the window while ${returnAfterSupport.length} still proceeded to return.`,
          metricValue: safePercent(
            noReturnRecordedAfterGuidance.length,
            saveAttemptedCases.length,
            1
          ).formatted,
          numeratorDenominator: `${noReturnRecordedAfterGuidance.length} no-return-recorded / ${saveAttemptedCases.length} guidance-resolved cases`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'CustomerSaveCentreView · Observational Outcome States',
        },
        {
          id: 'RC-F-EV-2',
          statement: `${slice.tickets.filter((t) => t.orderId === null).length} of ${slice.tickets.length} tickets omit an Order ID, breaking automated linkage between Freshdesk/WhatsApp inquiries and downstream return/refund outcomes.`,
          metricValue: safePercent(
            slice.tickets.filter((t) => t.orderId === null).length,
            slice.tickets.length,
            1
          ).formatted,
          numeratorDenominator: `${slice.tickets.filter((t) => t.orderId === null).length} unlinked / ${slice.tickets.length} total support tickets`,
          classification: 'Directly Counted Synthetic Observation',
          source: 'SupportTicket Records (v2.1.0)',
        },
      ],
      supportingRecords: slice.tickets.slice(0, 5).map((t) => ({
        entityKey: 'supportTickets' as EntityKey,
        recordId: t.ticketId,
        label: `${t.ticketId} (${t.issueCategory} · ${t.channel})`,
      })),
      rootCauseHypotheses: [
        {
          id: 'RC-F-H1',
          hypothesis:
            'Timely pre-return WhatsApp sizing guidance and one-click colour/size exchange offers may convert a subset of uncertain buyers who would otherwise choose refund.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Observational no-return rates cannot distinguish buyers who would have kept the bag anyway from truly saved orders.',
        },
        {
          id: 'RC-F-H2',
          hypothesis:
            'Fragmented return dropdowns ("Didn\'t like product") hide specific laptop-fit and shade complaints that appear in Freshdesk/WhatsApp text.',
          classification: 'Unverified Hypothesis',
          strengthNote: 'Consistent with discovery transcript observations; warrants structured reason taxonomy alignment.',
        },
      ],
      alternativeExplanations: [
        'Customers who reach out to support for sizing advice may already have higher intent to keep the product than silent returners who click return directly.',
        'Unlinked tickets without an Order ID may belong to customers who subsequently returned via a different email or phone number.',
      ],
      evidenceGaps: [
        'No randomized control group (holdout vs. proactive outreach) exists in historical synthetic records to measure incremental save lift.',
        'Missing Order IDs prevent full longitudinal matching on unlinked WhatsApp/Instagram tickets.',
      ],
      nonCausalGuardrail:
        'NEVER claim that support interventions causally prevented returns; observational "No Return Recorded" outcomes require a randomized holdout design before quantifying true save rate.',
      confidence: computeConfidenceFromSample(
        saveAttemptedCases.length,
        slice.tickets.filter((t) => t.orderId === null).length > 0,
        true
      ),
      limitations:
        'Outcome linkage is strictly constrained to tickets carrying a valid orderId within the active reporting window.',
      validationMethod:
        'Mandate Order ID lookup at intake and run a 6-week 50/50 randomized holdout test offering proactive sizing/exchange guidance on pre-return tickets; compare 21-day verified return rates between treatment and control.',
      recommendedNextExperiment:
        'Deploy mandatory Order ID capture + structured Freshdesk reason tags and launch a controlled WhatsApp exchange-assist holdout pilot.',
      linkedModules: [
        {
          targetModule: 'customer-save-centre',
          label: 'Customer Save Centre',
          description: 'Inspect friction queue, intervention templates & outcome splits',
          context: { label: 'RC-F: Pre-Return CX Friction & Intervention Audit' },
        },
        {
          targetModule: 'return-intelligence',
          label: 'Return Intelligence',
          description: 'Compare support friction categories vs. return dropdown reasons',
          context: { label: 'RC-F: Support vs Return Reasons' },
        },
      ],
    },
  ];
}

// ============================================================================
// SELECTOR 3 — computeRecommendations (ALL 8 CATEGORIES, 4 HORIZONS, WEIGHTED)
// ============================================================================

export function computeRecommendations(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  workflowMutations: Record<string, RecommendationWorkflowMutation> = {},
  provided?: Partial<AiModuleSupportViews>
): RecommendationItem[] {
  const { startDate, endDate } = bundle.filters.dateWindow;
  const reportingWindow = `${startDate} → ${endDate}`;
  const { operationsView, customerSaveView } = getSupportViews(bundle, slice, indexed, provided);

  const commuter = collectCommuterMetrics(bundle, slice, indexed);
  const colour = collectColourMetrics(bundle, slice, indexed);
  const myntra = collectMyntraMetrics(bundle, slice, indexed);

  const belowRuleCampaigns = bundle.marketing.byCampaign.filter(
    (c) => c.returnAdjustedRoas.value !== null && c.returnAdjustedRoas.value < 1.8 && c.alignedSpend > 0
  );
  const belowRuleSpend = belowRuleCampaigns.reduce((s, c) => s + c.alignedSpend, 0);
  const unattributedOrders = bundle.marketing.missingUtmOrders + bundle.marketing.unresolvedOrders;
  const missingTicketOrderIds = slice.tickets.filter((t) => t.orderId === null).length;

  const commuterFitExposure = commuter.commuterFitRefunds + commuter.commuterFitRevCost;
  const myntraExposure = myntra.myntraExpectationRefunds + myntra.myntraExpectationRevCost;
  const colourExposure = colour.colourMismatchRefunds + colour.colourMismatchRevCost;
  const blockedCogs = operationsView.inventoryRecovery.unitSummary.totalBlockedCogs;
  const gradeBImpairment = operationsView.financialImpact.gradeBImpairmentCost;
  const highRiskCases = customerSaveView.cases.filter(
    (c) => c.risk.category === 'Critical' || c.risk.category === 'High'
  );
  const topRetainedRoasCampaign = [...bundle.marketing.byCampaign]
    .filter((c) => c.returnAdjustedRoas.value !== null && !c.hasSpecMismatchCreative && c.attributedOrders >= 10)
    .sort((a, b) => (b.returnAdjustedRoas.value ?? 0) - (a.returnAdjustedRoas.value ?? 0))[0] ?? null;

  interface RecSeed {
    id: string;
    title: string;
    category: RecommendationCategory;
    horizon: ActionHorizon;
    problemAddressed: string;
    evidence: string;
    evidenceClassification: EvidenceClassification;
    source: string;
    metricName: string;
    numeratorDenominator: string;
    expectedBusinessBenefit: string;
    affectedEntitiesSummary: string;
    financialExposureRupees: number | null;
    financialExposureLabel: string;
    confidence: ConfidenceLevel;
    strategicImportance: 'Critical' | 'High' | 'Medium';
    implementationEffort: ImplementationEffort;
    urgency: 'Immediate' | 'High' | 'Standard';
    recommendedOwner: string;
    successMetric: string;
    baselineValueFormatted: string;
    targetValueFormatted: string;
    measurementPeriod: string;
    validationMethod: string;
    limitations: string;
    financialRationale: string;
    evidenceRationale: string;
    strategicRationale: string;
    urgencyRationale: string;
    evidenceRecords: EvidenceRecordRef[];
    linkedModules: ModuleHandoffTarget[];
  }

  const seeds: RecSeed[] = [
    // 1. Product & Content Accuracy — Immediate Corrective Action
    {
      id: 'REC-01',
      title: 'Standardise Commuter 28L Laptop Spec to 15.6" Across Flagged Ads & PDPs',
      category: 'Product & Content Accuracy',
      horizon: 'Immediate Corrective Action',
      problemAddressed:
        'Agency creatives claiming "up to 16 inches" conflict with the official 15.6-inch Commuter 28L sleeve spec and co-occur with elevated laptop-fit returns.',
      evidence: `${commuter.flagged16Creatives.length} creatives advertise up to 16 inches; ${commuter.commuterLaptopFitReturns.length} Commuter 28L laptop-fit returns (${bundle.products.commuter28LAudit.laptopFitReturnSharePct.formatted} of Commuter 28L customer returns) occurred in window.`,
      evidenceClassification: 'Directly Counted Synthetic Observation',
      source: 'ProductAnalyticsMetrics.commuter28LAudit + ReturnRecord',
      metricName: 'Commuter 28L Laptop-Fit Return Share',
      numeratorDenominator: `${commuter.commuterLaptopFitReturns.length} fit returns / ${commuter.commuterCustReturns.length} Commuter 28L customer returns`,
      expectedBusinessBenefit:
        'Reduce expectation-driven laptop-fit returns and reverse freight waste on Breltz’s flagship revenue SKU.',
      affectedEntitiesSummary: `Commuter 28L · ${commuter.flagged16Creatives.length} flagged creatives · Website & Myntra`,
      financialExposureRupees: commuterFitExposure,
      financialExposureLabel: `${formatInrCompact(commuterFitExposure)} (refunds + reverse logistics)`,
      confidence: computeConfidenceFromSample(commuter.commuterCustReturns.length),
      strategicImportance: 'Critical',
      implementationEffort: 'Low',
      urgency: 'Immediate',
      recommendedOwner: 'Rohan Verma (Product & Merchandising)',
      successMetric: 'Commuter 28L Laptop-Fit Return Rate (%)',
      baselineValueFormatted: bundle.products.commuter28LAudit.laptopFitReturnSharePct.formatted,
      targetValueFormatted: '≤ 12.0% of Commuter returns (validated via holdout)',
      measurementPeriod: '45 days post-update',
      validationMethod:
        'Compare laptop-fit return rate on post-correction Commuter 28L orders vs. pre-change baseline and concurrent control ad sets.',
      limitations:
        'Exact causal reduction requires post-deployment measurement; thick 15.6-inch chassis may still need cm measurements.',
      financialRationale: `${formatInrExact(commuterFitExposure)} measurable refund & reverse-cost exposure on flagship SKU.`,
      evidenceRationale: `Directly counted spec mismatch + ${commuter.commuterLaptopFitReturns.length} fit return lines in window.`,
      strategicRationale: 'Commuter 28L is Breltz’s hero product (~30% website revenue in discovery).',
      urgencyRationale: 'Immediate ad-copy and PDP fix prevents ongoing avoidable returns on every active campaign day.',
      evidenceRecords: [
        ...commuter.flagged16Creatives.slice(0, 2).map((c) => ({
          entityKey: 'creatives' as EntityKey,
          recordId: c.creativeId,
          label: `${c.creativeId} (${c.advertisedClaim})`,
        })),
        ...commuter.commuterLaptopFitReturns.slice(0, 3).map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (Laptop Fit)`,
        })),
      ],
      linkedModules: [
        {
          targetModule: 'product-content-audit',
          label: 'Product & Content Audit',
          description: 'Review Commuter 28L official spec & flagged assets',
          context: { label: 'REC-01: Commuter 28L Spec Alignment', productName: 'Commuter 28L' },
        },
        {
          targetModule: 'marketing-profitability',
          label: 'Marketing Profitability',
          description: 'Review flagged 16-inch creative cohorts',
          context: { label: 'REC-01: Flagged 16-inch Creatives', productName: 'Commuter 28L' },
        },
      ],
    },

    // 2. Return Reduction — Immediate Corrective Action
    {
      id: 'REC-02',
      title: 'Refresh All Outdated Myntra Product Listings With Verified Specs & Dimension Diagrams',
      category: 'Return Reduction',
      horizon: 'Immediate Corrective Action',
      problemAddressed:
        'Myntra carries the highest customer return rate across channels while multiple SKUs display outdated images and missing dimension graphics.',
      evidence: `${myntra.outdatedMyntraRows.length} SKUs have non-current Myntra content; Myntra customer return rate is ${myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A'} with ${myntra.myntraExpectationReturns.length} expectation-gap returns.`,
      evidenceClassification: 'Directly Counted Synthetic Observation',
      source: 'ChannelSummaryRow (Myntra) + ChannelContentConsistency',
      metricName: 'Myntra Customer Return Rate',
      numeratorDenominator: `${myntra.myntraChannel?.customerReturnedOrders ?? 0} / ${myntra.myntraChannel?.eligibleDeliveredOrders ?? 0} eligible delivered Myntra orders`,
      expectedBusinessBenefit:
        'Narrow expectation-gap returns (sizing, dimensions, appearance) on Breltz’s highest-return marketplace.',
      affectedEntitiesSummary: `Myntra · ${myntra.outdatedMyntraRows.length} outdated SKUs`,
      financialExposureRupees: myntraExposure,
      financialExposureLabel: `${formatInrCompact(myntraExposure)} expectation-gap returns`,
      confidence: computeConfidenceFromSample(myntra.myntraCustReturns.length),
      strategicImportance: 'Critical',
      implementationEffort: 'Medium',
      urgency: 'Immediate',
      recommendedOwner: 'Rohan Verma (Product & Merchandising)',
      successMetric: 'Myntra Expectation-Gap Return Rate (%)',
      baselineValueFormatted: myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A',
      targetValueFormatted: '−3.0 to −5.0 pp via staggered catalog rollout',
      measurementPeriod: '45 days post-sync',
      validationMethod:
        'Staggered SKU rollout comparing updated Myntra listings against un-updated control SKUs over matched 45-day cohorts.',
      limitations:
        'Marketplace bracketing norms mean Myntra returns will remain higher than Website/Amazon even after full content parity.',
      financialRationale: `${formatInrExact(myntraExposure)} in Myntra expectation-gap refunds and reverse freight.`,
      evidenceRationale: `Directly counted outdated listing flags (${myntra.outdatedMyntraRows.length} SKUs) and channel return rate.`,
      strategicRationale: 'Directly addresses highest-return channel flagged in executive discovery.',
      urgencyRationale: 'Outdated listings continuously mis-set expectations on every marketplace impression.',
      evidenceRecords: myntra.outdatedMyntraRows.slice(0, 4).map((r) => ({
        entityKey: 'products' as EntityKey,
        recordId: r.productId,
        label: `${r.sku} (Myntra: ${r.myntraStatus})`,
      })),
      linkedModules: [
        {
          targetModule: 'product-content-audit',
          label: 'Product & Content Audit',
          description: 'Inspect outdated Myntra listing matrix',
          context: { label: 'REC-02: Myntra Outdated Listings', channel: 'Myntra' },
        },
        {
          targetModule: 'return-intelligence',
          label: 'Return Intelligence',
          description: 'Inspect Myntra return reason breakdown',
          context: { label: 'REC-02: Myntra Returns', channel: 'Myntra' },
        },
      ],
    },

    // 3. Inventory Recovery — Immediate Corrective Action
    {
      id: 'REC-03',
      title: 'Launch Fast-Track QC & Verified Restocking Lane for Blocked Commuter 28L Stock',
      category: 'Inventory Recovery',
      horizon: 'Immediate Corrective Action',
      problemAddressed:
        'High-velocity Grade A stock remains trapped in reverse transit, dock QC backlog, and post-QC putaway hold while Commuter 28L faces stock-out pressure.',
      evidence: `${operationsView.inventoryRecovery.unitSummary.totalBlockedUnits} units (${formatInrCompact(blockedCogs)} COGS) blocked overall, including ${operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits} Commuter 28L units (${formatInrCompact(operationsView.inventoryRecovery.commuter28LHighlight.blockedCogs)} COGS).`,
      evidenceClassification: 'Directly Counted Synthetic Observation',
      source: 'OperationsIntelligenceView · InventoryRecovery & QC',
      metricName: 'Blocked Reverse Inventory (COGS)',
      numeratorDenominator: `${operationsView.inventoryRecovery.unitSummary.totalBlockedUnits} blocked / ${operationsView.inventoryRecovery.unitSummary.returnedUnits} returned units`,
      expectedBusinessBenefit:
        'Accelerate verified Grade A restocking to release tied-up working capital and reduce preventable flagship stock-outs.',
      affectedEntitiesSummary: 'Breltz Mumbai Warehouse · Commuter 28L & Grade A returns',
      financialExposureRupees: blockedCogs,
      financialExposureLabel: `${formatInrCompact(blockedCogs)} blocked working capital (COGS memo)`,
      confidence: computeConfidenceFromSample(operationsView.tracker.records.length),
      strategicImportance: 'Critical',
      implementationEffort: 'Low',
      urgency: 'Immediate',
      recommendedOwner: 'Farhan Qureshi (Operations & Supply Chain)',
      successMetric: 'Dock-to-Verified-Restock Turnaround (days) & Blocked Commuter Units',
      baselineValueFormatted: `${operationsView.inventoryRecovery.unitSummary.totalBlockedUnits} blocked units · ${operationsView.qcWorkspace.summary.avgQcTurnaroundDays.formatted} QC`,
      targetValueFormatted: '≤ 1.0d dock-to-QC on flagship SKUs',
      measurementPeriod: '30 days operational tracking',
      validationMethod:
        'Measure weekly dock-to-verified-putaway turnaround and blocked Commuter 28L unit count post-lane launch.',
      limitations:
        'Blocked COGS release improves cash liquidity and availability without directly altering P&L expense; Grade A must still pass verification.',
      financialRationale: `${formatInrExact(blockedCogs)} working capital currently unavailable for order fulfilment.`,
      evidenceRationale: `Directly counted unit blockage across ${operationsView.tracker.records.length} operational return records.`,
      strategicRationale: 'Directly eases flagship Commuter 28L availability pressure highlighted by Farhan.',
      urgencyRationale: 'Every extra day in dock/transit extends stock-out exposure.',
      evidenceRecords: operationsView.tracker.records
        .filter((r) => r.isBlockedInReverseOps)
        .slice(0, 4)
        .map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (${r.inventoryDisposition})`,
        })),
      linkedModules: [
        {
          targetModule: 'operations-reverse-logistics',
          label: 'Operations & Reverse Logistics',
          description: 'Inspect blocked inventory funnel & Commuter 28L overlap',
          context: { label: 'REC-03: Fast-Track Grade A Recovery', productName: 'Commuter 28L' },
        },
      ],
    },

    // 4. Marketing Efficiency — Short-Term Experiment
    {
      id: 'REC-04',
      title: 'Reallocate Spend From <1.8x Return-Adjusted ROAS Campaigns to Verified High-Retention Cohorts',
      category: 'Marketing Efficiency',
      horizon: 'Short-Term Experiment',
      problemAddressed:
        'Platform purchase ROAS obscures refund leakage; multiple campaigns underperform Breltz’s 1.8x return-adjusted guardrail.',
      evidence: `${belowRuleCampaigns.length} campaigns (${formatInrCompact(belowRuleSpend)} sample-aligned spend) fall below 1.8x return-adjusted ROAS; overall return-adjusted ROAS is ${bundle.marketing.returnAdjustedRoas.formatted}.`,
      evidenceClassification: 'Modelled Financial Assumption',
      source: 'AnalyticsBundle · MarketingMetrics (FIN-ASSUMP-05)',
      metricName: 'Return-Adjusted ROAS',
      numeratorDenominator: `${formatInrCompact(bundle.marketing.attributedRetainedRevenue)} retained / ${formatInrCompact(bundle.marketing.totalAlignedSpend)} aligned spend`,
      expectedBusinessBenefit:
        'Improve marketing contribution efficiency by shifting budget away from high-return ad sets toward lower-return campaigns.',
      affectedEntitiesSummary: `${belowRuleCampaigns.length} below-threshold campaigns · Meta, Google, Amazon Ads`,
      financialExposureRupees: belowRuleSpend,
      financialExposureLabel: `${formatInrCompact(belowRuleSpend)} aligned spend below 1.8x rule`,
      confidence: computeConfidenceFromSample(
        bundle.marketing.attributedOrderCount,
        unattributedOrders > 0
      ),
      strategicImportance: 'High',
      implementationEffort: 'Medium',
      urgency: 'High',
      recommendedOwner: 'Sneha Kulkarni (Growth & Marketing)',
      successMetric: 'Blended Return-Adjusted ROAS & Contribution After Marketing (%)',
      baselineValueFormatted: bundle.marketing.returnAdjustedRoas.formatted,
      targetValueFormatted: '≥ +0.25x lift in validated 30-day holdout',
      measurementPeriod: '30 days (including 14-day return lag)',
      validationMethod:
        'Controlled 30-day budget shift test with 14-day post-click return maturation before declaring campaign winners.',
      limitations:
        'Missing UTM orders reduce attribution precision; reallocation must respect diminishing marginal returns on top campaigns.',
      financialRationale: `${formatInrExact(belowRuleSpend)} sample-aligned spend currently underperforming 1.8x return-adjusted threshold.`,
      evidenceRationale: `Grounded in campaign-level retained revenue, discounted for ${unattributedOrders} unattributed orders.`,
      strategicRationale: 'Core lever for scaling profitably without inflating return-rate drag.',
      urgencyRationale: 'Ongoing ad spend continues daily until campaign rules incorporate return lag.',
      evidenceRecords: belowRuleCampaigns.slice(0, 4).map((c) => ({
        entityKey: 'campaigns' as EntityKey,
        recordId: c.campaignId,
        label: `${c.campaignId} (${c.returnAdjustedRoas.formatted})`,
      })),
      linkedModules: [
        {
          targetModule: 'marketing-profitability',
          label: 'Marketing Profitability',
          description: 'Inspect campaign ROAS table & reallocation candidates',
          context: { label: 'REC-04: Return-Adjusted Budget Reallocation' },
        },
      ],
    },

    // 5. Return Reduction / Colour — Short-Term Experiment
    {
      id: 'REC-05',
      title: 'Test Natural-Light Photography & Fabric Swatch Cards for Dusty Rose & Sage Green',
      category: 'Product & Content Accuracy',
      horizon: 'Short-Term Experiment',
      problemAddressed:
        'Dusty Rose and Sage Green experience elevated Colour Mismatch returns despite completed QC inspections showing minimal structural defects.',
      evidence: `${colour.colourMismatchReturns.length} Colour Mismatch returns (${formatInrCompact(colourExposure)} exposure) across Dusty Rose & Sage Green; only ${colour.colourStructuralDefects}/${colour.colourQcInspections.length} inspected units had structural defects.`,
      evidenceClassification: 'Unverified Hypothesis',
      source: 'ProductAnalyticsMetrics.byColour + QcInspection + SupportTicket',
      metricName: 'Dusty Rose & Sage Green Colour-Mismatch Returns',
      numeratorDenominator: `${colour.colourMismatchReturns.length} colour-mismatch / ${colour.colourReturns.length} Dusty Rose & Sage Green returns`,
      expectedBusinessBenefit:
        'Test whether neutral daylight imagery narrows perceived shade expectations without falsely blaming manufacturing dye quality.',
      affectedEntitiesSummary: 'Dusty Rose & Sage Green SKUs · Website PDP & Creator Reels',
      financialExposureRupees: colourExposure,
      financialExposureLabel: `${formatInrCompact(colourExposure)} (refunds + reverse logistics)`,
      confidence: computeConfidenceFromSample(colour.colourMismatchReturns.length, true, true),
      strategicImportance: 'High',
      implementationEffort: 'Low',
      urgency: 'High',
      recommendedOwner: 'Rohan Verma (Product & Merchandising)',
      successMetric: 'Colour-Mismatch Return Share on Dusty Rose & Sage Green (%)',
      baselineValueFormatted: safePercent(
        colour.colourMismatchReturns.length,
        colour.colourReturns.length,
        1
      ).formatted,
      targetValueFormatted: '−20% to −30% relative reduction in A/B gallery test',
      measurementPeriod: '45 days A/B PDP test',
      validationMethod:
        'Split-traffic PDP gallery experiment comparing studio-only photos vs. natural-light + fabric-swatch comparison tiles.',
      limitations:
        'Unverified hypothesis: device display variation and subjective preference remain uncontrolled variables.',
      financialRationale: `${formatInrExact(colourExposure)} directly associated with Dusty Rose & Sage Green colour-mismatch returns.`,
      evidenceRationale: 'Hypothesis supported by colour return clustering and clean QC condition.',
      strategicRationale: 'Protects expansion of lifestyle colourways without sacrificing return targets.',
      urgencyRationale: 'Low-effort creative reshoot can validate quickly before peak seasonal spend.',
      evidenceRecords: colour.colourMismatchReturns.slice(0, 4).map((r) => ({
        entityKey: 'returns' as EntityKey,
        recordId: r.returnId,
        label: `${r.returnId} (Colour Mismatch)`,
      })),
      linkedModules: [
        {
          targetModule: 'product-content-audit',
          label: 'Product & Content Audit',
          description: 'Inspect Dusty Rose & Sage Green return metrics',
          context: { label: 'REC-05: Natural-Light Colour Gallery Test', colour: 'Dusty Rose' },
        },
      ],
    },

    // 6. Customer Experience — Short-Term Experiment
    {
      id: 'REC-06',
      title: 'Run Randomized Pre-Return WhatsApp Sizing & Exchange Holdout Pilot',
      category: 'Customer Experience',
      horizon: 'Short-Term Experiment',
      problemAddressed:
        'Pre-return sizing and colour inquiries are handled reactively without a controlled design to verify whether proactive guidance reduces avoidable returns.',
      evidence: `${highRiskCases.length} high-risk support cases active across ${slice.tickets.length} tickets; observational guidance outcomes cannot prove causal return prevention without a control group.`,
      evidenceClassification: 'Unverified Hypothesis',
      source: 'CustomerSaveCentreView · SupportTicket Queue',
      metricName: 'Verified 21-Day Post-Ticket Return Rate (Treatment vs Control)',
      numeratorDenominator: `${highRiskCases.length} high-risk cases / ${slice.tickets.length} active tickets`,
      expectedBusinessBenefit:
        'Establish statistically valid save lift on avoidable fit/colour inquiries while improving customer resolution speed.',
      affectedEntitiesSummary: 'Website & Marketplace CX · Freshdesk & WhatsApp Support',
      financialExposureRupees: highRiskCases.reduce((s, c) => s + (c.orderValue ?? 0), 0) || null,
      financialExposureLabel:
        highRiskCases.length > 0
          ? `${formatInrCompact(highRiskCases.reduce((s, c) => s + (c.orderValue ?? 0), 0))} order value in high-risk queue`
          : 'Not measurable in empty slice',
      confidence: computeConfidenceFromSample(highRiskCases.length, missingTicketOrderIds > 0, true),
      strategicImportance: 'High',
      implementationEffort: 'Medium',
      urgency: 'Standard',
      recommendedOwner: 'Pooja Iyer (Customer Experience)',
      successMetric: 'Incremental Return-Rate Difference (Treatment − Holdout Control)',
      baselineValueFormatted: `${highRiskCases.length} high-risk tickets`,
      targetValueFormatted: 'Statistically significant ≥3 pp reduction vs. holdout',
      measurementPeriod: '6 weeks randomized holdout',
      validationMethod:
        '50/50 randomized ticket holdout assigning proactive sizing/exchange workflows to treatment and standard SLA to control.',
      limitations:
        'Must never claim causal return prevention prior to holdout completion; requires Order ID capture.',
      financialRationale: 'High-risk support orders represent meaningful preventable refund exposure.',
      evidenceRationale: 'Explicitly classified as an Unverified Hypothesis pending holdout trial.',
      strategicRationale: 'Creates repeatable pre-return save capability requested by CX leadership.',
      urgencyRationale: 'Standard experiment cadence once Order ID intake hygiene is live.',
      evidenceRecords: highRiskCases.slice(0, 4).map((c) => ({
        entityKey: 'supportTickets' as EntityKey,
        recordId: c.primaryTicketId,
        label: `${c.primaryTicketId} (${c.issueClassification.category})`,
      })),
      linkedModules: [
        {
          targetModule: 'customer-save-centre',
          label: 'Customer Save Centre',
          description: 'Open high-risk queue & intervention templates',
          context: { label: 'REC-06: Randomized CX Save Holdout Pilot' },
        },
      ],
    },

    // 7. Operations Efficiency — Medium-Term Improvement
    {
      id: 'REC-07',
      title: 'Enforce Courier Pickup SLAs (<48h) & Grade B Refurbishment Standard Operating Procedures',
      category: 'Operations Efficiency',
      horizon: 'Medium-Term Improvement',
      problemAddressed:
        'Delayed reverse pickups (>3d) and Grade B refurbishment downgrades inflate reverse freight costs and incur 40% COGS impairments.',
      evidence: `${operationsView.tracker.delaySummary.delayedPickupCount} overdue pickups (>3d), ${formatInrCompact(operationsView.financialImpact.totalReverseLogisticsCost)} reverse logistics spend, and ${formatInrCompact(gradeBImpairment)} Grade B COGS impairment (${operationsView.qcWorkspace.summary.gradeBUnits} units).`,
      evidenceClassification: 'Directly Counted Synthetic Observation',
      source: 'OperationsIntelligenceView · Tracker & Financial Impact',
      metricName: 'Reverse Transit SLA & Grade B Impairment',
      numeratorDenominator: `${operationsView.tracker.delaySummary.delayedPickupCount} overdue pickups · ${operationsView.qcWorkspace.summary.gradeBUnits} Grade B units`,
      expectedBusinessBenefit:
        'Compress reverse pickup/transit cycle by 1–3 days and tighten protective inner packaging to limit Grade A → Grade B downgrades.',
      affectedEntitiesSummary: 'Courier Partners & Warehouse Receiving / QC Bench',
      financialExposureRupees: operationsView.financialImpact.totalReverseLogisticsCost + gradeBImpairment,
      financialExposureLabel: `${formatInrCompact(operationsView.financialImpact.totalReverseLogisticsCost + gradeBImpairment)} (reverse ops + Grade B impairment)`,
      confidence: computeConfidenceFromSample(operationsView.tracker.records.length),
      strategicImportance: 'High',
      implementationEffort: 'Medium',
      urgency: 'High',
      recommendedOwner: 'Farhan Qureshi (Operations & Supply Chain)',
      successMetric: 'Avg Reverse Transit Days & Grade B Share of Inspected QC (%)',
      baselineValueFormatted: `${operationsView.commandCentre.kpis.find((k) => k.id === 'OPS-KPI-12')?.value ?? 'N/A'} transit · ${operationsView.qcWorkspace.summary.gradeBRate.formatted} Grade B`,
      targetValueFormatted: '≤ 7.0d transit · Grade B ≤ 18%',
      measurementPeriod: '60 days courier & packaging cycle',
      validationMethod:
        'Track weekly courier pickup-to-dock days and completed QC Grade B incidence before and after packaging SOP rollout.',
      limitations:
        'Standalone refurbishment labour/material costs are excluded in v2.1.0 (FIN-ASSUMP-07) and must be tracked separately during pilot.',
      financialRationale: `${formatInrExact(operationsView.financialImpact.totalReverseLogisticsCost + gradeBImpairment)} combined reverse-logistics & Grade B impairment exposure.`,
      evidenceRationale: 'Directly observed from ReverseLogistics and completed QC records.',
      strategicRationale: 'Improves both unit contribution margin and inventory turn speed.',
      urgencyRationale: 'Medium-term carrier SLA renegotiation and packaging procurement cycle.',
      evidenceRecords: operationsView.tracker.records
        .filter((r) => r.qcGrade === 'Grade B' || r.isPickupDelayed)
        .slice(0, 4)
        .map((r) => ({
          entityKey: 'returns' as EntityKey,
          recordId: r.returnId,
          label: `${r.returnId} (${r.qcGrade ?? r.lifecycleStage})`,
        })),
      linkedModules: [
        {
          targetModule: 'operations-reverse-logistics',
          label: 'Operations & Reverse Logistics',
          description: 'Inspect courier delay summary & Grade B QC breakdown',
          context: { label: 'REC-07: Courier SLA & Grade B SOPs' },
        },
      ],
    },

    // 8. Data Quality & Governance — Medium-Term Improvement
    {
      id: 'REC-08',
      title: 'Enforce Mandatory UTM Tagging & Order ID Capture Across Marketing and CX Intake',
      category: 'Data Quality & Governance',
      horizon: 'Medium-Term Improvement',
      problemAddressed:
        'Unattributed orders (Missing UTM / Unresolved) and support tickets missing Order IDs create blind spots in campaign profitability and return-save attribution.',
      evidence: `${unattributedOrders} orders (${safePercent(unattributedOrders, slice.orders.length, 1).formatted}) lack resolved UTM attribution and ${missingTicketOrderIds} support tickets (${safePercent(missingTicketOrderIds, slice.tickets.length, 1).formatted}) omit Order ID.`,
      evidenceClassification: 'Directly Counted Synthetic Observation',
      source: 'AnalyticsBundle · ReconciliationReport & Data Quality Indicators',
      metricName: 'Attribution & Ticket Order-ID Coverage',
      numeratorDenominator: `${unattributedOrders} unattributed orders · ${missingTicketOrderIds} unlinked tickets`,
      expectedBusinessBenefit:
        'Raise decision confidence across marketing budget reallocation and customer-save ROI experiments without misclassifying Missing UTM as Organic.',
      affectedEntitiesSummary: 'Shopify UTM Capture · Meta/Creator Links · Freshdesk & WhatsApp Intake',
      financialExposureRupees: null,
      financialExposureLabel: 'Governance enabler (unquantified indirect exposure)',
      confidence: computeConfidenceFromSample(slice.orders.length),
      strategicImportance: 'High',
      implementationEffort: 'Medium',
      urgency: 'High',
      recommendedOwner: 'Meera Nair (Data & Analytics Governance)',
      successMetric: 'Attribution Coverage (%) & Support Ticket Order-ID Linkage (%)',
      baselineValueFormatted: `${bundle.marketing.attributionCoveragePct.formatted} UTM · ${safePercent(slice.tickets.length - missingTicketOrderIds, slice.tickets.length, 1).formatted} tickets linked`,
      targetValueFormatted: '≥ 92% UTM coverage · ≥ 95% ticket Order ID linkage',
      measurementPeriod: '60 days instrumentation rollout',
      validationMethod:
        'Weekly automated reconciliation audit in Settings & Governance verifying reduction in Missing UTM and unlinked ticket counts.',
      limitations:
        'Privacy/browser stripping will leave a residual unattributed tail that must remain explicitly labelled Missing UTM / Unresolved.',
      financialRationale: 'Indirect financial enabler required to trust campaign scaling and CX ROI.',
      evidenceRationale: `Directly audited in reconciliation report across ${slice.orders.length} orders and ${slice.tickets.length} tickets.`,
      strategicRationale: 'Foundational requirement before automating any growth or CX investment decisions.',
      urgencyRationale: 'Should ship ahead of or alongside major budget reallocation experiments.',
      evidenceRecords: slice.tickets
        .filter((t) => t.orderId === null)
        .slice(0, 4)
        .map((t) => ({
          entityKey: 'supportTickets' as EntityKey,
          recordId: t.ticketId,
          label: `${t.ticketId} (Missing Order ID)`,
        })),
      linkedModules: [
        {
          targetModule: 'settings-governance',
          label: 'Settings & Governance',
          description: 'Review data quality warnings & reconciliation ledger',
          context: { label: 'REC-08: UTM & Order-ID Data Hygiene' },
        },
      ],
    },

    // 9. Revenue Growth — Long-Term Strategic Initiative
    {
      id: 'REC-09',
      title: 'Scale High-Retention Website & Verified-Spec Product Lines After Return Guardrails Pass',
      category: 'Revenue Growth',
      horizon: 'Long-Term Strategic Initiative',
      problemAddressed:
        'Growing topline before resolving spec conflicts and return leakage amplifies refund and reverse-logistics drag; sustainable growth requires scaling proven low-return, high-retained-ROAS cohorts.',
      evidence: topRetainedRoasCampaign
        ? `Top verified-spec campaign ${topRetainedRoasCampaign.campaignId} (${topRetainedRoasCampaign.platform}) achieves ${topRetainedRoasCampaign.returnAdjustedRoas.formatted} return-adjusted ROAS with ${topRetainedRoasCampaign.returnRate.formatted} return rate across ${topRetainedRoasCampaign.attributedOrders} orders.`
        : `Active window retained revenue is ${formatInrCompact(bundle.contribution.retainedRevenue)} across ${bundle.commerce.eligibleDeliveredOrderCount} eligible delivered orders.`,
      evidenceClassification: 'Directly Counted Synthetic Observation',
      source: 'AnalyticsBundle · MarketingMetrics & ProductPerformance',
      metricName: 'Retained Revenue & Contribution After Marketing',
      numeratorDenominator: `${formatInrCompact(bundle.contribution.retainedRevenue)} retained / ${formatInrCompact(bundle.contribution.deliveredNetOrderRevenue)} delivered net revenue`,
      expectedBusinessBenefit:
        'Expand profitable retained revenue once Website customer return rate trends reliably below 12% and flagship stock recovery stabilizes.',
      affectedEntitiesSummary: topRetainedRoasCampaign
        ? `${topRetainedRoasCampaign.campaignId} (${topRetainedRoasCampaign.platform}) · Verified-Spec Website SKUs`
        : 'Website & Amazon Verified-Spec SKUs',
      financialExposureRupees: Math.round(bundle.contribution.retainedRevenue * 0.12),
      financialExposureLabel: `${formatInrCompact(bundle.contribution.retainedRevenue)} active retained revenue base`,
      confidence: computeConfidenceFromSample(bundle.commerce.eligibleDeliveredOrderCount),
      strategicImportance: 'High',
      implementationEffort: 'High',
      urgency: 'Standard',
      recommendedOwner: 'Aditya Menon (CEO)',
      successMetric: 'Retained Revenue Growth (%) at ≥18% Contribution Margin After Marketing',
      baselineValueFormatted: `${formatInrCompact(bundle.contribution.retainedRevenue)} · ${bundle.contribution.contributionAfterMarketingPct.formatted} margin`,
      targetValueFormatted: 'Sustained retained growth with Website returns < 12%',
      measurementPeriod: '2 quarters (180 days)',
      validationMethod:
        'Stage-gated quarterly growth review conditioned on verified post-action return-rate reduction and clean attribution coverage.',
      limitations:
        'Long-term expansion depends on inventory supply capacity and validated diminishing-returns curves on paid channels.',
      financialRationale: 'Substantial retained revenue upside once return-rate friction is contained.',
      evidenceRationale: 'Grounded in observed campaign return-adjusted ROAS and retained revenue base.',
      strategicRationale: 'Directly serves CEO objective of reducing website returns below 12% without destroying growth.',
      urgencyRationale: 'Sequenced intentionally behind immediate spec, listing, and QC corrective actions.',
      evidenceRecords: topRetainedRoasCampaign
        ? [
            {
              entityKey: 'campaigns',
              recordId: topRetainedRoasCampaign.campaignId,
              label: `${topRetainedRoasCampaign.campaignId} (${topRetainedRoasCampaign.returnAdjustedRoas.formatted})`,
            },
          ]
        : [],
      linkedModules: [
        {
          targetModule: 'executive-overview',
          label: 'Executive Overview',
          description: 'Review retained revenue & contribution trajectory',
          context: { label: 'REC-09: Profitable Growth Scaling Gate' },
        },
        {
          targetModule: 'marketing-profitability',
          label: 'Marketing Profitability',
          description: 'Inspect top return-adjusted ROAS campaigns',
          context: {
            label: 'REC-09: High-Retention Growth Campaigns',
            campaignId: topRetainedRoasCampaign?.campaignId,
          },
        },
      ],
    },
  ];

  const items: RecommendationItem[] = seeds.map((seed) => {
    const { scoringBreakdown, compositePriorityScore } = scoreRecommendationFactors({
      financialExposureRupees: seed.financialExposureRupees,
      confidence: seed.confidence,
      strategicImportance: seed.strategicImportance,
      urgency: seed.urgency,
      implementationEffort: seed.implementationEffort,
      financialRationale: seed.financialRationale,
      evidenceRationale: seed.evidenceRationale,
      strategicRationale: seed.strategicRationale,
      urgencyRationale: seed.urgencyRationale,
    });

    const mut = workflowMutations[seed.id];

    return {
      id: seed.id,
      title: seed.title,
      category: seed.category,
      horizon: seed.horizon,
      problemAddressed: seed.problemAddressed,
      evidence: seed.evidence,
      evidenceClassification: seed.evidenceClassification,
      source: seed.source,
      reportingWindow,
      metricName: seed.metricName,
      numeratorDenominator: seed.numeratorDenominator,
      expectedBusinessBenefit: seed.expectedBusinessBenefit,
      affectedEntitiesSummary: seed.affectedEntitiesSummary,
      financialExposureRupees: seed.financialExposureRupees,
      financialExposureLabel: seed.financialExposureLabel,
      confidence: seed.confidence,
      strategicImportance: seed.strategicImportance,
      implementationEffort: seed.implementationEffort,
      urgency: seed.urgency,
      recommendedOwner: seed.recommendedOwner,
      successMetric: seed.successMetric,
      baselineValueFormatted: seed.baselineValueFormatted,
      targetValueFormatted: seed.targetValueFormatted,
      measurementPeriod: seed.measurementPeriod,
      validationMethod: seed.validationMethod,
      limitations: seed.limitations,
      scoringBreakdown,
      compositePriorityScore,
      evidenceRecords: seed.evidenceRecords,
      linkedModules: seed.linkedModules,
      workflowStatus: mut?.workflowStatus ?? 'Pending Review',
      assignedOwner: mut?.assignedOwner ?? seed.recommendedOwner,
      managementNote: mut?.managementNote ?? '',
      actionCreated: mut?.actionCreated ?? false,
      actionCompleted: mut?.actionCompleted ?? false,
    };
  });

  // Deterministic descending rank by composite score, tie-breaking strictly by ID
  items.sort(
    (a, b) => b.compositePriorityScore - a.compositePriorityScore || a.id.localeCompare(b.id)
  );

  return items;
}

// ============================================================================
// SELECTOR 4 — computeOpportunityRelationships (CROSS-FUNCTIONAL CHAINS)
// ============================================================================

export function computeOpportunityRelationships(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  provided?: Partial<AiModuleSupportViews>
): CrossFunctionalOpportunity[] {
  const { startDate, endDate } = bundle.filters.dateWindow;
  const reportingWindow = `${startDate} → ${endDate}`;
  const { operationsView } = getSupportViews(bundle, slice, indexed, provided);

  const commuter = collectCommuterMetrics(bundle, slice, indexed);
  const colour = collectColourMetrics(bundle, slice, indexed);
  const myntra = collectMyntraMetrics(bundle, slice, indexed);

  const firstCommuterCreative = commuter.flagged16Creatives[0] ?? null;
  const firstCommuterReturn = commuter.commuterLaptopFitReturns[0] ?? null;
  const firstCommuterTicket =
    slice.tickets.find((t) => t.issueCategory === 'Laptop Fit') ?? null;

  const firstColourReturn = colour.colourMismatchReturns[0] ?? null;
  const firstColourTicket =
    slice.tickets.find((t) => t.issueCategory === 'Colour Mismatch') ?? null;
  const firstColourCreative =
    bundle.marketing.byCreative.find((c) =>
      c.promotedColour.toLowerCase().includes('dusty rose')
    ) ?? null;

  const firstOutdatedMyntra = myntra.outdatedMyntraRows[0] ?? null;
  const firstMyntraReturn = myntra.myntraExpectationReturns[0] ?? null;

  const rtoLines = operationsView.tracker.records.filter((r) => r.returnType === 'Courier RTO');
  const firstRto = rtoLines[0] ?? null;

  return [
    // 1. Commuter 28L end-to-end chain
    {
      id: 'OPP-COMMUTER-28L',
      title: 'Commuter 28L: Ad Claim → Laptop-Fit Return → Reverse Ops → Inventory Blockage → Margin Impact',
      summary:
        'Connects conflicting 16-inch marketing claims against the 15.6-inch official spec through customer complaints, returns, warehouse QC, Commuter stock blockage, and financial leakage.',
      reportingWindow,
      originatingEvidence: `${commuter.flagged16Creatives.length} creatives advertise up to 16 inches vs. official 15.6" spec (${commuter.commuterLaptopFitReturns.length} laptop-fit returns in window).`,
      connectedEntityCount:
        commuter.flagged16Creatives.length +
        commuter.commuterLaptopFitReturns.length +
        operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits,
      missingRelationshipNote:
        'Unattributed orders without a linked creativeId are NOT inferred back to 16-inch creatives; only explicit foreign-key links are shown.',
      affectedDepartments: [
        'Growth & Marketing',
        'Product & Content',
        'Customer Experience',
        'Operations & Warehouse QC',
        'Finance / Executive',
      ],
      relatedKpis: [
        {
          label: 'Laptop-Fit Share',
          value: bundle.products.commuter28LAudit.laptopFitReturnSharePct.formatted,
        },
        {
          label: 'Blocked Commuter Units',
          value: `${operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits} units`,
        },
        {
          label: 'Fit Refund + Reverse Cost',
          value: formatInrCompact(commuter.commuterFitRefunds + commuter.commuterFitRevCost),
        },
      ],
      operationalConsequences: `${operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits} Commuter 28L units (${formatInrCompact(operationsView.inventoryRecovery.commuter28LHighlight.blockedCogs)} COGS) sit blocked in reverse transit / QC / putaway hold while Grade A units await verification.`,
      financialImplications: `${formatInrCompact(commuter.commuterFitRefunds)} customer refunds + ${formatInrCompact(commuter.commuterFitRevCost)} reverse logistics + ${formatInrCompact(operationsView.inventoryRecovery.commuter28LHighlight.blockedCogs)} tied-up working capital (memo).`,
      recommendedIntervention:
        'Align all Commuter 28L ads and PDPs to 15.6" (with cm dimensions) and fast-track Commuter dock-to-putaway verification.',
      confidence: computeConfidenceFromSample(commuter.commuterCustReturns.length),
      steps: [
        {
          stepNumber: 1,
          department: 'Marketing',
          stageLabel: '16" Creative Claim',
          observedSignal: `${commuter.flagged16Creatives.length} creatives advertise 16" laptop fit (${commuter.flagged16Orders} attributed orders).`,
          metricValue: `${commuter.flagged16Creatives.length} creatives`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'marketing-profitability',
            label: 'Marketing Profitability',
            description: 'Inspect flagged Commuter 28L creatives',
            context: { label: 'Commuter 28L Flagged Creatives', productName: 'Commuter 28L' },
          },
          recordRef: firstCommuterCreative
            ? {
                entityKey: 'creatives',
                recordId: firstCommuterCreative.creativeId,
                label: firstCommuterCreative.creativeId,
              }
            : null,
        },
        {
          stepNumber: 2,
          department: 'Product & CX',
          stageLabel: 'Expectation & Fit Complaint',
          observedSignal: `Official spec is 15.6"; ${slice.tickets.filter((t) => t.issueCategory === 'Laptop Fit').length} support tickets log laptop-fit friction.`,
          metricValue: `${slice.tickets.filter((t) => t.issueCategory === 'Laptop Fit').length} tickets`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'customer-save-centre',
            label: 'Customer Save Centre',
            description: 'Inspect Laptop Fit support tickets',
            context: { label: 'Laptop Fit CX Tickets', productName: 'Commuter 28L' },
          },
          recordRef: firstCommuterTicket
            ? {
                entityKey: 'supportTickets',
                recordId: firstCommuterTicket.ticketId,
                label: firstCommuterTicket.ticketId,
              }
            : null,
        },
        {
          stepNumber: 3,
          department: 'Returns',
          stageLabel: 'Customer Return Triggered',
          observedSignal: `${commuter.commuterLaptopFitReturns.length} Commuter 28L customer return lines cite Laptop Fit Issue.`,
          metricValue: `${commuter.commuterLaptopFitReturns.length} returns`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'return-intelligence',
            label: 'Return Intelligence',
            description: 'Inspect Commuter 28L laptop-fit returns',
            context: {
              label: 'Commuter 28L Laptop Fit Returns',
              productName: 'Commuter 28L',
              reason: 'Laptop Fit Issue',
            },
          },
          recordRef: firstCommuterReturn
            ? {
                entityKey: 'returns',
                recordId: firstCommuterReturn.returnId,
                label: firstCommuterReturn.returnId,
              }
            : null,
        },
        {
          stepNumber: 4,
          department: 'Operations & QC',
          stageLabel: 'Reverse Transit, QC & Blockage',
          observedSignal: `${operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits} Commuter 28L units currently blocked (${formatInrCompact(operationsView.inventoryRecovery.commuter28LHighlight.blockedCogs)} COGS).`,
          metricValue: `${operationsView.inventoryRecovery.commuter28LHighlight.blockedUnits} blocked`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'operations-reverse-logistics',
            label: 'Operations & Reverse Logistics',
            description: 'Inspect Commuter 28L blocked inventory & QC',
            context: { label: 'Commuter 28L Reverse Pipeline', productName: 'Commuter 28L' },
          },
          recordRef: firstCommuterReturn
            ? {
                entityKey: 'returns',
                recordId: firstCommuterReturn.returnId,
                label: firstCommuterReturn.returnId,
              }
            : null,
        },
        {
          stepNumber: 5,
          department: 'Finance',
          stageLabel: 'Contribution Margin Impact',
          observedSignal: `Direct refund & reverse-freight leakage of ${formatInrCompact(commuter.commuterFitRefunds + commuter.commuterFitRevCost)} plus Grade B/NR write-downs.`,
          metricValue: formatInrCompact(commuter.commuterFitRefunds + commuter.commuterFitRevCost),
          classification: 'Modelled Financial Assumption',
          targetModule: {
            targetModule: 'executive-overview',
            label: 'Executive Overview',
            description: 'Inspect portfolio contribution margin bridge',
            context: { label: 'Commuter 28L Margin Impact', productName: 'Commuter 28L' },
          },
          recordRef: null,
        },
      ],
      evidenceRecords: commuter.commuterLaptopFitReturns.slice(0, 4).map((r) => ({
        entityKey: 'returns' as EntityKey,
        recordId: r.returnId,
        label: `${r.returnId} (Commuter Fit)`,
      })),
      primaryHandoff: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Open Commuter 28L full audit',
        context: { label: 'OPP-COMMUTER-28L', productName: 'Commuter 28L' },
      },
    },

    // 2. Dusty Rose & Sage Green colour expectation chain
    {
      id: 'OPP-DUSTY-ROSE-COLOUR',
      title: 'Dusty Rose & Sage Green: Lifestyle Photography → Colour Expectation → Return → QC → Refund',
      summary:
        'Connects lifestyle/creator visuals to shade-expectation complaints, Colour Mismatch returns, Grade A/B warehouse QC, and customer experience friction without blaming manufacturing quality.',
      reportingWindow,
      originatingEvidence: `${colour.colourMismatchReturns.length} Colour Mismatch returns across Dusty Rose & Sage Green (${slice.tickets.filter((t) => t.issueCategory === 'Colour Mismatch').length} colour support tickets).`,
      connectedEntityCount:
        colour.colourMismatchReturns.length + colour.colourQcInspections.length,
      missingRelationshipNote:
        'Support tickets without an Order ID are counted separately and never guessed onto specific orders; no dye-lot defect link exists.',
      affectedDepartments: [
        'Growth & Creator Marketing',
        'Product Photography',
        'Customer Experience',
        'Warehouse QC',
      ],
      relatedKpis: [
        {
          label: 'Dusty Rose Return Rate',
          value: colour.dustyRoseRow?.customerReturnRate.formatted ?? 'N/A',
        },
        {
          label: 'Sage Green Return Rate',
          value: colour.sageGreenRow?.customerReturnRate.formatted ?? 'N/A',
        },
        {
          label: 'Colour Return Exposure',
          value: formatInrCompact(colour.colourMismatchRefunds + colour.colourMismatchRevCost),
        },
      ],
      operationalConsequences: `Returned bags predominantly pass QC without structural defects (${colour.colourStructuralDefects} defects out of ${colour.colourQcInspections.length} inspected), creating avoidable handling and restocking churn.`,
      financialImplications: `${formatInrCompact(colour.colourMismatchRefunds)} refunds + ${formatInrCompact(colour.colourMismatchRevCost)} reverse logistics.`,
      recommendedIntervention:
        'Test neutral natural-light product photos & swatch cards on Dusty Rose and Sage Green PDPs and creator briefs.',
      confidence: computeConfidenceFromSample(colour.colourMismatchReturns.length, true, true),
      steps: [
        {
          stepNumber: 1,
          department: 'Creator & PDP Content',
          stageLabel: 'Lighting & Shade Expectation',
          observedSignal: 'Qualitative discovery feedback flags brighter perceived shade in creator reels vs. natural light (hypothesis).',
          metricValue: firstColourCreative ? firstColourCreative.creativeId : 'PDP / Reels',
          classification: 'Unverified Hypothesis',
          targetModule: {
            targetModule: 'marketing-profitability',
            label: 'Marketing Profitability',
            description: 'Inspect Dusty Rose creator creatives',
            context: { label: 'Dusty Rose Creator Assets', colour: 'Dusty Rose' },
          },
          recordRef: firstColourCreative
            ? {
                entityKey: 'creatives',
                recordId: firstColourCreative.creativeId,
                label: firstColourCreative.creativeId,
              }
            : null,
        },
        {
          stepNumber: 2,
          department: 'Customer Experience',
          stageLabel: 'Colour Complaint Ticket',
          observedSignal: `${slice.tickets.filter((t) => t.issueCategory === 'Colour Mismatch').length} active tickets report colour expectation gap.`,
          metricValue: `${slice.tickets.filter((t) => t.issueCategory === 'Colour Mismatch').length} tickets`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'customer-save-centre',
            label: 'Customer Save Centre',
            description: 'Inspect colour mismatch CX queue',
            context: { label: 'Colour Mismatch CX Tickets', colour: 'Dusty Rose' },
          },
          recordRef: firstColourTicket
            ? {
                entityKey: 'supportTickets',
                recordId: firstColourTicket.ticketId,
                label: firstColourTicket.ticketId,
              }
            : null,
        },
        {
          stepNumber: 3,
          department: 'Returns & Refunds',
          stageLabel: 'Colour Mismatch Return',
          observedSignal: `${colour.colourMismatchReturns.length} Dusty Rose / Sage Green returns cite Colour Mismatch (${formatInrCompact(colour.colourMismatchRefunds)} refunds).`,
          metricValue: `${colour.colourMismatchReturns.length} returns`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'return-intelligence',
            label: 'Return Intelligence',
            description: 'Inspect Colour Mismatch returns',
            context: { label: 'Colour Mismatch Return Cohort', reason: 'Colour Mismatch' },
          },
          recordRef: firstColourReturn
            ? {
                entityKey: 'returns',
                recordId: firstColourReturn.returnId,
                label: firstColourReturn.returnId,
              }
            : null,
        },
        {
          stepNumber: 4,
          department: 'Warehouse QC',
          stageLabel: 'QC Inspection (Non-Manufacturing)',
          observedSignal: `${colour.colourQcInspections.length} inspected; ${colour.colourStructuralDefects} structural defects (no evidence of factory dye fault).`,
          metricValue: `${colour.colourQcInspections.length} graded`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'operations-reverse-logistics',
            label: 'Operations & Reverse Logistics',
            description: 'Inspect warehouse QC condition records',
            context: { label: 'Colour Return QC Outcomes' },
          },
          recordRef: firstColourReturn
            ? {
                entityKey: 'returns',
                recordId: firstColourReturn.returnId,
                label: firstColourReturn.returnId,
              }
            : null,
        },
      ],
      evidenceRecords: colour.colourMismatchReturns.slice(0, 4).map((r) => ({
        entityKey: 'returns' as EntityKey,
        recordId: r.returnId,
        label: `${r.returnId} (Colour)`,
      })),
      primaryHandoff: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Open Colour Performance Audit',
        context: { label: 'OPP-DUSTY-ROSE-COLOUR', colour: 'Dusty Rose' },
      },
    },

    // 3. Myntra outdated listings chain
    {
      id: 'OPP-MYNTRA-LISTINGS',
      title: 'Myntra: Outdated Listing Content → Expectation Gap → Elevated Returns → Reverse Logistics Drag',
      summary:
        'Connects outdated Myntra SKU content versions to Myntra’s elevated customer return rate and marketplace-specific reverse handling costs.',
      reportingWindow,
      originatingEvidence: `${myntra.outdatedMyntraRows.length} catalog SKUs carry outdated Myntra content; Myntra customer return rate is ${myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A'}.`,
      connectedEntityCount: myntra.outdatedMyntraRows.length + myntra.myntraCustReturns.length,
      missingRelationshipNote:
        'Marketplace commission and return-penalty invoices are excluded per FIN-ASSUMP-07 and are not estimated here.',
      affectedDepartments: ['Marketplace Merchandising', 'Product & Content', 'Reverse Logistics'],
      relatedKpis: [
        {
          label: 'Myntra Return Rate',
          value: myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A',
        },
        { label: 'Outdated Myntra SKUs', value: String(myntra.outdatedMyntraRows.length) },
        {
          label: 'Myntra Reverse Ops Cost',
          value: formatInrCompact(myntra.myntraChannel?.reverseLogisticsCost ?? 0),
        },
      ],
      operationalConsequences: `${myntra.myntraCustReturns.length} customer return lines from Myntra Logistics flow into Breltz’s warehouse QC dock with higher return intensity than Website or Amazon.`,
      financialImplications: `${formatInrCompact(myntra.myntraChannel?.refunds ?? 0)} Myntra customer refunds + ${formatInrCompact(myntra.myntraChannel?.reverseLogisticsCost ?? 0)} reverse logistics costs.`,
      recommendedIntervention:
        'Sync all outdated Myntra listings with verified v2 specifications, dimension graphics, and natural-light imagery.',
      confidence: computeConfidenceFromSample(myntra.myntraCustReturns.length),
      steps: [
        {
          stepNumber: 1,
          department: 'Merchandising',
          stageLabel: 'Outdated Myntra Listing',
          observedSignal: `${myntra.outdatedMyntraRows.length} SKUs carry Outdated or Spec-Mismatch Myntra content.`,
          metricValue: `${myntra.outdatedMyntraRows.length} SKUs`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'product-content-audit',
            label: 'Product & Content Audit',
            description: 'Inspect outdated Myntra listings',
            context: { label: 'Myntra Outdated Content', channel: 'Myntra' },
          },
          recordRef: firstOutdatedMyntra
            ? {
                entityKey: 'products',
                recordId: firstOutdatedMyntra.productId,
                label: firstOutdatedMyntra.sku,
              }
            : null,
        },
        {
          stepNumber: 2,
          department: 'Returns',
          stageLabel: 'Marketplace Customer Return',
          observedSignal: `${myntra.myntraExpectationReturns.length} Myntra returns cite Size, Appearance, Fit, or Colour.`,
          metricValue: myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A',
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'return-intelligence',
            label: 'Return Intelligence',
            description: 'Inspect Myntra return cohort',
            context: { label: 'Myntra Customer Returns', channel: 'Myntra' },
          },
          recordRef: firstMyntraReturn
            ? {
                entityKey: 'returns',
                recordId: firstMyntraReturn.returnId,
                label: firstMyntraReturn.returnId,
              }
            : null,
        },
        {
          stepNumber: 3,
          department: 'Operations',
          stageLabel: 'Myntra Logistics Reverse Cost & QC',
          observedSignal: `${formatInrCompact(myntra.myntraChannel?.reverseLogisticsCost ?? 0)} reverse logistics cost incurred on Myntra returns.`,
          metricValue: formatInrCompact(myntra.myntraChannel?.reverseLogisticsCost ?? 0),
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'operations-reverse-logistics',
            label: 'Operations & Reverse Logistics',
            description: 'Inspect Myntra Logistics reverse transit & QC',
            context: { label: 'Myntra Reverse Ops', channel: 'Myntra' },
          },
          recordRef: firstMyntraReturn
            ? {
                entityKey: 'returns',
                recordId: firstMyntraReturn.returnId,
                label: firstMyntraReturn.returnId,
              }
            : null,
        },
      ],
      evidenceRecords: myntra.myntraExpectationReturns.slice(0, 4).map((r) => ({
        entityKey: 'returns' as EntityKey,
        recordId: r.returnId,
        label: `${r.returnId} (Myntra)`,
      })),
      primaryHandoff: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Open Myntra Content Consistency Matrix',
        context: { label: 'OPP-MYNTRA-LISTINGS', channel: 'Myntra' },
      },
    },

    // 4. COD RTO operational chain (strictly isolated from Customer Returns)
    {
      id: 'OPP-COD-RTO-OPERATIONS',
      title: 'COD RTO Pipeline: Undelivered COD Orders → Lost Forward Freight → Reverse Dock Churn',
      summary:
        'Tracks pre-delivery Courier COD RTO strictly separate from Customer-Initiated Returns across dispatch, undelivered return-to-origin, lost forward freight, and warehouse dock recovery.',
      reportingWindow,
      originatingEvidence: `${bundle.returns.rtoOrderCount} COD RTO orders (${bundle.returns.rtoRate.formatted} of ${bundle.commerce.dispatchedCodOrderCount} dispatched COD orders) with ₹0 customer refund liability.`,
      connectedEntityCount: rtoLines.length,
      missingRelationshipNote:
        'COD RTO records are NEVER routed into Customer-Initiated Return Intelligence or cash refund queues.',
      affectedDepartments: ['Checkout / Payments', 'Courier Operations', 'Warehouse Receiving', 'Finance'],
      relatedKpis: [
        { label: 'COD RTO Rate', value: bundle.returns.rtoRate.formatted },
        {
          label: 'Lost Forward Freight',
          value: formatInrCompact(bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost),
        },
        {
          label: 'RTO Blocked Units',
          value: `${operationsView.commandCentre.customerVsRtoSplit.rtoBlockedUnits} units`,
        },
      ],
      operationalConsequences: `${operationsView.commandCentre.customerVsRtoSplit.rtoUnits} COD units travel outbound and back to warehouse without ever reaching a paying customer.`,
      financialImplications: `${formatInrCompact(bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost)} lost forward freight + ${formatInrCompact(operationsView.commandCentre.customerVsRtoSplit.rtoReverseCost)} reverse cost (₹0 cash refund).`,
      recommendedIntervention:
        'Audit high-RTO pincodes/couriers and test prepaid checkout nudges or address-confirmation workflows on COD orders.',
      confidence: computeConfidenceFromSample(bundle.commerce.dispatchedCodOrderCount),
      steps: [
        {
          stepNumber: 1,
          department: 'Checkout & Payments',
          stageLabel: 'Dispatched COD Orders',
          observedSignal: `${bundle.commerce.dispatchedCodOrderCount} COD orders dispatched in active window.`,
          metricValue: `${bundle.commerce.dispatchedCodOrderCount} COD`,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'executive-overview',
            label: 'Executive Overview',
            description: 'Review COD order mix & RTO rate',
            context: { label: 'COD Dispatched Order Mix' },
          },
          recordRef: firstRto
            ? { entityKey: 'orders', recordId: firstRto.orderId, label: firstRto.orderId }
            : null,
        },
        {
          stepNumber: 2,
          department: 'Courier Operations',
          stageLabel: 'Undelivered COD RTO',
          observedSignal: `${bundle.returns.rtoOrderCount} COD orders failed delivery (${bundle.returns.rtoRate.formatted}); forward freight lost.`,
          metricValue: bundle.returns.rtoRate.formatted,
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'operations-reverse-logistics',
            label: 'Operations & Reverse Logistics',
            description: 'Inspect COD RTO tracker & courier breakdown',
            context: { label: 'COD RTO Operations Pipeline' },
          },
          recordRef: firstRto
            ? { entityKey: 'returns', recordId: firstRto.returnId, label: firstRto.returnId }
            : null,
        },
        {
          stepNumber: 3,
          department: 'Finance & Governance',
          stageLabel: 'Zero-Refund Freight Loss',
          observedSignal: `${formatInrCompact(bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost)} lost forward freight + ${formatInrCompact(operationsView.commandCentre.customerVsRtoSplit.rtoReverseCost)} reverse cost.`,
          metricValue: formatInrCompact(
            bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost +
              operationsView.commandCentre.customerVsRtoSplit.rtoReverseCost
          ),
          classification: 'Directly Counted Synthetic Observation',
          targetModule: {
            targetModule: 'settings-governance',
            label: 'Settings & Governance',
            description: 'Inspect RTO isolation & FIN-ASSUMP-04 definitions',
            context: { label: 'COD RTO Financial Governance' },
          },
          recordRef: null,
        },
      ],
      evidenceRecords: rtoLines.slice(0, 4).map((r) => ({
        entityKey: 'returns' as EntityKey,
        recordId: r.returnId,
        label: `${r.returnId} (COD RTO)`,
      })),
      primaryHandoff: {
        targetModule: 'operations-reverse-logistics',
        label: 'Operations & Reverse Logistics',
        description: 'Open COD RTO Operations Tracker',
        context: { label: 'OPP-COD-RTO-OPERATIONS' },
      },
    },
  ];
}

// ============================================================================
// SELECTOR 5 — computeScenarioOutputs (7 INTERACTIVE SCENARIOS A–G)
// ============================================================================

export function computeScenarioOutputs(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  rawInputs: Partial<ScenarioInputMap> = {},
  provided?: Partial<AiModuleSupportViews>
): ScenarioLabView {
  const { startDate, endDate } = bundle.filters.dateWindow;
  const reportingWindow = `${startDate} → ${endDate}`;
  const { operationsView } = getSupportViews(bundle, slice, indexed, provided);

  const inputs: ScenarioInputMap = {
    commuterFitReductionPct: clamp(
      rawInputs.commuterFitReductionPct ?? DEFAULT_SCENARIO_INPUTS.commuterFitReductionPct,
      0,
      60
    ),
    myntraReturnReductionPct: clamp(
      rawInputs.myntraReturnReductionPct ?? DEFAULT_SCENARIO_INPUTS.myntraReturnReductionPct,
      0,
      45
    ),
    colourMismatchReductionPct: clamp(
      rawInputs.colourMismatchReductionPct ?? DEFAULT_SCENARIO_INPUTS.colourMismatchReductionPct,
      0,
      55
    ),
    cxAvoidableReturnReductionPct: clamp(
      rawInputs.cxAvoidableReturnReductionPct ?? DEFAULT_SCENARIO_INPUTS.cxAvoidableReturnReductionPct,
      0,
      35
    ),
    reverseTransitDaysSaved: clamp(
      rawInputs.reverseTransitDaysSaved ?? DEFAULT_SCENARIO_INPUTS.reverseTransitDaysSaved,
      0,
      5
    ),
    gradeBImpairmentImprovementPts: clamp(
      rawInputs.gradeBImpairmentImprovementPts ?? DEFAULT_SCENARIO_INPUTS.gradeBImpairmentImprovementPts,
      0,
      20
    ),
    marketingReallocationSharePct: clamp(
      rawInputs.marketingReallocationSharePct ?? DEFAULT_SCENARIO_INPUTS.marketingReallocationSharePct,
      0,
      35
    ),
  };

  // Helper: True contribution gain per avoided customer-return rupee (ZERO DOUBLE COUNTING!)
  // When a customer return is avoided:
  //   + Kept selling revenue (refundAmount saved)
  //   - Historical COGS now incurred on the kept unit (unitCogs * returnedQuantity)
  //   + Avoided reverse logistics cost (pickup + transit + processing)
  //   + Avoided QC write-down (Grade B 40% COGS or NR 100% COGS that would have occurred)
  // Notice: Memo resale recovery is NEVER netted against COGS twice!
  const computeAvoidedReturnContributionPool = (records: typeof slice.returns) => {
    let pool = 0;
    for (const r of records) {
      if (r.returnType !== 'Customer-Initiated Return') continue;
      const li = indexed.lineItemById.get(r.lineItemId);
      const prod = li ? indexed.productById.get(li.productId) : null;
      const unitCogs = li?.unitCogs ?? prod?.unitCogs ?? 0;
      const returnedCogs = unitCogs * r.returnedQuantity;
      const rl = indexed.reverseLogisticsByReturnId.get(r.returnId);
      const qc = indexed.qcByReturnId.get(r.returnId);
      const writeDown =
        qc?.qcGrade === 'Grade B'
          ? Math.round(returnedCogs * 0.4)
          : qc?.qcGrade === 'Non-Resellable'
            ? returnedCogs
            : 0;
      // Net contribution improvement if this return had been kept by the customer:
      // (+refundSaved - keptCogs + reverseLogisticsSaved + writeDownAvoided)
      const netGain = Math.max(
        0,
        r.refundAmount - returnedCogs + (rl?.totalReverseCost ?? 0) + writeDown
      );
      pool += netGain;
    }
    return Math.round(pool);
  };

  const commuter = collectCommuterMetrics(bundle, slice, indexed);
  const myntra = collectMyntraMetrics(bundle, slice, indexed);
  const colour = collectColourMetrics(bundle, slice, indexed);

  // Scenario A: Commuter 28L spec & creative correction
  const scenAPool = computeAvoidedReturnContributionPool(commuter.commuterLaptopFitReturns);
  const scenADelta = Math.round(scenAPool * (inputs.commuterFitReductionPct / 100));
  const scenABaselineShare = bundle.products.commuter28LAudit.laptopFitReturnSharePct.value;
  const scenAProjectedShare =
    scenABaselineShare !== null
      ? round1(scenABaselineShare * (1 - inputs.commuterFitReductionPct / 100))
      : null;

  // Scenario B: Myntra listing correction
  const scenBPool = computeAvoidedReturnContributionPool(myntra.myntraExpectationReturns);
  const scenBDelta = Math.round(scenBPool * (inputs.myntraReturnReductionPct / 100));
  const myntraBaseRate = myntra.myntraChannel?.customerReturnRate.value ?? null;
  const myntraExpectationShare =
    myntra.myntraCustReturns.length > 0
      ? myntra.myntraExpectationReturns.length / myntra.myntraCustReturns.length
      : 0;
  const myntraProjectedRate =
    myntraBaseRate !== null
      ? round1(
          myntraBaseRate * (1 - myntraExpectationShare * (inputs.myntraReturnReductionPct / 100))
        )
      : null;

  // Scenario C: Dusty Rose & Sage Green photography improvement
  const scenCPool = computeAvoidedReturnContributionPool(colour.colourMismatchReturns);
  const scenCDelta = Math.round(scenCPool * (inputs.colourMismatchReductionPct / 100));
  const colourBaseCount = colour.colourMismatchReturns.length;
  const colourProjectedCount = Math.round(
    colourBaseCount * (1 - inputs.colourMismatchReductionPct / 100)
  );

  // Scenario D: Customer support intervention improvement (scoped strictly to linked pre-return fit/colour/size customer returns)
  const linkedTicketOrderIds = new Set(
    slice.tickets.filter((t) => t.orderId !== null).map((t) => t.orderId as string)
  );
  const ticketLinkedReturns = slice.returns.filter(
    (r) =>
      r.returnType === 'Customer-Initiated Return' && linkedTicketOrderIds.has(r.orderId)
  );
  const scenDPool = computeAvoidedReturnContributionPool(ticketLinkedReturns);
  const scenDDelta = Math.round(scenDPool * (inputs.cxAvoidableReturnReductionPct / 100));
  const scenDBaseReturns = ticketLinkedReturns.length;
  const scenDProjectedReturns = Math.round(
    scenDBaseReturns * (1 - inputs.cxAvoidableReturnReductionPct / 100)
  );

  // Scenario E: Reverse logistics turnaround reduction
  // Releases working capital (blocked COGS) proportionally to days shaved off avg transit + QC turnaround;
  // P&L contribution delta is ₹0 (working capital release is NEVER double-counted as P&L profit!)
  const avgTransitVal =
    operationsView.qcWorkspace.summary.avgQcTurnaroundDays.value !== null
      ? (bundle.returns.avgReverseTransitDays.value ?? 9) +
        operationsView.qcWorkspace.summary.avgQcTurnaroundDays.value
      : bundle.returns.avgReverseTransitDays.value ?? 9;
  const effectiveCycleDays = Math.max(1, avgTransitVal);
  const cycleReductionFraction = clamp(inputs.reverseTransitDaysSaved / effectiveCycleDays, 0, 0.55);
  const scenEWorkingCapitalRelease = Math.round(
    operationsView.inventoryRecovery.unitSummary.totalBlockedCogs * cycleReductionFraction
  );
  const projectedCycleDays = round1(Math.max(2, effectiveCycleDays - inputs.reverseTransitDaysSaved));

  // Scenario F: Grade B inventory recovery improvement (reduces FIN-ASSUMP-03 40% COGS impairment rate)
  const gradeBReturnedCogs = operationsView.tracker.records
    .filter((r) => r.qcGrade === 'Grade B')
    .reduce((s, r) => s + r.returnedCogsValue, 0);
  const baselineImpairmentPct = 40;
  const projectedImpairmentPct = baselineImpairmentPct - inputs.gradeBImpairmentImprovementPts;
  const scenFDelta = Math.round(
    gradeBReturnedCogs * (inputs.gradeBImpairmentImprovementPts / 100)
  );

  // Scenario G: Marketing budget reallocation (shift % of <1.8x spend to above-median retained ROAS campaigns, applying 15% diminishing-returns haircut)
  const below18Campaigns = bundle.marketing.byCampaign.filter(
    (c) => c.returnAdjustedRoas.value !== null && c.returnAdjustedRoas.value < 1.8 && c.alignedSpend > 0
  );
  const above25Campaigns = bundle.marketing.byCampaign.filter(
    (c) =>
      c.returnAdjustedRoas.value !== null &&
      c.returnAdjustedRoas.value >= 2.2 &&
      !c.hasSpecMismatchCreative &&
      c.alignedSpend > 0
  );
  const lowRoasSpend = below18Campaigns.reduce((s, c) => s + c.alignedSpend, 0);
  const lowRoasRetained = below18Campaigns.reduce((s, c) => s + c.attributedRetainedRevenue, 0);
  const lowRoasAvg = lowRoasSpend > 0 ? lowRoasRetained / lowRoasSpend : 0;

  const highRoasSpend = above25Campaigns.reduce((s, c) => s + c.alignedSpend, 0);
  const highRoasRetained = above25Campaigns.reduce((s, c) => s + c.attributedRetainedRevenue, 0);
  // Conservative 15% diminishing-returns haircut on reallocated spend
  const highRoasHaircut = highRoasSpend > 0 ? (highRoasRetained / highRoasSpend) * 0.85 : 0;

  const reallocatedSpend = lowRoasSpend * (inputs.marketingReallocationSharePct / 100);
  const avgGrossMarginRatio =
    bundle.contribution.retainedRevenue > 0
      ? clamp(
          (bundle.contribution.retainedRevenue -
            bundle.contribution.cogsOnRetainedUnits -
            bundle.contribution.paymentCosts -
            bundle.contribution.forwardFulfilmentCosts) /
            bundle.contribution.retainedRevenue,
          0.25,
          0.65
        )
      : 0.45;
  const incrementalRetainedRev =
    highRoasHaircut > lowRoasAvg ? reallocatedSpend * (highRoasHaircut - lowRoasAvg) : 0;
  const scenGDelta = Math.round(incrementalRetainedRev * avgGrossMarginRatio);
  const baseRoas = bundle.marketing.returnAdjustedRoas.value;
  const projectedRoas =
    baseRoas !== null && bundle.marketing.totalAlignedSpend > 0
      ? round1(
          (bundle.marketing.attributedRetainedRevenue + incrementalRetainedRev) /
            bundle.marketing.totalAlignedSpend
        )
      : null;

  const scenarios: ScenarioOutputItem[] = [
    {
      id: 'SCEN-A-COMMUTER-SPEC',
      code: 'A',
      title: 'Commuter 28L Specification & Creative Correction',
      isIllustrativeSyntheticScenario: true,
      evidenceClassification: 'Modelled Financial Assumption',
      reportingWindow,
      control: {
        key: 'commuterFitReductionPct',
        label: 'Assumed Reduction in Commuter 28L Laptop-Fit Returns',
        unit: '%',
        min: 0,
        max: 60,
        step: 5,
        defaultValue: DEFAULT_SCENARIO_INPUTS.commuterFitReductionPct,
        helperText: 'Applied strictly to active-window Commuter 28L Laptop Fit customer returns.',
      },
      currentAssumptionValue: inputs.commuterFitReductionPct,
      baselineMetricLabel: 'Commuter 28L Laptop-Fit Share',
      baselineMetricValue: bundle.products.commuter28LAudit.laptopFitReturnSharePct.formatted,
      projectedMetricValue: scenAProjectedShare !== null ? `${scenAProjectedShare.toFixed(1)}%` : 'N/A',
      expectedMetricChangeLabel: `−${inputs.commuterFitReductionPct}% laptop-fit returns (${Math.round(commuter.commuterLaptopFitReturns.length * (inputs.commuterFitReductionPct / 100))} lines)`,
      modelledContributionImpactRupees: scenADelta,
      modelledWorkingCapitalReleaseRupees: 0,
      modelledFinancialImpactSummary: `+${formatInrCompact(scenADelta)} illustrative contribution lift`,
      doubleCountingGuardrail:
        'Deducts kept-unit historical COGS (FIN-ASSUMP-06) from saved refund revenue before adding avoided reverse freight and QC write-down.',
      governedAssumptionIds: ['FIN-ASSUMP-01', 'FIN-ASSUMP-03', 'FIN-ASSUMP-04', 'FIN-ASSUMP-06'],
      confidence: computeConfidenceFromSample(commuter.commuterLaptopFitReturns.length, true, true),
      limitations:
        'Assumes corrected 15.6" creative copy does not materially reduce qualified order conversion volume.',
      requiredValidation: '45-day controlled creative & PDP specification A/B test.',
      linkedModule: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Review Commuter 28L baseline audit',
        context: { label: 'Scenario A: Commuter 28L Spec', productName: 'Commuter 28L' },
      },
    },
    {
      id: 'SCEN-B-MYNTRA-LISTING',
      code: 'B',
      title: 'Myntra Outdated Listing Correction',
      isIllustrativeSyntheticScenario: true,
      evidenceClassification: 'Modelled Financial Assumption',
      reportingWindow,
      control: {
        key: 'myntraReturnReductionPct',
        label: 'Assumed Reduction in Myntra Expectation-Gap Returns',
        unit: '%',
        min: 0,
        max: 45,
        step: 5,
        defaultValue: DEFAULT_SCENARIO_INPUTS.myntraReturnReductionPct,
        helperText: 'Scoped strictly to Size, Appearance, Fit, and Colour returns on Myntra.',
      },
      currentAssumptionValue: inputs.myntraReturnReductionPct,
      baselineMetricLabel: 'Myntra Customer Return Rate',
      baselineMetricValue: myntra.myntraChannel?.customerReturnRate.formatted ?? 'N/A',
      projectedMetricValue: myntraProjectedRate !== null ? `${myntraProjectedRate.toFixed(1)}%` : 'N/A',
      expectedMetricChangeLabel: `−${inputs.myntraReturnReductionPct}% expectation-gap lines on Myntra`,
      modelledContributionImpactRupees: scenBDelta,
      modelledWorkingCapitalReleaseRupees: 0,
      modelledFinancialImpactSummary: `+${formatInrCompact(scenBDelta)} illustrative contribution lift`,
      doubleCountingGuardrail:
        'Net of kept-unit COGS (FIN-ASSUMP-06); excludes Myntra marketplace commissions per FIN-ASSUMP-07.',
      governedAssumptionIds: ['FIN-ASSUMP-01', 'FIN-ASSUMP-03', 'FIN-ASSUMP-04', 'FIN-ASSUMP-06', 'FIN-ASSUMP-07'],
      confidence: computeConfidenceFromSample(myntra.myntraExpectationReturns.length, true, true),
      limitations:
        'Does not remove structural fashion-marketplace bracketing returns unrelated to listing quality.',
      requiredValidation: 'Staggered 45-day Myntra SKU refresh vs. un-updated control SKUs.',
      linkedModule: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Inspect outdated Myntra listings',
        context: { label: 'Scenario B: Myntra Listing Refresh', channel: 'Myntra' },
      },
    },
    {
      id: 'SCEN-C-COLOUR-PHOTO',
      code: 'C',
      title: 'Dusty Rose & Sage Green Photography Improvement',
      isIllustrativeSyntheticScenario: true,
      evidenceClassification: 'Modelled Financial Assumption',
      reportingWindow,
      control: {
        key: 'colourMismatchReductionPct',
        label: 'Assumed Reduction in Dusty Rose & Sage Green Colour Returns',
        unit: '%',
        min: 0,
        max: 55,
        step: 5,
        defaultValue: DEFAULT_SCENARIO_INPUTS.colourMismatchReductionPct,
        helperText: 'Applies strictly to Colour Mismatch returns on Dusty Rose & Sage Green SKUs.',
      },
      currentAssumptionValue: inputs.colourMismatchReductionPct,
      baselineMetricLabel: 'Colour-Mismatch Return Lines',
      baselineMetricValue: `${colourBaseCount} lines`,
      projectedMetricValue: `${colourProjectedCount} lines`,
      expectedMetricChangeLabel: `−${colourBaseCount - colourProjectedCount} colour-mismatch lines`,
      modelledContributionImpactRupees: scenCDelta,
      modelledWorkingCapitalReleaseRupees: 0,
      modelledFinancialImpactSummary: `+${formatInrCompact(scenCDelta)} illustrative contribution lift`,
      doubleCountingGuardrail:
        'Uses net kept-unit contribution (refund saved − kept COGS + reverse freight + QC write-down avoided).',
      governedAssumptionIds: ['FIN-ASSUMP-01', 'FIN-ASSUMP-04', 'FIN-ASSUMP-06'],
      confidence: computeConfidenceFromSample(colourBaseCount, true, true),
      limitations:
        'Unverified hypothesis: customer display colour variance and preference changes may cap improvement.',
      requiredValidation: '45-day A/B PDP gallery test with natural-light swatches.',
      linkedModule: {
        targetModule: 'return-intelligence',
        label: 'Return Intelligence',
        description: 'Inspect Colour Mismatch returns',
        context: { label: 'Scenario C: Colour Photography', reason: 'Colour Mismatch' },
      },
    },
    {
      id: 'SCEN-D-CX-INTERVENTION',
      code: 'D',
      title: 'Customer Support Intervention Improvement (Holdout-Validated Target)',
      isIllustrativeSyntheticScenario: true,
      evidenceClassification: 'Modelled Financial Assumption',
      reportingWindow,
      control: {
        key: 'cxAvoidableReturnReductionPct',
        label: 'Illustrative Reduction on Ticket-Linked Customer Returns',
        unit: '%',
        min: 0,
        max: 35,
        step: 5,
        defaultValue: DEFAULT_SCENARIO_INPUTS.cxAvoidableReturnReductionPct,
        helperText: 'Scoped strictly to customer returns with an explicitly linked Order ID support ticket.',
      },
      currentAssumptionValue: inputs.cxAvoidableReturnReductionPct,
      baselineMetricLabel: 'Ticket-Linked Customer Returns',
      baselineMetricValue: `${scenDBaseReturns} lines`,
      projectedMetricValue: `${scenDProjectedReturns} lines`,
      expectedMetricChangeLabel: `−${scenDBaseReturns - scenDProjectedReturns} ticket-linked return lines (illustrative)`,
      modelledContributionImpactRupees: scenDDelta,
      modelledWorkingCapitalReleaseRupees: 0,
      modelledFinancialImpactSummary: `+${formatInrCompact(scenDDelta)} illustrative contribution lift`,
      doubleCountingGuardrail:
        'Excludes unlinked support tickets (missing orderId) and deducts kept-unit COGS cleanly.',
      governedAssumptionIds: ['FIN-ASSUMP-01', 'FIN-ASSUMP-04', 'FIN-ASSUMP-06'],
      confidence: 'Low',
      limitations:
        'No causal save rate has been proven yet; unlinked tickets are excluded rather than extrapolated.',
      requiredValidation: '6-week 50/50 randomized CX holdout experiment.',
      linkedModule: {
        targetModule: 'customer-save-centre',
        label: 'Customer Save Centre',
        description: 'Inspect pre-return friction queue',
        context: { label: 'Scenario D: CX Intervention Pilot' },
      },
    },
    {
      id: 'SCEN-E-REVERSE-TURNAROUND',
      code: 'E',
      title: 'Reverse Logistics & Dock QC Turnaround Reduction',
      isIllustrativeSyntheticScenario: true,
      evidenceClassification: 'Modelled Financial Assumption',
      reportingWindow,
      control: {
        key: 'reverseTransitDaysSaved',
        label: 'Days Shaved Off Pickup-to-QC Cycle',
        unit: 'd',
        min: 0,
        max: 5,
        step: 0.5,
        defaultValue: DEFAULT_SCENARIO_INPUTS.reverseTransitDaysSaved,
        helperText: 'Models proportional working-capital COGS liquidity unlocked from faster restocking.',
      },
      currentAssumptionValue: inputs.reverseTransitDaysSaved,
      baselineMetricLabel: 'Avg Pickup-to-QC Cycle',
      baselineMetricValue: `${round1(effectiveCycleDays).toFixed(1)}d`,
      projectedMetricValue: `${projectedCycleDays.toFixed(1)}d`,
      expectedMetricChangeLabel: `−${inputs.reverseTransitDaysSaved.toFixed(1)}d faster inventory recovery`,
      modelledContributionImpactRupees: 0,
      modelledWorkingCapitalReleaseRupees: scenEWorkingCapitalRelease,
      modelledFinancialImpactSummary: `${formatInrCompact(scenEWorkingCapitalRelease)} working capital unlocked (Balance Sheet Memo · ₹0 P&L double-count)`,
      doubleCountingGuardrail:
        'Blocked COGS release is tracked strictly as working-capital liquidity, NEVER added to P&L contribution profit.',
      governedAssumptionIds: ['FIN-ASSUMP-04', 'FIN-ASSUMP-06'],
      confidence: computeConfidenceFromSample(operationsView.tracker.records.length, true, true),
      limitations:
        'Assumes faster transit and QC throughput do not increase expedited carrier surcharges or bypass Grade A restock checks.',
      requiredValidation: '30-day courier SLA + fast-track Commuter 28L QC lane pilot.',
      linkedModule: {
        targetModule: 'operations-reverse-logistics',
        label: 'Operations & Reverse Logistics',
        description: 'Inspect reverse transit ageing & blocked COGS',
        context: { label: 'Scenario E: Reverse Turnaround' },
      },
    },
    {
      id: 'SCEN-F-GRADE-B-RECOVERY',
      code: 'F',
      title: 'Grade B Inventory Recovery & Refurbishment Improvement',
      isIllustrativeSyntheticScenario: true,
      evidenceClassification: 'Modelled Financial Assumption',
      reportingWindow,
      control: {
        key: 'gradeBImpairmentImprovementPts',
        label: 'Reduction in Grade B COGS Impairment Rate (from 40% Baseline)',
        unit: 'pp',
        min: 0,
        max: 20,
        step: 2,
        defaultValue: DEFAULT_SCENARIO_INPUTS.gradeBImpairmentImprovementPts,
        helperText: 'Tests moving FIN-ASSUMP-03 Grade B impairment from 40% toward 20% via packaging & outlet recovery.',
      },
      currentAssumptionValue: inputs.gradeBImpairmentImprovementPts,
      baselineMetricLabel: 'Grade B Impairment Rate (FIN-ASSUMP-03)',
      baselineMetricValue: `${baselineImpairmentPct}% COGS`,
      projectedMetricValue: `${projectedImpairmentPct}% COGS`,
      expectedMetricChangeLabel: `−${inputs.gradeBImpairmentImprovementPts} pp on ${formatInrCompact(gradeBReturnedCogs)} Grade B COGS`,
      modelledContributionImpactRupees: scenFDelta,
      modelledWorkingCapitalReleaseRupees: 0,
      modelledFinancialImpactSummary: `+${formatInrCompact(scenFDelta)} lower Grade B write-down`,
      doubleCountingGuardrail:
        'Adjusts only the FIN-ASSUMP-03 Grade B impairment rate; QcInspection.recoveryValue memo remains strictly excluded from P&L.',
      governedAssumptionIds: ['FIN-ASSUMP-03', 'FIN-ASSUMP-06', 'FIN-ASSUMP-07'],
      confidence: computeConfidenceFromSample(operationsView.qcWorkspace.summary.gradeBRecords, true, true),
      limitations:
        'Refurbishment labour/material costs are excluded per FIN-ASSUMP-07 and must be deducted in live pilot accounting.',
      requiredValidation: '60-day packaging SOP + Outlet channel realized-margin audit.',
      linkedModule: {
        targetModule: 'operations-reverse-logistics',
        label: 'Operations & Reverse Logistics',
        description: 'Inspect Grade B QC & impairment ledger',
        context: { label: 'Scenario F: Grade B Recovery' },
      },
    },
    {
      id: 'SCEN-G-MARKETING-REALLOC',
      code: 'G',
      title: 'Marketing Budget Reallocation (Below-1.8x to Verified High-Retention Campaigns)',
      isIllustrativeSyntheticScenario: true,
      evidenceClassification: 'Modelled Financial Assumption',
      reportingWindow,
      control: {
        key: 'marketingReallocationSharePct',
        label: 'Share of Below-1.8x Aligned Spend Reallocated',
        unit: '%',
        min: 0,
        max: 35,
        step: 5,
        defaultValue: DEFAULT_SCENARIO_INPUTS.marketingReallocationSharePct,
        helperText: 'Applies a conservative 15% diminishing-returns haircut on receiving high-ROAS campaigns.',
      },
      currentAssumptionValue: inputs.marketingReallocationSharePct,
      baselineMetricLabel: 'Return-Adjusted ROAS',
      baselineMetricValue: bundle.marketing.returnAdjustedRoas.formatted,
      projectedMetricValue: projectedRoas !== null ? `${projectedRoas.toFixed(1)}x` : 'N/A',
      expectedMetricChangeLabel: `${formatInrCompact(reallocatedSpend)} spend shifted (15% saturation haircut)`,
      modelledContributionImpactRupees: scenGDelta,
      modelledWorkingCapitalReleaseRupees: 0,
      modelledFinancialImpactSummary: `+${formatInrCompact(scenGDelta)} illustrative contribution lift`,
      doubleCountingGuardrail:
        'Applies net variable contribution margin ratio (after retained COGS, payment & forward freight) to incremental retained revenue.',
      governedAssumptionIds: ['FIN-ASSUMP-02', 'FIN-ASSUMP-05', 'FIN-ASSUMP-06'],
      confidence: computeConfidenceFromSample(
        bundle.marketing.attributedOrderCount,
        bundle.marketing.missingUtmOrders > 0,
        true
      ),
      limitations:
        'Assumes marginal ROAS on receiving campaigns degrades by 15%; Missing UTM orders limit exact campaign attribution.',
      requiredValidation: '30-day controlled budget reallocation test with 14-day return lag.',
      linkedModule: {
        targetModule: 'marketing-profitability',
        label: 'Marketing Profitability',
        description: 'Inspect campaign ROAS & reallocation candidates',
        context: { label: 'Scenario G: Marketing Budget Reallocation' },
      },
    },
  ];

  // Combined illustrative totals (strictly separating P&L contribution delta from balance-sheet working capital)
  const combinedIllustrativeContributionDelta = scenarios.reduce(
    (s, sc) => s + sc.modelledContributionImpactRupees,
    0
  );
  const combinedWorkingCapitalLiquidityRelease = scenarios.reduce(
    (s, sc) => s + sc.modelledWorkingCapitalReleaseRupees,
    0
  );

  return {
    reportingWindow,
    isIllustrativeDisclaimer:
      'Illustrative Synthetic Scenarios Only — adjusting sliders simulates directional impact using governed FIN-ASSUMP rules without modifying the central AnalyticsBundle or claiming actual realized cash savings.',
    baselineContributionAfterMarketing: bundle.contribution.contributionAfterMarketing,
    baselineContributionPct: bundle.contribution.contributionAfterMarketingPct.value,
    baselineBlockedInventoryCogs: operationsView.inventoryRecovery.unitSummary.totalBlockedCogs,
    scenarios,
    combinedIllustrativeContributionDelta,
    combinedWorkingCapitalLiquidityRelease,
    overlapWarningNote:
      'Overlap Caution: Scenarios A (Commuter Fit), B (Myntra), C (Colour), and D (CX) may partially overlap on orders sharing multiple attributes (e.g., Dusty Rose Commuter 28L sold on Myntra). Do not treat the raw sum as additive guaranteed profit.',
  };
}

// ============================================================================
// SELECTOR 6 — DECISION & IMPACT TRACKER (PURE LIFECYCLE & VERIFICATION RULES)
// ============================================================================

const ALLOWED_TRANSITIONS: Record<DecisionStatus, readonly DecisionStatus[]> = {
  Proposed: ['Under Review', 'Approved', 'Rejected', 'Deferred'],
  'Under Review': ['Approved', 'Rejected', 'Deferred', 'Proposed'],
  Approved: ['In Progress', 'Blocked', 'Deferred', 'Rejected'],
  'In Progress': ['Completed', 'Blocked', 'Deferred'],
  Blocked: ['In Progress', 'Deferred', 'Rejected'],
  Completed: ['In Progress'], // Can reopen if implementation regresses; cannot skip back to Proposed
  Rejected: ['Under Review'],
  Deferred: ['Under Review', 'Approved'],
};

export function isValidDecisionStatusTransition(
  from: DecisionStatus,
  to: DecisionStatus
): boolean {
  if (from === to) return true;
  return ALLOWED_TRANSITIONS[from].includes(to);
}

export function buildSeedDecisions(recommendations: RecommendationItem[]): DecisionRecord[] {
  const byId = new Map(recommendations.map((r) => [r.id, r]));
  const r1 = byId.get('REC-01') ?? recommendations[0];
  const r2 = byId.get('REC-02') ?? recommendations[1];
  const r3 = byId.get('REC-03') ?? recommendations[2];
  const r8 = byId.get('REC-08') ?? recommendations[recommendations.length - 1];

  const list: DecisionRecord[] = [];
  if (r1) {
    list.push({
      decisionId: 'DEC-001',
      recommendationId: r1.id,
      recommendationTitle: r1.title,
      category: r1.category,
      evidenceSummary: r1.evidence,
      approvingStakeholder: 'Aditya Menon (CEO)',
      responsibleOwner: r1.recommendedOwner,
      dateAccepted: '2026-11-20',
      targetCompletionDate: '2026-12-05',
      status: 'In Progress',
      successMetric: r1.successMetric,
      baselineValue: r1.baselineValueFormatted,
      targetValue: r1.targetValueFormatted,
      actualMeasuredOutcome: null,
      measuredOutcomeEvidenceNote: null,
      measuredAt: null,
      validationStatus: 'Awaiting Post-Action Measurement',
      evidenceClassification: 'Recommended Action',
      notes: 'Creative brief revision issued to agency; PDP sleeve dimensions verified in cm.',
      linkedModule: r1.linkedModules[0],
    });
  }
  if (r2) {
    list.push({
      decisionId: 'DEC-002',
      recommendationId: r2.id,
      recommendationTitle: r2.title,
      category: r2.category,
      evidenceSummary: r2.evidence,
      approvingStakeholder: 'Aditya Menon (CEO)',
      responsibleOwner: r2.recommendedOwner,
      dateAccepted: null,
      targetCompletionDate: '2026-12-18',
      status: 'Under Review',
      successMetric: r2.successMetric,
      baselineValue: r2.baselineValueFormatted,
      targetValue: r2.targetValueFormatted,
      actualMeasuredOutcome: null,
      measuredOutcomeEvidenceNote: null,
      measuredAt: null,
      validationStatus: 'Not Yet Measured',
      evidenceClassification: 'Recommended Action',
      notes: 'Pending Myntra catalog template approval and staggered control SKU list.',
      linkedModule: r2.linkedModules[0],
    });
  }
  if (r3) {
    list.push({
      decisionId: 'DEC-003',
      recommendationId: r3.id,
      recommendationTitle: r3.title,
      category: r3.category,
      evidenceSummary: r3.evidence,
      approvingStakeholder: 'Farhan Qureshi (Operations & Supply Chain)',
      responsibleOwner: 'Ananya Rao (Warehouse QC)',
      dateAccepted: '2026-11-18',
      targetCompletionDate: '2026-11-30',
      status: 'Completed',
      successMetric: r3.successMetric,
      baselineValue: r3.baselineValueFormatted,
      targetValue: r3.targetValueFormatted,
      actualMeasuredOutcome: null,
      measuredOutcomeEvidenceNote: null,
      measuredAt: null,
      validationStatus: 'Awaiting Post-Action Measurement',
      evidenceClassification: 'Recommended Action',
      notes:
        'Fast-track QC lane SOP deployed at Mumbai warehouse dock; awaiting 30-day post-action measurement window before declaring impact.',
      linkedModule: r3.linkedModules[0],
    });
  }
  if (r8) {
    list.push({
      decisionId: 'DEC-004',
      recommendationId: r8.id,
      recommendationTitle: r8.title,
      category: r8.category,
      evidenceSummary: r8.evidence,
      approvingStakeholder: 'Aditya Menon (CEO)',
      responsibleOwner: r8.recommendedOwner,
      dateAccepted: '2026-11-22',
      targetCompletionDate: '2026-12-20',
      status: 'Approved',
      successMetric: r8.successMetric,
      baselineValue: r8.baselineValueFormatted,
      targetValue: r8.targetValueFormatted,
      actualMeasuredOutcome: null,
      measuredOutcomeEvidenceNote: null,
      measuredAt: null,
      validationStatus: 'Not Yet Measured',
      evidenceClassification: 'Recommended Action',
      notes: 'Approved UTM governance checklist & WhatsApp Order-ID intake requirement.',
      linkedModule: r8.linkedModules[0],
    });
  }
  return list;
}

export function createDecisionFromRecommendation(
  rec: RecommendationItem,
  existingCount: number,
  params: {
    approvingStakeholder?: string;
    responsibleOwner?: string;
    targetCompletionDate?: string;
    initialStatus?: DecisionStatus;
    notes?: string;
  } = {}
): DecisionRecord {
  const status = params.initialStatus ?? 'Approved';
  const isAccepted = status === 'Approved' || status === 'In Progress' || status === 'Completed';
  return {
    decisionId: `DEC-${String(existingCount + 1).padStart(3, '0')}`,
    recommendationId: rec.id,
    recommendationTitle: rec.title,
    category: rec.category,
    evidenceSummary: rec.evidence,
    approvingStakeholder: params.approvingStakeholder ?? 'Aditya Menon (CEO)',
    responsibleOwner: params.responsibleOwner ?? rec.assignedOwner,
    dateAccepted: isAccepted ? '2026-11-26' : null,
    targetCompletionDate: params.targetCompletionDate ?? '2026-12-31',
    status,
    successMetric: rec.successMetric,
    baselineValue: rec.baselineValueFormatted,
    targetValue: rec.targetValueFormatted,
    actualMeasuredOutcome: null,
    measuredOutcomeEvidenceNote: null,
    measuredAt: null,
    validationStatus: isAccepted ? 'Awaiting Post-Action Measurement' : 'Not Yet Measured',
    evidenceClassification: 'Recommended Action',
    notes:
      params.notes?.trim() ||
      rec.managementNote.trim() ||
      `Created from ${rec.id} in prototype session; requires post-action measurement to verify impact.`,
    linkedModule: rec.linkedModules[0] ?? {
      targetModule: 'executive-overview',
      label: 'Executive Overview',
      description: 'Inspect source metrics',
      context: { label: rec.title },
    },
  };
}

/**
 * Transitions a decision's status cleanly while strictly enforcing that completing
 * a decision NEVER automatically marks its outcome as verified.
 */
export function transitionDecisionStatus(
  decision: DecisionRecord,
  nextStatus: DecisionStatus,
  note?: string
): DecisionRecord {
  if (!isValidDecisionStatusTransition(decision.status, nextStatus)) {
    return decision;
  }
  const hasMeasurement = Boolean(decision.actualMeasuredOutcome?.trim());
  const nextValidation: OutcomeValidationStatus = hasMeasurement
    ? decision.validationStatus
    : nextStatus === 'Completed' || nextStatus === 'In Progress' || nextStatus === 'Approved'
      ? 'Awaiting Post-Action Measurement'
      : 'Not Yet Measured';

  return {
    ...decision,
    status: nextStatus,
    dateAccepted:
      decision.dateAccepted ??
      (nextStatus === 'Approved' || nextStatus === 'In Progress' || nextStatus === 'Completed'
        ? '2026-11-26'
        : null),
    validationStatus: nextValidation,
    evidenceClassification: hasMeasurement ? 'Measured Post-Action Outcome' : 'Recommended Action',
    notes: note !== undefined ? note : decision.notes,
  };
}

/**
 * Records a post-action measured outcome. Strictly requires non-empty measured value
 * and evidence note before transitioning validationStatus to Verified.
 */
export function recordMeasuredOutcome(
  decision: DecisionRecord,
  params: {
    actualMeasuredOutcome: string;
    measuredOutcomeEvidenceNote: string;
    outcomeDirection: 'positive' | 'neutral-or-negative';
    measuredAt?: string;
  }
): DecisionRecord {
  const cleanedOutcome = params.actualMeasuredOutcome.trim();
  const cleanedNote = params.measuredOutcomeEvidenceNote.trim();
  if (!cleanedOutcome || !cleanedNote) {
    return decision;
  }
  return {
    ...decision,
    actualMeasuredOutcome: cleanedOutcome,
    measuredOutcomeEvidenceNote: cleanedNote,
    measuredAt: params.measuredAt ?? '2026-11-26',
    validationStatus:
      params.outcomeDirection === 'positive'
        ? 'Verified Positive Impact'
        : 'Verified Neutral / Negative Impact',
    evidenceClassification: 'Measured Post-Action Outcome',
  };
}

export function computeDecisionImpact(decisions: DecisionRecord[]): DecisionImpactSummary {
  const proposedOrReviewCount = decisions.filter(
    (d) => d.status === 'Proposed' || d.status === 'Under Review'
  ).length;
  const approvedOrActiveCount = decisions.filter(
    (d) => d.status === 'Approved' || d.status === 'In Progress' || d.status === 'Blocked'
  ).length;
  const completedCount = decisions.filter((d) => d.status === 'Completed').length;
  const completedAwaitingMeasurementCount = decisions.filter(
    (d) =>
      d.status === 'Completed' &&
      d.validationStatus !== 'Verified Positive Impact' &&
      d.validationStatus !== 'Verified Neutral / Negative Impact'
  ).length;
  const verifiedPositiveImpactCount = decisions.filter(
    (d) => d.validationStatus === 'Verified Positive Impact'
  ).length;
  const verifiedNeutralOrNegativeCount = decisions.filter(
    (d) => d.validationStatus === 'Verified Neutral / Negative Impact'
  ).length;
  const rejectedOrDeferredCount = decisions.filter(
    (d) => d.status === 'Rejected' || d.status === 'Deferred'
  ).length;

  return {
    totalDecisions: decisions.length,
    proposedOrReviewCount,
    approvedOrActiveCount,
    completedCount,
    completedAwaitingMeasurementCount,
    verifiedPositiveImpactCount,
    verifiedNeutralOrNegativeCount,
    rejectedOrDeferredCount,
    decisions,
  };
}

// ============================================================================
// LAYER 2 DETERMINISTIC FALLBACK SYNTHESIS (WHEN LIVE AI SERVICE UNAVAILABLE)
// ============================================================================

export function buildAiDeterministicFallbackSummary(
  brief: ExecutiveIntelligenceBriefView,
  recommendations: RecommendationItem[]
): StructuredAiSynthesis {
  const topRec = recommendations[0] ?? null;
  return {
    mode: 'deterministic-fallback',
    model: null,
    label: 'Deterministic Evidence-Grounded Synthesis (Live Gemini Service Not Invoked)',
    generatedAt: brief.reportingWindow,
    executiveSummary: brief.isEmptyWindow
      ? `No order or return transactions fall within ${brief.reportingWindow}. Select a reporting window inside the v2.1.0 coverage range to inspect live business intelligence.`
      : `In ${brief.reportingWindow} (${brief.headlineKpis.activeOrders.toLocaleString('en-IN')} orders), customer-initiated returns stand at ${brief.headlineKpis.customerReturnRateFormatted} (strictly isolated from ${brief.headlineKpis.codRtoRateFormatted} COD RTO), while return-related leakage totals ${brief.headlineKpis.returnCostLeakageFormatted} and ${brief.headlineKpis.blockedInventoryCogsFormatted} of inventory COGS remains blocked in reverse operations.`,
    keyRiskHighlight: `Contribution margin after marketing is ${brief.headlineKpis.contributionMarginPctFormatted} (${brief.headlineKpis.contributionAfterMarketingFormatted}), pressured by Commuter 28L laptop-fit spec discrepancies, outdated Myntra listings, and ${brief.headlineKpis.dataQualityWarningCount} active data-governance warning(s).`,
    hypothesisCaution:
      'Observed co-occurrences (16-inch creative claims, Dusty Rose/Sage Green lighting, and support resolution rates) are explicitly labelled Unverified Hypotheses and require controlled experiments before asserting causation.',
    recommendedManagementDecision: topRec
      ? `Approve and assign "${topRec.title}" (${topRec.id}, Score ${topRec.compositePriorityScore}/100) to ${topRec.recommendedOwner} with pre-registered ${topRec.measurementPeriod} validation.`
      : 'Review the active reporting window and register an owner-assigned experiment in the Decision & Impact Tracker.',
  };
}

// ============================================================================
// UNIFIED WORKSPACE SELECTOR
// ============================================================================

export function computeAiInsightsWorkspaceView(params: {
  bundle: AnalyticsBundle;
  slice: FilteredAnalyticsSlice;
  indexed: IndexedDataset;
  workflowMutations?: Record<string, RecommendationWorkflowMutation>;
  scenarioInputs?: Partial<ScenarioInputMap>;
  decisions?: DecisionRecord[];
}): AiInsightsWorkspaceView {
  const supportViews = getSupportViews(params.bundle, params.slice, params.indexed);
  const recommendations = computeRecommendations(
    params.bundle,
    params.slice,
    params.indexed,
    params.workflowMutations ?? {},
    supportViews
  );
  const executiveBrief = computeExecutiveInsights(
    params.bundle,
    params.slice,
    params.indexed,
    recommendations,
    supportViews
  );
  const rootCauses = computeRootCauseInvestigations(
    params.bundle,
    params.slice,
    params.indexed,
    supportViews
  );
  const opportunities = computeOpportunityRelationships(
    params.bundle,
    params.slice,
    params.indexed,
    supportViews
  );
  const scenarioLab = computeScenarioOutputs(
    params.bundle,
    params.slice,
    params.indexed,
    params.scenarioInputs ?? {},
    supportViews
  );
  const activeDecisions = params.decisions ?? buildSeedDecisions(recommendations);
  const decisionTracker = computeDecisionImpact(activeDecisions);
  const deterministicFallbackSynthesis = buildAiDeterministicFallbackSummary(
    executiveBrief,
    recommendations
  );

  return {
    reportingWindow: executiveBrief.reportingWindow,
    executiveBrief,
    rootCauses,
    recommendations,
    opportunities,
    scenarioLab,
    decisionTracker,
    deterministicFallbackSynthesis,
  };
}

// Re-export registry reference for transparent UI inspection
export { FINANCIAL_ASSUMPTIONS_REGISTRY, safeRatio };
