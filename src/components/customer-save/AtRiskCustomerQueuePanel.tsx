import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
  MessageSquareText,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  X,
} from 'lucide-react';
import {
  buildCaseCrossModuleHandoffs,
  formatInrExact,
  getCaseEntityLinks,
  getInterventionTemplate,
  type CaseHandoffLink,
  type CustomerSaveCaseRecord,
  type SaveRiskCategory,
  type ServicePriorityLevel,
} from '../../analytics';
import type { EntityKey } from '../../data';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

export type QueueQuickPreset =
  | 'all'
  | 'critical-high'
  | 'explicit-return'
  | 'unlinked'
  | 'content-mismatch'
  | 'unresolved';

interface AtRiskCustomerQueuePanelProps {
  cases: CustomerSaveCaseRecord[];
  quickPreset: QueueQuickPreset;
  onQuickPresetChange: (preset: QueueQuickPreset) => void;
  onOpenInWorkspace: (caseId: string) => void;
  onInspectEntity: (entityKey: EntityKey, recordId: string) => void;
  onCrossModuleHandoff: (link: CaseHandoffLink) => void;
  onResetFilters: () => void;
}

interface QueueTableRow extends Record<string, unknown> {
  caseId: string;
  customerName: string;
  customerId: string;
  customerType: string;
  orderIdDisplay: string;
  rawOrderId: string | null;
  orderDateDisplay: string;
  deliveryDateDisplay: string;
  timeSinceDeliveryDays: number;
  timeSinceDeliveryLabel: string;
  productLabel: string;
  sku: string;
  colour: string;
  salesChannel: string;
  paymentMode: string;
  ticketStatus: string;
  ticketCount: number;
  issueCategory: string;
  riskScoreSort: number;
  riskScoreLabel: string;
  riskCategory: SaveRiskCategory;
  servicePriority: ServicePriorityLevel;
  riskExplanation: string;
  supportingEvidenceCount: number;
  recommendedNextAction: string;
  assignedOwner: string;
  latestTicketDate: string;
  workflowStatus: string;
  outcomeState: string;
  isExplicitReturnRequest: boolean;
  isCodRtoOrder: boolean;
  isUserModified: boolean;
}

function formatProductWithColour(productName: string, colour: string): string {
  if (!colour || colour === '—') return productName;
  if (productName.toLowerCase().includes(colour.toLowerCase())) return productName;
  return `${productName} (${colour})`;
}

function riskCategoryTone(cat: SaveRiskCategory): string {
  switch (cat) {
    case 'Critical':
      return 'text-[#FCA5A5] font-semibold';
    case 'High':
      return 'text-[#F5B942] font-semibold';
    case 'Medium':
      return 'text-[#A5B4FC] font-medium';
    case 'Low':
      return 'text-[#5EEAD4]';
    case 'Insufficient Evidence':
      return 'text-[#94A3B8] italic';
  }
}

function servicePriorityTone(priority: ServicePriorityLevel): string {
  switch (priority) {
    case 'Immediate':
      return 'text-[#FCA5A5] font-semibold';
    case 'High':
      return 'text-[#F5B942] font-medium';
    case 'Standard':
      return 'text-[#A8B6CC]';
  }
}

export function AtRiskCustomerQueuePanel({
  cases,
  quickPreset,
  onQuickPresetChange,
  onOpenInWorkspace,
  onInspectEntity,
  onCrossModuleHandoff,
  onResetFilters,
}: AtRiskCustomerQueuePanelProps) {
  const [drawerCaseId, setDrawerCaseId] = useState<string | null>(null);

  const presetFilteredCases = useMemo(() => {
    switch (quickPreset) {
      case 'critical-high':
        return cases.filter(
          (c) => c.risk.category === 'Critical' || c.risk.category === 'High'
        );
      case 'explicit-return':
        return cases.filter((c) => c.risk.isExplicitReturnRequest);
      case 'unlinked':
        return cases.filter((c) => c.orderId === null);
      case 'content-mismatch':
        return cases.filter(
          (c) => c.hasProductContentDiscrepancy || c.hasCreativeSpecMismatch
        );
      case 'unresolved':
        return cases.filter(
          (c) => c.ticketStatus !== 'Resolved' || c.outcomeState === 'Case Unresolved'
        );
      default:
        return cases;
    }
  }, [cases, quickPreset]);

  const caseById = useMemo(() => {
    const map = new Map<string, CustomerSaveCaseRecord>();
    for (const c of cases) map.set(c.caseId, c);
    return map;
  }, [cases]);

  const activeDrawerCase = drawerCaseId ? caseById.get(drawerCaseId) ?? null : null;

  const presetCounts = useMemo(
    () => ({
      all: cases.length,
      criticalHigh: cases.filter(
        (c) => c.risk.category === 'Critical' || c.risk.category === 'High'
      ).length,
      explicitReturn: cases.filter((c) => c.risk.isExplicitReturnRequest).length,
      unlinked: cases.filter((c) => c.orderId === null).length,
      contentMismatch: cases.filter(
        (c) => c.hasProductContentDiscrepancy || c.hasCreativeSpecMismatch
      ).length,
      unresolved: cases.filter(
        (c) => c.ticketStatus !== 'Resolved' || c.outcomeState === 'Case Unresolved'
      ).length,
    }),
    [cases]
  );

  const tableRows = useMemo<QueueTableRow[]>(
    () =>
      presetFilteredCases.map((c) => ({
        caseId: c.caseId,
        customerName: c.customerName,
        customerId: c.customerId,
        customerType: c.customerType,
        orderIdDisplay: c.orderId ?? 'Unlinked (Missing Order ID)',
        rawOrderId: c.orderId,
        orderDateDisplay: c.orderDate ?? '—',
        deliveryDateDisplay: c.deliveryDate ?? 'Not delivered / N/A',
        timeSinceDeliveryDays: c.timeSinceDeliveryDays ?? -1,
        timeSinceDeliveryLabel:
          c.timeSinceDeliveryDays !== null ? `${c.timeSinceDeliveryDays}d post-delivery` : 'N/A',
        productLabel: formatProductWithColour(c.productName, c.colour),
        sku: c.sku,
        colour: c.colour,
        salesChannel: c.salesChannel,
        paymentMode: c.paymentMode,
        ticketStatus: c.ticketStatus,
        ticketCount: c.ticketCount,
        issueCategory: c.issueClassification.category,
        riskScoreSort: c.risk.score ?? -1,
        riskScoreLabel: c.risk.score !== null ? `${c.risk.score}/100` : 'N/A',
        riskCategory: c.risk.category,
        servicePriority: c.risk.servicePriority,
        riskExplanation: c.risk.reasonForClassification,
        supportingEvidenceCount: c.supportingEvidenceCount,
        recommendedNextAction: c.recommendedNextAction,
        assignedOwner: c.assignedOwner,
        latestTicketDate: c.latestTicketDate,
        workflowStatus: c.workflowStatus,
        outcomeState: c.outcomeState,
        isExplicitReturnRequest: c.risk.isExplicitReturnRequest,
        isCodRtoOrder: c.isCodRtoOrder,
        isUserModified: c.isUserModified,
      })),
    [presetFilteredCases]
  );

  const columns = useMemo<DataTableColumn<QueueTableRow>[]>(
    () => [
      {
        key: 'riskScoreSort',
        label: 'Return Risk',
        render: (_v, row) => (
          <div className="min-w-[104px]">
            <div className={`font-mono text-xs ${riskCategoryTone(row.riskCategory)}`}>
              {row.riskCategory}
            </div>
            <div className="font-mono text-[11px] text-[#8DA0BC] tabular-nums">
              Score: {row.riskScoreLabel}
            </div>
          </div>
        ),
      },
      {
        key: 'servicePriority',
        label: 'Service Priority',
        render: (_v, row) => (
          <div className="min-w-[92px]">
            <div className={`font-mono text-xs ${servicePriorityTone(row.servicePriority)}`}>
              {row.servicePriority}
            </div>
            <div className="text-[10.5px] text-[#7E92AF]">
              {row.isExplicitReturnRequest ? 'Return rights first' : 'CX SLA tier'}
            </div>
          </div>
        ),
      },
      {
        key: 'customerName',
        label: 'Customer',
        render: (_v, row) => (
          <div className="min-w-[138px]">
            <div className="font-medium text-[#F1F5F9]">{row.customerName}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">
              {row.customerId} · {row.customerType}
            </div>
          </div>
        ),
      },
      {
        key: 'orderIdDisplay',
        label: 'Order & Delivery',
        render: (_v, row) => (
          <div className="min-w-[138px]">
            <div
              className={
                row.rawOrderId
                  ? 'font-mono text-xs text-[#2DD4BF]'
                  : 'font-mono text-xs italic text-[#F5B942]'
              }
            >
              {row.rawOrderId ?? 'Unlinked'}
            </div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">
              {row.rawOrderId ? `${row.orderDateDisplay} · ${row.timeSinceDeliveryLabel}` : 'Order ID missing'}
            </div>
          </div>
        ),
      },
      {
        key: 'productLabel',
        label: 'Product / SKU & Channel',
        render: (_v, row) => (
          <div className="min-w-[168px] max-w-[220px] whitespace-normal">
            <div className="text-xs text-[#E2E8F0] leading-snug">{row.productLabel}</div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">
              {row.sku} · {row.salesChannel} · {row.paymentMode}
            </div>
          </div>
        ),
      },
      {
        key: 'issueCategory',
        label: 'Issue & Ticket Status',
        render: (_v, row) => (
          <div className="min-w-[152px]">
            <div className="text-xs font-medium text-[#F1F5F9]">{row.issueCategory}</div>
            <div className="text-[10.5px] text-[#8DA0BC]">
              {row.ticketStatus}
              {row.ticketCount > 1 ? ` · ${row.ticketCount} tickets` : ''}
              {row.isCodRtoOrder ? ' · COD RTO' : ''}
            </div>
          </div>
        ),
      },
      {
        key: 'riskExplanation',
        label: 'Risk Explanation & Evidence',
        render: (_v, row) => (
          <div className="min-w-[200px] max-w-[260px] whitespace-normal">
            <div className="text-[11.5px] text-[#CBD5E1] line-clamp-2 leading-snug">
              {row.riskExplanation}
            </div>
            <div className="mt-0.5 font-mono text-[10.5px] text-[#7E92AF]">
              {row.supportingEvidenceCount} evidence signals · Last: {row.latestTicketDate}
            </div>
          </div>
        ),
      },
      {
        key: 'recommendedNextAction',
        label: 'Recommended Action & Owner',
        render: (_v, row) => (
          <div className="min-w-[190px] max-w-[240px] whitespace-normal">
            <div className="text-[11.5px] text-[#5EEAD4] line-clamp-2 leading-snug">
              {row.recommendedNextAction}
            </div>
            <div className="mt-0.5 text-[10.5px] text-[#8DA0BC]">
              {row.assignedOwner} · <span className="text-[#CBD5E1]">{row.workflowStatus}</span>
              {row.isUserModified && (
                <span className="ml-1 font-mono text-[#2DD4BF]">(Updated)</span>
              )}
            </div>
          </div>
        ),
      },
    ],
    []
  );

  const quickButtons: { id: QueueQuickPreset; label: string; count: number }[] = [
    { id: 'all', label: 'All Cases', count: presetCounts.all },
    { id: 'critical-high', label: 'Critical & High Risk', count: presetCounts.criticalHigh },
    { id: 'explicit-return', label: 'Explicit Return Intent', count: presetCounts.explicitReturn },
    { id: 'unlinked', label: 'Unlinked Order ID', count: presetCounts.unlinked },
    { id: 'content-mismatch', label: 'PDP / Ad Discrepancy', count: presetCounts.contentMismatch },
    { id: 'unresolved', label: 'Open / Unresolved', count: presetCounts.unresolved },
  ];

  const drawerHandoffs = activeDrawerCase ? buildCaseCrossModuleHandoffs(activeDrawerCase) : [];
  const drawerEntityLinks = activeDrawerCase ? getCaseEntityLinks(activeDrawerCase) : [];
  const drawerTemplate = activeDrawerCase
    ? getInterventionTemplate(activeDrawerCase.selectedTemplateId)
    : null;

  return (
    <div className="space-y-4">
      {/* Scoring Methodology & Separation Banner */}
      <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 text-[#CBD5E1] max-w-4xl">
          <ShieldAlert className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#F1F5F9]">Explainable Deterministic Risk Model:</strong>{' '}
            Return-Risk Score (0–100, additive weighted factors) is strictly separated from{' '}
            <strong className="text-[#F1F5F9]">Service Priority</strong>. Unlinked tickets lacking
            order context are explicitly marked{' '}
            <span className="font-mono text-[#F5B942]">Insufficient Evidence</span> rather than
            guessed. Click any row to inspect full factor weights or open directly in the
            Intervention Workspace.
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#8DA0BC]">
          Critical ≥75 · High 55–74 · Medium 35–54 · Low &lt;35
        </span>
      </div>

      {/* Quick Triage Preset Controls */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Queue triage presets">
        {quickButtons.map((btn) => {
          const active = quickPreset === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onQuickPresetChange(btn.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#2DD4BF]/60 bg-[#12B8A6]/15 text-[#F1F5F9]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:border-[#94B3DB]/35 hover:text-[#F1F5F9]'
              }`}
            >
              <span>{btn.label}</span>
              <span className="ml-1.5 font-mono text-[11px] text-[#8DA0BC] tabular-nums">
                ({btn.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* Main At-Risk Customer Queue Table */}
      <DataTable
        state="ready"
        title="At-Risk Customer Triage Queue"
        description="Consolidated order-level and unlinked support cases. Click any row to inspect deterministic risk factors, verbatim complaint, and open the Intervention Workspace."
        columns={columns}
        rows={tableRows}
        rowKey={(row) => row.caseId}
        pageSize={12}
        onRowClick={(row) => setDrawerCaseId(row.caseId)}
        emptyTitle="No cases match the active queue filters"
        emptyDescription="Broaden the reporting window, clear the quick triage preset, or reset filters to inspect all support cases."
        emptyActionLabel="Reset Queue Filters"
        onEmptyAction={() => {
          onQuickPresetChange('all');
          onResetFilters();
        }}
      />

      {/* Customer Case Inspection Drawer */}
      {activeDrawerCase && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#040812]/70 backdrop-blur-[2px]"
          onClick={() => setDrawerCaseId(null)}
        >
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="case-drawer-title"
            className="h-full w-full max-w-2xl overflow-y-auto border-l border-[#94B3DB]/20 bg-[#0E1626] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 border-b border-[#94B3DB]/14 pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[#2DD4BF]">
                  <span>{activeDrawerCase.caseId}</span>
                  <span className="text-[#4B5F7E]">·</span>
                  <span className={riskCategoryTone(activeDrawerCase.risk.category)}>
                    {activeDrawerCase.risk.category}
                    {activeDrawerCase.risk.score !== null ? ` (${activeDrawerCase.risk.score}/100)` : ''}
                  </span>
                  <span className="text-[#4B5F7E]">·</span>
                  <span className={servicePriorityTone(activeDrawerCase.risk.servicePriority)}>
                    Service Priority: {activeDrawerCase.risk.servicePriority}
                  </span>
                </div>
                <h3
                  id="case-drawer-title"
                  className="mt-1 font-display text-lg font-semibold text-[#F1F5F9]"
                >
                  {activeDrawerCase.customerName}{' '}
                  <span className="font-mono text-xs font-normal text-[#8DA0BC]">
                    ({activeDrawerCase.customerId} · {activeDrawerCase.customerType})
                  </span>
                </h3>
                <p className="mt-0.5 text-xs text-[#A8B6CC]">
                  {formatProductWithColour(activeDrawerCase.productName, activeDrawerCase.colour)} ·{' '}
                  {activeDrawerCase.salesChannel} · {activeDrawerCase.paymentMode}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDrawerCaseId(null)}
                aria-label="Close case drawer"
                className="rounded-md border border-[#94B3DB]/20 bg-[#17243A] p-1.5 text-[#A8B6CC] hover:text-[#F1F5F9] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {/* Primary Action: Open in Intervention Workspace */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#12B8A6]/30 bg-[#111B2E] px-4 py-3">
              <div className="text-xs text-[#CBD5E1]">
                <div className="font-semibold text-[#F1F5F9]">
                  Workflow: {activeDrawerCase.workflowStatus} · Outcome:{' '}
                  <span className="text-[#2DD4BF]">{activeDrawerCase.outcomeState}</span>
                </div>
                <div className="text-[11px] text-[#8DA0BC]">
                  Owner: {activeDrawerCase.assignedOwner} · Template:{' '}
                  {drawerTemplate ? `${drawerTemplate.code} (${drawerTemplate.name})` : '—'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  const id = activeDrawerCase.caseId;
                  setDrawerCaseId(null);
                  onOpenInWorkspace(id);
                }}
                className="inline-flex items-center gap-1.5 rounded-md bg-[#12B8A6] px-3.5 py-2 text-xs font-semibold text-[#06131C] transition-colors hover:bg-[#2DD4BF] cursor-pointer"
              >
                <Wrench className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Open in Intervention Workspace</span>
              </button>
            </div>

            {/* Policy Guardrail */}
            <div className="rounded-md border border-[#12B8A6]/25 bg-[#111B2E] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
              <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-semibold text-[#F1F5F9]">Policy &amp; Service Guardrail</div>
                <p className="mt-0.5 text-[#A8B6CC]">{activeDrawerCase.risk.policyGuardrailNote}</p>
                <p className="mt-1 text-[11px] text-[#8DA0BC]">
                  Service Priority rationale: {activeDrawerCase.risk.servicePriorityNote}
                </p>
              </div>
            </div>

            {/* Verbatim Customer Complaint vs Deterministic Classification */}
            <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F9]">
                  <MessageSquareText className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  Verbatim Customer Message (Preserved Unmodified)
                </span>
                <span className="font-mono text-[11px] text-[#8DA0BC]">
                  {activeDrawerCase.primaryTicketId} · {activeDrawerCase.latestTicketDate}
                </span>
              </div>
              <blockquote className="rounded border border-[#94B3DB]/14 bg-[#0E1626] px-3.5 py-2.5 text-xs text-[#F1F5F9] italic leading-relaxed">
                &ldquo;{activeDrawerCase.rawComplaintMessage || '(No free-text message recorded)'}&rdquo;
              </blockquote>
              <div className="grid grid-cols-2 gap-3 text-xs pt-1">
                <div>
                  <span className="text-[#8DA0BC]">Deterministic Category:</span>{' '}
                  <span className="font-semibold text-[#2DD4BF]">
                    {activeDrawerCase.issueClassification.category}
                  </span>
                </div>
                <div>
                  <span className="text-[#8DA0BC]">Rule Confidence:</span>{' '}
                  <span className="font-mono text-[#E2E8F0]">
                    {activeDrawerCase.issueClassification.confidencePct}% (
                    {activeDrawerCase.issueClassification.confidenceLevel})
                  </span>
                </div>
                <div className="col-span-2 text-[11px] text-[#8DA0BC]">
                  Matched keywords:{' '}
                  <span className="font-mono text-[#CBD5E1]">
                    {activeDrawerCase.issueClassification.matchedKeywords.length > 0
                      ? activeDrawerCase.issueClassification.matchedKeywords.join(', ')
                      : 'None (structured fallback / Unclassified)'}
                  </span>
                </div>
              </div>
            </div>

            {/* Deterministic Risk Score Factor Breakdown */}
            <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-[#F1F5F9]">
                  Deterministic Return-Risk Factors &amp; Weights
                </h4>
                <span className="font-mono text-xs text-[#CBD5E1]">
                  Confidence: {activeDrawerCase.risk.confidence}
                </span>
              </div>
              <p className="text-xs text-[#A8B6CC]">{activeDrawerCase.risk.reasonForClassification}</p>

              {activeDrawerCase.risk.contributingFactors.length > 0 ? (
                <div className="space-y-2">
                  {activeDrawerCase.risk.contributingFactors.map((f) => (
                    <div
                      key={f.id}
                      className="rounded border border-[#94B3DB]/12 bg-[#111B2E] px-3 py-2 flex items-start justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#F1F5F9]">{f.label}</div>
                        <div className="text-[11px] text-[#8DA0BC] mt-0.5">{f.evidence}</div>
                      </div>
                      <span className="font-mono text-xs font-semibold text-[#F5B942] shrink-0 tabular-nums">
                        +{f.weight}/{f.maxWeight}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-xs text-[#8DA0BC]">No elevated return-risk factors triggered.</div>
              )}

              {activeDrawerCase.risk.missingInformation.length > 0 && (
                <div className="rounded border border-[#F5B942]/28 bg-[#111B2E] px-3 py-2 text-xs">
                  <div className="flex items-center gap-1.5 font-medium text-[#F5B942]">
                    <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                    Missing Information / Evidence Gaps
                  </div>
                  <ul className="mt-1 list-disc pl-4 space-y-0.5 text-[11px] text-[#CBD5E1]">
                    {activeDrawerCase.risk.missingInformation.map((gap) => (
                      <li key={gap}>{gap}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Order, Spec & Return Context */}
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 text-xs">
              <div>
                <div className="text-[11px] text-[#8DA0BC]">Order ID</div>
                <div className="mt-0.5 font-mono text-[#F1F5F9]">
                  {activeDrawerCase.orderId ?? 'Unlinked (Never Guessed)'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8DA0BC]">Order Value</div>
                <div className="mt-0.5 font-mono text-[#F1F5F9]">
                  {activeDrawerCase.orderValue !== null
                    ? formatInrExact(activeDrawerCase.orderValue)
                    : 'N/A'}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8DA0BC]">Official Laptop Spec</div>
                <div className="mt-0.5 font-mono text-[#5EEAD4]">
                  {activeDrawerCase.officialLaptopSpec}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-[#8DA0BC]">Return / RTO Status</div>
                <div className="mt-0.5 text-[#F1F5F9]">
                  {activeDrawerCase.hasCustomerReturn
                    ? `Customer Return (${activeDrawerCase.customerReturnIds.join(', ')})`
                    : activeDrawerCase.isCodRtoOrder
                      ? `Courier RTO (${activeDrawerCase.rtoReturnIds.join(', ') || 'RTO'})`
                      : 'No return recorded'}
                </div>
              </div>
            </div>

            {/* Entity Record Drill-Down Links */}
            <div className="space-y-2">
              <div className="text-xs font-semibold text-[#F1F5F9]">
                Inspect Underlying Synthetic Records
              </div>
              <div className="flex flex-wrap gap-2">
                {drawerEntityLinks.map((lnk) => (
                  <button
                    key={`${lnk.entityKey}-${lnk.recordId}`}
                    type="button"
                    onClick={() => onInspectEntity(lnk.entityKey, lnk.recordId)}
                    className="inline-flex items-center gap-1.5 rounded border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1.5 font-mono text-[11px] text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] cursor-pointer"
                  >
                    <span>{lnk.label}</span>
                    <ExternalLink className="h-3 w-3" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>

            {/* Cross-Module Investigation Handoffs */}
            <div className="space-y-2 border-t border-[#94B3DB]/14 pt-4">
              <div className="text-xs font-semibold text-[#F1F5F9]">
                Cross-Module Investigation Handoffs (Preserves Date Range)
              </div>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {drawerHandoffs.map((h) => (
                  <button
                    key={`${h.targetModule}-${h.label}`}
                    type="button"
                    onClick={() => {
                      setDrawerCaseId(null);
                      onCrossModuleHandoff(h);
                    }}
                    className="rounded-md border border-[#94B3DB]/18 bg-[#111B2E] p-3 text-left transition-colors hover:border-[#2DD4BF]/45 hover:bg-[#17243A] cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#2DD4BF]">
                      <span className="truncate">{h.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <div className="mt-1 text-[11px] text-[#8DA0BC] line-clamp-2">
                      {h.description}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
