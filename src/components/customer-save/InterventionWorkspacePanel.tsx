import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileText,
  History,
  MessageSquare,
  Search,
  Send,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import {
  buildCaseCrossModuleHandoffs,
  formatInrExact,
  getCaseEntityLinks,
  getInterventionTemplate,
  INTERVENTION_TEMPLATES,
  SUPPORT_OWNERS,
  type CaseHandoffLink,
  type CustomerCaseAction,
  type CustomerSaveCaseRecord,
  type InterventionTemplateId,
} from '../../analytics';
import type { EntityKey } from '../../data';

interface InterventionWorkspacePanelProps {
  cases: CustomerSaveCaseRecord[];
  selectedCaseId: string | null;
  onSelectCaseId: (caseId: string) => void;
  onDispatchCaseAction: (targetCase: CustomerSaveCaseRecord, action: CustomerCaseAction) => void;
  onInspectEntity: (entityKey: EntityKey, recordId: string) => void;
  onCrossModuleHandoff: (link: CaseHandoffLink) => void;
}

const CONTACT_CHANNELS = [
  'Simulated Email Draft',
  'Simulated WhatsApp Draft',
  'Simulated Freshdesk Reply',
  'Simulated Phone Call Log',
];

const CLOSE_REASONS = [
  'Issue resolved — customer satisfied',
  'Voluntary exchange arranged',
  'Return facilitated cleanly (customer choice)',
  'No customer reply after follow-up window',
  'Transferred to Warehouse QA / Logistics Ops',
];

function formatProductWithColour(productName: string, colour: string): string {
  if (!colour || colour === '—') return productName;
  if (productName.toLowerCase().includes(colour.toLowerCase())) return productName;
  return `${productName} (${colour})`;
}

export function InterventionWorkspacePanel({
  cases,
  selectedCaseId,
  onSelectCaseId,
  onDispatchCaseAction,
  onInspectEntity,
  onCrossModuleHandoff,
}: InterventionWorkspacePanelProps) {
  const [listSearch, setListSearch] = useState('');

  const filteredList = useMemo(() => {
    const q = listSearch.trim().toLowerCase();
    if (!q) return cases;
    return cases.filter(
      (c) =>
        c.caseId.toLowerCase().includes(q) ||
        c.customerName.toLowerCase().includes(q) ||
        (c.orderId ?? '').toLowerCase().includes(q) ||
        c.productName.toLowerCase().includes(q) ||
        c.issueClassification.category.toLowerCase().includes(q)
    );
  }, [cases, listSearch]);

  const activeCase = useMemo(() => {
    if (selectedCaseId) {
      const found = cases.find((c) => c.caseId === selectedCaseId);
      if (found) return found;
    }
    return filteredList[0] ?? cases[0] ?? null;
  }, [cases, filteredList, selectedCaseId]);

  const [selectedTemplateId, setSelectedTemplateId] = useState<InterventionTemplateId>(
    activeCase?.selectedTemplateId ?? 'TPL-A-LAPTOP-FIT'
  );
  const [contactChannel, setContactChannel] = useState<string>(CONTACT_CHANNELS[0]);
  const [customerReachedFlag, setCustomerReachedFlag] = useState<boolean>(true);
  const [draftText, setDraftText] = useState<string>('');
  const [responseInput, setResponseInput] = useState<string>('');
  const [resolutionInput, setResolutionInput] = useState<string>('');
  const [closeReason, setCloseReason] = useState<string>(CLOSE_REASONS[0]);
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);

  // Sync draft & template whenever activeCase changes
  useEffect(() => {
    if (!activeCase) return;
    const tpl = getInterventionTemplate(activeCase.selectedTemplateId);
    setSelectedTemplateId(activeCase.selectedTemplateId);
    setDraftText(
      tpl.buildSimulatedDraft({
        customerName: activeCase.customerName,
        productName: activeCase.productName,
        colour: activeCase.colour,
        officialLaptopSpec: activeCase.officialLaptopSpec,
        orderId: activeCase.orderId,
      })
    );
    setResponseInput('');
    setResolutionInput('');
  }, [activeCase?.caseId, activeCase?.selectedTemplateId]);

  const handleTemplateSwitch = (tplId: InterventionTemplateId) => {
    if (!activeCase) return;
    setSelectedTemplateId(tplId);
    const tpl = getInterventionTemplate(tplId);
    setDraftText(
      tpl.buildSimulatedDraft({
        customerName: activeCase.customerName,
        productName: activeCase.productName,
        colour: activeCase.colour,
        officialLaptopSpec: activeCase.officialLaptopSpec,
        orderId: activeCase.orderId,
      })
    );
    onDispatchCaseAction(activeCase, {
      type: 'SELECT_INTERVENTION',
      actor: activeCase.assignedOwner,
      templateId: tplId,
    });
    setActionFeedback(`Selected Template ${tpl.code} (${tpl.name}) in prototype workflow.`);
  };

  const triggerAction = (action: CustomerCaseAction, message: string) => {
    if (!activeCase) return;
    onDispatchCaseAction(activeCase, action);
    setActionFeedback(message);
  };

  if (!activeCase) {
    return (
      <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-8 text-center">
        <p className="text-sm font-medium text-[#F1F5F9]">No customer cases available in this slice</p>
        <p className="mt-1 text-xs text-[#8DA0BC]">
          Adjust active filters or expand the reporting window to open a case in the Intervention
          Workspace.
        </p>
      </div>
    );
  }

  const currentTemplate = getInterventionTemplate(selectedTemplateId);
  const handoffs = buildCaseCrossModuleHandoffs(activeCase);
  const entityLinks = getCaseEntityLinks(activeCase);

  return (
    <div className="space-y-4">
      {/* Prototype Disclosure Banner */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#111B2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 text-[#CBD5E1]">
          <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#F1F5F9]">
              Simulated Prototype Workflow — Zero External Messaging:
            </strong>{' '}
            All templates, outreach attempts, customer responses, and resolutions below are logged
            locally in prototype state for evaluation.{' '}
            <strong className="text-[#F5B942]">
              No real email, WhatsApp, SMS, or phone call is ever sent.
            </strong>{' '}
            Customer return rights remain unconditional.
          </span>
        </div>
        <span className="font-mono text-[11px] text-[#2DD4BF]">7 Policy-Safe Templates (A–G)</span>
      </div>

      {/* Master-Detail Split Layout */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Rail: Searchable Case Selector */}
        <div className="xl:col-span-4 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] overflow-hidden flex flex-col max-h-[880px]">
          <div className="p-3.5 border-b border-[#94B3DB]/14 bg-[#111B2E] space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                Case Queue ({filteredList.length})
              </h3>
              <span className="font-mono text-[10.5px] text-[#8DA0BC]">Sorted by Risk</span>
            </div>
            <div className="relative">
              <Search
                className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-[#7E92AF]"
                aria-hidden="true"
              />
              <input
                type="text"
                value={listSearch}
                onChange={(e) => setListSearch(e.target.value)}
                placeholder="Filter by customer, order, issue…"
                aria-label="Filter intervention cases"
                className="w-full rounded-md border border-[#94B3DB]/20 bg-[#0E1626] pl-8 pr-3 py-1.5 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#2DD4BF]/60 focus:outline-none"
              />
            </div>
          </div>

          <div className="overflow-y-auto divide-y divide-[#94B3DB]/10 flex-1">
            {filteredList.slice(0, 60).map((c) => {
              const isSelected = c.caseId === activeCase.caseId;
              return (
                <button
                  key={c.caseId}
                  type="button"
                  onClick={() => onSelectCaseId(c.caseId)}
                  className={`w-full px-3.5 py-3 text-left transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#12B8A6]/12 border-l-2 border-l-[#2DD4BF]'
                      : 'hover:bg-[#111B2E]/80 border-l-2 border-l-transparent'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#F1F5F9] truncate">
                      {c.customerName}
                    </span>
                    <span
                      className={`font-mono text-[10.5px] shrink-0 ${
                        c.risk.category === 'Critical'
                          ? 'text-[#FCA5A5] font-semibold'
                          : c.risk.category === 'High'
                            ? 'text-[#F5B942] font-semibold'
                            : c.risk.category === 'Medium'
                              ? 'text-[#A5B4FC]'
                              : 'text-[#8DA0BC]'
                      }`}
                    >
                      {c.risk.category}
                      {c.risk.score !== null ? ` · ${c.risk.score}` : ''}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center justify-between gap-2 text-[11px]">
                    <span className="text-[#CBD5E1] truncate">
                      {c.issueClassification.category}
                    </span>
                    <span
                      className={
                        c.orderId
                          ? 'font-mono text-[10.5px] text-[#7E92AF] shrink-0'
                          : 'font-mono text-[10.5px] italic text-[#F5B942] shrink-0'
                      }
                    >
                      {c.orderId ?? 'Unlinked'}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center justify-between gap-2 text-[10.5px] text-[#8DA0BC]">
                    <span className="truncate">{c.workflowStatus}</span>
                    <span className="font-mono text-[#5EEAD4] shrink-0">
                      {c.isUserModified ? 'Updated' : c.outcomeState}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Workspace: Full Case Dossier + Interactive Prototype Controls + Timeline */}
        <div className="xl:col-span-8 space-y-4">
          {/* Case Dossier Header */}
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#94B3DB]/14 pb-3.5">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                  <span className="text-[#2DD4BF]">{activeCase.caseId}</span>
                  <span className="text-[#4B5F7E]">·</span>
                  <span className="text-[#F5B942]">
                    Return Risk: {activeCase.risk.category}
                    {activeCase.risk.score !== null ? ` (${activeCase.risk.score}/100)` : ''}
                  </span>
                  <span className="text-[#4B5F7E]">·</span>
                  <span className="text-[#FCA5A5]">
                    Service Priority: {activeCase.risk.servicePriority}
                  </span>
                </div>
                <h3 className="mt-1 font-display text-lg font-semibold text-[#F1F5F9]">
                  {activeCase.customerName}{' '}
                  <span className="font-mono text-xs font-normal text-[#8DA0BC]">
                    ({activeCase.customerId} · {activeCase.customerType} · {activeCase.customerCity})
                  </span>
                </h3>
                <p className="mt-0.5 text-xs text-[#A8B6CC]">
                  {formatProductWithColour(activeCase.productName, activeCase.colour)} · SKU{' '}
                  <span className="font-mono text-[#CBD5E1]">{activeCase.sku}</span> · Official Spec:{' '}
                  <span className="font-mono text-[#5EEAD4]">{activeCase.officialLaptopSpec}</span>
                </p>
              </div>
              <div className="text-right font-mono text-xs">
                <div className="text-[#2DD4BF] font-semibold">{activeCase.workflowStatus}</div>
                <div className="text-[11px] text-[#A8B6CC] mt-0.5">
                  Outcome: <span className="text-[#F1F5F9]">{activeCase.outcomeState}</span>
                </div>
              </div>
            </div>

            {/* Order, Content Discrepancy, Attribution & Return Context Grid */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 lg:grid-cols-4 text-xs">
              <div className="rounded border border-[#94B3DB]/14 bg-[#111B2E] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                  Order &amp; Delivery
                </div>
                <div
                  className={
                    activeCase.orderId
                      ? 'mt-1 font-mono text-xs text-[#F1F5F9]'
                      : 'mt-1 font-mono text-xs italic text-[#F5B942]'
                  }
                >
                  {activeCase.orderId ?? 'Unlinked (Missing ID)'}
                </div>
                <div className="mt-0.5 text-[11px] text-[#8DA0BC]">
                  {activeCase.salesChannel} · {activeCase.paymentMode}
                </div>
                <div className="mt-0.5 font-mono text-[10.5px] text-[#A8B6CC]">
                  {activeCase.orderValue !== null
                    ? formatInrExact(activeCase.orderValue)
                    : 'Value N/A'}{' '}
                  {activeCase.timeSinceDeliveryDays !== null
                    ? `· ${activeCase.timeSinceDeliveryDays}d post-delivery`
                    : ''}
                </div>
              </div>

              <div className="rounded border border-[#94B3DB]/14 bg-[#111B2E] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                  Return vs. RTO History
                </div>
                <div className="mt-1 text-xs font-medium text-[#F1F5F9]">
                  {activeCase.hasCustomerReturn
                    ? `Customer Return (${activeCase.customerReturnIds.join(', ')})`
                    : activeCase.isCodRtoOrder
                      ? `Courier RTO (${activeCase.rtoReturnIds.join(', ') || 'RTO'})`
                      : 'No return initiated'}
                </div>
                <div className="mt-0.5 text-[11px] text-[#8DA0BC]">
                  {activeCase.isCodRtoOrder
                    ? 'COD RTO strictly excluded from CX returns'
                    : activeCase.customerReturnAfterIntervention
                      ? 'Returned after support contact'
                      : 'Return window remains fully open'}
                </div>
              </div>

              <div className="rounded border border-[#94B3DB]/14 bg-[#111B2E] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                  PDP Content Audit
                </div>
                <div
                  className={
                    activeCase.hasProductContentDiscrepancy
                      ? 'mt-1 text-xs font-semibold text-[#F5B942]'
                      : 'mt-1 text-xs text-[#2DD4BF]'
                  }
                >
                  {activeCase.hasProductContentDiscrepancy
                    ? `${activeCase.flaggedContentVersions.length} Flagged PDP Listing(s)`
                    : 'No flagged PDP discrepancy'}
                </div>
                <div className="mt-0.5 text-[11px] text-[#8DA0BC] line-clamp-2">
                  {activeCase.hasProductContentDiscrepancy
                    ? activeCase.flaggedContentVersions
                        .map((v) => `${v.channel}: ${v.claimConsistencyStatus}`)
                        .slice(0, 2)
                        .join('; ')
                    : 'Official spec consistent across active channel listings'}
                </div>
              </div>

              <div className="rounded border border-[#94B3DB]/14 bg-[#111B2E] p-3">
                <div className="text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                  Attributed Marketing
                </div>
                <div className="mt-1 text-xs text-[#F1F5F9] truncate">
                  {activeCase.attributedCreative
                    ? activeCase.attributedCreative.creativeId
                    : activeCase.attributedCampaign
                      ? activeCase.attributedCampaign.campaignId
                      : 'Unattributed / Organic'}
                </div>
                <div
                  className={
                    activeCase.hasCreativeSpecMismatch
                      ? 'mt-0.5 text-[11px] font-medium text-[#FCA5A5]'
                      : 'mt-0.5 text-[11px] text-[#8DA0BC]'
                  }
                >
                  {activeCase.hasCreativeSpecMismatch
                    ? 'Ad claims 16" laptop vs 15.6" official spec'
                    : activeCase.attributedCampaign
                      ? activeCase.attributedCampaign.campaignName
                      : 'No paid creative attribution linked'}
                </div>
              </div>
            </div>

            {/* Verbatim Complaint + Ticket History */}
            <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3.5 space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-semibold text-[#F1F5F9]">
                  Verbatim Customer Complaint ({activeCase.ticketCount} ticket
                  {activeCase.ticketCount > 1 ? 's' : ''})
                </span>
                <span className="font-mono text-[11px] text-[#2DD4BF]">
                  Classified: {activeCase.issueClassification.category} (
                  {activeCase.issueClassification.confidencePct}%)
                </span>
              </div>
              <blockquote className="rounded border border-[#94B3DB]/12 bg-[#0E1626] px-3 py-2 text-xs italic text-[#F1F5F9]">
                &ldquo;{activeCase.rawComplaintMessage}&rdquo;
              </blockquote>
              {activeCase.tickets.length > 1 && (
                <div className="text-[11px] text-[#8DA0BC]">
                  Consolidated tickets on this order:{' '}
                  <span className="font-mono text-[#CBD5E1]">
                    {activeCase.tickets
                      .map((t) => `${t.ticketId} (${t.ticketDate}, ${t.resolutionStatus})`)
                      .join(' · ')}
                  </span>
                </div>
              )}
              <div className="flex flex-wrap gap-2 pt-1">
                {entityLinks.map((lnk) => (
                  <button
                    key={`${lnk.entityKey}-${lnk.recordId}`}
                    type="button"
                    onClick={() => onInspectEntity(lnk.entityKey, lnk.recordId)}
                    className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/20 bg-[#0E1626] px-2 py-1 font-mono text-[10.5px] text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] cursor-pointer"
                  >
                    <span>{lnk.label}</span>
                    <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Policy-Safe Intervention Workflow Panel */}
          <div className="rounded-lg border border-[#12B8A6]/28 bg-[#17243A] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#94B3DB]/14 pb-3">
              <div>
                <h4 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                  Prototype Intervention Workflow &amp; Simulated Message Composer
                </h4>
                <p className="text-xs text-[#8DA0BC]">
                  Assign owner, choose a policy-safe template (A–G), log simulated outreach, record
                  customer response, and update resolution/outcome state live.
                </p>
              </div>
              <button
                type="button"
                onClick={() =>
                  triggerAction(
                    {
                      type: 'OPEN_CASE',
                      actor: activeCase.assignedOwner,
                    },
                    `Opened case ${activeCase.caseId} in active workflow.`
                  )
                }
                className="rounded-md border border-[#2DD4BF]/40 bg-[#12B8A6]/12 px-3 py-1.5 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/22 cursor-pointer"
              >
                Open / Activate Case
              </button>
            </div>

            {actionFeedback && (
              <div
                role="status"
                className="rounded-md border border-[#12B8A6]/35 bg-[#0E1E26] px-3 py-2 text-xs text-[#5EEAD4] flex items-center justify-between gap-2"
              >
                <span>{actionFeedback}</span>
                <button
                  type="button"
                  onClick={() => setActionFeedback(null)}
                  className="text-[11px] text-[#8DA0BC] hover:text-[#F1F5F9] cursor-pointer"
                >
                  Dismiss
                </button>
              </div>
            )}

            {/* Owner + Template Selection */}
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-1.5">
                <label
                  htmlFor="case-owner-select"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]"
                >
                  <UserCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  Assigned Support Owner
                </label>
                <select
                  id="case-owner-select"
                  value={activeCase.assignedOwner}
                  onChange={(e) =>
                    triggerAction(
                      {
                        type: 'ASSIGN_OWNER',
                        actor: 'CX Lead',
                        owner: e.target.value,
                      },
                      `Assigned owner to ${e.target.value}.`
                    )
                  }
                  className="w-full rounded-md border border-[#94B3DB]/22 bg-[#0E1626] px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#2DD4BF] focus:outline-none"
                >
                  {SUPPORT_OWNERS.map((owner) => (
                    <option key={owner} value={owner}>
                      {owner}
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="intervention-template-select"
                  className="flex items-center gap-1.5 text-xs font-medium text-[#CBD5E1]"
                >
                  <FileText className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  Policy-Safe Intervention Template (A–G)
                </label>
                <select
                  id="intervention-template-select"
                  value={selectedTemplateId}
                  onChange={(e) => handleTemplateSwitch(e.target.value as InterventionTemplateId)}
                  className="w-full rounded-md border border-[#94B3DB]/22 bg-[#0E1626] px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#2DD4BF] focus:outline-none"
                >
                  {INTERVENTION_TEMPLATES.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      Template {tpl.code}: {tpl.name}
                      {tpl.id === activeCase.recommendedTemplateId ? ' (Recommended)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Active Template Objective & Guardrail */}
            <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3 text-xs space-y-1">
              <div className="text-[#CBD5E1]">
                <strong className="text-[#F1F5F9]">Objective:</strong> {currentTemplate.objective}
              </div>
              <div className="text-[#A8B6CC]">
                <strong className="text-[#2DD4BF]">Policy Guardrail:</strong>{' '}
                {currentTemplate.policyGuardrail}
              </div>
            </div>

            {/* Simulated Draft Composer + Record Contact Attempt */}
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label
                  htmlFor="simulated-draft-textarea"
                  className="text-xs font-medium text-[#CBD5E1]"
                >
                  Simulated Message Draft{' '}
                  <span className="font-mono text-[10.5px] text-[#F5B942]">
                    (PROTOTYPE DRAFT ONLY — NOT SENT)
                  </span>
                </label>
                <div className="flex flex-wrap items-center gap-3">
                  <select
                    aria-label="Simulated contact channel"
                    value={contactChannel}
                    onChange={(e) => setContactChannel(e.target.value)}
                    className="rounded border border-[#94B3DB]/22 bg-[#0E1626] px-2.5 py-1 text-[11px] text-[#F1F5F9]"
                  >
                    {CONTACT_CHANNELS.map((ch) => (
                      <option key={ch} value={ch}>
                        {ch}
                      </option>
                    ))}
                  </select>
                  <label className="inline-flex items-center gap-1.5 text-[11px] text-[#CBD5E1] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={customerReachedFlag}
                      onChange={(e) => setCustomerReachedFlag(e.target.checked)}
                      className="rounded border-[#94B3DB]/30 bg-[#0E1626] accent-[#12B8A6]"
                    />
                    Customer Reached
                  </label>
                </div>
              </div>

              <textarea
                id="simulated-draft-textarea"
                rows={4}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                className="w-full rounded-md border border-[#94B3DB]/22 bg-[#0E1626] p-3 font-mono text-xs text-[#E2E8F0] leading-relaxed focus:border-[#2DD4BF] focus:outline-none"
              />

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    triggerAction(
                      {
                        type: 'RECORD_CONTACT_ATTEMPT',
                        actor: activeCase.assignedOwner,
                        channel: contactChannel,
                        draftMessage: draftText,
                        customerReached: customerReachedFlag,
                      },
                      `Logged simulated contact attempt (${contactChannel}, ${
                        customerReachedFlag ? 'Customer Reached' : 'Outreach Attempted'
                      }). No external message sent.`
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#12B8A6] px-3.5 py-2 text-xs font-semibold text-[#06131C] hover:bg-[#2DD4BF] cursor-pointer"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Record Simulated Contact Attempt</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    triggerAction(
                      {
                        type: 'MARK_ACCEPTED',
                        actor: activeCase.assignedOwner,
                      },
                      'Marked intervention as Assistance Accepted (return rights remain open).'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#12B8A6]/45 bg-[#12B8A6]/12 px-3 py-2 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/22 cursor-pointer"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark Accepted</span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    triggerAction(
                      {
                        type: 'MARK_DECLINED',
                        actor: activeCase.assignedOwner,
                      },
                      'Marked intervention as Declined; unconditional return option preserved.'
                    )
                  }
                  className="inline-flex items-center gap-1.5 rounded-md border border-[#EF4444]/40 bg-[#EF4444]/10 px-3 py-2 text-xs font-medium text-[#FCA5A5] hover:bg-[#EF4444]/20 cursor-pointer"
                >
                  <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark Declined</span>
                </button>
              </div>
            </div>

            {/* Record Customer Response / Record Resolution / Close Case */}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3 border-t border-[#94B3DB]/14 pt-4">
              {/* Response */}
              <div className="space-y-1.5">
                <label
                  htmlFor="customer-response-input"
                  className="flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1]"
                >
                  <MessageSquare className="h-3 w-3 text-[#818CF8]" aria-hidden="true" />
                  Record Customer Response
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="customer-response-input"
                    type="text"
                    value={responseInput}
                    onChange={(e) => setResponseInput(e.target.value)}
                    placeholder="e.g. Wants Slate Navy swap…"
                    className="min-w-0 flex-1 rounded border border-[#94B3DB]/22 bg-[#0E1626] px-2.5 py-1.5 text-xs text-[#F1F5F9] placeholder-[#64748B]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const text =
                        responseInput.trim() ||
                        'Customer replied confirming interest in sizing / colour clarification.';
                      triggerAction(
                        {
                          type: 'RECORD_CUSTOMER_RESPONSE',
                          actor: activeCase.assignedOwner,
                          responseText: text,
                        },
                        'Recorded customer response in case timeline.'
                      );
                      setResponseInput('');
                    }}
                    className="rounded border border-[#818CF8]/45 bg-[#818CF8]/15 px-2.5 py-1.5 text-xs font-medium text-[#C7D2FE] hover:bg-[#818CF8]/25 cursor-pointer shrink-0"
                  >
                    Log
                  </button>
                </div>
              </div>

              {/* Resolution */}
              <div className="space-y-1.5">
                <label
                  htmlFor="resolution-summary-input"
                  className="flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1]"
                >
                  <CheckCircle2 className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
                  Record Resolution
                </label>
                <div className="flex gap-1.5">
                  <input
                    id="resolution-summary-input"
                    type="text"
                    value={resolutionInput}
                    onChange={(e) => setResolutionInput(e.target.value)}
                    placeholder="e.g. Verified 15.6 fit / swap…"
                    className="min-w-0 flex-1 rounded border border-[#94B3DB]/22 bg-[#0E1626] px-2.5 py-1.5 text-xs text-[#F1F5F9] placeholder-[#64748B]"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const summary =
                        resolutionInput.trim() ||
                        `Resolved via Template ${currentTemplate.code} (${currentTemplate.name}).`;
                      triggerAction(
                        {
                          type: 'RECORD_RESOLUTION',
                          actor: activeCase.assignedOwner,
                          resolutionSummary: summary,
                        },
                        `Recorded resolution: ${summary}`
                      );
                      setResolutionInput('');
                    }}
                    className="rounded border border-[#12B8A6]/45 bg-[#12B8A6]/15 px-2.5 py-1.5 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/25 cursor-pointer shrink-0"
                  >
                    Resolve
                  </button>
                </div>
              </div>

              {/* Close Case */}
              <div className="space-y-1.5">
                <label
                  htmlFor="close-reason-select"
                  className="flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1]"
                >
                  <Clock className="h-3 w-3 text-[#F5B942]" aria-hidden="true" />
                  Close Case with Reason
                </label>
                <div className="flex gap-1.5">
                  <select
                    id="close-reason-select"
                    value={closeReason}
                    onChange={(e) => setCloseReason(e.target.value)}
                    className="min-w-0 flex-1 rounded border border-[#94B3DB]/22 bg-[#0E1626] px-2 py-1.5 text-xs text-[#F1F5F9]"
                  >
                    {CLOSE_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    onClick={() =>
                      triggerAction(
                        {
                          type: 'CLOSE_CASE',
                          actor: activeCase.assignedOwner,
                          closeReason,
                        },
                        `Closed case (${closeReason}).`
                      )
                    }
                    className="rounded border border-[#F5B942]/45 bg-[#F5B942]/12 px-2.5 py-1.5 text-xs font-medium text-[#F5B942] hover:bg-[#F5B942]/22 cursor-pointer shrink-0"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>

          {/* Bottom Split: Chronological Activity Timeline + Cross-Module Handoffs */}
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
            {/* Activity Timeline */}
            <div className="lg:col-span-7 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="flex items-center gap-1.5 text-xs font-semibold text-[#F1F5F9]">
                  <History className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  Chronological Case Activity Timeline ({activeCase.timeline.length})
                </h4>
                <span className="font-mono text-[10.5px] text-[#8DA0BC]">
                  Newest First · Synthetic + Prototype
                </span>
              </div>

              <ol className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                {[...activeCase.timeline].reverse().map((evt) => (
                  <li
                    key={evt.id}
                    className={`rounded border px-3 py-2 text-xs ${
                      evt.isSimulatedPrototypeAction
                        ? 'border-[#12B8A6]/32 bg-[#0E1E28]'
                        : 'border-[#94B3DB]/14 bg-[#111B2E]'
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-[#F1F5F9]">
                        {evt.eventType}
                        {evt.isSimulatedPrototypeAction && (
                          <span className="ml-1.5 font-mono text-[10px] font-normal text-[#2DD4BF]">
                            [Simulated Prototype Action]
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-[10.5px] text-[#7E92AF]">
                        {evt.timestamp}
                      </span>
                    </div>
                    <p className="mt-1 text-[11.5px] text-[#CBD5E1] leading-snug">{evt.summary}</p>
                    <div className="mt-0.5 text-[10.5px] text-[#8DA0BC]">Actor: {evt.actor}</div>
                  </li>
                ))}
              </ol>
            </div>

            {/* Cross-Module Handoffs */}
            <div className="lg:col-span-5 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-xs font-semibold text-[#F1F5F9]">
                  Cross-Module Investigation Handoffs
                </h4>
                <span className="font-mono text-[10.5px] text-[#8DA0BC]">Preserves Date Range</span>
              </div>

              {activeCase.hasCreativeSpecMismatch && (
                <div className="rounded border border-[#EF4444]/30 bg-[#111B2E] px-3 py-2 text-[11px] text-[#FCA5A5] flex items-start gap-2">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>
                    Attributed creative carries 16&quot; laptop claim vs 15.6&quot; official spec —
                    hand off to Marketing Profitability or Product &amp; Content Audit.
                  </span>
                </div>
              )}

              <div className="space-y-2">
                {handoffs.map((h) => (
                  <button
                    key={`${h.targetModule}-${h.label}`}
                    type="button"
                    onClick={() => onCrossModuleHandoff(h)}
                    className="w-full rounded-md border border-[#94B3DB]/18 bg-[#111B2E] p-3 text-left transition-colors hover:border-[#2DD4BF]/50 hover:bg-[#1B2A44] cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#2DD4BF]">
                      <span className="truncate">{h.label}</span>
                      <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </div>
                    <p className="mt-1 text-[11px] text-[#8DA0BC] leading-snug">{h.description}</p>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
