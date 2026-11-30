import {
  DEFAULT_ROLE_PERMISSION_MATRIX,
  GOVERNANCE_PERMISSIONS,
  hasRolePermission,
  type GovernancePermissionKey,
  type GovernanceRole,
  type RolePermissionMatrix,
} from './dataIntegrations';
import {
  computeContributionSensitivity,
  formatInrCompact,
  formatInrExact,
  safePercent,
} from './metrics.calculations';
import { FINANCIAL_ASSUMPTIONS_REGISTRY, METRIC_DEFINITIONS } from './metrics.definitions';
import type {
  AnalyticsBundle,
  ContributionSensitivityInput,
  ContributionSensitivityResult,
  DataQualityIndicator,
  ReconciliationCheckItem,
} from './metrics.types';
import type { DateRangePresetId, ModuleId } from '../types/platform';

// ============================================================================
// STEP 10: ENTERPRISE SETTINGS, GOVERNANCE & CONTROL CENTRE ENGINE
// Pure, deterministic governance logic decoupled from React UI components.
// Does NOT mutate the immutable BRELTZ-SYNTH-2026-V1 synthetic dataset.
// ============================================================================

export const ENTERPRISE_GOVERNANCE_STORAGE_KEY = 'breltz.enterpriseGovernance.v1';

export type EnterpriseTabId =
  | 'command-centre'
  | 'reconciliation-dq'
  | 'metrics-semantic'
  | 'financial-assumptions'
  | 'rbac-policies'
  | 'workspace-protection'
  | 'audit-provenance';

export type EnterprisePermissionKey =
  | GovernancePermissionKey
  | 'sign_off_financial_assumptions'
  | 'edit_dq_thresholds'
  | 'modify_rbac_policies'
  | 'export_governance_reports'
  | 'manage_retention_policies'
  | 'approve_ai_recommendations';

export interface EnterprisePermissionMeta {
  key: EnterprisePermissionKey;
  domain: 'Data & Integration' | 'Enterprise Governance';
  label: string;
  description: string;
  sensitivity: 'Standard' | 'Elevated' | 'Restricted';
}

export type EnterpriseRolePermissionMatrix = Record<
  GovernanceRole,
  Record<EnterprisePermissionKey, boolean>
>;

export type AssumptionSignOffStatus =
  | 'Pending Finance Sign-Off'
  | 'Under Review'
  | 'Provisionally Accepted (Prototype)'
  | 'Requires Live ERP Override';

export interface AssumptionSignOffRecord {
  assumptionId: string;
  status: AssumptionSignOffStatus;
  reviewerRole: GovernanceRole | 'Unassigned';
  reviewerName: string;
  reviewNote: string;
  updatedAt: string | null;
}

export interface DqThresholdPolicy {
  id: string;
  label: string;
  description: string;
  unit: '%' | 'days';
  direction: 'max' | 'min';
  warningThreshold: number;
  breachThreshold: number;
  defaultWarning: number;
  defaultBreach: number;
  ownerRole: GovernanceRole;
  linkedCheckId: string;
}

export interface EvaluatedDqThresholdRule {
  policy: DqThresholdPolicy;
  liveValue: number | null;
  liveFormatted: string;
  status: 'Compliant' | 'Warning' | 'Breach' | 'N/A';
  detail: string;
}

export interface SensitivityScenarioSnapshot {
  id: string;
  name: string;
  createdAt: string;
  createdByRole: GovernanceRole;
  windowLabel: string;
  input: ContributionSensitivityInput;
  result: ContributionSensitivityResult;
}

export interface ApprovalWorkflowPolicy {
  id: string;
  name: string;
  scope: string;
  requiredApproverRoles: GovernanceRole[];
  dualControlRecommended: boolean;
  slaHours: number;
  enabled: boolean;
  enforcementMode: 'Simulated In-Browser Guard';
}

export interface GovernanceAlertRule {
  id: string;
  name: string;
  triggerCondition: string;
  severity: 'High' | 'Medium' | 'Info';
  targetRoles: GovernanceRole[];
  enabled: boolean;
  channel: 'In-App Notification Centre';
}

export interface WorkspacePreferencesConfig {
  defaultDatePreset: DateRangePresetId;
  currencyDisplayMode: 'compact' | 'exact';
  piiMaskingForNonCxRoles: boolean;
  requireNoteOnAssumptionSignOff: boolean;
  autoLogExports: boolean;
}

export interface DataRetentionPolicyItem {
  id: string;
  entityGroup: string;
  classification: 'Restricted PII' | 'Confidential Financial' | 'Internal Operational' | 'Governance Audit';
  retentionPeriod: string;
  maskingPolicy: string;
  storageScope: string;
}

export type EnterpriseAuditCategory =
  | 'System Baseline'
  | 'RBAC Policy'
  | 'Policy Denied'
  | 'Financial Sign-Off'
  | 'DQ Threshold'
  | 'Sensitivity Snapshot'
  | 'Workspace Policy'
  | 'Governance Export'
  | 'Manual Review Note';

export interface EnterpriseAuditEvent {
  id: string;
  timestamp: string;
  actorRole: GovernanceRole;
  actorName: string;
  category: EnterpriseAuditCategory;
  severity: 'Info' | 'Warning' | 'Critical';
  target: string;
  summary: string;
  detail: string;
}

export interface EnterpriseGovernanceState {
  schemaVersion: 1;
  activeRole: GovernanceRole;
  rbacMatrix: EnterpriseRolePermissionMatrix;
  assumptionSignOffs: Record<string, AssumptionSignOffRecord>;
  dqThresholds: Record<string, { warningThreshold: number; breachThreshold: number }>;
  approvalPolicies: ApprovalWorkflowPolicy[];
  alertRules: GovernanceAlertRule[];
  preferences: WorkspacePreferencesConfig;
  sensitivitySnapshots: SensitivityScenarioSnapshot[];
  auditLog: EnterpriseAuditEvent[];
}

export interface GovernanceHealthPillar {
  id: string;
  label: string;
  weightPct: number;
  score: number;
  status: 'Strong' | 'Attention' | 'At Risk';
  summary: string;
  targetTab: EnterpriseTabId;
}

export interface GovernanceHealthScoreReport {
  overallScore: number;
  grade: 'Enterprise Ready (Prototype)' | 'Governed — Action Items Open' | 'Review Required';
  pillars: GovernanceHealthPillar[];
  hardChecksPassedCount: number;
  totalChecksCount: number;
  warningChecksCount: number;
  failedChecksCount: number;
  healthyDqmCount: number;
  totalDqmCount: number;
  reviewedAssumptionsCount: number;
  totalAssumptionsCount: number;
  activeAlertRulesCount: number;
  dqBreachCount: number;
}

export interface ModuleGovernanceRow {
  moduleId: ModuleId;
  label: string;
  section: string;
  ownerRole: GovernanceRole;
  governedMetricCount: number;
  governedMetricIds: string[];
  linkedAssumptionCount: number;
  linkedAssumptionIds: string[];
  openGovernanceWarnings: number;
  posture: 'Governed' | 'Warnings Open' | 'Review Needed';
  epistemicBoundary: string;
}

export interface PriorityGovernanceAction {
  id: string;
  priority: 'P1' | 'P2' | 'P3';
  category: 'Financial Sign-Off' | 'Data Quality' | 'Policy Control';
  title: string;
  detail: string;
  ownerRole: GovernanceRole;
  targetTab: EnterpriseTabId;
  actionLabel: string;
}

// ============================================================================
// 1. CONSTANTS, ROLES, PERMISSIONS & POLICIES
// ============================================================================

export const ALL_GOVERNANCE_ROLES: readonly GovernanceRole[] = [
  'CEO',
  'Growth & Marketing',
  'Operations',
  'Customer Experience',
  'Data Administrator',
] as const;

export const ROLE_TO_STAKEHOLDER_DIRECTORY: readonly {
  role: GovernanceRole;
  stakeholderName: string;
  title: string;
  email: string;
  primaryScope: string;
}[] = [
  {
    role: 'CEO',
    stakeholderName: 'Aditya Menon',
    title: 'Chief Executive Officer',
    email: 'aditya.menon@breltzbags.in',
    primaryScope: 'Executive P&L governance, financial assumption sign-off, high-impact approvals',
  },
  {
    role: 'Growth & Marketing',
    stakeholderName: 'Sneha Kulkarni',
    title: 'Head of Growth & Performance Marketing',
    email: 'sneha.kulkarni@breltzbags.in',
    primaryScope: 'Attribution hygiene, creative claim governance, marketing spend uploads',
  },
  {
    role: 'Operations',
    stakeholderName: 'Farhan Qureshi',
    title: 'Head of Operations & Supply Chain',
    email: 'farhan.qureshi@breltzbags.in',
    primaryScope: 'Reverse logistics SLAs, QC inspection feeds, field mapping edits',
  },
  {
    role: 'Customer Experience',
    stakeholderName: 'Pooja Iyer',
    title: 'Customer Experience Lead',
    email: 'pooja.iyer@breltzbags.in',
    primaryScope: 'Customer Save Centre, Freshdesk ticket linkage, customer PII visibility',
  },
  {
    role: 'Data Administrator',
    stakeholderName: 'Governance Admin (Simulated)',
    title: 'Enterprise Data & Governance Administrator',
    email: 'governance.admin@breltzbags.in',
    primaryScope: 'Full RBAC policy administration, connector management, DQ threshold governance',
  },
] as const;

export const ENTERPRISE_PERMISSIONS: readonly EnterprisePermissionMeta[] = [
  ...GOVERNANCE_PERMISSIONS.map((p) => ({
    key: p.key as EnterprisePermissionKey,
    domain: 'Data & Integration' as const,
    label: p.label,
    description: p.description,
    sensitivity:
      p.key === 'approve_imports' || p.key === 'manage_connectors'
        ? ('Elevated' as const)
        : p.key === 'view_customer_records'
          ? ('Restricted' as const)
          : ('Standard' as const),
  })),
  {
    key: 'sign_off_financial_assumptions',
    domain: 'Enterprise Governance',
    label: 'Sign off financial assumptions',
    description: 'Update human finance verification status and sign-off notes on FIN-ASSUMP-01..07.',
    sensitivity: 'Elevated',
  },
  {
    key: 'edit_dq_thresholds',
    domain: 'Enterprise Governance',
    label: 'Edit DQ SLA thresholds',
    description: 'Modify warning and breach thresholds for custom data-quality SLA rules.',
    sensitivity: 'Elevated',
  },
  {
    key: 'modify_rbac_policies',
    domain: 'Enterprise Governance',
    label: 'Modify RBAC & approval policies',
    description: 'Toggle role permissions and approval workflow guardrails across the platform.',
    sensitivity: 'Restricted',
  },
  {
    key: 'export_governance_reports',
    domain: 'Enterprise Governance',
    label: 'Export governance dossiers',
    description: 'Download JSON governance packages and CSV audit logs for external review.',
    sensitivity: 'Standard',
  },
  {
    key: 'manage_retention_policies',
    domain: 'Enterprise Governance',
    label: 'Manage privacy & retention settings',
    description: 'Configure PII masking policies, workspace defaults, and alert routing rules.',
    sensitivity: 'Restricted',
  },
  {
    key: 'approve_ai_recommendations',
    domain: 'Enterprise Governance',
    label: 'Approve AI action recommendations',
    description: 'Sign off on high-impact cross-functional recommendations from AI Insights.',
    sensitivity: 'Elevated',
  },
];

export const DEFAULT_ENTERPRISE_RBAC_MATRIX: EnterpriseRolePermissionMatrix = {
  CEO: {
    ...DEFAULT_ROLE_PERMISSION_MATRIX.CEO,
    sign_off_financial_assumptions: true,
    edit_dq_thresholds: false,
    modify_rbac_policies: false,
    export_governance_reports: true,
    manage_retention_policies: false,
    approve_ai_recommendations: true,
  },
  'Growth & Marketing': {
    ...DEFAULT_ROLE_PERMISSION_MATRIX['Growth & Marketing'],
    sign_off_financial_assumptions: false,
    edit_dq_thresholds: false,
    modify_rbac_policies: false,
    export_governance_reports: true,
    manage_retention_policies: false,
    approve_ai_recommendations: false,
  },
  Operations: {
    ...DEFAULT_ROLE_PERMISSION_MATRIX.Operations,
    sign_off_financial_assumptions: false,
    edit_dq_thresholds: true,
    modify_rbac_policies: false,
    export_governance_reports: true,
    manage_retention_policies: false,
    approve_ai_recommendations: false,
  },
  'Customer Experience': {
    ...DEFAULT_ROLE_PERMISSION_MATRIX['Customer Experience'],
    sign_off_financial_assumptions: false,
    edit_dq_thresholds: false,
    modify_rbac_policies: false,
    export_governance_reports: false,
    manage_retention_policies: false,
    approve_ai_recommendations: false,
  },
  'Data Administrator': {
    ...DEFAULT_ROLE_PERMISSION_MATRIX['Data Administrator'],
    sign_off_financial_assumptions: true,
    edit_dq_thresholds: true,
    modify_rbac_policies: true,
    export_governance_reports: true,
    manage_retention_policies: true,
    approve_ai_recommendations: true,
  },
};

export const DQ_THRESHOLD_POLICIES: readonly DqThresholdPolicy[] = [
  {
    id: 'DQ-SLA-01',
    label: 'Missing / Unresolved UTM Rate Ceiling',
    description: 'Maximum share of orders permitted with Missing or Unknown/Unresolved UTM attribution before triggering a marketing data-quality warning or breach.',
    unit: '%',
    direction: 'max',
    warningThreshold: 10,
    breachThreshold: 20,
    defaultWarning: 10,
    defaultBreach: 20,
    ownerRole: 'Growth & Marketing',
    linkedCheckId: 'COMP-02',
  },
  {
    id: 'DQ-SLA-02',
    label: 'Unlinked Support Ticket Rate Ceiling',
    description: 'Maximum share of Freshdesk / WhatsApp support tickets without a resolved orderId before flagging CRM linkage hygiene.',
    unit: '%',
    direction: 'max',
    warningThreshold: 12,
    breachThreshold: 25,
    defaultWarning: 12,
    defaultBreach: 25,
    ownerRole: 'Customer Experience',
    linkedCheckId: 'COMP-01',
  },
  {
    id: 'DQ-SLA-03',
    label: 'Reverse Transit Average Duration Ceiling',
    description: 'Target upper bound on average courier reverse transit days from pickup to warehouse receipt (discovery baseline: 8–10 days).',
    unit: 'days',
    direction: 'max',
    warningThreshold: 7,
    breachThreshold: 10,
    defaultWarning: 7,
    defaultBreach: 10,
    ownerRole: 'Operations',
    linkedCheckId: 'DEF-02',
  },
  {
    id: 'DQ-SLA-04',
    label: 'QC Resellable (Grade A+B) Yield Floor',
    description: 'Minimum percentage of QC-completed returned units expected to pass as resellable (primary Grade A or outlet Grade B).',
    unit: '%',
    direction: 'min',
    warningThreshold: 85,
    breachThreshold: 75,
    defaultWarning: 85,
    defaultBreach: 75,
    ownerRole: 'Operations',
    linkedCheckId: 'DEF-02',
  },
  {
    id: 'DQ-SLA-05',
    label: 'Uninspected / In-Transit Return Backlog Ceiling',
    description: 'Maximum share of total return lines permitted to remain uninspected or in reverse transit within the active window.',
    unit: '%',
    direction: 'max',
    warningThreshold: 15,
    breachThreshold: 25,
    defaultWarning: 15,
    defaultBreach: 25,
    ownerRole: 'Operations',
    linkedCheckId: 'DEF-02',
  },
];

export const DATA_RETENTION_POLICIES: readonly DataRetentionPolicyItem[] = [
  {
    id: 'RET-POL-01',
    entityGroup: 'Customers & Communication Consent (customers)',
    classification: 'Restricted PII',
    retentionPeriod: 'Active account + 3 years post-last-order',
    maskingPolicy: 'Mask customer name & contact consent outside CX / Admin roles when PII Masking is active',
    storageScope: 'In-memory synthetic seed (zero external PII persisted)',
  },
  {
    id: 'RET-POL-02',
    entityGroup: 'Orders, Line Items & Refunds (orders, orderLineItems, returns)',
    classification: 'Confidential Financial',
    retentionPeriod: '8 years (Indian statutory tax & GST audit horizon)',
    maskingPolicy: 'Unit COGS & contribution margin restricted to authorised finance/governance roles',
    storageScope: 'Immutable v2.1.0 deterministic dataset (BRELTZ-SYNTH-2026-V1)',
  },
  {
    id: 'RET-POL-03',
    entityGroup: 'Support Tickets & Free-Text Notes (supportTickets)',
    classification: 'Restricted PII',
    retentionPeriod: '3 years rolling (anonymise free-text PII after 18 months)',
    maskingPolicy: 'Redaction check required before exporting support notes outside CX workspace',
    storageScope: 'In-memory synthetic seed (zero live Freshdesk sync)',
  },
  {
    id: 'RET-POL-04',
    entityGroup: 'Data Integration Staging Batches (Step 9 Sandbox)',
    classification: 'Internal Operational',
    retentionPeriod: '30 days rolling sandbox retention (browser session / localStorage)',
    maskingPolicy: 'Isolated from immutable baseline; requires explicit promotion approval',
    storageScope: 'Client-side browser memory / localStorage overlay',
  },
  {
    id: 'RET-POL-05',
    entityGroup: 'Governance Audit Trail & Sign-Off Ledger',
    classification: 'Governance Audit',
    retentionPeriod: '5 years append-only audit log target (production)',
    maskingPolicy: 'Read-only to non-admin roles; exportable as JSON/CSV dossier',
    storageScope: 'Browser localStorage (breltz.enterpriseGovernance.v1) in prototype',
  },
];

export function buildDefaultEnterpriseGovernanceState(): EnterpriseGovernanceState {
  const assumptionSignOffs: Record<string, AssumptionSignOffRecord> = {};
  for (const a of FINANCIAL_ASSUMPTIONS_REGISTRY) {
    const isSyntheticBase = a.classification === 'synthetic';
    assumptionSignOffs[a.id] = {
      assumptionId: a.id,
      status: isSyntheticBase
        ? 'Provisionally Accepted (Prototype)'
        : 'Pending Finance Sign-Off',
      reviewerRole: isSyntheticBase ? 'Data Administrator' : 'Unassigned',
      reviewerName: isSyntheticBase ? 'Automated Schema Audit' : 'Awaiting Breltz Finance',
      reviewNote: isSyntheticBase
        ? 'Verified against deterministic Stage 2.1 synthetic schema fields.'
        : 'Requires human finance verification before live P&L adoption.',
      updatedAt: isSyntheticBase ? '2026-11-27T00:00:00.000Z' : null,
    };
  }

  const dqThresholds: Record<string, { warningThreshold: number; breachThreshold: number }> = {};
  for (const p of DQ_THRESHOLD_POLICIES) {
    dqThresholds[p.id] = {
      warningThreshold: p.defaultWarning,
      breachThreshold: p.defaultBreach,
    };
  }

  const approvalPolicies: ApprovalWorkflowPolicy[] = [
    {
      id: 'APPR-01',
      name: 'Staging Batch Promotion to Sandbox Overlay',
      scope: 'Data & Integrations — CSV/XLSX imports exceeding validation gates',
      requiredApproverRoles: ['CEO', 'Data Administrator'],
      dualControlRecommended: true,
      slaHours: 24,
      enabled: true,
      enforcementMode: 'Simulated In-Browser Guard',
    },
    {
      id: 'APPR-02',
      name: 'Financial Assumption Sign-Off (FIN-ASSUMP-01..07)',
      scope: 'Settings & Governance — Changing provisional P&L model assumptions',
      requiredApproverRoles: ['CEO', 'Data Administrator'],
      dualControlRecommended: true,
      slaHours: 48,
      enabled: true,
      enforcementMode: 'Simulated In-Browser Guard',
    },
    {
      id: 'APPR-03',
      name: 'High-Impact AI Recommendation Execution (>₹2L Quarterly Upside)',
      scope: 'AI Insights & Recommendations — Cross-functional playbooks',
      requiredApproverRoles: ['CEO', 'Data Administrator'],
      dualControlRecommended: false,
      slaHours: 72,
      enabled: true,
      enforcementMode: 'Simulated In-Browser Guard',
    },
    {
      id: 'APPR-04',
      name: 'RBAC Permission Matrix & Retention Policy Change',
      scope: 'Settings & Governance — Access control & PII masking policies',
      requiredApproverRoles: ['Data Administrator'],
      dualControlRecommended: true,
      slaHours: 12,
      enabled: true,
      enforcementMode: 'Simulated In-Browser Guard',
    },
  ];

  const alertRules: GovernanceAlertRule[] = [
    {
      id: 'ALRT-01',
      name: 'Hard Reconciliation Failure (REC/REF/DEF)',
      triggerCondition: 'Any of the 19 automated reconciliation checks enters Failed status',
      severity: 'High',
      targetRoles: ['CEO', 'Data Administrator', 'Operations'],
      enabled: true,
      channel: 'In-App Notification Centre',
    },
    {
      id: 'ALRT-02',
      name: 'Custom Data-Quality SLA Breach',
      triggerCondition: 'Missing UTM %, Unlinked Tickets %, or Reverse Transit Days crosses breach threshold',
      severity: 'High',
      targetRoles: ['Data Administrator', 'Growth & Marketing', 'Operations'],
      enabled: true,
      channel: 'In-App Notification Centre',
    },
    {
      id: 'ALRT-03',
      name: 'Unverified Financial Assumptions Pending Sign-Off',
      triggerCondition: 'One or more transcript-derived / estimated FIN-ASSUMP entries remain unsigned',
      severity: 'Medium',
      targetRoles: ['CEO', 'Data Administrator'],
      enabled: true,
      channel: 'In-App Notification Centre',
    },
    {
      id: 'ALRT-04',
      name: 'RBAC Policy Violation / Denied Action Attempt',
      triggerCondition: 'A non-authorised role attempts to edit RBAC policies or sign off restricted controls',
      severity: 'Medium',
      targetRoles: ['Data Administrator'],
      enabled: true,
      channel: 'In-App Notification Centre',
    },
    {
      id: 'ALRT-05',
      name: 'Governance Dossier Exported',
      triggerCondition: 'Audit log CSV or full governance JSON package exported from Control Centre',
      severity: 'Info',
      targetRoles: ['CEO', 'Data Administrator'],
      enabled: true,
      channel: 'In-App Notification Centre',
    },
  ];

  const auditLog: EnterpriseAuditEvent[] = [
    {
      id: 'GOV-AUD-0001',
      timestamp: '2026-11-27T00:00:00.000Z',
      actorRole: 'Data Administrator',
      actorName: 'Automated Governance Engine',
      category: 'System Baseline',
      severity: 'Info',
      target: 'BRELTZ-SYNTH-2026-V1',
      summary: 'Initialized v2.1.0 deterministic analytics engine & 19 governance checks',
      detail: '13 normalized tables (28,108 records) validated with 0 hard reconciliation failures and 3 explicit governance warnings (COMP-01, COMP-02, FIN-01).',
    },
    {
      id: 'GOV-AUD-0002',
      timestamp: '2026-11-27T00:05:00.000Z',
      actorRole: 'Data Administrator',
      actorName: 'Automated Schema Audit',
      category: 'Financial Sign-Off',
      severity: 'Warning',
      target: 'FIN-ASSUMP-01, 03, 05, 07',
      summary: 'Flagged 4 non-synthetic financial assumptions for Breltz human finance review',
      detail: 'Transcript-derived, estimated, and illustrative assumptions separated from deterministic synthetic fields (FIN-ASSUMP-02, 04, 06).',
    },
    {
      id: 'GOV-AUD-0003',
      timestamp: '2026-11-27T00:10:00.000Z',
      actorRole: 'Data Administrator',
      actorName: 'Enterprise Policy Registry',
      category: 'RBAC Policy',
      severity: 'Info',
      target: 'DEFAULT_ENTERPRISE_RBAC_MATRIX',
      summary: 'Loaded 5-role × 13-permission simulated RBAC & 4 approval workflow guardrails',
      detail: 'Unified with Step 9 Data & Integrations permissions. Prototype in-browser enforcement only (no external SSO/IdP connected).',
    },
  ];

  return {
    schemaVersion: 1,
    activeRole: 'Data Administrator',
    rbacMatrix: cloneMatrix(DEFAULT_ENTERPRISE_RBAC_MATRIX),
    assumptionSignOffs,
    dqThresholds,
    approvalPolicies,
    alertRules,
    preferences: {
      defaultDatePreset: 'last-90d',
      currencyDisplayMode: 'compact',
      piiMaskingForNonCxRoles: true,
      requireNoteOnAssumptionSignOff: true,
      autoLogExports: true,
    },
    sensitivitySnapshots: [],
    auditLog,
  };
}

function cloneMatrix(matrix: EnterpriseRolePermissionMatrix): EnterpriseRolePermissionMatrix {
  return {
    CEO: { ...matrix.CEO },
    'Growth & Marketing': { ...matrix['Growth & Marketing'] },
    Operations: { ...matrix.Operations },
    'Customer Experience': { ...matrix['Customer Experience'] },
    'Data Administrator': { ...matrix['Data Administrator'] },
  };
}

export function getStakeholderNameForRole(role: GovernanceRole): string {
  return (
    ROLE_TO_STAKEHOLDER_DIRECTORY.find((r) => r.role === role)?.stakeholderName ??
    'Simulated Governance User'
  );
}

export function hasEnterprisePermission(
  matrix: EnterpriseRolePermissionMatrix,
  role: GovernanceRole,
  permission: EnterprisePermissionKey
): boolean {
  return Boolean(matrix[role]?.[permission]);
}

export function extractStep9PermissionMatrix(
  matrix: EnterpriseRolePermissionMatrix
): RolePermissionMatrix {
  const result = {} as RolePermissionMatrix;
  for (const role of ALL_GOVERNANCE_ROLES) {
    result[role] = {
      view_source_data: hasEnterprisePermission(matrix, role, 'view_source_data'),
      upload_files: hasEnterprisePermission(matrix, role, 'upload_files'),
      modify_mappings: hasEnterprisePermission(matrix, role, 'modify_mappings'),
      approve_imports: hasEnterprisePermission(matrix, role, 'approve_imports'),
      view_customer_records: hasEnterprisePermission(matrix, role, 'view_customer_records'),
      view_financial_assumptions: hasEnterprisePermission(matrix, role, 'view_financial_assumptions'),
      manage_connectors: hasEnterprisePermission(matrix, role, 'manage_connectors'),
    };
  }
  return result;
}

// Sanity link to ensure Step 9 helper stays aligned
export function verifyStep9PermissionParity(
  matrix: EnterpriseRolePermissionMatrix,
  role: GovernanceRole,
  key: GovernancePermissionKey
): boolean {
  return (
    hasEnterprisePermission(matrix, role, key) ===
    hasRolePermission(extractStep9PermissionMatrix(matrix), role, key)
  );
}

// ============================================================================
// 2. CUSTOM DQ THRESHOLD EVALUATOR (LIVE AGAINST ANALYTICS BUNDLE)
// ============================================================================

export function evaluateDqThresholdRules(
  bundle: AnalyticsBundle,
  overrides: Record<string, { warningThreshold: number; breachThreshold: number }>
): EvaluatedDqThresholdRule[] {
  const dqmById = new Map<string, DataQualityIndicator>(
    bundle.reconciliation.dataQualityIndicators.map((d) => [d.id, d])
  );

  const totalReturnLines =
    bundle.returns.customerReturnLineCount + bundle.returns.rtoLineCount;
  const uninspectedBacklogCount =
    bundle.operations.awaitingQcCount +
    bundle.operations.inReverseTransitCount +
    bundle.operations.awaitingReversePickupCount;
  const uninspectedBacklogPct = safePercent(uninspectedBacklogCount, totalReturnLines, 1).value;

  return DQ_THRESHOLD_POLICIES.map((basePolicy) => {
    const custom = overrides[basePolicy.id];
    const policy: DqThresholdPolicy = {
      ...basePolicy,
      warningThreshold: custom?.warningThreshold ?? basePolicy.defaultWarning,
      breachThreshold: custom?.breachThreshold ?? basePolicy.defaultBreach,
    };

    let liveValue: number | null = null;
    let liveFormatted = 'N/A';
    let detail = '';

    switch (policy.id) {
      case 'DQ-SLA-01': {
        const dqm = dqmById.get('DQM-02');
        liveValue = dqm?.pct ?? null;
        liveFormatted = liveValue === null ? 'N/A' : `${liveValue.toFixed(1)}%`;
        detail = dqm
          ? `${dqm.count.toLocaleString('en-IN')} of ${dqm.totalEvaluated.toLocaleString('en-IN')} orders have Missing or Unknown/Unresolved UTMs.`
          : 'No orders in active reporting window.';
        break;
      }
      case 'DQ-SLA-02': {
        const dqm = dqmById.get('DQM-01');
        liveValue = dqm?.pct ?? null;
        liveFormatted = liveValue === null ? 'N/A' : `${liveValue.toFixed(1)}%`;
        detail = dqm
          ? `${dqm.count.toLocaleString('en-IN')} of ${dqm.totalEvaluated.toLocaleString('en-IN')} support tickets lack a linked orderId.`
          : 'No support tickets in active reporting window.';
        break;
      }
      case 'DQ-SLA-03': {
        liveValue = bundle.operations.avgReverseTransitDays.value;
        liveFormatted =
          liveValue === null ? 'N/A' : bundle.operations.avgReverseTransitDays.formatted;
        detail =
          liveValue === null
            ? 'No completed reverse-transit legs in active window.'
            : `Average courier reverse-transit leg across active window returns (${bundle.operations.avgInventoryBlockedDays.value !== null ? `${bundle.operations.avgInventoryBlockedDays.formatted} avg blocked capital` : 'blocked days N/A'}).`;
        break;
      }
      case 'DQ-SLA-04': {
        liveValue = bundle.returns.resellablePct.value;
        liveFormatted = bundle.returns.resellablePct.formatted;
        detail = `${bundle.returns.resellableCount.toLocaleString('en-IN')} resellable (Grade A+B) out of ${bundle.operations.qcCompletedCount.toLocaleString('en-IN')} QC-completed returns.`;
        break;
      }
      case 'DQ-SLA-05': {
        liveValue = uninspectedBacklogPct;
        liveFormatted = liveValue === null ? 'N/A' : `${liveValue.toFixed(1)}%`;
        detail = `${uninspectedBacklogCount.toLocaleString('en-IN')} awaiting pickup/in-transit/pending QC out of ${totalReturnLines.toLocaleString('en-IN')} total return lines.`;
        break;
      }
    }

    let status: EvaluatedDqThresholdRule['status'] = 'N/A';
    if (liveValue !== null) {
      if (policy.direction === 'max') {
        if (liveValue >= policy.breachThreshold) status = 'Breach';
        else if (liveValue >= policy.warningThreshold) status = 'Warning';
        else status = 'Compliant';
      } else {
        if (liveValue <= policy.breachThreshold) status = 'Breach';
        else if (liveValue <= policy.warningThreshold) status = 'Warning';
        else status = 'Compliant';
      }
    }

    return {
      policy,
      liveValue,
      liveFormatted,
      status,
      detail,
    };
  });
}

// ============================================================================
// 3. GOVERNANCE HEALTH SCORE & CROSS-MODULE MATRIX
// ============================================================================

export function computeGovernanceHealthReport(
  bundle: AnalyticsBundle,
  state: EnterpriseGovernanceState
): GovernanceHealthScoreReport {
  const checks = bundle.reconciliation.checks;
  const hardChecksPassedCount = checks.filter((c) => c.status === 'Passed').length;
  const warningChecksCount = bundle.reconciliation.warningCount;
  const failedChecksCount = bundle.reconciliation.failedCount;
  const totalChecksCount = checks.length;

  const dqms = bundle.reconciliation.dataQualityIndicators;
  const healthyDqmCount = dqms.filter((d) => d.status === 'Healthy').length;
  const totalDqmCount = dqms.length;

  const evaluatedDqRules = evaluateDqThresholdRules(bundle, state.dqThresholds);
  const dqBreachCount = evaluatedDqRules.filter((r) => r.status === 'Breach').length;
  const dqWarningCount = evaluatedDqRules.filter((r) => r.status === 'Warning').length;

  const totalAssumptionsCount = FINANCIAL_ASSUMPTIONS_REGISTRY.length;
  const reviewedAssumptionsCount = FINANCIAL_ASSUMPTIONS_REGISTRY.filter((a) => {
    const rec = state.assumptionSignOffs[a.id];
    return rec && rec.status === 'Provisionally Accepted (Prototype)';
  }).length;

  // Pillar 1: Mathematical & Schema Reconciliation (35% weight)
  // Full credit for Passed, 70% credit for intentional governance Warning, 0% for Failed
  const reconciliationRaw =
    totalChecksCount > 0
      ? ((hardChecksPassedCount + warningChecksCount * 0.7) / totalChecksCount) * 100
      : 100;
  const reconciliationScore = Math.round(Math.max(0, Math.min(100, reconciliationRaw)));

  // Pillar 2: Live Data-Quality & SLA Hygiene (25% weight)
  const dqmBase = totalDqmCount > 0 ? (healthyDqmCount / totalDqmCount) * 100 : 100;
  const dqmAdjusted = Math.max(0, Math.min(100, dqmBase + 15 - dqBreachCount * 12 - dqWarningCount * 4));
  const dataQualityScore = Math.round(dqmAdjusted);

  // Pillar 3: Financial Assumption Governance (20% weight)
  const assumptionScore =
    totalAssumptionsCount > 0
      ? Math.round((reviewedAssumptionsCount / totalAssumptionsCount) * 100)
      : 100;

  // Pillar 4: Semantic Layer & Metric Coverage (10% weight)
  const governedMetricsCount = bundle.reconciliation.governedMetrics.length;
  const semanticScore = governedMetricsCount >= 12 ? 100 : Math.round((governedMetricsCount / 12) * 100);

  // Pillar 5: RBAC, Approval & Privacy Policy Posture (10% weight)
  const enabledPolicies = state.approvalPolicies.filter((p) => p.enabled).length;
  const enabledAlerts = state.alertRules.filter((a) => a.enabled).length;
  const adminLocked =
    hasEnterprisePermission(state.rbacMatrix, 'Data Administrator', 'modify_rbac_policies') &&
    !hasEnterprisePermission(state.rbacMatrix, 'Customer Experience', 'modify_rbac_policies');
  const policyRaw =
    (enabledPolicies / Math.max(1, state.approvalPolicies.length)) * 50 +
    (enabledAlerts / Math.max(1, state.alertRules.length)) * 25 +
    (state.preferences.piiMaskingForNonCxRoles ? 15 : 0) +
    (adminLocked ? 10 : 0);
  const policyScore = Math.round(Math.max(0, Math.min(100, policyRaw)));

  const overallScore = Math.round(
    reconciliationScore * 0.35 +
      dataQualityScore * 0.25 +
      assumptionScore * 0.2 +
      semanticScore * 0.1 +
      policyScore * 0.1
  );

  const grade: GovernanceHealthScoreReport['grade'] =
    failedChecksCount > 0 || overallScore < 70
      ? 'Review Required'
      : overallScore >= 88 && dqBreachCount === 0
        ? 'Enterprise Ready (Prototype)'
        : 'Governed — Action Items Open';

  const pillars: GovernanceHealthPillar[] = [
    {
      id: 'reconciliation',
      label: 'Reconciliation & Integrity',
      weightPct: 35,
      score: reconciliationScore,
      status: failedChecksCount > 0 ? 'At Risk' : warningChecksCount > 0 ? 'Attention' : 'Strong',
      summary: `${hardChecksPassedCount}/${totalChecksCount} passed · ${warningChecksCount} warnings · ${failedChecksCount} failed`,
      targetTab: 'reconciliation-dq',
    },
    {
      id: 'data-quality',
      label: 'Data Quality & SLA Rules',
      weightPct: 25,
      score: dataQualityScore,
      status: dqBreachCount > 0 ? 'At Risk' : dqWarningCount > 0 ? 'Attention' : 'Strong',
      summary: `${healthyDqmCount}/${totalDqmCount} monitors healthy · ${dqBreachCount} SLA ${dqBreachCount === 1 ? 'breach' : 'breaches'}`,
      targetTab: 'reconciliation-dq',
    },
    {
      id: 'assumptions',
      label: 'Financial Assumptions Sign-Off',
      weightPct: 20,
      score: assumptionScore,
      status: assumptionScore >= 85 ? 'Strong' : assumptionScore >= 50 ? 'Attention' : 'At Risk',
      summary: `${reviewedAssumptionsCount}/${totalAssumptionsCount} assumptions provisionally accepted`,
      targetTab: 'financial-assumptions',
    },
    {
      id: 'semantic',
      label: 'Governed Semantic Layer',
      weightPct: 10,
      score: semanticScore,
      status: semanticScore === 100 ? 'Strong' : 'Attention',
      summary: `${governedMetricsCount} canonical metrics locked to single engine`,
      targetTab: 'metrics-semantic',
    },
    {
      id: 'rbac-privacy',
      label: 'RBAC, Approvals & Privacy',
      weightPct: 10,
      score: policyScore,
      status: policyScore >= 85 ? 'Strong' : policyScore >= 65 ? 'Attention' : 'At Risk',
      summary: `${enabledPolicies}/${state.approvalPolicies.length} approval guards · PII masking ${state.preferences.piiMaskingForNonCxRoles ? 'ON' : 'OFF'}`,
      targetTab: 'rbac-policies',
    },
  ];

  return {
    overallScore,
    grade,
    pillars,
    hardChecksPassedCount,
    totalChecksCount,
    warningChecksCount,
    failedChecksCount,
    healthyDqmCount,
    totalDqmCount,
    reviewedAssumptionsCount,
    totalAssumptionsCount,
    activeAlertRulesCount: enabledAlerts,
    dqBreachCount,
  };
}

const MODULE_GOVERNANCE_SPECS: readonly {
  moduleId: ModuleId;
  label: string;
  section: string;
  ownerRole: GovernanceRole;
  epistemicBoundary: string;
}[] = [
  {
    moduleId: 'executive-overview',
    label: 'Executive Overview',
    section: 'Core Intelligence',
    ownerRole: 'CEO',
    epistemicBoundary: 'Modelled contribution excludes marketplace commissions, GST & fixed overheads (FIN-ASSUMP-07).',
  },
  {
    moduleId: 'return-intelligence',
    label: 'Return Intelligence',
    section: 'Core Intelligence',
    ownerRole: 'Operations',
    epistemicBoundary: 'Strict Customer-Initiated Return vs. COD RTO isolation; population-specific denominators.',
  },
  {
    moduleId: 'marketing-profitability',
    label: 'Marketing Profitability',
    section: 'Core Intelligence',
    ownerRole: 'Growth & Marketing',
    epistemicBoundary: 'Sample-aligned spend (FIN-ASSUMP-01) & pro-rata creative spend (FIN-ASSUMP-05); Missing UTMs never merged into Organic.',
  },
  {
    moduleId: 'product-content-audit',
    label: 'Product & Content Audit',
    section: 'Core Intelligence',
    ownerRole: 'Growth & Marketing',
    epistemicBoundary: 'Multi-variant basket overlap reconciled (REC-11); PDP claim mismatches traced to SKU records.',
  },
  {
    moduleId: 'customer-save-centre',
    label: 'Customer Save Centre',
    section: 'Action & Execution',
    ownerRole: 'Customer Experience',
    epistemicBoundary: 'Unlinked Freshdesk/WhatsApp tickets flagged (COMP-01); save actions are in-browser prototype simulations.',
  },
  {
    moduleId: 'ai-insights',
    label: 'AI Insights & Recommendations',
    section: 'Action & Execution',
    ownerRole: 'CEO',
    epistemicBoundary: 'Deterministic evidence-cited rules separating observed facts, hypotheses, recommendations & outcomes.',
  },
  {
    moduleId: 'operations-reverse-logistics',
    label: 'Operations & Reverse Logistics',
    section: 'Action & Execution',
    ownerRole: 'Operations',
    epistemicBoundary: 'Pending QC & in-transit units excluded from QC grade pass/fail denominators (DEF-02); Grade-B write-down = 40%.',
  },
  {
    moduleId: 'data-integrations',
    label: 'Data & Integrations',
    section: 'Platform & Administration',
    ownerRole: 'Data Administrator',
    epistemicBoundary: 'Simulated connectors & isolated staging sandbox; promoted imports never mutate BRELTZ-SYNTH-2026-V1.',
  },
  {
    moduleId: 'settings-governance',
    label: 'Settings & Governance',
    section: 'Platform & Administration',
    ownerRole: 'Data Administrator',
    epistemicBoundary: 'Automated internal integrity checks verify schema & math consistency (not external financial audit).',
  },
];

export function buildCrossModuleGovernanceMatrix(
  bundle: AnalyticsBundle,
  state: EnterpriseGovernanceState
): ModuleGovernanceRow[] {
  const unreviewedAssumptionIds = new Set(
    FINANCIAL_ASSUMPTIONS_REGISTRY.filter(
      (a) => state.assumptionSignOffs[a.id]?.status !== 'Provisionally Accepted (Prototype)'
    ).map((a) => a.id)
  );
  const comp01Warn = bundle.reconciliation.checks.some(
    (c) => c.id === 'COMP-01' && c.status !== 'Passed'
  );
  const comp02Warn = bundle.reconciliation.checks.some(
    (c) => c.id === 'COMP-02' && c.status !== 'Passed'
  );
  const hasHardFailure = bundle.reconciliation.failedCount > 0;

  return MODULE_GOVERNANCE_SPECS.map((spec) => {
    const metricsForModule = METRIC_DEFINITIONS.filter((m) =>
      m.dependentModules.some((dep) => dep.moduleId === spec.moduleId)
    );
    const assumptionsForModule = FINANCIAL_ASSUMPTIONS_REGISTRY.filter((a) =>
      a.modulesAffected.some((m) => m.toLowerCase() === spec.label.toLowerCase())
    );

    let openWarnings = assumptionsForModule.filter((a) =>
      unreviewedAssumptionIds.has(a.id)
    ).length;

    if (spec.moduleId === 'marketing-profitability' && comp02Warn) openWarnings += 1;
    if (spec.moduleId === 'customer-save-centre' && comp01Warn) openWarnings += 1;
    if (spec.moduleId === 'data-integrations' && (comp01Warn || comp02Warn)) openWarnings += 1;
    if (spec.moduleId === 'settings-governance') {
      openWarnings = bundle.reconciliation.warningCount;
    }

    const posture: ModuleGovernanceRow['posture'] = hasHardFailure
      ? 'Review Needed'
      : openWarnings > 0
        ? 'Warnings Open'
        : 'Governed';

    return {
      moduleId: spec.moduleId,
      label: spec.label,
      section: spec.section,
      ownerRole: spec.ownerRole,
      governedMetricCount: metricsForModule.length,
      governedMetricIds: metricsForModule.map((m) => m.id),
      linkedAssumptionCount: assumptionsForModule.length,
      linkedAssumptionIds: assumptionsForModule.map((a) => a.id),
      openGovernanceWarnings: openWarnings,
      posture,
      epistemicBoundary: spec.epistemicBoundary,
    };
  });
}

export function buildPriorityGovernanceActions(
  bundle: AnalyticsBundle,
  state: EnterpriseGovernanceState,
  evaluatedDqRules: EvaluatedDqThresholdRule[]
): PriorityGovernanceAction[] {
  const actions: PriorityGovernanceAction[] = [];

  // 1. Any hard reconciliation failure is P1
  for (const chk of bundle.reconciliation.checks) {
    if (chk.status === 'Failed') {
      actions.push({
        id: `ACT-${chk.id}`,
        priority: 'P1',
        category: 'Data Quality',
        title: `Resolve failed reconciliation check ${chk.id}: ${chk.name}`,
        detail: chk.detail,
        ownerRole: 'Data Administrator',
        targetTab: 'reconciliation-dq',
        actionLabel: 'Inspect Check',
      });
    }
  }

  // 2. Any custom DQ SLA breach is P1
  for (const rule of evaluatedDqRules) {
    if (rule.status === 'Breach') {
      actions.push({
        id: `ACT-${rule.policy.id}`,
        priority: 'P1',
        category: 'Data Quality',
        title: `DQ SLA Breach: ${rule.policy.label} (${rule.liveFormatted})`,
        detail: rule.detail,
        ownerRole: rule.policy.ownerRole,
        targetTab: 'reconciliation-dq',
        actionLabel: 'Review SLA Rule',
      });
    }
  }

  // 3. Pending financial assumption sign-offs are P2
  const pendingAssumptions = FINANCIAL_ASSUMPTIONS_REGISTRY.filter(
    (a) => state.assumptionSignOffs[a.id]?.status !== 'Provisionally Accepted (Prototype)'
  );
  if (pendingAssumptions.length > 0) {
    actions.push({
      id: 'ACT-FIN-SIGNOFF',
      priority: 'P2',
      category: 'Financial Sign-Off',
      title: `Complete finance verification for ${pendingAssumptions.length} modelled ${pendingAssumptions.length === 1 ? 'assumption' : 'assumptions'}`,
      detail: `Pending review: ${pendingAssumptions.map((a) => a.id).join(', ')}. Stress-test margin impact in the Sensitivity Lab before sign-off.`,
      ownerRole: 'CEO',
      targetTab: 'financial-assumptions',
      actionLabel: 'Review Assumptions',
    });
  }

  // 4. Data completeness warnings (COMP-01, COMP-02)
  const comp02 = bundle.reconciliation.checks.find((c) => c.id === 'COMP-02');
  if (comp02 && comp02.status === 'Warning') {
    actions.push({
      id: 'ACT-COMP-02',
      priority: 'P2',
      category: 'Data Quality',
      title: `Audit ${comp02.delta.toLocaleString('en-IN')} orders with Missing / Partial / Unresolved UTMs`,
      detail: comp02.detail,
      ownerRole: 'Growth & Marketing',
      targetTab: 'reconciliation-dq',
      actionLabel: 'Inspect UTM Gap',
    });
  }

  const comp01 = bundle.reconciliation.checks.find((c) => c.id === 'COMP-01');
  if (comp01 && comp01.status === 'Warning') {
    actions.push({
      id: 'ACT-COMP-01',
      priority: 'P3',
      category: 'Data Quality',
      title: `Review ${comp01.delta.toLocaleString('en-IN')} support tickets missing orderId linkage`,
      detail: comp01.detail,
      ownerRole: 'Customer Experience',
      targetTab: 'reconciliation-dq',
      actionLabel: 'Inspect Tickets',
    });
  }

  // 5. Privacy masking disabled reminder
  if (!state.preferences.piiMaskingForNonCxRoles) {
    actions.push({
      id: 'ACT-PII-MASK',
      priority: 'P2',
      category: 'Policy Control',
      title: 'Re-enable simulated PII masking for non-CX roles',
      detail: 'Customer name and consent-channel masking is currently disabled in Workspace & Data Protection.',
      ownerRole: 'Data Administrator',
      targetTab: 'workspace-protection',
      actionLabel: 'Review Protection',
    });
  }

  return actions;
}

// ============================================================================
// 4. PURE STATE MUTATION HELPERS (WITH RBAC GUARDS & AUDIT LOGGING)
// ============================================================================

function nextAuditId(auditLog: readonly EnterpriseAuditEvent[]): string {
  const num = auditLog.length + 1;
  return `GOV-AUD-${String(num).padStart(4, '0')}`;
}

export interface GovernanceMutationResult {
  allowed: boolean;
  reason?: string;
  nextState: EnterpriseGovernanceState;
  emittedEvent: EnterpriseAuditEvent;
}

export function toggleEnterpriseRolePermission(
  state: EnterpriseGovernanceState,
  targetRole: GovernanceRole,
  permissionKey: EnterprisePermissionKey,
  nowIso: string = new Date().toISOString()
): GovernanceMutationResult {
  const canEdit = hasEnterprisePermission(state.rbacMatrix, state.activeRole, 'modify_rbac_policies');
  const actorName = getStakeholderNameForRole(state.activeRole);

  if (!canEdit) {
    const deniedEvent: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName,
      category: 'Policy Denied',
      severity: 'Warning',
      target: `${targetRole} · ${permissionKey}`,
      summary: `Blocked RBAC edit attempt by ${state.activeRole}`,
      detail: `Role "${state.activeRole}" lacks "modify_rbac_policies". Only Data Administrator can modify the enterprise RBAC matrix.`,
    };
    return {
      allowed: false,
      reason: `Role "${state.activeRole}" cannot edit RBAC policies. Switch to Data Administrator to modify permissions.`,
      nextState: {
        ...state,
        auditLog: [deniedEvent, ...state.auditLog].slice(0, 120),
      },
      emittedEvent: deniedEvent,
    };
  }

  // Guardrail: Data Administrator cannot lock themselves out of modify_rbac_policies
  if (targetRole === 'Data Administrator' && permissionKey === 'modify_rbac_policies') {
    const lockEvent: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName,
      category: 'Policy Denied',
      severity: 'Warning',
      target: 'Data Administrator · modify_rbac_policies',
      summary: 'Prevented self-lockout on Data Administrator RBAC permission',
      detail: 'Platform safety guardrail preserves modify_rbac_policies for Data Administrator to prevent irreversible governance lockout.',
    };
    return {
      allowed: false,
      reason: 'Data Administrator cannot revoke its own RBAC administration permission (anti-lockout guardrail).',
      nextState: {
        ...state,
        auditLog: [lockEvent, ...state.auditLog].slice(0, 120),
      },
      emittedEvent: lockEvent,
    };
  }

  const prevVal = Boolean(state.rbacMatrix[targetRole][permissionKey]);
  const nextVal = !prevVal;
  const nextMatrix = cloneMatrix(state.rbacMatrix);
  nextMatrix[targetRole][permissionKey] = nextVal;

  const event: EnterpriseAuditEvent = {
    id: nextAuditId(state.auditLog),
    timestamp: nowIso,
    actorRole: state.activeRole,
    actorName,
    category: 'RBAC Policy',
    severity: 'Info',
    target: `${targetRole} · ${permissionKey}`,
    summary: `${nextVal ? 'Granted' : 'Revoked'} "${permissionKey}" for ${targetRole}`,
    detail: `Simulated RBAC policy updated from ${prevVal ? 'Allowed' : 'Restricted'} to ${nextVal ? 'Allowed' : 'Restricted'}.`,
  };

  return {
    allowed: true,
    nextState: {
      ...state,
      rbacMatrix: nextMatrix,
      auditLog: [event, ...state.auditLog].slice(0, 120),
    },
    emittedEvent: event,
  };
}

export function updateFinancialAssumptionSignOff(
  state: EnterpriseGovernanceState,
  params: {
    assumptionId: string;
    status: AssumptionSignOffStatus;
    reviewNote: string;
  },
  nowIso: string = new Date().toISOString()
): GovernanceMutationResult {
  const canSignOff = hasEnterprisePermission(
    state.rbacMatrix,
    state.activeRole,
    'sign_off_financial_assumptions'
  );
  const actorName = getStakeholderNameForRole(state.activeRole);

  if (!canSignOff) {
    const deniedEvent: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName,
      category: 'Policy Denied',
      severity: 'Warning',
      target: params.assumptionId,
      summary: `Blocked financial sign-off attempt on ${params.assumptionId} by ${state.activeRole}`,
      detail: `Only roles holding "sign_off_financial_assumptions" (CEO or Data Administrator) may update financial assumption sign-off state.`,
    };
    return {
      allowed: false,
      reason: `Role "${state.activeRole}" is not authorised to sign off financial assumptions.`,
      nextState: {
        ...state,
        auditLog: [deniedEvent, ...state.auditLog].slice(0, 120),
      },
      emittedEvent: deniedEvent,
    };
  }

  const trimmedNote = params.reviewNote.trim();
  if (state.preferences.requireNoteOnAssumptionSignOff && trimmedNote.length < 4) {
    const rejectedEvent: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName,
      category: 'Policy Denied',
      severity: 'Info',
      target: params.assumptionId,
      summary: `Sign-off note required for ${params.assumptionId}`,
      detail: 'Workspace policy requires a rationale note (≥4 characters) before recording a financial sign-off transition.',
    };
    return {
      allowed: false,
      reason: 'Please enter a brief finance review note (at least 4 characters) before saving sign-off.',
      nextState: {
        ...state,
        auditLog: [rejectedEvent, ...state.auditLog].slice(0, 120),
      },
      emittedEvent: rejectedEvent,
    };
  }

  const prevStatus = state.assumptionSignOffs[params.assumptionId]?.status ?? 'Pending Finance Sign-Off';
  const updatedRecord: AssumptionSignOffRecord = {
    assumptionId: params.assumptionId,
    status: params.status,
    reviewerRole: state.activeRole,
    reviewerName: actorName,
    reviewNote: trimmedNote || 'Status updated via Governance Control Centre.',
    updatedAt: nowIso,
  };

  const event: EnterpriseAuditEvent = {
    id: nextAuditId(state.auditLog),
    timestamp: nowIso,
    actorRole: state.activeRole,
    actorName,
    category: 'Financial Sign-Off',
    severity: 'Info',
    target: params.assumptionId,
    summary: `Updated ${params.assumptionId} sign-off: ${prevStatus} → ${params.status}`,
    detail: `Reviewer note: "${updatedRecord.reviewNote}" (prototype sign-off only; does not modify synthetic records).`,
  };

  return {
    allowed: true,
    nextState: {
      ...state,
      assumptionSignOffs: {
        ...state.assumptionSignOffs,
        [params.assumptionId]: updatedRecord,
      },
      auditLog: [event, ...state.auditLog].slice(0, 120),
    },
    emittedEvent: event,
  };
}

export function updateDqThresholdPolicy(
  state: EnterpriseGovernanceState,
  params: {
    policyId: string;
    warningThreshold: number;
    breachThreshold: number;
  },
  nowIso: string = new Date().toISOString()
): GovernanceMutationResult {
  const canEdit = hasEnterprisePermission(state.rbacMatrix, state.activeRole, 'edit_dq_thresholds');
  const actorName = getStakeholderNameForRole(state.activeRole);

  if (!canEdit) {
    const deniedEvent: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName,
      category: 'Policy Denied',
      severity: 'Warning',
      target: params.policyId,
      summary: `Blocked DQ threshold edit on ${params.policyId} by ${state.activeRole}`,
      detail: 'Only Data Administrator or Operations can adjust Data-Quality SLA thresholds.',
    };
    return {
      allowed: false,
      reason: `Role "${state.activeRole}" cannot modify Data-Quality SLA thresholds.`,
      nextState: {
        ...state,
        auditLog: [deniedEvent, ...state.auditLog].slice(0, 120),
      },
      emittedEvent: deniedEvent,
    };
  }

  const policy = DQ_THRESHOLD_POLICIES.find((p) => p.id === params.policyId);
  if (!policy) {
    throw new Error(`Unknown DQ threshold policy: ${params.policyId}`);
  }

  // Enforce directional ordering (max: warning < breach; min: warning > breach)
  if (policy.direction === 'max' && params.warningThreshold >= params.breachThreshold) {
    const errEvent: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName,
      category: 'Policy Denied',
      severity: 'Info',
      target: params.policyId,
      summary: `Rejected invalid threshold range on ${params.policyId}`,
      detail: 'For ceiling rules, warning threshold must be strictly lower than breach threshold.',
    };
    return {
      allowed: false,
      reason: 'For ceiling rules, Warning threshold must be lower than Breach threshold.',
      nextState: state,
      emittedEvent: errEvent,
    };
  }
  if (policy.direction === 'min' && params.warningThreshold <= params.breachThreshold) {
    const errEvent: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName,
      category: 'Policy Denied',
      severity: 'Info',
      target: params.policyId,
      summary: `Rejected invalid floor threshold range on ${params.policyId}`,
      detail: 'For floor rules, warning threshold must be strictly higher than breach threshold.',
    };
    return {
      allowed: false,
      reason: 'For floor rules, Warning threshold must be higher than Breach threshold.',
      nextState: state,
      emittedEvent: errEvent,
    };
  }

  const event: EnterpriseAuditEvent = {
    id: nextAuditId(state.auditLog),
    timestamp: nowIso,
    actorRole: state.activeRole,
    actorName,
    category: 'DQ Threshold',
    severity: 'Info',
    target: params.policyId,
    summary: `Updated ${policy.label} SLA (${params.warningThreshold}${policy.unit} warn / ${params.breachThreshold}${policy.unit} breach)`,
    detail: `Threshold policy recalibrated by ${state.activeRole}; evaluated live against active AnalyticsBundle slice.`,
  };

  return {
    allowed: true,
    nextState: {
      ...state,
      dqThresholds: {
        ...state.dqThresholds,
        [params.policyId]: {
          warningThreshold: params.warningThreshold,
          breachThreshold: params.breachThreshold,
        },
      },
      auditLog: [event, ...state.auditLog].slice(0, 120),
    },
    emittedEvent: event,
  };
}

export function createSensitivitySnapshot(
  state: EnterpriseGovernanceState,
  bundle: AnalyticsBundle,
  params: {
    name: string;
    windowLabel: string;
    input: ContributionSensitivityInput;
  },
  nowIso: string = new Date().toISOString()
): GovernanceMutationResult {
  const trimmedName = params.name.trim() || `Scenario #${state.sensitivitySnapshots.length + 1}`;
  const result = computeContributionSensitivity(
    bundle.contribution,
    bundle.returns,
    bundle.channels,
    params.input
  );
  const snapshot: SensitivityScenarioSnapshot = {
    id: `SNAP-${String(state.sensitivitySnapshots.length + 1).padStart(3, '0')}`,
    name: trimmedName,
    createdAt: nowIso,
    createdByRole: state.activeRole,
    windowLabel: params.windowLabel,
    input: { ...params.input },
    result,
  };

  const event: EnterpriseAuditEvent = {
    id: nextAuditId(state.auditLog),
    timestamp: nowIso,
    actorRole: state.activeRole,
    actorName: getStakeholderNameForRole(state.activeRole),
    category: 'Sensitivity Snapshot',
    severity: 'Info',
    target: snapshot.id,
    summary: `Saved sensitivity snapshot "${trimmedName}" (${result.scenarioMarginPct !== null ? `${result.scenarioMarginPct.toFixed(1)}%` : 'N/A'} margin)`,
    detail: `Grade-B ${params.input.gradeBWriteDownPct}%, Mkt Scale ${params.input.marketingScaleMultiplier.toFixed(2)}×, Marketplace Comm. ${params.input.illustrativeMarketplaceCommissionPct}% · Delta ${result.rupeeDeltaAfterMarketing >= 0 ? '+' : '−'}${formatInrExact(Math.abs(result.rupeeDeltaAfterMarketing))}.`,
  };

  return {
    allowed: true,
    nextState: {
      ...state,
      sensitivitySnapshots: [snapshot, ...state.sensitivitySnapshots].slice(0, 6),
      auditLog: [event, ...state.auditLog].slice(0, 120),
    },
    emittedEvent: event,
  };
}

export function appendManualGovernanceNote(
  state: EnterpriseGovernanceState,
  params: { target: string; note: string },
  nowIso: string = new Date().toISOString()
): GovernanceMutationResult {
  const trimmed = params.note.trim();
  if (trimmed.length < 4) {
    const emptyErr: EnterpriseAuditEvent = {
      id: nextAuditId(state.auditLog),
      timestamp: nowIso,
      actorRole: state.activeRole,
      actorName: getStakeholderNameForRole(state.activeRole),
      category: 'Manual Review Note',
      severity: 'Info',
      target: params.target || 'Governance Control Centre',
      summary: 'Rejected empty governance note',
      detail: 'Note must be at least 4 characters.',
    };
    return {
      allowed: false,
      reason: 'Please enter a review note of at least 4 characters.',
      nextState: state,
      emittedEvent: emptyErr,
    };
  }

  const event: EnterpriseAuditEvent = {
    id: nextAuditId(state.auditLog),
    timestamp: nowIso,
    actorRole: state.activeRole,
    actorName: getStakeholderNameForRole(state.activeRole),
    category: 'Manual Review Note',
    severity: 'Info',
    target: params.target.trim() || 'Enterprise Governance',
    summary: `Logged governance review note (${params.target.trim() || 'General'})`,
    detail: trimmed,
  };

  return {
    allowed: true,
    nextState: {
      ...state,
      auditLog: [event, ...state.auditLog].slice(0, 120),
    },
    emittedEvent: event,
  };
}

// ============================================================================
// 5. GOVERNANCE DOSSIER EXPORT SERIALIZERS (JSON & RFC-4180 CSV)
// ============================================================================

export function buildGovernanceDossierJson(
  bundle: AnalyticsBundle,
  state: EnterpriseGovernanceState,
  windowLabel: string
): string {
  const health = computeGovernanceHealthReport(bundle, state);
  const dqRules = evaluateDqThresholdRules(bundle, state.dqThresholds);
  const moduleMatrix = buildCrossModuleGovernanceMatrix(bundle, state);

  const payload = {
    exportedAt: new Date().toISOString(),
    exportedByRole: state.activeRole,
    application: 'Breltz Intelligence — Enterprise Governance Dossier',
    datasetProvenance: {
      version: bundle.datasetVersion,
      seed: bundle.seedVersion,
      activeWindow: windowLabel,
      matchedOrders: bundle.commerce.totalOrders,
      retainedRevenueFormatted: formatInrCompact(bundle.contribution.retainedRevenue),
      disclaimer: bundle.reconciliation.integrityDisclaimer,
    },
    governanceHealth: health,
    reconciliationChecks: bundle.reconciliation.checks,
    dataQualityMonitors: bundle.reconciliation.dataQualityIndicators,
    customDqSlaRules: dqRules,
    governedMetricsCount: bundle.reconciliation.governedMetrics.length,
    financialAssumptionSignOffs: state.assumptionSignOffs,
    crossModuleGovernanceMatrix: moduleMatrix,
    rbacMatrix: state.rbacMatrix,
    approvalPolicies: state.approvalPolicies,
    sensitivitySnapshots: state.sensitivitySnapshots,
    auditLog: state.auditLog,
  };

  return JSON.stringify(payload, null, 2);
}

function escapeCsvCell(value: string): string {
  const neutralized = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  if (/[",\n\r]/.test(neutralized)) {
    return `"${neutralized.replace(/"/g, '""')}"`;
  }
  return neutralized;
}

export function buildAuditLogCsv(auditLog: readonly EnterpriseAuditEvent[]): string {
  const headers = [
    'Event ID',
    'Timestamp (UTC)',
    'Actor Role',
    'Actor Name',
    'Category',
    'Severity',
    'Target',
    'Summary',
    'Detail',
  ];
  const lines = [headers.join(',')];
  for (const ev of auditLog) {
    lines.push(
      [
        ev.id,
        ev.timestamp,
        ev.actorRole,
        ev.actorName,
        ev.category,
        ev.severity,
        ev.target,
        ev.summary,
        ev.detail,
      ]
        .map((cell) => escapeCsvCell(String(cell)))
        .join(',')
    );
  }
  return lines.join('\n');
}

// ============================================================================
// 6. SAFE BROWSER PERSISTENCE & STORAGE FOOTPRINT DIAGNOSTICS
// ============================================================================

export function serializeEnterpriseGovernanceState(state: EnterpriseGovernanceState): string {
  return JSON.stringify(state);
}

export function deserializeEnterpriseGovernanceState(raw: string | null): EnterpriseGovernanceState {
  const defaults = buildDefaultEnterpriseGovernanceState();
  if (!raw) return defaults;
  try {
    const parsed = JSON.parse(raw) as Partial<EnterpriseGovernanceState>;
    if (!parsed || parsed.schemaVersion !== 1) return defaults;

    const validRole = ALL_GOVERNANCE_ROLES.includes(parsed.activeRole as GovernanceRole)
      ? (parsed.activeRole as GovernanceRole)
      : defaults.activeRole;

    // Merge RBAC matrix cleanly to preserve any newly added permission keys
    const mergedMatrix = cloneMatrix(defaults.rbacMatrix);
    if (parsed.rbacMatrix) {
      for (const role of ALL_GOVERNANCE_ROLES) {
        const savedRolePerms = parsed.rbacMatrix[role];
        if (savedRolePerms && typeof savedRolePerms === 'object') {
          for (const perm of ENTERPRISE_PERMISSIONS) {
            if (typeof savedRolePerms[perm.key] === 'boolean') {
              mergedMatrix[role][perm.key] = savedRolePerms[perm.key];
            }
          }
        }
      }
      // Always uphold anti-lockout guardrail
      mergedMatrix['Data Administrator'].modify_rbac_policies = true;
    }

    const mergedSignOffs: Record<string, AssumptionSignOffRecord> = {
      ...defaults.assumptionSignOffs,
    };
    if (parsed.assumptionSignOffs && typeof parsed.assumptionSignOffs === 'object') {
      for (const a of FINANCIAL_ASSUMPTIONS_REGISTRY) {
        const saved = parsed.assumptionSignOffs[a.id];
        if (saved && typeof saved.status === 'string') {
          mergedSignOffs[a.id] = saved;
        }
      }
    }

    const mergedThresholds = { ...defaults.dqThresholds };
    if (parsed.dqThresholds && typeof parsed.dqThresholds === 'object') {
      for (const p of DQ_THRESHOLD_POLICIES) {
        const saved = parsed.dqThresholds[p.id];
        if (
          saved &&
          typeof saved.warningThreshold === 'number' &&
          typeof saved.breachThreshold === 'number'
        ) {
          mergedThresholds[p.id] = saved;
        }
      }
    }

    return {
      schemaVersion: 1,
      activeRole: validRole,
      rbacMatrix: mergedMatrix,
      assumptionSignOffs: mergedSignOffs,
      dqThresholds: mergedThresholds,
      approvalPolicies: Array.isArray(parsed.approvalPolicies) && parsed.approvalPolicies.length > 0
        ? parsed.approvalPolicies
        : defaults.approvalPolicies,
      alertRules: Array.isArray(parsed.alertRules) && parsed.alertRules.length > 0
        ? parsed.alertRules
        : defaults.alertRules,
      preferences: {
        ...defaults.preferences,
        ...(parsed.preferences ?? {}),
      },
      sensitivitySnapshots: Array.isArray(parsed.sensitivitySnapshots)
        ? parsed.sensitivitySnapshots.slice(0, 6)
        : [],
      auditLog: Array.isArray(parsed.auditLog) && parsed.auditLog.length > 0
        ? parsed.auditLog.slice(0, 120)
        : defaults.auditLog,
    };
  } catch {
    return defaults;
  }
}

export function loadEnterpriseGovernanceState(): EnterpriseGovernanceState {
  if (typeof window === 'undefined') return buildDefaultEnterpriseGovernanceState();
  try {
    const raw = window.localStorage.getItem(ENTERPRISE_GOVERNANCE_STORAGE_KEY);
    return deserializeEnterpriseGovernanceState(raw);
  } catch {
    return buildDefaultEnterpriseGovernanceState();
  }
}

export function saveEnterpriseGovernanceState(state: EnterpriseGovernanceState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      ENTERPRISE_GOVERNANCE_STORAGE_KEY,
      serializeEnterpriseGovernanceState(state)
    );
  } catch {
    // Ignore quota or storage restriction errors
  }
}

export interface BrowserStorageKeyDiagnostic {
  key: string;
  bytes: number;
  scope: string;
}

export function inspectBreltzBrowserStorage(): BrowserStorageKeyDiagnostic[] {
  if (typeof window === 'undefined') return [];
  try {
    const results: BrowserStorageKeyDiagnostic[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith('breltz.')) continue;
      const val = window.localStorage.getItem(key) ?? '';
      let scope = 'Workspace Preference';
      if (key.includes('enterpriseGovernance')) scope = 'Step 10 Enterprise Governance & Audit';
      else if (key.includes('dataIntegrations')) scope = 'Step 9 Staging & Connector Sandbox';
      else if (key.includes('sidebar')) scope = 'Navigation Layout State';
      else if (key.includes('Stakeholder')) scope = 'Active Stakeholder Profile';
      results.push({ key, bytes: val.length * 2, scope });
    }
    return results.sort((a, b) => a.key.localeCompare(b.key));
  } catch {
    return [];
  }
}

export function countReconciliationByStatus(checks: readonly ReconciliationCheckItem[]): {
  passed: number;
  warning: number;
  failed: number;
} {
  let passed = 0;
  let warning = 0;
  let failed = 0;
  for (const c of checks) {
    if (c.status === 'Passed') passed += 1;
    else if (c.status === 'Warning') warning += 1;
    else failed += 1;
  }
  return { passed, warning, failed };
}
