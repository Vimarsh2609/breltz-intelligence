import type {
  AttributionClassification,
  CustomerType,
  EntityKey,
  MarketingPlatform,
  PaymentMode,
  ProductCategory,
  QcGrade,
  QcLifecycleStatus,
  ReturnReasonCategory,
  ReturnType,
  SalesChannel,
} from '../data';

export type ConfidenceLevel = 'High' | 'Medium' | 'Low';

export interface AnalyticsDateWindow {
  startDate: string; // YYYY-MM-DD inclusive
  endDate: string; // YYYY-MM-DD inclusive
  label?: string;
}

export interface AnalyticsFilterState {
  dateWindow: AnalyticsDateWindow;
  channel?: SalesChannel | 'all';
  platform?: MarketingPlatform | 'all';
  paymentMode?: PaymentMode | 'all';
  productId?: string | 'all';
  productLine?: string | 'all';
  productVariant?: string | 'all';
  colour?: string | 'all';
  category?: ProductCategory | 'all';
  customerType?: CustomerType | 'all';
  campaignId?: string | 'all';
  creativeId?: string | 'all';
  creatorName?: string | 'all';
  attributionClassification?: AttributionClassification | 'all';
  returnType?: ReturnType | 'all';
  returnReason?: ReturnReasonCategory | 'all';
  qcGrade?: QcGrade | 'all';
  city?: string | 'all';
  state?: string | 'all';
}

export interface SafeMetricResult {
  value: number | null;
  numerator: number;
  denominator: number;
  isNA: boolean;
  formatted: string;
}

export interface PeriodDeltaResult {
  current: number | null;
  previous: number | null;
  absoluteChange: number | null;
  percentageChange: number | null;
  comparableWindowAvailable: boolean;
  previousWindow: AnalyticsDateWindow | null;
  incompletenessNote: string | null;
}

export type AssumptionClassification =
  | 'transcript-derived'
  | 'synthetic'
  | 'estimated'
  | 'illustrative';

export interface FinancialAssumption {
  id: string;
  name: string;
  costField: string;
  value: string;
  unit: string;
  description: string;
  entityRelationship: string;
  costBasis: string;
  assumptionSource: string;
  sourceRationale: string;
  calculationMethod: string;
  classification: AssumptionClassification;
  dataProvenance: 'Synthetic Engine Record' | 'Documented Synthetic Financial Assumption';
  reportingPeriod: string;
  owner: string;
  confidenceClassification: ConfidenceLevel;
  lastUpdated: string;
  modulesAffected: string[];
  impactSummary: string;
}

export interface MetricDependentModule {
  moduleId: string;
  label: string;
  usageNote: string;
}

export interface MetricDefinition {
  id: string;
  name: string;
  businessDefinition: string;
  category:
    | 'Commerce'
    | 'Returns & RTO'
    | 'Marketing Profitability'
    | 'Product & Content'
    | 'Contribution Margin'
    | 'Operations';
  formula: string;
  numeratorDef: string;
  denominatorDef: string;
  recordGrain: string;
  dateLogic: string;
  inclusionRules: string;
  exclusions: string;
  sourceEntities: EntityKey[];
  dependentModules: MetricDependentModule[];
  relatedAssumptionIds: string[];
  dataQualityWarnings: string;
  confidence: ConfidenceLevel;
}

export interface CommerceMetrics {
  totalOrders: number;
  grossOrderValue: number;
  discountValue: number;
  netOrderValue: number;
  deliveredOrderCount: number;
  eligibleDeliveredOrderCount: number;
  cancelledOrderCount: number;
  inTransitOrderCount: number;
  rtoOrderCount: number;
  codOrderCount: number;
  dispatchedCodOrderCount: number;
  prepaidOrderCount: number;
  unitsOrdered: number;
  unitsDelivered: number;
  averageOrderValue: SafeMetricResult; // Net order value / total non-cancelled orders (or all orders explicitly)
  deliveredAov: SafeMetricResult;
  customerShippingChargesCollected: number;
  newVsRepeatDistribution: {
    customerType: CustomerType;
    distinctCustomers: number;
    orders: number;
    orderSharePct: number | null;
    eligibleDeliveredOrders: number;
    customerReturnedOrders: number;
    customerReturnRate: SafeMetricResult;
  }[];
}

export interface ReturnReasonStat {
  reason: ReturnReasonCategory | 'Unclassified';
  returnType: ReturnType;
  lineCount: number;
  distinctOrders: number;
  units: number;
  denominatorCount: number;
  denominatorLabel: string;
  sharePct: number | null; // Strict share within its own returnType population (1-decimal rounded)
  unroundedSharePct: number | null; // Exact unrounded share within its own returnType population (sums to 100.0%)
  shareOfAllReturnRecordsPct: number | null; // Reference share of combined Customer + RTO lines
  refundValue: number;
  sampleReturnIds: string[];
}

export interface QcGradeStat {
  grade: QcGrade;
  count: number;
  sharePct: number | null;
  recoveryValue: number;
  returnedCogs: number;
  writeDownCost: number;
  sampleInspectionIds: string[];
}

export interface ReturnMetrics {
  customerInitiatedReturnRate: SafeMetricResult; // distinct returned orders / eligible delivered orders * 100
  returnUnitRate: SafeMetricResult; // customer-returned units / eligible delivered units * 100
  returnLineItemRate: SafeMetricResult; // customer-returned line items / eligible delivered line items * 100
  rtoRate: SafeMetricResult; // distinct COD RTO orders / dispatched COD orders * 100
  customerReturnOrderCount: number;
  customerReturnLineCount: number;
  customerReturnUnitCount: number;
  rtoOrderCount: number;
  rtoLineCount: number;
  rtoUnitCount: number;
  totalReturnRecordCount: number;
  customerReturnValue: number; // selling value (lineRevenue proportion) of returned customer units
  refundValue: number; // cash refund on customer returns
  partialReturnOrderCount: number;
  fullReturnOrderCount: number;
  partialReturnPct: SafeMetricResult;
  fullReturnPct: SafeMetricResult;
  reasonDistribution: ReturnReasonStat[];
  qcGradeDistribution: QcGradeStat[];
  resellableCount: number;
  nonResellableCount: number;
  resellablePct: SafeMetricResult;
  nonResellablePct: SafeMetricResult;
  avgReverseTransitDays: SafeMetricResult;
  avgInventoryBlockedDays: SafeMetricResult;
  returnProcessingCost: number;
  reversePickupCost: number;
  reverseShippingCost: number;
  totalReverseLogisticsCost: number;
  lifecycleBreakdown: {
    status: QcLifecycleStatus;
    count: number;
    sharePct: number | null;
    sampleReturnIds: string[];
  }[];
}

export interface ContributionBridgeStep {
  id: string;
  label: string;
  amount: number;
  kind: 'base' | 'deduction' | 'subtotal' | 'total';
  pctOfRetainedRevenue: number | null;
  note: string;
}

export interface ContributionMarginBridge {
  sampleScaleFactor: number;
  grossMerchandiseValue: number;
  discounts: number;
  netOrderRevenueAllOrders: number;
  undeliveredExcludedRevenue: {
    cancelled: number;
    rto: number;
    inTransit: number;
    total: number;
  };
  deliveredNetOrderRevenue: number;
  refunds: number;
  retainedRevenue: number;
  cogsOnRetainedUnits: number;
  paymentCosts: number;
  forwardFulfilmentCosts: number;
  reversePickupCosts: number;
  reverseTransitCosts: number;
  returnProcessingCosts: number;
  totalReverseLogisticsCosts: number;
  returnedInventoryWriteDown: number; // Non-Resellable 100% COGS + Grade B 40% COGS
  qcEstimatedResaleRecoveryValue: number; // Memo-only: estimated resale value from QC inspections (never double-counted)
  blockedInventoryCapitalAtCogs: number; // Memo-only: returns not yet QC-completed
  customerShippingChargesMemo: number; // Memo-only: customer shipping fee collected (separate from carrier forward cost)
  rawMarketingSpendCompanyScale: number;
  marketingSpendSampleAligned: number;
  contributionBeforeMarketing: number;
  contributionBeforeMarketingPct: SafeMetricResult;
  contributionAfterMarketing: number;
  contributionAfterMarketingPct: SafeMetricResult;
  returnRelatedCostLeakage: {
    refunds: number;
    rtoForwardFreightLost: number;
    reverseLogistics: number;
    inventoryWriteDown: number;
    totalLeakage: number;
    leakagePctOfDeliveredNet: SafeMetricResult;
  };
  steps: ContributionBridgeStep[];
}

export interface ContributionSensitivityInput {
  gradeBWriteDownPct: number; // Baseline 40 (0..100)
  marketingScaleMultiplier: number; // Baseline 1.0 (0.5..1.5)
  illustrativeMarketplaceCommissionPct: number; // Baseline 0 (0..25) applied to Amazon + Myntra retained revenue
}

export interface ContributionSensitivityResult {
  input: ContributionSensitivityInput;
  baselineContributionBeforeMarketing: number;
  scenarioContributionBeforeMarketing: number;
  baselineContributionAfterMarketing: number;
  scenarioContributionAfterMarketing: number;
  baselineMarginPct: number | null;
  scenarioMarginPct: number | null;
  marginDeltaBps: number | null;
  marginDeltaPctPts: number | null;
  rupeeDeltaAfterMarketing: number;
  scenarioGradeBWriteDown: number;
  baselineGradeBWriteDown: number;
  scenarioMarketingSpend: number;
  baselineMarketingSpend: number;
  illustrativeMarketplaceCommissionCost: number;
  marketplaceRetainedRevenueBase: number;
}

export interface PlatformMarketingRow {
  platform: string;
  rawSpendCompanyScale: number;
  alignedSpend: number;
  attributedOrders: number;
  attributedGrossRevenue: number;
  attributedRetainedRevenue: number;
  returnAdjustedRoas: SafeMetricResult;
  revenuePerAdRupee: SafeMetricResult;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  returnRate: SafeMetricResult;
  sampleCampaignIds: string[];
}

export interface CampaignPerformanceRow {
  campaignId: string;
  campaignName: string;
  platform: string;
  campaignType: string;
  status: string;
  rawSpendCompanyScale: number;
  alignedSpend: number;
  attributedOrders: number;
  ordersMissingCreativeId: number;
  attributedGrossRevenue: number;
  attributedRetainedRevenue: number;
  refunds: number;
  returnAdjustedRoas: SafeMetricResult;
  revenuePerAdRupee: SafeMetricResult;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  returnRate: SafeMetricResult;
  rtoOrders: number;
  dispatchedCodOrders: number;
  rtoRate: SafeMetricResult;
  hasSpecMismatchCreative: boolean;
  lowVolumeCaution: boolean;
  sampleOrderIds: string[];
}

export interface CreativePerformanceRow {
  creativeId: string;
  creativeName: string;
  campaignId: string;
  campaignName: string;
  platform: string;
  creatorName: string;
  creativeFormat: string;
  productId: string;
  productName: string;
  promotedColour: string;
  officialLaptopSpec: string;
  advertisedLaptopClaim: string;
  hasClaimMismatch: boolean;
  status: string;
  allocatedAlignedSpend: number;
  attributedOrders: number;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  returnRate: SafeMetricResult;
  laptopFitReturnCount: number;
  colourMismatchReturnCount: number;
  attributedGrossRevenue: number;
  attributedRetainedRevenue: number;
  returnAdjustedRoas: SafeMetricResult;
  lowVolumeCaution: boolean;
  sampleOrderIds: string[];
}

export interface CreatorPerformanceRow {
  creatorName: string;
  creativeCount: number;
  attributedOrders: number;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  returnRate: SafeMetricResult;
  attributedRetainedRevenue: number;
  colourMismatchReturns: number;
  laptopFitReturns: number;
  hasClaimMismatch: boolean;
}

export interface MarketingMetrics {
  rawTotalSpendCompanyScale: number;
  totalAlignedSpend: number;
  attributedOrderCount: number;
  attributedGrossRevenue: number;
  attributedRetainedRevenue: number;
  returnAdjustedRoas: SafeMetricResult;
  revenuePerAdRupee: SafeMetricResult;
  attributionCoveragePct: SafeMetricResult; // (Paid + Assisted Paid + Partial UTM + Marketplace + Direct + Organic + Corporate with known source) vs Missing/Unresolved
  paidAttributionCoveragePct: SafeMetricResult; // Paid + Assisted Paid + Partial UTM / total orders
  paidOrders: number;
  assistedPaidOrders: number;
  missingUtmOrders: number;
  partialUtmOrders: number;
  unresolvedOrders: number;
  attributionBreakdown: {
    classification: AttributionClassification;
    orders: number;
    sharePct: number | null;
    retainedRevenue: number;
    sampleOrderIds: string[];
  }[];
  byPlatform: PlatformMarketingRow[];
  byCampaign: CampaignPerformanceRow[];
  byCreative: CreativePerformanceRow[];
  byCreator: CreatorPerformanceRow[];
}

export interface ProductPerformanceRow {
  productId: string;
  sku: string;
  productName: string;
  productLine: string;
  variant: string;
  colour: string;
  category: ProductCategory;
  officialLaptopCompatibility: string;
  listPrice: number;
  unitCogs: number;
  unitsSold: number; // eligible delivered units
  unitsReturned: number;
  deliveredLineItems: number;
  returnedLineItems: number;
  distinctDeliveredOrders: number;
  distinctReturnedOrders: number;
  customerReturnRate: SafeMetricResult;
  returnLineItemRate: SafeMetricResult;
  returnUnitRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  grossLineRevenue: number;
  refundValue: number;
  retainedRevenue: number;
  topReturnReason: string;
  reasonCounts: Record<string, number>;
  qcGrades: { gradeA: number; gradeB: number; nonResellable: number };
  hasCreativeClaimMismatch: boolean;
  hasContentMismatchOrOutdated: boolean;
  lowVolumeCaution: boolean;
  sampleReturnIds: string[];
}

export interface ProductLineSummaryRow {
  productName: string;
  category: ProductCategory;
  officialLaptopCompatibility: string;
  skuCount: number;
  unitsSold: number;
  unitsReturned: number;
  deliveredLineItems: number;
  returnedLineItems: number;
  distinctDeliveredOrders: number;
  distinctReturnedOrders: number;
  sumVariantDeliveredOrders: number;
  sumVariantReturnedOrders: number;
  variantOrderOverlapCount: number;
  variantReturnedOrderOverlapCount: number;
  customerReturnRate: SafeMetricResult;
  returnLineItemRate: SafeMetricResult;
  returnUnitRate: SafeMetricResult;
  rtoRate: SafeMetricResult;
  retainedRevenue: number;
  refundValue: number;
}

export interface ColourPerformanceRow {
  colour: string;
  skuCount: number;
  unitsSold: number;
  unitsReturned: number;
  distinctDeliveredOrders: number;
  distinctReturnedOrders: number;
  customerReturnRate: SafeMetricResult;
  colourMismatchReturnCount: number;
  retainedRevenue: number;
  refundValue: number;
}

export interface ChannelContentConsistencyRow {
  productId: string;
  sku: string;
  productName: string;
  colour: string;
  officialLaptopSpec: string;
  websiteClaim: string | null;
  websiteStatus: string | null;
  websiteDimensions: string | null;
  websiteImageVersion: string | null;
  amazonClaim: string | null;
  amazonStatus: string | null;
  amazonDimensions: string | null;
  amazonImageVersion: string | null;
  myntraClaim: string | null;
  myntraStatus: string | null;
  myntraDimensions: string | null;
  myntraImageVersion: string | null;
  creativeMaxClaim: string | null;
  flaggedCreativeIds: string[];
  hasLaptopDiscrepancy: boolean;
  hasOutdatedListing: boolean;
  contentVersionIds: string[];
}

export interface ProductAnalyticsMetrics {
  bySku: ProductPerformanceRow[];
  byProductName: ProductLineSummaryRow[];
  byColour: ColourPerformanceRow[];
  contentConsistencyMatrix: ChannelContentConsistencyRow[];
  commuter28LAudit: {
    officialSpec: string;
    flaggedCreatives: {
      creativeId: string;
      creativeName: string;
      advertisedClaim: string;
      attributedOrders: number;
      returnRate: SafeMetricResult;
      laptopFitReturns: number;
    }[];
    flaggedListings: {
      contentVersionId: string;
      channel: string;
      advertisedClaim: string;
      contentStatus: string;
      dimensionsVisibility: string;
      versionDate: string;
    }[];
    colourBreakdown: ProductPerformanceRow[];
    laptopFitReturnSharePct: SafeMetricResult;
  };
  voyager40LSummary: ProductLineSummaryRow | null;
}

export interface ChannelSummaryRow {
  channel: SalesChannel;
  totalOrders: number;
  eligibleDeliveredOrders: number;
  grossOrderValue: number;
  netOrderValue: number;
  deliveredNetRevenue: number;
  refunds: number;
  retainedRevenue: number;
  customerReturnedOrders: number;
  customerReturnRate: SafeMetricResult;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRate: SafeMetricResult;
  reverseLogisticsCost: number;
  sampleOrderIds: string[];
}

export interface TrajectoryPoint {
  bucketKey: string;
  label: string;
  startDate: string;
  endDate: string;
  totalOrders: number;
  eligibleDeliveredOrders: number;
  customerReturnedOrders: number;
  customerReturnRatePct: number | null;
  dispatchedCodOrders: number;
  rtoOrders: number;
  rtoRatePct: number | null;
  retainedRevenue: number;
  refunds: number;
  sampleOrderIds: string[];
}

export interface ReturnInvestigationRow {
  returnId: string;
  orderId: string;
  lineItemId: string;
  orderDate: string;
  customerId: string;
  customerName: string;
  customerType: CustomerType;
  channel: SalesChannel;
  paymentMode: PaymentMode;
  productId: string;
  sku: string;
  productName: string;
  productVersion: string;
  category: ProductCategory;
  colour: string;
  returnType: ReturnType;
  returnStatus: string;
  returnInitiatedDate: string;
  physicalReceiptDate: string | null;
  returnReasonCategory: ReturnReasonCategory;
  qcLifecycleStatus: QcLifecycleStatus;
  qcGrade: QcGrade | 'Pending';
  resellableStatus: string;
  damageCategory: string;
  returnedQuantity: number;
  refundAmount: number;
  reverseCost: number;
  inventoryBlockedDays: number;
  reverseTransitDays: number | null;
}

export interface OperationsMetrics {
  codRtoRate: SafeMetricResult;
  rtoOrderCount: number;
  dispatchedCodOrderCount: number;
  awaitingReversePickupCount: number;
  inReverseTransitCount: number;
  awaitingQcCount: number;
  qcCompletedCount: number;
  gradeACount: number;
  gradeBCount: number;
  nonResellableCount: number;
  totalReverseLogisticsCost: number;
  pickupCost: number;
  reverseShippingCost: number;
  processingCost: number;
  avgInventoryBlockedDays: SafeMetricResult;
  avgReverseTransitDays: SafeMetricResult;
  avgReturnProcessingDays: SafeMetricResult; // receipt to QC inspection days
  byPartner: {
    partner: string;
    totalShipments: number;
    dispatchedCod: number;
    rtoOrders: number;
    rtoRate: SafeMetricResult;
    avgReverseTransitDays: SafeMetricResult;
    forwardCost: number;
  }[];
  attentionQueue: {
    returnId: string;
    orderId: string;
    customerName: string;
    channel: SalesChannel;
    returnType: ReturnType;
    qcLifecycleStatus: QcLifecycleStatus;
    qcGrade: QcGrade | 'Pending';
    priorityReason: string;
    initiatedDate: string;
    physicalReceiptDate: string | null;
    inventoryBlockedDays: number;
    reverseCost: number;
  }[];
}

export interface CustomerSaveQueueItem {
  ticketId: string;
  ticketDate: string;
  customerId: string;
  customerName: string;
  customerType: CustomerType;
  city: string;
  communicationPreference: string;
  orderId: string | null;
  orderStatus: string;
  channel: string;
  productId: string | null;
  productName: string;
  colour: string;
  issueCategory: string;
  issueDescription: string;
  resolutionStatus: string;
  resolutionType: string;
  returnIntentDetected: boolean;
  customerTotalTickets: number;
  customerTotalOrders: number;
  suggestedActionCategory: string;
  suggestedActionRationale: string;
  priorityTier: 'High' | 'Medium' | 'Standard';
}

export type InsightClassification =
  | 'Verified Finding'
  | 'Statistical Pattern'
  | 'Hypothesis Requiring Validation';

export interface DeterministicInsight {
  id: string;
  title: string;
  classification: InsightClassification;
  stakeholder: 'CEO' | 'Growth & Marketing' | 'Operations & Supply Chain' | 'Customer Experience';
  finding: string;
  supportingMetricName: string;
  supportingMetricValue: string;
  numeratorLabel: string;
  numeratorValue: number;
  denominatorLabel: string;
  denominatorValue: number;
  affectedDimension: string;
  supportingRecordEntity: EntityKey;
  supportingRecordIds: string[];
  confidence: ConfidenceLevel;
  businessImplication: string;
  suggestedNextInvestigation: string;
}

export type ReconciliationCategory =
  | 'Mathematical Reconciliation'
  | 'Referential Integrity'
  | 'Data Completeness'
  | 'Metric-Definition Compliance'
  | 'Financial Assumption Validation';

export interface ReconciliationCheckItem {
  id: string;
  category: ReconciliationCategory;
  name: string;
  status: 'Passed' | 'Failed' | 'Warning';
  leftLabel: string;
  leftValue: number;
  rightLabel: string;
  rightValue: number;
  delta: number;
  detail: string;
}

export interface DataQualityIndicator {
  id: string;
  label: string;
  category: 'Completeness' | 'Referential Integrity' | 'Uniqueness' | 'Financial Governance';
  count: number;
  totalEvaluated: number;
  pct: number | null;
  status: 'Healthy' | 'Warning' | 'Failed';
  classification: 'Intentional Synthetic Gap' | 'Automated Structural Check' | 'Governance Review Required';
  detail: string;
  recordEntity: EntityKey | null;
  sampleRecordIds: string[];
}

export interface GovernedMetricRow {
  definition: MetricDefinition;
  liveValue: string;
  numerator: number;
  denominator: number;
  isNA: boolean;
}

export interface MetricReconciliationReport {
  checks: ReconciliationCheckItem[];
  allPassed: boolean;
  hardChecksPassed: boolean;
  warningCount: number;
  failedCount: number;
  integrityDisclaimer: string;
  dataQualityIndicators: DataQualityIndicator[];
  governedMetrics: GovernedMetricRow[];
}

export interface ExecutivePeriodComparisons {
  comparableWindowAvailable: boolean;
  currentWindow: AnalyticsDateWindow;
  previousWindow: AnalyticsDateWindow | null;
  incompletenessNote: string | null;
  retainedRevenue: PeriodDeltaResult;
  customerReturnRate: PeriodDeltaResult;
  codRtoRate: PeriodDeltaResult;
  contributionAfterMarketingPct: PeriodDeltaResult;
  returnCostLeakage: PeriodDeltaResult;
  returnAdjustedRoas: PeriodDeltaResult;
}

export interface AnalyticsBundle {
  filters: AnalyticsFilterState;
  datasetVersion: string;
  seedVersion: string;
  commerce: CommerceMetrics;
  returns: ReturnMetrics;
  contribution: ContributionMarginBridge;
  marketing: MarketingMetrics;
  products: ProductAnalyticsMetrics;
  channels: ChannelSummaryRow[];
  trajectory: TrajectoryPoint[];
  returnInvestigations: ReturnInvestigationRow[];
  operations: OperationsMetrics;
  saveCentreQueue: CustomerSaveQueueItem[];
  insights: DeterministicInsight[];
  reconciliation: MetricReconciliationReport;
  comparisons: ExecutivePeriodComparisons;
}
