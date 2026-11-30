/**
 * Central normalized entity interfaces for the BRELTZ INTELLIGENCE
 * deterministic synthetic business data engine.
 *
 * All operational records carry `dataProvenance: 'synthetic'` so prototype
 * transactions can never be conflated with live operational feeds or
 * discovery-call transcript facts.
 */

export type DataProvenance = 'synthetic';

export type SalesChannel = 'Website' | 'Amazon' | 'Myntra' | 'Corporate & Pop-Up';

export type PaymentMode = 'Prepaid' | 'COD';

export type CustomerSegment =
  | 'Urban Commuter'
  | 'College & Campus'
  | 'Frequent Traveller'
  | 'Corporate Buyer'
  | 'Value Shopper';

export type CustomerType = 'First-Time' | 'Repeat' | 'No Eligible Purchase';

export type AcquisitionChannel =
  | 'Meta Ads'
  | 'Google Search'
  | 'Instagram Creator'
  | 'Amazon Marketplace'
  | 'Myntra Marketplace'
  | 'Organic / Direct'
  | 'Corporate Outreach';

export type CommunicationPreference = 'WhatsApp' | 'Email' | 'SMS' | 'Opted Out';

export interface Customer {
  customerId: string;
  customerName: string;
  customerSegment: CustomerSegment;
  /** Earliest actual order date in the dataset (across all order statuses). */
  firstOrderDate: string;
  /** Earliest eligible (non-Cancelled, non-RTO) purchase date, or null if none. */
  firstEligibleOrderDate: string | null;
  acquisitionChannel: AcquisitionChannel;
  city: string;
  state: string;
  /**
   * Customer-level lifecycle status as of `lifecycleAsOfDate` derived strictly from
   * `eligiblePurchaseCount` (excluding Cancelled and undelivered RTO orders):
   * - First-Time: exactly 1 eligible purchase
   * - Repeat: 2 or more eligible purchases
   * - No Eligible Purchase: 0 eligible purchases
   */
  customerType: CustomerType;
  totalOrderCount: number;
  eligiblePurchaseCount: number;
  /** Explicitly 0: no unmodelled pre-window purchase history is silently assumed. */
  preWindowPurchaseCount: number;
  lifecycleAsOfDate: string;
  emailConsent: boolean;
  whatsappConsent: boolean;
  smsConsent: boolean;
  communicationPreference: CommunicationPreference;
  dataProvenance: DataProvenance;
}

export type ProductCategory = 'Commuter Bags' | 'Travel Bags' | 'School Bags' | 'Everyday Backpacks';

export type ProductStatus = 'Active' | 'Limited Run' | 'Legacy Version';

export interface Product {
  productId: string;
  productName: string;
  category: ProductCategory;
  productLine: string;
  sku: string;
  variant: string;
  colour: string;
  listPrice: number;
  /** Synthetic unit COGS assumption prepared for future contribution-margin stage. */
  unitCogs: number;
  productVersion: string;
  officialLaptopCompatibility: string;
  productStatus: ProductStatus;
  dataProvenance: DataProvenance;
}

export type OrderStatus =
  | 'Delivered'
  | 'Partially Returned'
  | 'Returned'
  | 'RTO'
  | 'In Transit'
  | 'Cancelled';

export interface Order {
  orderId: string;
  customerId: string;
  orderDate: string;
  channel: SalesChannel;
  paymentMode: PaymentMode;
  orderStatus: OrderStatus;
  grossOrderValue: number;
  discount: number;
  netOrderValue: number;
  shippingFee: number;
  /** Synthetic payment/COD handling fee prepared for future contribution-margin modelling. */
  paymentFee: number;
  city: string;
  state: string;
  campaignId: string | null;
  lineItemCount: number;
  dataProvenance: DataProvenance;
}

export interface OrderLineItem {
  lineItemId: string;
  orderId: string;
  productId: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  lineRevenue: number;
  unitCogs: number;
  dataProvenance: DataProvenance;
}

export type MarketingPlatform =
  | 'Meta Ads'
  | 'Google Ads'
  | 'Amazon Ads'
  | 'Myntra PLA'
  | 'Creator Partnerships';

export type CampaignObjective = 'Conversions' | 'Prospecting' | 'Retargeting' | 'Marketplace Rank' | 'Awareness';

export type CampaignType = 'Performance' | 'Influencer' | 'Brand Search' | 'Marketplace Sponsored' | 'Catalog DPA';

export interface Campaign {
  campaignId: string;
  platform: MarketingPlatform;
  campaignName: string;
  objective: CampaignObjective;
  campaignType: CampaignType;
  spend: number;
  startDate: string;
  endDate: string;
  status: 'Active' | 'Completed' | 'Paused';
  dataProvenance: DataProvenance;
}

export type CreativeFormat = 'Reels / Short Video' | 'Static Carousel' | 'Product Demo Video' | 'Sponsored Listing' | 'UGC Story';

export type CreativeStatus = 'Active' | 'Paused' | 'Flagged for Review' | 'Archived';

export interface Creative {
  creativeId: string;
  campaignId: string;
  creativeName: string;
  creatorName: string;
  creativeFormat: CreativeFormat;
  productId: string;
  promotedColour: string;
  advertisedLaptopClaim: string;
  advertisedProductClaim: string;
  contentVersion: string;
  status: CreativeStatus;
  isDiscoveryInspiredExample: boolean;
  dataProvenance: DataProvenance;
}

export type TouchpointType = 'Paid Click' | 'Creator Link' | 'Marketplace Ad Click' | 'Direct / Unattributed' | 'Assisted Social View';

export type AttributionModel = 'Last Non-Direct Click' | 'Data-Driven Proxy' | 'Platform Reported' | 'Unattributed';

export type AttributionConfidence = 'High' | 'Medium' | 'Low' | 'None';

export type TrackingCoverageStatus =
  | 'Complete'
  | 'Partial UTM'
  | 'Missing UTM'
  | 'Direct / Organic'
  | 'Offline / Corporate'
  | 'Unresolved';

export type AttributionClassification =
  | 'Paid Attributed'
  | 'Assisted Paid'
  | 'Direct'
  | 'Organic'
  | 'Marketplace-Originated'
  | 'Corporate'
  | 'Missing UTM'
  | 'Partial UTM'
  | 'Unknown / Unresolved';

export interface Attribution {
  attributionId: string;
  orderId: string;
  campaignId: string | null;
  creativeId: string | null;
  source: string | null;
  medium: string | null;
  touchpointType: TouchpointType;
  attributionModel: AttributionModel;
  attributionConfidence: AttributionConfidence;
  isAssisted: boolean;
  trackingCoverageStatus: TrackingCoverageStatus;
  attributionClassification: AttributionClassification;
  dataProvenance: DataProvenance;
}

export type FulfilmentPartner =
  | 'Delhivery Surface'
  | 'Blue Dart Express'
  | 'Xpressbees'
  | 'Amazon Easy Ship'
  | 'Myntra Logistics'
  | 'Breltz Direct Dispatch';

export type ShipmentStatus = 'Delivered' | 'RTO' | 'In Transit' | 'Cancelled';

export type RtoStatus = 'None' | 'RTO Initiated' | 'RTO Delivered to Origin';

export interface Fulfilment {
  fulfilmentId: string;
  orderId: string;
  fulfilmentPartner: FulfilmentPartner;
  dispatchDate: string | null;
  deliveryDate: string | null;
  shipmentStatus: ShipmentStatus;
  deliveryAttemptCount: number;
  rtoStatus: RtoStatus;
  rtoDate: string | null;
  reversePickupDate: string | null;
  reverseTransitDays: number | null;
  forwardShippingCost: number;
  dataProvenance: DataProvenance;
}

/**
 * Strictly separates Customer-Initiated Returns from Courier RTO.
 * Never merge these two distinct operational phenomena.
 */
export type ReturnType = 'Customer-Initiated Return' | 'Courier RTO';

export type ReturnReasonCategory =
  | 'Laptop Fit Issue'
  | 'Colour Mismatch'
  | 'Size & Dimensions'
  | 'Product Appearance'
  | 'Quality / Stitching Defect'
  | 'Damaged in Transit'
  | 'Changed Mind / No Longer Needed'
  | 'Courier RTO - Customer Unavailable'
  | 'Courier RTO - Refused at Doorstep'
  | 'Courier RTO - Address Unreachable';

export type ReturnStatus =
  | 'Initiated'
  | 'Reverse In Transit'
  | 'Received at Warehouse'
  | 'Refund Completed'
  | 'RTO Closed at Origin';

export type QcLifecycleStatus =
  | 'QC Completed'
  | 'Awaiting QC'
  | 'In Reverse Transit'
  | 'Awaiting Reverse Pickup'
  | 'QC Not Required'
  | 'Return Cancelled / Not Received';

export interface ReturnRecord {
  returnId: string;
  orderId: string;
  lineItemId: string;
  customerId: string;
  returnType: ReturnType;
  returnInitiatedDate: string;
  /** Physical warehouse receipt date, or null if not yet received. */
  physicalReceiptDate: string | null;
  isPhysicallyReceived: boolean;
  qcRequired: boolean;
  qcLifecycleStatus: QcLifecycleStatus;
  returnReasonCategory: ReturnReasonCategory;
  returnReasonText: string;
  returnStatus: ReturnStatus;
  refundAmount: number;
  returnedQuantity: number;
  returnChannel: SalesChannel;
  dataProvenance: DataProvenance;
}

export type QcGrade = 'Grade A' | 'Grade B' | 'Non-Resellable';

export type ResellableStatus =
  | 'Resellable - Primary Stock'
  | 'Resellable - Refurbished / Outlet'
  | 'Non-Resellable - Write-off';

export type DamageCategory =
  | 'None (Mint Condition)'
  | 'Packaging Damaged Only'
  | 'Minor Scuff / Dust'
  | 'Zipper / Strap Defect'
  | 'Fabric Tear / Stain'
  | 'Transit Water Damage';

export interface QcInspection {
  inspectionId: string;
  returnId: string;
  inspectionDate: string;
  qcGrade: QcGrade;
  condition: string;
  resellableStatus: ResellableStatus;
  damageCategory: DamageCategory;
  recoveryValue: number;
  dataProvenance: DataProvenance;
}

export interface ReverseLogistics {
  reverseLogisticsId: string;
  returnId: string;
  pickupCost: number;
  reverseShippingCost: number;
  processingCost: number;
  totalReverseCost: number;
  inventoryBlockedDays: number;
  dataProvenance: DataProvenance;
}

export type SupportChannel = 'WhatsApp' | 'Email' | 'Instagram DM' | 'Phone' | 'Marketplace Portal';

export type SupportIssueCategory =
  | 'Laptop Fit'
  | 'Product Dimensions'
  | 'Colour Mismatch'
  | 'Product Appearance'
  | 'Product Quality'
  | 'Delivery'
  | 'Refund Status';

export type TicketResolutionStatus = 'Resolved' | 'Open' | 'Pending Customer' | 'Escalated';

export type TicketResolutionType =
  | 'Return Approved'
  | 'Exchange / Save Completed'
  | 'Sizing Guidance Provided'
  | 'Refund Processed'
  | 'Courier Escalation'
  | 'Awaiting Resolution';

export interface SupportTicket {
  ticketId: string;
  customerId: string;
  orderId: string | null;
  productId: string | null;
  ticketDate: string;
  channel: SupportChannel;
  issueCategory: SupportIssueCategory;
  issueDescription: string;
  resolutionStatus: TicketResolutionStatus;
  resolutionType: TicketResolutionType;
  returnIntentDetected: boolean;
  dataProvenance: DataProvenance;
}

export type DimensionsVisibility = 'Clear Spec Table & Diagram' | 'Text Only' | 'Partially Hidden' | 'Missing';

export type ContentStatus = 'Published' | 'Outdated' | 'Needs Audit' | 'Draft';

export type ClaimConsistencyStatus =
  | 'Consistent'
  | 'Claim Mismatch'
  | 'Outdated Listing'
  | 'Incomplete Content';

export interface ProductContentVersion {
  contentVersionId: string;
  productId: string;
  channel: Exclude<SalesChannel, 'Corporate & Pop-Up'>;
  versionDate: string;
  productTitle: string;
  advertisedLaptopCompatibility: string;
  imageSetVersion: string;
  dimensionsVisibility: DimensionsVisibility;
  contentStatus: ContentStatus;
  claimConsistencyStatus: ClaimConsistencyStatus;
  dataProvenance: DataProvenance;
}

export type EntityKey =
  | 'customers'
  | 'orders'
  | 'orderLineItems'
  | 'products'
  | 'campaigns'
  | 'creatives'
  | 'attributions'
  | 'fulfilments'
  | 'returns'
  | 'qcInspections'
  | 'reverseLogistics'
  | 'supportTickets'
  | 'productContentVersions';

export interface EntityRecordMap {
  customers: Customer;
  orders: Order;
  orderLineItems: OrderLineItem;
  products: Product;
  campaigns: Campaign;
  creatives: Creative;
  attributions: Attribution;
  fulfilments: Fulfilment;
  returns: ReturnRecord;
  qcInspections: QcInspection;
  reverseLogistics: ReverseLogistics;
  supportTickets: SupportTicket;
  productContentVersions: ProductContentVersion;
}

export interface DatasetMetadata {
  datasetName: string;
  datasetVersion: string;
  seedVersion: string;
  prngAlgorithm: string;
  generatedAt: string;
  lifecycleAsOfDate: string;
  windowStart: string;
  windowEnd: string;
  provenanceBanner: string;
  status: 'Validated · Synthetic Prototype' | 'Validation Failed';
  entityCount: number;
  totalRecordCount: number;
}

export interface SyntheticDataset {
  metadata: DatasetMetadata;
  customers: Customer[];
  orders: Order[];
  orderLineItems: OrderLineItem[];
  products: Product[];
  campaigns: Campaign[];
  creatives: Creative[];
  attributions: Attribution[];
  fulfilments: Fulfilment[];
  returns: ReturnRecord[];
  qcInspections: QcInspection[];
  reverseLogistics: ReverseLogistics[];
  supportTickets: SupportTicket[];
  productContentVersions: ProductContentVersion[];
}

export type ValidationSeverity = 'error' | 'warning';
export type ValidationStatus = 'passed' | 'warning' | 'failed';

export interface ValidationCheckResult {
  id: string;
  name: string;
  category:
    | 'Primary Key'
    | 'Referential Integrity'
    | 'Temporal Logic'
    | 'Financial Integrity'
    | 'Return / RTO Separation'
    | 'Customer Lifecycle'
    | 'QC Reconciliation'
    | 'Return Grain'
    | 'Attribution Classification'
    | 'Data Completeness'
    | 'Claim Consistency';
  severity: ValidationSeverity;
  status: ValidationStatus;
  recordsChecked: number;
  issueCount: number;
  summary: string;
  sampleIds: string[];
}

export interface MissingFieldStat {
  id: string;
  entity: EntityKey;
  entityLabel: string;
  field: string;
  missingCount: number;
  totalRecords: number;
  percentage: number;
  classification: 'Intentional Business Warning' | 'Content / Claim Warning';
  note: string;
}

export interface CustomerLifecycleAuditSummary {
  totalCustomersAudited: number;
  firstTimeCustomers: number;
  repeatCustomers: number;
  noEligiblePurchaseCustomers: number;
  customersWithPreWindowHistory: number;
  sameDayMultiPurchaseCustomers: number;
  firstOrderDateDiscrepancies: number;
  classificationDiscrepancies: number;
  ordersBeforeFirstOrderDate: number;
  sampleNoEligibleCustomerIds: string[];
  sampleSameDayCustomerIds: string[];
}

export interface QcReconciliationSummary {
  totalReturnRecords: number;
  customerInitiatedReturns: number;
  courierRtos: number;
  physicallyReceived: number;
  awaitingReversePickup: number;
  inReverseTransit: number;
  awaitingQc: number;
  qcCompleted: number;
  qcNotRequired: number;
  returnCancelledOrNotReceived: number;
  unexplainedMissingQc: number;
  isBalanced: boolean;
  sampleAwaitingQcReturnIds: string[];
  sampleInTransitReturnIds: string[];
  sampleAwaitingPickupReturnIds: string[];
}

export interface ReturnGrainReconciliationSummary {
  eligibleDeliveredOrders: number;
  dispatchedCodOrders: number;
  customerInitiatedDistinctOrders: number;
  customerInitiatedLineItems: number;
  customerInitiatedUnits: number;
  customerMultiLineReturnedOrders: number;
  partiallyReturnedOrders: number;
  courierRtoDistinctOrders: number;
  courierRtoLineItems: number;
  courierRtoUnits: number;
  courierMultiLineRtoOrders: number;
  grainIntegrityPassed: boolean;
  sampleMultiLineReturnedOrderIds: string[];
  samplePartiallyReturnedOrderIds: string[];
}

export interface AttributionClassificationBucket {
  classification: AttributionClassification;
  count: number;
  percentage: number;
  sampleAttributionId: string | null;
}

export interface AttributionAuditSummary {
  totalAttributionRecords: number;
  buckets: AttributionClassificationBucket[];
  missingUtmMisclassifiedAsOrganic: number;
  unresolvedMisclassifiedAsOrganic: number;
  sumReconciles: boolean;
}

export interface DataIntegrityAuditReport {
  datasetVersion: string;
  lifecycleAsOfDate: string;
  customerLifecycle: CustomerLifecycleAuditSummary;
  qcReconciliation: QcReconciliationSummary;
  returnGrain: ReturnGrainReconciliationSummary;
  attributionAudit: AttributionAuditSummary;
}

export interface DataQualityReport {
  evaluatedAt: string;
  seedVersion: string;
  datasetVersion: string;
  overallStatus: 'Passed' | 'Passed with Warnings' | 'Failed';
  referentialIntegrityStatus: 'Intact' | 'Broken';
  totalRecordsChecked: number;
  totalChecks: number;
  passedChecks: number;
  failedChecks: number;
  warningChecks: number;
  totalErrorIssues: number;
  totalWarningIssues: number;
  checks: ValidationCheckResult[];
  missingFieldStats: MissingFieldStat[];
  integrityAudit: DataIntegrityAuditReport;
}

export interface ReferenceFact {
  id: string;
  category: 'Revenue & Channel Mix' | 'Marketing & Payments' | 'Returns & RTO' | 'Product & Content' | 'Reverse Logistics';
  metric: string;
  reportedValue: string;
  contextNote: string;
  source: 'Breltz × Hawky.ai Discovery Call';
}

export interface SyntheticAssumption {
  id: string;
  area: string;
  assumption: string;
  rationale: string;
}

export interface UnverifiedHypothesis {
  id: string;
  hypothesis: string;
  relatedModules: string[];
  validationRequired: string;
}

export interface FutureMetricContract {
  id: string;
  metricName: string;
  formulaDefinition: string;
  numeratorSource: string;
  denominatorSource: string;
  guardrails: string;
  stageStatus: 'Schema Prepared · Calculation Deferred to Stage 3';
}

export interface EntityFieldDefinition {
  name: string;
  type: string;
  nullable?: boolean;
  foreignKey?: string;
  description: string;
}

export interface EntityDictionaryEntry {
  key: EntityKey;
  label: string;
  singularLabel: string;
  primaryKey: string;
  foreignKeys: string[];
  domainGroup: 'Core Commerce' | 'Marketing & Attribution' | 'Fulfilment & Returns' | 'Customer & Content';
  description: string;
  fields: EntityFieldDefinition[];
}
