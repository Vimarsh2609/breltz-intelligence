import * as XLSX from 'xlsx';
import type { EntityKey, SyntheticDataset } from '../data/types';
import { computeAiInsightsWorkspaceView } from './aiInsights';
import { METRIC_DEFINITIONS } from './metrics.definitions';
import type { FilteredAnalyticsSlice, IndexedDataset } from './metrics.filters';
import type { AnalyticsBundle } from './metrics.types';
import type { ModuleId } from '../types/platform';

// ============================================================================
// 1. CANONICAL TYPES & ENUMS (STEP 9 — DATA INTEGRATION & DATA OPS)
// ============================================================================

export type ConnectorId =
  | 'CONN-SHOPIFY'
  | 'CONN-META'
  | 'CONN-GOOGLE'
  | 'CONN-AMAZON'
  | 'CONN-MYNTRA'
  | 'CONN-UNICOMMERCE'
  | 'CONN-SHIPROCKET'
  | 'CONN-FRESHDESK'
  | 'CONN-SPREADSHEETS';

export type ConnectorStatus =
  | 'Connected'
  | 'Simulated'
  | 'Awaiting Configuration'
  | 'Import Available'
  | 'Failed'
  | 'Disabled';

export type ConnectorIntegrationType =
  | 'REST API'
  | 'OAuth 2.0'
  | 'CSV/XLSX File Import'
  | 'Manual Spreadsheet Upload'
  | 'Scheduled Batch Import';

export type CanonicalImportEntityId =
  | 'customers'
  | 'orders'
  | 'orderLineItems'
  | 'products'
  | 'productVariants'
  | 'campaigns'
  | 'creatives'
  | 'attributions'
  | 'returns'
  | 'qcInspections'
  | 'reverseLogistics'
  | 'supportTickets'
  | 'refunds'
  | 'inventoryDisposition';

export type TransformationRule =
  | 'date'
  | 'currency'
  | 'string'
  | 'integer'
  | 'percentage'
  | 'boolean'
  | 'identifier';

export type MappingStatus = 'Proposed' | 'Reviewed' | 'Custom Edited' | 'Needs Review';

export type ImportMode = 'append' | 'update' | 'upsert' | 'preview-only';

export type StagingBatchStage =
  | 'Uploaded'
  | 'Parsed'
  | 'Mapped'
  | 'Validated'
  | 'Awaiting Approval'
  | 'Approved'
  | 'Rejected'
  | 'Imported';

export type DataQualityCategory =
  | 'Completeness'
  | 'Uniqueness'
  | 'Referential Integrity'
  | 'Validity'
  | 'Consistency';

export type DataQualitySeverity =
  | 'Critical'
  | 'Warning'
  | 'Intentional Synthetic Scenario'
  | 'Passed';

export type SyncJobStatus =
  | 'Queued'
  | 'Running'
  | 'Completed'
  | 'Completed with Warnings'
  | 'Failed'
  | 'Cancelled';

export type GovernanceRole =
  | 'CEO'
  | 'Growth & Marketing'
  | 'Operations'
  | 'Customer Experience'
  | 'Data Administrator';

export type GovernancePermissionKey =
  | 'view_source_data'
  | 'upload_files'
  | 'modify_mappings'
  | 'approve_imports'
  | 'view_customer_records'
  | 'view_financial_assumptions'
  | 'manage_connectors';

export type AuditEventCategory =
  | 'File Import'
  | 'Field Mapping Change'
  | 'Import Approval'
  | 'Data-Quality Override'
  | 'Connector Config Change'
  | 'Simulated Sync Job'
  | 'User Annotation';

export interface CanonicalEntityFieldSpec {
  field: string;
  label: string;
  type: TransformationRule;
  required: boolean;
  isPrimaryKey?: boolean;
  foreignKeyEntity?: EntityKey;
  allowNegative?: boolean;
  description: string;
}

export interface CanonicalEntitySpec {
  id: CanonicalImportEntityId;
  label: string;
  backingEntityKey: EntityKey;
  primaryKey: string;
  description: string;
  fields: CanonicalEntityFieldSpec[];
}

export interface SourceConnectorRecord {
  connectorId: ConnectorId;
  sourceName: string;
  provider: string;
  businessFunction: string;
  integrationType: ConnectorIntegrationType;
  authenticationStatus: string;
  entitiesAvailable: CanonicalImportEntityId[];
  importFrequency: string;
  lastSync: string;
  lastSuccessfulImport: string;
  syncOwner: string;
  permissionsSummary: string;
  status: ConnectorStatus;
  recordCount: number;
  failedRecordCount: number;
  dataQualityStatus: 'Healthy' | 'Warnings Active' | 'Pending Import' | 'Attention Required';
  configurationStatus: 'Simulated Baseline Active' | 'Awaiting Credentials (Simulated)' | 'File Upload Ready' | 'Disabled';
  endpointOrFormatNote: string;
  isSimulated: true;
  configSummary: {
    scheduleCronLabel: string;
    fileFormatSupport: string;
    batchSizeLimit: number;
    sandboxModeLabel: string;
  };
}

export interface FieldMappingRule {
  mappingId: string;
  connectorId: ConnectorId;
  sourceName: string;
  entityId: CanonicalImportEntityId;
  sourceField: string;
  sourceType: string;
  canonicalField: string;
  canonicalType: TransformationRule;
  required: boolean;
  transformationRule: string;
  validationRule: string;
  mappingStatus: MappingStatus;
  isProposedIllustrative: boolean;
}

export interface ParsedImportFile {
  fileName: string;
  fileFormat: 'csv' | 'xlsx';
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rows: Record<string, string>[];
  rowCount: number;
  parseWarnings: string[];
}

export interface ColumnProfile {
  columnName: string;
  detectedType: TransformationRule;
  nonEmptyCount: number;
  missingCount: number;
  uniqueCount: number;
  sampleValues: string[];
}

export interface ImportRowIssue {
  code:
    | 'MISSING_REQUIRED_FIELD'
    | 'INVALID_DATE'
    | 'INVALID_CURRENCY'
    | 'INVALID_INTEGER'
    | 'NEGATIVE_OR_IMPOSSIBLE_QTY'
    | 'INVALID_BOOLEAN'
    | 'INVALID_PERCENTAGE'
    | 'DUPLICATE_PK_IN_FILE'
    | 'DUPLICATE_PK_IN_BASELINE'
    | 'UNMATCHED_PK_FOR_UPDATE'
    | 'UNMATCHED_FOREIGN_KEY'
    | 'MISSING_ORDER_ID_WARNING'
    | 'OVERWRITE_CONFIRMATION_REQUIRED';
  severity: 'error' | 'warning';
  field: string;
  message: string;
}

export interface ValidatedImportRow {
  rowIndex: number; // 1-based data row index
  primaryKeyValue: string | null;
  raw: Record<string, string>;
  transformed: Record<string, unknown>;
  status: 'accepted' | 'rejected';
  operation: 'insert' | 'update' | 'preview' | 'rejected';
  issues: ImportRowIssue[];
}

export interface MetricImpactPreviewItem {
  metricLabel: string;
  beforeValue: string;
  afterPreviewValue: string;
  deltaSummary: string;
  impactNote: string;
  beforeNumerator?: string;
  beforeDenominator?: string;
  afterNumerator?: string;
  afterDenominator?: string;
  calculationGrain?: string;
  exclusions?: string;
  dataSourceVersion?: string;
}

export interface ImportValidationPreview {
  sourceId: ConnectorId;
  entityId: CanonicalImportEntityId;
  importMode: ImportMode;
  totalRows: number;
  acceptedRows: ValidatedImportRow[];
  rejectedRows: ValidatedImportRow[];
  warningRowCount: number;
  missingRequiredCount: number;
  duplicateInFileCount: number;
  duplicateBaselineCount: number;
  matchedExistingCount: number;
  unmatchedFkCount: number;
  missingOrderIdCount: number;
  invalidDateCount: number;
  invalidCurrencyCount: number;
  invalidQuantityCount: number;
  requiresOverwriteConfirmation: boolean;
  overwriteConfirmed: boolean;
  schemaValidationPassed: boolean;
  primaryKeyValidationPassed: boolean;
  referentialIntegrityPassed: boolean;
  canStageForApproval: boolean;
  blockingReasons: string[];
  metricImpactPreview: MetricImpactPreviewItem[];
}

export interface StagingBatch {
  batchId: string;
  createdAt: string;
  updatedAt: string;
  sourceId: ConnectorId;
  sourceName: string;
  entityId: CanonicalImportEntityId;
  entityLabel: string;
  fileName: string;
  fileFormat: 'csv' | 'xlsx';
  importMode: ImportMode;
  stage: StagingBatchStage;
  stageHistory: { stage: StagingBatchStage; timestamp: string; actor: string; note: string }[];
  validation: ImportValidationPreview;
  approvalNote?: string;
  rejectionReason?: string;
  approvedBy?: string;
  isStagingIsolated: true;
}

export interface DataQualityRuleResult {
  ruleId: string;
  ruleName: string;
  category: DataQualityCategory;
  entityKey: EntityKey;
  entityLabel: string;
  affectedRecords: number;
  denominator: number;
  percentage: number;
  severity: DataQualitySeverity;
  isIntentionalSyntheticScenario: boolean;
  intentionalScenarioExplanation?: string;
  exampleRecordIds: string[];
  recommendedResolution: string;
  governanceMetricRef: string;
  overrideNote?: string;
}

export interface IntegrationHealthBreakdown {
  overallScore: number;
  formulaDescription: string;
  components: {
    category: DataQualityCategory;
    weightPct: number;
    score: number;
    weightedContribution: number;
    note: string;
  }[];
  businessPerformanceSeparationNote: string;
}

export interface SyncJobErrorLog {
  timestamp: string;
  level: 'WARN' | 'ERROR';
  code: string;
  recordRef: string;
  message: string;
}

export interface SyncJobRecord {
  jobId: string;
  connectorId: ConnectorId;
  connectorName: string;
  importType: string;
  entityId: CanonicalImportEntityId;
  startTime: string;
  endTime: string | null;
  durationSec: number;
  recordsProcessed: number;
  recordsAccepted: number;
  recordsRejected: number;
  warningCount: number;
  errorCount: number;
  status: SyncJobStatus;
  isSimulated: true;
  triggeredBy: string;
  errorLogs: SyncJobErrorLog[];
  rejectedSamples: { rowNumber: number; recordId: string; reason: string; rawSnippet: string }[];
  retriedFromJobId?: string;
}

export interface LineageHop {
  stepNumber: number;
  stageLabel:
    | 'Source System'
    | 'Imported File / API Dataset'
    | 'Staging Record'
    | 'Canonical Entity'
    | 'Analytics Metric'
    | 'Dashboard'
    | 'Insight'
    | 'Recommendation';
  title: string;
  detail: string;
  referenceId: string;
  clickableEntityKey?: EntityKey;
  clickableRecordId?: string;
  targetModule?: ModuleId;
}

export interface MetricLineageRecord {
  lineageId: string;
  metricId: string;
  metricName: string;
  currentWindowValue: string;
  numeratorDenominator: string;
  sourceSystem: string;
  sourceEntity: string;
  sourceEntityKey: EntityKey;
  sampleSourceRecordIds: string[];
  transformation: string;
  appliedFilters: string;
  metricFormula: string;
  consumingModule: ModuleId;
  consumingModuleLabel: string;
  relevantInsightId: string;
  relevantInsightTitle: string;
  relevantRecommendationId: string;
  relevantRecommendationTitle: string;
  hops: LineageHop[];
}

export interface AuditTrailEntry {
  auditId: string;
  timestamp: string;
  category: AuditEventCategory;
  actorRole: GovernanceRole;
  actorDisplay: string;
  actionSummary: string;
  targetRef: string;
  details: string;
  isSimulatedEvent: true;
}

export interface GovernancePermissionMeta {
  key: GovernancePermissionKey;
  label: string;
  description: string;
}

export type RolePermissionMatrix = Record<GovernanceRole, Record<GovernancePermissionKey, boolean>>;

export interface CommandCentreSummary {
  totalRegisteredSources: number;
  connectedSources: number;
  simulatedSources: number;
  sourcesRequiringConfig: number;
  lastSuccessfulImport: string;
  recordsIngested: number;
  stagingApprovedRecords: number;
  recordsRejected: number;
  recordsAwaitingValidation: number;
  dataQualityWarnings: number;
  missingOrderIds: number;
  missingUtmRecords: number;
  duplicateRecords: number;
  unmatchedForeignKeys: number;
  integrationHealth: IntegrationHealthBreakdown;
}

export interface DataIntegrationsWorkspaceView {
  reportingWindow: { startDate: string; endDate: string; label: string };
  datasetVersion: string;
  seedVersion: string;
  commandCentre: CommandCentreSummary;
  connectors: SourceConnectorRecord[];
  qualityRules: DataQualityRuleResult[];
  lineages: MetricLineageRecord[];
}

// ============================================================================
// 2. CANONICAL ENTITY REGISTRY (ALL 14 REQUIRED ENTITIES)
// ============================================================================

export const CANONICAL_ENTITY_SPECS: readonly CanonicalEntitySpec[] = [
  {
    id: 'customers',
    label: 'Customers',
    backingEntityKey: 'customers',
    primaryKey: 'customerId',
    description: 'Master customer directory across Website, Amazon, Myntra, and Corporate channels.',
    fields: [
      { field: 'customerId', label: 'Customer ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical customer identifier (e.g. CUST-0001).' },
      { field: 'customerName', label: 'Customer Name', type: 'string', required: true, description: 'Full customer display name.' },
      { field: 'city', label: 'City', type: 'string', required: true, description: 'Delivery city.' },
      { field: 'state', label: 'State', type: 'string', required: false, description: 'Delivery state.' },
      { field: 'firstOrderDate', label: 'First Order Date', type: 'date', required: true, description: 'Earliest observed order date (YYYY-MM-DD).' },
      { field: 'whatsappConsent', label: 'WhatsApp Consent', type: 'boolean', required: false, description: 'Opt-in status for WhatsApp support outreach.' },
    ],
  },
  {
    id: 'orders',
    label: 'Orders',
    backingEntityKey: 'orders',
    primaryKey: 'orderId',
    description: 'Order headers from Shopify, Amazon Seller Central, Myntra, and Corporate channels.',
    fields: [
      { field: 'orderId', label: 'Order ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical order primary key (e.g. ORD-05001).' },
      { field: 'customerId', label: 'Customer ID', type: 'identifier', required: true, foreignKeyEntity: 'customers', description: 'Foreign key to Customers.customerId.' },
      { field: 'orderDate', label: 'Order Date', type: 'date', required: true, description: 'Order placement date (YYYY-MM-DD).' },
      { field: 'channel', label: 'Sales Channel', type: 'string', required: true, description: 'Website, Amazon, Myntra, or Corporate & Pop-Up.' },
      { field: 'paymentMode', label: 'Payment Mode', type: 'string', required: true, description: 'Prepaid or COD.' },
      { field: 'netOrderValue', label: 'Net Order Value (INR)', type: 'currency', required: true, allowNegative: false, description: 'Order net revenue after discounts.' },
      { field: 'lineItemCount', label: 'Line Item Count', type: 'integer', required: false, allowNegative: false, description: 'Positive integer count of line items.' },
    ],
  },
  {
    id: 'orderLineItems',
    label: 'Order Lines',
    backingEntityKey: 'orderLineItems',
    primaryKey: 'lineItemId',
    description: 'SKU-level order line items connecting Orders to Products.',
    fields: [
      { field: 'lineItemId', label: 'Line Item ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical line item key.' },
      { field: 'orderId', label: 'Order ID', type: 'identifier', required: true, foreignKeyEntity: 'orders', description: 'Foreign key to Orders.orderId.' },
      { field: 'productId', label: 'Product ID', type: 'identifier', required: true, foreignKeyEntity: 'products', description: 'Foreign key to Products.productId.' },
      { field: 'quantity', label: 'Quantity', type: 'integer', required: true, allowNegative: false, description: 'Positive units ordered (> 0).' },
      { field: 'unitPrice', label: 'Unit Price (INR)', type: 'currency', required: true, allowNegative: false, description: 'Selling price per unit.' },
      { field: 'lineRevenue', label: 'Line Revenue (INR)', type: 'currency', required: true, allowNegative: false, description: 'Net revenue for line item.' },
    ],
  },
  {
    id: 'products',
    label: 'Products',
    backingEntityKey: 'products',
    primaryKey: 'productId',
    description: 'Master product catalog with official laptop compatibility and unit COGS.',
    fields: [
      { field: 'productId', label: 'Product ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical product ID.' },
      { field: 'productName', label: 'Product Name', type: 'string', required: true, description: 'Product title.' },
      { field: 'sku', label: 'SKU Code', type: 'identifier', required: true, description: 'Unique SKU identifier.' },
      { field: 'colour', label: 'Colour', type: 'string', required: true, description: 'Official colourway.' },
      { field: 'listPrice', label: 'List Price (INR)', type: 'currency', required: true, allowNegative: false, description: 'MRP / list price.' },
      { field: 'unitCogs', label: 'Unit COGS (INR)', type: 'currency', required: true, allowNegative: false, description: 'Unit landed COGS.' },
    ],
  },
  {
    id: 'productVariants',
    label: 'Product Variants',
    backingEntityKey: 'products',
    primaryKey: 'variantSku',
    description: 'Channel variant/SKU listings (colour, version, compatibility) mapped to master Products.',
    fields: [
      { field: 'variantSku', label: 'Variant SKU', type: 'identifier', required: true, isPrimaryKey: true, description: 'Variant SKU identifier.' },
      { field: 'productId', label: 'Master Product ID', type: 'identifier', required: true, foreignKeyEntity: 'products', description: 'Foreign key to Products.productId.' },
      { field: 'colour', label: 'Variant Colour', type: 'string', required: true, description: 'Listed colour name.' },
      { field: 'officialLaptopCompatibility', label: 'Laptop Compatibility', type: 'string', required: true, description: 'Official laptop fit specification.' },
      { field: 'listPrice', label: 'Variant List Price (INR)', type: 'currency', required: true, allowNegative: false, description: 'Channel list price.' },
    ],
  },
  {
    id: 'campaigns',
    label: 'Campaigns',
    backingEntityKey: 'campaigns',
    primaryKey: 'campaignId',
    description: 'Paid acquisition campaigns across Meta Ads, Google Ads, Amazon Ads, and Myntra PLA.',
    fields: [
      { field: 'campaignId', label: 'Campaign ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical campaign identifier.' },
      { field: 'platform', label: 'Platform', type: 'string', required: true, description: 'Ad platform name.' },
      { field: 'campaignName', label: 'Campaign Name', type: 'string', required: true, description: 'Human-readable campaign label.' },
      { field: 'spend', label: 'Campaign Spend (INR)', type: 'currency', required: true, allowNegative: false, description: 'Raw platform spend.' },
      { field: 'startDate', label: 'Start Date', type: 'date', required: true, description: 'Campaign start date.' },
      { field: 'endDate', label: 'End Date', type: 'date', required: true, description: 'Campaign end date.' },
    ],
  },
  {
    id: 'creatives',
    label: 'Creatives',
    backingEntityKey: 'creatives',
    primaryKey: 'creativeId',
    description: 'Ad creatives and creator assets with advertised laptop & colour claims.',
    fields: [
      { field: 'creativeId', label: 'Creative ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical creative identifier.' },
      { field: 'campaignId', label: 'Campaign ID', type: 'identifier', required: true, foreignKeyEntity: 'campaigns', description: 'Foreign key to Campaigns.campaignId.' },
      { field: 'productId', label: 'Product ID', type: 'identifier', required: true, foreignKeyEntity: 'products', description: 'Foreign key to Products.productId.' },
      { field: 'creativeName', label: 'Creative Name', type: 'string', required: true, description: 'Creative asset title.' },
      { field: 'advertisedLaptopClaim', label: 'Advertised Laptop Claim', type: 'string', required: true, description: 'Laptop size claim stated in ad copy.' },
    ],
  },
  {
    id: 'attributions',
    label: 'Attribution',
    backingEntityKey: 'attributions',
    primaryKey: 'attributionId',
    description: 'Order-level UTM and marketing attribution linkage (keeps Missing UTM separate from Organic).',
    fields: [
      { field: 'attributionId', label: 'Attribution ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical attribution key.' },
      { field: 'orderId', label: 'Order ID', type: 'identifier', required: true, foreignKeyEntity: 'orders', description: 'Foreign key to Orders.orderId.' },
      { field: 'campaignId', label: 'Campaign ID', type: 'identifier', required: false, foreignKeyEntity: 'campaigns', description: 'Optional FK to Campaigns.campaignId.' },
      { field: 'source', label: 'UTM Source', type: 'string', required: false, description: 'Captured utm_source (nullable when missing).' },
      { field: 'medium', label: 'UTM Medium', type: 'string', required: false, description: 'Captured utm_medium.' },
      { field: 'attributionClassification', label: 'Attribution Class', type: 'string', required: true, description: 'Explicit governed classification.' },
    ],
  },
  {
    id: 'returns',
    label: 'Returns',
    backingEntityKey: 'returns',
    primaryKey: 'returnId',
    description: 'Customer-Initiated Returns and Courier RTO events (strictly separated by returnType).',
    fields: [
      { field: 'returnId', label: 'Return ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical return record key.' },
      { field: 'orderId', label: 'Order ID', type: 'identifier', required: true, foreignKeyEntity: 'orders', description: 'Foreign key to Orders.orderId.' },
      { field: 'lineItemId', label: 'Line Item ID', type: 'identifier', required: true, foreignKeyEntity: 'orderLineItems', description: 'Foreign key to OrderLines.lineItemId.' },
      { field: 'customerId', label: 'Customer ID', type: 'identifier', required: true, foreignKeyEntity: 'customers', description: 'Foreign key to Customers.customerId.' },
      { field: 'returnType', label: 'Return Type', type: 'string', required: true, description: 'Customer-Initiated Return or Courier RTO.' },
      { field: 'returnInitiatedDate', label: 'Initiated Date', type: 'date', required: true, description: 'Return initiation date.' },
      { field: 'returnReasonCategory', label: 'Reason Category', type: 'string', required: true, description: 'Governed return reason taxonomy.' },
      { field: 'returnedQuantity', label: 'Returned Qty', type: 'integer', required: true, allowNegative: false, description: 'Positive integer quantity returned.' },
      { field: 'refundAmount', label: 'Refund Amount (INR)', type: 'currency', required: true, allowNegative: false, description: 'Refund value in INR.' },
    ],
  },
  {
    id: 'qcInspections',
    label: 'QC Inspections',
    backingEntityKey: 'qcInspections',
    primaryKey: 'inspectionId',
    description: 'Warehouse dock quality inspection results (Grade A, Grade B, Non-Resellable).',
    fields: [
      { field: 'inspectionId', label: 'Inspection ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical inspection key.' },
      { field: 'returnId', label: 'Return ID', type: 'identifier', required: true, foreignKeyEntity: 'returns', description: 'Foreign key to Returns.returnId.' },
      { field: 'inspectionDate', label: 'Inspection Date', type: 'date', required: true, description: 'Date inspected at warehouse dock.' },
      { field: 'qcGrade', label: 'QC Grade', type: 'string', required: true, description: 'Grade A, Grade B, or Non-Resellable.' },
      { field: 'resellableStatus', label: 'Resellable Status', type: 'string', required: true, description: 'Inventory disposition path.' },
      { field: 'recoveryValue', label: 'Est. Recovery Value (INR)', type: 'currency', required: true, allowNegative: false, description: 'Memo estimated resale recovery value.' },
    ],
  },
  {
    id: 'reverseLogistics',
    label: 'Reverse Logistics',
    backingEntityKey: 'reverseLogistics',
    primaryKey: 'reverseLogisticsId',
    description: 'Reverse courier pickups, transit duration, and reverse shipping cost ledger.',
    fields: [
      { field: 'reverseLogisticsId', label: 'Reverse Logistics ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical reverse shipment key.' },
      { field: 'returnId', label: 'Return ID', type: 'identifier', required: true, foreignKeyEntity: 'returns', description: 'Foreign key to Returns.returnId.' },
      { field: 'pickupCost', label: 'Pickup Cost (INR)', type: 'currency', required: true, allowNegative: false, description: 'Courier pickup fee.' },
      { field: 'reverseShippingCost', label: 'Reverse Shipping (INR)', type: 'currency', required: true, allowNegative: false, description: 'Reverse transit freight cost.' },
      { field: 'totalReverseCost', label: 'Total Reverse Cost (INR)', type: 'currency', required: true, allowNegative: false, description: 'Combined reverse logistics expense.' },
      { field: 'inventoryBlockedDays', label: 'Inventory Blocked Days', type: 'integer', required: true, allowNegative: false, description: 'Days stock remained blocked in transit/QC.' },
    ],
  },
  {
    id: 'supportTickets',
    label: 'Support Tickets',
    backingEntityKey: 'supportTickets',
    primaryKey: 'ticketId',
    description: 'Freshdesk & CX support tickets with free-text comments and optional Order ID linkage.',
    fields: [
      { field: 'ticketId', label: 'Ticket ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Canonical ticket primary key.' },
      { field: 'customerId', label: 'Customer ID', type: 'identifier', required: true, foreignKeyEntity: 'customers', description: 'Foreign key to Customers.customerId.' },
      { field: 'orderId', label: 'Order ID (Optional)', type: 'identifier', required: false, foreignKeyEntity: 'orders', description: 'Optional FK to Orders.orderId (missing triggers warning, not hard block).' },
      { field: 'ticketDate', label: 'Ticket Date', type: 'date', required: true, description: 'Date ticket was raised.' },
      { field: 'issueCategory', label: 'Issue Category', type: 'string', required: true, description: 'Structured support category.' },
      { field: 'issueDescription', label: 'Raw Support Message', type: 'string', required: true, description: 'Free-text customer comment.' },
      { field: 'returnIntentDetected', label: 'Return Intent Flag', type: 'boolean', required: false, description: 'Whether pre-return intent is present.' },
    ],
  },
  {
    id: 'refunds',
    label: 'Refunds',
    backingEntityKey: 'returns',
    primaryKey: 'refundId',
    description: 'Refund settlement disbursements reconciled back to Returns and Orders.',
    fields: [
      { field: 'refundId', label: 'Refund ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Refund settlement identifier.' },
      { field: 'returnId', label: 'Return ID', type: 'identifier', required: true, foreignKeyEntity: 'returns', description: 'Foreign key to Returns.returnId.' },
      { field: 'orderId', label: 'Order ID', type: 'identifier', required: true, foreignKeyEntity: 'orders', description: 'Foreign key to Orders.orderId.' },
      { field: 'refundDate', label: 'Refund Date', type: 'date', required: true, description: 'Refund settlement date.' },
      { field: 'refundAmount', label: 'Refund Amount (INR)', type: 'currency', required: true, allowNegative: false, description: 'Disbursed refund amount.' },
      { field: 'refundMode', label: 'Refund Mode', type: 'string', required: true, description: 'Original source / Bank transfer / Store credit.' },
    ],
  },
  {
    id: 'inventoryDisposition',
    label: 'Inventory Disposition',
    backingEntityKey: 'qcInspections',
    primaryKey: 'dispositionId',
    description: 'Post-QC warehouse disposition actions (Primary Restock, Seconds Outlet, Write-off).',
    fields: [
      { field: 'dispositionId', label: 'Disposition ID', type: 'identifier', required: true, isPrimaryKey: true, description: 'Disposition batch identifier.' },
      { field: 'inspectionId', label: 'Inspection ID', type: 'identifier', required: true, foreignKeyEntity: 'qcInspections', description: 'Foreign key to QcInspections.inspectionId.' },
      { field: 'productId', label: 'Product ID', type: 'identifier', required: true, foreignKeyEntity: 'products', description: 'Foreign key to Products.productId.' },
      { field: 'dispositionDate', label: 'Disposition Date', type: 'date', required: true, description: 'Date inventory was restocked or liquidated.' },
      { field: 'dispositionChannel', label: 'Disposition Path', type: 'string', required: true, description: 'Primary Stock, Seconds Sale (40% off), or Write-off.' },
      { field: 'units', label: 'Units', type: 'integer', required: true, allowNegative: false, description: 'Positive integer units dispositioned.' },
    ],
  },
];

export function getCanonicalEntitySpec(entityId: CanonicalImportEntityId): CanonicalEntitySpec {
  const found = CANONICAL_ENTITY_SPECS.find((spec) => spec.id === entityId);
  if (!found) {
    throw new Error(`Unknown canonical entity: ${entityId}`);
  }
  return found;
}

// ============================================================================
// 3. GOVERNANCE ROLES & CONCEPTUAL PERMISSIONS (SECTION 11)
// ============================================================================

export const GOVERNANCE_PERMISSIONS: readonly GovernancePermissionMeta[] = [
  { key: 'view_source_data', label: 'View source data', description: 'Inspect connector health, raw previews, and baseline records.' },
  { key: 'upload_files', label: 'Upload files', description: 'Upload CSV/XLSX datasets into the isolated staging studio.' },
  { key: 'modify_mappings', label: 'Modify mappings', description: 'Edit proposed source-to-canonical field mappings and rules.' },
  { key: 'approve_imports', label: 'Approve imports', description: 'Approve validated staging batches after metric-impact preview.' },
  { key: 'view_customer_records', label: 'View customer records', description: 'Access customer identifiers and support ticket records.' },
  { key: 'view_financial_assumptions', label: 'View financial assumptions', description: 'Inspect COGS, FIN-ASSUMP rules, and contribution impact previews.' },
  { key: 'manage_connectors', label: 'Manage connectors', description: 'Edit simulated connector schedules, states, and run test checks.' },
];

export const DEFAULT_ROLE_PERMISSION_MATRIX: RolePermissionMatrix = {
  CEO: {
    view_source_data: true,
    upload_files: false,
    modify_mappings: false,
    approve_imports: true,
    view_customer_records: true,
    view_financial_assumptions: true,
    manage_connectors: false,
  },
  'Growth & Marketing': {
    view_source_data: true,
    upload_files: true,
    modify_mappings: false,
    approve_imports: false,
    view_customer_records: false,
    view_financial_assumptions: true,
    manage_connectors: false,
  },
  Operations: {
    view_source_data: true,
    upload_files: true,
    modify_mappings: true,
    approve_imports: false,
    view_customer_records: true,
    view_financial_assumptions: true,
    manage_connectors: false,
  },
  'Customer Experience': {
    view_source_data: true,
    upload_files: true,
    modify_mappings: false,
    approve_imports: false,
    view_customer_records: true,
    view_financial_assumptions: false,
    manage_connectors: false,
  },
  'Data Administrator': {
    view_source_data: true,
    upload_files: true,
    modify_mappings: true,
    approve_imports: true,
    view_customer_records: true,
    view_financial_assumptions: true,
    manage_connectors: true,
  },
};

export function hasRolePermission(
  matrix: RolePermissionMatrix,
  role: GovernanceRole,
  permission: GovernancePermissionKey
): boolean {
  return Boolean(matrix[role]?.[permission]);
}

// ============================================================================
// 4. SOURCE CONNECTOR REGISTRY (SECTION 3 & 4 — ZERO FAKE LIVE CONNECTIONS)
// ============================================================================

export function buildInitialConnectors(indexed: IndexedDataset): SourceConnectorRecord[] {
  const ds = indexed.dataset;
  const shopifyOrders = ds.orders.filter((o) => o.channel === 'Website').length;
  const amazonOrders = ds.orders.filter((o) => o.channel === 'Amazon').length;
  const myntraOrders = ds.orders.filter((o) => o.channel === 'Myntra').length;
  const metaCampaignsAndCreatives =
    ds.campaigns.filter((c) => c.platform === 'Meta Ads').length +
    ds.creatives.filter((cr) => {
      const cmp = indexed.campaignById.get(cr.campaignId);
      return cmp?.platform === 'Meta Ads';
    }).length;
  const googleCampaigns = ds.campaigns.filter((c) => c.platform === 'Google Ads').length;
  const shiprocketFulfilments = ds.fulfilments.filter(
    (f) => f.fulfilmentPartner === 'Delhivery Surface' || f.fulfilmentPartner === 'Blue Dart Express' || f.fulfilmentPartner === 'Xpressbees'
  ).length;

  return [
    {
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      provider: 'Shopify Commerce (Simulated)',
      businessFunction: 'Website Orders, Customers, Line Items & Returns App',
      integrationType: 'OAuth 2.0',
      authenticationStatus: 'Simulated — No Live OAuth Token',
      entitiesAvailable: ['customers', 'orders', 'orderLineItems', 'products', 'attributions', 'returns', 'refunds'],
      importFrequency: 'Hourly Batch (Simulated)',
      lastSync: '2026-11-26 22:15 IST (Simulated)',
      lastSuccessfulImport: '2026-11-26 22:15 IST (v2.1.0 Baseline)',
      syncOwner: 'Data Engineering / Website Commerce',
      permissionsSummary: 'read_orders, read_customers, read_products (Conceptual)',
      status: 'Simulated',
      recordCount: shopifyOrders + ds.customers.length,
      failedRecordCount: 0,
      dataQualityStatus: 'Warnings Active',
      configurationStatus: 'Simulated Baseline Active',
      endpointOrFormatNote: 'Illustrative Shopify Admin API + CSV order export support',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Every 60 mins (Simulated)',
        fileFormatSupport: 'JSON API (Simulated) / CSV / XLSX',
        batchSizeLimit: 10000,
        sandboxModeLabel: 'Synthetic Seed Baseline (BRELTZ-SYNTH-2026-V1)',
      },
    },
    {
      connectorId: 'CONN-META',
      sourceName: 'Meta Ads',
      provider: 'Meta Marketing API (Simulated)',
      businessFunction: 'Paid Social Spend, Advantage+ Campaigns & Ad Creatives',
      integrationType: 'OAuth 2.0',
      authenticationStatus: 'Simulated — No Live Ad Account Connected',
      entitiesAvailable: ['campaigns', 'creatives', 'attributions'],
      importFrequency: 'Daily 06:00 IST (Simulated)',
      lastSync: '2026-11-26 06:00 IST (Simulated)',
      lastSuccessfulImport: '2026-11-26 06:00 IST (v2.1.0 Baseline)',
      syncOwner: 'Sneha Kulkarni (Growth & Marketing)',
      permissionsSummary: 'ads_read, read_insights (Conceptual)',
      status: 'Simulated',
      recordCount: metaCampaignsAndCreatives,
      failedRecordCount: 0,
      dataQualityStatus: 'Warnings Active',
      configurationStatus: 'Simulated Baseline Active',
      endpointOrFormatNote: '7-day click / 1-day view attribution fields mapped to governed Attribution',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Daily 06:00 IST (Simulated)',
        fileFormatSupport: 'Marketing API (Simulated) / CSV Export',
        batchSizeLimit: 5000,
        sandboxModeLabel: 'Synthetic Seed Baseline (BRELTZ-SYNTH-2026-V1)',
      },
    },
    {
      connectorId: 'CONN-GOOGLE',
      sourceName: 'Google Ads',
      provider: 'Google Ads API (Simulated)',
      businessFunction: 'Brand Search, Shopping Campaigns & Spend Ledger',
      integrationType: 'OAuth 2.0',
      authenticationStatus: 'Simulated — No Live OAuth Client',
      entitiesAvailable: ['campaigns', 'attributions'],
      importFrequency: 'Daily 06:15 IST (Simulated)',
      lastSync: '2026-11-26 06:15 IST (Simulated)',
      lastSuccessfulImport: '2026-11-26 06:15 IST (v2.1.0 Baseline)',
      syncOwner: 'Sneha Kulkarni (Growth & Marketing)',
      permissionsSummary: 'adwords.readonly (Conceptual)',
      status: 'Simulated',
      recordCount: googleCampaigns,
      failedRecordCount: 0,
      dataQualityStatus: 'Healthy',
      configurationStatus: 'Simulated Baseline Active',
      endpointOrFormatNote: 'Campaign spend + UTM source/medium tracking',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Daily 06:15 IST (Simulated)',
        fileFormatSupport: 'Google Ads API (Simulated) / CSV',
        batchSizeLimit: 5000,
        sandboxModeLabel: 'Synthetic Seed Baseline (BRELTZ-SYNTH-2026-V1)',
      },
    },
    {
      connectorId: 'CONN-AMAZON',
      sourceName: 'Amazon Seller Central',
      provider: 'Amazon SP-API & Ads Reports (Simulated)',
      businessFunction: 'Marketplace Orders, Easy Ship Fulfilment & Returns',
      integrationType: 'REST API',
      authenticationStatus: 'Simulated — No Live SP-API Keys',
      entitiesAvailable: ['orders', 'orderLineItems', 'campaigns', 'returns', 'refunds'],
      importFrequency: 'Every 4 Hours (Simulated)',
      lastSync: '2026-11-26 20:00 IST (Simulated)',
      lastSuccessfulImport: '2026-11-26 20:00 IST (v2.1.0 Baseline)',
      syncOwner: 'Farhan Qureshi (Operations & Marketplaces)',
      permissionsSummary: 'Orders, Reports, Fulfilment Read (Conceptual)',
      status: 'Simulated',
      recordCount: amazonOrders,
      failedRecordCount: 0,
      dataQualityStatus: 'Healthy',
      configurationStatus: 'Simulated Baseline Active',
      endpointOrFormatNote: 'Marketplace settlement CSV & SP-API order feed model',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Every 4 hours (Simulated)',
        fileFormatSupport: 'SP-API (Simulated) / CSV / TSV',
        batchSizeLimit: 15000,
        sandboxModeLabel: 'Synthetic Seed Baseline (BRELTZ-SYNTH-2026-V1)',
      },
    },
    {
      connectorId: 'CONN-MYNTRA',
      sourceName: 'Myntra',
      provider: 'Myntra Partner Portal Reports',
      businessFunction: 'Marketplace Orders, Returns & Outdated Listing Audits',
      integrationType: 'CSV/XLSX File Import',
      authenticationStatus: 'File-Based Import (No Live API)',
      entitiesAvailable: ['orders', 'productVariants', 'returns', 'refunds'],
      importFrequency: 'Manual Weekly Report Upload',
      lastSync: 'Awaiting User Upload',
      lastSuccessfulImport: '2026-11-24 18:30 IST (Baseline Snapshot)',
      syncOwner: 'Farhan Qureshi (Operations & Marketplaces)',
      permissionsSummary: 'Partner Portal Export Upload (Manual)',
      status: 'Import Available',
      recordCount: myntraOrders,
      failedRecordCount: 3,
      dataQualityStatus: 'Warnings Active',
      configurationStatus: 'File Upload Ready',
      endpointOrFormatNote: 'Accepts Myntra Order & Return XLSX/CSV partner reports',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'On-Demand Upload (CSV/XLSX)',
        fileFormatSupport: 'CSV / XLSX',
        batchSizeLimit: 25000,
        sandboxModeLabel: 'Staging Upload Ready · Baseline Isolated',
      },
    },
    {
      connectorId: 'CONN-UNICOMMERCE',
      sourceName: 'Unicommerce',
      provider: 'Unicommerce Uniware WMS (Simulated)',
      businessFunction: 'Warehouse Fulfilment, Dispatch, Return Receipt & Stock',
      integrationType: 'REST API',
      authenticationStatus: 'Simulated — No Live Uniware Token',
      entitiesAvailable: ['orders', 'returns', 'inventoryDisposition'],
      importFrequency: 'Every 2 Hours (Simulated)',
      lastSync: '2026-11-26 21:00 IST (Simulated)',
      lastSuccessfulImport: '2026-11-26 21:00 IST (v2.1.0 Baseline)',
      syncOwner: 'Farhan Qureshi (Head of Operations)',
      permissionsSummary: 'warehouse.dispatch.read, returns.receipt.read (Conceptual)',
      status: 'Simulated',
      recordCount: ds.fulfilments.length,
      failedRecordCount: 0,
      dataQualityStatus: 'Healthy',
      configurationStatus: 'Simulated Baseline Active',
      endpointOrFormatNote: 'Dispatch status, warehouse receipt date, and dock inventory sync',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Every 2 hours (Simulated)',
        fileFormatSupport: 'REST API (Simulated) / CSV / XLSX',
        batchSizeLimit: 10000,
        sandboxModeLabel: 'Synthetic Seed Baseline (BRELTZ-SYNTH-2026-V1)',
      },
    },
    {
      connectorId: 'CONN-SHIPROCKET',
      sourceName: 'Shiprocket',
      provider: 'Shiprocket Aggregator API (Simulated)',
      businessFunction: 'Forward Courier Tracking, COD RTO & Reverse Pickups',
      integrationType: 'Scheduled Batch Import',
      authenticationStatus: 'Awaiting Configuration (Simulated)',
      entitiesAvailable: ['reverseLogistics', 'returns'],
      importFrequency: 'Every 6 Hours (Pending Setup)',
      lastSync: 'Not Configured (Baseline Seed Only)',
      lastSuccessfulImport: '2026-11-25 19:45 IST (Baseline Snapshot)',
      syncOwner: 'Farhan Qureshi (Head of Operations)',
      permissionsSummary: 'shipments.read, reverse_pickup.read (Conceptual)',
      status: 'Awaiting Configuration',
      recordCount: shiprocketFulfilments + ds.reverseLogistics.length,
      failedRecordCount: 4,
      dataQualityStatus: 'Attention Required',
      configurationStatus: 'Awaiting Credentials (Simulated)',
      endpointOrFormatNote: 'AWB tracking, reverse pickup dates, RTO origin receipt & courier fees',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Every 6 hours (Awaiting Config)',
        fileFormatSupport: 'Scheduled Webhook (Simulated) / CSV / XLSX',
        batchSizeLimit: 10000,
        sandboxModeLabel: 'Awaiting Simulated Configuration',
      },
    },
    {
      connectorId: 'CONN-FRESHDESK',
      sourceName: 'Freshdesk',
      provider: 'Freshdesk Helpdesk API (Simulated)',
      businessFunction: 'Pre-Return Customer Tickets, Free-Text Comments & Saves',
      integrationType: 'REST API',
      authenticationStatus: 'Simulated — No Live Helpdesk Key',
      entitiesAvailable: ['supportTickets', 'customers'],
      importFrequency: 'Every 30 Mins (Simulated)',
      lastSync: '2026-11-26 22:30 IST (Simulated)',
      lastSuccessfulImport: '2026-11-26 22:30 IST (v2.1.0 Baseline)',
      syncOwner: 'Meera Nair (Customer Experience Lead)',
      permissionsSummary: 'tickets.read, contacts.read (Conceptual)',
      status: 'Simulated',
      recordCount: ds.supportTickets.length,
      failedRecordCount: 0,
      dataQualityStatus: 'Warnings Active',
      configurationStatus: 'Simulated Baseline Active',
      endpointOrFormatNote: 'Free-text laptop-fit & colour comments; Order ID often omitted by agents',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Every 30 mins (Simulated)',
        fileFormatSupport: 'REST API (Simulated) / CSV / XLSX',
        batchSizeLimit: 5000,
        sandboxModeLabel: 'Synthetic Seed Baseline (BRELTZ-SYNTH-2026-V1)',
      },
    },
    {
      connectorId: 'CONN-SPREADSHEETS',
      sourceName: 'Returns & QC Spreadsheets',
      provider: 'Manual Ops & CX Google Sheets / Excel',
      businessFunction: 'Warehouse QC Grading, Returns Logs & CX Call Notes',
      integrationType: 'Manual Spreadsheet Upload',
      authenticationStatus: 'File-Based Import (No API Credentials Required)',
      entitiesAvailable: ['returns', 'qcInspections', 'inventoryDisposition', 'supportTickets'],
      importFrequency: 'Manual Daily Upload (CSV / XLSX)',
      lastSync: 'Ready for Manual Upload',
      lastSuccessfulImport: '2026-11-26 17:00 IST (Baseline Snapshot)',
      syncOwner: 'Farhan Qureshi & Meera Nair',
      permissionsSummary: 'Staging Upload & Validation Required Before Approval',
      status: 'Import Available',
      recordCount: ds.returns.length + ds.qcInspections.length,
      failedRecordCount: 2,
      dataQualityStatus: 'Pending Import',
      configurationStatus: 'File Upload Ready',
      endpointOrFormatNote: 'Replaces fragmented operational QC & CX spreadsheets via governed staging',
      isSimulated: true,
      configSummary: {
        scheduleCronLabel: 'Manual Daily Upload',
        fileFormatSupport: 'CSV / XLSX (Multi-Sheet Supported)',
        batchSizeLimit: 25000,
        sandboxModeLabel: 'Staging Import Active · Approval Gated',
      },
    },
  ];
}

// ============================================================================
// 5. PROPOSED ILLUSTRATIVE SCHEMA & FIELD MAPPINGS (SECTION 6)
// ============================================================================

export function buildInitialFieldMappings(): FieldMappingRule[] {
  return [
    // Shopify
    {
      mappingId: 'MAP-SHP-01',
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      entityId: 'orders',
      sourceField: 'order_id',
      sourceType: 'string',
      canonicalField: 'orderId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim & normalize uppercase ID (ORD-XXXXX)',
      validationRule: 'Non-empty unique primary key',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SHP-02',
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      entityId: 'orders',
      sourceField: 'customer_id',
      sourceType: 'string',
      canonicalField: 'customerId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim & map to canonical Customers.customerId',
      validationRule: 'Must match existing Customers.customerId (FK)',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SHP-03',
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      entityId: 'orderLineItems',
      sourceField: 'line_item_id',
      sourceType: 'string',
      canonicalField: 'lineItemId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim identifier',
      validationRule: 'Non-empty unique primary key',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SHP-04',
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      entityId: 'orders',
      sourceField: 'created_at',
      sourceType: 'ISO-8601 timestamp',
      canonicalField: 'orderDate',
      canonicalType: 'date',
      required: true,
      transformationRule: 'Convert to IST business date YYYY-MM-DD',
      validationRule: 'Valid calendar date (no UTC date-only drift)',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SHP-05',
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      entityId: 'orders',
      sourceField: 'total_price',
      sourceType: 'decimal / currency string',
      canonicalField: 'netOrderValue',
      canonicalType: 'currency',
      required: true,
      transformationRule: 'Strip ₹/commas -> INR decimal (Orders.netRevenue)',
      validationRule: 'Numeric >= 0',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SHP-06',
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      entityId: 'orders',
      sourceField: 'payment_gateway',
      sourceType: 'string',
      canonicalField: 'paymentMode',
      canonicalType: 'string',
      required: true,
      transformationRule: 'Normalize COD / Cash on Delivery -> COD; else Prepaid',
      validationRule: 'Must be Prepaid or COD',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SHP-07',
      connectorId: 'CONN-SHOPIFY',
      sourceName: 'Shopify',
      entityId: 'orders',
      sourceField: 'sales_channel',
      sourceType: 'string',
      canonicalField: 'channel',
      canonicalType: 'string',
      required: true,
      transformationRule: 'Map Online Store -> Website',
      validationRule: 'Website | Amazon | Myntra | Corporate & Pop-Up',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    // Meta Ads
    {
      mappingId: 'MAP-META-01',
      connectorId: 'CONN-META',
      sourceName: 'Meta Ads',
      entityId: 'campaigns',
      sourceField: 'campaign_id',
      sourceType: 'string',
      canonicalField: 'campaignId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim identifier -> Campaigns.campaignId',
      validationRule: 'Non-empty unique primary key',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-META-02',
      connectorId: 'CONN-META',
      sourceName: 'Meta Ads',
      entityId: 'creatives',
      sourceField: 'ad_id',
      sourceType: 'string',
      canonicalField: 'creativeId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim identifier -> Creatives.creativeId',
      validationRule: 'Non-empty unique primary key',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-META-03',
      connectorId: 'CONN-META',
      sourceName: 'Meta Ads',
      entityId: 'campaigns',
      sourceField: 'spend',
      sourceType: 'currency string',
      canonicalField: 'spend',
      canonicalType: 'currency',
      required: true,
      transformationRule: 'Parse INR currency -> Campaigns.alignedSpend (via FIN-ASSUMP-01)',
      validationRule: 'Numeric >= 0',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-META-04',
      connectorId: 'CONN-META',
      sourceName: 'Meta Ads',
      entityId: 'attributions',
      sourceField: 'attributed_purchase_value',
      sourceType: 'currency string',
      canonicalField: 'attributionClassification',
      canonicalType: 'string',
      required: false,
      transformationRule: 'Platform reported value -> Attribution.grossRevenue (7d click/1d view)',
      validationRule: 'Never conflate platform-reported value with retained net revenue',
      mappingStatus: 'Needs Review',
      isProposedIllustrative: true,
    },
    // Freshdesk
    {
      mappingId: 'MAP-FD-01',
      connectorId: 'CONN-FRESHDESK',
      sourceName: 'Freshdesk',
      entityId: 'supportTickets',
      sourceField: 'ticket_id',
      sourceType: 'string',
      canonicalField: 'ticketId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim identifier -> SupportTickets.ticketId',
      validationRule: 'Non-empty unique primary key',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-FD-02',
      connectorId: 'CONN-FRESHDESK',
      sourceName: 'Freshdesk',
      entityId: 'supportTickets',
      sourceField: 'order_id',
      sourceType: 'string (nullable)',
      canonicalField: 'orderId',
      canonicalType: 'identifier',
      required: false,
      transformationRule: 'Trim or null if blank -> SupportTickets.orderId',
      validationRule: 'If present, must exist in Orders.orderId; if missing, emit Completeness Warning',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-FD-03',
      connectorId: 'CONN-FRESHDESK',
      sourceName: 'Freshdesk',
      entityId: 'supportTickets',
      sourceField: 'customer_id',
      sourceType: 'string',
      canonicalField: 'customerId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim identifier -> SupportTickets.customerId',
      validationRule: 'Must match existing Customers.customerId (FK)',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-FD-04',
      connectorId: 'CONN-FRESHDESK',
      sourceName: 'Freshdesk',
      entityId: 'supportTickets',
      sourceField: 'description',
      sourceType: 'text',
      canonicalField: 'issueDescription',
      canonicalType: 'string',
      required: true,
      transformationRule: 'Strip HTML tags & normalize whitespace -> SupportTickets.rawMessage',
      validationRule: 'Non-empty text payload',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-FD-05',
      connectorId: 'CONN-FRESHDESK',
      sourceName: 'Freshdesk',
      entityId: 'supportTickets',
      sourceField: 'created_date',
      sourceType: 'date string',
      canonicalField: 'ticketDate',
      canonicalType: 'date',
      required: true,
      transformationRule: 'Normalize to YYYY-MM-DD',
      validationRule: 'Valid calendar date',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-FD-06',
      connectorId: 'CONN-FRESHDESK',
      sourceName: 'Freshdesk',
      entityId: 'supportTickets',
      sourceField: 'issue_category',
      sourceType: 'string',
      canonicalField: 'issueCategory',
      canonicalType: 'string',
      required: true,
      transformationRule: 'Trim & map to governed CX issue taxonomy',
      validationRule: 'Non-empty governed category',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    // Unicommerce
    {
      mappingId: 'MAP-UNI-01',
      connectorId: 'CONN-UNICOMMERCE',
      sourceName: 'Unicommerce',
      entityId: 'orders',
      sourceField: 'order_id',
      sourceType: 'string',
      canonicalField: 'orderId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim -> Orders.orderId',
      validationRule: 'Must exist in Orders.orderId',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-UNI-02',
      connectorId: 'CONN-UNICOMMERCE',
      sourceName: 'Unicommerce',
      entityId: 'inventoryDisposition',
      sourceField: 'shipment_status',
      sourceType: 'string',
      canonicalField: 'dispositionChannel',
      canonicalType: 'string',
      required: true,
      transformationRule: 'Map WMS status -> Fulfilment.status / InventoryDisposition',
      validationRule: 'Governed status enum',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-UNI-03',
      connectorId: 'CONN-UNICOMMERCE',
      sourceName: 'Unicommerce',
      entityId: 'inventoryDisposition',
      sourceField: 'shipment_date',
      sourceType: 'date string',
      canonicalField: 'dispositionDate',
      canonicalType: 'date',
      required: true,
      transformationRule: 'Convert to YYYY-MM-DD -> Fulfilment.shipmentDate',
      validationRule: 'Valid calendar date >= orderDate',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    // Shiprocket
    {
      mappingId: 'MAP-SR-01',
      connectorId: 'CONN-SHIPROCKET',
      sourceName: 'Shiprocket',
      entityId: 'reverseLogistics',
      sourceField: 'awb_code',
      sourceType: 'string',
      canonicalField: 'reverseLogisticsId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Map AWB tracking code -> ReverseLogistics.trackingReference',
      validationRule: 'Non-empty unique identifier',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SR-02',
      connectorId: 'CONN-SHIPROCKET',
      sourceName: 'Shiprocket',
      entityId: 'reverseLogistics',
      sourceField: 'return_id',
      sourceType: 'string',
      canonicalField: 'returnId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Link to Returns.returnId',
      validationRule: 'Must match existing Returns.returnId (FK)',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SR-03',
      connectorId: 'CONN-SHIPROCKET',
      sourceName: 'Shiprocket',
      entityId: 'reverseLogistics',
      sourceField: 'pickup_date',
      sourceType: 'date string',
      canonicalField: 'inventoryBlockedDays',
      canonicalType: 'integer',
      required: true,
      transformationRule: 'Compute reverse transit days from pickup_date -> delivery_date',
      validationRule: 'Integer >= 0',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-SR-04',
      connectorId: 'CONN-SHIPROCKET',
      sourceName: 'Shiprocket',
      entityId: 'reverseLogistics',
      sourceField: 'reverse_freight_inr',
      sourceType: 'currency string',
      canonicalField: 'totalReverseCost',
      canonicalType: 'currency',
      required: true,
      transformationRule: 'Parse INR currency -> ReverseLogistics.totalReverseCost',
      validationRule: 'Numeric >= 0',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    // Returns & QC Spreadsheets
    {
      mappingId: 'MAP-QC-01',
      connectorId: 'CONN-SPREADSHEETS',
      sourceName: 'Returns & QC Spreadsheets',
      entityId: 'qcInspections',
      sourceField: 'inspection_id',
      sourceType: 'string',
      canonicalField: 'inspectionId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim uppercase ID (QC-XXXXX)',
      validationRule: 'Non-empty unique primary key',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-QC-02',
      connectorId: 'CONN-SPREADSHEETS',
      sourceName: 'Returns & QC Spreadsheets',
      entityId: 'qcInspections',
      sourceField: 'return_id',
      sourceType: 'string',
      canonicalField: 'returnId',
      canonicalType: 'identifier',
      required: true,
      transformationRule: 'Trim identifier -> Returns.returnId',
      validationRule: 'Must exist in Returns.returnId (no orphan QC)',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-QC-03',
      connectorId: 'CONN-SPREADSHEETS',
      sourceName: 'Returns & QC Spreadsheets',
      entityId: 'qcInspections',
      sourceField: 'inspection_date',
      sourceType: 'date string',
      canonicalField: 'inspectionDate',
      canonicalType: 'date',
      required: true,
      transformationRule: 'Normalize DD/MM/YYYY or ISO -> YYYY-MM-DD',
      validationRule: 'Valid calendar date >= physicalReceiptDate',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-QC-04',
      connectorId: 'CONN-SPREADSHEETS',
      sourceName: 'Returns & QC Spreadsheets',
      entityId: 'qcInspections',
      sourceField: 'qc_grade',
      sourceType: 'string',
      canonicalField: 'qcGrade',
      canonicalType: 'string',
      required: true,
      transformationRule: 'Normalize Grade A | Grade B | Non-Resellable',
      validationRule: 'Must match governed QC grade taxonomy',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-QC-05',
      connectorId: 'CONN-SPREADSHEETS',
      sourceName: 'Returns & QC Spreadsheets',
      entityId: 'qcInspections',
      sourceField: 'resellable_status',
      sourceType: 'string',
      canonicalField: 'resellableStatus',
      canonicalType: 'string',
      required: true,
      transformationRule: 'Map dock disposition text',
      validationRule: 'Non-empty disposition status',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
    {
      mappingId: 'MAP-QC-06',
      connectorId: 'CONN-SPREADSHEETS',
      sourceName: 'Returns & QC Spreadsheets',
      entityId: 'qcInspections',
      sourceField: 'est_recovery_inr',
      sourceType: 'currency string',
      canonicalField: 'recoveryValue',
      canonicalType: 'currency',
      required: true,
      transformationRule: 'Strip ₹/commas -> Memo estimated resale value',
      validationRule: 'Numeric >= 0 (Memo only; never double-counted with COGS)',
      mappingStatus: 'Proposed',
      isProposedIllustrative: true,
    },
  ];
}

// ============================================================================
// 6. REAL CSV & XLSX PARSING + TYPE DETECTION + TRANSFORMATION ENGINE
// ============================================================================

/**
 * Pure RFC-4180 compliant CSV parser handling quoted fields, embedded commas,
 * escaped quotes (""), CRLF/LF line endings, and UTF-8 BOM.
 */
export function parseCsvContent(rawCsv: string, fileName = 'upload.csv'): ParsedImportFile {
  const cleaned = rawCsv.replace(/^\uFEFF/, '');
  const matrix: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let inQuotes = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const next = cleaned[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        cell += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(cell.trim());
        cell = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(cell.trim());
        matrix.push(row);
        row = [];
        cell = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        row.push(cell.trim());
        matrix.push(row);
        row = [];
        cell = '';
      } else {
        cell += ch;
      }
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell.trim());
    matrix.push(row);
  }

  const nonEmptyRows = matrix.filter((r) => r.some((v) => v !== ''));
  const parseWarnings: string[] = [];

  if (nonEmptyRows.length === 0) {
    return {
      fileName,
      fileFormat: 'csv',
      sheetNames: ['CSV'],
      activeSheet: 'CSV',
      headers: [],
      rows: [],
      rowCount: 0,
      parseWarnings: ['Uploaded CSV contains no rows.'],
    };
  }

  const RESERVED_HEADER_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_IMPORT_ROWS = 25000;
  const rawHeaders = nonEmptyRows[0].map((h, idx) => {
    const trimmed = h.trim();
    if (!trimmed) return `column_${idx + 1}`;
    if (RESERVED_HEADER_KEYS.has(trimmed)) {
      parseWarnings.push(`Reserved header "${trimmed}" renamed to "col_${trimmed}" for safety.`);
      return `col_${trimmed}`;
    }
    return trimmed;
  });
  const seenHeaders = new Set<string>();
  const headers = rawHeaders.map((h) => {
    let candidate = h;
    let suffix = 2;
    while (seenHeaders.has(candidate)) {
      candidate = `${h}_${suffix++}`;
      parseWarnings.push(`Duplicate header "${h}" renamed to "${candidate}".`);
    }
    seenHeaders.add(candidate);
    return candidate;
  });

  const rows: Record<string, string>[] = [];
  const limit = Math.min(nonEmptyRows.length, MAX_IMPORT_ROWS + 1);
  if (nonEmptyRows.length - 1 > MAX_IMPORT_ROWS) {
    parseWarnings.push(`Import truncated to ${MAX_IMPORT_ROWS.toLocaleString('en-IN')} rows (browser prototype memory cap).`);
  }
  for (let rIdx = 1; rIdx < limit; rIdx++) {
    const rawRow = nonEmptyRows[rIdx];
    const obj: Record<string, string> = {};
    for (let cIdx = 0; cIdx < headers.length; cIdx++) {
      obj[headers[cIdx]] = (rawRow[cIdx] ?? '').trim();
    }
    rows.push(obj);
  }

  return {
    fileName,
    fileFormat: 'csv',
    sheetNames: ['CSV'],
    activeSheet: 'CSV',
    headers,
    rows,
    rowCount: rows.length,
    parseWarnings,
  };
}

/**
 * Real XLSX workbook parser powered by SheetJS (`xlsx`).
 */
export function parseXlsxBuffer(
  buffer: ArrayBuffer | Uint8Array,
  fileName = 'upload.xlsx',
  requestedSheetName?: string
): ParsedImportFile {
  const data = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  const workbook = XLSX.read(data, { type: 'array', raw: false });
  const sheetNames = workbook.SheetNames ?? [];
  const parseWarnings: string[] = [];

  if (sheetNames.length === 0) {
    return {
      fileName,
      fileFormat: 'xlsx',
      sheetNames: [],
      activeSheet: '',
      headers: [],
      rows: [],
      rowCount: 0,
      parseWarnings: ['Workbook contains no worksheets.'],
    };
  }

  const activeSheet =
    requestedSheetName && sheetNames.includes(requestedSheetName)
      ? requestedSheetName
      : sheetNames[0];
  const sheet = workbook.Sheets[activeSheet];
  const rawMatrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: '',
    blankrows: false,
  });

  if (rawMatrix.length === 0) {
    return {
      fileName,
      fileFormat: 'xlsx',
      sheetNames,
      activeSheet,
      headers: [],
      rows: [],
      rowCount: 0,
      parseWarnings: [`Sheet "${activeSheet}" is empty.`],
    };
  }

  const RESERVED_XLSX_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_XLSX_ROWS = 25000;
  const seenXlsxHeaders = new Set<string>();
  const headers = (rawMatrix[0] ?? []).map((cellVal, idx) => {
    const s = String(cellVal ?? '').trim();
    let candidate = s || `column_${idx + 1}`;
    if (RESERVED_XLSX_KEYS.has(candidate)) {
      parseWarnings.push(`Reserved header "${candidate}" renamed to "col_${candidate}" for safety.`);
      candidate = `col_${candidate}`;
    }
    let suffix = 2;
    while (seenXlsxHeaders.has(candidate)) {
      candidate = `${s || `column_${idx + 1}`}_${suffix++}`;
    }
    seenXlsxHeaders.add(candidate);
    return candidate;
  });

  const rows: Record<string, string>[] = [];
  const rowLimit = Math.min(rawMatrix.length, MAX_XLSX_ROWS + 1);
  if (rawMatrix.length - 1 > MAX_XLSX_ROWS) {
    parseWarnings.push(`Worksheet truncated to ${MAX_XLSX_ROWS.toLocaleString('en-IN')} rows (browser prototype memory cap).`);
  }
  for (let i = 1; i < rowLimit; i++) {
    const line = rawMatrix[i] ?? [];
    const obj: Record<string, string> = {};
    let hasValue = false;
    for (let c = 0; c < headers.length; c++) {
      const val = String(line[c] ?? '').trim();
      if (val !== '') hasValue = true;
      obj[headers[c]] = val;
    }
    if (hasValue) rows.push(obj);
  }

  return {
    fileName,
    fileFormat: 'xlsx',
    sheetNames,
    activeSheet,
    headers,
    rows,
    rowCount: rows.length,
    parseWarnings,
  };
}

/**
 * Generates a real binary .xlsx Uint8Array workbook for template downloads & tests.
 */
export function generateSampleXlsxBuffer(
  rows: Record<string, unknown>[],
  sheetName = 'ImportTemplate'
): Uint8Array {
  const worksheet = XLSX.utils.json_to_sheet(rows);
  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, sheetName);
  const arrayBuf = XLSX.write(workbook, { type: 'array', bookType: 'xlsx' }) as ArrayBuffer;
  return new Uint8Array(arrayBuf);
}

/**
 * Parses and validates strict calendar date strings (YYYY-MM-DD, ISO timestamps, DD/MM/YYYY).
 * Rejects impossible calendar dates like 2026-02-30 or 2026-13-01.
 */
export function parseStrictDateValue(raw: string): { valid: boolean; normalized: string | null } {
  const trimmed = raw.trim();
  if (!trimmed) return { valid: false, normalized: null };

  let year = 0;
  let month = 0;
  let day = 0;

  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s].*)?$/.exec(trimmed);
  const dmyMatch = /^(\d{2})[/-](\d{2})[/-](\d{4})$/.exec(trimmed);

  if (isoMatch) {
    year = Number(isoMatch[1]);
    month = Number(isoMatch[2]);
    day = Number(isoMatch[3]);
  } else if (dmyMatch) {
    day = Number(dmyMatch[1]);
    month = Number(dmyMatch[2]);
    year = Number(dmyMatch[3]);
  } else {
    return { valid: false, normalized: null };
  }

  if (year < 2000 || year > 2100 || month < 1 || month > 12 || day < 1 || day > 31) {
    return { valid: false, normalized: null };
  }

  const probe = new Date(Date.UTC(year, month - 1, day));
  if (
    probe.getUTCFullYear() !== year ||
    probe.getUTCMonth() + 1 !== month ||
    probe.getUTCDate() !== day
  ) {
    return { valid: false, normalized: null };
  }

  const mm = String(month).padStart(2, '0');
  const dd = String(day).padStart(2, '0');
  return { valid: true, normalized: `${year}-${mm}-${dd}` };
}

export interface TransformationResult {
  valid: boolean;
  value: unknown;
  errorCode?: ImportRowIssue['code'];
  errorMessage?: string;
}

export function applyFieldTransformation(
  rawValue: string | null | undefined,
  rule: TransformationRule,
  options?: { allowNegative?: boolean; isQuantityField?: boolean }
): TransformationResult {
  const str = String(rawValue ?? '').trim();
  if (str === '') {
    return { valid: true, value: null };
  }

  switch (rule) {
    case 'identifier':
      return { valid: true, value: str };

    case 'string':
      return { valid: true, value: str.replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim() };

    case 'date': {
      const parsed = parseStrictDateValue(str);
      if (!parsed.valid) {
        return {
          valid: false,
          value: null,
          errorCode: 'INVALID_DATE',
          errorMessage: `Invalid calendar date "${str}" (expected YYYY-MM-DD or DD/MM/YYYY).`,
        };
      }
      return { valid: true, value: parsed.normalized };
    }

    case 'currency': {
      const cleaned = str.replace(/₹|\$|INR|Rs\.?|,|\s/gi, '');
      if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
        return {
          valid: false,
          value: null,
          errorCode: 'INVALID_CURRENCY',
          errorMessage: `Invalid currency amount "${str}".`,
        };
      }
      const num = Number(cleaned);
      if (!Number.isFinite(num) || (!options?.allowNegative && num < 0)) {
        return {
          valid: false,
          value: null,
          errorCode: 'INVALID_CURRENCY',
          errorMessage: `Currency amount "${str}" cannot be negative.`,
        };
      }
      return { valid: true, value: Number(num.toFixed(2)) };
    }

    case 'integer': {
      const cleaned = str.replace(/,|\s/g, '');
      if (!/^-?\d+$/.test(cleaned)) {
        return {
          valid: false,
          value: null,
          errorCode: options?.isQuantityField ? 'NEGATIVE_OR_IMPOSSIBLE_QTY' : 'INVALID_INTEGER',
          errorMessage: `Invalid integer value "${str}".`,
        };
      }
      const num = Number.parseInt(cleaned, 10);
      if (options?.isQuantityField && (num <= 0 || num > 1000)) {
        return {
          valid: false,
          value: null,
          errorCode: 'NEGATIVE_OR_IMPOSSIBLE_QTY',
          errorMessage: `Impossible quantity "${str}" (must be between 1 and 1,000).`,
        };
      }
      if (!options?.allowNegative && num < 0) {
        return {
          valid: false,
          value: null,
          errorCode: 'NEGATIVE_OR_IMPOSSIBLE_QTY',
          errorMessage: `Integer "${str}" cannot be negative.`,
        };
      }
      return { valid: true, value: num };
    }

    case 'percentage': {
      const cleaned = str.replace(/%|\s/g, '');
      if (!/^-?\d+(\.\d+)?$/.test(cleaned)) {
        return {
          valid: false,
          value: null,
          errorCode: 'INVALID_PERCENTAGE',
          errorMessage: `Invalid percentage value "${str}".`,
        };
      }
      return { valid: true, value: Number(Number(cleaned).toFixed(2)) };
    }

    case 'boolean': {
      const low = str.toLowerCase();
      if (['true', 'yes', '1', 'y'].includes(low)) return { valid: true, value: true };
      if (['false', 'no', '0', 'n'].includes(low)) return { valid: true, value: false };
      return {
        valid: false,
        value: null,
        errorCode: 'INVALID_BOOLEAN',
        errorMessage: `Invalid boolean value "${str}" (expected true/false/yes/no/1/0).`,
      };
    }
  }
}

/**
 * Automatically detects column data types and completeness profiles from parsed rows.
 */
export function detectColumnProfiles(
  headers: string[],
  rows: Record<string, string>[]
): ColumnProfile[] {
  return headers.map((col) => {
    const values = rows.map((r) => (r[col] ?? '').trim());
    const nonEmpty = values.filter((v) => v !== '');
    const missingCount = values.length - nonEmpty.length;
    const uniqueCount = new Set(nonEmpty).size;
    const sampleValues = nonEmpty.slice(0, 3);

    let detectedType: TransformationRule = 'string';
    if (nonEmpty.length > 0) {
      const colLower = col.toLowerCase();
      if (
        /(^|_)(id|sku|awb|code)$/.test(colLower) ||
        nonEmpty.every((v) => /^[A-Z]{2,5}-[A-Z0-9-]+$/i.test(v))
      ) {
        detectedType = 'identifier';
      } else if (nonEmpty.every((v) => parseStrictDateValue(v).valid)) {
        detectedType = 'date';
      } else if (nonEmpty.every((v) => /^(true|false|yes|no|0|1)$/i.test(v))) {
        detectedType = 'boolean';
      } else if (nonEmpty.every((v) => /^-?\d+(\.\d+)?%$/.test(v))) {
        detectedType = 'percentage';
      } else if (
        nonEmpty.every((v) => /^(₹|\$|INR\s?|Rs\.?\s?)?-?\d[\d,]*(\.\d+)?$/i.test(v)) &&
        (colLower.includes('price') ||
          colLower.includes('amount') ||
          colLower.includes('cost') ||
          colLower.includes('spend') ||
          colLower.includes('revenue') ||
          colLower.includes('value') ||
          colLower.includes('inr') ||
          nonEmpty.some((v) => v.includes('₹') || v.includes('.')))
      ) {
        detectedType = 'currency';
      } else if (nonEmpty.every((v) => /^-?\d+$/.test(v.replace(/,/g, '')))) {
        detectedType = 'integer';
      }
    }

    return {
      columnName: col,
      detectedType,
      nonEmptyCount: nonEmpty.length,
      missingCount,
      uniqueCount,
      sampleValues,
    };
  });
}

// ============================================================================
// 7. SAMPLE DATASETS FOR IMPORT STUDIO (REALISTIC VALID + EDGE-CASE ROWS)
// ============================================================================

export function buildSampleImportRows(
  entityId: CanonicalImportEntityId,
  indexed: IndexedDataset
): { fileName: string; rows: Record<string, string>[] } {
  const sampleCust1 = indexed.dataset.customers[0]?.customerId ?? 'CUST-0001';
  const sampleCust2 = indexed.dataset.customers[1]?.customerId ?? 'CUST-0002';
  const sampleOrd1 = indexed.dataset.orders[0]?.orderId ?? 'ORD-00001';
  const sampleOrd2 = indexed.dataset.orders[1]?.orderId ?? 'ORD-00002';
  const sampleRet1 = indexed.dataset.returns[0]?.returnId ?? 'RET-00001';
  const sampleRet2 = indexed.dataset.returns[1]?.returnId ?? 'RET-00002';
  const sampleProd1 = indexed.dataset.products[0]?.productId ?? 'PROD-001';
  const sampleCmp1 = indexed.dataset.campaigns[0]?.campaignId ?? 'CMP-001';

  switch (entityId) {
    case 'supportTickets':
      return {
        fileName: 'freshdesk_tickets_nov2026_batch.csv',
        rows: [
          {
            ticket_id: 'TKT-STG-9001',
            customer_id: sampleCust1,
            order_id: sampleOrd1,
            created_date: '2026-11-25',
            issue_category: 'Laptop Fit',
            description: 'Customer says 16-inch MacBook Pro does not zip smoothly in Commuter 28L sleeve.',
            return_intent: 'true',
          },
          {
            ticket_id: 'TKT-STG-9002',
            customer_id: sampleCust2,
            order_id: '', // Intentional missing Order ID -> Completeness Warning, still accepted!
            created_date: '2026-11-25',
            issue_category: 'Colour Mismatch',
            description: 'Olive green shade looks darker indoors than Instagram reel.',
            return_intent: 'true',
          },
          {
            ticket_id: 'TKT-STG-9001', // Duplicate PK within file -> Rejected!
            customer_id: sampleCust1,
            order_id: sampleOrd1,
            created_date: '2026-11-25',
            issue_category: 'Laptop Fit',
            description: 'Duplicate export row from Freshdesk CSV.',
            return_intent: 'true',
          },
          {
            ticket_id: 'TKT-STG-9004',
            customer_id: 'CUST-99999', // Unmatched Customer FK -> Rejected!
            order_id: sampleOrd2,
            created_date: '2026-02-30', // Invalid Date -> Rejected!
            issue_category: 'Delivery',
            description: 'Courier delayed delivery attempt.',
            return_intent: 'false',
          },
        ],
      };

    case 'orders':
      return {
        fileName: 'shopify_orders_nov2026_batch.csv',
        rows: [
          {
            order_id: 'ORD-STG-9101',
            customer_id: sampleCust1,
            created_at: '2026-11-25',
            sales_channel: 'Website',
            payment_gateway: 'Prepaid',
            total_price: '₹4,499',
            line_item_count: '1',
          },
          {
            order_id: 'ORD-STG-9102',
            customer_id: sampleCust2,
            created_at: '2026-11-26',
            sales_channel: 'Website',
            payment_gateway: 'COD',
            total_price: '₹3,899',
            line_item_count: '1',
          },
          {
            order_id: sampleOrd1, // Existing baseline PK (tests Append vs Update vs Upsert!)
            customer_id: sampleCust1,
            created_at: '2026-11-20',
            sales_channel: 'Website',
            payment_gateway: 'Prepaid',
            total_price: '₹4,299',
            line_item_count: '1',
          },
          {
            order_id: 'ORD-STG-9104',
            customer_id: sampleCust2,
            created_at: '2026-11-26',
            sales_channel: 'Website',
            payment_gateway: 'Prepaid',
            total_price: 'INVALID_AMT', // Invalid currency -> Rejected!
            line_item_count: '-2', // Negative quantity -> Rejected!
          },
        ],
      };

    case 'qcInspections':
      return {
        fileName: 'warehouse_qc_inspection_nov2026.csv',
        rows: [
          {
            inspection_id: 'QC-STG-5001',
            return_id: sampleRet1,
            inspection_date: '2026-11-26',
            qc_grade: 'Grade A',
            resellable_status: 'Resellable - Primary Stock',
            est_recovery_inr: '₹4,299',
          },
          {
            inspection_id: 'QC-STG-5002',
            return_id: sampleRet2,
            inspection_date: '2026-11-26',
            qc_grade: 'Grade B',
            resellable_status: 'Resellable - Refurbished / Outlet',
            est_recovery_inr: '₹2,580',
          },
          {
            inspection_id: 'QC-STG-5003',
            return_id: 'RET-ORPHAN-999', // Orphan QC FK -> Rejected!
            inspection_date: '2026-11-26',
            qc_grade: 'Grade A',
            resellable_status: 'Resellable - Primary Stock',
            est_recovery_inr: '₹3,999',
          },
        ],
      };

    case 'reverseLogistics':
      return {
        fileName: 'shiprocket_reverse_pickup_nov2026.csv',
        rows: [
          {
            awb_code: 'RL-STG-7001',
            return_id: sampleRet1,
            pickup_cost: '₹65',
            reverse_shipping_cost: '₹95',
            reverse_freight_inr: '₹160',
            inventory_blocked_days: '8',
          },
          {
            awb_code: 'RL-STG-7002',
            return_id: sampleRet2,
            pickup_cost: '₹70',
            reverse_shipping_cost: '₹105',
            reverse_freight_inr: '₹175',
            inventory_blocked_days: '9',
          },
        ],
      };

    default:
      return {
        fileName: `${entityId}_staging_sample_nov2026.csv`,
        rows: [
          {
            [getCanonicalEntitySpec(entityId).primaryKey]: `${entityId.slice(0, 3).toUpperCase()}-STG-001`,
            customerId: sampleCust1,
            orderId: sampleOrd1,
            productId: sampleProd1,
            campaignId: sampleCmp1,
            returnId: sampleRet1,
            inspectionId: indexed.dataset.qcInspections[0]?.inspectionId ?? 'QC-00001',
            lineItemId: indexed.dataset.orderLineItems[0]?.lineItemId ?? 'LI-00001',
            customerName: 'Aarav Sharma (Staging)',
            productName: 'Breltz Commuter 28L',
            sku: 'BRL-CM28-STG',
            colour: 'Obsidian Black',
            officialLaptopCompatibility: 'Up to 15.6 inches',
            platform: 'Meta Ads',
            campaignName: 'Commuter 28L Advantage+ Staging',
            creativeName: 'Commuter Fit Verification Reel',
            advertisedLaptopClaim: 'Fits up to 15.6 inch laptops',
            attributionClassification: 'Paid Attributed',
            returnType: 'Customer-Initiated Return',
            returnReasonCategory: 'Laptop Fit Issue',
            qcGrade: 'Grade A',
            resellableStatus: 'Resellable - Primary Stock',
            issueCategory: 'Laptop Fit',
            issueDescription: 'Checking laptop sleeve compatibility before ordering.',
            refundMode: 'Original Payment Method',
            dispositionChannel: 'Resellable - Primary Stock',
            channel: 'Website',
            paymentMode: 'Prepaid',
            city: 'Bengaluru',
            firstOrderDate: '2026-11-25',
            orderDate: '2026-11-25',
            startDate: '2026-11-01',
            endDate: '2026-11-26',
            returnInitiatedDate: '2026-11-25',
            inspectionDate: '2026-11-26',
            ticketDate: '2026-11-25',
            refundDate: '2026-11-26',
            dispositionDate: '2026-11-26',
            quantity: '1',
            returnedQuantity: '1',
            units: '1',
            inventoryBlockedDays: '7',
            unitPrice: '4499',
            lineRevenue: '4499',
            listPrice: '4999',
            unitCogs: '1320',
            netOrderValue: '4499',
            spend: '125000',
            refundAmount: '4499',
            recoveryValue: '4299',
            pickupCost: '65',
            reverseShippingCost: '95',
            totalReverseCost: '160',
          },
        ],
      };
  }
}

export function rowsToCsvString(rows: Record<string, string>[]): string {
  if (rows.length === 0) return '';
  const headers = Object.keys(rows[0]);
  const escapeCell = (val: string) => {
    if (val.includes(',') || val.includes('"') || val.includes('\n')) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  };
  return [
    headers.map(escapeCell).join(','),
    ...rows.map((r) => headers.map((h) => escapeCell(String(r[h] ?? ''))).join(',')),
  ].join('\n');
}

// ============================================================================
// 8. AUTO-MAPPER & 10-STEP IMPORT VALIDATION ENGINE (SECTION 5 & 10)
// ============================================================================

export function buildAutoFieldMap(
  headers: string[],
  entityId: CanonicalImportEntityId,
  connectorId: ConnectorId,
  mappingRules: FieldMappingRule[]
): Record<string, string> {
  const spec = getCanonicalEntitySpec(entityId);
  const result: Record<string, string> = {};
  const headerLowerMap = new Map(headers.map((h) => [h.toLowerCase(), h]));

  const relevantRules = mappingRules.filter(
    (m) => m.connectorId === connectorId && m.entityId === entityId
  );

  for (const fieldSpec of spec.fields) {
    // 1. Exact canonical field match
    const exact = headerLowerMap.get(fieldSpec.field.toLowerCase());
    if (exact) {
      result[fieldSpec.field] = exact;
      continue;
    }
    // 2. Matching proposed mapping rule
    const rule = relevantRules.find((r) => r.canonicalField === fieldSpec.field);
    if (rule && headerLowerMap.has(rule.sourceField.toLowerCase())) {
      result[fieldSpec.field] = headerLowerMap.get(rule.sourceField.toLowerCase())!;
      continue;
    }
    // 3. Snake-case heuristic match
    const snake = fieldSpec.field.replace(/[A-Z]/g, (ch) => `_${ch.toLowerCase()}`).toLowerCase();
    if (headerLowerMap.has(snake)) {
      result[fieldSpec.field] = headerLowerMap.get(snake)!;
      continue;
    }
    // 4. Common source aliases
    const aliasMap: Record<string, string[]> = {
      orderDate: ['created_at', 'order_date', 'date'],
      ticketDate: ['created_date', 'created_at', 'ticket_date'],
      netOrderValue: ['total_price', 'net_order_value', 'net_revenue', 'amount'],
      issueDescription: ['description', 'raw_message', 'comment', 'message'],
      paymentMode: ['payment_gateway', 'payment_mode', 'payment_type'],
      channel: ['sales_channel', 'channel', 'source_channel'],
      reverseLogisticsId: ['awb_code', 'reverse_logistics_id', 'tracking_reference'],
      totalReverseCost: ['reverse_freight_inr', 'total_reverse_cost', 'reverse_cost'],
      recoveryValue: ['est_recovery_inr', 'recovery_value'],
      returnIntentDetected: ['return_intent', 'return_intent_detected'],
    };
    const aliases = aliasMap[fieldSpec.field] ?? [];
    const matchedAlias = aliases.find((a) => headerLowerMap.has(a));
    if (matchedAlias) {
      result[fieldSpec.field] = headerLowerMap.get(matchedAlias)!;
    }
  }

  return result;
}

function getBaselinePrimaryKeySet(entityId: CanonicalImportEntityId, indexed: IndexedDataset): Set<string> {
  const ds = indexed.dataset;
  switch (entityId) {
    case 'customers':
      return new Set(ds.customers.map((r) => r.customerId));
    case 'orders':
      return new Set(ds.orders.map((r) => r.orderId));
    case 'orderLineItems':
      return new Set(ds.orderLineItems.map((r) => r.lineItemId));
    case 'products':
      return new Set(ds.products.map((r) => r.productId));
    case 'productVariants':
      return new Set(ds.products.map((r) => r.sku));
    case 'campaigns':
      return new Set(ds.campaigns.map((r) => r.campaignId));
    case 'creatives':
      return new Set(ds.creatives.map((r) => r.creativeId));
    case 'attributions':
      return new Set(ds.attributions.map((r) => r.attributionId));
    case 'returns':
      return new Set(ds.returns.map((r) => r.returnId));
    case 'qcInspections':
      return new Set(ds.qcInspections.map((r) => r.inspectionId));
    case 'reverseLogistics':
      return new Set(ds.reverseLogistics.map((r) => r.reverseLogisticsId));
    case 'supportTickets':
      return new Set(ds.supportTickets.map((r) => r.ticketId));
    case 'refunds':
      return new Set(ds.returns.map((r) => `REF-${r.returnId}`));
    case 'inventoryDisposition':
      return new Set(ds.qcInspections.map((r) => `DISP-${r.inspectionId}`));
  }
}

function doesForeignKeyExist(
  fkEntity: EntityKey,
  fkValue: string,
  indexed: IndexedDataset
): boolean {
  switch (fkEntity) {
    case 'customers':
      return indexed.customerById.has(fkValue);
    case 'orders':
      return indexed.orderById.has(fkValue);
    case 'orderLineItems':
      return indexed.lineItemById.has(fkValue);
    case 'products':
      return indexed.productById.has(fkValue);
    case 'campaigns':
      return indexed.campaignById.has(fkValue);
    case 'creatives':
      return indexed.creativeById.has(fkValue);
    case 'returns':
      return indexed.dataset.returns.some((r) => r.returnId === fkValue);
    case 'qcInspections':
      return indexed.dataset.qcInspections.some((q) => q.inspectionId === fkValue);
    default:
      return true;
  }
}

export interface ValidateImportParams {
  sourceId: ConnectorId;
  entityId: CanonicalImportEntityId;
  rows: Record<string, string>[];
  /** Map from canonical field name -> uploaded source column header */
  fieldMap: Record<string, string>;
  importMode: ImportMode;
  indexed: IndexedDataset;
  bundle: AnalyticsBundle;
  existingStagedPrimaryKeys?: Set<string>;
  overwriteConfirmed?: boolean;
}

export function validateImportDataset(params: ValidateImportParams): ImportValidationPreview {
  const {
    sourceId,
    entityId,
    rows,
    fieldMap,
    importMode,
    indexed,
    bundle,
    existingStagedPrimaryKeys = new Set<string>(),
    overwriteConfirmed = false,
  } = params;

  const spec = getCanonicalEntitySpec(entityId);
  const baselinePkSet = getBaselinePrimaryKeySet(entityId, indexed);
  const seenInFile = new Set<string>();

  const acceptedRows: ValidatedImportRow[] = [];
  const rejectedRows: ValidatedImportRow[] = [];

  let warningRowCount = 0;
  let missingRequiredCount = 0;
  let duplicateInFileCount = 0;
  let duplicateBaselineCount = 0;
  let matchedExistingCount = 0;
  let unmatchedFkCount = 0;
  let missingOrderIdCount = 0;
  let invalidDateCount = 0;
  let invalidCurrencyCount = 0;
  let invalidQuantityCount = 0;

  // Check if all required canonical fields are mapped to a source column
  const unmappedRequiredFields = spec.fields.filter(
    (f) => f.required && (!fieldMap[f.field] || fieldMap[f.field].trim() === '')
  );

  rows.forEach((rawRow, idx) => {
    const rowIndex = idx + 1;
    const issues: ImportRowIssue[] = [];
    const transformed: Record<string, unknown> = {};

    for (const fieldSpec of spec.fields) {
      const sourceCol = fieldMap[fieldSpec.field];
      const rawVal = sourceCol ? (rawRow[sourceCol] ?? '').trim() : '';

      if (rawVal === '') {
        if (fieldSpec.required) {
          missingRequiredCount++;
          issues.push({
            code: 'MISSING_REQUIRED_FIELD',
            severity: 'error',
            field: fieldSpec.field,
            message: `Required field "${fieldSpec.label}" is missing.`,
          });
        } else {
          transformed[fieldSpec.field] = null;
          if (fieldSpec.field === 'orderId' && entityId === 'supportTickets') {
            missingOrderIdCount++;
            issues.push({
              code: 'MISSING_ORDER_ID_WARNING',
              severity: 'warning',
              field: 'orderId',
              message: 'Support ticket has no Order ID (accepted with Completeness Warning).',
            });
          }
        }
        continue;
      }

      const isQuantityField = ['quantity', 'returnedQuantity', 'units', 'lineItemCount'].includes(
        fieldSpec.field
      );
      const conv = applyFieldTransformation(rawVal, fieldSpec.type, {
        allowNegative: fieldSpec.allowNegative ?? false,
        isQuantityField,
      });

      if (!conv.valid) {
        if (conv.errorCode === 'INVALID_DATE') invalidDateCount++;
        if (conv.errorCode === 'INVALID_CURRENCY') invalidCurrencyCount++;
        if (conv.errorCode === 'NEGATIVE_OR_IMPOSSIBLE_QTY' || conv.errorCode === 'INVALID_INTEGER') {
          invalidQuantityCount++;
        }
        issues.push({
          code: conv.errorCode ?? 'INVALID_INTEGER',
          severity: 'error',
          field: fieldSpec.field,
          message: conv.errorMessage ?? `Invalid value for ${fieldSpec.label}.`,
        });
      } else {
        transformed[fieldSpec.field] = conv.value;

        // Foreign key validation against canonical baseline IndexedDataset
        if (fieldSpec.foreignKeyEntity && typeof conv.value === 'string' && conv.value) {
          if (!doesForeignKeyExist(fieldSpec.foreignKeyEntity, conv.value, indexed)) {
            unmatchedFkCount++;
            issues.push({
              code: 'UNMATCHED_FOREIGN_KEY',
              severity: 'error',
              field: fieldSpec.field,
              message: `Foreign key ${fieldSpec.field}="${conv.value}" not found in canonical ${fieldSpec.foreignKeyEntity}.`,
            });
          }
        }
      }
    }

    // Primary key uniqueness & mode semantics
    const pkValRaw = transformed[spec.primaryKey];
    const pkVal = typeof pkValRaw === 'string' && pkValRaw.trim() !== '' ? pkValRaw.trim() : null;
    let operation: ValidatedImportRow['operation'] = importMode === 'preview-only' ? 'preview' : 'insert';

    if (pkVal) {
      if (seenInFile.has(pkVal)) {
        duplicateInFileCount++;
        issues.push({
          code: 'DUPLICATE_PK_IN_FILE',
          severity: 'error',
          field: spec.primaryKey,
          message: `Duplicate primary key "${pkVal}" appears multiple times in uploaded file.`,
        });
      } else {
        seenInFile.add(pkVal);
      }

      const existsInBaselineOrStaging = baselinePkSet.has(pkVal) || existingStagedPrimaryKeys.has(pkVal);
      if (existsInBaselineOrStaging) {
        matchedExistingCount++;
        if (importMode === 'append') {
          duplicateBaselineCount++;
          issues.push({
            code: 'DUPLICATE_PK_IN_BASELINE',
            severity: 'error',
            field: spec.primaryKey,
            message: `Primary key "${pkVal}" already exists in baseline/staging (Append mode prevents silent duplicates).`,
          });
        } else if (importMode === 'update' || importMode === 'upsert') {
          operation = 'update';
        }
      } else if (importMode === 'update') {
        issues.push({
          code: 'UNMATCHED_PK_FOR_UPDATE',
          severity: 'error',
          field: spec.primaryKey,
          message: `Primary key "${pkVal}" does not exist in baseline/staging (Update mode only modifies matched records).`,
        });
      }
    }

    const hasError = issues.some((i) => i.severity === 'error');
    const hasWarning = issues.some((i) => i.severity === 'warning');
    if (hasWarning) warningRowCount++;

    if (hasError) {
      rejectedRows.push({
        rowIndex,
        primaryKeyValue: pkVal,
        raw: rawRow,
        transformed,
        status: 'rejected',
        operation: 'rejected',
        issues,
      });
    } else {
      acceptedRows.push({
        rowIndex,
        primaryKeyValue: pkVal,
        raw: rawRow,
        transformed,
        status: 'accepted',
        operation,
        issues,
      });
    }
  });

  const requiresOverwriteConfirmation =
    (importMode === 'update' || importMode === 'upsert') &&
    acceptedRows.some((r) => r.operation === 'update');

  const schemaValidationPassed = unmappedRequiredFields.length === 0 && rows.length > 0;
  const primaryKeyValidationPassed =
    !unmappedRequiredFields.some((f) => f.isPrimaryKey) && acceptedRows.every((r) => Boolean(r.primaryKeyValue));
  const referentialIntegrityPassed = acceptedRows.every(
    (r) => !r.issues.some((i) => i.code === 'UNMATCHED_FOREIGN_KEY')
  );

  const blockingReasons: string[] = [];
  if (rows.length === 0) blockingReasons.push('No data rows parsed from file.');
  if (unmappedRequiredFields.length > 0) {
    blockingReasons.push(
      `Unmapped required canonical fields: ${unmappedRequiredFields.map((f) => f.field).join(', ')}.`
    );
  }
  if (acceptedRows.length === 0) {
    blockingReasons.push('Zero valid rows passed validation; resolve rejected rows before staging.');
  }
  if (requiresOverwriteConfirmation && !overwriteConfirmed) {
    blockingReasons.push(
      `${acceptedRows.filter((r) => r.operation === 'update').length} matched record(s) would be updated; explicit overwrite confirmation checkbox is required.`
    );
  }

  const metricImpactPreview = buildStagingMetricImpactPreview(entityId, acceptedRows, bundle, indexed);

  return {
    sourceId,
    entityId,
    importMode,
    totalRows: rows.length,
    acceptedRows,
    rejectedRows,
    warningRowCount,
    missingRequiredCount,
    duplicateInFileCount,
    duplicateBaselineCount,
    matchedExistingCount,
    unmatchedFkCount,
    missingOrderIdCount,
    invalidDateCount,
    invalidCurrencyCount,
    invalidQuantityCount,
    requiresOverwriteConfirmation,
    overwriteConfirmed,
    schemaValidationPassed,
    primaryKeyValidationPassed,
    referentialIntegrityPassed,
    canStageForApproval: blockingReasons.length === 0 && importMode !== 'preview-only',
    blockingReasons,
    metricImpactPreview,
  };
}

export interface RepresentativeMetricReconciliationRow {
  metricId: 'MET-RET-01' | 'MET-RET-02' | 'MET-MKT-02';
  metricLabel: 'Customer Return Rate' | 'COD RTO Rate' | 'Return-Adjusted ROAS';
  beforeNumerator: number;
  beforeDenominator: number;
  beforeValueFormatted: string;
  afterNumerator: number;
  afterDenominator: number;
  afterValueFormatted: string;
  deltaSummary: string;
  calculationGrain: string;
  exclusions: string;
  dataSourceVersion: string;
  customerReturnAndRtoIsolated: boolean;
}

/**
 * Deterministic before/after reconciliation for the three core governed metrics
 * (Customer Return Rate, COD RTO Rate, Return-Adjusted ROAS) under an isolated
 * staging batch preview. Strictly enforces Customer-Initiated Return vs. COD RTO isolation.
 */
export function computeRepresentativeMetricImpactReconciliation(
  entityId: CanonicalImportEntityId,
  acceptedRows: ValidatedImportRow[],
  bundle: AnalyticsBundle,
  indexed: IndexedDataset
): RepresentativeMetricReconciliationRow[] {
  const versionTag = `v${bundle.datasetVersion} (${bundle.seedVersion})`;
  const newInserts = acceptedRows.filter(
    (r) => r.operation === 'insert' || r.operation === 'preview'
  );

  // 1. Customer Return Rate (Order grain: distinct customer-initiated returned orders / eligible delivered orders * 100)
  const crBeforeNum = bundle.returns.customerInitiatedReturnRate.numerator;
  const crBeforeDen = bundle.returns.customerInitiatedReturnRate.denominator;
  let crAddedNum = 0;
  let crAddedDen = 0;

  // 2. COD RTO Rate (Order grain: distinct COD RTO orders / dispatched COD orders * 100)
  const rtoBeforeNum = bundle.returns.rtoRate.numerator;
  const rtoBeforeDen = bundle.returns.rtoRate.denominator;
  let rtoAddedNum = 0;
  let rtoAddedDen = 0;

  // 3. Return-Adjusted ROAS (Paid retained net revenue / sample-aligned paid marketing spend)
  const roasBeforeNum = bundle.marketing.returnAdjustedRoas.numerator;
  const roasBeforeDen = bundle.marketing.returnAdjustedRoas.denominator;
  let roasAddedRev = 0;
  let roasAddedSpend = 0;

  const seenAddedCustReturnOrderIds = new Set<string>();
  const seenAddedRtoOrderIds = new Set<string>();

  if (entityId === 'returns') {
    for (const row of newInserts) {
      const returnTypeRaw = String(row.transformed.returnType ?? '');
      const orderId = String(row.transformed.orderId ?? '');
      const refundAmt =
        typeof row.transformed.refundAmount === 'number' ? row.transformed.refundAmount : 0;

      if (returnTypeRaw === 'Courier RTO') {
        // Strictly isolated to COD RTO only — NEVER modifies Customer Return Rate
        if (orderId && !seenAddedRtoOrderIds.has(orderId)) {
          seenAddedRtoOrderIds.add(orderId);
          rtoAddedNum += 1;
        }
      } else if (returnTypeRaw === 'Customer-Initiated Return') {
        // Strictly isolated to Customer Return Rate only — NEVER modifies COD RTO Rate
        if (orderId && !seenAddedCustReturnOrderIds.has(orderId)) {
          seenAddedCustReturnOrderIds.add(orderId);
          crAddedNum += 1;
        }
        // If order was paid-attributed, deduct customer refund from paid retained net revenue
        if (orderId) {
          const attr = indexed.attributionByOrderId.get(orderId);
          if (
            attr &&
            (attr.attributionClassification === 'Paid Attributed' ||
              attr.attributionClassification === 'Assisted Paid')
          ) {
            roasAddedRev -= refundAmt;
          }
        }
      }
    }
  } else if (entityId === 'orders') {
    for (const row of newInserts) {
      const status = String(row.transformed.orderStatus ?? '');
      const payment = String(row.transformed.paymentMode ?? '');
      if (status === 'Delivered' || status === 'Returned') {
        crAddedDen += 1;
      }
      if (payment === 'COD' && status !== 'Cancelled' && status !== 'Pending') {
        rtoAddedDen += 1;
      }
      if (payment === 'COD' && status === 'RTO') {
        rtoAddedNum += 1;
      }
    }
  } else if (entityId === 'reverseLogistics') {
    for (const row of newInserts) {
      const status = String(row.transformed.reverseStatus ?? '');
      const orderId = String(row.transformed.orderId ?? '');
      const order = orderId ? indexed.orderById.get(orderId) : undefined;
      if (order?.paymentMode === 'COD' && status === 'RTO') {
        rtoAddedNum += 1;
      }
    }
  } else if (entityId === 'campaigns') {
    for (const row of newInserts) {
      const spend = typeof row.transformed.spend === 'number' ? row.transformed.spend : 0;
      // Align staged campaign spend using the governed FIN-ASSUMP-01 sample-scale factor
      roasAddedSpend += spend * 0.076708;
    }
  }

  const crAfterNum = crBeforeNum + crAddedNum;
  const crAfterDen = crBeforeDen + crAddedDen;
  const crBeforeVal = crBeforeDen > 0 ? (crBeforeNum / crBeforeDen) * 100 : null;
  const crAfterVal = crAfterDen > 0 ? (crAfterNum / crAfterDen) * 100 : null;
  const crDeltaPp = crBeforeVal !== null && crAfterVal !== null ? crAfterVal - crBeforeVal : 0;

  const rtoAfterNum = rtoBeforeNum + rtoAddedNum;
  const rtoAfterDen = rtoBeforeDen + rtoAddedDen;
  const rtoBeforeVal = rtoBeforeDen > 0 ? (rtoBeforeNum / rtoBeforeDen) * 100 : null;
  const rtoAfterVal = rtoAfterDen > 0 ? (rtoAfterNum / rtoAfterDen) * 100 : null;
  const rtoDeltaPp = rtoBeforeVal !== null && rtoAfterVal !== null ? rtoAfterVal - rtoBeforeVal : 0;

  const roasAfterNum = Math.max(0, roasBeforeNum + roasAddedRev);
  const roasAfterDen = roasBeforeDen + roasAddedSpend;
  const roasBeforeVal = roasBeforeDen > 0 ? roasBeforeNum / roasBeforeDen : null;
  const roasAfterVal = roasAfterDen > 0 ? roasAfterNum / roasAfterDen : null;
  const roasDelta = roasBeforeVal !== null && roasAfterVal !== null ? roasAfterVal - roasBeforeVal : 0;

  return [
    {
      metricId: 'MET-RET-01',
      metricLabel: 'Customer Return Rate',
      beforeNumerator: crBeforeNum,
      beforeDenominator: crBeforeDen,
      beforeValueFormatted: crBeforeVal !== null ? `${crBeforeVal.toFixed(1)}%` : 'N/A',
      afterNumerator: crAfterNum,
      afterDenominator: crAfterDen,
      afterValueFormatted: crAfterVal !== null ? `${crAfterVal.toFixed(1)}%` : 'N/A',
      deltaSummary: `${crDeltaPp >= 0 ? '+' : ''}${crDeltaPp.toFixed(2)} pp`,
      calculationGrain: 'Order Grain (distinct returned orderId ÷ eligible delivered orders)',
      exclusions: 'Excludes Courier COD RTO, Cancelled, Pending, and In-Transit orders',
      dataSourceVersion: versionTag,
      customerReturnAndRtoIsolated: true,
    },
    {
      metricId: 'MET-RET-02',
      metricLabel: 'COD RTO Rate',
      beforeNumerator: rtoBeforeNum,
      beforeDenominator: rtoBeforeDen,
      beforeValueFormatted: rtoBeforeVal !== null ? `${rtoBeforeVal.toFixed(1)}%` : 'N/A',
      afterNumerator: rtoAfterNum,
      afterDenominator: rtoAfterDen,
      afterValueFormatted: rtoAfterVal !== null ? `${rtoAfterVal.toFixed(1)}%` : 'N/A',
      deltaSummary: `${rtoDeltaPp >= 0 ? '+' : ''}${rtoDeltaPp.toFixed(2)} pp`,
      calculationGrain: 'Order Grain (distinct COD RTO orders ÷ dispatched COD orders)',
      exclusions: 'Excludes Prepaid orders, Cancelled orders, and Customer-Initiated Returns',
      dataSourceVersion: versionTag,
      customerReturnAndRtoIsolated: true,
    },
    {
      metricId: 'MET-MKT-02',
      metricLabel: 'Return-Adjusted ROAS',
      beforeNumerator: Math.round(roasBeforeNum),
      beforeDenominator: Math.round(roasBeforeDen),
      beforeValueFormatted: roasBeforeVal !== null ? `${roasBeforeVal.toFixed(2)}×` : 'N/A',
      afterNumerator: Math.round(roasAfterNum),
      afterDenominator: Math.round(roasAfterDen),
      afterValueFormatted: roasAfterVal !== null ? `${roasAfterVal.toFixed(2)}×` : 'N/A',
      deltaSummary: `${roasDelta >= 0 ? '+' : ''}${roasDelta.toFixed(3)}×`,
      calculationGrain: 'Paid-Attributed Order & Campaign Grain (FIN-ASSUMP-01 scaled spend)',
      exclusions: 'Excludes Organic, Direct, Missing UTM, Unresolved Attribution, Cancelled, RTO & Refunded Revenue',
      dataSourceVersion: versionTag,
      customerReturnAndRtoIsolated: true,
    },
  ];
}

function buildStagingMetricImpactPreview(
  entityId: CanonicalImportEntityId,
  acceptedRows: ValidatedImportRow[],
  bundle: AnalyticsBundle,
  indexed: IndexedDataset
): MetricImpactPreviewItem[] {
  const newInserts = acceptedRows.filter((r) => r.operation === 'insert' || r.operation === 'preview');
  const updates = acceptedRows.filter((r) => r.operation === 'update');
  const repMetrics = computeRepresentativeMetricImpactReconciliation(
    entityId,
    acceptedRows,
    bundle,
    indexed
  );
  const versionTag = `v${bundle.datasetVersion} (${bundle.seedVersion})`;

  const repItems: MetricImpactPreviewItem[] = repMetrics.map((m) => {
    const isCurrency = m.metricId === 'MET-MKT-02';
    const fmt = (n: number) =>
      isCurrency ? `₹${n.toLocaleString('en-IN')}` : n.toLocaleString('en-IN');
    return {
      metricLabel: `${m.metricLabel} (${m.metricId})`,
      beforeValue: m.beforeValueFormatted,
      afterPreviewValue: m.afterValueFormatted,
      deltaSummary: m.deltaSummary,
      beforeNumerator: fmt(m.beforeNumerator),
      beforeDenominator: fmt(m.beforeDenominator),
      afterNumerator: fmt(m.afterNumerator),
      afterDenominator: fmt(m.afterDenominator),
      calculationGrain: m.calculationGrain,
      exclusions: m.exclusions,
      dataSourceVersion: m.dataSourceVersion,
      impactNote:
        'Isolated staging preview only — active v2.1.0 AnalyticsBundle remains immutable; Customer Returns & COD RTO stay strictly separated.',
    };
  });

  if (entityId === 'orders') {
    const addedOrders = newInserts.length;
    const addedValue = newInserts.reduce(
      (sum, r) => sum + (typeof r.transformed.netOrderValue === 'number' ? r.transformed.netOrderValue : 0),
      0
    );
    const beforeOrders = bundle.commerce.totalOrders;
    const beforeRev = bundle.commerce.netOrderValue;
    return [
      {
        metricLabel: 'Active Window Orders',
        beforeValue: beforeOrders.toLocaleString('en-IN'),
        afterPreviewValue: (beforeOrders + addedOrders).toLocaleString('en-IN'),
        deltaSummary: `+${addedOrders} new / ${updates.length} updated`,
        calculationGrain: 'Order Grain',
        dataSourceVersion: versionTag,
        impactNote: 'Preview only — active v2.1.0 AnalyticsBundle remains immutable.',
      },
      {
        metricLabel: 'Net Order Value (INR)',
        beforeValue: `₹${Math.round(beforeRev).toLocaleString('en-IN')}`,
        afterPreviewValue: `₹${Math.round(beforeRev + addedValue).toLocaleString('en-IN')}`,
        deltaSummary: `+₹${Math.round(addedValue).toLocaleString('en-IN')}`,
        calculationGrain: 'Order Grain (Net Order Value)',
        dataSourceVersion: versionTag,
        impactNote: 'Calculated strictly in staging sandbox without mutating synthetic baseline.',
      },
      ...repItems,
    ];
  }

  if (entityId === 'supportTickets') {
    const beforeTotal = indexed.dataset.supportTickets.length;
    const beforeMissing = indexed.dataset.supportTickets.filter((t) => !t.orderId).length;
    const addedMissing = newInserts.filter((r) => !r.transformed.orderId).length;
    const beforeCov = beforeTotal > 0 ? ((beforeTotal - beforeMissing) / beforeTotal) * 100 : 100;
    const afterTotal = beforeTotal + newInserts.length;
    const afterCov =
      afterTotal > 0 ? ((afterTotal - (beforeMissing + addedMissing)) / afterTotal) * 100 : 100;
    return [
      {
        metricLabel: 'Total Support Tickets',
        beforeValue: beforeTotal.toLocaleString('en-IN'),
        afterPreviewValue: afterTotal.toLocaleString('en-IN'),
        deltaSummary: `+${newInserts.length} new / ${updates.length} updated`,
        calculationGrain: 'Support Ticket Grain (ticketId)',
        dataSourceVersion: versionTag,
        impactNote: 'Pre-return ticket ingestion queued in isolated staging.',
      },
      {
        metricLabel: 'Order-ID Linkage Coverage',
        beforeValue: `${beforeCov.toFixed(1)}%`,
        afterPreviewValue: `${afterCov.toFixed(1)}%`,
        deltaSummary: `${(afterCov - beforeCov) >= 0 ? '+' : ''}${(afterCov - beforeCov).toFixed(2)} pp`,
        beforeNumerator: (beforeTotal - beforeMissing).toLocaleString('en-IN'),
        beforeDenominator: beforeTotal.toLocaleString('en-IN'),
        afterNumerator: (afterTotal - (beforeMissing + addedMissing)).toLocaleString('en-IN'),
        afterDenominator: afterTotal.toLocaleString('en-IN'),
        calculationGrain: 'Support Ticket Grain',
        exclusions: 'Missing Order ID tickets tracked separately as Completeness Warnings',
        dataSourceVersion: versionTag,
        impactNote: `${addedMissing} staged ticket(s) have missing Order ID (flagged as Completeness Warning).`,
      },
      ...repItems,
    ];
  }

  if (entityId === 'qcInspections') {
    const beforeQc = bundle.operations.qcCompletedCount;
    const beforeGradeA = bundle.operations.gradeACount;
    const addedGradeA = newInserts.filter((r) => r.transformed.qcGrade === 'Grade A').length;
    const beforeShare = beforeQc > 0 ? (beforeGradeA / beforeQc) * 100 : 0;
    const afterQc = beforeQc + newInserts.length;
    const afterShare = afterQc > 0 ? ((beforeGradeA + addedGradeA) / afterQc) * 100 : 0;
    return [
      {
        metricLabel: 'QC Inspected Returns',
        beforeValue: beforeQc.toLocaleString('en-IN'),
        afterPreviewValue: afterQc.toLocaleString('en-IN'),
        deltaSummary: `+${newInserts.length} new / ${updates.length} updated`,
        calculationGrain: 'QC Inspection Grain (qcId)',
        dataSourceVersion: versionTag,
        impactNote: 'Warehouse dock QC batch preview (baseline unchanged).',
      },
      {
        metricLabel: 'QC Grade A Share',
        beforeValue: `${beforeShare.toFixed(1)}%`,
        afterPreviewValue: `${afterShare.toFixed(1)}%`,
        deltaSummary: `${(afterShare - beforeShare) >= 0 ? '+' : ''}${(afterShare - beforeShare).toFixed(2)} pp`,
        beforeNumerator: beforeGradeA.toLocaleString('en-IN'),
        beforeDenominator: beforeQc.toLocaleString('en-IN'),
        afterNumerator: (beforeGradeA + addedGradeA).toLocaleString('en-IN'),
        afterDenominator: afterQc.toLocaleString('en-IN'),
        calculationGrain: 'Completed QC Inspection Grain',
        exclusions: 'Excludes returns awaiting pickup, in reverse transit, or pending QC',
        dataSourceVersion: versionTag,
        impactNote: `${addedGradeA} of ${newInserts.length} staged inspections graded Grade A.`,
      },
      ...repItems,
    ];
  }

  return [
    {
      metricLabel: `Canonical ${getCanonicalEntitySpec(entityId).label} Records`,
      beforeValue: String(
        indexed.dataset[getCanonicalEntitySpec(entityId).backingEntityKey].length
      ),
      afterPreviewValue: String(
        indexed.dataset[getCanonicalEntitySpec(entityId).backingEntityKey].length + newInserts.length
      ),
      deltaSummary: `+${newInserts.length} new / ${updates.length} matched updates`,
      calculationGrain: `${getCanonicalEntitySpec(entityId).label} Grain (${getCanonicalEntitySpec(entityId).primaryKey})`,
      dataSourceVersion: versionTag,
      impactNote: 'Isolated staging impact preview; v2.1.0 synthetic baseline preserved.',
    },
    ...repItems,
  ];
}

// ============================================================================
// 9. STAGING-TO-PRODUCTION WORKFLOW STATE MACHINE (SECTION 10)
// ============================================================================

const VALID_STAGING_TRANSITIONS: Record<StagingBatchStage, StagingBatchStage[]> = {
  Uploaded: ['Parsed', 'Rejected'],
  Parsed: ['Mapped', 'Rejected'],
  Mapped: ['Validated', 'Rejected'],
  Validated: ['Awaiting Approval', 'Rejected'],
  'Awaiting Approval': ['Approved', 'Rejected'],
  Approved: ['Imported'],
  Rejected: [],
  Imported: [],
};

export function isValidStagingStageTransition(
  from: StagingBatchStage,
  to: StagingBatchStage
): boolean {
  return VALID_STAGING_TRANSITIONS[from].includes(to);
}

export function createStagingBatch(params: {
  batchIndex: number;
  sourceName: string;
  fileName: string;
  fileFormat: 'csv' | 'xlsx';
  validation: ImportValidationPreview;
  actorRole: GovernanceRole;
  timestamp?: string;
}): StagingBatch {
  const ts = params.timestamp ?? '2026-11-26 22:45 IST';
  const spec = getCanonicalEntitySpec(params.validation.entityId);
  const actor = `Simulated Role: ${params.actorRole}`;
  const readyForApproval = params.validation.canStageForApproval;
  const finalInitialStage: StagingBatchStage = readyForApproval ? 'Awaiting Approval' : 'Validated';

  const history: StagingBatch['stageHistory'] = [
    { stage: 'Uploaded', timestamp: ts, actor, note: `Uploaded ${params.fileName} (${params.fileFormat.toUpperCase()})` },
    { stage: 'Parsed', timestamp: ts, actor, note: `Parsed ${params.validation.totalRows} raw row(s).` },
    { stage: 'Mapped', timestamp: ts, actor, note: `Mapped to canonical ${spec.label}.` },
    {
      stage: 'Validated',
      timestamp: ts,
      actor,
      note: `${params.validation.acceptedRows.length} accepted, ${params.validation.rejectedRows.length} rejected.`,
    },
  ];

  if (readyForApproval) {
    history.push({
      stage: 'Awaiting Approval',
      timestamp: ts,
      actor,
      note: 'Passed schema, PK, and FK checks. Awaiting explicit approval with metric-impact preview.',
    });
  }

  return {
    batchId: `STG-${String(params.batchIndex + 101).padStart(4, '0')}`,
    createdAt: ts,
    updatedAt: ts,
    sourceId: params.validation.sourceId,
    sourceName: params.sourceName,
    entityId: params.validation.entityId,
    entityLabel: spec.label,
    fileName: params.fileName,
    fileFormat: params.fileFormat,
    importMode: params.validation.importMode,
    stage: finalInitialStage,
    stageHistory: history,
    validation: params.validation,
    isStagingIsolated: true,
  };
}

export function approveAndPromoteStagingBatch(
  batch: StagingBatch,
  params: {
    actorRole: GovernanceRole;
    permissionMatrix: RolePermissionMatrix;
    approvalNote: string;
    timestamp?: string;
  }
): { batch: StagingBatch; error?: string } {
  if (!hasRolePermission(params.permissionMatrix, params.actorRole, 'approve_imports')) {
    return {
      batch,
      error: `Role "${params.actorRole}" does not have the "Approve imports" permission.`,
    };
  }
  if (batch.stage !== 'Awaiting Approval') {
    return {
      batch,
      error: `Batch ${batch.batchId} must be in "Awaiting Approval" stage before approval (current: ${batch.stage}).`,
    };
  }
  if (
    !batch.validation.schemaValidationPassed ||
    !batch.validation.primaryKeyValidationPassed ||
    !batch.validation.referentialIntegrityPassed
  ) {
    return {
      batch,
      error: 'Cannot approve batch with failed schema, primary-key, or referential-integrity gates.',
    };
  }
  if (batch.validation.requiresOverwriteConfirmation && !batch.validation.overwriteConfirmed) {
    return {
      batch,
      error: 'Explicit overwrite confirmation is required before promoting matched record updates.',
    };
  }

  const ts = params.timestamp ?? '2026-11-26 22:50 IST';
  const actor = `Simulated Role: ${params.actorRole}`;

  return {
    batch: {
      ...batch,
      stage: 'Imported',
      updatedAt: ts,
      approvalNote: params.approvalNote.trim() || 'Approved after metric-impact preview review.',
      approvedBy: actor,
      stageHistory: [
        ...batch.stageHistory,
        {
          stage: 'Approved',
          timestamp: ts,
          actor,
          note: params.approvalNote.trim() || 'Explicit approval granted.',
        },
        {
          stage: 'Imported',
          timestamp: ts,
          actor,
          note: `Promoted ${batch.validation.acceptedRows.length} validated record(s) into isolated Staging Sandbox Overlay (v2.1.0 synthetic baseline unchanged).`,
        },
      ],
    },
  };
}

export function rejectStagingBatch(
  batch: StagingBatch,
  params: {
    actorRole: GovernanceRole;
    reason: string;
    permissionMatrix?: RolePermissionMatrix;
    timestamp?: string;
  }
): { batch: StagingBatch; error?: string } {
  if (
    params.permissionMatrix &&
    !hasRolePermission(params.permissionMatrix, params.actorRole, 'approve_imports')
  ) {
    return {
      batch,
      error: `Role "${params.actorRole}" does not have the "Approve imports" permission to reject staging batches.`,
    };
  }
  if (!isValidStagingStageTransition(batch.stage, 'Rejected')) {
    return {
      batch,
      error: `Batch ${batch.batchId} in stage "${batch.stage}" cannot be rejected.`,
    };
  }
  const ts = params.timestamp ?? '2026-11-26 22:50 IST';
  const actor = `Simulated Role: ${params.actorRole}`;
  return {
    batch: {
      ...batch,
      stage: 'Rejected',
      updatedAt: ts,
      rejectionReason: params.reason.trim() || 'Rejected during staging governance review.',
      stageHistory: [
        ...batch.stageHistory,
        {
          stage: 'Rejected',
          timestamp: ts,
          actor,
          note: params.reason.trim() || 'Rejected during staging governance review.',
        },
      ],
    },
  };
}

// ============================================================================
// 10. DATA QUALITY & RECONCILIATION ENGINE (5 CATEGORIES × 15 RULES — SEC 7)
// ============================================================================

export function computeDataQualityRules(
  indexed: IndexedDataset,
  slice: FilteredAnalyticsSlice,
  stagingBatches: StagingBatch[],
  qualityOverrides: Record<string, string> = {}
): { rules: DataQualityRuleResult[]; health: IntegrationHealthBreakdown } {
  const ds = indexed.dataset;

  const stagedRejectedDuplicates = stagingBatches.reduce(
    (sum, b) => sum + b.validation.duplicateInFileCount + b.validation.duplicateBaselineCount,
    0
  );
  const stagedRejectedFks = stagingBatches.reduce((sum, b) => sum + b.validation.unmatchedFkCount, 0);
  const stagedInvalidDates = stagingBatches.reduce((sum, b) => sum + b.validation.invalidDateCount, 0);
  const stagedInvalidCurrency = stagingBatches.reduce(
    (sum, b) => sum + b.validation.invalidCurrencyCount,
    0
  );
  const stagedInvalidQty = stagingBatches.reduce(
    (sum, b) => sum + b.validation.invalidQuantityCount,
    0
  );

  // Rule 1: Missing primary keys
  const missingPks =
    ds.orders.filter((o) => !o.orderId).length +
    ds.customers.filter((c) => !c.customerId).length +
    ds.returns.filter((r) => !r.returnId).length;
  const totalPkChecked = ds.orders.length + ds.customers.length + ds.returns.length;

  // Rule 2: Duplicate primary keys (baseline + staging rejected duplicates)
  const baselineDupOrders = ds.orders.length - new Set(ds.orders.map((o) => o.orderId)).size;
  const baselineDupCustomers =
    ds.customers.length - new Set(ds.customers.map((c) => c.customerId)).size;
  const totalDuplicates = baselineDupOrders + baselineDupCustomers + stagedRejectedDuplicates;

  // Rule 3: Missing Order IDs in Support Tickets (Active window)
  const activeTickets = slice.tickets;
  const missingOrderIdTickets = activeTickets.filter((t) => !t.orderId);

  // Rule 4: Unmatched Customer IDs
  const unmatchedCustomerOrders = ds.orders.filter((o) => !indexed.customerById.has(o.customerId));

  // Rule 5: Unmatched Product SKUs
  const unmatchedProductLines = ds.orderLineItems.filter((li) => !indexed.productById.has(li.productId));

  // Rule 6: Missing Attribution IDs
  const ordersWithoutAttribution = slice.orders.filter((o) => !indexed.attributionByOrderId.has(o.orderId));

  // Rule 7: Missing UTM Parameters (Active window)
  const activeAttributions = slice.orders
    .map((o) => indexed.attributionByOrderId.get(o.orderId))
    .filter((a): a is NonNullable<typeof a> => Boolean(a));
  const missingUtmRecords = activeAttributions.filter(
    (a) => a.attributionClassification === 'Missing UTM' || a.attributionClassification === 'Unknown / Unresolved'
  );

  // Rule 8: Missing Return Reasons
  const missingReturnReasons = slice.returns.filter(
    (r) => !r.returnReasonCategory || r.returnReasonText.trim() === ''
  );

  // Rule 9: Invalid Dates
  const invalidBaselineDates = slice.orders.filter((o) => !parseStrictDateValue(o.orderDate).valid);

  // Rule 10: Invalid Currency Values
  const invalidCurrencyOrders = slice.orders.filter(
    (o) => !Number.isFinite(o.netOrderValue) || o.netOrderValue < 0 || !Number.isFinite(o.grossOrderValue)
  );

  // Rule 11: Negative or Impossible Quantities
  const impossibleQtyLines = slice.lineItems.filter((li) => !Number.isInteger(li.quantity) || li.quantity <= 0);

  // Rule 12: Invalid Lifecycle Transitions (e.g., Delivered order with RTO status, or return before order date)
  const invalidLifecycleReturns = slice.returns.filter((r) => {
    const ord = indexed.orderById.get(r.orderId);
    if (!ord) return true;
    return r.returnInitiatedDate < ord.orderDate;
  });

  // Rule 13: Orphaned Return Records
  const orphanedReturns = ds.returns.filter(
    (r) => !indexed.orderById.has(r.orderId) || !indexed.lineItemById.has(r.lineItemId)
  );

  // Rule 14: Orphaned QC Inspections
  const returnIdSet = new Set(ds.returns.map((r) => r.returnId));
  const orphanedQc = ds.qcInspections.filter((q) => !returnIdSet.has(q.returnId));

  // Rule 15: Unmatched Refund Records (refund > line revenue or refund on non-existent order)
  const unmatchedRefunds = slice.returns.filter((r) => {
    const ord = indexed.orderById.get(r.orderId);
    if (!ord) return true;
    return r.refundAmount < 0 || r.refundAmount > ord.grossOrderValue + 1;
  });

  const makePct = (num: number, den: number) =>
    den > 0 ? Number(((num / den) * 100).toFixed(2)) : 0;

  const rules: DataQualityRuleResult[] = [
    {
      ruleId: 'DQ-CMP-01',
      ruleName: 'Missing Primary Keys',
      category: 'Completeness',
      entityKey: 'orders',
      entityLabel: 'Orders / Customers / Returns',
      affectedRecords: missingPks,
      denominator: totalPkChecked,
      percentage: makePct(missingPks, totalPkChecked),
      severity: missingPks > 0 ? 'Critical' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: [],
      recommendedResolution: 'Reject null primary keys during Step 6 staging validation.',
      governanceMetricRef: 'RECON-PK-01',
      overrideNote: qualityOverrides['DQ-CMP-01'],
    },
    {
      ruleId: 'DQ-UNQ-01',
      ruleName: 'Duplicate Primary Keys',
      category: 'Uniqueness',
      entityKey: 'orders',
      entityLabel: 'Orders & Staging Batches',
      affectedRecords: totalDuplicates,
      denominator: ds.orders.length + ds.customers.length,
      percentage: makePct(totalDuplicates, ds.orders.length + ds.customers.length),
      severity: totalDuplicates > 0 ? 'Warning' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: [],
      recommendedResolution:
        'Use Upsert mode with documented primary keys or quarantine intra-file duplicates prior to approval.',
      governanceMetricRef: 'RECON-UNQ-01',
      overrideNote: qualityOverrides['DQ-UNQ-01'],
    },
    {
      ruleId: 'DQ-CMP-02',
      ruleName: 'Missing Order IDs in Support Tickets',
      category: 'Completeness',
      entityKey: 'supportTickets',
      entityLabel: 'Support Tickets (Freshdesk)',
      affectedRecords: missingOrderIdTickets.length,
      denominator: activeTickets.length,
      percentage: makePct(missingOrderIdTickets.length, activeTickets.length),
      severity: 'Intentional Synthetic Scenario',
      isIntentionalSyntheticScenario: true,
      intentionalScenarioExplanation:
        'Intentional discovery-call scenario: Breltz CX agents frequently log Freshdesk/Google Sheet notes without Order IDs. Tracked as a completeness gap rather than a broken pipeline error.',
      exampleRecordIds: missingOrderIdTickets.slice(0, 4).map((t) => t.ticketId),
      recommendedResolution:
        'Make Order ID mandatory on Freshdesk ticket forms and enable Shopify order lookup widget for CX agents.',
      governanceMetricRef: 'MET-CX-LINKAGE',
      overrideNote: qualityOverrides['DQ-CMP-02'],
    },
    {
      ruleId: 'DQ-REF-01',
      ruleName: 'Unmatched Customer IDs',
      category: 'Referential Integrity',
      entityKey: 'orders',
      entityLabel: 'Orders → Customers',
      affectedRecords: unmatchedCustomerOrders.length + stagedRejectedFks,
      denominator: ds.orders.length,
      percentage: makePct(unmatchedCustomerOrders.length + stagedRejectedFks, ds.orders.length),
      severity: unmatchedCustomerOrders.length > 0 ? 'Critical' : stagedRejectedFks > 0 ? 'Warning' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: unmatchedCustomerOrders.slice(0, 4).map((o) => o.orderId),
      recommendedResolution: 'Ingest Customers before Orders or block orphan customer foreign keys in staging.',
      governanceMetricRef: 'RECON-FK-CUST',
      overrideNote: qualityOverrides['DQ-REF-01'],
    },
    {
      ruleId: 'DQ-REF-02',
      ruleName: 'Unmatched Product SKUs',
      category: 'Referential Integrity',
      entityKey: 'orderLineItems',
      entityLabel: 'Order Line Items → Products',
      affectedRecords: unmatchedProductLines.length,
      denominator: ds.orderLineItems.length,
      percentage: makePct(unmatchedProductLines.length, ds.orderLineItems.length),
      severity: unmatchedProductLines.length > 0 ? 'Critical' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: unmatchedProductLines.slice(0, 4).map((li) => li.lineItemId),
      recommendedResolution: 'Sync canonical SKU master from Shopify/Unicommerce before ingesting line items.',
      governanceMetricRef: 'RECON-FK-SKU',
      overrideNote: qualityOverrides['DQ-REF-02'],
    },
    {
      ruleId: 'DQ-CMP-03',
      ruleName: 'Missing Attribution IDs',
      category: 'Completeness',
      entityKey: 'attributions',
      entityLabel: 'Orders → Attribution',
      affectedRecords: ordersWithoutAttribution.length,
      denominator: slice.orders.length,
      percentage: makePct(ordersWithoutAttribution.length, slice.orders.length),
      severity: ordersWithoutAttribution.length > 0 ? 'Warning' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: ordersWithoutAttribution.slice(0, 4).map((o) => o.orderId),
      recommendedResolution: 'Ensure every order creates a governed Attribution row (explicitly classifying Unresolved rather than omitting).',
      governanceMetricRef: 'MET-MKT-COV',
      overrideNote: qualityOverrides['DQ-CMP-03'],
    },
    {
      ruleId: 'DQ-CMP-04',
      ruleName: 'Missing UTM Parameters & Unresolved Attribution',
      category: 'Completeness',
      entityKey: 'attributions',
      entityLabel: 'Attribution (Shopify / Paid Ads)',
      affectedRecords: missingUtmRecords.length,
      denominator: activeAttributions.length,
      percentage: makePct(missingUtmRecords.length, activeAttributions.length),
      severity: 'Intentional Synthetic Scenario',
      isIntentionalSyntheticScenario: true,
      intentionalScenarioExplanation:
        'Intentional discovery-call scenario: Shopify UTM capture gaps (~40% historical coverage challenge) are explicitly preserved as "Missing UTM" / "Unknown / Unresolved" and NEVER silently rolled into Organic.',
      exampleRecordIds: missingUtmRecords.slice(0, 4).map((a) => a.attributionId),
      recommendedResolution:
        'Enforce standardized UTM templates across Meta Advantage+ & Google Ads and persist first-party click IDs through Shopify checkout.',
      governanceMetricRef: 'MET-MKT-UTM',
      overrideNote: qualityOverrides['DQ-CMP-04'],
    },
    {
      ruleId: 'DQ-CMP-05',
      ruleName: 'Missing Return Reasons',
      category: 'Completeness',
      entityKey: 'returns',
      entityLabel: 'Returns',
      affectedRecords: missingReturnReasons.length,
      denominator: slice.returns.length,
      percentage: makePct(missingReturnReasons.length, slice.returns.length),
      severity: missingReturnReasons.length > 0 ? 'Warning' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: missingReturnReasons.slice(0, 4).map((r) => r.returnId),
      recommendedResolution: 'Replace vague "Didn’t like product" defaults with structured sub-reasons in Shopify returns portal.',
      governanceMetricRef: 'MET-RET-REASON',
      overrideNote: qualityOverrides['DQ-CMP-05'],
    },
    {
      ruleId: 'DQ-VAL-01',
      ruleName: 'Invalid Dates',
      category: 'Validity',
      entityKey: 'orders',
      entityLabel: 'Orders & Staged Imports',
      affectedRecords: invalidBaselineDates.length + stagedInvalidDates,
      denominator: slice.orders.length,
      percentage: makePct(invalidBaselineDates.length + stagedInvalidDates, slice.orders.length),
      severity: invalidBaselineDates.length > 0 ? 'Critical' : stagedInvalidDates > 0 ? 'Warning' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: invalidBaselineDates.slice(0, 4).map((o) => o.orderId),
      recommendedResolution: 'Enforce strict calendar validation (YYYY-MM-DD in IST) and reject impossible dates at staging.',
      governanceMetricRef: 'RECON-DATE-01',
      overrideNote: qualityOverrides['DQ-VAL-01'],
    },
    {
      ruleId: 'DQ-VAL-02',
      ruleName: 'Invalid Currency Values',
      category: 'Validity',
      entityKey: 'orders',
      entityLabel: 'Orders & Financial Fields',
      affectedRecords: invalidCurrencyOrders.length + stagedInvalidCurrency,
      denominator: slice.orders.length,
      percentage: makePct(invalidCurrencyOrders.length + stagedInvalidCurrency, slice.orders.length),
      severity: invalidCurrencyOrders.length > 0 ? 'Critical' : stagedInvalidCurrency > 0 ? 'Warning' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: invalidCurrencyOrders.slice(0, 4).map((o) => o.orderId),
      recommendedResolution: 'Strip ₹ symbols/commas deterministically and reject malformed or negative revenue strings.',
      governanceMetricRef: 'FIN-ASSUMP-02',
      overrideNote: qualityOverrides['DQ-VAL-02'],
    },
    {
      ruleId: 'DQ-VAL-03',
      ruleName: 'Negative or Impossible Quantities',
      category: 'Validity',
      entityKey: 'orderLineItems',
      entityLabel: 'Order Line Items',
      affectedRecords: impossibleQtyLines.length + stagedInvalidQty,
      denominator: slice.lineItems.length,
      percentage: makePct(impossibleQtyLines.length + stagedInvalidQty, slice.lineItems.length),
      severity: impossibleQtyLines.length > 0 ? 'Critical' : stagedInvalidQty > 0 ? 'Warning' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: impossibleQtyLines.slice(0, 4).map((li) => li.lineItemId),
      recommendedResolution: 'Block quantity <= 0 or non-integer line quantities before staging approval.',
      governanceMetricRef: 'RECON-QTY-01',
      overrideNote: qualityOverrides['DQ-VAL-03'],
    },
    {
      ruleId: 'DQ-CON-01',
      ruleName: 'Invalid Lifecycle Transitions',
      category: 'Consistency',
      entityKey: 'returns',
      entityLabel: 'Returns vs. Order Chronology',
      affectedRecords: invalidLifecycleReturns.length,
      denominator: slice.returns.length,
      percentage: makePct(invalidLifecycleReturns.length, slice.returns.length),
      severity: invalidLifecycleReturns.length > 0 ? 'Critical' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: invalidLifecycleReturns.slice(0, 4).map((r) => r.returnId),
      recommendedResolution: 'Validate orderDate <= dispatchDate <= deliveryDate <= returnInitiatedDate across Unicommerce & Shopify.',
      governanceMetricRef: 'RECON-LIFE-01',
      overrideNote: qualityOverrides['DQ-CON-01'],
    },
    {
      ruleId: 'DQ-REF-03',
      ruleName: 'Orphaned Return Records',
      category: 'Referential Integrity',
      entityKey: 'returns',
      entityLabel: 'Returns → Orders & Line Items',
      affectedRecords: orphanedReturns.length,
      denominator: ds.returns.length,
      percentage: makePct(orphanedReturns.length, ds.returns.length),
      severity: orphanedReturns.length > 0 ? 'Critical' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: orphanedReturns.slice(0, 4).map((r) => r.returnId),
      recommendedResolution: 'Require matching Order ID and Line Item ID before admitting return records.',
      governanceMetricRef: 'RECON-RET-GRAIN',
      overrideNote: qualityOverrides['DQ-REF-03'],
    },
    {
      ruleId: 'DQ-REF-04',
      ruleName: 'Orphaned QC Inspections',
      category: 'Referential Integrity',
      entityKey: 'qcInspections',
      entityLabel: 'QC Inspections → Returns',
      affectedRecords: orphanedQc.length,
      denominator: ds.qcInspections.length,
      percentage: makePct(orphanedQc.length, ds.qcInspections.length),
      severity: orphanedQc.length > 0 ? 'Critical' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: orphanedQc.slice(0, 4).map((q) => q.inspectionId),
      recommendedResolution: 'Quarantine warehouse QC rows whose returnId is missing from canonical Returns.',
      governanceMetricRef: 'RECON-QC-01',
      overrideNote: qualityOverrides['DQ-REF-04'],
    },
    {
      ruleId: 'DQ-CON-02',
      ruleName: 'Unmatched Refund Records',
      category: 'Consistency',
      entityKey: 'returns',
      entityLabel: 'Refunds vs. Gross Order Value',
      affectedRecords: unmatchedRefunds.length,
      denominator: slice.returns.length,
      percentage: makePct(unmatchedRefunds.length, slice.returns.length),
      severity: unmatchedRefunds.length > 0 ? 'Critical' : 'Passed',
      isIntentionalSyntheticScenario: false,
      exampleRecordIds: unmatchedRefunds.slice(0, 4).map((r) => r.returnId),
      recommendedResolution: 'Reconcile gateway refund disbursements against return line revenue before closing financial periods.',
      governanceMetricRef: 'FIN-ASSUMP-03',
      overrideNote: qualityOverrides['DQ-CON-02'],
    },
  ];

  // Transparent Integration Health Score (strictly separated from business KPIs)
  // Weights: Completeness 20%, Uniqueness 20%, Referential Integrity 25%, Validity 20%, Consistency 15%
  const avgCompletenessGap =
    (makePct(missingOrderIdTickets.length, activeTickets.length) +
      makePct(missingUtmRecords.length, activeAttributions.length)) /
    2;
  const completenessScore = Math.max(0, Math.min(100, Number((100 - avgCompletenessGap).toFixed(1))));
  const uniquenessScore =
    totalDuplicates === 0 ? 100 : Math.max(70, Number((100 - totalDuplicates * 2.5).toFixed(1)));
  const refIntegrityScore =
    unmatchedCustomerOrders.length + unmatchedProductLines.length + orphanedReturns.length + orphanedQc.length === 0
      ? stagedRejectedFks > 0
        ? 98.0
        : 100
      : 82.0;
  const validityScore =
    invalidBaselineDates.length + invalidCurrencyOrders.length + impossibleQtyLines.length === 0
      ? stagedInvalidDates + stagedInvalidCurrency + stagedInvalidQty > 0
        ? 97.5
        : 100
      : 85.0;
  const consistencyScore =
    invalidLifecycleReturns.length + unmatchedRefunds.length === 0 ? 100 : 88.0;

  const components: IntegrationHealthBreakdown['components'] = [
    {
      category: 'Completeness',
      weightPct: 20,
      score: completenessScore,
      weightedContribution: Number(((completenessScore * 20) / 100).toFixed(1)),
      note: 'Reflects intentional Missing Order ID & Missing UTM gaps in active window.',
    },
    {
      category: 'Uniqueness',
      weightPct: 20,
      score: uniquenessScore,
      weightedContribution: Number(((uniquenessScore * 20) / 100).toFixed(1)),
      note: 'Zero duplicate primary keys in baseline; staging duplicates quarantined.',
    },
    {
      category: 'Referential Integrity',
      weightPct: 25,
      score: refIntegrityScore,
      weightedContribution: Number(((refIntegrityScore * 25) / 100).toFixed(1)),
      note: '100% intact PK/FK graph across all 13 canonical baseline tables.',
    },
    {
      category: 'Validity',
      weightPct: 20,
      score: validityScore,
      weightedContribution: Number(((validityScore * 20) / 100).toFixed(1)),
      note: 'Strict IST calendar date, currency, and positive-quantity enforcement.',
    },
    {
      category: 'Consistency',
      weightPct: 15,
      score: consistencyScore,
      weightedContribution: Number(((consistencyScore * 15) / 100).toFixed(1)),
      note: 'Chronological order/return lifecycle & refund ceiling reconciliation.',
    },
  ];

  const overallScore = Number(
    components.reduce((sum, c) => sum + c.weightedContribution, 0).toFixed(1)
  );

  return {
    rules,
    health: {
      overallScore,
      formulaDescription:
        'Integration Health = 20% Completeness + 20% Uniqueness + 25% Referential Integrity + 20% Validity + 15% Consistency (computed strictly on data-pipeline rules, independent of business revenue or return rates).',
      components,
      businessPerformanceSeparationNote:
        'Integration Health measures data completeness, uniqueness, FK integrity, and schema validity only. It is never combined with Customer Return Rate, ROAS, or Contribution Margin.',
    },
  };
}

// ============================================================================
// 11. SYNC MONITORING & JOB HISTORY STATE MACHINE (SECTION 8)
// ============================================================================

const VALID_SYNC_JOB_TRANSITIONS: Record<SyncJobStatus, SyncJobStatus[]> = {
  Queued: ['Running', 'Cancelled'],
  Running: ['Completed', 'Completed with Warnings', 'Failed', 'Cancelled'],
  Completed: [],
  'Completed with Warnings': [],
  Failed: [],
  Cancelled: [],
};

export function isValidSyncJobStatusTransition(
  from: SyncJobStatus,
  to: SyncJobStatus
): boolean {
  return VALID_SYNC_JOB_TRANSITIONS[from].includes(to);
}

export function transitionSyncJobStatus(
  job: SyncJobRecord,
  nextStatus: SyncJobStatus
): SyncJobRecord {
  if (!isValidSyncJobStatusTransition(job.status, nextStatus)) {
    throw new Error(`Invalid sync job transition: ${job.status} -> ${nextStatus}`);
  }
  return {
    ...job,
    status: nextStatus,
    endTime:
      nextStatus === 'Completed' ||
      nextStatus === 'Completed with Warnings' ||
      nextStatus === 'Failed' ||
      nextStatus === 'Cancelled'
        ? '2026-11-26 22:55 IST'
        : job.endTime,
  };
}

export function buildInitialSyncJobs(indexed: IndexedDataset): SyncJobRecord[] {
  const ds = indexed.dataset;
  return [
    {
      jobId: 'JOB-SIM-2041',
      connectorId: 'CONN-SHOPIFY',
      connectorName: 'Shopify',
      importType: 'Simulated Baseline Sync',
      entityId: 'orders',
      startTime: '2026-11-26 22:14:02 IST',
      endTime: '2026-11-26 22:15:18 IST',
      durationSec: 76,
      recordsProcessed: ds.orders.filter((o) => o.channel === 'Website').length,
      recordsAccepted: ds.orders.filter((o) => o.channel === 'Website').length,
      recordsRejected: 0,
      warningCount: 189,
      errorCount: 0,
      status: 'Completed with Warnings',
      isSimulated: true,
      triggeredBy: 'Simulated Schedule (Hourly)',
      errorLogs: [
        {
          timestamp: '2026-11-26 22:15:09 IST',
          level: 'WARN',
          code: 'MISSING_UTM_SOURCE',
          recordRef: 'ATTR-BATCH-90D',
          message: '189 active-window orders had blank UTM source; classified explicitly as Missing UTM (not Organic).',
        },
      ],
      rejectedSamples: [],
    },
    {
      jobId: 'JOB-SIM-2040',
      connectorId: 'CONN-FRESHDESK',
      connectorName: 'Freshdesk',
      importType: 'Simulated Helpdesk Poll',
      entityId: 'supportTickets',
      startTime: '2026-11-26 22:29:10 IST',
      endTime: '2026-11-26 22:30:04 IST',
      durationSec: 54,
      recordsProcessed: ds.supportTickets.length,
      recordsAccepted: ds.supportTickets.length,
      recordsRejected: 0,
      warningCount: ds.supportTickets.filter((t) => !t.orderId).length,
      errorCount: 0,
      status: 'Completed with Warnings',
      isSimulated: true,
      triggeredBy: 'Simulated Schedule (30m)',
      errorLogs: [
        {
          timestamp: '2026-11-26 22:29:51 IST',
          level: 'WARN',
          code: 'MISSING_ORDER_ID',
          recordRef: ds.supportTickets.find((t) => !t.orderId)?.ticketId ?? 'TKT-00012',
          message: 'Support ticket lacks linked Order ID; admitted with Completeness Warning per CX governance.',
        },
      ],
      rejectedSamples: [],
    },
    {
      jobId: 'JOB-SIM-2039',
      connectorId: 'CONN-SHIPROCKET',
      connectorName: 'Shiprocket',
      importType: 'Simulated Scheduled Pull',
      entityId: 'reverseLogistics',
      startTime: '2026-11-26 18:00:00 IST',
      endTime: '2026-11-26 18:00:19 IST',
      durationSec: 19,
      recordsProcessed: 48,
      recordsAccepted: 44,
      recordsRejected: 4,
      warningCount: 2,
      errorCount: 4,
      status: 'Failed',
      isSimulated: true,
      triggeredBy: 'Simulated Schedule (6h)',
      errorLogs: [
        {
          timestamp: '2026-11-26 18:00:11 IST',
          level: 'ERROR',
          code: 'UNMATCHED_RETURN_FK',
          recordRef: 'AWB-SR-99412',
          message: '4 reverse pickup AWB rows referenced Return IDs not yet ingested from Shopify Returns.',
        },
        {
          timestamp: '2026-11-26 18:00:18 IST',
          level: 'ERROR',
          code: 'CONNECTOR_AWAITING_CONFIG',
          recordRef: 'CONN-SHIPROCKET',
          message: 'Simulated connector marked Awaiting Configuration; retry requires manual CSV/XLSX staging or simulated config confirmation.',
        },
      ],
      rejectedSamples: [
        { rowNumber: 12, recordId: 'AWB-SR-99412', reason: 'Unmatched return_id FK (RET-99412)', rawSnippet: 'awb_code=AWB-SR-99412, return_id=RET-99412, freight=₹165' },
        { rowNumber: 19, recordId: 'AWB-SR-99419', reason: 'Invalid pickup_date (2026-02-30)', rawSnippet: 'awb_code=AWB-SR-99419, pickup_date=2026-02-30, freight=₹150' },
        { rowNumber: 31, recordId: 'AWB-SR-99431', reason: 'Negative reverse_freight_inr (-₹140)', rawSnippet: 'awb_code=AWB-SR-99431, freight=-140' },
        { rowNumber: 44, recordId: 'AWB-SR-99444', reason: 'Unmatched return_id FK (RET-99444)', rawSnippet: 'awb_code=AWB-SR-99444, return_id=RET-99444, freight=₹172' },
      ],
    },
    {
      jobId: 'JOB-SIM-2038',
      connectorId: 'CONN-MYNTRA',
      connectorName: 'Myntra',
      importType: 'Simulated XLSX Partner Report',
      entityId: 'returns',
      startTime: '2026-11-24 18:28:12 IST',
      endTime: '2026-11-24 18:30:01 IST',
      durationSec: 109,
      recordsProcessed: 186,
      recordsAccepted: 183,
      recordsRejected: 3,
      warningCount: 6,
      errorCount: 3,
      status: 'Completed with Warnings',
      isSimulated: true,
      triggeredBy: 'Simulated Role: Operations',
      errorLogs: [
        {
          timestamp: '2026-11-24 18:29:15 IST',
          level: 'ERROR',
          code: 'DUPLICATE_PK_IN_FILE',
          recordRef: 'RET-MYN-882',
          message: '3 duplicate return rows quarantined in Myntra partner XLSX export.',
        },
      ],
      rejectedSamples: [
        { rowNumber: 54, recordId: 'RET-MYN-882', reason: 'Duplicate primary key in uploaded sheet', rawSnippet: 'return_id=RET-MYN-882, reason=Size & Dimensions' },
        { rowNumber: 108, recordId: 'RET-MYN-910', reason: 'Duplicate primary key in uploaded sheet', rawSnippet: 'return_id=RET-MYN-910, reason=Colour Mismatch' },
        { rowNumber: 149, recordId: 'RET-MYN-945', reason: 'Missing required line_item_id', rawSnippet: 'return_id=RET-MYN-945, line_item_id=' },
      ],
    },
    {
      jobId: 'JOB-SIM-2037',
      connectorId: 'CONN-UNICOMMERCE',
      connectorName: 'Unicommerce',
      importType: 'Simulated WMS Sync',
      entityId: 'orders',
      startTime: '2026-11-26 20:59:05 IST',
      endTime: '2026-11-26 21:00:22 IST',
      durationSec: 77,
      recordsProcessed: ds.fulfilments.length,
      recordsAccepted: ds.fulfilments.length,
      recordsRejected: 0,
      warningCount: 0,
      errorCount: 0,
      status: 'Completed',
      isSimulated: true,
      triggeredBy: 'Simulated Schedule (2h)',
      errorLogs: [],
      rejectedSamples: [],
    },
    {
      jobId: 'JOB-SIM-2036',
      connectorId: 'CONN-META',
      connectorName: 'Meta Ads',
      importType: 'Simulated Daily Ad Spend Pull',
      entityId: 'campaigns',
      startTime: '2026-11-26 05:59:40 IST',
      endTime: '2026-11-26 06:00:15 IST',
      durationSec: 35,
      recordsProcessed: ds.campaigns.filter((c) => c.platform === 'Meta Ads').length,
      recordsAccepted: ds.campaigns.filter((c) => c.platform === 'Meta Ads').length,
      recordsRejected: 0,
      warningCount: 2,
      errorCount: 0,
      status: 'Completed with Warnings',
      isSimulated: true,
      triggeredBy: 'Simulated Schedule (Daily)',
      errorLogs: [
        {
          timestamp: '2026-11-26 06:00:12 IST',
          level: 'WARN',
          code: 'CREATIVE_CLAIM_AUDIT',
          recordRef: 'CRV-FLAG-16IN',
          message: '2 active Meta creatives advertise 16-inch laptop fit conflicting with official Commuter 28L 15.6-inch spec.',
        },
      ],
      rejectedSamples: [],
    },
    {
      jobId: 'JOB-SIM-2035',
      connectorId: 'CONN-SPREADSHEETS',
      connectorName: 'Returns & QC Spreadsheets',
      importType: 'Manual Staging Upload (Simulated)',
      entityId: 'qcInspections',
      startTime: '2026-11-26 16:58:10 IST',
      endTime: '2026-11-26 17:00:02 IST',
      durationSec: 112,
      recordsProcessed: 64,
      recordsAccepted: 62,
      recordsRejected: 2,
      warningCount: 0,
      errorCount: 2,
      status: 'Completed with Warnings',
      isSimulated: true,
      triggeredBy: 'Simulated Role: Operations',
      errorLogs: [
        {
          timestamp: '2026-11-26 16:59:40 IST',
          level: 'ERROR',
          code: 'ORPHAN_QC_RETURN_ID',
          recordRef: 'QC-SHEET-88',
          message: '2 spreadsheet rows lacked a matching canonical Return ID and were quarantined.',
        },
      ],
      rejectedSamples: [
        { rowNumber: 28, recordId: 'QC-SHEET-88', reason: 'Unmatched return_id FK', rawSnippet: 'inspection_id=QC-SHEET-88, return_id=RET-MISSING-1, grade=Grade A' },
        { rowNumber: 59, recordId: 'QC-SHEET-94', reason: 'Invalid currency recovery_value ("N/A")', rawSnippet: 'inspection_id=QC-SHEET-94, recovery_value=N/A' },
      ],
    },
    {
      jobId: 'JOB-SIM-2042',
      connectorId: 'CONN-GOOGLE',
      connectorName: 'Google Ads',
      importType: 'Simulated Scheduled Pull',
      entityId: 'campaigns',
      startTime: '2026-11-26 23:00:00 IST',
      endTime: null,
      durationSec: 0,
      recordsProcessed: 0,
      recordsAccepted: 0,
      recordsRejected: 0,
      warningCount: 0,
      errorCount: 0,
      status: 'Queued',
      isSimulated: true,
      triggeredBy: 'Simulated Schedule (Next Window)',
      errorLogs: [],
      rejectedSamples: [],
    },
  ];
}

export function createSimulatedRetryJob(
  sourceJob: SyncJobRecord,
  jobSequenceNumber: number,
  actorRole: GovernanceRole
): SyncJobRecord {
  const accepted = Math.max(0, sourceJob.recordsProcessed - Math.min(1, sourceJob.recordsRejected));
  const rejected = Math.min(1, sourceJob.recordsRejected);
  return {
    jobId: `JOB-SIM-${2050 + jobSequenceNumber}`,
    connectorId: sourceJob.connectorId,
    connectorName: sourceJob.connectorName,
    importType: `${sourceJob.importType} (Simulated Retry)`,
    entityId: sourceJob.entityId,
    startTime: '2026-11-26 23:02:10 IST',
    endTime: '2026-11-26 23:02:42 IST',
    durationSec: 32,
    recordsProcessed: sourceJob.recordsProcessed,
    recordsAccepted: accepted,
    recordsRejected: rejected,
    warningCount: rejected > 0 ? 1 : 0,
    errorCount: rejected,
    status: rejected > 0 ? 'Completed with Warnings' : 'Completed',
    isSimulated: true,
    triggeredBy: `Simulated Retry by ${actorRole}`,
    retriedFromJobId: sourceJob.jobId,
    errorLogs:
      rejected > 0
        ? [
            {
              timestamp: '2026-11-26 23:02:38 IST',
              level: 'WARN',
              code: 'SIMULATED_RETRY_PARTIAL',
              recordRef: sourceJob.rejectedSamples[0]?.recordId ?? sourceJob.jobId,
              message:
                'Simulated retry quarantined 1 remaining malformed record; no external API was called.',
            },
          ]
        : [],
    rejectedSamples: sourceJob.rejectedSamples.slice(0, rejected),
  };
}

export function exportJobErrorReportCsv(job: SyncJobRecord): string {
  const neutralizeFormula = (v: string): string =>
    /^[=+\-@\t\r]/.test(v) ? `'${v}` : v;
  const rows: Record<string, string>[] = job.rejectedSamples.map((s) => ({
    job_id: neutralizeFormula(job.jobId),
    connector: neutralizeFormula(job.connectorName),
    execution_mode: 'SIMULATED',
    row_number: String(s.rowNumber),
    record_id: neutralizeFormula(s.recordId),
    rejection_reason: neutralizeFormula(s.reason),
    raw_snippet: neutralizeFormula(s.rawSnippet),
  }));
  if (rows.length === 0) {
    return 'job_id,connector,execution_mode,row_number,record_id,rejection_reason,raw_snippet\n';
  }
  return rowsToCsvString(rows);
}

// ============================================================================
// 12. 8-HOP DATA LINEAGE ENGINE (SECTION 9 — ALL 8 REQUIRED METRICS)
// ============================================================================

export function computeMetricLineages(
  bundle: AnalyticsBundle,
  slice: FilteredAnalyticsSlice,
  indexed: IndexedDataset
): MetricLineageRecord[] {
  const aiView = computeAiInsightsWorkspaceView({ bundle, slice, indexed });
  const defById = new Map(METRIC_DEFINITIONS.map((m) => [m.id, m]));
  const windowLabel = `${bundle.filters.dateWindow.startDate} → ${bundle.filters.dateWindow.endDate}`;
  const filterSummary = `Window: ${windowLabel} · Channel: ${bundle.filters.channel ?? 'All'} · Seed: ${bundle.seedVersion}`;

  const sampleCustReturns = slice.returns
    .filter((r) => r.returnType === 'Customer-Initiated Return')
    .slice(0, 3)
    .map((r) => r.returnId);
  const sampleRtoReturns = slice.returns
    .filter((r) => r.returnType === 'Courier RTO')
    .slice(0, 3)
    .map((r) => r.returnId);
  const sampleOrders = slice.orders.slice(0, 3).map((o) => o.orderId);
  const sampleCampaigns = indexed.dataset.campaigns.slice(0, 3).map((c) => c.campaignId);
  const sampleQc = slice.returns
    .map((r) => indexed.qcByReturnId.get(r.returnId))
    .filter((q): q is NonNullable<typeof q> => Boolean(q))
    .slice(0, 3)
    .map((q) => q.inspectionId);
  const sampleTickets = slice.tickets.slice(0, 3).map((t) => t.ticketId);
  const sampleBlockedReturns = slice.returns
    .filter((r) => r.qcLifecycleStatus === 'In Reverse Transit' || r.qcLifecycleStatus === 'Awaiting QC' || r.qcLifecycleStatus === 'Awaiting Reverse Pickup')
    .slice(0, 3)
    .map((r) => r.returnId);

  const findInsight = (idx: number) =>
    aiView.executiveBrief.findings[idx] ?? aiView.executiveBrief.findings[0];
  const findRec = (idx: number) =>
    aiView.recommendations[idx] ?? aiView.recommendations[0];

  const makeLineage = (cfg: {
    lineageId: string;
    metricId: string;
    metricName: string;
    currentWindowValue: string;
    numeratorDenominator: string;
    sourceSystem: string;
    importedDataset: string;
    stagingRef: string;
    sourceEntity: string;
    sourceEntityKey: EntityKey;
    sampleIds: string[];
    transformation: string;
    formulaFallback: string;
    consumingModule: ModuleId;
    consumingModuleLabel: string;
    insightIdx: number;
    recIdx: number;
  }): MetricLineageRecord => {
    const def = defById.get(cfg.metricId);
    const insight = findInsight(cfg.insightIdx);
    const rec = findRec(cfg.recIdx);
    const formula = def?.formula ?? cfg.formulaFallback;

    const hops: LineageHop[] = [
      {
        stepNumber: 1,
        stageLabel: 'Source System',
        title: cfg.sourceSystem,
        detail: 'Simulated source feed / file export registered in Connector Registry.',
        referenceId: cfg.sourceSystem,
      },
      {
        stepNumber: 2,
        stageLabel: 'Imported File / API Dataset',
        title: cfg.importedDataset,
        detail: `Ingested into governed schema mapping (${bundle.datasetVersion}).`,
        referenceId: cfg.importedDataset,
      },
      {
        stepNumber: 3,
        stageLabel: 'Staging Record',
        title: cfg.stagingRef,
        detail: 'Schema, PK, FK, date, and currency checks validated prior to promotion.',
        referenceId: cfg.stagingRef,
      },
      {
        stepNumber: 4,
        stageLabel: 'Canonical Entity',
        title: cfg.sourceEntity,
        detail: `Sample IDs: ${cfg.sampleIds.join(', ') || 'None in slice'}`,
        referenceId: cfg.sampleIds[0] ?? cfg.sourceEntity,
        clickableEntityKey: cfg.sourceEntityKey,
        clickableRecordId: cfg.sampleIds[0],
      },
      {
        stepNumber: 5,
        stageLabel: 'Analytics Metric',
        title: `${cfg.metricName}: ${cfg.currentWindowValue}`,
        detail: `${cfg.numeratorDenominator} · Formula: ${formula}`,
        referenceId: cfg.metricId,
      },
      {
        stepNumber: 6,
        stageLabel: 'Dashboard',
        title: cfg.consumingModuleLabel,
        detail: `Active filters: ${filterSummary}`,
        referenceId: cfg.consumingModule,
        targetModule: cfg.consumingModule,
      },
      {
        stepNumber: 7,
        stageLabel: 'Insight',
        title: insight ? `${insight.id}: ${insight.title}` : 'Executive Finding',
        detail: insight?.supportingEvidence ?? 'Deterministic Layer-1 finding from AnalyticsBundle.',
        referenceId: insight?.id ?? 'EXEC-01',
        targetModule: 'ai-insights',
      },
      {
        stepNumber: 8,
        stageLabel: 'Recommendation',
        title: rec ? `${rec.id}: ${rec.title}` : 'Prioritised Action',
        detail: rec ? `Score ${rec.compositePriorityScore}/100 · Owner: ${rec.assignedOwner}` : 'Governed action item.',
        referenceId: rec?.id ?? 'REC-01',
        targetModule: 'ai-insights',
      },
    ];

    return {
      lineageId: cfg.lineageId,
      metricId: cfg.metricId,
      metricName: cfg.metricName,
      currentWindowValue: cfg.currentWindowValue,
      numeratorDenominator: cfg.numeratorDenominator,
      sourceSystem: cfg.sourceSystem,
      sourceEntity: cfg.sourceEntity,
      sourceEntityKey: cfg.sourceEntityKey,
      sampleSourceRecordIds: cfg.sampleIds,
      transformation: cfg.transformation,
      appliedFilters: filterSummary,
      metricFormula: formula,
      consumingModule: cfg.consumingModule,
      consumingModuleLabel: cfg.consumingModuleLabel,
      relevantInsightId: insight?.id ?? 'EXEC-01',
      relevantInsightTitle: insight?.title ?? 'Executive Finding',
      relevantRecommendationId: rec?.id ?? 'REC-01',
      relevantRecommendationTitle: rec?.title ?? 'Scored Recommendation',
      hops,
    };
  };

  return [
    makeLineage({
      lineageId: 'LIN-01',
      metricId: 'MET-RET-01',
      metricName: 'Customer Return Rate',
      currentWindowValue:
        bundle.returns.customerInitiatedReturnRate.value !== null
          ? `${bundle.returns.customerInitiatedReturnRate.value.toFixed(1)}%`
          : 'N/A',
      numeratorDenominator: `${bundle.returns.customerInitiatedReturnRate.numerator} returned orders ÷ ${bundle.returns.customerInitiatedReturnRate.denominator} delivered orders`,
      sourceSystem: 'Shopify + Amazon + Myntra Returns',
      importedDataset: 'shopify_returns_orders_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-RET (Validated PK/FK)',
      sourceEntity: 'Returns (Customer-Initiated Only) & Orders',
      sourceEntityKey: 'returns',
      sampleIds: sampleCustReturns,
      transformation: 'Filter returnType == "Customer-Initiated Return"; deduplicate to distinct orderId grain; isolate from COD RTO.',
      formulaFallback: 'Distinct Customer-Initiated Returned Orders ÷ Eligible Delivered Orders × 100',
      consumingModule: 'return-intelligence',
      consumingModuleLabel: 'Return Intelligence',
      insightIdx: 0,
      recIdx: 0,
    }),
    makeLineage({
      lineageId: 'LIN-02',
      metricId: 'MET-RET-02',
      metricName: 'COD RTO Rate',
      currentWindowValue:
        bundle.returns.rtoRate.value !== null
          ? `${bundle.returns.rtoRate.value.toFixed(1)}%`
          : 'N/A',
      numeratorDenominator: `${bundle.returns.rtoRate.numerator} RTO orders ÷ ${bundle.returns.rtoRate.denominator} dispatched COD orders`,
      sourceSystem: 'Unicommerce + Shiprocket',
      importedDataset: 'unicommerce_fulfilment_rto_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-FUL (Validated Chronology)',
      sourceEntity: 'Returns (Courier RTO) & Fulfilments',
      sourceEntityKey: 'returns',
      sampleIds: sampleRtoReturns,
      transformation: 'Filter returnType == "Courier RTO"; denominator restricted strictly to dispatched COD orders (never mixed with customer returns).',
      formulaFallback: 'Distinct COD RTO Orders ÷ Dispatched COD Orders × 100',
      consumingModule: 'return-intelligence',
      consumingModuleLabel: 'Return Intelligence',
      insightIdx: 1,
      recIdx: 4,
    }),
    makeLineage({
      lineageId: 'LIN-03',
      metricId: 'MET-MKT-02',
      metricName: 'Return-Adjusted ROAS',
      currentWindowValue:
        bundle.marketing.returnAdjustedRoas.value !== null
          ? `${bundle.marketing.returnAdjustedRoas.value.toFixed(2)}×`
          : 'N/A',
      numeratorDenominator: `₹${Math.round(bundle.marketing.returnAdjustedRoas.numerator).toLocaleString('en-IN')} retained paid rev ÷ ₹${Math.round(bundle.marketing.returnAdjustedRoas.denominator).toLocaleString('en-IN')} aligned spend`,
      sourceSystem: 'Meta Ads + Google Ads + Shopify',
      importedDataset: 'meta_google_spend_utm_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-MKT (FIN-ASSUMP-01 Scaled)',
      sourceEntity: 'Campaigns, Attribution & Orders',
      sourceEntityKey: 'campaigns',
      sampleIds: sampleCampaigns,
      transformation: 'Prorate campaign spend to window overlap × sample-scale ratio (0.076708×); deduct returned/RTO revenue from paid attributed revenue.',
      formulaFallback: 'Paid Attributed Retained Net Revenue ÷ Sample-Aligned Paid Marketing Spend',
      consumingModule: 'marketing-profitability',
      consumingModuleLabel: 'Marketing Profitability',
      insightIdx: 4,
      recIdx: 2,
    }),
    makeLineage({
      lineageId: 'LIN-04',
      metricId: 'MET-FIN-02',
      metricName: 'Contribution Margin',
      currentWindowValue:
        bundle.contribution.contributionAfterMarketingPct.value !== null
          ? `${bundle.contribution.contributionAfterMarketingPct.value.toFixed(1)}%`
          : 'N/A',
      numeratorDenominator: `₹${Math.round(bundle.contribution.contributionAfterMarketing).toLocaleString('en-IN')} CAM ÷ ₹${Math.round(bundle.contribution.retainedRevenue).toLocaleString('en-IN')} retained revenue`,
      sourceSystem: 'Shopify + Unicommerce + Shiprocket + Meta/Google',
      importedDataset: 'canonical_finance_bridge_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-FIN (FIN-ASSUMP-01..04)',
      sourceEntity: 'Orders, OrderLines, Fulfilments, Returns, QC & Campaigns',
      sourceEntityKey: 'orders',
      sampleIds: sampleOrders,
      transformation: 'Retained Revenue − Retained COGS − Dispatched Forward Freight − Settled Payment Fees − Reverse Logistics − QC Write-Downs − Aligned Ad Spend.',
      formulaFallback: 'Contribution After Marketing ÷ Retained Net Revenue × 100',
      consumingModule: 'executive-overview',
      consumingModuleLabel: 'Executive Overview',
      insightIdx: 2,
      recIdx: 0,
    }),
    makeLineage({
      lineageId: 'LIN-05',
      metricId: 'MET-FIN-03',
      metricName: 'Return Cost Leakage',
      currentWindowValue: `₹${Math.round(bundle.contribution.returnRelatedCostLeakage.totalLeakage).toLocaleString('en-IN')}`,
      numeratorDenominator: `Reverse ₹${Math.round(bundle.contribution.returnRelatedCostLeakage.reverseLogistics).toLocaleString('en-IN')} + RTO Fwd ₹${Math.round(bundle.contribution.returnRelatedCostLeakage.rtoForwardFreightLost).toLocaleString('en-IN')} + QC Write-down ₹${Math.round(bundle.contribution.returnRelatedCostLeakage.inventoryWriteDown).toLocaleString('en-IN')}`,
      sourceSystem: 'Shiprocket + Unicommerce + Returns/QC Sheets',
      importedDataset: 'reverse_cost_and_qc_impairment_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-RL (FIN-ASSUMP-03/04)',
      sourceEntity: 'ReverseLogistics, Fulfilments & QcInspections',
      sourceEntityKey: 'returns',
      sampleIds: sampleCustReturns,
      transformation: 'Sum reverse logistics + lost forward freight on returned/RTO orders + Grade B (40%) / Non-Resellable (100%) COGS write-downs without double counting.',
      formulaFallback: 'Reverse Logistics + Lost Forward Shipping + Payment Fee Leakage + QC Inventory Write-Downs',
      consumingModule: 'executive-overview',
      consumingModuleLabel: 'Executive Overview',
      insightIdx: 2,
      recIdx: 1,
    }),
    makeLineage({
      lineageId: 'LIN-06',
      metricId: 'MET-OPS-01',
      metricName: 'QC Grade A Share',
      currentWindowValue:
        bundle.operations.qcCompletedCount > 0
          ? `${((bundle.operations.gradeACount / bundle.operations.qcCompletedCount) * 100).toFixed(1)}%`
          : 'N/A',
      numeratorDenominator: `${bundle.operations.gradeACount} Grade A units ÷ ${bundle.operations.qcCompletedCount} QC-completed returns`,
      sourceSystem: 'Returns & QC Spreadsheets + Unicommerce',
      importedDataset: 'warehouse_qc_grading_sheet_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-QC (Orphan-Free FK)',
      sourceEntity: 'QcInspections & Returns',
      sourceEntityKey: 'qcInspections',
      sampleIds: sampleQc,
      transformation: 'Join physically received returns with QcInspections; count Grade A (unused, tags intact) over completed inspections.',
      formulaFallback: 'QC Grade A Inspections ÷ Total Completed QC Inspections × 100',
      consumingModule: 'operations-reverse-logistics',
      consumingModuleLabel: 'Operations & Reverse Logistics',
      insightIdx: 7,
      recIdx: 1,
    }),
    makeLineage({
      lineageId: 'LIN-07',
      metricId: 'MET-OPS-02',
      metricName: 'Blocked Inventory',
      currentWindowValue: `₹${Math.round(bundle.contribution.blockedInventoryCapitalAtCogs).toLocaleString('en-IN')} (${bundle.operations.awaitingReversePickupCount + bundle.operations.inReverseTransitCount + bundle.operations.awaitingQcCount} units)`,
      numeratorDenominator: `${bundle.operations.awaitingReversePickupCount + bundle.operations.inReverseTransitCount + bundle.operations.awaitingQcCount} units in Awaiting Pickup / Reverse Transit / Awaiting QC`,
      sourceSystem: 'Shiprocket + Unicommerce WMS',
      importedDataset: 'reverse_transit_and_dock_queue_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-INV (Working Capital Memo)',
      sourceEntity: 'Returns, ReverseLogistics & OrderLineItems',
      sourceEntityKey: 'returns',
      sampleIds: sampleBlockedReturns.length > 0 ? sampleBlockedReturns : sampleCustReturns,
      transformation: 'Sum returnedQuantity × unitCogs for un-dispositioned returns; reported strictly as Balance-Sheet Working Capital Memo (never P&L double-counted).',
      formulaFallback: 'SUM(returnedQuantity × unitCogs) WHERE qcLifecycleStatus IN (Awaiting Pickup, In Reverse Transit, Awaiting QC)',
      consumingModule: 'operations-reverse-logistics',
      consumingModuleLabel: 'Operations & Reverse Logistics',
      insightIdx: 8,
      recIdx: 1,
    }),
    makeLineage({
      lineageId: 'LIN-08',
      metricId: 'MET-CX-01',
      metricName: 'Customer Save Outcomes',
      currentWindowValue: `${bundle.saveCentreQueue.filter((q) => q.resolutionType === 'Exchange / Save Completed' || q.resolutionType === 'Sizing Guidance Provided').length} saves / ${slice.tickets.length} tickets`,
      numeratorDenominator: `${slice.tickets.filter((t) => t.returnIntentDetected).length} return-intent tickets (${slice.tickets.filter((t) => !t.orderId).length} missing Order ID)`,
      sourceSystem: 'Freshdesk + CX Call Spreadsheets',
      importedDataset: 'freshdesk_cx_tickets_v2.1.0 (Simulated)',
      stagingRef: 'STG-BASELINE-CX (Order ID Warning Tracked)',
      sourceEntity: 'SupportTickets & Customers',
      sourceEntityKey: 'supportTickets',
      sampleIds: sampleTickets,
      transformation: 'Classify pre-return intent from free-text comments; separate Confirmed Save outcomes from unverified holdout assumptions.',
      formulaFallback: 'Confirmed Exchange / Save & Guidance Outcomes tracked over Return-Intent Support Tickets',
      consumingModule: 'customer-save-centre',
      consumingModuleLabel: 'Customer Save Centre',
      insightIdx: 6,
      recIdx: 3,
    }),
  ];
}

// ============================================================================
// 13. AUDIT TRAIL ENGINE (SECTION 9 — NEVER FABRICATES REAL IDENTITIES)
// ============================================================================

const SENSITIVE_PATTERN = /(api[_-]?key|secret|bearer\s+[a-z0-9._-]+|access[_-]?token|password)\s*[:=]\s*\S+/gi;

export function sanitizeAuditText(text: string): string {
  return text.replace(SENSITIVE_PATTERN, '[REDACTED_SENSITIVE_VALUE]');
}

export function buildInitialAuditTrail(): AuditTrailEntry[] {
  return [
    {
      auditId: 'AUD-001',
      timestamp: '2026-11-26 22:15 IST',
      category: 'Simulated Sync Job',
      actorRole: 'Data Administrator',
      actorDisplay: 'Simulated System Baseline',
      actionSummary: 'Loaded validated synthetic baseline v2.1.0 (BRELTZ-SYNTH-2026-V1)',
      targetRef: 'JOB-SIM-2041',
      details: 'All 13 canonical tables verified with 100% PK/FK integrity; intentional Missing UTM and Missing Order ID warnings preserved.',
      isSimulatedEvent: true,
    },
    {
      auditId: 'AUD-002',
      timestamp: '2026-11-26 18:00 IST',
      category: 'Simulated Sync Job',
      actorRole: 'Operations',
      actorDisplay: 'Simulated Schedule (Shiprocket)',
      actionSummary: 'Simulated Shiprocket reverse-pickup sync failed with 4 rejected rows',
      targetRef: 'JOB-SIM-2039',
      details: 'Connector remains in Awaiting Configuration; 4 malformed/unmatched AWB records quarantined.',
      isSimulatedEvent: true,
    },
    {
      auditId: 'AUD-003',
      timestamp: '2026-11-26 17:00 IST',
      category: 'File Import',
      actorRole: 'Operations',
      actorDisplay: 'Simulated Role: Operations',
      actionSummary: 'Staged warehouse QC spreadsheet snapshot (62 accepted, 2 rejected)',
      targetRef: 'JOB-SIM-2035',
      details: '2 orphan QC rows quarantined before promotion; baseline synthetic seed unchanged.',
      isSimulatedEvent: true,
    },
    {
      auditId: 'AUD-004',
      timestamp: '2026-11-25 14:20 IST',
      category: 'Field Mapping Change',
      actorRole: 'Data Administrator',
      actorDisplay: 'Simulated Role: Data Administrator',
      actionSummary: 'Published proposed illustrative field mappings across 9 source systems',
      targetRef: 'MAP-SHP-01..MAP-QC-06',
      details: 'Marked all external source field names as Proposed Illustrative Mappings awaiting live API verification.',
      isSimulatedEvent: true,
    },
  ];
}

export function appendAuditTrailEvent(
  entries: AuditTrailEntry[],
  params: {
    category: AuditEventCategory;
    actorRole: GovernanceRole;
    actionSummary: string;
    targetRef: string;
    details: string;
    timestamp?: string;
  }
): AuditTrailEntry[] {
  const nextEntry: AuditTrailEntry = {
    auditId: `AUD-${String(entries.length + 1).padStart(3, '0')}`,
    timestamp: params.timestamp ?? '2026-11-26 23:05 IST',
    category: params.category,
    actorRole: params.actorRole,
    actorDisplay: `Simulated Role: ${params.actorRole}`,
    actionSummary: sanitizeAuditText(params.actionSummary),
    targetRef: sanitizeAuditText(params.targetRef),
    details: sanitizeAuditText(params.details),
    isSimulatedEvent: true,
  };
  return [nextEntry, ...entries];
}

// ============================================================================
// 14. WORKSPACE AGGREGATOR (SINGLE SOURCE OF TRUTH CONSUMING ANALYTICSBUNDLE)
// ============================================================================

export interface StagingOverlaySummary {
  distinctNewRecordCount: number;
  distinctUpdatedBaselineCount: number;
  totalDistinctOverlayRecords: number;
  distinctOverlayKeys: string[];
}

/**
 * Deduplicates promoted ("Imported") staging records by (entityId, primaryKeyValue)
 * so repeated Update/Upsert imports overwrite their overlay slot rather than
 * inflating record counts or creating duplicate overlay records.
 */
export function computeStagingOverlaySummary(
  stagingBatches: StagingBatch[],
  indexed: IndexedDataset
): StagingOverlaySummary {
  const newKeys = new Set<string>();
  const updatedBaselineKeys = new Set<string>();
  const baselinePkCache = new Map<CanonicalImportEntityId, Set<string>>();

  for (const batch of stagingBatches) {
    if (batch.stage !== 'Imported') continue;
    let baselinePks = baselinePkCache.get(batch.entityId);
    if (!baselinePks) {
      baselinePks = getBaselinePrimaryKeySet(batch.entityId, indexed);
      baselinePkCache.set(batch.entityId, baselinePks);
    }
    for (const row of batch.validation.acceptedRows) {
      if (!row.primaryKeyValue) continue;
      const compositeKey = `${batch.entityId}::${row.primaryKeyValue}`;
      if (baselinePks.has(row.primaryKeyValue)) {
        updatedBaselineKeys.add(compositeKey);
      } else {
        newKeys.add(compositeKey);
      }
    }
  }

  const allOverlayKeys = new Set<string>([...newKeys, ...updatedBaselineKeys]);
  return {
    distinctNewRecordCount: newKeys.size,
    distinctUpdatedBaselineCount: updatedBaselineKeys.size,
    totalDistinctOverlayRecords: allOverlayKeys.size,
    distinctOverlayKeys: Array.from(allOverlayKeys),
  };
}

export function computeDataIntegrationsWorkspaceView(params: {
  bundle: AnalyticsBundle;
  slice: FilteredAnalyticsSlice;
  indexed: IndexedDataset;
  connectors: SourceConnectorRecord[];
  stagingBatches: StagingBatch[];
  syncJobs: SyncJobRecord[];
  qualityOverrides?: Record<string, string>;
}): DataIntegrationsWorkspaceView {
  const { bundle, slice, indexed, connectors, stagingBatches, syncJobs, qualityOverrides } = params;
  const { rules, health } = computeDataQualityRules(indexed, slice, stagingBatches, qualityOverrides);
  const lineages = computeMetricLineages(bundle, slice, indexed);

  const connectedSources = connectors.filter((c) => c.status === 'Connected').length;
  const simulatedSources = connectors.filter((c) => c.status === 'Simulated').length;
  const sourcesRequiringConfig = connectors.filter(
    (c) => c.status === 'Awaiting Configuration' || c.status === 'Import Available' || c.status === 'Failed'
  ).length;

  const overlaySummary = computeStagingOverlaySummary(stagingBatches, indexed);
  const stagingApprovedRecords = overlaySummary.distinctNewRecordCount;

  const recordsAwaitingValidation = stagingBatches
    .filter((b) => b.stage === 'Awaiting Approval' || b.stage === 'Validated')
    .reduce((sum, b) => sum + b.validation.acceptedRows.length, 0);

  const jobRejected = syncJobs.reduce((sum, j) => sum + j.recordsRejected, 0);
  const stagingRejected = stagingBatches.reduce((sum, b) => sum + b.validation.rejectedRows.length, 0);

  const missingOrderIds = rules.find((r) => r.ruleId === 'DQ-CMP-02')?.affectedRecords ?? 0;
  const missingUtmRecords = rules.find((r) => r.ruleId === 'DQ-CMP-04')?.affectedRecords ?? 0;
  const duplicateRecords = rules.find((r) => r.ruleId === 'DQ-UNQ-01')?.affectedRecords ?? 0;
  const unmatchedForeignKeys =
    (rules.find((r) => r.ruleId === 'DQ-REF-01')?.affectedRecords ?? 0) +
    (rules.find((r) => r.ruleId === 'DQ-REF-02')?.affectedRecords ?? 0) +
    (rules.find((r) => r.ruleId === 'DQ-REF-03')?.affectedRecords ?? 0) +
    (rules.find((r) => r.ruleId === 'DQ-REF-04')?.affectedRecords ?? 0);

  const dataQualityWarnings = rules.filter(
    (r) => r.severity === 'Warning' || r.severity === 'Intentional Synthetic Scenario' || r.severity === 'Critical'
  ).length;

  const latestImportedBatch = stagingBatches.find((b) => b.stage === 'Imported');

  return {
    reportingWindow: {
      startDate: bundle.filters.dateWindow.startDate,
      endDate: bundle.filters.dateWindow.endDate,
      label:
        bundle.filters.dateWindow.label ??
        `${bundle.filters.dateWindow.startDate} → ${bundle.filters.dateWindow.endDate}`,
    },
    datasetVersion: bundle.datasetVersion,
    seedVersion: bundle.seedVersion,
    commandCentre: {
      totalRegisteredSources: connectors.length,
      connectedSources,
      simulatedSources,
      sourcesRequiringConfig,
      lastSuccessfulImport: latestImportedBatch
        ? `${latestImportedBatch.updatedAt} (${latestImportedBatch.fileName})`
        : '2026-11-26 22:30 IST (v2.1.0 Synthetic Baseline)',
      recordsIngested: indexed.dataset.metadata.totalRecordCount + stagingApprovedRecords,
      stagingApprovedRecords,
      recordsRejected: jobRejected + stagingRejected,
      recordsAwaitingValidation,
      dataQualityWarnings,
      missingOrderIds,
      missingUtmRecords,
      duplicateRecords,
      unmatchedForeignKeys,
      integrationHealth: health,
    },
    connectors,
    qualityRules: rules,
    lineages,
  };
}

/**
 * Utility snapshot helper used in tests to prove synthetic dataset immutability.
 */
export function snapshotDatasetCounts(dataset: SyntheticDataset): Record<string, number> {
  return {
    customers: dataset.customers.length,
    orders: dataset.orders.length,
    orderLineItems: dataset.orderLineItems.length,
    products: dataset.products.length,
    campaigns: dataset.campaigns.length,
    creatives: dataset.creatives.length,
    attributions: dataset.attributions.length,
    fulfilments: dataset.fulfilments.length,
    returns: dataset.returns.length,
    qcInspections: dataset.qcInspections.length,
    reverseLogistics: dataset.reverseLogistics.length,
    supportTickets: dataset.supportTickets.length,
    productContentVersions: dataset.productContentVersions.length,
  };
}
