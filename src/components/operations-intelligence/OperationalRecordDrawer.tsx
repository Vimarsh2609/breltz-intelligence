import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  ExternalLink,
  PackageCheck,
  Save,
  ShieldCheck,
  Truck,
  UserCheck,
  X,
} from 'lucide-react';
import {
  buildOpsRecordCrossModuleHandoffs,
  formatInrExact,
  getOpsRecordEntityLinks,
  OPERATIONS_OWNERS,
  type IndexedDataset,
  type OperationalReturnRecord,
  type OperationsHandoffLink,
} from '../../analytics';
import type { EntityKey } from '../../data';

interface OperationalRecordDrawerProps {
  record: OperationalReturnRecord | null;
  indexed: IndexedDataset;
  onClose: () => void;
  onUpdateOpsRecord: (returnId: string, owner: string, note: string) => void;
  onInspectEntity: (entityKey: EntityKey, recordId: string) => void;
  onCrossModuleHandoff: (link: OperationsHandoffLink) => void;
}

function formatProductWithColour(productName: string, colour: string): string {
  if (!colour || colour === '—') return productName;
  if (productName.toLowerCase().includes(colour.toLowerCase())) return productName;
  return `${productName} (${colour})`;
}

export function OperationalRecordDrawer({
  record,
  indexed,
  onClose,
  onUpdateOpsRecord,
  onInspectEntity,
  onCrossModuleHandoff,
}: OperationalRecordDrawerProps) {
  const [ownerDraft, setOwnerDraft] = useState<string>(OPERATIONS_OWNERS[0]);
  const [noteDraft, setNoteDraft] = useState<string>('');
  const [savedFeedback, setSavedFeedback] = useState<string | null>(null);

  useEffect(() => {
    if (!record) return;
    setOwnerDraft(record.assignedOwner);
    setNoteDraft(record.statusNote ?? '');
    setSavedFeedback(null);
  }, [record?.returnId]);

  if (!record) return null;

  const order = indexed.orderById.get(record.orderId) ?? null;
  const lineItem = indexed.lineItemById.get(record.lineItemId) ?? null;
  const fulfilment = indexed.fulfilmentByOrderId.get(record.orderId) ?? null;
  const qc = indexed.qcByReturnId.get(record.returnId) ?? null;
  const rl = indexed.reverseLogisticsByReturnId.get(record.returnId) ?? null;

  const entityLinks = getOpsRecordEntityLinks(record, indexed);
  const handoffs = buildOpsRecordCrossModuleHandoffs(record);

  const isRto = record.returnType === 'Courier RTO';

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#040812]/72 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="ops-drawer-title"
        className="h-full w-full max-w-2xl overflow-y-auto border-l border-[#94B3DB]/20 bg-[#0E1626] p-6 shadow-2xl space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#94B3DB]/14 pb-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="text-[#2DD4BF]">{record.returnId}</span>
              <span className="text-[#4B5F7E]">·</span>
              <span className={isRto ? 'text-[#F5B942] font-semibold' : 'text-[#FCA5A5] font-semibold'}>
                {record.returnType}
              </span>
              <span className="text-[#4B5F7E]">·</span>
              <span className="text-[#A5B4FC]">{record.lifecycleStage}</span>
            </div>
            <h3
              id="ops-drawer-title"
              className="mt-1 font-display text-lg font-semibold text-[#F1F5F9]"
            >
              {formatProductWithColour(record.productName, record.colour)}{' '}
              <span className="font-mono text-xs font-normal text-[#8DA0BC]">
                ({record.sku} · Qty {record.returnedQuantity})
              </span>
            </h3>
            <p className="mt-0.5 text-xs text-[#A8B6CC]">
              {record.customerName} ({record.customerId}) · {record.channel} · {record.paymentMode} ·
              Ageing: {record.totalElapsedDays}d total ({record.daysInCurrentStage}d in current stage)
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close operational record inspector"
            className="rounded-md border border-[#94B3DB]/20 bg-[#17243A] p-1.5 text-[#A8B6CC] hover:text-[#F1F5F9] cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* RTO vs Customer Return Separation Notice */}
        {isRto && (
          <div className="rounded-md border border-[#F5B942]/35 bg-[#111B2E] px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
            <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
            <span>
              <strong className="text-[#F5B942]">Courier RTO Record:</strong> Undelivered pre-handover
              shipment returned to origin. Strictly excluded from Customer-Initiated Return rates and
              cash refund liabilities.
            </span>
          </div>
        )}

        {/* 9-Entity Relational Spine */}
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
          {/* 1 & 2: Order & Customer */}
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5 space-y-1.5">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF]">
              1–2 · Order &amp; Customer
            </div>
            <div className="text-[#F1F5F9] font-medium">
              {record.orderId} · {record.customerName}
            </div>
            <div className="text-[#8DA0BC]">
              Order Date: <span className="font-mono text-[#CBD5E1]">{order?.orderDate ?? 'Missing / Unlinked'}</span>
            </div>
            <div className="text-[#8DA0BC]">
              Order Net Value:{' '}
              <span className="font-mono text-[#CBD5E1]">
                {order ? formatInrExact(order.netOrderValue) : 'Missing / Unlinked'}
              </span>
            </div>
            <div className="text-[#8DA0BC]">
              Linked CX Support Ticket:{' '}
              <span
                className={
                  record.linkedSupportTicketId
                    ? 'font-mono text-[#5EEAD4]'
                    : 'font-mono italic text-[#7E92AF]'
                }
              >
                {record.linkedSupportTicketId ?? 'None recorded in active window'}
              </span>
            </div>
          </div>

          {/* 3 & 4: Product SKU & Order Line Item */}
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5 space-y-1.5">
            <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF]">
              3–4 · Product SKU &amp; Order Line Item
            </div>
            <div className="text-[#F1F5F9] font-medium">
              {record.sku} · Line {record.lineItemId}
            </div>
            <div className="text-[#8DA0BC]">
              Variant / Spec:{' '}
              <span className="text-[#CBD5E1]">
                {record.variant} · {record.officialLaptopSpec}
              </span>
            </div>
            <div className="text-[#8DA0BC]">
              Historical Unit COGS (FIN-ASSUMP-06):{' '}
              <span className="font-mono text-[#CBD5E1]">
                {lineItem ? formatInrExact(lineItem.unitCogs) : 'Missing / Unlinked'}
              </span>
            </div>
            <div className="text-[#8DA0BC]">
              Returned Units / COGS Basis:{' '}
              <span className="font-mono text-[#F5B942]">
                {record.returnedQuantity} unit(s) · {formatInrExact(record.returnedCogsValue)}
              </span>
            </div>
          </div>

          {/* 5 & 6: Return & Courier / Reverse Logistics */}
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#A5B4FC]">
              <Truck className="h-3.5 w-3.5" aria-hidden="true" />
              5–6 · Return &amp; Reverse Logistics
            </div>
            <div className="text-[#F1F5F9] font-medium">
              {record.courierPartner} · {record.returnReasonCategory}
            </div>
            <div className="text-[#8DA0BC]">
              Initiated: <span className="font-mono text-[#CBD5E1]">{record.returnInitiatedDate}</span> ·
              Pickup:{' '}
              <span className="font-mono text-[#CBD5E1]">
                {record.actualPickupDate ?? 'Pending / Not Recorded'}
              </span>
            </div>
            <div className="text-[#8DA0BC]">
              AWB / Carrier Scan:{' '}
              <span className="italic text-[#7E92AF]">Not captured in v2.1.0 (No live carrier API)</span>
            </div>
            <div className="text-[#8DA0BC]">
              Warehouse Receipt:{' '}
              <span className="font-mono text-[#CBD5E1]">
                {record.warehouseReceiptDate ?? 'Not Yet Received'}
              </span>{' '}
              {record.reverseTransitDays !== null ? `(Transit: ${record.reverseTransitDays}d)` : ''}
            </div>
            <div className="text-[#8DA0BC]">
              Reverse Cost (Pickup + Transit + Proc):{' '}
              <span className="font-mono text-[#FCA5A5]">
                {rl
                  ? `${formatInrExact(rl.totalReverseCost)} (${formatInrExact(rl.pickupCost)} + ${formatInrExact(rl.reverseShippingCost)} + ${formatInrExact(rl.processingCost)})`
                  : 'Missing / Unlinked'}
              </span>
            </div>
          </div>

          {/* 7: QC Inspection */}
          <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5 space-y-1.5">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF]">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              7 · Warehouse QC Inspection
            </div>
            {qc ? (
              <>
                <div className="text-[#F1F5F9] font-medium">
                  {qc.inspectionId} ·{' '}
                  <span
                    className={
                      qc.qcGrade === 'Grade A'
                        ? 'text-[#2DD4BF]'
                        : qc.qcGrade === 'Grade B'
                          ? 'text-[#F5B942]'
                          : 'text-[#FCA5A5]'
                    }
                  >
                    {qc.qcGrade}
                  </span>
                </div>
                <div className="text-[#8DA0BC]">
                  Inspected: <span className="font-mono text-[#CBD5E1]">{qc.inspectionDate}</span>
                  {record.qcTurnaroundDays !== null ? ` (${record.qcTurnaroundDays}d turnaround)` : ''}
                </div>
                <div className="text-[#8DA0BC]">
                  Condition / Defect:{' '}
                  <span className="text-[#CBD5E1]">
                    {qc.condition} · {qc.damageCategory}
                  </span>
                </div>
                <div className="text-[#8DA0BC]">
                  COGS Write-Down / Memo Recovery:{' '}
                  <span className="font-mono text-[#FCA5A5]">
                    {formatInrExact(record.gradeBImpairmentCost + record.nonResellableWriteDownCost)}
                  </span>{' '}
                  / <span className="font-mono text-[#5EEAD4]">{formatInrExact(qc.recoveryValue)} (Memo)</span>
                </div>
              </>
            ) : (
              <>
                <div className="font-medium italic text-[#F5B942]">{record.qcStatus}</div>
                <div className="text-[#8DA0BC]">
                  Inspection Record: <span className="italic text-[#7E92AF]">Not yet recorded</span>
                </div>
                <div className="text-[#8DA0BC]">
                  Governance: Excluded from QC pass/fail grade denominators; 0% COGS write-off until
                  graded.
                </div>
              </>
            )}
          </div>

          {/* 8 & 9: Inventory Disposition & Refund */}
          <div className="sm:col-span-2 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-3.5 grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#2DD4BF]">
                <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
                8 · Inventory Disposition
              </div>
              <div className="font-medium text-[#F1F5F9]">{record.inventoryDisposition}</div>
              <div className="text-[#8DA0BC]">
                Location: <span className="text-[#CBD5E1]">{record.inventoryLocation}</span>
              </div>
              <div className="text-[#8DA0BC]">
                Availability: <span className="text-[#5EEAD4]">{record.inventoryAvailability}</span>
              </div>
              <div className="text-[#8DA0BC]">
                Disposition Date:{' '}
                <span className="font-mono text-[#CBD5E1]">
                  {record.dispositionDate ?? 'Pending verification'}
                </span>
              </div>
            </div>

            <div className="space-y-1 border-t border-[#94B3DB]/12 pt-2.5 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-3.5">
              <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#A5B4FC]">
                9 · Refund &amp; Settlement
              </div>
              <div className="font-medium text-[#F1F5F9]">{record.refundStatus}</div>
              <div className="text-[#8DA0BC]">
                Refund Amount:{' '}
                <span className="font-mono text-[#CBD5E1]">
                  {isRto ? '₹0 (COD RTO — no cash collected)' : formatInrExact(record.refundAmount)}
                </span>
              </div>
              <div className="text-[#8DA0BC]">
                Return Status: <span className="text-[#CBD5E1]">{record.rawReturnStatus}</span>
              </div>
              <div className="text-[#8DA0BC]">
                Next Action: <span className="text-[#5EEAD4]">{record.expectedNextAction}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Prototype Operational Action Tracking (Local State Only) */}
        <div className="rounded-lg border border-[#12B8A6]/28 bg-[#111B2E] p-4 space-y-3 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 font-semibold text-[#F1F5F9]">
              <UserCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              Operational Action Tracking (Prototype Local State)
            </span>
            <span className="font-mono text-[10.5px] text-[#8DA0BC]">
              {record.isUserModified ? 'Updated in session' : 'Default deterministic owner'}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="ops-owner-select" className="block text-[11px] text-[#8DA0BC] mb-1">
                Assigned Operations Owner
              </label>
              <select
                id="ops-owner-select"
                value={ownerDraft}
                onChange={(e) => setOwnerDraft(e.target.value)}
                className="w-full rounded border border-[#94B3DB]/22 bg-[#0E1626] px-2.5 py-1.5 text-xs text-[#F1F5F9]"
              >
                {OPERATIONS_OWNERS.map((owner) => (
                  <option key={owner} value={owner}>
                    {owner}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="ops-note-input" className="block text-[11px] text-[#8DA0BC] mb-1">
                Operational Review Note
              </label>
              <input
                id="ops-note-input"
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder="e.g. Escalated inbound scan to Delhivery hub…"
                className="w-full rounded border border-[#94B3DB]/22 bg-[#0E1626] px-2.5 py-1.5 text-xs text-[#F1F5F9] placeholder-[#64748B]"
              />
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] text-[#5EEAD4]">
              {savedFeedback ?? (fulfilment ? `Fulfilment ID: ${fulfilment.fulfilmentId}` : 'Fulfilment unlinked')}
            </span>
            <button
              type="button"
              onClick={() => {
                onUpdateOpsRecord(record.returnId, ownerDraft, noteDraft.trim());
                setSavedFeedback('Saved operational assignment in prototype session.');
              }}
              className="inline-flex items-center gap-1.5 rounded bg-[#12B8A6] px-3 py-1.5 text-xs font-semibold text-[#06131C] hover:bg-[#2DD4BF] cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Save Assignment</span>
            </button>
          </div>
        </div>

        {/* Underlying Synthetic Entity Drilldown */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-[#F1F5F9]">
            Traverse Underlying Synthetic Entities
          </div>
          <div className="flex flex-wrap gap-2">
            {entityLinks.map((lnk) => (
              <button
                key={`${lnk.entityKey}-${lnk.recordId}`}
                type="button"
                onClick={() => onInspectEntity(lnk.entityKey, lnk.recordId)}
                className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1.5 font-mono text-[11px] text-[#CBD5E1] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] cursor-pointer"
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
            Cross-Module Investigation Handoffs (Global Date Range Preserved)
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {handoffs.map((h) => (
              <button
                key={`${h.targetModule}-${h.label}`}
                type="button"
                onClick={() => {
                  onClose();
                  onCrossModuleHandoff(h);
                }}
                className="rounded-md border border-[#94B3DB]/18 bg-[#111B2E] p-3 text-left transition-colors hover:border-[#2DD4BF]/45 hover:bg-[#17243A] cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#2DD4BF]">
                  <span className="truncate">{h.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                </div>
                <div className="mt-1 text-[11px] text-[#8DA0BC] line-clamp-2">{h.description}</div>
              </button>
            ))}
          </div>
        </div>
      </aside>
    </div>
  );
}
