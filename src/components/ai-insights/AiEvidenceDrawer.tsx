import React, { useEffect } from 'react';
import { ArrowUpRight, Database, X } from 'lucide-react';
import {
  formatInrExact,
  type EvidenceRecordRef,
  type IndexedDataset,
  type ModuleHandoffTarget,
} from '../../analytics';

interface AiEvidenceDrawerProps {
  recordRef: EvidenceRecordRef | null;
  indexed: IndexedDataset;
  reportingWindow: string;
  onClose: () => void;
  onSelectRecord: (ref: EvidenceRecordRef) => void;
  onNavigateHandoff: (handoff: ModuleHandoffTarget) => void;
}

interface FieldEntry {
  label: string;
  value: string;
}

export function AiEvidenceDrawer({
  recordRef,
  indexed,
  reportingWindow,
  onClose,
  onSelectRecord,
  onNavigateHandoff,
}: AiEvidenceDrawerProps) {
  useEffect(() => {
    if (!recordRef) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [recordRef, onClose]);

  if (!recordRef) return null;

  const fields: FieldEntry[] = [];
  const linkedRecords: EvidenceRecordRef[] = [];
  const missingLinks: string[] = [];
  const handoffs: ModuleHandoffTarget[] = [];
  let entityHeading = `${recordRef.entityKey} · ${recordRef.recordId}`;

  if (recordRef.entityKey === 'returns') {
    const ret = indexed.dataset.returns.find((r) => r.returnId === recordRef.recordId);
    if (ret) {
      entityHeading = `Return Record · ${ret.returnId}`;
      const order = indexed.orderById.get(ret.orderId);
      const li = indexed.lineItemById.get(ret.lineItemId);
      const prod = li ? indexed.productById.get(li.productId) : null;
      const qc = indexed.qcByReturnId.get(ret.returnId);
      const rev = indexed.reverseLogisticsByReturnId.get(ret.returnId);

      fields.push(
        { label: 'Return Type', value: ret.returnType },
        { label: 'Initiated Date', value: ret.returnInitiatedDate },
        { label: 'Return Channel', value: ret.returnChannel },
        { label: 'Reason Category', value: ret.returnReasonCategory },
        { label: 'Dropdown Reason', value: ret.returnReasonText },
        { label: 'Return Status', value: ret.returnStatus },
        { label: 'Refund Amount', value: formatInrExact(ret.refundAmount) },
        { label: 'Product / SKU', value: prod ? `${prod.productName} (${prod.colour}) · ${prod.sku}` : 'Not linked' },
        { label: 'QC Grade', value: qc ? `${qc.qcGrade} (${qc.resellableStatus})` : 'No QC inspection record (not yet inspected / not received)' },
        { label: 'Reverse Cost', value: rev ? formatInrExact(rev.totalReverseCost) : 'Not recorded' },
        { label: 'Order Date', value: order ? order.orderDate : 'Missing Order Link' }
      );

      if (order) {
        linkedRecords.push({
          entityKey: 'orders',
          recordId: order.orderId,
          label: `${order.orderId} (${order.channel})`,
        });
      }
      if (prod) {
        linkedRecords.push({
          entityKey: 'products',
          recordId: prod.productId,
          label: `${prod.sku} (${prod.productName})`,
        });
      }
      if (!qc) {
        missingLinks.push('No QC Inspection record linked yet (depends on physical warehouse receipt).');
      }

      handoffs.push(
        {
          targetModule: 'return-intelligence',
          label: 'Open in Return Intelligence',
          description: 'Investigate return cohort & reason drivers',
          context: {
            label: `Return ${ret.returnId}`,
            returnId: ret.returnId,
            channel: ret.returnChannel,
            productName: prod?.productName,
          },
        },
        {
          targetModule: 'operations-reverse-logistics',
          label: 'Open in Operations & Reverse Logistics',
          description: 'Inspect reverse transit, QC grading & disposition',
          context: {
            label: `Ops Record ${ret.returnId}`,
            returnId: ret.returnId,
            productName: prod?.productName,
          },
        }
      );
    }
  } else if (recordRef.entityKey === 'orders') {
    const order = indexed.orderById.get(recordRef.recordId);
    if (order) {
      entityHeading = `Order Record · ${order.orderId}`;
      const attr = indexed.attributionByOrderId.get(order.orderId);
      const ful = indexed.fulfilmentByOrderId.get(order.orderId);
      const items = indexed.lineItemsByOrderId.get(order.orderId) ?? [];
      const rets = indexed.returnsByOrderId.get(order.orderId) ?? [];

      fields.push(
        { label: 'Order Date', value: order.orderDate },
        { label: 'Sales Channel', value: order.channel },
        { label: 'Order Status', value: order.orderStatus },
        { label: 'Payment Mode', value: order.paymentMode },
        { label: 'Net Order Value', value: formatInrExact(order.netOrderValue) },
        { label: 'Shipment Status', value: ful ? `${ful.shipmentStatus} (${ful.fulfilmentPartner})` : 'Not recorded' },
        { label: 'Attribution Classification', value: attr ? `${attr.attributionClassification} (${attr.source ?? 'No UTM'})` : 'Unattributed' },
        { label: 'Line Items', value: `${items.length} item(s)` },
        { label: 'Linked Returns / RTO', value: `${rets.length} record(s)` }
      );

      if (!attr || !attr.campaignId) {
        missingLinks.push('No paid Campaign ID linked — Missing UTM / Unresolved orders are never merged into Organic.');
      } else {
        linkedRecords.push({
          entityKey: 'campaigns',
          recordId: attr.campaignId,
          label: attr.campaignId,
        });
      }
      for (const r of rets.slice(0, 3)) {
        linkedRecords.push({
          entityKey: 'returns',
          recordId: r.returnId,
          label: `${r.returnId} (${r.returnType})`,
        });
      }
      handoffs.push({
        targetModule: 'executive-overview',
        label: 'Open in Executive Overview',
        description: 'Review order-level revenue & margin context',
        context: { label: `Order ${order.orderId}`, channel: order.channel },
      });
    }
  } else if (recordRef.entityKey === 'products') {
    const prod = indexed.productById.get(recordRef.recordId);
    if (prod) {
      entityHeading = `Product SKU · ${prod.sku}`;
      const contents = indexed.contentByProductId.get(prod.productId) ?? [];
      const creatives = indexed.creativesByProductId.get(prod.productId) ?? [];

      fields.push(
        { label: 'Product Name', value: prod.productName },
        { label: 'Product Line', value: prod.productLine },
        { label: 'Colour', value: prod.colour },
        { label: 'Official Laptop Spec', value: prod.officialLaptopCompatibility },
        { label: 'List Price', value: formatInrExact(prod.listPrice) },
        { label: 'COGS Unit Cost', value: formatInrExact(prod.unitCogs) },
        { label: 'Content Versions Tracked', value: `${contents.length} channel listings` },
        { label: 'Linked Creatives', value: `${creatives.length} creative(s)` }
      );
      for (const cr of creatives.slice(0, 3)) {
        linkedRecords.push({
          entityKey: 'creatives',
          recordId: cr.creativeId,
          label: `${cr.creativeId} (${cr.advertisedLaptopClaim})`,
        });
      }
      handoffs.push({
        targetModule: 'product-content-audit',
        label: 'Open in Product & Content Audit',
        description: 'Inspect spec consistency & channel content',
        context: {
          label: `SKU ${prod.sku}`,
          productName: prod.productName,
          colour: prod.colour,
        },
      });
    }
  } else if (recordRef.entityKey === 'campaigns') {
    const camp = indexed.campaignById.get(recordRef.recordId);
    if (camp) {
      entityHeading = `Marketing Campaign · ${camp.campaignId}`;
      const creatives = indexed.creativesByCampaignId.get(camp.campaignId) ?? [];
      fields.push(
        { label: 'Campaign Name', value: camp.campaignName },
        { label: 'Platform', value: camp.platform },
        { label: 'Campaign Type', value: camp.campaignType },
        { label: 'Objective', value: camp.objective },
        { label: 'Status', value: camp.status },
        { label: 'Total Synthetic Spend', value: formatInrExact(camp.spend) },
        { label: 'Campaign Flight', value: `${camp.startDate} → ${camp.endDate}` },
        { label: 'Linked Creatives', value: `${creatives.length}` }
      );
      for (const cr of creatives.slice(0, 4)) {
        linkedRecords.push({
          entityKey: 'creatives',
          recordId: cr.creativeId,
          label: `${cr.creativeId} (${cr.creativeFormat})`,
        });
      }
      handoffs.push({
        targetModule: 'marketing-profitability',
        label: 'Open in Marketing Profitability',
        description: 'Inspect return-adjusted ROAS & attribution coverage',
        context: {
          label: `Campaign ${camp.campaignId}`,
          platform: camp.platform,
          campaignId: camp.campaignId,
        },
      });
    }
  } else if (recordRef.entityKey === 'creatives') {
    const cr = indexed.creativeById.get(recordRef.recordId);
    if (cr) {
      entityHeading = `Ad Creative · ${cr.creativeId}`;
      const camp = indexed.campaignById.get(cr.campaignId);
      const prod = indexed.productById.get(cr.productId);
      const hasSpecConflict = Boolean(
        prod &&
          cr.advertisedLaptopClaim.toLowerCase().includes('16') &&
          !prod.officialLaptopCompatibility.toLowerCase().includes('16')
      );
      fields.push(
        { label: 'Creative Name', value: cr.creativeName },
        { label: 'Format', value: cr.creativeFormat },
        { label: 'Creator / Source', value: cr.creatorName || 'In-house / Brand Studio' },
        { label: 'Advertised Laptop Claim', value: cr.advertisedLaptopClaim },
        { label: 'Product Claim', value: cr.advertisedProductClaim },
        {
          label: 'Spec Audit Check',
          value: hasSpecConflict
            ? 'Flagged (16" Claim Conflicts with Official Spec)'
            : `Status: ${cr.status}`,
        },
        { label: 'Campaign', value: camp ? `${camp.campaignId} (${camp.platform})` : cr.campaignId },
        { label: 'Target Product', value: prod ? `${prod.productName} (${prod.colour})` : cr.productId }
      );
      if (camp) {
        linkedRecords.push({ entityKey: 'campaigns', recordId: camp.campaignId, label: camp.campaignId });
      }
      if (prod) {
        linkedRecords.push({ entityKey: 'products', recordId: prod.productId, label: prod.sku });
      }
      handoffs.push(
        {
          targetModule: 'marketing-profitability',
          label: 'Inspect in Marketing Profitability',
          description: 'Review creative return-adjusted performance',
          context: {
            label: `Creative ${cr.creativeId}`,
            creativeId: cr.creativeId,
            campaignId: cr.campaignId,
          },
        },
        {
          targetModule: 'product-content-audit',
          label: 'Inspect in Product & Content Audit',
          description: 'Compare ad claims against official product specs',
          context: { label: `Creative Claim ${cr.creativeId}`, productName: prod?.productName },
        }
      );
    }
  } else if (recordRef.entityKey === 'supportTickets') {
    const ticket = indexed.dataset.supportTickets.find((t) => t.ticketId === recordRef.recordId);
    if (ticket) {
      entityHeading = `Support Ticket · ${ticket.ticketId}`;
      fields.push(
        { label: 'Ticket Date', value: ticket.ticketDate },
        { label: 'Support Channel', value: ticket.channel },
        { label: 'Issue Category', value: ticket.issueCategory },
        { label: 'Resolution Status', value: ticket.resolutionStatus },
        { label: 'Resolution Type', value: ticket.resolutionType },
        { label: 'Linked Order ID', value: ticket.orderId ?? 'Missing Order ID (Not Inferred)' },
        { label: 'Customer ID', value: ticket.customerId },
        { label: 'Customer Issue Description', value: ticket.issueDescription }
      );
      if (ticket.orderId) {
        linkedRecords.push({
          entityKey: 'orders',
          recordId: ticket.orderId,
          label: ticket.orderId,
        });
      } else {
        missingLinks.push(
          'Order ID is missing on this support ticket (e.g., WhatsApp/Instagram inquiry). The system strictly refuses to fabricate or guess an Order ID.'
        );
      }
      handoffs.push({
        targetModule: 'customer-save-centre',
        label: 'Open in Customer Save Centre',
        description: 'Inspect pre-return friction case & response workflow',
        context: { label: `Ticket ${ticket.ticketId}`, ticketId: ticket.ticketId },
      });
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#040914]/80"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-label={entityHeading}
        className="flex h-full w-full max-w-xl flex-col border-l border-[#94B3DB]/22 bg-[#0F182A] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4 border-b border-[#94B3DB]/16 px-5 py-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2 font-mono text-[11px] text-[#2DD4BF]">
              <Database className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Evidence Record Inspector · Window {reportingWindow}</span>
            </div>
            <h2 className="mt-1 font-display text-base font-semibold text-[#F1F5F9] truncate">
              {entityHeading}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close evidence drawer"
            className="rounded border border-[#94B3DB]/20 bg-[#17243A] p-1.5 text-[#A8B6CC] hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-5">
          {fields.length === 0 ? (
            <div className="rounded border border-[#94B3DB]/16 bg-[#17243A] p-4 text-xs text-[#8DA0BC]">
              Record {recordRef.recordId} was not found in the active dataset index.
            </div>
          ) : (
            <dl className="divide-y divide-[#94B3DB]/12 rounded-lg border border-[#94B3DB]/16 bg-[#17243A]">
              {fields.map((f) => (
                <div key={f.label} className="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-3">
                  <dt className="font-mono text-[11px] text-[#8DA0BC]">{f.label}</dt>
                  <dd className="text-xs text-[#F1F5F9] sm:col-span-2 tabular-nums leading-relaxed">
                    {f.value}
                  </dd>
                </div>
              ))}
            </dl>
          )}

          {missingLinks.length > 0 && (
            <div className="rounded-lg border border-[#F5B942]/30 bg-[#17243A] p-3.5 space-y-1.5">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#F5B942]">
                Explicit Missing-Link Disclosure
              </div>
              {missingLinks.map((msg) => (
                <p key={msg} className="text-xs text-[#CBD5E1] leading-relaxed">
                  {msg}
                </p>
              ))}
            </div>
          )}

          {linkedRecords.length > 0 && (
            <div className="space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                Verified Relational Links
              </div>
              <div className="flex flex-wrap gap-2">
                {linkedRecords.map((lr) => (
                  <button
                    key={`${lr.entityKey}-${lr.recordId}`}
                    type="button"
                    onClick={() => onSelectRecord(lr)}
                    className="rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1 font-mono text-[11px] text-[#2DD4BF] hover:border-[#2DD4BF]/60 hover:bg-[#1D2B42] cursor-pointer transition-colors"
                  >
                    {lr.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {handoffs.length > 0 && (
            <div className="space-y-2">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
                Cross-Module Investigation Handoffs
              </div>
              <div className="space-y-2">
                {handoffs.map((h) => (
                  <button
                    key={`${h.targetModule}-${h.label}`}
                    type="button"
                    onClick={() => {
                      onClose();
                      onNavigateHandoff(h);
                    }}
                    className="flex w-full items-center justify-between gap-3 rounded-lg border border-[#94B3DB]/20 bg-[#17243A] px-3.5 py-2.5 text-left hover:border-[#2DD4BF]/50 hover:bg-[#1D2B42] transition-colors cursor-pointer"
                  >
                    <div>
                      <div className="text-xs font-medium text-[#F1F5F9]">{h.label}</div>
                      <div className="text-[11px] text-[#8DA0BC]">{h.description}</div>
                    </div>
                    <ArrowUpRight className="h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
}
