import type {
  DamageCategory,
  EntityKey,
  FulfilmentPartner,
  QcGrade,
  ReturnReasonCategory,
  ReturnStatus,
  ReturnType,
  SalesChannel,
} from '../data';
import type { ModuleId } from '../types/platform';
import {
  formatInrCompact,
  formatInrExact,
  safeAverage,
  safePercent,
} from './metrics.calculations';
import { FINANCIAL_ASSUMPTIONS_REGISTRY } from './metrics.definitions';
import {
  countInclusiveDays,
  type FilteredAnalyticsSlice,
  type IndexedDataset,
} from './metrics.filters';
import type {
  AnalyticsBundle,
  ConfidenceLevel,
  ContributionBridgeStep,
  FinancialAssumption,
  SafeMetricResult,
} from './metrics.types';

// ============================================================================
// STEP 7 — OPERATIONS & REVERSE LOGISTICS INTELLIGENCE
// Pure, deterministic, explainable analytics engine built strictly on
// AnalyticsBundle + FilteredAnalyticsSlice + IndexedDataset.
// Zero invented carrier tracking, zero invented costs, zero double counting.
// ============================================================================

export type ReverseLifecycleStage =
  | 'Return / RTO Initiated'
  | 'Pickup Pending'
  | 'Picked Up'
  | 'In Reverse Transit'
  | 'Received at Warehouse'
  | 'QC Pending'
  | 'QC Completed'
  | 'Final Disposition'
  | 'Refund Completed';

export const CANONICAL_LIFECYCLE_STAGES: readonly ReverseLifecycleStage[] = [
  'Return / RTO Initiated',
  'Pickup Pending',
  'Picked Up',
  'In Reverse Transit',
  'Received at Warehouse',
  'QC Pending',
  'QC Completed',
  'Final Disposition',
  'Refund Completed',
];

export type AgeingBucket = '0–3d' | '4–7d' | '8–12d' | '13–20d' | '21+d';

export const CANONICAL_AGEING_BUCKETS: readonly AgeingBucket[] = [
  '0–3d',
  '4–7d',
  '8–12d',
  '13–20d',
  '21+d',
];

export type RefundTrackingStatus =
  | 'Refund Completed'
  | 'Refund Pending (Post-QC)'
  | 'Refund Pending (Awaiting Receipt / QC)'
  | 'Not Applicable (COD RTO)';

export type InventoryDispositionState =
  | 'Restocked to Sellable Inventory'
  | 'Awaiting Restocking Verification'
  | 'Allocated to Outlet / Seconds Sale'
  | 'Awaiting Refurbishment'
  | 'Written Off / Approved Disposal'
  | 'Blocked — Awaiting QC Inspection'
  | 'Blocked — In Reverse Transit'
  | 'Blocked — Pickup Pending';

export type InventoryAvailabilityStatus =
  | 'Available (Post-QC Restocked)'
  | 'Allocated — Outlet / Seconds'
  | 'Written Off'
  | 'Unavailable — Blocked in Reverse Ops';

export type OpsAlertCategory =
  | 'Pickup Overdue'
  | 'Reverse Transit Overdue'
  | 'Warehouse Receipt Delayed'
  | 'QC Backlog'
  | 'High Grade B Concentration'
  | 'Damage-in-Transit Concentration'
  | 'Repeated Defects by SKU'
  | 'Excessive Inventory Blockage'
  | 'Refund Processing Delays'
  | 'Return Inventory Overlapping with Stock-Outs';

export type OpsEvidentialClass =
  | 'Verified Synthetic Observation'
  | 'Discovery-Transcript Fact'
  | 'Hypothesis'
  | 'Recommended Investigation';

export const OPERATIONS_OWNERS: readonly string[] = [
  'Farhan Qureshi (Head of Ops)',
  'Vikram Deshmukh (Reverse Logistics)',
  'Ananya Rao (Warehouse QC)',
  'Suresh Nair (Inventory Control)',
  'Deepak Joshi (Refunds & Recon)',
];

export const QC_INSPECTORS: readonly string[] = [
  'Ananya Rao (QC Lead)',
  'Manoj Kulkarni (QC Specialist)',
  'Priya Menon (QC Specialist)',
  'Rakesh Yadav (QC Specialist)',
];

export interface OpsGovernedKpi {
  id: string;
  label: string;
  value: string;
  unitHint: string;
  comparisonHint: string;
  footnote: string;
  numerator: string;
  denominator: string;
  formula: string;
  grain: string;
  reportingWindow: string;
  exclusions: string;
  confidence: ConfidenceLevel;
  evidentialClassification: 'synthetic' | 'modelled' | 'estimated' | 'transcript-derived';
  tone: 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';
  iconName:
    | 'RotateCcw'
    | 'Truck'
    | 'Clock'
    | 'CheckCircle2'
    | 'ShieldAlert'
    | 'Layers'
    | 'IndianRupee'
    | 'Database'
    | 'Target'
    | 'Percent';
}

export interface OpsCaseMutation {
  returnId: string;
  assignedOwner?: string;
  statusNote?: string;
  updatedAt: string;
}

export interface OperationalReturnRecord {
  returnId: string;
  orderId: string;
  lineItemId: string;
  customerId: string;
  customerName: string;
  productId: string | null;
  productName: string;
  productLine: string;
  sku: string;
  variant: string;
  colour: string;
  officialLaptopSpec: string;
  channel: SalesChannel;
  paymentMode: string;
  returnType: ReturnType;
  returnReasonCategory: ReturnReasonCategory;
  returnReasonText: string;
  returnedQuantity: number;
  unitCogs: number;
  returnedCogsValue: number;
  returnInitiatedDate: string;
  pickupScheduledDate: string | null; // Not captured in v2.1.0 schema — explicitly null
  actualPickupDate: string | null;
  courierPartner: FulfilmentPartner | 'Unlinked Carrier';
  reverseAwbReference: string | null; // No live carrier API — explicitly null
  reverseTransitStartDate: string | null;
  warehouseReceiptDate: string | null;
  qcInspectionDate: string | null;
  qcInspectionId: string | null;
  qcStatus: 'QC Completed' | 'QC Pending / Uninspected' | 'Not Yet Received';
  qcGrade: QcGrade | null;
  damageCategory: DamageCategory | null;
  isDamageInTransit: boolean;
  lifecycleStage: ReverseLifecycleStage;
  daysInCurrentStage: number;
  totalElapsedDays: number;
  ageingBucket: AgeingBucket;
  reverseTransitDays: number | null;
  qcTurnaroundDays: number | null;
  inventoryBlockedDays: number;
  expectedNextAction: string;
  assignedOwner: string;
  refundStatus: RefundTrackingStatus;
  rawReturnStatus: ReturnStatus;
  refundAmount: number;
  pickupCost: number;
  reverseShippingCost: number;
  processingCost: number;
  totalReverseCost: number;
  forwardShippingCostOrderShare: number;
  gradeBImpairmentCost: number;
  nonResellableWriteDownCost: number;
  qcMemoRecoveryValue: number;
  isBlockedInReverseOps: boolean;
  inventoryLocation: string;
  inventoryAvailability: InventoryAvailabilityStatus;
  inventoryDisposition: InventoryDispositionState;
  dispositionDate: string | null;
  recoveryStatus: string;
  isPickupDelayed: boolean;
  isReverseTransitDelayed: boolean;
  isWarehouseReceiptDelayed: boolean;
  isRefundDelayed: boolean;
  linkedSupportTicketId: string | null;
  statusNote: string | null;
  isUserModified: boolean;
}

export interface QcInspectionDetailRecord {
  inspectionId: string | null;
  returnId: string;
  orderId: string;
  productId: string | null;
  productName: string;
  productLine: string;
  sku: string;
  variant: string;
  colour: string;
  channel: SalesChannel;
  returnType: ReturnType;
  returnedQuantity: number;
  receiptDate: string | null;
  inspectionDate: string | null;
  turnaroundDays: number | null;
  inspectorName: string;
  inspectionStatus: 'Completed' | 'QC Pending / Uninspected';
  productCondition: string;
  packagingCondition: string;
  tagsIntact: 'Yes' | 'No' | 'Pending Inspection';
  zipperAndStitchingCondition: string;
  laptopCompartmentCondition: string;
  cosmeticDamage: string;
  damageInTransit: boolean;
  damageCategory: DamageCategory | 'Pending Inspection';
  qcGrade: QcGrade | 'QC Pending / Uninspected';
  inspectionNotes: string;
  evidenceReference: string;
  finalRecommendation: string;
  memoRecoveryValue: number;
  returnedCogs: number;
}

export interface QcComparisonRow {
  key: string;
  label: string;
  sublabel: string;
  physicallyReceived: number;
  inspectedCount: number;
  pendingQcCount: number;
  gradeACount: number;
  gradeBCount: number;
  nonResellableCount: number;
  gradeAPct: SafeMetricResult;
  gradeBPct: SafeMetricResult;
  nonResellablePct: SafeMetricResult;
  damageInTransitCount: number;
  damageInTransitRate: SafeMetricResult;
  avgTurnaroundDays: SafeMetricResult;
  customerReturnInspected: number;
  rtoInspected: number;
}

export interface QcInspectorWorkloadRow {
  inspectorName: string;
  inspectedRecords: number;
  inspectedUnits: number;
  gradeACount: number;
  gradeBCount: number;
  nonResellableCount: number;
  avgTurnaroundDays: SafeMetricResult;
  gradeAPct: SafeMetricResult;
}

export interface InventoryRecoveryFunnelStep {
  id: string;
  label: string;
  units: number;
  shareOfReturnedUnitsPct: number | null;
  cogsValue: number;
  note: string;
  tone: 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';
}

export interface InventoryBlockageRow {
  stage: string;
  units: number;
  records: number;
  cogsExposure: number;
  shareOfBlockedUnitsPct: number | null;
  note: string;
}

export interface StockOutOverlapRow {
  productLine: string;
  sku: string;
  productName: string;
  colour: string;
  deliveredUnitsInWindow: number;
  returnedUnitsInWindow: number;
  blockedUnitsCurrently: number;
  gradeARestockedUnits: number;
  gradeAAwaitingRestockUnits: number;
  blockedCogsValue: number;
  isCommuter28L: boolean;
  overlapSignal: string;
}

export interface OperationsCostComponentRow {
  id: string;
  component: string;
  amount: number;
  customerReturnAmount: number;
  codRtoAmount: number;
  assumptionId: string;
  provenanceClass:
    | 'Synthetic Record Value'
    | 'Documented FIN-ASSUMP'
    | 'Memo Only (Zero Double Count)'
    | 'Not Modelled / Excluded';
  accountingRole:
    | 'P&L Variable Cost'
    | 'Revenue Reduction'
    | 'Working Capital Memo'
    | 'Resale Memo'
    | 'Excluded Scope';
  formulaNote: string;
}

export interface OperationsHandoffLink {
  targetModule: ModuleId;
  label: string;
  description: string;
  context: {
    label: string;
    channel?: string;
    productName?: string;
    colour?: string;
    reason?: string;
    returnId?: string;
    ticketId?: string;
  };
}

export interface OperationalInvestigationAction {
  id: string;
  priority: 'P1 — Critical' | 'P2 — High' | 'P3 — Medium';
  priorityScore: number;
  category: OpsAlertCategory;
  issueTitle: string;
  evidentialClass: OpsEvidentialClass;
  affectedRecords: number;
  affectedUnits: number;
  evidence: string;
  exposureSummary: string;
  confidence: ConfidenceLevel;
  recommendedNextAction: string;
  responsibleTeam: string;
  handoff: OperationsHandoffLink;
  sampleReturnIds: string[];
}

export interface OperationsIntelligenceView {
  commandCentre: {
    kpis: OpsGovernedKpi[];
    customerVsRtoSplit: {
      customerReturnLines: number;
      customerReturnOrders: number;
      customerReturnUnits: number;
      rtoLines: number;
      rtoOrders: number;
      rtoUnits: number;
      customerReverseCost: number;
      rtoReverseCost: number;
      customerBlockedUnits: number;
      rtoBlockedUnits: number;
    };
    lifecycleStageCounts: {
      stage: ReverseLifecycleStage;
      totalRecords: number;
      customerReturnRecords: number;
      rtoRecords: number;
      units: number;
    }[];
    discoveryContextCards: {
      id: string;
      title: string;
      transcriptFact: string;
      syntheticWindowMeasurement: string;
    }[];
  };
  tracker: {
    records: OperationalReturnRecord[];
    ageingDistribution: {
      bucket: AgeingBucket;
      totalRecords: number;
      customerReturnRecords: number;
      rtoRecords: number;
    }[];
    delaySummary: {
      delayedPickupCount: number;
      delayedReverseTransitCount: number;
      delayedWarehouseReceiptCount: number;
      delayedRefundCount: number;
    };
    courierSummary: {
      partner: string;
      totalReturnRecords: number;
      customerReturnRecords: number;
      rtoRecords: number;
      avgReverseTransitDays: SafeMetricResult;
      delayedTransitCount: number;
      totalReverseCost: number;
    }[];
  };
  qcWorkspace: {
    inspections: QcInspectionDetailRecord[];
    summary: {
      physicallyReceivedRecords: number;
      qcCompletedRecords: number;
      qcPendingRecords: number;
      qcCompletionRate: SafeMetricResult;
      avgQcTurnaroundDays: SafeMetricResult;
      damageInTransitRecords: number;
      damageInTransitRate: SafeMetricResult;
      gradeARecords: number;
      gradeBRecords: number;
      nonResellableRecords: number;
      gradeAUnits: number;
      gradeBUnits: number;
      nonResellableUnits: number;
      pendingQcUnits: number;
      gradeARate: SafeMetricResult;
      gradeBRate: SafeMetricResult;
      nonResellableRate: SafeMetricResult;
    };
    defectDistribution: {
      damageCategory: DamageCategory;
      records: number;
      units: number;
      shareOfInspectedPct: number | null;
      customerReturnRecords: number;
      rtoRecords: number;
    }[];
    byProduct: QcComparisonRow[];
    byChannel: QcComparisonRow[];
    byInspector: QcInspectorWorkloadRow[];
  };
  inventoryRecovery: {
    unitSummary: {
      returnedUnits: number;
      customerReturnedUnits: number;
      rtoReturnedUnits: number;
      gradeARecoverableUnits: number;
      gradeBUnits: number;
      nonResellableUnits: number;
      awaitingInspectionUnits: number;
      awaitingRefurbishmentUnits: number;
      awaitingRestockingUnits: number;
      restockedToSellableUnits: number;
      allocatedToOutletUnits: number;
      writtenOffUnits: number;
      totalBlockedUnits: number;
      uninspectedBlockedCogs: number;
      postQcPendingReleaseCogs: number;
      totalBlockedCogs: number;
    };
    funnel: InventoryRecoveryFunnelStep[];
    blockageBreakdown: InventoryBlockageRow[];
    stockOutOverlap: StockOutOverlapRow[];
    commuter28LHighlight: {
      deliveredUnits: number;
      returnedUnits: number;
      blockedUnits: number;
      blockedCogs: number;
      gradeARestockedUnits: number;
      gradeAAwaitingRestockUnits: number;
      transcriptNote: string;
    };
  };
  financialImpact: {
    totalReverseLogisticsCost: number;
    reversePickupCost: number;
    reverseTransitCost: number;
    qcProcessingCost: number;
    forwardFreightOnReturnedOrders: number;
    rtoForwardFreightLost: number;
    gradeBImpairmentCost: number;
    nonResellableWriteDownCost: number;
    totalReturnedInventoryWriteDown: number;
    customerRefundOutflow: number;
    memoResaleRecoveryValue: number;
    blockedInventoryCapitalAtCogs: number;
    costComponents: OperationsCostComponentRow[];
    contributionBridgeSteps: ContributionBridgeStep[];
    contributionMarginPctFormatted: string;
    contributionAfterMarketingFormatted: string;
    applicableAssumptions: FinancialAssumption[];
    zeroDoubleCountNote: string;
  };
  alerts: OperationalInvestigationAction[];
  filterOptions: {
    channels: SalesChannel[];
    couriers: string[];
    productLines: string[];
    lifecycleStages: ReverseLifecycleStage[];
    qcGrades: string[];
    refundStatuses: RefundTrackingStatus[];
  };
}

// ============================================================================
// DETERMINISTIC HELPERS
// ============================================================================

function stableHash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) {
    h = (h * 31 + input.charCodeAt(i)) >>> 0;
  }
  return h;
}

function diffDaysNonNegative(startIso: string, endIso: string): number {
  if (endIso < startIso) return 0;
  return Math.max(0, countInclusiveDays(startIso, endIso) - 1);
}

function avgDays(values: number[]): SafeMetricResult {
  const sum = values.reduce((s, v) => s + v, 0);
  return safeAverage(sum, values.length, 1, 'd');
}

function classifyAgeingBucket(days: number): AgeingBucket {
  if (days <= 3) return '0–3d';
  if (days <= 7) return '4–7d';
  if (days <= 12) return '8–12d';
  if (days <= 20) return '13–20d';
  return '21+d';
}

function assignOpsOwner(
  stage: ReverseLifecycleStage,
  isRefundDelayed: boolean
): string {
  if (isRefundDelayed || stage === 'Final Disposition' || stage === 'Refund Completed') {
    return 'Deepak Joshi (Refunds & Recon)';
  }
  if (stage === 'QC Pending' || stage === 'Received at Warehouse' || stage === 'QC Completed') {
    return 'Ananya Rao (Warehouse QC)';
  }
  if (stage === 'Pickup Pending' || stage === 'Picked Up' || stage === 'In Reverse Transit') {
    return 'Vikram Deshmukh (Reverse Logistics)';
  }
  return 'Suresh Nair (Inventory Control)';
}

function assignInspector(inspectionId: string): string {
  return QC_INSPECTORS[stableHash(inspectionId) % QC_INSPECTORS.length];
}

function buildQcConditionSummary(
  qcGrade: QcGrade,
  damageCategory: DamageCategory,
  returnReason: ReturnReasonCategory
): {
  productCondition: string;
  packagingCondition: string;
  tagsIntact: 'Yes' | 'No';
  zipperAndStitchingCondition: string;
  laptopCompartmentCondition: string;
  cosmeticDamage: string;
  finalRecommendation: string;
} {
  if (qcGrade === 'Grade A') {
    return {
      productCondition: 'Mint / Unused — Ready for Restock Verification',
      packagingCondition:
        damageCategory === 'Packaging Damaged Only'
          ? 'Outer polybag worn; re-bagging required'
          : 'Original outer & inner packaging intact',
      tagsIntact: 'Yes',
      zipperAndStitchingCondition: 'Passed — smooth zippers & intact seams',
      laptopCompartmentCondition:
        returnReason === 'Laptop Fit Issue'
          ? 'Clean & undamaged (compatibility mismatch, not defect)'
          : 'Clean padding & intact Velcro strap',
      cosmeticDamage: 'None observed',
      finalRecommendation: 'Restock to Sellable Inventory after putaway scan',
    };
  }
  if (qcGrade === 'Grade B') {
    return {
      productCondition: 'Light handling wear / minor cosmetic imperfection',
      packagingCondition: 'Opened / replacement packaging required',
      tagsIntact: damageCategory === 'Minor Scuff / Dust' ? 'Yes' : 'No',
      zipperAndStitchingCondition:
        damageCategory === 'Zipper / Strap Defect'
          ? 'Minor pull/stitching rework required'
          : 'Functional — passed tension test',
      laptopCompartmentCondition: 'Functional — light wipe-down needed',
      cosmeticDamage: damageCategory,
      finalRecommendation: 'Route to Refurbishment / Outlet Seconds (40% COGS impairment)',
    };
  }
  return {
    productCondition: 'Structural / Water / Fabric damage — Non-resellable',
    packagingCondition: 'Compromised / discarded',
    tagsIntact: 'No',
    zipperAndStitchingCondition:
      damageCategory === 'Zipper / Strap Defect'
        ? 'Failed — broken zipper/strap tear'
        : 'Compromised alongside primary defect',
    laptopCompartmentCondition:
      damageCategory === 'Transit Water Damage'
        ? 'Moisture ingress in foam lining'
        : 'Compromised / unfit for resale',
    cosmeticDamage: damageCategory,
    finalRecommendation: 'Approve 100% COGS Write-Off & Controlled Disposal',
  };
}

function buildQcComparisonRows(
  inspections: QcInspectionDetailRecord[],
  keyExtractor: (item: QcInspectionDetailRecord) => { key: string; label: string; sublabel: string }
): QcComparisonRow[] {
  const buckets = new Map<
    string,
    { label: string; sublabel: string; items: QcInspectionDetailRecord[] }
  >();
  for (const item of inspections) {
    const { key, label, sublabel } = keyExtractor(item);
    const existing = buckets.get(key);
    if (existing) {
      existing.items.push(item);
    } else {
      buckets.set(key, { label, sublabel, items: [item] });
    }
  }

  return [...buckets.entries()]
    .map(([key, bucket]) => {
      const completed = bucket.items.filter((i) => i.inspectionStatus === 'Completed');
      const pending = bucket.items.length - completed.length;
      const gradeACount = completed.filter((i) => i.qcGrade === 'Grade A').length;
      const gradeBCount = completed.filter((i) => i.qcGrade === 'Grade B').length;
      const nonResellableCount = completed.filter((i) => i.qcGrade === 'Non-Resellable').length;
      const ditCount = completed.filter((i) => i.damageInTransit).length;
      const turnaroundVals = completed
        .map((i) => i.turnaroundDays)
        .filter((v): v is number => v !== null);

      return {
        key,
        label: bucket.label,
        sublabel: bucket.sublabel,
        physicallyReceived: bucket.items.length,
        inspectedCount: completed.length,
        pendingQcCount: pending,
        gradeACount,
        gradeBCount,
        nonResellableCount,
        gradeAPct: safePercent(gradeACount, completed.length, 1),
        gradeBPct: safePercent(gradeBCount, completed.length, 1),
        nonResellablePct: safePercent(nonResellableCount, completed.length, 1),
        damageInTransitCount: ditCount,
        damageInTransitRate: safePercent(ditCount, completed.length, 1),
        avgTurnaroundDays: avgDays(turnaroundVals),
        customerReturnInspected: completed.filter(
          (i) => i.returnType === 'Customer-Initiated Return'
        ).length,
        rtoInspected: completed.filter((i) => i.returnType === 'Courier RTO').length,
      };
    })
    .sort((a, b) => b.physicallyReceived - a.physicallyReceived);
}

// ============================================================================
// MAIN ENGINE — computeOperationsIntelligenceView
// ============================================================================

export function computeOperationsIntelligenceView(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  opsMutations: Record<string, OpsCaseMutation> = {}
): OperationsIntelligenceView {
  const { startDate, endDate } = bundle.filters.dateWindow;
  const reportingWindow = `${startDate} → ${endDate}`;

  // Count return lines per order so order-level forward freight is pro-rated with zero double-counting
  const returnLineCountByOrder = new Map<string, number>();
  for (const ret of slice.returns) {
    returnLineCountByOrder.set(ret.orderId, (returnLineCountByOrder.get(ret.orderId) ?? 0) + 1);
  }

  // Index support tickets by orderId within active window (or any linked order) for drawer transparency
  const ticketByOrderId = new Map<string, string>();
  for (const t of slice.tickets) {
    if (t.orderId && !ticketByOrderId.has(t.orderId)) {
      ticketByOrderId.set(t.orderId, t.ticketId);
    }
  }

  // Build normalized OperationalReturnRecord[] strictly from slice.returns
  const operationalRecords: OperationalReturnRecord[] = slice.returns.map((ret) => {
    const order = indexed.orderById.get(ret.orderId) ?? null;
    const customer = indexed.customerById.get(ret.customerId) ?? null;
    const lineItem = indexed.lineItemById.get(ret.lineItemId) ?? null;
    const product = lineItem ? indexed.productById.get(lineItem.productId) ?? null : null;
    const fulfilment = indexed.fulfilmentByOrderId.get(ret.orderId) ?? null;
    const rl = indexed.reverseLogisticsByReturnId.get(ret.returnId) ?? null;
    const rawQc = indexed.qcByReturnId.get(ret.returnId) ?? null;

    // Respect active reporting endDate boundary so future downstream events never leak
    const actualPickupDate =
      fulfilment?.reversePickupDate && fulfilment.reversePickupDate <= endDate
        ? fulfilment.reversePickupDate
        : null;
    const warehouseReceiptDate =
      ret.physicalReceiptDate && ret.physicalReceiptDate <= endDate
        ? ret.physicalReceiptDate
        : null;
    const qc =
      rawQc && rawQc.inspectionDate <= endDate && warehouseReceiptDate !== null ? rawQc : null;
    const qcInspectionDate = qc ? qc.inspectionDate : null;

    const isRto = ret.returnType === 'Courier RTO';
    const unitCogs = lineItem?.unitCogs ?? product?.unitCogs ?? 0;
    const returnedCogsValue = unitCogs * ret.returnedQuantity;
    const linesOnOrder = returnLineCountByOrder.get(ret.orderId) ?? 1;
    const forwardShippingCostOrderShare =
      fulfilment ? fulfilment.forwardShippingCost / linesOnOrder : 0;

    // Reverse transit & QC turnaround durations
    const reverseTransitDays =
      actualPickupDate && warehouseReceiptDate
        ? diffDaysNonNegative(actualPickupDate, warehouseReceiptDate)
        : actualPickupDate && !warehouseReceiptDate
          ? diffDaysNonNegative(actualPickupDate, endDate)
          : null;

    const qcTurnaroundDays =
      warehouseReceiptDate && qcInspectionDate
        ? diffDaysNonNegative(warehouseReceiptDate, qcInspectionDate)
        : null;

    const totalElapsedDays = diffDaysNonNegative(ret.returnInitiatedDate, endDate);
    const ageingBucket = classifyAgeingBucket(totalElapsedDays);

    // QC status & damage-in-transit classification (strictly NEVER infer defects on uninspected items)
    const qcStatus: OperationalReturnRecord['qcStatus'] = qc
      ? 'QC Completed'
      : warehouseReceiptDate
        ? 'QC Pending / Uninspected'
        : 'Not Yet Received';

    const qcGrade: QcGrade | null = qc ? qc.qcGrade : null;
    const damageCategory: DamageCategory | null = qc ? qc.damageCategory : null;
    const isDamageInTransit = Boolean(
      qc &&
        (qc.damageCategory === 'Transit Water Damage' ||
          ret.returnReasonCategory === 'Damaged in Transit')
    );

    // 9-stage canonical reverse logistics lifecycle classification
    let lifecycleStage: ReverseLifecycleStage;
    let stageStartDate: string;
    if (!actualPickupDate && !warehouseReceiptDate) {
      const waitDays = diffDaysNonNegative(ret.returnInitiatedDate, endDate);
      lifecycleStage = waitDays === 0 ? 'Return / RTO Initiated' : 'Pickup Pending';
      stageStartDate = ret.returnInitiatedDate;
    } else if (actualPickupDate && !warehouseReceiptDate) {
      const transitSoFar = diffDaysNonNegative(actualPickupDate, endDate);
      lifecycleStage = transitSoFar <= 1 ? 'Picked Up' : 'In Reverse Transit';
      stageStartDate = actualPickupDate;
    } else if (warehouseReceiptDate && !qc) {
      const dockDays = diffDaysNonNegative(warehouseReceiptDate, endDate);
      lifecycleStage = dockDays === 0 ? 'Received at Warehouse' : 'QC Pending';
      stageStartDate = warehouseReceiptDate;
    } else {
      // QC Completed
      const qcAge = diffDaysNonNegative(qcInspectionDate!, endDate);
      if (!isRto && ret.returnStatus === 'Refund Completed') {
        lifecycleStage = 'Refund Completed';
        stageStartDate = qcInspectionDate!;
      } else if (
        qcAge >= 1 ||
        ret.returnStatus === 'RTO Closed at Origin' ||
        qc!.resellableStatus !== 'Resellable - Primary Stock'
      ) {
        lifecycleStage = 'Final Disposition';
        stageStartDate = qcInspectionDate!;
      } else {
        lifecycleStage = 'QC Completed';
        stageStartDate = qcInspectionDate!;
      }
    }

    const daysInCurrentStage = diffDaysNonNegative(stageStartDate, endDate);

    // Inventory disposition & restocking verification guardrail
    // Grade A units CANNOT immediately fulfil orders before inspection AND restocking verification (qcAge >= 1d)
    let inventoryDisposition: InventoryDispositionState;
    let inventoryAvailability: InventoryAvailabilityStatus;
    let inventoryLocation: string;
    let dispositionDate: string | null = null;
    let recoveryStatus: string;
    let isBlockedInReverseOps = false;

    if (!actualPickupDate && !warehouseReceiptDate) {
      inventoryDisposition = 'Blocked — Pickup Pending';
      inventoryAvailability = 'Unavailable — Blocked in Reverse Ops';
      inventoryLocation = 'Customer / Origin Hub (Awaiting Pickup)';
      recoveryStatus = 'Blocked pre-pickup';
      isBlockedInReverseOps = true;
    } else if (!warehouseReceiptDate) {
      inventoryDisposition = 'Blocked — In Reverse Transit';
      inventoryAvailability = 'Unavailable — Blocked in Reverse Ops';
      inventoryLocation = `In Transit (${fulfilment?.fulfilmentPartner ?? 'Carrier'})`;
      recoveryStatus = 'Blocked in reverse transit';
      isBlockedInReverseOps = true;
    } else if (!qc) {
      inventoryDisposition = 'Blocked — Awaiting QC Inspection';
      inventoryAvailability = 'Unavailable — Blocked in Reverse Ops';
      inventoryLocation = 'Breltz Mumbai Warehouse — Returns Dock (QC Queue)';
      recoveryStatus = 'Awaiting QC grading';
      isBlockedInReverseOps = true;
    } else if (qc.qcGrade === 'Grade A') {
      const postQcDays = diffDaysNonNegative(qc.inspectionDate, endDate);
      if (postQcDays < 1) {
        inventoryDisposition = 'Awaiting Restocking Verification';
        inventoryAvailability = 'Unavailable — Blocked in Reverse Ops';
        inventoryLocation = 'Breltz Warehouse — Putaway Verification Hold';
        dispositionDate = null;
        recoveryStatus = 'Grade A — awaiting putaway verification';
        isBlockedInReverseOps = true;
      } else {
        inventoryDisposition = 'Restocked to Sellable Inventory';
        inventoryAvailability = 'Available (Post-QC Restocked)';
        inventoryLocation = 'Breltz Warehouse — Primary Sellable Bin';
        dispositionDate = qc.inspectionDate;
        recoveryStatus = 'Restocked (verified Grade A)';
        isBlockedInReverseOps = false;
      }
    } else if (qc.qcGrade === 'Grade B') {
      const postQcDays = diffDaysNonNegative(qc.inspectionDate, endDate);
      if (postQcDays < 1) {
        inventoryDisposition = 'Awaiting Refurbishment';
        inventoryAvailability = 'Unavailable — Blocked in Reverse Ops';
        inventoryLocation = 'Breltz Warehouse — Refurbishment Bench';
        dispositionDate = null;
        recoveryStatus = 'Grade B — refurbishment queue';
        isBlockedInReverseOps = true;
      } else {
        inventoryDisposition = 'Allocated to Outlet / Seconds Sale';
        inventoryAvailability = 'Allocated — Outlet / Seconds';
        inventoryLocation = 'Breltz Warehouse — Seconds / Outlet Rack';
        dispositionDate = qc.inspectionDate;
        recoveryStatus = 'Allocated to Outlet (40% COGS impairment)';
        isBlockedInReverseOps = false;
      }
    } else {
      inventoryDisposition = 'Written Off / Approved Disposal';
      inventoryAvailability = 'Written Off';
      inventoryLocation = 'Breltz Warehouse — Quarantine / Write-Off Cage';
      dispositionDate = qc.inspectionDate;
      recoveryStatus = 'Written off (100% COGS)';
      isBlockedInReverseOps = false;
    }

    // Refund tracking status (COD RTO is strictly Not Applicable — zero cash refund!)
    let refundStatus: RefundTrackingStatus;
    if (isRto) {
      refundStatus = 'Not Applicable (COD RTO)';
    } else if (ret.returnStatus === 'Refund Completed') {
      refundStatus = 'Refund Completed';
    } else if (qc) {
      refundStatus = 'Refund Pending (Post-QC)';
    } else {
      refundStatus = 'Refund Pending (Awaiting Receipt / QC)';
    }

    // Operational delay flags
    const isPickupDelayed =
      (lifecycleStage === 'Return / RTO Initiated' || lifecycleStage === 'Pickup Pending') &&
      daysInCurrentStage > 3;
    const isReverseTransitDelayed =
      (lifecycleStage === 'Picked Up' || lifecycleStage === 'In Reverse Transit') &&
      (reverseTransitDays ?? daysInCurrentStage) > 9;
    const isWarehouseReceiptDelayed = !warehouseReceiptDate && totalElapsedDays > 10;
    const isRefundDelayed =
      !isRto &&
      refundStatus !== 'Refund Completed' &&
      ((qc !== null && diffDaysNonNegative(qc.inspectionDate, endDate) > 2) ||
        totalElapsedDays > 12);

    // Expected next action
    let expectedNextAction: string;
    if (lifecycleStage === 'Return / RTO Initiated' || lifecycleStage === 'Pickup Pending') {
      expectedNextAction = isPickupDelayed
        ? 'Escalate overdue reverse pickup (>3d) with carrier hub'
        : 'Confirm courier pickup handover scan';
    } else if (lifecycleStage === 'Picked Up' || lifecycleStage === 'In Reverse Transit') {
      expectedNextAction = isReverseTransitDelayed
        ? 'Escalate overdue inbound transit (>9d) and locate shipment'
        : 'Monitor carrier inbound transit and confirm warehouse dock scan';
    } else if (lifecycleStage === 'Received at Warehouse' || lifecycleStage === 'QC Pending') {
      expectedNextAction = 'Complete physical QC grading & tag verification';
    } else if (inventoryDisposition === 'Awaiting Restocking Verification') {
      expectedNextAction = 'Complete Grade A bin putaway verification before enabling stock';
    } else if (inventoryDisposition === 'Awaiting Refurbishment') {
      expectedNextAction = 'Finish Grade B cleaning/re-tagging and transfer to Outlet stock';
    } else if (refundStatus === 'Refund Pending (Post-QC)') {
      expectedNextAction = 'Release post-QC customer refund settlement';
    } else if (isRto) {
      expectedNextAction = 'Reconcile COD RTO closure & carrier forward/reverse billing';
    } else {
      expectedNextAction = 'Closed — archived for audit & reconciliation';
    }

    // Reconciled financial costs (strictly from synthetic records & FIN-ASSUMP-03 / FIN-ASSUMP-06)
    const pickupCost = rl?.pickupCost ?? 0;
    const reverseShippingCost = rl?.reverseShippingCost ?? 0;
    const processingCost = rl?.processingCost ?? 0;
    const totalReverseCost = pickupCost + reverseShippingCost + processingCost;

    const gradeBImpairmentCost = qc?.qcGrade === 'Grade B' ? returnedCogsValue * 0.4 : 0;
    const nonResellableWriteDownCost = qc?.qcGrade === 'Non-Resellable' ? returnedCogsValue : 0;
    const qcMemoRecoveryValue = qc?.recoveryValue ?? 0;

    const inventoryBlockedDays = rl?.inventoryBlockedDays ?? totalElapsedDays;

    const mutation = opsMutations[ret.returnId];
    const defaultOwner = assignOpsOwner(lifecycleStage, isRefundDelayed);

    return {
      returnId: ret.returnId,
      orderId: ret.orderId,
      lineItemId: ret.lineItemId,
      customerId: ret.customerId,
      customerName: customer?.customerName ?? 'Unlinked Customer',
      productId: product?.productId ?? null,
      productName: product?.productName ?? 'Unlinked Product',
      productLine: product?.productLine ?? 'Unlinked',
      sku: product?.sku ?? 'UNLINKED-SKU',
      variant: product?.variant ?? '—',
      colour: product?.colour ?? '—',
      officialLaptopSpec: product?.officialLaptopCompatibility ?? 'Not documented',
      channel: ret.returnChannel,
      paymentMode: order?.paymentMode ?? (isRto ? 'COD' : 'Prepaid'),
      returnType: ret.returnType,
      returnReasonCategory: ret.returnReasonCategory,
      returnReasonText: ret.returnReasonText,
      returnedQuantity: ret.returnedQuantity,
      unitCogs,
      returnedCogsValue,
      returnInitiatedDate: ret.returnInitiatedDate,
      pickupScheduledDate: null,
      actualPickupDate,
      courierPartner: fulfilment?.fulfilmentPartner ?? 'Unlinked Carrier',
      reverseAwbReference: null,
      reverseTransitStartDate: actualPickupDate,
      warehouseReceiptDate,
      qcInspectionDate,
      qcInspectionId: qc?.inspectionId ?? null,
      qcStatus,
      qcGrade,
      damageCategory,
      isDamageInTransit,
      lifecycleStage,
      daysInCurrentStage,
      totalElapsedDays,
      ageingBucket,
      reverseTransitDays,
      qcTurnaroundDays,
      inventoryBlockedDays,
      expectedNextAction,
      assignedOwner: mutation?.assignedOwner ?? defaultOwner,
      refundStatus,
      rawReturnStatus: ret.returnStatus,
      refundAmount: isRto ? 0 : ret.refundAmount,
      pickupCost,
      reverseShippingCost,
      processingCost,
      totalReverseCost,
      forwardShippingCostOrderShare,
      gradeBImpairmentCost,
      nonResellableWriteDownCost,
      qcMemoRecoveryValue,
      isBlockedInReverseOps,
      inventoryLocation,
      inventoryAvailability,
      inventoryDisposition,
      dispositionDate,
      recoveryStatus,
      isPickupDelayed,
      isReverseTransitDelayed,
      isWarehouseReceiptDelayed,
      isRefundDelayed,
      linkedSupportTicketId: ticketByOrderId.get(ret.orderId) ?? null,
      statusNote: mutation?.statusNote ?? null,
      isUserModified: Boolean(mutation),
    };
  });

  // Sort tracker/ledger newest return first for operational triage
  operationalRecords.sort((a, b) =>
    b.returnInitiatedDate.localeCompare(a.returnInitiatedDate) ||
    b.returnId.localeCompare(a.returnId)
  );

  // Core population splits
  const customerRecords = operationalRecords.filter(
    (r) => r.returnType === 'Customer-Initiated Return'
  );
  const rtoRecords = operationalRecords.filter((r) => r.returnType === 'Courier RTO');

  const distinctCustomerReturnOrders = new Set(customerRecords.map((r) => r.orderId)).size;
  const distinctRtoOrders = new Set(rtoRecords.map((r) => r.orderId)).size;
  const totalReturnedUnits = operationalRecords.reduce((s, r) => s + r.returnedQuantity, 0);
  const customerReturnedUnits = customerRecords.reduce((s, r) => s + r.returnedQuantity, 0);
  const rtoReturnedUnits = rtoRecords.reduce((s, r) => s + r.returnedQuantity, 0);

  // Stage buckets
  const pickupPendingRecs = operationalRecords.filter(
    (r) => r.lifecycleStage === 'Return / RTO Initiated' || r.lifecycleStage === 'Pickup Pending'
  );
  const reverseTransitRecs = operationalRecords.filter(
    (r) => r.lifecycleStage === 'Picked Up' || r.lifecycleStage === 'In Reverse Transit'
  );
  const warehouseReceiptPendingRecs = operationalRecords.filter(
    (r) => r.warehouseReceiptDate === null
  );
  const qcPendingRecs = operationalRecords.filter(
    (r) => r.qcStatus === 'QC Pending / Uninspected'
  );
  const qcCompletedRecs = operationalRecords.filter((r) => r.qcStatus === 'QC Completed');

  const gradeARecs = qcCompletedRecs.filter((r) => r.qcGrade === 'Grade A');
  const gradeBRecs = qcCompletedRecs.filter((r) => r.qcGrade === 'Grade B');
  const nonResellableRecs = qcCompletedRecs.filter((r) => r.qcGrade === 'Non-Resellable');

  const gradeAUnits = gradeARecs.reduce((s, r) => s + r.returnedQuantity, 0);
  const gradeBUnits = gradeBRecs.reduce((s, r) => s + r.returnedQuantity, 0);
  const nonResellableUnits = nonResellableRecs.reduce((s, r) => s + r.returnedQuantity, 0);
  const pendingQcUnits = qcPendingRecs.reduce((s, r) => s + r.returnedQuantity, 0);

  const avgReverseTransit = avgDays(
    operationalRecords
      .filter((r) => r.warehouseReceiptDate !== null && r.reverseTransitDays !== null)
      .map((r) => r.reverseTransitDays as number)
  );
  const avgQcTurnaround = avgDays(
    qcCompletedRecs
      .map((r) => r.qcTurnaroundDays)
      .filter((v): v is number => v !== null)
  );

  // Refunds (strictly Customer-Initiated Returns — COD RTO excluded)
  const refundsCompletedRecs = customerRecords.filter(
    (r) => r.refundStatus === 'Refund Completed'
  );
  const refundsPendingRecs = customerRecords.filter(
    (r) => r.refundStatus !== 'Refund Completed'
  );

  // Inventory recovery & blockage units
  const awaitingInspectionUnits = operationalRecords
    .filter((r) => r.qcGrade === null)
    .reduce((s, r) => s + r.returnedQuantity, 0);
  const awaitingRefurbishmentUnits = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Awaiting Refurbishment')
    .reduce((s, r) => s + r.returnedQuantity, 0);
  const awaitingRestockingUnits = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Awaiting Restocking Verification')
    .reduce((s, r) => s + r.returnedQuantity, 0);
  const restockedToSellableUnits = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Restocked to Sellable Inventory')
    .reduce((s, r) => s + r.returnedQuantity, 0);
  const allocatedToOutletUnits = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Allocated to Outlet / Seconds Sale')
    .reduce((s, r) => s + r.returnedQuantity, 0);
  const writtenOffUnits = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Written Off / Approved Disposal')
    .reduce((s, r) => s + r.returnedQuantity, 0);

  const blockedRecords = operationalRecords.filter((r) => r.isBlockedInReverseOps);
  const totalBlockedUnits = blockedRecords.reduce((s, r) => s + r.returnedQuantity, 0);
  const uninspectedBlockedCogs = operationalRecords
    .filter((r) => r.qcGrade === null)
    .reduce((s, r) => s + r.returnedCogsValue, 0);
  const postQcPendingReleaseCogs = operationalRecords
    .filter((r) => r.qcGrade !== null && r.isBlockedInReverseOps)
    .reduce((s, r) => s + r.returnedCogsValue, 0);
  const totalBlockedCogs = uninspectedBlockedCogs + postQcPendingReleaseCogs;

  const inspectedUnitsTotal = gradeAUnits + gradeBUnits + nonResellableUnits;

  // ============================================================================
  // 16 GOVERNED COMMAND CENTRE KPIs
  // ============================================================================
  const commandCentreKpis: OpsGovernedKpi[] = [
    {
      id: 'OPS-KPI-01',
      label: 'Total Return & RTO Records',
      value: operationalRecords.length.toLocaleString('en-IN'),
      unitHint: 'Return Lines',
      comparisonHint: `${customerRecords.length} Cust Return · ${rtoRecords.length} COD RTO`,
      footnote: `${totalReturnedUnits} returned units across ${distinctCustomerReturnOrders + distinctRtoOrders} orders`,
      numerator: `${operationalRecords.length} active return-line records`,
      denominator: 'Count of return & RTO line records in active window',
      formula: 'COUNT(slice.returns)',
      grain: 'Return-Line Grain',
      reportingWindow,
      exclusions: 'Pre-dispatch cancelled orders (never dispatched)',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'neutral',
      iconName: 'Layers',
    },
    {
      id: 'OPS-KPI-02',
      label: 'Customer-Initiated Return Records',
      value: customerRecords.length.toLocaleString('en-IN'),
      unitHint: `${distinctCustomerReturnOrders} Orders`,
      comparisonHint: `${customerReturnedUnits} units · Rate ${bundle.returns.customerInitiatedReturnRate.formatted}`,
      footnote: 'Strictly excludes undelivered Courier RTO',
      numerator: `${customerRecords.length} customer return lines (${distinctCustomerReturnOrders} orders)`,
      denominator: `${bundle.returns.customerInitiatedReturnRate.denominator} eligible delivered orders`,
      formula: 'COUNT(slice.returns WHERE returnType = "Customer-Initiated Return")',
      grain: 'Return-Line & Distinct Order',
      reportingWindow,
      exclusions: 'Courier RTO, Cancelled & In-Transit orders',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'crimson',
      iconName: 'RotateCcw',
    },
    {
      id: 'OPS-KPI-03',
      label: 'Courier RTO Records',
      value: rtoRecords.length.toLocaleString('en-IN'),
      unitHint: `${distinctRtoOrders} Orders`,
      comparisonHint: `${rtoReturnedUnits} units · COD RTO Rate ${bundle.operations.codRtoRate.formatted}`,
      footnote: 'Pre-delivery logistics failure — separate from customer returns',
      numerator: `${rtoRecords.length} Courier RTO lines (${distinctRtoOrders} orders)`,
      denominator: `${bundle.operations.dispatchedCodOrderCount} dispatched COD orders`,
      formula: 'COUNT(slice.returns WHERE returnType = "Courier RTO")',
      grain: 'Return-Line & Distinct Order',
      reportingWindow,
      exclusions: 'Delivered Customer-Initiated Returns & pre-dispatch cancellations',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'amber',
      iconName: 'Truck',
    },
    {
      id: 'OPS-KPI-04',
      label: 'Pickup Pending',
      value: pickupPendingRecs.length.toLocaleString('en-IN'),
      unitHint: 'Lines',
      comparisonHint: `${pickupPendingRecs.filter((r) => r.isPickupDelayed).length} delayed (>3d)`,
      footnote: 'Not yet handed to carrier — excluded from QC failures',
      numerator: `${pickupPendingRecs.length} records in Initiated / Pickup Pending`,
      denominator: `${operationalRecords.length} total active return & RTO lines`,
      formula: 'COUNT(records WHERE lifecycleStage IN ("Return / RTO Initiated", "Pickup Pending"))',
      grain: 'Return-Line Grain',
      reportingWindow,
      exclusions: 'Picked-up, in-transit, received & inspected records',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'amber',
      iconName: 'Clock',
    },
    {
      id: 'OPS-KPI-05',
      label: 'In Reverse Transit',
      value: reverseTransitRecs.length.toLocaleString('en-IN'),
      unitHint: 'Lines',
      comparisonHint: `${reverseTransitRecs.filter((r) => r.isReverseTransitDelayed).length} overdue (>9d)`,
      footnote: 'Picked up by courier; inbound to Breltz warehouse',
      numerator: `${reverseTransitRecs.length} records in Picked Up / In Reverse Transit`,
      denominator: `${operationalRecords.length} total active return & RTO lines`,
      formula: 'COUNT(records WHERE lifecycleStage IN ("Picked Up", "In Reverse Transit"))',
      grain: 'Return-Line Grain',
      reportingWindow,
      exclusions: 'Physically received warehouse inventory',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'indigo',
      iconName: 'Truck',
    },
    {
      id: 'OPS-KPI-06',
      label: 'Warehouse Receipt Pending',
      value: warehouseReceiptPendingRecs.length.toLocaleString('en-IN'),
      unitHint: 'Unreceived',
      comparisonHint: `${warehouseReceiptPendingRecs.filter((r) => r.isWarehouseReceiptDelayed).length} aged >10d`,
      footnote: 'Sum of Pickup Pending + In Reverse Transit (not yet at dock)',
      numerator: `${warehouseReceiptPendingRecs.length} records with warehouseReceiptDate = null`,
      denominator: `${operationalRecords.length} total active return & RTO lines`,
      formula: 'COUNT(records WHERE warehouseReceiptDate IS NULL)',
      grain: 'Return-Line Grain',
      reportingWindow,
      exclusions: 'Records with confirmed warehouse physical receipt',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'amber',
      iconName: 'Database',
    },
    {
      id: 'OPS-KPI-07',
      label: 'QC Pending',
      value: qcPendingRecs.length.toLocaleString('en-IN'),
      unitHint: `${pendingQcUnits} Units`,
      comparisonHint: 'At warehouse dock awaiting grading',
      footnote: 'Strictly excluded from QC pass/fail grade denominators',
      numerator: `${qcPendingRecs.length} physically received records without QcInspection`,
      denominator: `${qcCompletedRecs.length + qcPendingRecs.length} physically received records`,
      formula: 'COUNT(records WHERE warehouseReceiptDate IS NOT NULL AND qcInspection IS NULL)',
      grain: 'Return-Line & Unit Grain',
      reportingWindow,
      exclusions: 'Unreceived items in transit; excluded from QC grade pass rates',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'indigo',
      iconName: 'ShieldAlert',
    },
    {
      id: 'OPS-KPI-08',
      label: 'QC Completed',
      value: qcCompletedRecs.length.toLocaleString('en-IN'),
      unitHint: safePercent(qcCompletedRecs.length, qcCompletedRecs.length + qcPendingRecs.length, 1).formatted,
      comparisonHint: `${qcCompletedRecs.length} / ${qcCompletedRecs.length + qcPendingRecs.length} received`,
      footnote: 'Forms the sole denominator for Grade A / B / Non-Resellable rates',
      numerator: `${qcCompletedRecs.length} completed QC inspections`,
      denominator: `${qcCompletedRecs.length + qcPendingRecs.length} physically received records`,
      formula: 'COUNT(records WHERE qcInspection IS NOT NULL) ÷ Physically Received',
      grain: 'QC Inspection Grain',
      reportingWindow,
      exclusions: 'Pickup-pending & in-transit records not yet at warehouse',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'teal',
      iconName: 'CheckCircle2',
    },
    {
      id: 'OPS-KPI-09',
      label: 'Grade A Units',
      value: gradeAUnits.toLocaleString('en-IN'),
      unitHint: safePercent(gradeAUnits, inspectedUnitsTotal, 1).formatted,
      comparisonHint: `${restockedToSellableUnits} restocked · ${awaitingRestockingUnits} awaiting check`,
      footnote: 'Must pass inspection & restocking verification before sale',
      numerator: `${gradeAUnits} inspected Grade A units`,
      denominator: `${inspectedUnitsTotal} total inspected units`,
      formula: 'SUM(returnedQuantity WHERE qcGrade = "Grade A") ÷ Total Inspected Units',
      grain: 'Unit Grain',
      reportingWindow,
      exclusions: 'Uninspected / QC Pending units excluded from denominator',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'teal',
      iconName: 'CheckCircle2',
    },
    {
      id: 'OPS-KPI-10',
      label: 'Grade B Units',
      value: gradeBUnits.toLocaleString('en-IN'),
      unitHint: safePercent(gradeBUnits, inspectedUnitsTotal, 1).formatted,
      comparisonHint: `${allocatedToOutletUnits} outlet · ${awaitingRefurbishmentUnits} refurb queue`,
      footnote: '40% COGS impairment per FIN-ASSUMP-03',
      numerator: `${gradeBUnits} inspected Grade B units`,
      denominator: `${inspectedUnitsTotal} total inspected units`,
      formula: 'SUM(returnedQuantity WHERE qcGrade = "Grade B") ÷ Total Inspected Units',
      grain: 'Unit Grain',
      reportingWindow,
      exclusions: 'Uninspected / QC Pending units excluded from denominator',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'amber',
      iconName: 'Target',
    },
    {
      id: 'OPS-KPI-11',
      label: 'Non-Resellable Units',
      value: nonResellableUnits.toLocaleString('en-IN'),
      unitHint: safePercent(nonResellableUnits, inspectedUnitsTotal, 1).formatted,
      comparisonHint: `${writtenOffUnits} written off (100% COGS)`,
      footnote: '100% COGS write-off per FIN-ASSUMP-03',
      numerator: `${nonResellableUnits} inspected Non-Resellable units`,
      denominator: `${inspectedUnitsTotal} total inspected units`,
      formula: 'SUM(returnedQuantity WHERE qcGrade = "Non-Resellable") ÷ Total Inspected Units',
      grain: 'Unit Grain',
      reportingWindow,
      exclusions: 'Uninspected / QC Pending units excluded from denominator',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'crimson',
      iconName: 'ShieldAlert',
    },
    {
      id: 'OPS-KPI-12',
      label: 'Avg Reverse Transit Time',
      value: avgReverseTransit.formatted,
      unitHint: 'Pickup → Dock',
      comparisonHint: 'Transcript reference: ~8–10 days',
      footnote: `Measured across ${avgReverseTransit.denominator} physically received shipments`,
      numerator: `Sum of pickup-to-receipt transit days (${avgReverseTransit.numerator.toFixed(0)}d)`,
      denominator: `${avgReverseTransit.denominator} received shipments with pickup & receipt dates`,
      formula: 'AVG(warehouseReceiptDate − actualPickupDate)',
      grain: 'Return-Line Grain (Received)',
      reportingWindow,
      exclusions: 'Unreceived shipments still in transit or pickup pending',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'indigo',
      iconName: 'Clock',
    },
    {
      id: 'OPS-KPI-13',
      label: 'Avg QC Turnaround Time',
      value: avgQcTurnaround.formatted,
      unitHint: 'Dock → Graded',
      comparisonHint: `${qcCompletedRecs.length} graded inspections`,
      footnote: 'Days from warehouse dock receipt to QC inspection completion',
      numerator: `Sum of dock-to-QC days (${avgQcTurnaround.numerator.toFixed(0)}d)`,
      denominator: `${avgQcTurnaround.denominator} completed QC inspections`,
      formula: 'AVG(qcInspectionDate − warehouseReceiptDate)',
      grain: 'QC Inspection Grain',
      reportingWindow,
      exclusions: 'QC Pending / Uninspected records & unreceived transit stock',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'teal',
      iconName: 'Clock',
    },
    {
      id: 'OPS-KPI-14',
      label: 'Inventory Currently Blocked',
      value: `${totalBlockedUnits.toLocaleString('en-IN')} units`,
      unitHint: formatInrCompact(totalBlockedCogs),
      comparisonHint: `${blockedRecords.length} lines unavailable for sale`,
      footnote: `Uninspected COGS ${formatInrCompact(uninspectedBlockedCogs)} · Post-QC Hold ${formatInrCompact(postQcPendingReleaseCogs)}`,
      numerator: `${totalBlockedUnits} units blocked (${formatInrExact(totalBlockedCogs)} COGS)`,
      denominator: `${totalReturnedUnits} total returned & RTO units in window`,
      formula: 'SUM(returnedQuantity WHERE isBlockedInReverseOps = true)',
      grain: 'Unit & Historical COGS Grain',
      reportingWindow,
      exclusions: 'Restocked Grade A, Outlet-allocated Grade B & Written-Off units',
      confidence: 'High',
      evidentialClassification: 'modelled',
      tone: 'crimson',
      iconName: 'Database',
    },
    {
      id: 'OPS-KPI-15',
      label: 'Refunds Pending',
      value: refundsPendingRecs.length.toLocaleString('en-IN'),
      unitHint: formatInrCompact(refundsPendingRecs.reduce((s, r) => s + r.refundAmount, 0)),
      comparisonHint: `${refundsPendingRecs.filter((r) => r.isRefundDelayed).length} delayed`,
      footnote: 'Customer-Initiated Returns only — COD RTO is Not Applicable',
      numerator: `${refundsPendingRecs.length} customer returns awaiting refund completion`,
      denominator: `${customerRecords.length} total customer-initiated return lines`,
      formula: 'COUNT(customerReturns WHERE refundStatus != "Refund Completed")',
      grain: 'Customer Return-Line Grain',
      reportingWindow,
      exclusions: 'Courier RTO (zero cash collected; excluded from refund queues)',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'amber',
      iconName: 'IndianRupee',
    },
    {
      id: 'OPS-KPI-16',
      label: 'Refunds Completed',
      value: refundsCompletedRecs.length.toLocaleString('en-IN'),
      unitHint: formatInrCompact(refundsCompletedRecs.reduce((s, r) => s + r.refundAmount, 0)),
      comparisonHint: safePercent(refundsCompletedRecs.length, customerRecords.length, 1).formatted + ' of cust returns',
      footnote: 'Settled customer return refunds in active reporting window',
      numerator: `${refundsCompletedRecs.length} completed customer return refunds`,
      denominator: `${customerRecords.length} total customer-initiated return lines`,
      formula: 'COUNT(customerReturns WHERE refundStatus = "Refund Completed")',
      grain: 'Customer Return-Line Grain',
      reportingWindow,
      exclusions: 'Courier RTO & pending customer refunds',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'teal',
      iconName: 'IndianRupee',
    },
  ];

  // 9-stage lifecycle counts
  const lifecycleStageCounts = CANONICAL_LIFECYCLE_STAGES.map((stage) => {
    const matched = operationalRecords.filter((r) => r.lifecycleStage === stage);
    return {
      stage,
      totalRecords: matched.length,
      customerReturnRecords: matched.filter((r) => r.returnType === 'Customer-Initiated Return')
        .length,
      rtoRecords: matched.filter((r) => r.returnType === 'Courier RTO').length,
      units: matched.reduce((s, r) => s + r.returnedQuantity, 0),
    };
  });

  // Tracker ageing & delay summary
  const ageingDistribution = CANONICAL_AGEING_BUCKETS.map((bucket) => {
    const matched = operationalRecords.filter((r) => r.ageingBucket === bucket);
    return {
      bucket,
      totalRecords: matched.length,
      customerReturnRecords: matched.filter((r) => r.returnType === 'Customer-Initiated Return')
        .length,
      rtoRecords: matched.filter((r) => r.returnType === 'Courier RTO').length,
    };
  });

  const delaySummary = {
    delayedPickupCount: operationalRecords.filter((r) => r.isPickupDelayed).length,
    delayedReverseTransitCount: operationalRecords.filter((r) => r.isReverseTransitDelayed).length,
    delayedWarehouseReceiptCount: operationalRecords.filter((r) => r.isWarehouseReceiptDelayed)
      .length,
    delayedRefundCount: operationalRecords.filter((r) => r.isRefundDelayed).length,
  };

  // Courier reverse performance summary
  const courierMap = new Map<string, OperationalReturnRecord[]>();
  for (const r of operationalRecords) {
    const list = courierMap.get(r.courierPartner) ?? [];
    list.push(r);
    courierMap.set(r.courierPartner, list);
  }
  const courierSummary = [...courierMap.entries()]
    .map(([partner, rows]) => {
      const transitVals = rows
        .filter((r) => r.warehouseReceiptDate !== null && r.reverseTransitDays !== null)
        .map((r) => r.reverseTransitDays as number);
      return {
        partner,
        totalReturnRecords: rows.length,
        customerReturnRecords: rows.filter((r) => r.returnType === 'Customer-Initiated Return')
          .length,
        rtoRecords: rows.filter((r) => r.returnType === 'Courier RTO').length,
        avgReverseTransitDays: avgDays(transitVals),
        delayedTransitCount: rows.filter((r) => r.isReverseTransitDelayed).length,
        totalReverseCost: rows.reduce((s, r) => s + r.totalReverseCost, 0),
      };
    })
    .sort((a, b) => b.totalReturnRecords - a.totalReturnRecords);

  // ============================================================================
  // TAB 3 — WAREHOUSE QC & INSPECTION DETAILS
  // ============================================================================
  const physicallyReceivedRecs = operationalRecords.filter((r) => r.warehouseReceiptDate !== null);

  const qcInspectionDetails: QcInspectionDetailRecord[] = physicallyReceivedRecs.map((rec) => {
    if (rec.qcInspectionId && rec.qcGrade && rec.damageCategory) {
      const cond = buildQcConditionSummary(
        rec.qcGrade,
        rec.damageCategory,
        rec.returnReasonCategory
      );
      return {
        inspectionId: rec.qcInspectionId,
        returnId: rec.returnId,
        orderId: rec.orderId,
        productId: rec.productId,
        productName: rec.productName,
        productLine: rec.productLine,
        sku: rec.sku,
        variant: rec.variant,
        colour: rec.colour,
        channel: rec.channel,
        returnType: rec.returnType,
        returnedQuantity: rec.returnedQuantity,
        receiptDate: rec.warehouseReceiptDate,
        inspectionDate: rec.qcInspectionDate,
        turnaroundDays: rec.qcTurnaroundDays,
        inspectorName: assignInspector(rec.qcInspectionId),
        inspectionStatus: 'Completed',
        productCondition: cond.productCondition,
        packagingCondition: cond.packagingCondition,
        tagsIntact: cond.tagsIntact,
        zipperAndStitchingCondition: cond.zipperAndStitchingCondition,
        laptopCompartmentCondition: cond.laptopCompartmentCondition,
        cosmeticDamage: cond.cosmeticDamage,
        damageInTransit: rec.isDamageInTransit,
        damageCategory: rec.damageCategory,
        qcGrade: rec.qcGrade,
        inspectionNotes: `Reason: ${rec.returnReasonCategory}. ${cond.finalRecommendation}.`,
        evidenceReference: `QC-LOG-${rec.qcInspectionId} (Synthetic inspection record)`,
        finalRecommendation: cond.finalRecommendation,
        memoRecoveryValue: rec.qcMemoRecoveryValue,
        returnedCogs: rec.returnedCogsValue,
      };
    }

    return {
      inspectionId: null,
      returnId: rec.returnId,
      orderId: rec.orderId,
      productId: rec.productId,
      productName: rec.productName,
      productLine: rec.productLine,
      sku: rec.sku,
      variant: rec.variant,
      colour: rec.colour,
      channel: rec.channel,
      returnType: rec.returnType,
      returnedQuantity: rec.returnedQuantity,
      receiptDate: rec.warehouseReceiptDate,
      inspectionDate: null,
      turnaroundDays: null,
      inspectorName: 'Unassigned — Awaiting QC Bench',
      inspectionStatus: 'QC Pending / Uninspected',
      productCondition: 'Pending physical inspection (never inferred)',
      packagingCondition: 'Pending dock check',
      tagsIntact: 'Pending Inspection',
      zipperAndStitchingCondition: 'Pending Inspection',
      laptopCompartmentCondition: 'Pending Inspection',
      cosmeticDamage: 'Uninspected',
      damageInTransit: false,
      damageCategory: 'Pending Inspection',
      qcGrade: 'QC Pending / Uninspected',
      inspectionNotes:
        'Excluded from Grade A / B / Non-Resellable pass/fail denominators until inspected.',
      evidenceReference: 'Pending QC record creation',
      finalRecommendation: 'Complete physical inspection before disposition',
      memoRecoveryValue: 0,
      returnedCogs: rec.returnedCogsValue,
    };
  });

  const completedQcDetails = qcInspectionDetails.filter(
    (d) => d.inspectionStatus === 'Completed'
  );
  const pendingQcDetails = qcInspectionDetails.filter(
    (d) => d.inspectionStatus === 'QC Pending / Uninspected'
  );
  const damageInTransitInspected = completedQcDetails.filter((d) => d.damageInTransit).length;

  // Defect category distribution across completed inspections only
  const defectMap = new Map<
    DamageCategory,
    { records: number; units: number; customerReturnRecords: number; rtoRecords: number }
  >();
  for (const item of completedQcDetails) {
    if (item.damageCategory === 'Pending Inspection') continue;
    const prev = defectMap.get(item.damageCategory) ?? {
      records: 0,
      units: 0,
      customerReturnRecords: 0,
      rtoRecords: 0,
    };
    prev.records += 1;
    prev.units += item.returnedQuantity;
    if (item.returnType === 'Customer-Initiated Return') prev.customerReturnRecords += 1;
    else prev.rtoRecords += 1;
    defectMap.set(item.damageCategory, prev);
  }
  const defectDistribution = [...defectMap.entries()]
    .map(([damageCategory, stats]) => ({
      damageCategory,
      records: stats.records,
      units: stats.units,
      shareOfInspectedPct:
        completedQcDetails.length > 0
          ? (stats.records / completedQcDetails.length) * 100
          : null,
      customerReturnRecords: stats.customerReturnRecords,
      rtoRecords: stats.rtoRecords,
    }))
    .sort((a, b) => b.records - a.records);

  const qcByProduct = buildQcComparisonRows(qcInspectionDetails, (item) => ({
    key: item.productLine,
    label: item.productLine,
    sublabel: item.sku,
  }));
  const qcByChannel = buildQcComparisonRows(qcInspectionDetails, (item) => ({
    key: item.channel,
    label: item.channel,
    sublabel: 'Channel QC Mix',
  }));

  const inspectorMap = new Map<string, QcInspectionDetailRecord[]>();
  for (const item of completedQcDetails) {
    const arr = inspectorMap.get(item.inspectorName) ?? [];
    arr.push(item);
    inspectorMap.set(item.inspectorName, arr);
  }
  const qcByInspector: QcInspectorWorkloadRow[] = [...inspectorMap.entries()]
    .map(([inspectorName, items]) => {
      const ga = items.filter((i) => i.qcGrade === 'Grade A').length;
      const gb = items.filter((i) => i.qcGrade === 'Grade B').length;
      const nr = items.filter((i) => i.qcGrade === 'Non-Resellable').length;
      const tVals = items.map((i) => i.turnaroundDays).filter((v): v is number => v !== null);
      return {
        inspectorName,
        inspectedRecords: items.length,
        inspectedUnits: items.reduce((s, i) => s + i.returnedQuantity, 0),
        gradeACount: ga,
        gradeBCount: gb,
        nonResellableCount: nr,
        avgTurnaroundDays: avgDays(tVals),
        gradeAPct: safePercent(ga, items.length, 1),
      };
    })
    .sort((a, b) => b.inspectedRecords - a.inspectedRecords);

  // ============================================================================
  // TAB 4 — INVENTORY RECOVERY, BLOCKAGE & COMMUTER 28L STOCK-OUT OVERLAP
  // ============================================================================
  const receivedUnits = physicallyReceivedRecs.reduce((s, r) => s + r.returnedQuantity, 0);
  const receivedCogs = physicallyReceivedRecs.reduce((s, r) => s + r.returnedCogsValue, 0);
  const inspectedCogs = qcCompletedRecs.reduce((s, r) => s + r.returnedCogsValue, 0);
  const returnedTotalCogs = operationalRecords.reduce((s, r) => s + r.returnedCogsValue, 0);
  const restockedCogs = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Restocked to Sellable Inventory')
    .reduce((s, r) => s + r.returnedCogsValue, 0);
  const outletCogs = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Allocated to Outlet / Seconds Sale')
    .reduce((s, r) => s + r.returnedCogsValue, 0);
  const writtenOffCogs = operationalRecords
    .filter((r) => r.inventoryDisposition === 'Written Off / Approved Disposal')
    .reduce((s, r) => s + r.returnedCogsValue, 0);

  const pctOfReturned = (u: number) =>
    totalReturnedUnits > 0 ? (u / totalReturnedUnits) * 100 : null;

  const recoveryFunnel: InventoryRecoveryFunnelStep[] = [
    {
      id: 'returned',
      label: '1. Returned & RTO Units Initiated',
      units: totalReturnedUnits,
      shareOfReturnedUnitsPct: pctOfReturned(totalReturnedUnits),
      cogsValue: returnedTotalCogs,
      note: `${customerReturnedUnits} Customer Return + ${rtoReturnedUnits} COD RTO units`,
      tone: 'neutral',
    },
    {
      id: 'received',
      label: '2. Physically Received at Warehouse Dock',
      units: receivedUnits,
      shareOfReturnedUnitsPct: pctOfReturned(receivedUnits),
      cogsValue: receivedCogs,
      note: `${totalReturnedUnits - receivedUnits} units still pre-pickup or in inbound transit`,
      tone: 'indigo',
    },
    {
      id: 'inspected',
      label: '3. QC Inspection Completed',
      units: inspectedUnitsTotal,
      shareOfReturnedUnitsPct: pctOfReturned(inspectedUnitsTotal),
      cogsValue: inspectedCogs,
      note: `${pendingQcUnits} received units awaiting QC bench grading`,
      tone: 'indigo',
    },
    {
      id: 'restocked',
      label: '4a. Restocked to Sellable Inventory (Verified Grade A)',
      units: restockedToSellableUnits,
      shareOfReturnedUnitsPct: pctOfReturned(restockedToSellableUnits),
      cogsValue: restockedCogs,
      note: `${awaitingRestockingUnits} Grade A units still held in putaway verification`,
      tone: 'teal',
    },
    {
      id: 'outlet',
      label: '4b. Allocated to Outlet / Seconds Sale (Grade B)',
      units: allocatedToOutletUnits,
      shareOfReturnedUnitsPct: pctOfReturned(allocatedToOutletUnits),
      cogsValue: outletCogs,
      note: `${awaitingRefurbishmentUnits} Grade B units still on refurbishment bench`,
      tone: 'amber',
    },
    {
      id: 'written-off',
      label: '4c. Written Off / Approved Disposal (Non-Resellable)',
      units: writtenOffUnits,
      shareOfReturnedUnitsPct: pctOfReturned(writtenOffUnits),
      cogsValue: writtenOffCogs,
      note: '100% COGS write-down recorded upon completed QC',
      tone: 'crimson',
    },
  ];

  // Blockage breakdown (must sum strictly to totalBlockedUnits)
  const blockageStages: { stage: string; filter: (r: OperationalReturnRecord) => boolean; note: string }[] = [
    {
      stage: 'Pickup Pending (Not Handed to Carrier)',
      filter: (r) => r.inventoryDisposition === 'Blocked — Pickup Pending',
      note: 'Awaiting courier pickup handover from customer or origin hub',
    },
    {
      stage: 'In Reverse Transit (Inbound to Warehouse)',
      filter: (r) => r.inventoryDisposition === 'Blocked — In Reverse Transit',
      note: 'With carrier in reverse transit; excluded from QC failure counts',
    },
    {
      stage: 'At Warehouse Dock — Awaiting QC Inspection',
      filter: (r) => r.inventoryDisposition === 'Blocked — Awaiting QC Inspection',
      note: 'Physically received; awaiting QC grading (excluded from grade rates)',
    },
    {
      stage: 'Post-QC Grade A — Awaiting Restocking Verification',
      filter: (r) => r.inventoryDisposition === 'Awaiting Restocking Verification',
      note: 'Guardrail: cannot fulfil orders until bin putaway scan is verified',
    },
    {
      stage: 'Post-QC Grade B — Awaiting Refurbishment',
      filter: (r) => r.inventoryDisposition === 'Awaiting Refurbishment',
      note: 'Requires cleaning / re-tagging before Outlet stock release',
    },
  ];

  const blockageBreakdown: InventoryBlockageRow[] = blockageStages.map((b) => {
    const matched = operationalRecords.filter(b.filter);
    const units = matched.reduce((s, r) => s + r.returnedQuantity, 0);
    return {
      stage: b.stage,
      units,
      records: matched.length,
      cogsExposure: matched.reduce((s, r) => s + r.returnedCogsValue, 0),
      shareOfBlockedUnitsPct: totalBlockedUnits > 0 ? (units / totalBlockedUnits) * 100 : null,
      note: b.note,
    };
  });

  // SKU Stock-Out & Return-Inventory Overlap analysis
  const deliveredUnitsBySku = new Map<
    string,
    { productLine: string; productName: string; colour: string; units: number }
  >();
  const deliveredOrderIds = new Set(
    slice.orders
      .filter((o) => o.orderStatus === 'Delivered' || o.orderStatus === 'Returned')
      .map((o) => o.orderId)
  );
  for (const li of slice.lineItems) {
    if (!deliveredOrderIds.has(li.orderId)) continue;
    const prod = indexed.productById.get(li.productId);
    if (!prod) continue;
    const prev = deliveredUnitsBySku.get(prod.sku);
    if (prev) {
      prev.units += li.quantity;
    } else {
      deliveredUnitsBySku.set(prod.sku, {
        productLine: prod.productLine,
        productName: prod.productName,
        colour: prod.colour,
        units: li.quantity,
      });
    }
  }

  const returnStatsBySku = new Map<string, OperationalReturnRecord[]>();
  for (const r of operationalRecords) {
    const arr = returnStatsBySku.get(r.sku) ?? [];
    arr.push(r);
    returnStatsBySku.set(r.sku, arr);
  }

  const allSkus = new Set([...deliveredUnitsBySku.keys(), ...returnStatsBySku.keys()]);
  const stockOutOverlap: StockOutOverlapRow[] = [...allSkus]
    .map((sku) => {
      const del = deliveredUnitsBySku.get(sku);
      const rets = returnStatsBySku.get(sku) ?? [];
      const firstRet = rets[0];
      const productLine = del?.productLine ?? firstRet?.productLine ?? 'Unlinked';
      const productName = del?.productName ?? firstRet?.productName ?? sku;
      const colour = del?.colour ?? firstRet?.colour ?? '—';
      const deliveredUnitsInWindow = del?.units ?? 0;
      const returnedUnitsInWindow = rets.reduce((s, r) => s + r.returnedQuantity, 0);
      const blockedUnitsCurrently = rets
        .filter((r) => r.isBlockedInReverseOps)
        .reduce((s, r) => s + r.returnedQuantity, 0);
      const gradeARestockedUnits = rets
        .filter((r) => r.inventoryDisposition === 'Restocked to Sellable Inventory')
        .reduce((s, r) => s + r.returnedQuantity, 0);
      const gradeAAwaitingRestockUnits = rets
        .filter((r) => r.inventoryDisposition === 'Awaiting Restocking Verification')
        .reduce((s, r) => s + r.returnedQuantity, 0);
      const blockedCogsValue = rets
        .filter((r) => r.isBlockedInReverseOps)
        .reduce((s, r) => s + r.returnedCogsValue, 0);
      const isCommuter28L =
        productLine.toLowerCase().includes('commuter 28l') ||
        productName.toLowerCase().includes('commuter 28l');

      let overlapSignal = 'Low pipeline lock-up';
      if (blockedUnitsCurrently >= 8) {
        overlapSignal = isCommuter28L
          ? 'High-velocity Commuter 28L stock trapped in reverse pipeline'
          : 'Elevated blocked units — review transit & QC speed';
      } else if (blockedUnitsCurrently >= 3) {
        overlapSignal = 'Moderate pipeline blockage — monitor dock turnaround';
      }

      return {
        productLine,
        sku,
        productName,
        colour,
        deliveredUnitsInWindow,
        returnedUnitsInWindow,
        blockedUnitsCurrently,
        gradeARestockedUnits,
        gradeAAwaitingRestockUnits,
        blockedCogsValue,
        isCommuter28L,
        overlapSignal,
      };
    })
    .filter((row) => row.returnedUnitsInWindow > 0 || row.blockedUnitsCurrently > 0)
    .sort((a, b) => b.blockedUnitsCurrently - a.blockedUnitsCurrently || b.returnedUnitsInWindow - a.returnedUnitsInWindow);

  const commuterRows = stockOutOverlap.filter((r) => r.isCommuter28L);
  const commuter28LHighlight = {
    deliveredUnits: commuterRows.reduce((s, r) => s + r.deliveredUnitsInWindow, 0),
    returnedUnits: commuterRows.reduce((s, r) => s + r.returnedUnitsInWindow, 0),
    blockedUnits: commuterRows.reduce((s, r) => s + r.blockedUnitsCurrently, 0),
    blockedCogs: commuterRows.reduce((s, r) => s + r.blockedCogsValue, 0),
    gradeARestockedUnits: commuterRows.reduce((s, r) => s + r.gradeARestockedUnits, 0),
    gradeAAwaitingRestockUnits: commuterRows.reduce((s, r) => s + r.gradeAAwaitingRestockUnits, 0),
    transcriptNote:
      'Discovery-transcript historical context: ~300 Commuter units were reportedly tied up in reverse logistics during website stock-outs. Active window figures above reflect the current synthetic slice only.',
  };

  // ============================================================================
  // TAB 5 — COST & FINANCIAL IMPACT RECONCILIATION (ZERO DOUBLE COUNTING)
  // ============================================================================
  const reversePickupCost = operationalRecords.reduce((s, r) => s + r.pickupCost, 0);
  const reverseTransitCost = operationalRecords.reduce((s, r) => s + r.reverseShippingCost, 0);
  const qcProcessingCost = operationalRecords.reduce((s, r) => s + r.processingCost, 0);
  const totalReverseLogisticsCost = reversePickupCost + reverseTransitCost + qcProcessingCost;

  const custPickup = customerRecords.reduce((s, r) => s + r.pickupCost, 0);
  const rtoPickup = rtoRecords.reduce((s, r) => s + r.pickupCost, 0);
  const custTransit = customerRecords.reduce((s, r) => s + r.reverseShippingCost, 0);
  const rtoTransit = rtoRecords.reduce((s, r) => s + r.reverseShippingCost, 0);
  const custProc = customerRecords.reduce((s, r) => s + r.processingCost, 0);
  const rtoProc = rtoRecords.reduce((s, r) => s + r.processingCost, 0);

  const forwardFreightOnReturnedOrders = operationalRecords.reduce(
    (s, r) => s + r.forwardShippingCostOrderShare,
    0
  );
  const rtoForwardFreightLost = bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost;

  const gradeBImpairmentCost = operationalRecords.reduce((s, r) => s + r.gradeBImpairmentCost, 0);
  const nonResellableWriteDownCost = operationalRecords.reduce(
    (s, r) => s + r.nonResellableWriteDownCost,
    0
  );
  const totalReturnedInventoryWriteDown = gradeBImpairmentCost + nonResellableWriteDownCost;
  const customerRefundOutflow = customerRecords.reduce((s, r) => s + r.refundAmount, 0);
  const memoResaleRecoveryValue = operationalRecords.reduce(
    (s, r) => s + r.qcMemoRecoveryValue,
    0
  );

  const costComponents: OperationsCostComponentRow[] = [
    {
      id: 'cost-rev-pickup',
      component: 'Reverse Pickup Fee (Carrier Handover)',
      amount: reversePickupCost,
      customerReturnAmount: custPickup,
      codRtoAmount: rtoPickup,
      assumptionId: 'FIN-ASSUMP-04',
      provenanceClass: 'Synthetic Record Value',
      accountingRole: 'P&L Variable Cost',
      formulaNote: 'SUM(ReverseLogistics.pickupCost) across active return & RTO lines',
    },
    {
      id: 'cost-rev-transit',
      component: 'Reverse Inbound Transportation Cost',
      amount: reverseTransitCost,
      customerReturnAmount: custTransit,
      codRtoAmount: rtoTransit,
      assumptionId: 'FIN-ASSUMP-04',
      provenanceClass: 'Synthetic Record Value',
      accountingRole: 'P&L Variable Cost',
      formulaNote: 'SUM(ReverseLogistics.reverseShippingCost) across active return & RTO lines',
    },
    {
      id: 'cost-qc-processing',
      component: 'Warehouse Dock Receiving & QC Processing Cost',
      amount: qcProcessingCost,
      customerReturnAmount: custProc,
      codRtoAmount: rtoProc,
      assumptionId: 'FIN-ASSUMP-04',
      provenanceClass: 'Synthetic Record Value',
      accountingRole: 'P&L Variable Cost',
      formulaNote: 'SUM(ReverseLogistics.processingCost) per handled return line',
    },
    {
      id: 'cost-rto-forward',
      component: 'COD RTO Forward Freight Lost (Undelivered Dispatches)',
      amount: rtoForwardFreightLost,
      customerReturnAmount: 0,
      codRtoAmount: rtoForwardFreightLost,
      assumptionId: 'FIN-ASSUMP-04',
      provenanceClass: 'Synthetic Record Value',
      accountingRole: 'P&L Variable Cost',
      formulaNote: 'Forward courier freight paid on dispatched COD orders that returned as RTO',
    },
    {
      id: 'cost-grade-b-impairment',
      component: 'Grade B Inventory Impairment (40% of Historical COGS)',
      amount: gradeBImpairmentCost,
      customerReturnAmount: customerRecords.reduce((s, r) => s + r.gradeBImpairmentCost, 0),
      codRtoAmount: rtoRecords.reduce((s, r) => s + r.gradeBImpairmentCost, 0),
      assumptionId: 'FIN-ASSUMP-03 / FIN-ASSUMP-06',
      provenanceClass: 'Documented FIN-ASSUMP',
      accountingRole: 'P&L Variable Cost',
      formulaNote: '0.40 × returnedQuantity × OrderLineItem.unitCogs on completed Grade B QC',
    },
    {
      id: 'cost-nr-writedown',
      component: 'Non-Resellable Inventory Write-Down (100% of Historical COGS)',
      amount: nonResellableWriteDownCost,
      customerReturnAmount: customerRecords.reduce((s, r) => s + r.nonResellableWriteDownCost, 0),
      codRtoAmount: rtoRecords.reduce((s, r) => s + r.nonResellableWriteDownCost, 0),
      assumptionId: 'FIN-ASSUMP-03 / FIN-ASSUMP-06',
      provenanceClass: 'Documented FIN-ASSUMP',
      accountingRole: 'P&L Variable Cost',
      formulaNote: '1.00 × returnedQuantity × OrderLineItem.unitCogs on completed Non-Resellable QC',
    },
    {
      id: 'rev-refund-outflow',
      component: 'Customer Return Refund Outflow (Revenue Reduction)',
      amount: customerRefundOutflow,
      customerReturnAmount: customerRefundOutflow,
      codRtoAmount: 0,
      assumptionId: 'FIN-ASSUMP-01',
      provenanceClass: 'Synthetic Record Value',
      accountingRole: 'Revenue Reduction',
      formulaNote: 'Reduces Delivered Net Revenue → Retained Revenue (COD RTO strictly ₹0)',
    },
    {
      id: 'memo-resale-recovery',
      component: 'Memo: QC Estimated Resale Recovery Value (Never Double-Counted)',
      amount: memoResaleRecoveryValue,
      customerReturnAmount: customerRecords.reduce((s, r) => s + r.qcMemoRecoveryValue, 0),
      codRtoAmount: rtoRecords.reduce((s, r) => s + r.qcMemoRecoveryValue, 0),
      assumptionId: 'FIN-ASSUMP-03',
      provenanceClass: 'Memo Only (Zero Double Count)',
      accountingRole: 'Resale Memo',
      formulaNote: 'SUM(QcInspection.recoveryValue) — memo only, never netted against P&L write-downs',
    },
    {
      id: 'memo-blocked-cogs',
      component: 'Memo: Uninspected Blocked Inventory Capital at COGS',
      amount: bundle.contribution.blockedInventoryCapitalAtCogs,
      customerReturnAmount: customerRecords
        .filter((r) => r.qcGrade === null)
        .reduce((s, r) => s + r.returnedCogsValue, 0),
      codRtoAmount: rtoRecords
        .filter((r) => r.qcGrade === null)
        .reduce((s, r) => s + r.returnedCogsValue, 0),
      assumptionId: 'FIN-ASSUMP-06',
      provenanceClass: 'Memo Only (Zero Double Count)',
      accountingRole: 'Working Capital Memo',
      formulaNote: 'Balance-sheet working-capital tie-up at historical COGS until QC completes',
    },
    {
      id: 'excl-fixed-overhead',
      component: 'Excluded: Fixed Warehouse Rent, Salaries & Refurbishment Labour',
      amount: 0,
      customerReturnAmount: 0,
      codRtoAmount: 0,
      assumptionId: 'FIN-ASSUMP-07',
      provenanceClass: 'Not Modelled / Excluded',
      accountingRole: 'Excluded Scope',
      formulaNote: 'Not captured in v2.1.0 synthetic ledger; explicitly excluded rather than fabricated',
    },
  ];

  const relevantAssumptionIds = new Set([
    'FIN-ASSUMP-02',
    'FIN-ASSUMP-03',
    'FIN-ASSUMP-04',
    'FIN-ASSUMP-06',
    'FIN-ASSUMP-07',
  ]);
  const applicableAssumptions = FINANCIAL_ASSUMPTIONS_REGISTRY.filter((a) =>
    relevantAssumptionIds.has(a.id)
  );

  // ============================================================================
  // DISCOVERY CONTEXT COMPARISON CARDS (Transcript vs Synthetic Active Window)
  // ============================================================================
  const avgReverseCostPerOrder =
    operationalRecords.length > 0 ? totalReverseLogisticsCost / operationalRecords.length : 0;
  const isCommuter28LRecord = (r: { productLine: string; productName: string }) =>
    r.productLine.toLowerCase().includes('commuter 28l') ||
    r.productName.toLowerCase().includes('commuter 28l');
  const commuterCompletedQc = completedQcDetails.filter(isCommuter28LRecord);
  const commuterGradeACount = commuterCompletedQc.filter((i) => i.qcGrade === 'Grade A').length;
  const commuterGradeARate = safePercent(commuterGradeACount, commuterCompletedQc.length, 1);
  const ditRateFormatted = safePercent(damageInTransitInspected, completedQcDetails.length, 1).formatted;

  const discoveryContextCards = [
    {
      id: 'ctx-rev-cost',
      title: 'Reverse Logistics Cost & Transit SLA',
      transcriptFact: 'Discovery transcript: ₹140–₹180 reverse pickup cost and ~8–10 days reverse transit.',
      syntheticWindowMeasurement: `Active window: ${formatInrExact(Math.round(avgReverseCostPerOrder))} avg total reverse cost/line · ${avgReverseTransit.formatted} avg transit.`,
    },
    {
      id: 'ctx-commuter-grade-a',
      title: 'Commuter 28L Grade A Share & Blocked Stock',
      transcriptFact:
        'Discovery transcript: ~75–80% Commuter Grade A and ~300 units in returns during website stock-outs.',
      syntheticWindowMeasurement: `Active window: ${commuterGradeARate.formatted} Commuter 28L Grade A (${commuterGradeACount}/${commuterCompletedQc.length} inspected) · ${commuter28LHighlight.blockedUnits} units currently blocked (${formatInrCompact(commuter28LHighlight.blockedCogs)}).`,
    },
    {
      id: 'ctx-dit-seconds',
      title: 'Damage-in-Transit & Seconds / Outlet Stream',
      transcriptFact:
        'Discovery transcript: ~4–5% damaged in transit; ~12% routed to seconds sale at ~40% discount.',
      syntheticWindowMeasurement: `Active window: ${ditRateFormatted} damage-in-transit (${damageInTransitInspected} inspected) · ${safePercent(gradeBRecs.length, completedQcDetails.length, 1).formatted} Grade B (${gradeBUnits} units).`,
    },
  ];

  // ============================================================================
  // TAB 6 — DETERMINISTIC RANKED OPERATIONAL INVESTIGATION ALERTS (10 CATEGORIES)
  // ============================================================================
  const alerts: OperationalInvestigationAction[] = [];

  if (commuter28LHighlight.blockedUnits > 0 || commuter28LHighlight.returnedUnits > 0) {
    const commuterBlockedRecords = operationalRecords.filter(
      (r) => isCommuter28LRecord(r) && r.isBlockedInReverseOps
    );
    alerts.push({
      id: 'OPS-ALT-STOCKOUT',
      priority: commuter28LHighlight.blockedUnits >= 15 ? 'P1 — Critical' : 'P2 — High',
      priorityScore: 95 + Math.min(5, Math.floor(commuter28LHighlight.blockedUnits / 5)),
      category: 'Return Inventory Overlapping with Stock-Outs',
      issueTitle: `Commuter 28L Reverse Pipeline Holding ${commuter28LHighlight.blockedUnits} Blocked Units (${commuter28LHighlight.returnedUnits} Total Returned)`,
      evidentialClass: 'Verified Synthetic Observation',
      affectedRecords: commuterBlockedRecords.length,
      affectedUnits: commuter28LHighlight.blockedUnits,
      evidence: `Active window shows ${commuter28LHighlight.blockedUnits} Commuter 28L units blocked (${formatInrExact(commuter28LHighlight.blockedCogs)} COGS) vs ${commuter28LHighlight.deliveredUnits} delivered units.`,
      exposureSummary: `${commuter28LHighlight.blockedUnits} flagship units unavailable for fulfilment (${formatInrCompact(commuter28LHighlight.blockedCogs)})`,
      confidence: 'High',
      recommendedNextAction:
        'Fast-track Commuter 28L QC & restocking verification while auditing laptop-fit & marketing claim expectations.',
      responsibleTeam: 'Warehouse QC + Product & Content',
      handoff: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Inspect Commuter 28L spec & listing accuracy',
        context: {
          label: 'Commuter 28L blocked return-inventory overlap',
          productName: 'Commuter 28L',
        },
      },
      sampleReturnIds: commuterBlockedRecords.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (totalBlockedUnits > 0) {
    alerts.push({
      id: 'OPS-ALT-BLOCKAGE',
      priority: totalBlockedCogs >= 75000 ? 'P1 — Critical' : 'P2 — High',
      priorityScore: 88,
      category: 'Excessive Inventory Blockage',
      issueTitle: `${totalBlockedUnits} Units Tied Up Across Reverse Pipeline (${formatInrCompact(totalBlockedCogs)} COGS)`,
      evidentialClass: 'Verified Synthetic Observation',
      affectedRecords: blockedRecords.length,
      affectedUnits: totalBlockedUnits,
      evidence: `${blockedRecords.length} return/RTO lines remain unavailable across pre-pickup, inbound transit, dock QC pending (${pendingQcUnits} units), and post-QC verification.`,
      exposureSummary: `${formatInrExact(totalBlockedCogs)} working capital blocked at historical COGS`,
      confidence: 'High',
      recommendedNextAction:
        'Clear dock QC queue and escalate carriers holding >9d inbound parcels to unlock verified Grade A inventory.',
      responsibleTeam: 'Farhan Qureshi (Head of Ops)',
      handoff: {
        targetModule: 'executive-overview',
        label: 'Executive Overview',
        description: 'Review blocked working capital in portfolio contribution view',
        context: {
          label: `Blocked reverse inventory: ${totalBlockedUnits} units (${formatInrCompact(totalBlockedCogs)})`,
        },
      },
      sampleReturnIds: blockedRecords.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (delaySummary.delayedRefundCount > 0) {
    const delayedRefunds = operationalRecords.filter((r) => r.isRefundDelayed);
    const refundAmt = delayedRefunds.reduce((s, r) => s + r.refundAmount, 0);
    alerts.push({
      id: 'OPS-ALT-REFUND',
      priority: delayedRefunds.length >= 10 ? 'P1 — Critical' : 'P2 — High',
      priorityScore: 84,
      category: 'Refund Processing Delays',
      issueTitle: `${delayedRefunds.length} Customer Return Refunds Delayed Past SLA`,
      evidentialClass: 'Verified Synthetic Observation',
      affectedRecords: delayedRefunds.length,
      affectedUnits: delayedRefunds.reduce((s, r) => s + r.returnedQuantity, 0),
      evidence: `${delayedRefunds.length} customer-initiated returns remain unsettled past post-QC or 12-day elapsed SLA (COD RTO strictly excluded).`,
      exposureSummary: `${formatInrExact(refundAmt)} pending customer refund liability`,
      confidence: 'High',
      recommendedNextAction:
        'Reconcile post-QC refund triggers with Customer Save Centre to prevent repeat support escalations.',
      responsibleTeam: 'Deepak Joshi (Refunds & Recon)',
      handoff: {
        targetModule: 'customer-save-centre',
        label: 'Customer Save Centre',
        description: 'Cross-check delayed refunds against customer escalation tickets',
        context: {
          label: `${delayedRefunds.length} delayed customer return refunds`,
        },
      },
      sampleReturnIds: delayedRefunds.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (delaySummary.delayedReverseTransitCount > 0) {
    const delayedTransit = operationalRecords.filter((r) => r.isReverseTransitDelayed);
    alerts.push({
      id: 'OPS-ALT-TRANSIT',
      priority: delayedTransit.length >= 8 ? 'P1 — Critical' : 'P2 — High',
      priorityScore: 80,
      category: 'Reverse Transit Overdue',
      issueTitle: `${delayedTransit.length} Inbound Shipments Overdue in Reverse Transit (>9 Days)`,
      evidentialClass: 'Recommended Investigation',
      affectedRecords: delayedTransit.length,
      affectedUnits: delayedTransit.reduce((s, r) => s + r.returnedQuantity, 0),
      evidence: `${delayedTransit.length} picked-up return/RTO lines exceed the 9-day inbound transit threshold without warehouse dock receipt.`,
      exposureSummary: `${formatInrExact(delayedTransit.reduce((s, r) => s + r.returnedCogsValue, 0))} COGS stalled with carriers`,
      confidence: 'High',
      recommendedNextAction:
        'Audit carrier hub bottlenecks by courier partner and verify missing dock scan handovers.',
      responsibleTeam: 'Vikram Deshmukh (Reverse Logistics)',
      handoff: {
        targetModule: 'return-intelligence',
        label: 'Return Intelligence',
        description: 'Inspect channel and courier breakdown of delayed returns',
        context: {
          label: `${delayedTransit.length} overdue reverse transit shipments (>9d)`,
        },
      },
      sampleReturnIds: delayedTransit.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (qcPendingRecs.length > 0) {
    alerts.push({
      id: 'OPS-ALT-QC-BACKLOG',
      priority: qcPendingRecs.length >= 10 ? 'P2 — High' : 'P3 — Medium',
      priorityScore: 74,
      category: 'QC Backlog',
      issueTitle: `${qcPendingRecs.length} Physically Received Returns Awaiting Warehouse QC Grading`,
      evidentialClass: 'Verified Synthetic Observation',
      affectedRecords: qcPendingRecs.length,
      affectedUnits: pendingQcUnits,
      evidence: `${qcPendingRecs.length} received lines (${pendingQcUnits} units) sit uninspected at dock and are excluded from QC grade denominators.`,
      exposureSummary: `${formatInrExact(qcPendingRecs.reduce((s, r) => s + r.returnedCogsValue, 0))} COGS awaiting grade disposition`,
      confidence: 'High',
      recommendedNextAction:
        'Prioritise high-velocity SKU dock bins on the QC bench to accelerate Grade A restocking.',
      responsibleTeam: 'Ananya Rao (Warehouse QC)',
      handoff: {
        targetModule: 'settings-governance',
        label: 'Settings & Governance',
        description: 'Verify QC denominator exclusion & blocked COGS governance rules',
        context: {
          label: `${qcPendingRecs.length} QC pending dock backlog records`,
        },
      },
      sampleReturnIds: qcPendingRecs.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (gradeBRecs.length > 0) {
    alerts.push({
      id: 'OPS-ALT-GRADE-B',
      priority: 'P2 — High',
      priorityScore: 68,
      category: 'High Grade B Concentration',
      issueTitle: `${gradeBUnits} Inspected Units Graded B (${safePercent(gradeBRecs.length, completedQcDetails.length, 1).formatted} of Completed QC)`,
      evidentialClass: 'Verified Synthetic Observation',
      affectedRecords: gradeBRecs.length,
      affectedUnits: gradeBUnits,
      evidence: `Grade B units incur a documented 40% COGS impairment (${formatInrExact(gradeBImpairmentCost)}) per FIN-ASSUMP-03 before Outlet allocation.`,
      exposureSummary: `${formatInrExact(gradeBImpairmentCost)} Grade B COGS impairment`,
      confidence: 'High',
      recommendedNextAction:
        'Review inner packaging durability and tag-protection SOPs to reduce avoidable Grade A → Grade B downgrades.',
      responsibleTeam: 'Ananya Rao (Warehouse QC)',
      handoff: {
        targetModule: 'settings-governance',
        label: 'Settings & Governance',
        description: 'Inspect FIN-ASSUMP-03 40% Grade B impairment schedule',
        context: {
          label: `Grade B concentration (${gradeBUnits} units · ${formatInrCompact(gradeBImpairmentCost)})`,
        },
      },
      sampleReturnIds: gradeBRecs.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (damageInTransitInspected > 0) {
    const ditRecs = qcCompletedRecs.filter((r) => r.isDamageInTransit);
    alerts.push({
      id: 'OPS-ALT-DIT',
      priority: 'P2 — High',
      priorityScore: 64,
      category: 'Damage-in-Transit Concentration',
      issueTitle: `${damageInTransitInspected} Inspected Returns Flagged Damage-in-Transit (${ditRateFormatted})`,
      evidentialClass: 'Hypothesis',
      affectedRecords: ditRecs.length,
      affectedUnits: ditRecs.reduce((s, r) => s + r.returnedQuantity, 0),
      evidence: `Transit water damage or damaged-in-transit returns represent ${ditRateFormatted} of ${completedQcDetails.length} completed inspections (transcript reference: ~4–5%).`,
      exposureSummary: `${formatInrExact(ditRecs.reduce((s, r) => s + r.gradeBImpairmentCost + r.nonResellableWriteDownCost, 0))} associated write-down`,
      confidence: 'Medium',
      recommendedNextAction:
        'Evaluate waterproof outer poly-mailers and carrier handling claims on wet-weather corridors.',
      responsibleTeam: 'Vikram Deshmukh (Reverse Logistics)',
      handoff: {
        targetModule: 'return-intelligence',
        label: 'Return Intelligence',
        description: 'Inspect Damaged in Transit reason & courier cohort breakdown',
        context: {
          label: `Damage-in-transit inspection cluster (${damageInTransitInspected} records)`,
          reason: 'Damaged in Transit',
        },
      },
      sampleReturnIds: ditRecs.slice(0, 5).map((r) => r.returnId),
    });
  }

  const defectRecs = qcCompletedRecs.filter(
    (r) =>
      r.damageCategory === 'Zipper / Strap Defect' ||
      r.damageCategory === 'Fabric Tear / Stain'
  );
  if (defectRecs.length > 0) {
    const skuDefectCounts = new Map<string, number>();
    for (const r of defectRecs) {
      skuDefectCounts.set(r.productLine, (skuDefectCounts.get(r.productLine) ?? 0) + 1);
    }
    const topDefectLine = [...skuDefectCounts.entries()].sort((a, b) => b[1] - a[1])[0];
    alerts.push({
      id: 'OPS-ALT-SKU-DEFECT',
      priority: 'P3 — Medium',
      priorityScore: 58,
      category: 'Repeated Defects by SKU',
      issueTitle: `${defectRecs.length} Structural / Fabric Defects Concentrated in ${topDefectLine?.[0] ?? 'Core SKUs'}`,
      evidentialClass: 'Recommended Investigation',
      affectedRecords: defectRecs.length,
      affectedUnits: defectRecs.reduce((s, r) => s + r.returnedQuantity, 0),
      evidence: `${defectRecs.length} completed QC inspections recorded Zipper/Strap defects or Fabric Tears (${topDefectLine?.[1] ?? 0} in ${topDefectLine?.[0] ?? 'top line'}).`,
      exposureSummary: `${formatInrExact(defectRecs.reduce((s, r) => s + r.gradeBImpairmentCost + r.nonResellableWriteDownCost, 0))} quality impairment`,
      confidence: 'Medium',
      recommendedNextAction:
        'Share batch-level QC photos with factory QA to audit stitching & zipper supplier batches.',
      responsibleTeam: 'Ananya Rao (Warehouse QC) + Sourcing',
      handoff: {
        targetModule: 'product-content-audit',
        label: 'Product & Content Audit',
        description: 'Inspect SKU-level defect rates and product specifications',
        context: {
          label: `Repeated QC defects on ${topDefectLine?.[0] ?? 'core SKUs'}`,
          productName: topDefectLine?.[0],
        },
      },
      sampleReturnIds: defectRecs.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (delaySummary.delayedWarehouseReceiptCount > 0) {
    const delayedReceipt = operationalRecords.filter((r) => r.isWarehouseReceiptDelayed);
    alerts.push({
      id: 'OPS-ALT-RECEIPT',
      priority: 'P2 — High',
      priorityScore: 54,
      category: 'Warehouse Receipt Delayed',
      issueTitle: `${delayedReceipt.length} Unreceived Returns Aged >10 Days Without Dock Scan`,
      evidentialClass: 'Recommended Investigation',
      affectedRecords: delayedReceipt.length,
      affectedUnits: delayedReceipt.reduce((s, r) => s + r.returnedQuantity, 0),
      evidence: `${delayedReceipt.length} return/RTO lines have elapsed >10 days since initiation with no warehouse receipt confirmation.`,
      exposureSummary: `${formatInrExact(delayedReceipt.reduce((s, r) => s + r.returnedCogsValue, 0))} unreceived COGS at risk`,
      confidence: 'High',
      recommendedNextAction:
        'Reconcile manifest handover logs against warehouse inward gate register to rule out un-scanned pallets.',
      responsibleTeam: 'Suresh Nair (Inventory Control)',
      handoff: {
        targetModule: 'return-intelligence',
        label: 'Return Intelligence',
        description: 'Cross-check ageing unreceived returns in Return Intelligence',
        context: {
          label: `${delayedReceipt.length} unreceived returns aged >10 days`,
        },
      },
      sampleReturnIds: delayedReceipt.slice(0, 5).map((r) => r.returnId),
    });
  }

  if (delaySummary.delayedPickupCount > 0) {
    const delayedPickup = operationalRecords.filter((r) => r.isPickupDelayed);
    alerts.push({
      id: 'OPS-ALT-PICKUP',
      priority: 'P2 — High',
      priorityScore: 76,
      category: 'Pickup Overdue',
      issueTitle: `${delayedPickup.length} Reverse Pickups Overdue (>3 Days Since Initiation)`,
      evidentialClass: 'Recommended Investigation',
      affectedRecords: delayedPickup.length,
      affectedUnits: delayedPickup.reduce((s, r) => s + r.returnedQuantity, 0),
      evidence: `${delayedPickup.length} return lines remain unpicked >3 days after initiation.`,
      exposureSummary: `${formatInrExact(delayedPickup.reduce((s, r) => s + r.returnedCogsValue, 0))} COGS awaiting carrier pickup`,
      confidence: 'High',
      recommendedNextAction:
        'Re-trigger carrier pickup assignment and confirm customer pickup availability.',
      responsibleTeam: 'Vikram Deshmukh (Reverse Logistics)',
      handoff: {
        targetModule: 'customer-save-centre',
        label: 'Customer Save Centre',
        description: 'Proactively notify customers experiencing pickup delays',
        context: {
          label: `${delayedPickup.length} overdue reverse pickups (>3d)`,
        },
      },
      sampleReturnIds: delayedPickup.slice(0, 5).map((r) => r.returnId),
    });
  }

  alerts.sort((a, b) => b.priorityScore - a.priorityScore);

  return {
    commandCentre: {
      kpis: commandCentreKpis,
      customerVsRtoSplit: {
        customerReturnLines: customerRecords.length,
        customerReturnOrders: distinctCustomerReturnOrders,
        customerReturnUnits: customerReturnedUnits,
        rtoLines: rtoRecords.length,
        rtoOrders: distinctRtoOrders,
        rtoUnits: rtoReturnedUnits,
        customerReverseCost: customerRecords.reduce((s, r) => s + r.totalReverseCost, 0),
        rtoReverseCost: rtoRecords.reduce((s, r) => s + r.totalReverseCost, 0),
        customerBlockedUnits: customerRecords
          .filter((r) => r.isBlockedInReverseOps)
          .reduce((s, r) => s + r.returnedQuantity, 0),
        rtoBlockedUnits: rtoRecords
          .filter((r) => r.isBlockedInReverseOps)
          .reduce((s, r) => s + r.returnedQuantity, 0),
      },
      lifecycleStageCounts,
      discoveryContextCards,
    },
    tracker: {
      records: operationalRecords,
      ageingDistribution,
      delaySummary,
      courierSummary,
    },
    qcWorkspace: {
      inspections: qcInspectionDetails,
      summary: {
        physicallyReceivedRecords: qcInspectionDetails.length,
        qcCompletedRecords: completedQcDetails.length,
        qcPendingRecords: pendingQcDetails.length,
        qcCompletionRate: safePercent(completedQcDetails.length, qcInspectionDetails.length, 1),
        avgQcTurnaroundDays: avgQcTurnaround,
        damageInTransitRecords: damageInTransitInspected,
        damageInTransitRate: safePercent(damageInTransitInspected, completedQcDetails.length, 1),
        gradeARecords: gradeARecs.length,
        gradeBRecords: gradeBRecs.length,
        nonResellableRecords: nonResellableRecs.length,
        gradeAUnits,
        gradeBUnits,
        nonResellableUnits,
        pendingQcUnits,
        gradeARate: safePercent(gradeARecs.length, completedQcDetails.length, 1),
        gradeBRate: safePercent(gradeBRecs.length, completedQcDetails.length, 1),
        nonResellableRate: safePercent(nonResellableRecs.length, completedQcDetails.length, 1),
      },
      defectDistribution,
      byProduct: qcByProduct,
      byChannel: qcByChannel,
      byInspector: qcByInspector,
    },
    inventoryRecovery: {
      unitSummary: {
        returnedUnits: totalReturnedUnits,
        customerReturnedUnits,
        rtoReturnedUnits,
        gradeARecoverableUnits: gradeAUnits,
        gradeBUnits,
        nonResellableUnits,
        awaitingInspectionUnits,
        awaitingRefurbishmentUnits,
        awaitingRestockingUnits,
        restockedToSellableUnits,
        allocatedToOutletUnits,
        writtenOffUnits,
        totalBlockedUnits,
        uninspectedBlockedCogs,
        postQcPendingReleaseCogs,
        totalBlockedCogs,
      },
      funnel: recoveryFunnel,
      blockageBreakdown,
      stockOutOverlap,
      commuter28LHighlight,
    },
    financialImpact: {
      totalReverseLogisticsCost,
      reversePickupCost,
      reverseTransitCost,
      qcProcessingCost,
      forwardFreightOnReturnedOrders,
      rtoForwardFreightLost,
      gradeBImpairmentCost,
      nonResellableWriteDownCost,
      totalReturnedInventoryWriteDown,
      customerRefundOutflow,
      memoResaleRecoveryValue,
      blockedInventoryCapitalAtCogs: bundle.contribution.blockedInventoryCapitalAtCogs,
      costComponents,
      contributionBridgeSteps: bundle.contribution.steps,
      contributionMarginPctFormatted: bundle.contribution.contributionAfterMarketingPct.formatted,
      contributionAfterMarketingFormatted: formatInrCompact(
        bundle.contribution.contributionAfterMarketing
      ),
      applicableAssumptions,
      zeroDoubleCountNote:
        'Zero Double-Counting Accounting Guarantee: Customer Refunds reduce Delivered Revenue to Retained Revenue; Retained COGS covers only kept units; Grade B (40% COGS) and Non-Resellable (100% COGS) write-downs apply once upon completed QC; QcInspection.recoveryValue and Blocked Inventory COGS are strictly memo lines and never netted against P&L costs.',
    },
    alerts,
    filterOptions: {
      channels: ['Website', 'Amazon', 'Myntra', 'Corporate & Pop-Up'],
      couriers: [...new Set(operationalRecords.map((r) => r.courierPartner))].sort((a, b) =>
        a.localeCompare(b)
      ),
      productLines: [...new Set(operationalRecords.map((r) => r.productLine))]
        .filter((p) => p !== 'Unlinked')
        .sort((a, b) => a.localeCompare(b)),
      lifecycleStages: [...CANONICAL_LIFECYCLE_STAGES],
      qcGrades: [
        'Grade A',
        'Grade B',
        'Non-Resellable',
        'QC Pending / Uninspected',
        'Not Yet Received',
      ],
      refundStatuses: [
        'Refund Completed',
        'Refund Pending (Post-QC)',
        'Refund Pending (Awaiting Receipt / QC)',
        'Not Applicable (COD RTO)',
      ],
    },
  };
}

/**
 * Pure helper generating contextual cross-module handoff links for an operational return record.
 * Strictly preserves Customer Return vs COD RTO semantics and active global date range.
 */
export function buildOpsRecordCrossModuleHandoffs(
  rec: OperationalReturnRecord
): OperationsHandoffLink[] {
  const links: OperationsHandoffLink[] = [];
  const cleanProduct = rec.productLine !== 'Unlinked' ? rec.productLine : undefined;
  const cleanColour = rec.colour !== '—' ? rec.colour : undefined;

  if (rec.returnType === 'Customer-Initiated Return') {
    links.push({
      targetModule: 'return-intelligence',
      label: `Return Intelligence (${rec.returnId})`,
      description: 'Inspect customer return reason, cohort & refund impact',
      context: {
        label: `Ops Record ${rec.returnId}: ${rec.returnReasonCategory}`,
        channel: rec.channel,
        productName: cleanProduct,
        colour: cleanColour,
        reason: rec.returnReasonCategory,
        returnId: rec.returnId,
      },
    });
  }

  if (cleanProduct) {
    links.push({
      targetModule: 'product-content-audit',
      label: `Product & Content Audit (${cleanProduct})`,
      description: `Audit SKU ${rec.sku} official spec (${rec.officialLaptopSpec}) & PDP listings`,
      context: {
        label: `Ops SKU ${rec.sku} (${rec.productName})`,
        channel: rec.channel,
        productName: cleanProduct,
        colour: cleanColour,
      },
    });
  }

  if (rec.linkedSupportTicketId || rec.returnReasonCategory === 'Quality / Stitching Defect') {
    links.push({
      targetModule: 'customer-save-centre',
      label: rec.linkedSupportTicketId
        ? `Customer Save Centre (${rec.linkedSupportTicketId})`
        : 'Customer Save Centre',
      description: rec.linkedSupportTicketId
        ? 'Inspect linked customer support ticket & CX case timeline'
        : 'Check related customer friction & quality support tickets',
      context: {
        label: `Ops Record ${rec.returnId}: ${rec.returnReasonCategory}`,
        channel: rec.channel,
        productName: cleanProduct,
        ticketId: rec.linkedSupportTicketId ?? undefined,
      },
    });
  }

  if (rec.qcGrade === 'Grade B' || rec.qcGrade === 'Non-Resellable') {
    links.push({
      targetModule: 'settings-governance',
      label: 'Settings & Governance (FIN-ASSUMP-03)',
      description: 'Inspect Grade B 40% impairment & Non-Resellable 100% write-down schedule',
      context: {
        label: `${rec.qcGrade} write-down governance (${rec.returnId})`,
      },
    });
  }

  links.push({
    targetModule: 'marketing-profitability',
    label: 'Marketing Profitability',
    description: 'Check campaign & creative return association for this product & channel',
    context: {
      label: `Ops Return ${rec.returnId} (${rec.productName})`,
      channel: rec.channel,
      productName: cleanProduct,
      colour: cleanColour,
    },
  });

  links.push({
    targetModule: 'executive-overview',
    label: 'Executive Overview',
    description: 'View portfolio P&L contribution bridge & blocked inventory capital',
    context: {
      label: `Ops Context ${rec.returnId}`,
      channel: rec.channel,
    },
  });

  return links;
}

export function getOpsRecordEntityLinks(
  rec: OperationalReturnRecord,
  indexed: IndexedDataset
): { entityKey: EntityKey; recordId: string; label: string }[] {
  const links: { entityKey: EntityKey; recordId: string; label: string }[] = [
    { entityKey: 'returns', recordId: rec.returnId, label: `Return ${rec.returnId}` },
    { entityKey: 'orders', recordId: rec.orderId, label: `Order ${rec.orderId}` },
    { entityKey: 'customers', recordId: rec.customerId, label: `Customer ${rec.customerId}` },
    { entityKey: 'orderLineItems', recordId: rec.lineItemId, label: `Line ${rec.lineItemId}` },
  ];
  if (rec.productId) {
    links.push({ entityKey: 'products', recordId: rec.productId, label: `SKU ${rec.sku}` });
  }
  const ful = indexed.fulfilmentByOrderId.get(rec.orderId);
  if (ful) {
    links.push({
      entityKey: 'fulfilments',
      recordId: ful.fulfilmentId,
      label: `Fulfilment ${ful.fulfilmentId}`,
    });
  }
  const rl = indexed.reverseLogisticsByReturnId.get(rec.returnId);
  if (rl) {
    links.push({
      entityKey: 'reverseLogistics',
      recordId: rl.reverseLogisticsId,
      label: `RevLog ${rl.reverseLogisticsId}`,
    });
  }
  if (rec.qcInspectionId) {
    links.push({
      entityKey: 'qcInspections',
      recordId: rec.qcInspectionId,
      label: `QC ${rec.qcInspectionId}`,
    });
  }
  if (rec.linkedSupportTicketId) {
    links.push({
      entityKey: 'supportTickets',
      recordId: rec.linkedSupportTicketId,
      label: `Ticket ${rec.linkedSupportTicketId}`,
    });
  }
  return links;
}
