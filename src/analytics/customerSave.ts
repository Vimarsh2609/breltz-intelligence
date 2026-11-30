import type {
  Campaign,
  Creative,
  Customer,
  EntityKey,
  Fulfilment,
  Order,
  Product,
  ProductContentVersion,
  ReturnRecord,
  SupportIssueCategory,
  SupportTicket,
} from '../data';
import type { ModuleId } from '../types/platform';
import {
  formatInrCompact,
  formatInrExact,
  safePercent,
} from './metrics.calculations';
import {
  countInclusiveDays,
  type FilteredAnalyticsSlice,
  type IndexedDataset,
} from './metrics.filters';
import type {
  AnalyticsBundle,
  ConfidenceLevel,
  SafeMetricResult,
} from './metrics.types';

// ============================================================================
// STEP 6 — CUSTOMER SAVE CENTRE & PRE-RETURN CUSTOMER EXPERIENCE INTELLIGENCE
// Pure, deterministic, explainable analytics & prototype workflow layer built
// strictly on AnalyticsBundle + FilteredAnalyticsSlice + IndexedDataset.
// ============================================================================

export type SaveRiskCategory =
  | 'Critical'
  | 'High'
  | 'Medium'
  | 'Low'
  | 'Insufficient Evidence';

export type ServicePriorityLevel = 'Immediate' | 'High' | 'Standard';

export type CustomerIssueTaxonomyCategory =
  | 'Laptop Fit'
  | 'Size & Dimensions'
  | 'Colour Mismatch'
  | 'Product Appearance'
  | 'Quality / Stitching Defect'
  | 'Delivery / Fulfilment'
  | 'Changed Mind'
  | 'Product Usage Confusion'
  | 'Other'
  | 'Unclassified';

export const CANONICAL_ISSUE_TAXONOMY: readonly CustomerIssueTaxonomyCategory[] = [
  'Laptop Fit',
  'Size & Dimensions',
  'Colour Mismatch',
  'Product Appearance',
  'Quality / Stitching Defect',
  'Delivery / Fulfilment',
  'Changed Mind',
  'Product Usage Confusion',
  'Other',
  'Unclassified',
];

export type InterventionTemplateId =
  | 'TPL-A-LAPTOP-FIT'
  | 'TPL-B-SIZE-CAPACITY'
  | 'TPL-C-COLOUR-EXPECTATION'
  | 'TPL-D-PRODUCT-USAGE'
  | 'TPL-E-DELIVERY-SUPPORT'
  | 'TPL-F-QUALITY-ESCALATION'
  | 'TPL-G-RETURN-REQUEST';

export type InterventionWorkflowStatus =
  | 'Not Started'
  | 'In Progress'
  | 'Contact Attempted'
  | 'Assistance Accepted'
  | 'Assistance Declined'
  | 'Resolved'
  | 'Return Facilitated'
  | 'Closed';

export type SaveOutcomeState =
  | 'Intervention Attempted'
  | 'Customer Reached'
  | 'Customer Responded'
  | 'Assistance Accepted'
  | 'Issue Resolved'
  | 'Customer Retained'
  | 'Customer Returned Product'
  | 'Customer Requested Return'
  | 'Case Unresolved'
  | 'Outcome Unknown';

export const CANONICAL_OUTCOME_STATES: readonly SaveOutcomeState[] = [
  'Intervention Attempted',
  'Customer Reached',
  'Customer Responded',
  'Assistance Accepted',
  'Issue Resolved',
  'Customer Retained',
  'Customer Returned Product',
  'Customer Requested Return',
  'Case Unresolved',
  'Outcome Unknown',
];

export const SUPPORT_OWNERS: readonly string[] = [
  'Pooja Iyer (CX Lead)',
  'Neha Sharma (CX Specialist)',
  'Rohan Verma (CX Specialist)',
  'Meera Nair (Marketplace CX)',
  'Karan Malhotra (Escalations)',
];

export interface DeterministicIssueClassification {
  rawMessage: string;
  category: CustomerIssueTaxonomyCategory;
  confidencePct: number;
  confidenceLevel: ConfidenceLevel;
  matchedKeywords: string[];
  classificationMethod: 'Deterministic Keyword Rules';
  structuredHintUsed: boolean;
  structuredCategoryOriginal: SupportIssueCategory | null;
}

export interface RiskFactorContribution {
  id: string;
  label: string;
  weight: number;
  maxWeight: number;
  evidence: string;
}

export interface RiskScoreAssessment {
  score: number | null; // null only when Insufficient Evidence prevents scoring
  category: SaveRiskCategory;
  servicePriority: ServicePriorityLevel;
  servicePriorityNote: string;
  confidence: ConfidenceLevel;
  contributingFactors: RiskFactorContribution[];
  missingInformation: string[];
  reasonForClassification: string;
  isExplicitReturnRequest: boolean;
  policyGuardrailNote: string;
}

export interface CaseTimelineEvent {
  id: string;
  timestamp: string;
  actor: string;
  eventType:
    | 'Order Placed'
    | 'Order Delivered'
    | 'Support Ticket Created'
    | 'Case Opened'
    | 'Owner Assigned'
    | 'Intervention Selected'
    | 'Simulated Contact Attempt'
    | 'Customer Response Recorded'
    | 'Intervention Accepted'
    | 'Intervention Declined'
    | 'Issue Resolved'
    | 'Case Closed'
    | 'Customer Return Recorded'
    | 'Courier RTO Recorded';
  summary: string;
  isSimulatedPrototypeAction: boolean;
}

export interface CustomerCaseMutation {
  caseId: string;
  assignedOwner?: string;
  selectedTemplateId?: InterventionTemplateId;
  workflowStatus?: InterventionWorkflowStatus;
  outcomeOverride?: SaveOutcomeState;
  nextActionDate?: string;
  closeReason?: string;
  contactAttemptCount?: number;
  customerReached?: boolean;
  customerResponded?: boolean;
  assistanceAccepted?: boolean;
  issueResolved?: boolean;
  events: CaseTimelineEvent[];
}

export type CustomerCaseAction =
  | { type: 'OPEN_CASE'; actor: string; note?: string }
  | { type: 'ASSIGN_OWNER'; actor: string; owner: string }
  | {
      type: 'SELECT_INTERVENTION';
      actor: string;
      templateId: InterventionTemplateId;
      nextActionDate?: string;
    }
  | {
      type: 'RECORD_CONTACT_ATTEMPT';
      actor: string;
      channel: string;
      draftMessage: string;
      customerReached: boolean;
    }
  | { type: 'MARK_ACCEPTED'; actor: string; note?: string }
  | { type: 'MARK_DECLINED'; actor: string; note?: string }
  | { type: 'RECORD_CUSTOMER_RESPONSE'; actor: string; responseText: string }
  | { type: 'RECORD_RESOLUTION'; actor: string; resolutionSummary: string }
  | { type: 'CLOSE_CASE'; actor: string; closeReason: string };

export interface InterventionTemplate {
  id: InterventionTemplateId;
  code: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';
  name: string;
  targetIssues: CustomerIssueTaxonomyCategory[];
  objective: string;
  policyGuardrail: string;
  isReturnFacilitation: boolean;
  buildSimulatedDraft: (ctx: {
    customerName: string;
    productName: string;
    colour: string;
    officialLaptopSpec: string;
    orderId: string | null;
  }) => string;
}

export interface CustomerSaveCaseRecord {
  caseId: string;
  customerId: string;
  customerName: string;
  customerType: string;
  customerSegment: string;
  customerCity: string;
  orderId: string | null;
  orderDate: string | null;
  deliveryDate: string | null;
  timeSinceDeliveryDays: number | null;
  orderValue: number | null;
  salesChannel: string;
  paymentMode: string;
  shipmentStatus: string;
  isCodRtoOrder: boolean;
  productId: string | null;
  sku: string;
  productName: string;
  productLine: string;
  colour: string;
  officialLaptopSpec: string;
  ticketIds: string[];
  ticketCount: number;
  primaryTicketId: string;
  latestTicketDate: string;
  supportChannel: string;
  ticketStatus: string;
  ticketResolutionType: string;
  rawComplaintMessage: string;
  issueClassification: DeterministicIssueClassification;
  risk: RiskScoreAssessment;
  recommendedTemplateId: InterventionTemplateId;
  recommendedNextAction: string;
  selectedTemplateId: InterventionTemplateId;
  workflowStatus: InterventionWorkflowStatus;
  outcomeState: SaveOutcomeState;
  assignedOwner: string;
  nextActionDate: string;
  closeReason: string | null;
  estimatedFirstResponseHours: number;
  hasCustomerReturn: boolean;
  customerReturnIds: string[];
  customerReturnAfterIntervention: boolean;
  rtoReturnIds: string[];
  hasProductContentDiscrepancy: boolean;
  flaggedContentVersions: ProductContentVersion[];
  attributedCampaign: Campaign | null;
  attributedCreative: Creative | null;
  hasCreativeSpecMismatch: boolean;
  supportingEvidenceCount: number;
  tickets: SupportTicket[];
  timeline: CaseTimelineEvent[];
  isUserModified: boolean;
}

export interface GovernedSaveKpi {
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
  reportingPeriod: string;
  inclusionRules: string;
  exclusions: string;
  confidence: ConfidenceLevel;
  evidentialClassification: 'synthetic' | 'modelled' | 'estimated' | 'transcript-derived';
  tone: 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';
  iconName:
    | 'CheckCircle2'
    | 'Users'
    | 'ShieldAlert'
    | 'Clock'
    | 'Layers'
    | 'Target'
    | 'RotateCcw'
    | 'TrendingUp'
    | 'Database'
    | 'Sparkles';
}

export interface IssueCategoryMetricRow {
  category: CustomerIssueTaxonomyCategory;
  ticketCount: number;
  ticketSharePct: number | null;
  uniqueCustomers: number;
  linkedOrderCases: number;
  unlinkedTickets: number;
  avgConfidencePct: number | null;
  avgResolutionHoursEst: number | null;
  customerReturnedCases: number;
  eligibleDeliveredCases: number;
  issueToReturnConversionRate: SafeMetricResult;
  topProduct: string;
  sampleTicketIds: string[];
}

export interface IssueTrendPoint {
  bucketKey: string;
  label: string;
  totalTickets: number;
  laptopFit: number;
  colourMismatch: number;
  sizeDimensions: number;
  deliveryFulfilment: number;
  qualityDefect: number;
  otherOrUnclassified: number;
}

export interface IssueBreakdownRow {
  key: string;
  label: string;
  sublabel: string;
  totalTickets: number;
  laptopFit: number;
  colourMismatch: number;
  sizeDimensions: number;
  qualityDefect: number;
  deliveryFulfilment: number;
  returnConversionRate: SafeMetricResult;
  topIssue: CustomerIssueTaxonomyCategory;
}

export interface OutcomeStateRow {
  state: SaveOutcomeState;
  caseCount: number;
  sharePct: number | null;
  evidentialLabel:
    | 'Observed Outcome'
    | 'Intervention-Associated Retention'
    | 'Insufficient Evidence';
  description: string;
  sampleCaseIds: string[];
}

export interface OutcomeCohortBreakdownRow {
  key: string;
  label: string;
  totalCases: number;
  interventionsAccepted: number;
  issuesResolved: number;
  observedRetained: number;
  returnedAfterIntervention: number;
  unresolvedOrUnknown: number;
  acceptanceRate: SafeMetricResult;
  resolutionRate: SafeMetricResult;
  observedReturnRate: SafeMetricResult;
}

export interface ResolutionTimeByInterventionRow {
  templateId: InterventionTemplateId;
  templateName: string;
  caseCount: number;
  avgFirstResponseHoursEst: number | null;
  avgResolutionHoursEst: number | null;
  acceptanceRate: SafeMetricResult;
}

export interface CustomerSaveCentreView {
  overview: {
    kpis: GovernedSaveKpi[];
    separationSummary: {
      actualCustomerReturnedOrders: number;
      actualCodRtoOrdersExcluded: number;
      potentialReturnRiskCustomers: number;
      activeSupportCases: number;
      completedInterventions: number;
      verifiedRetainedOrdersAfterIntervention: number;
      unlinkedOrderTickets: number;
      duplicateOrderTicketsDeduplicated: number;
    };
    discoveryContextNotes: {
      id: string;
      title: string;
      transcriptEvidence: string;
      prototypeObservation: string;
    }[];
  };
  cases: CustomerSaveCaseRecord[];
  issueIntelligence: {
    byCategory: IssueCategoryMetricRow[];
    trendsOverTime: IssueTrendPoint[];
    byProductSku: IssueBreakdownRow[];
    byColour: IssueBreakdownRow[];
    byChannel: IssueBreakdownRow[];
    byCustomerCohort: {
      cohort: 'First-Time' | 'Repeat';
      uniqueCustomers: number;
      totalTickets: number;
      topIssue: CustomerIssueTaxonomyCategory;
      returnConversionRate: SafeMetricResult;
      avgResolutionHoursEst: number | null;
    }[];
    verbatimAuditSamples: {
      ticketId: string;
      ticketDate: string;
      customerName: string;
      orderId: string | null;
      channel: string;
      rawMessage: string;
      structuredCategory: SupportIssueCategory;
      deterministicCategory: CustomerIssueTaxonomyCategory;
      confidencePct: number;
      confidenceLevel: ConfidenceLevel;
      matchedKeywords: string[];
    }[];
  };
  outcomes: {
    interventionAcceptanceRate: SafeMetricResult;
    issueResolutionRate: SafeMetricResult;
    interventionCohortReturnRate: SafeMetricResult;
    nonInterventionCohortReturnRate: SafeMetricResult;
    selectionBiasDisclosure: string;
    byOutcomeState: OutcomeStateRow[];
    byIssueCategory: OutcomeCohortBreakdownRow[];
    byProduct: OutcomeCohortBreakdownRow[];
    byChannel: OutcomeCohortBreakdownRow[];
    resolutionTimeByTemplate: ResolutionTimeByInterventionRow[];
  };
  filterOptions: {
    issueCategories: CustomerIssueTaxonomyCategory[];
    riskCategories: SaveRiskCategory[];
    workflowStatuses: InterventionWorkflowStatus[];
    owners: string[];
  };
}

// ============================================================================
// SECTION 6 — POLICY-SAFE INTERVENTION TEMPLATES (A through G)
// ============================================================================

export const INTERVENTION_TEMPLATES: readonly InterventionTemplate[] = [
  {
    id: 'TPL-A-LAPTOP-FIT',
    code: 'A',
    name: 'Laptop-Fit Clarification',
    targetIssues: ['Laptop Fit'],
    objective:
      'Explain official laptop sleeve compatibility, share exact internal cm dimensions, and clarify fit boundaries honestly.',
    policyGuardrail:
      'Never promise compatibility beyond the official published specification. If the customer’s laptop exceeds the spec, offer an unconditional return or larger-capacity voluntary exchange.',
    isReturnFacilitation: false,
    buildSimulatedDraft: ({ customerName, productName, officialLaptopSpec, orderId }) =>
      `[SIMULATED PROTOTYPE DRAFT — NOT SENT]\nHi ${customerName}, thank you for contacting Breltz CX regarding ${productName}${orderId ? ` (Order ${orderId})` : ''}. The published laptop compartment specification for this bag is ${officialLaptopSpec} (internal padded sleeve clearance verified against standard chassis dimensions). We never want you to force a tight fit — if your laptop exceeds ${officialLaptopSpec}, we can share exact cm measurements for a larger model (such as Voyager 40L, up to 17") or help you initiate a hassle-free return immediately.`,
  },
  {
    id: 'TPL-B-SIZE-CAPACITY',
    code: 'B',
    name: 'Size & Capacity Clarification',
    targetIssues: ['Size & Dimensions'],
    objective:
      'Share practical litre-capacity context, physical exterior dimensions, and voluntary size-exchange options.',
    policyGuardrail:
      'Provide objective physical dimensions without pressuring the customer to keep an ill-fitting bag.',
    isReturnFacilitation: false,
    buildSimulatedDraft: ({ customerName, productName, orderId }) =>
      `[SIMULATED PROTOTYPE DRAFT — NOT SENT]\nHi ${customerName}, thanks for sharing your feedback on the size and feel of ${productName}${orderId ? ` (Order ${orderId})` : ''}. Here are the exterior dimensions and daily packing layout for this model alongside our slimmer 20L/22L commuter options. If you would like to switch to a more compact silhouette or prefer a straightforward return and refund, let us know which option works best for you.`,
  },
  {
    id: 'TPL-C-COLOUR-EXPECTATION',
    code: 'C',
    name: 'Colour Expectation Clarification',
    targetIssues: ['Colour Mismatch', 'Product Appearance'],
    objective:
      'Acknowledge studio lighting vs natural daylight differences honestly and offer natural-light swatch photos or colour swap.',
    policyGuardrail:
      'Never claim that a screen photograph guarantees exact physical colour reproduction. Respect customer preference for an exchange or full return.',
    isReturnFacilitation: false,
    buildSimulatedDraft: ({ customerName, productName, colour, orderId }) =>
      `[SIMULATED PROTOTYPE DRAFT — NOT SENT]\nHi ${customerName}, thank you for flagging the shade difference on ${productName} (${colour})${orderId ? ` for Order ${orderId}` : ''}. Studio lighting and display screens can shift muted tones like Dusty Rose and Sage Green compared to indoor daylight — screens cannot guarantee exact physical colour match. We can share unedited natural-daylight photos of our other colourways (e.g., Black or Slate Navy) for a voluntary swap, or process a full return right away.`,
  },
  {
    id: 'TPL-D-PRODUCT-USAGE',
    code: 'D',
    name: 'Product Usage & Care Guidance',
    targetIssues: ['Product Usage Confusion', 'Other'],
    objective:
      'Clarify strap adjustment, hidden pocket access, rain-cover usage, or cleaning/care instructions.',
    policyGuardrail:
      'Offer practical usage guidance while keeping the customer’s return window fully accessible.',
    isReturnFacilitation: false,
    buildSimulatedDraft: ({ customerName, productName, orderId }) =>
      `[SIMULATED PROTOTYPE DRAFT — NOT SENT]\nHi ${customerName}, here is a quick setup and care guide for your ${productName}${orderId ? ` (Order ${orderId})` : ''}, covering sternum-strap load adjustment, hidden compartment access, and water-resistant fabric care. Please reply if anything still feels inconvenient — we are happy to help further or assist with a return.`,
  },
  {
    id: 'TPL-E-DELIVERY-SUPPORT',
    code: 'E',
    name: 'Delivery & Fulfilment Support',
    targetIssues: ['Delivery / Fulfilment'],
    objective:
      'Resolve courier tracking, delivery ETA, or handover coordination swiftly with operations escalation.',
    policyGuardrail:
      'Do not treat courier delays or COD RTO as customer fault; coordinate directly with the fulfilment partner.',
    isReturnFacilitation: false,
    buildSimulatedDraft: ({ customerName, productName, orderId }) =>
      `[SIMULATED PROTOTYPE DRAFT — NOT SENT]\nHi ${customerName}, we have escalated your shipment query for ${productName}${orderId ? ` (Order ${orderId})` : ''} with our logistics operations team to confirm the latest courier scan and delivery ETA. We will keep you updated until delivery is completed or refund/replacement is confirmed.`,
  },
  {
    id: 'TPL-F-QUALITY-ESCALATION',
    code: 'F',
    name: 'Quality Issue Escalation',
    targetIssues: ['Quality / Stitching Defect'],
    objective:
      'Route suspected stitching, zipper, or fabric defects immediately to Warehouse QA & Operations for priority replacement or refund.',
    policyGuardrail:
      'Never ask customers to keep a defective item. Prioritise immediate replacement or full refund and log the SKU batch for QA audit.',
    isReturnFacilitation: false,
    buildSimulatedDraft: ({ customerName, productName, orderId }) =>
      `[SIMULATED PROTOTYPE DRAFT — NOT SENT]\nHi ${customerName}, we are sorry for the quality issue you noticed on ${productName}${orderId ? ` (Order ${orderId})` : ''}. We have logged this with our Quality Assurance & Operations team so the batch is inspected. You can choose an immediate priority replacement or a full refund with zero return friction.`,
  },
  {
    id: 'TPL-G-RETURN-REQUEST',
    code: 'G',
    name: 'Return Request (Unconditional Facilitation)',
    targetIssues: ['Changed Mind', 'Unclassified'],
    objective:
      'Acknowledge the customer’s right to return promptly and provide clear pickup and refund timeline details.',
    policyGuardrail:
      'MANDATORY GUARDRAIL: Never delay, conceal, discourage, or add friction to a legitimate return request. Process cleanly and transparently.',
    isReturnFacilitation: true,
    buildSimulatedDraft: ({ customerName, productName, orderId }) =>
      `[SIMULATED PROTOTYPE DRAFT — NOT SENT]\nHi ${customerName}, we have received your return request for ${productName}${orderId ? ` (Order ${orderId})` : ''} and respect your decision completely. We are initiating reverse pickup right away and will share your pickup tracking ID and expected refund credit timeline once confirmed.`,
  },
];

const TEMPLATE_BY_ID = new Map<InterventionTemplateId, InterventionTemplate>(
  INTERVENTION_TEMPLATES.map((t) => [t.id, t])
);

export function getInterventionTemplate(id: InterventionTemplateId): InterventionTemplate {
  return TEMPLATE_BY_ID.get(id) ?? INTERVENTION_TEMPLATES[0];
}

// ============================================================================
// SECTION 5 — DETERMINISTIC KEYWORD-BASED ISSUE CLASSIFIER
// Preserves raw customer message verbatim; never overwrites original text.
// ============================================================================

interface KeywordRule {
  category: CustomerIssueTaxonomyCategory;
  keywords: string[];
  baseConfidence: number;
}

const KEYWORD_RULES: readonly KeywordRule[] = [
  {
    category: 'Laptop Fit',
    keywords: [
      'laptop',
      '16-inch',
      '16 inch',
      '15.6',
      'macbook',
      'sleeve',
      'compartment',
      'does not close',
      'fit my laptop',
      'laptop fit',
    ],
    baseConfidence: 92,
  },
  {
    category: 'Colour Mismatch',
    keywords: [
      'colour',
      'color',
      'shade',
      'muted',
      'reel lighting',
      'daylight',
      'pastel',
      'dusty rose',
      'sage green',
      'looks different in person',
    ],
    baseConfidence: 90,
  },
  {
    category: 'Size & Dimensions',
    keywords: [
      'bulkier',
      'bulky',
      'taller',
      'smaller',
      'dimension',
      'dimensions',
      'size',
      '22l',
      '28l',
      '40l',
      'too big',
      'too small',
      'capacity',
    ],
    baseConfidence: 88,
  },
  {
    category: 'Quality / Stitching Defect',
    keywords: [
      'zipper',
      'stitch',
      'stitching',
      'thread pull',
      'tear',
      'torn',
      'defect',
      'damaged',
      'broken',
      'strap came loose',
      'product quality',
      'quality',
    ],
    baseConfidence: 90,
  },
  {
    category: 'Delivery / Fulfilment',
    keywords: [
      'delivery',
      'courier',
      'eta',
      'shipment',
      'tracking',
      'dispatch',
      'late',
      'delayed',
      'pickup',
      'not delivered',
    ],
    baseConfidence: 89,
  },
  {
    category: 'Product Appearance',
    keywords: [
      'fabric finish',
      'interior pocket',
      'appearance',
      'texture',
      'look',
      'looks',
      'material finish',
    ],
    baseConfidence: 84,
  },
  {
    category: 'Product Usage Confusion',
    keywords: [
      'how to use',
      'strap adjust',
      'rain cover',
      'wash',
      'clean',
      'care instructions',
      'waterproof',
      'usb port',
      'buckle',
    ],
    baseConfidence: 85,
  },
  {
    category: 'Changed Mind',
    keywords: [
      'changed mind',
      'no longer needed',
      'ordered by mistake',
      'gifting cancelled',
      'dont need',
      "don't need",
    ],
    baseConfidence: 86,
  },
  {
    category: 'Other',
    keywords: ['refund status', 'refund credit', 'invoice', 'gst bill', 'exchange policy'],
    baseConfidence: 78,
  },
];

function mapStructuredHintToTaxonomy(
  hint: SupportIssueCategory | null | undefined
): CustomerIssueTaxonomyCategory | null {
  if (!hint) return null;
  switch (hint) {
    case 'Laptop Fit':
      return 'Laptop Fit';
    case 'Product Dimensions':
      return 'Size & Dimensions';
    case 'Colour Mismatch':
      return 'Colour Mismatch';
    case 'Product Appearance':
      return 'Product Appearance';
    case 'Product Quality':
      return 'Quality / Stitching Defect';
    case 'Delivery':
      return 'Delivery / Fulfilment';
    case 'Refund Status':
      return 'Other';
    default:
      return null;
  }
}

export function classifyCustomerMessage(
  rawMessage: string,
  structuredHint?: SupportIssueCategory | null
): DeterministicIssueClassification {
  const original = rawMessage ?? '';
  const normalised = original.trim().toLowerCase();

  // Detect explicitly vague dropdown/message text such as "Didn't like product" with no root-cause signal
  const isVagueOnly =
    normalised.length < 8 ||
    /^(didn'?t like( product)?|not good|bad|general|help|hi|hello|return|issue|\.+)$/i.test(
      normalised
    );

  if (!isVagueOnly) {
    let bestRule: KeywordRule | null = null;
    let bestMatches: string[] = [];

    for (const rule of KEYWORD_RULES) {
      const matched = rule.keywords.filter((kw) => normalised.includes(kw));
      if (matched.length > bestMatches.length) {
        bestMatches = matched;
        bestRule = rule;
      }
    }

    if (bestRule && bestMatches.length > 0) {
      const boost = Math.min(6, (bestMatches.length - 1) * 3);
      const confidencePct = Math.min(98, bestRule.baseConfidence + boost);
      return {
        rawMessage: original,
        category: bestRule.category,
        confidencePct,
        confidenceLevel: confidencePct >= 85 ? 'High' : confidencePct >= 70 ? 'Medium' : 'Low',
        matchedKeywords: bestMatches,
        classificationMethod: 'Deterministic Keyword Rules',
        structuredHintUsed: false,
        structuredCategoryOriginal: structuredHint ?? null,
      };
    }
  }

  // Fallback to structured hint only if message isn't explicitly empty/vague-only and hint exists
  const mappedHint = !isVagueOnly ? mapStructuredHintToTaxonomy(structuredHint) : null;
  if (mappedHint) {
    return {
      rawMessage: original,
      category: mappedHint,
      confidencePct: 62,
      confidenceLevel: 'Medium',
      matchedKeywords: [],
      classificationMethod: 'Deterministic Keyword Rules',
      structuredHintUsed: true,
      structuredCategoryOriginal: structuredHint ?? null,
    };
  }

  return {
    rawMessage: original,
    category: 'Unclassified',
    confidencePct: 25,
    confidenceLevel: 'Low',
    matchedKeywords: [],
    classificationMethod: 'Deterministic Keyword Rules',
    structuredHintUsed: false,
    structuredCategoryOriginal: structuredHint ?? null,
  };
}

// ============================================================================
// SECTION 4 — DETERMINISTIC EXPLAINABLE RETURN-RISK SCORING ENGINE
// ============================================================================

export function scoreCustomerCaseRisk(params: {
  orderId: string | null;
  order: Order | null;
  fulfilment: Fulfilment | null;
  product: Product | null;
  tickets: SupportTicket[];
  issueClassification: DeterministicIssueClassification;
  flaggedContentVersions: ProductContentVersion[];
  hasCreativeSpecMismatch: boolean;
  isCodRtoOrder: boolean;
  hasCustomerReturn: boolean;
}): RiskScoreAssessment {
  const {
    orderId,
    order,
    fulfilment,
    product,
    tickets,
    issueClassification,
    flaggedContentVersions,
    hasCreativeSpecMismatch,
    isCodRtoOrder,
    hasCustomerReturn,
  } = params;

  const missingInformation: string[] = [];
  if (!orderId || !order) {
    missingInformation.push('Order ID missing from support record (explicitly kept unlinked)');
  }
  if (!product) {
    missingInformation.push('Product SKU not linked on ticket or order');
  }
  if (order && !fulfilment?.deliveryDate && !isCodRtoOrder) {
    missingInformation.push('Delivery timestamp not yet recorded on fulfilment');
  }
  if (issueClassification.category === 'Unclassified') {
    missingInformation.push('Customer message lacks actionable root-cause keywords (Unclassified)');
  }

  const anyReturnIntent = tickets.some((t) => t.returnIntentDetected);
  const anyUnresolved = tickets.some((t) => t.resolutionStatus !== 'Resolved');
  const anyEscalated = tickets.some((t) => t.resolutionStatus === 'Escalated');
  const explicitReturnApproved = tickets.some((t) => t.resolutionType === 'Return Approved');
  const isExplicitReturnRequest = anyReturnIntent || explicitReturnApproved || hasCustomerReturn;

  // Insufficient Evidence gate: unlinked order AND no specific product/issue signal
  if (
    !orderId &&
    !product &&
    (issueClassification.category === 'Unclassified' || issueClassification.category === 'Other')
  ) {
    return {
      score: null,
      category: 'Insufficient Evidence',
      servicePriority: anyUnresolved ? 'High' : 'Standard',
      servicePriorityNote:
        'Missing Order ID and Product SKU — clarify order reference with customer before estimating return risk.',
      confidence: 'Low',
      contributingFactors: [],
      missingInformation,
      reasonForClassification:
        'Insufficient Evidence: ticket has no linked order ID, no linked product SKU, and no specific product-fit/colour/quality signal.',
      isExplicitReturnRequest,
      policyGuardrailNote:
        'Request the customer’s order number politely without delaying support or return eligibility.',
    };
  }

  const factors: RiskFactorContribution[] = [];

  if (issueClassification.category === 'Laptop Fit') {
    factors.push({
      id: 'RF-LAPTOP-FIT',
      label: 'Explicit Laptop-Fit Complaint',
      weight: 28,
      maxWeight: 28,
      evidence: `Classified as Laptop Fit (${issueClassification.confidencePct}% rule confidence)${
        product ? ` on ${product.productName} (Official spec: ${product.officialLaptopCompatibility})` : ''
      }`,
    });
  } else if (issueClassification.category === 'Colour Mismatch') {
    factors.push({
      id: 'RF-COLOUR',
      label: 'Colour Mismatch Complaint',
      weight: 22,
      maxWeight: 22,
      evidence: `Classified as Colour Mismatch (${issueClassification.confidencePct}% rule confidence)${
        product ? ` for ${product.colour}` : ''
      }`,
    });
  } else if (issueClassification.category === 'Size & Dimensions') {
    factors.push({
      id: 'RF-DIMENSIONS',
      label: 'Product Dimension / Capacity Confusion',
      weight: 20,
      maxWeight: 20,
      evidence: `Classified as Size & Dimensions (${issueClassification.confidencePct}% rule confidence)`,
    });
  } else if (
    issueClassification.category === 'Quality / Stitching Defect' ||
    issueClassification.category === 'Product Appearance'
  ) {
    factors.push({
      id: 'RF-QUALITY-APPEARANCE',
      label:
        issueClassification.category === 'Quality / Stitching Defect'
          ? 'Suspected Quality / Stitching Defect'
          : 'Product Appearance Expectation Gap',
      weight: 18,
      maxWeight: 18,
      evidence: `Classified as ${issueClassification.category} (${issueClassification.confidencePct}% rule confidence)`,
    });
  } else if (issueClassification.category === 'Delivery / Fulfilment') {
    factors.push({
      id: 'RF-DELIVERY',
      label: 'Delivery / Fulfilment Friction',
      weight: 14,
      maxWeight: 14,
      evidence: `Delivery or courier ETA issue reported (${tickets.length} ticket${tickets.length > 1 ? 's' : ''})`,
    });
  }

  if (tickets.length >= 2 || anyEscalated) {
    const w = tickets.length >= 2 && anyUnresolved ? 18 : anyEscalated ? 16 : 12;
    factors.push({
      id: 'RF-REPEATED-CONTACT',
      label:
        tickets.length >= 2
          ? 'Repeated Support Contact on Same Order'
          : 'Escalated Unresolved Support Case',
      weight: w,
      maxWeight: 18,
      evidence: `${tickets.length} ticket(s) logged; statuses: ${[
        ...new Set(tickets.map((t) => t.resolutionStatus)),
      ].join(', ')}`,
    });
  } else if (anyUnresolved) {
    factors.push({
      id: 'RF-OPEN-UNRESOLVED',
      label: 'Active Unresolved Support Ticket',
      weight: 10,
      maxWeight: 18,
      evidence: `Current ticket status is ${tickets[0]?.resolutionStatus ?? 'Open'}`,
    });
  }

  if (flaggedContentVersions.length > 0 || hasCreativeSpecMismatch) {
    const reasons: string[] = [];
    if (flaggedContentVersions.length > 0) {
      reasons.push(
        `${flaggedContentVersions.length} flagged PDP listing(s) (${flaggedContentVersions
          .map((v) => v.contentVersionId)
          .slice(0, 2)
          .join(', ')})`
      );
    }
    if (hasCreativeSpecMismatch) {
      reasons.push('linked ad creative carries 16" laptop claim vs 15.6" official spec');
    }
    factors.push({
      id: 'RF-CONTENT-MISMATCH',
      label: 'Product-Content or Ad-Claim Discrepancy',
      weight: 16,
      maxWeight: 16,
      evidence: reasons.join('; '),
    });
  }

  if (anyReturnIntent || explicitReturnApproved) {
    factors.push({
      id: 'RF-RETURN-INTENT',
      label: 'Customer Expressed Return Intent',
      weight: 22,
      maxWeight: 22,
      evidence:
        'Ticket indicates customer is considering or requesting a return (triggers fast, non-obstructive service priority).',
    });
  }

  if (hasCustomerReturn) {
    factors.push({
      id: 'RF-RETURN-INITIATED',
      label: 'Customer-Initiated Return Already Recorded',
      weight: 14,
      maxWeight: 14,
      evidence:
        'Linked Customer-Initiated Return exists in window (strictly separate from COD RTO).',
    });
  }

  const rawScore = factors.reduce((sum, f) => sum + f.weight, 0);
  const cappedScore = Math.min(100, rawScore);

  // If unlinked orderId AND score is minimal (<20), mark Insufficient Evidence
  if (!orderId && cappedScore < 20) {
    return {
      score: null,
      category: 'Insufficient Evidence',
      servicePriority: anyUnresolved ? 'High' : 'Standard',
      servicePriorityNote:
        'Order ID missing and limited risk signal; collect order reference before assigning risk.',
      confidence: 'Low',
      contributingFactors: factors,
      missingInformation,
      reasonForClassification:
        'Insufficient Evidence: unlinked ticket with insufficient post-delivery context.',
      isExplicitReturnRequest,
      policyGuardrailNote:
        'Never guess customer-order linkage; ask the customer for their order ID cleanly.',
    };
  }

  let category: SaveRiskCategory;
  if (cappedScore >= 75) category = 'Critical';
  else if (cappedScore >= 55) category = 'High';
  else if (cappedScore >= 35) category = 'Medium';
  else category = 'Low';

  // Strictly distinguish Service Priority (CX urgency) from Return-Risk Probability
  let servicePriority: ServicePriorityLevel = 'Standard';
  let servicePriorityNote =
    'Standard CX queue SLA; monitor post-delivery satisfaction and follow up if unresolved.';
  if (isExplicitReturnRequest || anyEscalated || issueClassification.category === 'Quality / Stitching Defect') {
    servicePriority = 'Immediate';
    servicePriorityNote = isExplicitReturnRequest
      ? 'Immediate CX priority to honour customer return rights cleanly and offer optional help only if welcomed.'
      : 'Immediate CX priority due to escalation or suspected product defect.';
  } else if (anyUnresolved || category === 'Critical' || category === 'High') {
    servicePriority = 'High';
    servicePriorityNote =
      'High CX priority for proactive clarification while customer is still evaluating the product.';
  }

  const confidence: ConfidenceLevel =
    missingInformation.length === 0 && issueClassification.confidenceLevel === 'High'
      ? 'High'
      : missingInformation.length <= 1
        ? 'Medium'
        : 'Low';

  const topFactorNames = factors
    .slice()
    .sort((a, b) => b.weight - a.weight)
    .slice(0, 3)
    .map((f) => `${f.label} (+${f.weight})`)
    .join(', ');

  const reasonForClassification =
    factors.length > 0
      ? `${category} (${cappedScore}/100): driven by ${topFactorNames}.`
      : `${category} (${cappedScore}/100): routine inquiry with no elevated return-risk factors.`;

  const policyGuardrailNote = isExplicitReturnRequest
    ? 'Customer expressed return intent: NEVER delay, obstruct, or discourage a legitimate return. Acknowledge return rights first.'
    : isCodRtoOrder
      ? 'Linked order is a Courier RTO (pre-handover logistics failure) — NOT a customer-initiated return or CX support failure.'
      : 'Offer clear, honest product or fulfilment guidance without adding friction to the customer’s return option.';

  return {
    score: cappedScore,
    category,
    servicePriority,
    servicePriorityNote,
    confidence,
    contributingFactors: factors,
    missingInformation,
    reasonForClassification,
    isExplicitReturnRequest,
    policyGuardrailNote,
  };
}

// ============================================================================
// SECTION 6 — PURE PROTOTYPE CASE LIFECYCLE REDUCER
// ============================================================================

export function applyCaseAction(
  prev: Record<string, CustomerCaseMutation>,
  baseCase: CustomerSaveCaseRecord,
  action: CustomerCaseAction,
  timestampIso: string = new Date().toISOString().slice(0, 16).replace('T', ' ')
): Record<string, CustomerCaseMutation> {
  const existing: CustomerCaseMutation = prev[baseCase.caseId] ?? {
    caseId: baseCase.caseId,
    assignedOwner: baseCase.assignedOwner,
    selectedTemplateId: baseCase.selectedTemplateId,
    workflowStatus: baseCase.workflowStatus,
    nextActionDate: baseCase.nextActionDate,
    contactAttemptCount: baseCase.workflowStatus === 'Not Started' ? 0 : 1,
    customerReached:
      baseCase.outcomeState === 'Customer Reached' ||
      baseCase.outcomeState === 'Customer Responded' ||
      baseCase.outcomeState === 'Assistance Accepted' ||
      baseCase.outcomeState === 'Issue Resolved' ||
      baseCase.outcomeState === 'Customer Retained',
    customerResponded:
      baseCase.outcomeState === 'Customer Responded' ||
      baseCase.outcomeState === 'Assistance Accepted' ||
      baseCase.outcomeState === 'Issue Resolved' ||
      baseCase.outcomeState === 'Customer Retained',
    assistanceAccepted:
      baseCase.outcomeState === 'Assistance Accepted' ||
      baseCase.outcomeState === 'Customer Retained',
    issueResolved:
      baseCase.outcomeState === 'Issue Resolved' ||
      baseCase.outcomeState === 'Customer Retained' ||
      baseCase.workflowStatus === 'Resolved',
    events: [],
  };

  const next: CustomerCaseMutation = {
    ...existing,
    events: [...existing.events],
  };

  const eventId = `EVT-${baseCase.caseId}-${next.events.length + 1}`;

  switch (action.type) {
    case 'OPEN_CASE':
      next.workflowStatus =
        next.workflowStatus === 'Not Started' ? 'In Progress' : next.workflowStatus;
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Case Opened',
        summary: action.note ?? 'Case opened in Customer Save Centre Intervention Workspace.',
        isSimulatedPrototypeAction: true,
      });
      break;

    case 'ASSIGN_OWNER':
      next.assignedOwner = action.owner;
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Owner Assigned',
        summary: `Assigned support owner to ${action.owner}.`,
        isSimulatedPrototypeAction: true,
      });
      break;

    case 'SELECT_INTERVENTION': {
      const tpl = getInterventionTemplate(action.templateId);
      next.selectedTemplateId = action.templateId;
      if (action.nextActionDate) next.nextActionDate = action.nextActionDate;
      if (next.workflowStatus === 'Not Started') next.workflowStatus = 'In Progress';
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Intervention Selected',
        summary: `Selected Template ${tpl.code}: ${tpl.name}.`,
        isSimulatedPrototypeAction: true,
      });
      break;
    }

    case 'RECORD_CONTACT_ATTEMPT':
      next.contactAttemptCount = (next.contactAttemptCount ?? 0) + 1;
      next.customerReached = next.customerReached || action.customerReached;
      next.workflowStatus = 'Contact Attempted';
      next.outcomeOverride = action.customerReached
        ? 'Customer Reached'
        : 'Intervention Attempted';
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Simulated Contact Attempt',
        summary: `[Simulated ${action.channel} Draft — No External Message Sent] ${
          action.customerReached ? 'Marked customer reached.' : 'Marked outreach attempted.'
        } Draft preview: "${action.draftMessage.slice(0, 120)}${
          action.draftMessage.length > 120 ? '…' : ''
        }"`,
        isSimulatedPrototypeAction: true,
      });
      break;

    case 'RECORD_CUSTOMER_RESPONSE':
      next.customerReached = true;
      next.customerResponded = true;
      next.outcomeOverride = 'Customer Responded';
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Customer Response Recorded',
        summary: `Recorded customer response: "${action.responseText}"`,
        isSimulatedPrototypeAction: true,
      });
      break;

    case 'MARK_ACCEPTED':
      next.customerReached = true;
      next.customerResponded = true;
      next.assistanceAccepted = true;
      next.workflowStatus = 'Assistance Accepted';
      next.outcomeOverride = 'Assistance Accepted';
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Intervention Accepted',
        summary:
          action.note ??
          'Customer accepted assistance / voluntary guidance (recorded prototype action).',
        isSimulatedPrototypeAction: true,
      });
      break;

    case 'MARK_DECLINED':
      next.customerReached = true;
      next.customerResponded = true;
      next.assistanceAccepted = false;
      next.workflowStatus = 'Assistance Declined';
      next.outcomeOverride = 'Customer Requested Return';
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Intervention Declined',
        summary:
          action.note ??
          'Customer declined alternative assistance; unconditional return path kept open without friction.',
        isSimulatedPrototypeAction: true,
      });
      break;

    case 'RECORD_RESOLUTION':
      next.issueResolved = true;
      next.workflowStatus =
        next.selectedTemplateId === 'TPL-G-RETURN-REQUEST' ? 'Return Facilitated' : 'Resolved';
      next.outcomeOverride =
        next.selectedTemplateId === 'TPL-G-RETURN-REQUEST'
          ? 'Customer Requested Return'
          : baseCase.hasCustomerReturn
            ? 'Customer Returned Product'
            : next.assistanceAccepted && baseCase.orderId !== null && !baseCase.isCodRtoOrder
              ? 'Customer Retained'
              : 'Issue Resolved';
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Issue Resolved',
        summary: `Resolution recorded: ${action.resolutionSummary}`,
        isSimulatedPrototypeAction: true,
      });
      break;

    case 'CLOSE_CASE':
      next.workflowStatus = 'Closed';
      next.closeReason = action.closeReason;
      if (!next.outcomeOverride) {
        next.outcomeOverride = next.issueResolved
          ? baseCase.hasCustomerReturn
            ? 'Customer Returned Product'
            : 'Issue Resolved'
          : 'Outcome Unknown';
      }
      next.events.push({
        id: eventId,
        timestamp: timestampIso,
        actor: action.actor,
        eventType: 'Case Closed',
        summary: `Case closed (${action.closeReason}).`,
        isSimulatedPrototypeAction: true,
      });
      break;
  }

  return {
    ...prev,
    [baseCase.caseId]: next,
  };
}

// ============================================================================
// DETERMINISTIC HELPERS FOR OWNER, TEMPLATE, RESPONSE TIME & OUTCOME DERIVATION
// ============================================================================

function pickDeterministicOwner(seedStr: string, channel: string, isEscalated: boolean): string {
  if (isEscalated) return 'Karan Malhotra (Escalations)';
  if (channel === 'Marketplace Portal' || channel === 'Myntra' || channel === 'Amazon') {
    return 'Meera Nair (Marketplace CX)';
  }
  let hash = 0;
  for (let i = 0; i < seedStr.length; i++) {
    hash = (hash * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  const pool = [
    'Pooja Iyer (CX Lead)',
    'Neha Sharma (CX Specialist)',
    'Rohan Verma (CX Specialist)',
  ];
  return pool[hash % pool.length];
}

function recommendTemplate(
  category: CustomerIssueTaxonomyCategory,
  isExplicitReturnRequest: boolean,
  resolutionType: string
): { templateId: InterventionTemplateId; actionLabel: string } {
  if (resolutionType === 'Return Approved') {
    return {
      templateId: 'TPL-G-RETURN-REQUEST',
      actionLabel: 'Facilitate approved return transparently (zero friction)',
    };
  }
  switch (category) {
    case 'Laptop Fit':
      return {
        templateId: 'TPL-A-LAPTOP-FIT',
        actionLabel: isExplicitReturnRequest
          ? 'Acknowledge return rights + clarify official 15.6" spec & larger alternatives'
          : 'Share official laptop compartment spec & cm clearance guide',
      };
    case 'Size & Dimensions':
      return {
        templateId: 'TPL-B-SIZE-CAPACITY',
        actionLabel: 'Provide physical dimensions & voluntary size-swap option',
      };
    case 'Colour Mismatch':
    case 'Product Appearance':
      return {
        templateId: 'TPL-C-COLOUR-EXPECTATION',
        actionLabel: 'Share natural-daylight photos & voluntary colour exchange or return',
      };
    case 'Product Usage Confusion':
      return {
        templateId: 'TPL-D-PRODUCT-USAGE',
        actionLabel: 'Send product usage, strap adjustment & care guide',
      };
    case 'Delivery / Fulfilment':
      return {
        templateId: 'TPL-E-DELIVERY-SUPPORT',
        actionLabel: 'Escalate courier tracking & ETA with fulfilment ops',
      };
    case 'Quality / Stitching Defect':
      return {
        templateId: 'TPL-F-QUALITY-ESCALATION',
        actionLabel: 'Escalate suspected defect to Warehouse QA for priority replacement/refund',
      };
    case 'Changed Mind':
      return {
        templateId: 'TPL-G-RETURN-REQUEST',
        actionLabel: 'Honour return request cleanly with pickup & refund timeline',
      };
    default:
      return isExplicitReturnRequest
        ? {
            templateId: 'TPL-G-RETURN-REQUEST',
            actionLabel: 'Facilitate return request cleanly & capture optional feedback',
          }
        : {
            templateId: 'TPL-D-PRODUCT-USAGE',
            actionLabel: 'Clarify customer query & confirm order details without friction',
          };
  }
}

function estimateResponseHours(ticket: SupportTicket): number {
  // Deterministic prototype telemetry estimate (marked 'estimated' in governance because v2.1.0 stores date-only timestamps)
  const channelBase: Record<string, number> = {
    Phone: 1.5,
    WhatsApp: 2.8,
    'Instagram DM': 4.2,
    Email: 7.4,
    'Marketplace Portal': 9.6,
  };
  let hash = 0;
  for (let i = 0; i < ticket.ticketId.length; i++) {
    hash = (hash * 17 + ticket.ticketId.charCodeAt(i)) >>> 0;
  }
  const jitter = ((hash % 15) - 7) * 0.2;
  const statusAdj = ticket.resolutionStatus === 'Escalated' ? 2.5 : 0;
  return Math.max(0.5, Number(((channelBase[ticket.channel] ?? 5.0) + jitter + statusAdj).toFixed(1)));
}

function deriveBaseWorkflowAndOutcome(params: {
  tickets: SupportTicket[];
  hasCustomerReturn: boolean;
  isDeliveredOrder: boolean;
  orderId: string | null;
  isCodRtoOrder: boolean;
}): {
  workflowStatus: InterventionWorkflowStatus;
  outcomeState: SaveOutcomeState;
  interventionCompleted: boolean;
  interventionAccepted: boolean;
} {
  const { tickets, hasCustomerReturn, isDeliveredOrder, orderId, isCodRtoOrder } = params;
  const primary = tickets[0];
  const anyExchangeOrGuidance = tickets.some(
    (t) =>
      t.resolutionType === 'Exchange / Save Completed' ||
      t.resolutionType === 'Sizing Guidance Provided'
  );
  const anyReturnApproved = tickets.some((t) => t.resolutionType === 'Return Approved');
  const anyRefundProcessed = tickets.some((t) => t.resolutionType === 'Refund Processed');
  const anyCourierEsc = tickets.some((t) => t.resolutionType === 'Courier Escalation');
  const allResolved = tickets.every((t) => t.resolutionStatus === 'Resolved');
  const anyPendingCustomer = tickets.some((t) => t.resolutionStatus === 'Pending Customer');
  const anyEscalated = tickets.some((t) => t.resolutionStatus === 'Escalated');

  if (anyReturnApproved || anyRefundProcessed) {
    return {
      workflowStatus: 'Return Facilitated',
      outcomeState: hasCustomerReturn ? 'Customer Returned Product' : 'Customer Requested Return',
      interventionCompleted: allResolved,
      interventionAccepted: false,
    };
  }

  if (anyExchangeOrGuidance) {
    if (hasCustomerReturn) {
      return {
        workflowStatus: 'Resolved',
        outcomeState: 'Customer Returned Product',
        interventionCompleted: true,
        interventionAccepted: true,
      };
    }
    if (allResolved && isDeliveredOrder && orderId !== null && !isCodRtoOrder) {
      return {
        workflowStatus: 'Resolved',
        outcomeState: 'Customer Retained',
        interventionCompleted: true,
        interventionAccepted: true,
      };
    }
    if (allResolved) {
      return {
        workflowStatus: 'Resolved',
        outcomeState: 'Issue Resolved',
        interventionCompleted: true,
        interventionAccepted: true,
      };
    }
    return {
      workflowStatus: 'Assistance Accepted',
      outcomeState: 'Assistance Accepted',
      interventionCompleted: false,
      interventionAccepted: true,
    };
  }

  if (anyCourierEsc) {
    return {
      workflowStatus: allResolved ? 'Resolved' : 'In Progress',
      outcomeState: allResolved ? 'Issue Resolved' : 'Case Unresolved',
      interventionCompleted: allResolved,
      interventionAccepted: allResolved,
    };
  }

  if (anyPendingCustomer) {
    return {
      workflowStatus: 'Contact Attempted',
      outcomeState: 'Customer Reached',
      interventionCompleted: false,
      interventionAccepted: false,
    };
  }

  if (anyEscalated) {
    return {
      workflowStatus: 'In Progress',
      outcomeState: 'Case Unresolved',
      interventionCompleted: false,
      interventionAccepted: false,
    };
  }

  if (primary?.resolutionStatus === 'Open') {
    return {
      workflowStatus: 'Not Started',
      outcomeState: 'Case Unresolved',
      interventionCompleted: false,
      interventionAccepted: false,
    };
  }

  return {
    workflowStatus: allResolved ? 'Resolved' : 'Not Started',
    outcomeState: orderId === null ? 'Outcome Unknown' : allResolved ? 'Issue Resolved' : 'Case Unresolved',
    interventionCompleted: allResolved,
    interventionAccepted: false,
  };
}

function getBucketInfo(isoDate: string, useWeekly: boolean): { key: string; label: string } {
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  if (!useWeekly) {
    const ym = isoDate.slice(0, 7);
    const [y, m] = ym.split('-');
    return { key: ym, label: `${months[Number(m) - 1] ?? m} ${y}` };
  }
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const dow = dt.getDay();
  const diff = dow === 0 ? -6 : 1 - dow;
  const mon = new Date(y, m - 1, d + diff);
  const key = `${mon.getFullYear()}-${String(mon.getMonth() + 1).padStart(2, '0')}-${String(mon.getDate()).padStart(2, '0')}`;
  return { key, label: `${String(mon.getDate()).padStart(2, '0')} ${months[mon.getMonth()]}` };
}

function addDaysIso(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  const dt = new Date(y, m - 1, d + days);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(dt.getDate()).padStart(2, '0')}`;
}

// ============================================================================
// MAIN SELECTOR — computeCustomerSaveCentreView
// ============================================================================

export function computeCustomerSaveCentreView(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset,
  mutations: Record<string, CustomerCaseMutation> = {}
): CustomerSaveCentreView {
  const { startDate, endDate } = bundle.filters.dateWindow;
  const reportingPeriod = `${startDate} → ${endDate}`;
  const windowDays = countInclusiveDays(startDate, endDate);
  const useWeekly = windowDays <= 105;

  // Group tickets cleanly to preserve 5 grains without duplicate counting:
  // - Linked tickets (orderId !== null) group by `${customerId}::${orderId}` so duplicate tickets on the same order form ONE order-level case.
  // - Unlinked tickets (orderId === null) remain individual unlinked cases (`UNLINKED::${ticketId}`) — NEVER guessed or merged into an order!
  const groupedTickets = new Map<string, SupportTicket[]>();
  for (const t of slice.tickets) {
    const key = t.orderId ? `${t.customerId}::${t.orderId}` : `UNLINKED::${t.ticketId}`;
    const arr = groupedTickets.get(key) ?? [];
    arr.push(t);
    groupedTickets.set(key, arr);
  }

  let duplicateOrderTicketsDeduplicated = 0;
  const cases: CustomerSaveCaseRecord[] = [];

  for (const [groupKey, groupTickets] of groupedTickets.entries()) {
    // Sort tickets descending by date then ticketId so primaryTicket is the latest interaction
    const sortedTickets = [...groupTickets].sort((a, b) =>
      b.ticketDate.localeCompare(a.ticketDate) || b.ticketId.localeCompare(a.ticketId)
    );
    if (sortedTickets.length > 1) {
      duplicateOrderTicketsDeduplicated += sortedTickets.length - 1;
    }

    const primary = sortedTickets[0];
    const customer: Customer | undefined = indexed.customerById.get(primary.customerId);
    const order: Order | null = primary.orderId
      ? indexed.orderById.get(primary.orderId) ?? null
      : null;
    const fulfilment: Fulfilment | null = order
      ? indexed.fulfilmentByOrderId.get(order.orderId) ?? null
      : null;

    // Resolve product strictly from ticket.productId or first order line item (never guess for unlinked tickets)
    const orderLines = order ? indexed.lineItemsByOrderId.get(order.orderId) ?? [] : [];
    const resolvedProductId = primary.productId ?? orderLines[0]?.productId ?? null;
    const product: Product | null = resolvedProductId
      ? indexed.productById.get(resolvedProductId) ?? null
      : null;

    // Linked returns within reporting window — strictly separate Customer-Initiated vs Courier RTO
    const allOrderReturns: ReturnRecord[] = order
      ? (indexed.returnsByOrderId.get(order.orderId) ?? []).filter(
          (r) => r.returnInitiatedDate >= startDate && r.returnInitiatedDate <= endDate
        )
      : [];
    const customerReturns = allOrderReturns.filter(
      (r) => r.returnType === 'Customer-Initiated Return'
    );
    const rtoReturns = allOrderReturns.filter((r) => r.returnType === 'Courier RTO');
    const hasCustomerReturn = customerReturns.length > 0;
    const isCodRtoOrder =
      fulfilment?.shipmentStatus === 'RTO' || rtoReturns.length > 0;
    const isDeliveredOrder =
      order !== null &&
      order.orderStatus !== 'Cancelled' &&
      fulfilment?.shipmentStatus === 'Delivered' &&
      !isCodRtoOrder;

    // Related marketing attribution (strictly where attribution exists)
    const attribution = order ? indexed.attributionByOrderId.get(order.orderId) ?? null : null;
    const attributedCampaign = attribution?.campaignId
      ? indexed.campaignById.get(attribution.campaignId) ?? null
      : order?.campaignId
        ? indexed.campaignById.get(order.campaignId) ?? null
        : null;
    const attributedCreative: Creative | null = attribution?.creativeId
      ? indexed.creativeById.get(attribution.creativeId) ?? null
      : null;

    const hasCreativeSpecMismatch = Boolean(
      attributedCreative &&
        product &&
        attributedCreative.advertisedLaptopClaim.includes('16') &&
        product.officialLaptopCompatibility.includes('15.6')
    );

    // Flagged product content versions for this SKU (and matching sales channel where linked)
    const productContents = product ? indexed.contentByProductId.get(product.productId) ?? [] : [];
    const flaggedContentVersions = productContents.filter(
      (pcv) =>
        (pcv.claimConsistencyStatus !== 'Consistent' || pcv.contentStatus === 'Outdated') &&
        (!order || pcv.channel === order.channel || order.channel === 'Corporate & Pop-Up')
    );

    // Deterministic keyword classification preserving verbatim raw message
    const issueClassification = classifyCustomerMessage(
      primary.issueDescription,
      primary.issueCategory
    );

    // Deterministic explainable return-risk scoring
    const risk = scoreCustomerCaseRisk({
      orderId: primary.orderId,
      order,
      fulfilment,
      product,
      tickets: sortedTickets,
      issueClassification,
      flaggedContentVersions,
      hasCreativeSpecMismatch,
      isCodRtoOrder,
      hasCustomerReturn,
    });

    const { templateId: recommendedTemplateId, actionLabel: recommendedNextAction } =
      recommendTemplate(
        issueClassification.category,
        risk.isExplicitReturnRequest,
        primary.resolutionType
      );

    const baseStatus = deriveBaseWorkflowAndOutcome({
      tickets: sortedTickets,
      hasCustomerReturn,
      isDeliveredOrder,
      orderId: primary.orderId,
      isCodRtoOrder,
    });

    const caseId = primary.orderId
      ? `CASE-${primary.orderId}`
      : `CASE-UNLINKED-${primary.ticketId}`;

    const mutation = mutations[caseId];
    const selectedTemplateId = mutation?.selectedTemplateId ?? recommendedTemplateId;
    const workflowStatus = mutation?.workflowStatus ?? baseStatus.workflowStatus;
    const outcomeState = mutation?.outcomeOverride ?? baseStatus.outcomeState;
    const assignedOwner =
      mutation?.assignedOwner ??
      pickDeterministicOwner(
        caseId,
        order?.channel ?? primary.channel,
        sortedTickets.some((t) => t.resolutionStatus === 'Escalated')
      );
    const nextActionDate =
      mutation?.nextActionDate ?? addDaysIso(primary.ticketDate, risk.servicePriority === 'Immediate' ? 1 : 2);

    const timeSinceDeliveryDays =
      fulfilment?.deliveryDate && fulfilment.deliveryDate <= endDate
        ? Math.max(0, countInclusiveDays(fulfilment.deliveryDate, endDate) - 1)
        : null;

    // Determine whether a Customer-Initiated Return occurred after a support/intervention contact
    const earliestTicketDate = sortedTickets[sortedTickets.length - 1].ticketDate;
    const customerReturnAfterIntervention =
      hasCustomerReturn &&
      (baseStatus.interventionCompleted ||
        baseStatus.interventionAccepted ||
        Boolean(mutation?.contactAttemptCount)) &&
      customerReturns.some((r) => r.returnInitiatedDate >= earliestTicketDate);

    // Build chronological activity timeline (base synthetic events + user prototype actions)
    const timeline: CaseTimelineEvent[] = [];
    if (order) {
      timeline.push({
        id: `BASE-ORD-${order.orderId}`,
        timestamp: order.orderDate,
        actor: 'Order System (Synthetic)',
        eventType: 'Order Placed',
        summary: `Order ${order.orderId} placed on ${order.channel} (${order.paymentMode}) for ${formatInrExact(order.netOrderValue)}.`,
        isSimulatedPrototypeAction: false,
      });
    }
    if (fulfilment?.deliveryDate) {
      timeline.push({
        id: `BASE-DEL-${fulfilment.fulfilmentId}`,
        timestamp: fulfilment.deliveryDate,
        actor: fulfilment.fulfilmentPartner,
        eventType: 'Order Delivered',
        summary: `Shipment delivered via ${fulfilment.fulfilmentPartner}.`,
        isSimulatedPrototypeAction: false,
      });
    }
    for (const t of [...sortedTickets].reverse()) {
      timeline.push({
        id: `BASE-TKT-${t.ticketId}`,
        timestamp: t.ticketDate,
        actor: `${t.channel} Support`,
        eventType: 'Support Ticket Created',
        summary: `${t.ticketId} [${t.issueCategory} · ${t.resolutionStatus} · ${t.resolutionType}]: "${t.issueDescription}"`,
        isSimulatedPrototypeAction: false,
      });
    }
    for (const r of customerReturns) {
      timeline.push({
        id: `BASE-RET-${r.returnId}`,
        timestamp: r.returnInitiatedDate,
        actor: 'Returns Portal (Synthetic)',
        eventType: 'Customer Return Recorded',
        summary: `${r.returnId} Customer-Initiated Return (${r.returnReasonCategory}) · Refund ${formatInrExact(r.refundAmount)}.`,
        isSimulatedPrototypeAction: false,
      });
    }
    for (const r of rtoReturns) {
      timeline.push({
        id: `BASE-RTO-${r.returnId}`,
        timestamp: r.returnInitiatedDate,
        actor: 'Logistics Ops (Synthetic)',
        eventType: 'Courier RTO Recorded',
        summary: `${r.returnId} Courier RTO (${r.returnReasonCategory}) — pre-handover logistics failure, excluded from customer return rate.`,
        isSimulatedPrototypeAction: false,
      });
    }
    if (mutation?.events?.length) {
      timeline.push(...mutation.events);
    }

    const supportingEvidenceCount =
      sortedTickets.length +
      customerReturns.length +
      flaggedContentVersions.length +
      (attributedCreative ? 1 : 0);

    cases.push({
      caseId,
      customerId: primary.customerId,
      customerName: customer?.customerName ?? primary.customerId,
      customerType: customer?.customerType ?? 'Unknown',
      customerSegment: customer?.customerSegment ?? 'Unknown',
      customerCity: order?.city ?? customer?.city ?? '—',
      orderId: primary.orderId,
      orderDate: order?.orderDate ?? null,
      deliveryDate: fulfilment?.deliveryDate ?? null,
      timeSinceDeliveryDays,
      orderValue: order?.netOrderValue ?? null,
      salesChannel: order?.channel ?? `Unlinked (${primary.channel})`,
      paymentMode: order?.paymentMode ?? 'Unlinked',
      shipmentStatus: fulfilment?.shipmentStatus ?? (order ? order.orderStatus : 'Order Unlinked'),
      isCodRtoOrder,
      productId: resolvedProductId,
      sku: product?.sku ?? 'Unlinked',
      productName: product?.productName ?? 'Unlinked Product',
      productLine: product?.productLine ?? 'Unlinked',
      colour: product?.colour ?? '—',
      officialLaptopSpec: product?.officialLaptopCompatibility ?? 'Not Specified',
      ticketIds: sortedTickets.map((t) => t.ticketId),
      ticketCount: sortedTickets.length,
      primaryTicketId: primary.ticketId,
      latestTicketDate: primary.ticketDate,
      supportChannel: primary.channel,
      ticketStatus: primary.resolutionStatus,
      ticketResolutionType: primary.resolutionType,
      rawComplaintMessage: primary.issueDescription,
      issueClassification,
      risk,
      recommendedTemplateId,
      recommendedNextAction,
      selectedTemplateId,
      workflowStatus,
      outcomeState,
      assignedOwner,
      nextActionDate,
      closeReason: mutation?.closeReason ?? null,
      estimatedFirstResponseHours: estimateResponseHours(primary),
      hasCustomerReturn,
      customerReturnIds: customerReturns.map((r) => r.returnId),
      customerReturnAfterIntervention,
      rtoReturnIds: rtoReturns.map((r) => r.returnId),
      hasProductContentDiscrepancy: flaggedContentVersions.length > 0 || hasCreativeSpecMismatch,
      flaggedContentVersions,
      attributedCampaign,
      attributedCreative,
      hasCreativeSpecMismatch,
      supportingEvidenceCount,
      tickets: sortedTickets,
      timeline,
      isUserModified: Boolean(mutation),
    });
  }

  // Deterministic queue ordering: Critical/High first, then risk score descending, then latest ticket date
  const riskRank: Record<SaveRiskCategory, number> = {
    Critical: 0,
    High: 1,
    Medium: 2,
    Low: 3,
    'Insufficient Evidence': 4,
  };
  cases.sort(
    (a, b) =>
      riskRank[a.risk.category] - riskRank[b.risk.category] ||
      (b.risk.score ?? -1) - (a.risk.score ?? -1) ||
      b.latestTicketDate.localeCompare(a.latestTicketDate) ||
      a.caseId.localeCompare(b.caseId)
  );

  // ============================================================================
  // SECTION 3 — 10 GOVERNED COMMAND CENTRE KPIs (Strict Grain Separation)
  // ============================================================================
  const eligibleDeliveredOrders = bundle.returns.customerInitiatedReturnRate.denominator;
  const uniqueCustomersWithTickets = new Set(cases.map((c) => c.customerId));
  const flaggedRiskCustomers = new Set(
    cases
      .filter((c) => c.risk.category === 'Critical' || c.risk.category === 'High')
      .map((c) => c.customerId)
  );
  const highPriorityUnresolvedCases = cases.filter(
    (c) =>
      (c.risk.category === 'Critical' ||
        c.risk.category === 'High' ||
        c.risk.servicePriority === 'Immediate') &&
      c.workflowStatus !== 'Resolved' &&
      c.workflowStatus !== 'Closed' &&
      c.workflowStatus !== 'Return Facilitated'
  );
  const contactedCustomers = new Set(
    cases
      .filter(
        (c) =>
          c.workflowStatus !== 'Not Started' ||
          c.outcomeState !== 'Case Unresolved'
      )
      .map((c) => c.customerId)
  );
  const acceptedInterventionCases = cases.filter(
    (c) =>
      c.workflowStatus === 'Assistance Accepted' ||
      c.outcomeState === 'Assistance Accepted' ||
      c.outcomeState === 'Customer Retained' ||
      c.ticketResolutionType === 'Exchange / Save Completed' ||
      c.ticketResolutionType === 'Sizing Guidance Provided'
  );
  const resolvedCases = cases.filter(
    (c) =>
      c.workflowStatus === 'Resolved' ||
      c.workflowStatus === 'Closed' ||
      c.outcomeState === 'Issue Resolved' ||
      c.outcomeState === 'Customer Retained'
  );
  const returnsAfterInterventionCases = cases.filter(
    (c) => c.customerReturnAfterIntervention
  );
  // Measurable voluntary return-prevention outcome count:
  // ONLY delivered linked orders where assistance was accepted AND issue resolved AND no customer return recorded.
  // Explicitly NEVER counts a customer as saved merely because they haven't returned yet!
  const verifiedRetainedAfterInterventionCases = cases.filter(
    (c) =>
      c.outcomeState === 'Customer Retained' &&
      c.orderId !== null &&
      !c.hasCustomerReturn &&
      !c.isCodRtoOrder
  );

  const avgFirstResponseHours =
    cases.length > 0
      ? Number(
          (
            cases.reduce((s, c) => s + c.estimatedFirstResponseHours, 0) / cases.length
          ).toFixed(1)
        )
      : null;

  const unlinkedTicketsCount = slice.tickets.filter((t) => t.orderId === null).length;

  const kpis: GovernedSaveKpi[] = [
    {
      id: 'CSC-KPI-01',
      label: 'Eligible Delivered Orders',
      value: eligibleDeliveredOrders.toLocaleString('en-IN'),
      unitHint: 'Order Grain',
      comparisonHint: `Excludes ${bundle.returns.rtoOrderCount} COD RTO & cancelled orders`,
      footnote: 'Denominator baseline matching Return Intelligence',
      numerator: `${eligibleDeliveredOrders} delivered non-RTO orders`,
      denominator: `${bundle.commerce.totalOrders} total filtered orders`,
      formula: 'COUNT(DISTINCT orders WHERE status != Cancelled AND shipmentStatus = Delivered)',
      grain: 'Order',
      reportingPeriod,
      inclusionRules: 'Delivered orders within inclusive reporting window matching active filters.',
      exclusions: 'Cancelled, In-Transit, and Courier RTO orders strictly excluded.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'indigo',
      iconName: 'CheckCircle2',
    },
    {
      id: 'CSC-KPI-02',
      label: 'Customers with Active Support Issues',
      value: uniqueCustomersWithTickets.size.toLocaleString('en-IN'),
      unitHint: 'Customer Grain',
      comparisonHint: `${slice.tickets.length} tickets across ${cases.length} deduplicated cases`,
      footnote: `${duplicateOrderTicketsDeduplicated} duplicate order tickets deduplicated`,
      numerator: `${uniqueCustomersWithTickets.size} distinct customers`,
      denominator: `${slice.tickets.length} support tickets in window`,
      formula: 'COUNT(DISTINCT supportTickets.customerId) within active window & filters',
      grain: 'Customer',
      reportingPeriod,
      inclusionRules: 'All customers with ≥1 support ticket in active reporting window.',
      exclusions: 'Duplicate tickets per customer are not double-counted in customer count.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'teal',
      iconName: 'Users',
    },
    {
      id: 'CSC-KPI-03',
      label: 'Customers Flagged for Return Risk',
      value: flaggedRiskCustomers.size.toLocaleString('en-IN'),
      unitHint: 'Critical + High',
      comparisonHint:
        uniqueCustomersWithTickets.size > 0
          ? `${safePercent(flaggedRiskCustomers.size, uniqueCustomersWithTickets.size).formatted} of supported customers`
          : 'N/A',
      footnote: 'Potential risk signals — separate from actual returns',
      numerator: `${flaggedRiskCustomers.size} distinct customers with Critical or High risk score (≥55)`,
      denominator: `${uniqueCustomersWithTickets.size} customers with support tickets`,
      formula: 'COUNT(DISTINCT customerId WHERE riskCategory IN (Critical, High))',
      grain: 'Customer',
      reportingPeriod,
      inclusionRules: 'Explainable deterministic score ≥55 across fit, colour, content & contact factors.',
      exclusions: 'Insufficient Evidence (unlinked) and Medium/Low risk customers excluded.',
      confidence: 'Medium',
      evidentialClassification: 'modelled',
      tone: 'crimson',
      iconName: 'ShieldAlert',
    },
    {
      id: 'CSC-KPI-04',
      label: 'High-Priority Unresolved Cases',
      value: highPriorityUnresolvedCases.length.toLocaleString('en-IN'),
      unitHint: 'Action Queue',
      comparisonHint: `${cases.filter((c) => c.risk.category === 'Critical').length} Critical · ${cases.filter((c) => c.risk.category === 'High').length} High total`,
      footnote: 'Open, Pending Customer, or Escalated priority cases',
      numerator: `${highPriorityUnresolvedCases.length} unresolved Critical/High/Immediate cases`,
      denominator: `${cases.length} total deduplicated cases`,
      formula: 'COUNT(cases WHERE (risk IN (Critical, High) OR priority = Immediate) AND status NOT IN (Resolved, Closed, Return Facilitated))',
      grain: 'Case (Customer × Order or Unlinked Ticket)',
      reportingPeriod,
      inclusionRules: 'Unresolved cases needing immediate or high-priority CX follow-up.',
      exclusions: 'Resolved, Closed, and already Return-Facilitated cases excluded.',
      confidence: 'High',
      evidentialClassification: 'modelled',
      tone: 'amber',
      iconName: 'Layers',
    },
    {
      id: 'CSC-KPI-05',
      label: 'Customers Contacted',
      value: contactedCustomers.size.toLocaleString('en-IN'),
      unitHint: 'Simulated / Logged',
      comparisonHint:
        uniqueCustomersWithTickets.size > 0
          ? `${safePercent(contactedCustomers.size, uniqueCustomersWithTickets.size).formatted} outreach coverage`
          : 'N/A',
      footnote: 'Synthetic historical resolution + simulated prototype actions',
      numerator: `${contactedCustomers.size} distinct customers with logged outreach/activity`,
      denominator: `${uniqueCustomersWithTickets.size} customers with active support issues`,
      formula: 'COUNT(DISTINCT customerId WHERE workflowStatus != Not Started)',
      grain: 'Customer',
      reportingPeriod,
      inclusionRules: 'Customers with logged synthetic ticket handling or simulated prototype outreach.',
      exclusions: 'No real external email, WhatsApp, SMS, or phone call is sent.',
      confidence: 'Medium',
      evidentialClassification: 'modelled',
      tone: 'indigo',
      iconName: 'Sparkles',
    },
    {
      id: 'CSC-KPI-06',
      label: 'Interventions Accepted',
      value: acceptedInterventionCases.length.toLocaleString('en-IN'),
      unitHint: 'Voluntary Help',
      comparisonHint:
        cases.length > 0
          ? `${safePercent(acceptedInterventionCases.length, cases.length).formatted} of all cases`
          : 'N/A',
      footnote: 'Sizing guidance, colour exchange, or recorded acceptance',
      numerator: `${acceptedInterventionCases.length} cases with accepted voluntary assistance`,
      denominator: `${cases.length} total deduplicated cases`,
      formula: 'COUNT(cases WHERE assistanceAccepted = true OR resolutionType IN (Exchange/Save, Sizing Guidance))',
      grain: 'Intervention / Case',
      reportingPeriod,
      inclusionRules: 'Voluntary customer acceptance of fit/colour/usage assistance or exchange.',
      exclusions: 'Does not include unilateral return approvals or non-responsive tickets.',
      confidence: 'Medium',
      evidentialClassification: 'modelled',
      tone: 'teal',
      iconName: 'Target',
    },
    {
      id: 'CSC-KPI-07',
      label: 'Customer Issues Resolved',
      value: resolvedCases.length.toLocaleString('en-IN'),
      unitHint: 'Case Grain',
      comparisonHint:
        cases.length > 0
          ? `${safePercent(resolvedCases.length, cases.length).formatted} resolution rate`
          : 'N/A',
      footnote: 'Includes resolved guidance, exchanges, and closed cases',
      numerator: `${resolvedCases.length} resolved or closed cases`,
      denominator: `${cases.length} total deduplicated cases`,
      formula: 'COUNT(cases WHERE workflowStatus IN (Resolved, Closed) OR outcome IN (Issue Resolved, Customer Retained))',
      grain: 'Case',
      reportingPeriod,
      inclusionRules: 'Cases marked Resolved/Closed in synthetic tickets or prototype workspace.',
      exclusions: 'Open, Pending Customer, and Escalated cases excluded.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'teal',
      iconName: 'CheckCircle2',
    },
    {
      id: 'CSC-KPI-08',
      label: 'Customer Returns After Intervention',
      value: returnsAfterInterventionCases.length.toLocaleString('en-IN'),
      unitHint: 'Excl. COD RTO',
      comparisonHint: `${cases.filter((c) => c.hasCustomerReturn).length} total cases with customer return`,
      footnote: 'Customer-Initiated Returns only · COD RTO strictly isolated',
      numerator: `${returnsAfterInterventionCases.length} cases with Customer-Initiated Return on/after contact`,
      denominator: `${acceptedInterventionCases.length} cases with accepted/attempted intervention`,
      formula: 'COUNT(cases WHERE customerReturnRecorded AND returnDate >= earliestTicketDate AND interventionLogged)',
      grain: 'Order-Linked Case',
      reportingPeriod,
      inclusionRules: 'Verified Customer-Initiated Returns linked to intervention cases in active window.',
      exclusions: 'Courier RTO orders and unlinked tickets excluded.',
      confidence: 'High',
      evidentialClassification: 'synthetic',
      tone: 'crimson',
      iconName: 'RotateCcw',
    },
    {
      id: 'CSC-KPI-09',
      label: 'Voluntary Return-Prevention Outcomes',
      value: verifiedRetainedAfterInterventionCases.length.toLocaleString('en-IN'),
      unitHint: 'Non-Causal',
      comparisonHint: 'Observed retention after accepted help + resolution',
      footnote: 'NOT causal proof · Never counts uncontacted non-returns',
      numerator: `${verifiedRetainedAfterInterventionCases.length} delivered linked orders retained after accepted & resolved assistance`,
      denominator: `${acceptedInterventionCases.filter((c) => c.orderId !== null && !c.isCodRtoOrder).length} linked delivered accepted-intervention cases`,
      formula: 'COUNT(delivered non-RTO linked cases WHERE assistanceAccepted AND issueResolved AND NOT customerReturned)',
      grain: 'Order-Linked Intervention',
      reportingPeriod,
      inclusionRules: 'Only delivered, order-linked cases where assistance was accepted and resolved with zero return.',
      exclusions: 'Never counts passive non-returners, unlinked tickets, or causal lift claims.',
      confidence: 'Low',
      evidentialClassification: 'modelled',
      tone: 'teal',
      iconName: 'TrendingUp',
    },
    {
      id: 'CSC-KPI-10',
      label: 'Avg. Time to First Response',
      value: avgFirstResponseHours !== null ? `${avgFirstResponseHours}h` : 'N/A',
      unitHint: 'Estimated SLA',
      comparisonHint: `${unlinkedTicketsCount} tickets missing Order ID`,
      footnote: 'Estimated telemetry (v2.1.0 stores date-only ticket timestamps)',
      numerator: `SUM(estimatedFirstResponseHours) across ${cases.length} cases`,
      denominator: `${cases.length} cases in active window`,
      formula: 'MEAN(channel-calibrated prototype response hours across active cases)',
      grain: 'Case',
      reportingPeriod,
      inclusionRules: 'All active cases in window; channel-calibrated deterministic estimate.',
      exclusions: 'Not derived from live Freshdesk/WhatsApp minute-level timestamps.',
      confidence: 'Low',
      evidentialClassification: 'estimated',
      tone: 'neutral',
      iconName: 'Clock',
    },
  ];

  // ============================================================================
  // SECTION 5 — CUSTOMER ISSUE INTELLIGENCE (10-Category Taxonomy)
  // ============================================================================

  // Classify every ticket in slice preserving original raw message
  const ticketClassifications = slice.tickets.map((t) => ({
    ticket: t,
    classification: classifyCustomerMessage(t.issueDescription, t.issueCategory),
  }));

  const byCategory: IssueCategoryMetricRow[] = CANONICAL_ISSUE_TAXONOMY.map((cat) => {
    const matching = ticketClassifications.filter((tc) => tc.classification.category === cat);
    const matchingCases = cases.filter((c) => c.issueClassification.category === cat);
    const uniqueCusts = new Set(matching.map((m) => m.ticket.customerId));
    const linkedCases = matchingCases.filter((c) => c.orderId !== null);
    const unlinked = matching.filter((m) => m.ticket.orderId === null).length;
    const deliveredCases = linkedCases.filter(
      (c) => c.shipmentStatus === 'Delivered' && !c.isCodRtoOrder
    );
    const returnedCases = deliveredCases.filter((c) => c.hasCustomerReturn);

    const avgConf =
      matching.length > 0
        ? Math.round(
            matching.reduce((s, m) => s + m.classification.confidencePct, 0) / matching.length
          )
        : null;
    const avgResHrs =
      matchingCases.length > 0
        ? Number(
            (
              matchingCases.reduce((s, c) => s + c.estimatedFirstResponseHours * 2.4, 0) /
              matchingCases.length
            ).toFixed(1)
          )
        : null;

    const prodCounts = new Map<string, number>();
    for (const m of matching) {
      const pName = m.ticket.productId
        ? indexed.productById.get(m.ticket.productId)?.productName ?? 'Unlinked'
        : 'Unlinked';
      prodCounts.set(pName, (prodCounts.get(pName) ?? 0) + 1);
    }
    const topProduct =
      [...prodCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] ?? '—';

    return {
      category: cat,
      ticketCount: matching.length,
      ticketSharePct:
        slice.tickets.length > 0
          ? Number(((matching.length / slice.tickets.length) * 100).toFixed(1))
          : null,
      uniqueCustomers: uniqueCusts.size,
      linkedOrderCases: linkedCases.length,
      unlinkedTickets: unlinked,
      avgConfidencePct: avgConf,
      avgResolutionHoursEst: avgResHrs,
      customerReturnedCases: returnedCases.length,
      eligibleDeliveredCases: deliveredCases.length,
      issueToReturnConversionRate: safePercent(returnedCases.length, deliveredCases.length),
      topProduct,
      sampleTicketIds: matching.slice(0, 30).map((m) => m.ticket.ticketId),
    };
  });

  // Trends over time
  const trendMap = new Map<string, IssueTrendPoint>();
  for (const tc of ticketClassifications) {
    const b = getBucketInfo(tc.ticket.ticketDate, useWeekly);
    const cur = trendMap.get(b.key) ?? {
      bucketKey: b.key,
      label: b.label,
      totalTickets: 0,
      laptopFit: 0,
      colourMismatch: 0,
      sizeDimensions: 0,
      deliveryFulfilment: 0,
      qualityDefect: 0,
      otherOrUnclassified: 0,
    };
    cur.totalTickets += 1;
    switch (tc.classification.category) {
      case 'Laptop Fit':
        cur.laptopFit += 1;
        break;
      case 'Colour Mismatch':
        cur.colourMismatch += 1;
        break;
      case 'Size & Dimensions':
        cur.sizeDimensions += 1;
        break;
      case 'Delivery / Fulfilment':
        cur.deliveryFulfilment += 1;
        break;
      case 'Quality / Stitching Defect':
        cur.qualityDefect += 1;
        break;
      default:
        cur.otherOrUnclassified += 1;
        break;
    }
    trendMap.set(b.key, cur);
  }
  const trendsOverTime = [...trendMap.values()].sort((a, b) =>
    a.bucketKey.localeCompare(b.bucketKey)
  );

  function buildIssueBreakdown(
    groupKeyFn: (c: CustomerSaveCaseRecord) => { key: string; label: string; sublabel: string }
  ): IssueBreakdownRow[] {
    const map = new Map<
      string,
      {
        label: string;
        sublabel: string;
        totalTickets: number;
        counts: Map<CustomerIssueTaxonomyCategory, number>;
        delivered: number;
        returned: number;
      }
    >();
    for (const c of cases) {
      const g = groupKeyFn(c);
      const entry = map.get(g.key) ?? {
        label: g.label,
        sublabel: g.sublabel,
        totalTickets: 0,
        counts: new Map<CustomerIssueTaxonomyCategory, number>(),
        delivered: 0,
        returned: 0,
      };
      entry.totalTickets += c.ticketCount;
      entry.counts.set(
        c.issueClassification.category,
        (entry.counts.get(c.issueClassification.category) ?? 0) + c.ticketCount
      );
      if (c.orderId && c.shipmentStatus === 'Delivered' && !c.isCodRtoOrder) {
        entry.delivered += 1;
        if (c.hasCustomerReturn) entry.returned += 1;
      }
      map.set(g.key, entry);
    }

    return [...map.entries()]
      .map(([key, e]) => {
        const topIssue =
          ([...e.counts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] as
            | CustomerIssueTaxonomyCategory
            | undefined) ?? 'Unclassified';
        return {
          key,
          label: e.label,
          sublabel: e.sublabel,
          totalTickets: e.totalTickets,
          laptopFit: e.counts.get('Laptop Fit') ?? 0,
          colourMismatch: e.counts.get('Colour Mismatch') ?? 0,
          sizeDimensions: e.counts.get('Size & Dimensions') ?? 0,
          qualityDefect: e.counts.get('Quality / Stitching Defect') ?? 0,
          deliveryFulfilment: e.counts.get('Delivery / Fulfilment') ?? 0,
          returnConversionRate: safePercent(e.returned, e.delivered),
          topIssue,
        };
      })
      .sort((a, b) => b.totalTickets - a.totalTickets);
  }

  const byProductSku = buildIssueBreakdown((c) => ({
    key: c.productId ?? 'UNLINKED',
    label: c.productName,
    sublabel: c.sku !== 'Unlinked' ? `${c.sku} · ${c.officialLaptopSpec}` : 'Order / SKU Unlinked',
  }));

  const byColour = buildIssueBreakdown((c) => ({
    key: c.colour,
    label: c.colour === '—' ? 'Unlinked / Unspecified' : c.colour,
    sublabel: 'Colour variant ticket cohort',
  }));

  const byChannel = buildIssueBreakdown((c) => ({
    key: c.salesChannel,
    label: c.salesChannel,
    sublabel: c.orderId ? 'Order-linked sales channel' : 'No linked order ID',
  }));

  const byCustomerCohort: CustomerSaveCentreView['issueIntelligence']['byCustomerCohort'] = (
    ['First-Time', 'Repeat'] as const
  ).map((cohort) => {
    const cohortCases = cases.filter((c) => c.customerType === cohort);
    const uniqueCusts = new Set(cohortCases.map((c) => c.customerId));
    const totalTkts = cohortCases.reduce((s, c) => s + c.ticketCount, 0);
    const catCounts = new Map<CustomerIssueTaxonomyCategory, number>();
    let delivered = 0;
    let returned = 0;
    for (const c of cohortCases) {
      catCounts.set(
        c.issueClassification.category,
        (catCounts.get(c.issueClassification.category) ?? 0) + c.ticketCount
      );
      if (c.orderId && c.shipmentStatus === 'Delivered' && !c.isCodRtoOrder) {
        delivered += 1;
        if (c.hasCustomerReturn) returned += 1;
      }
    }
    const topIssue =
      ([...catCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] as
        | CustomerIssueTaxonomyCategory
        | undefined) ?? 'Unclassified';
    const avgRes =
      cohortCases.length > 0
        ? Number(
            (
              cohortCases.reduce((s, c) => s + c.estimatedFirstResponseHours * 2.4, 0) /
              cohortCases.length
            ).toFixed(1)
          )
        : null;
    return {
      cohort,
      uniqueCustomers: uniqueCusts.size,
      totalTickets: totalTkts,
      topIssue,
      returnConversionRate: safePercent(returned, delivered),
      avgResolutionHoursEst: avgRes,
    };
  });

  const verbatimAuditSamples = ticketClassifications.slice(0, 40).map((tc) => ({
    ticketId: tc.ticket.ticketId,
    ticketDate: tc.ticket.ticketDate,
    customerName: indexed.customerById.get(tc.ticket.customerId)?.customerName ?? tc.ticket.customerId,
    orderId: tc.ticket.orderId,
    channel: tc.ticket.channel,
    rawMessage: tc.classification.rawMessage,
    structuredCategory: tc.ticket.issueCategory,
    deterministicCategory: tc.classification.category,
    confidencePct: tc.classification.confidencePct,
    confidenceLevel: tc.classification.confidenceLevel,
    matchedKeywords: tc.classification.matchedKeywords,
  }));

  // ============================================================================
  // SECTION 7 — SAVE OUTCOMES & LEARNING (Strict Non-Causality)
  // ============================================================================

  const outcomeDescriptions: Record<
    SaveOutcomeState,
    {
      evidentialLabel: OutcomeStateRow['evidentialLabel'];
      description: string;
    }
  > = {
    'Intervention Attempted': {
      evidentialLabel: 'Observed Outcome',
      description: 'Simulated outreach draft logged; awaiting customer confirmation.',
    },
    'Customer Reached': {
      evidentialLabel: 'Observed Outcome',
      description: 'Customer contacted or ticket is Pending Customer response.',
    },
    'Customer Responded': {
      evidentialLabel: 'Observed Outcome',
      description: 'Customer replied to support guidance; resolution in progress.',
    },
    'Assistance Accepted': {
      evidentialLabel: 'Observed Outcome',
      description: 'Customer voluntarily accepted fit/colour/usage guidance or exchange offer.',
    },
    'Issue Resolved': {
      evidentialLabel: 'Observed Outcome',
      description: 'Support issue resolved (unlinked order, pre-purchase, or courier coordination).',
    },
    'Customer Retained': {
      evidentialLabel: 'Intervention-Associated Retention',
      description:
        'Delivered linked order where voluntary assistance was accepted, issue resolved, and no return recorded (observed association, NOT causal proof).',
    },
    'Customer Returned Product': {
      evidentialLabel: 'Observed Outcome',
      description: 'Customer-Initiated Return recorded for this order (excludes COD RTO).',
    },
    'Customer Requested Return': {
      evidentialLabel: 'Observed Outcome',
      description: 'Customer requested or received return approval without friction.',
    },
    'Case Unresolved': {
      evidentialLabel: 'Observed Outcome',
      description: 'Open or escalated case still requiring support follow-up.',
    },
    'Outcome Unknown': {
      evidentialLabel: 'Insufficient Evidence',
      description: 'Order ID missing or post-contact order outcome cannot be verified.',
    },
  };

  const byOutcomeState: OutcomeStateRow[] = CANONICAL_OUTCOME_STATES.map((state) => {
    const matching = cases.filter((c) => c.outcomeState === state);
    return {
      state,
      caseCount: matching.length,
      sharePct:
        cases.length > 0 ? Number(((matching.length / cases.length) * 100).toFixed(1)) : null,
      evidentialLabel: outcomeDescriptions[state].evidentialLabel,
      description: outcomeDescriptions[state].description,
      sampleCaseIds: matching.slice(0, 25).map((c) => c.caseId),
    };
  });

  // Comparison Cohort:
  // Intervention cohort = delivered linked cases where save intervention (accepted/attempted) occurred
  // Non-intervention comparable cohort = delivered orders in slice WITHOUT any save intervention case
  const deliveredInterventionCases = cases.filter(
    (c) =>
      c.orderId !== null &&
      c.shipmentStatus === 'Delivered' &&
      !c.isCodRtoOrder &&
      (c.outcomeState === 'Customer Retained' ||
        c.outcomeState === 'Assistance Accepted' ||
        c.outcomeState === 'Customer Returned Product' ||
        c.ticketResolutionType === 'Exchange / Save Completed' ||
        c.ticketResolutionType === 'Sizing Guidance Provided')
  );
  const interventionOrderIds = new Set(
    deliveredInterventionCases.map((c) => c.orderId).filter((x): x is string => x !== null)
  );
  const interventionReturnedCount = deliveredInterventionCases.filter(
    (c) => c.hasCustomerReturn
  ).length;

  // Non-intervention delivered orders in active slice
  let nonInterventionDelivered = 0;
  let nonInterventionReturned = 0;
  for (const order of slice.orders) {
    if (order.orderStatus === 'Cancelled') continue;
    const f = indexed.fulfilmentByOrderId.get(order.orderId);
    if (!f || f.shipmentStatus !== 'Delivered') continue;
    if (interventionOrderIds.has(order.orderId)) continue;
    nonInterventionDelivered += 1;
    const orderReturns = (indexed.returnsByOrderId.get(order.orderId) ?? []).filter(
      (r) =>
        r.returnType === 'Customer-Initiated Return' &&
        r.returnInitiatedDate >= startDate &&
        r.returnInitiatedDate <= endDate
    );
    if (orderReturns.length > 0) nonInterventionReturned += 1;
  }

  const interventionAcceptanceRate = safePercent(
    acceptedInterventionCases.length,
    contactedCustomers.size > 0 ? cases.filter((c) => c.workflowStatus !== 'Not Started').length : 0
  );
  const issueResolutionRate = safePercent(resolvedCases.length, cases.length);
  const interventionCohortReturnRate = safePercent(
    interventionReturnedCount,
    deliveredInterventionCases.length
  );
  const nonInterventionCohortReturnRate = safePercent(
    nonInterventionReturned,
    nonInterventionDelivered
  );

  function buildOutcomeBreakdown(
    keyFn: (c: CustomerSaveCaseRecord) => { key: string; label: string }
  ): OutcomeCohortBreakdownRow[] {
    const map = new Map<string, { label: string; list: CustomerSaveCaseRecord[] }>();
    for (const c of cases) {
      const g = keyFn(c);
      const cur = map.get(g.key) ?? { label: g.label, list: [] };
      cur.list.push(c);
      map.set(g.key, cur);
    }
    return [...map.entries()]
      .map(([key, { label, list }]) => {
        const accepted = list.filter(
          (c) =>
            c.workflowStatus === 'Assistance Accepted' ||
            c.outcomeState === 'Assistance Accepted' ||
            c.outcomeState === 'Customer Retained' ||
            c.ticketResolutionType === 'Exchange / Save Completed' ||
            c.ticketResolutionType === 'Sizing Guidance Provided'
        ).length;
        const resolved = list.filter(
          (c) =>
            c.workflowStatus === 'Resolved' ||
            c.workflowStatus === 'Closed' ||
            c.outcomeState === 'Issue Resolved' ||
            c.outcomeState === 'Customer Retained'
        ).length;
        const retained = list.filter((c) => c.outcomeState === 'Customer Retained').length;
        const retAfter = list.filter((c) => c.customerReturnAfterIntervention).length;
        const unresolved = list.filter(
          (c) => c.outcomeState === 'Case Unresolved' || c.outcomeState === 'Outcome Unknown'
        ).length;
        const deliveredLinked = list.filter(
          (c) => c.orderId !== null && c.shipmentStatus === 'Delivered' && !c.isCodRtoOrder
        );
        const returnedDelivered = deliveredLinked.filter((c) => c.hasCustomerReturn).length;
        return {
          key,
          label,
          totalCases: list.length,
          interventionsAccepted: accepted,
          issuesResolved: resolved,
          observedRetained: retained,
          returnedAfterIntervention: retAfter,
          unresolvedOrUnknown: unresolved,
          acceptanceRate: safePercent(accepted, list.length),
          resolutionRate: safePercent(resolved, list.length),
          observedReturnRate: safePercent(returnedDelivered, deliveredLinked.length),
        };
      })
      .sort((a, b) => b.totalCases - a.totalCases);
  }

  const outcomesByIssue = buildOutcomeBreakdown((c) => ({
    key: c.issueClassification.category,
    label: c.issueClassification.category,
  }));
  const outcomesByProduct = buildOutcomeBreakdown((c) => ({
    key: c.productLine,
    label: c.productLine === 'Unlinked' ? 'Unlinked Product' : c.productLine,
  }));
  const outcomesByChannel = buildOutcomeBreakdown((c) => ({
    key: c.salesChannel,
    label: c.salesChannel,
  }));

  const resolutionTimeByTemplate: ResolutionTimeByInterventionRow[] = INTERVENTION_TEMPLATES.map(
    (tpl) => {
      const list = cases.filter((c) => c.selectedTemplateId === tpl.id);
      const accepted = list.filter(
        (c) =>
          c.outcomeState === 'Assistance Accepted' ||
          c.outcomeState === 'Customer Retained' ||
          c.workflowStatus === 'Assistance Accepted'
      ).length;
      const avgFirst =
        list.length > 0
          ? Number(
              (
                list.reduce((s, c) => s + c.estimatedFirstResponseHours, 0) / list.length
              ).toFixed(1)
            )
          : null;
      const avgRes =
        avgFirst !== null ? Number((avgFirst * (tpl.isReturnFacilitation ? 1.8 : 2.6)).toFixed(1)) : null;
      return {
        templateId: tpl.id,
        templateName: `${tpl.code}. ${tpl.name}`,
        caseCount: list.length,
        avgFirstResponseHoursEst: avgFirst,
        avgResolutionHoursEst: avgRes,
        acceptanceRate: safePercent(accepted, list.length),
      };
    }
  );

  return {
    overview: {
      kpis,
      separationSummary: {
        actualCustomerReturnedOrders: bundle.returns.customerReturnOrderCount,
        actualCodRtoOrdersExcluded: bundle.returns.rtoOrderCount,
        potentialReturnRiskCustomers: flaggedRiskCustomers.size,
        activeSupportCases: cases.length,
        completedInterventions: acceptedInterventionCases.length,
        verifiedRetainedOrdersAfterIntervention: verifiedRetainedAfterInterventionCases.length,
        unlinkedOrderTickets: unlinkedTicketsCount,
        duplicateOrderTicketsDeduplicated,
      },
      discoveryContextNotes: [
        {
          id: 'DISC-CSC-01',
          title: 'Generic Return Dropdown vs. Free-Text Support Context',
          transcriptEvidence:
            'Discovery call established >50% of return portal selections are recorded as "Didn\'t like product", whereas Freshdesk comments & calls capture specific laptop-fit, sizing, and colour reasons.',
          prototypeObservation: `${slice.tickets.length} synthetic support tickets in window carry verbatim descriptions parsed by deterministic keyword rules without overwriting original customer text.`,
        },
        {
          id: 'DISC-CSC-02',
          title: 'Missing Order IDs Across Fragmented Support Channels',
          transcriptEvidence:
            'Support notes and calls are tracked across Freshdesk, WhatsApp, Instagram DM, and Google Sheets, frequently missing order IDs.',
          prototypeObservation: `${unlinkedTicketsCount} of ${slice.tickets.length} tickets (${safePercent(unlinkedTicketsCount, slice.tickets.length).formatted}) have null orderId and are kept explicitly unlinked — never guessed or fabricated.`,
        },
        {
          id: 'DISC-CSC-03',
          title: 'Non-Obstructive Pre-Return Experience Principle',
          transcriptEvidence:
            'CX Lead wants to resolve product misunderstandings (15.6" laptop fit, Dusty Rose / Sage Green colour lighting, sizing) proactively without obstructing legitimate customer return rights.',
          prototypeObservation: `${cases.filter((c) => c.risk.isExplicitReturnRequest).length} cases carry explicit return intent and trigger Immediate Service Priority with Template G unconditional return facilitation.`,
        },
      ],
    },
    cases,
    issueIntelligence: {
      byCategory,
      trendsOverTime,
      byProductSku,
      byColour,
      byChannel,
      byCustomerCohort,
      verbatimAuditSamples,
    },
    outcomes: {
      interventionAcceptanceRate,
      issueResolutionRate,
      interventionCohortReturnRate,
      nonInterventionCohortReturnRate,
      selectionBiasDisclosure:
        'Non-Causal Comparison Warning: Intervention cases are self-selected (customers who contacted support with an active complaint), whereas non-intervention delivered orders include satisfied customers who never contacted support. Without random assignment or a controlled A/B experiment, differences between cohorts reflect selection bias and observed association — NEVER causal return-prevention lift.',
      byOutcomeState,
      byIssueCategory: outcomesByIssue,
      byProduct: outcomesByProduct,
      byChannel: outcomesByChannel,
      resolutionTimeByTemplate,
    },
    filterOptions: {
      issueCategories: [...CANONICAL_ISSUE_TAXONOMY],
      riskCategories: ['Critical', 'High', 'Medium', 'Low', 'Insufficient Evidence'],
      workflowStatuses: [
        'Not Started',
        'In Progress',
        'Contact Attempted',
        'Assistance Accepted',
        'Assistance Declined',
        'Resolved',
        'Return Facilitated',
        'Closed',
      ],
      owners: [...SUPPORT_OWNERS],
    },
  };
}

export interface CaseHandoffLink {
  targetModule: ModuleId;
  label: string;
  description: string;
  context: {
    label: string;
    channel?: string;
    productName?: string;
    colour?: string;
    reason?: string;
    campaignId?: string;
    creativeId?: string;
    returnId?: string;
  };
}

/**
 * Pure helper computing contextual cross-module handoff targets for an individual case
 * (Section 8: Return Intelligence, Marketing Profitability, Product & Content Audit,
 * Operations & Reverse Logistics, Executive Overview).
 */
export function buildCaseCrossModuleHandoffs(c: CustomerSaveCaseRecord): CaseHandoffLink[] {
  const links: CaseHandoffLink[] = [];
  const cleanChannel =
    c.orderId && !c.salesChannel.startsWith('Unlinked') ? c.salesChannel : undefined;
  const cleanProduct = c.productLine !== 'Unlinked' ? c.productLine : undefined;
  const cleanColour = c.colour !== '—' ? c.colour : undefined;

  if (
    c.issueClassification.category === 'Laptop Fit' ||
    c.issueClassification.category === 'Colour Mismatch' ||
    c.issueClassification.category === 'Size & Dimensions' ||
    c.hasProductContentDiscrepancy
  ) {
    links.push({
      targetModule: 'product-content-audit',
      label: `Product & Content Audit (${c.productLine !== 'Unlinked' ? c.productLine : 'Catalog'})`,
      description: c.hasProductContentDiscrepancy
        ? `${c.flaggedContentVersions.length} flagged PDP listing(s) — audit specs, dimensions & imagery`
        : 'Inspect official product spec, dimensions & channel content consistency',
      context: {
        label: `CX Case ${c.caseId}: ${c.issueClassification.category} (${c.productName})`,
        channel: cleanChannel,
        productName: cleanProduct,
        colour: cleanColour,
      },
    });
  }

  if (c.hasCustomerReturn || c.issueClassification.category === 'Colour Mismatch' || c.issueClassification.category === 'Laptop Fit') {
    const mappedReason =
      c.issueClassification.category === 'Laptop Fit'
        ? 'Laptop Fit Issue'
        : c.issueClassification.category === 'Colour Mismatch'
          ? 'Colour Mismatch'
          : c.issueClassification.category === 'Size & Dimensions'
            ? 'Size & Dimensions'
            : undefined;
    links.push({
      targetModule: 'return-intelligence',
      label: c.hasCustomerReturn
        ? `Return Intelligence (${c.customerReturnIds[0]})`
        : 'Return Intelligence Cohort',
      description: c.hasCustomerReturn
        ? 'Inspect linked customer return, QC outcome & refund impact'
        : 'Review historical return patterns for this SKU, colour & reason',
      context: {
        label: `CX Case ${c.caseId}: ${c.issueClassification.category}`,
        channel: cleanChannel,
        productName: cleanProduct,
        colour: cleanColour,
        reason: mappedReason,
        returnId: c.customerReturnIds[0],
      },
    });
  }

  if (c.attributedCampaign || c.attributedCreative) {
    links.push({
      targetModule: 'marketing-profitability',
      label: `Marketing Profitability (${c.attributedCreative?.creativeId ?? c.attributedCampaign?.campaignId})`,
      description: c.hasCreativeSpecMismatch
        ? 'Attributed creative carries 16" laptop claim vs 15.6" official spec'
        : 'Inspect originating campaign & creative return association',
      context: {
        label: `CX Case ${c.caseId}: Attributed ${c.attributedCreative?.creativeId ?? c.attributedCampaign?.campaignId}`,
        channel: cleanChannel,
        campaignId: c.attributedCampaign?.campaignId,
        creativeId: c.attributedCreative?.creativeId,
        productName: cleanProduct,
        colour: cleanColour,
      },
    });
  }

  if (
    c.issueClassification.category === 'Delivery / Fulfilment' ||
    c.issueClassification.category === 'Quality / Stitching Defect' ||
    c.isCodRtoOrder
  ) {
    links.push({
      targetModule: 'operations-reverse-logistics',
      label: 'Operations & Reverse Logistics',
      description: c.isCodRtoOrder
        ? 'Inspect Courier RTO shipment & partner performance (non-CX failure)'
        : 'Escalate courier ETA, delivery attempt, or QA inspection record',
      context: {
        label: `CX Case ${c.caseId}: ${c.issueClassification.category}`,
        channel: cleanChannel,
      },
    });
  }

  links.push({
    targetModule: 'executive-overview',
    label: 'Executive Overview',
    description: 'View portfolio margin & return-cost impact in active reporting window',
    context: {
      label: `CX Case ${c.caseId} Portfolio Context`,
      channel: cleanChannel,
    },
  });

  return links;
}

export function getCaseEntityLinks(c: CustomerSaveCaseRecord): {
  entityKey: EntityKey;
  recordId: string;
  label: string;
}[] {
  const links: { entityKey: EntityKey; recordId: string; label: string }[] = [
    { entityKey: 'customers', recordId: c.customerId, label: `Customer ${c.customerId}` },
    { entityKey: 'supportTickets', recordId: c.primaryTicketId, label: `Ticket ${c.primaryTicketId}` },
  ];
  if (c.orderId) {
    links.push({ entityKey: 'orders', recordId: c.orderId, label: `Order ${c.orderId}` });
  }
  if (c.productId) {
    links.push({ entityKey: 'products', recordId: c.productId, label: `SKU ${c.sku}` });
  }
  if (c.attributedCreative) {
    links.push({
      entityKey: 'creatives',
      recordId: c.attributedCreative.creativeId,
      label: `Creative ${c.attributedCreative.creativeId}`,
    });
  }
  if (c.customerReturnIds[0]) {
    links.push({
      entityKey: 'returns',
      recordId: c.customerReturnIds[0],
      label: `Return ${c.customerReturnIds[0]}`,
    });
  }
  return links;
}

export { formatInrCompact, formatInrExact };
