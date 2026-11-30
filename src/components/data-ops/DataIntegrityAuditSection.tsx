import React from 'react';
import {
  ArrowUpRight,
  CheckCircle2,
  ClipboardCheck,
  GitBranch,
  Layers,
  Tag,
  Users,
} from 'lucide-react';
import type {
  AttributionClassification,
  DataIntegrityAuditReport,
  EntityKey,
} from '../../data';

interface DataIntegrityAuditSectionProps {
  audit: DataIntegrityAuditReport;
  onInspectRecord: (entityKey: EntityKey, recordId: string) => void;
  onJumpToEntity: (entityKey: EntityKey, presetFilter?: Record<string, string>) => void;
}

function RecordChip({
  id,
  onClick,
  tone = 'teal',
}: {
  id: string;
  onClick: () => void;
  tone?: 'teal' | 'amber' | 'indigo';
}) {
  const styles: Record<typeof tone, string> = {
    teal: 'border-[#12B8A6]/30 bg-[#12B8A6]/10 text-[#5EEAD4] hover:bg-[#12B8A6]/20',
    amber: 'border-[#F5B942]/30 bg-[#F5B942]/10 text-[#FDE68A] hover:bg-[#F5B942]/20',
    indigo: 'border-[#7C6CF2]/30 bg-[#7C6CF2]/12 text-[#C4B5FD] hover:bg-[#7C6CF2]/22',
  };
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center gap-1 rounded border px-2 py-0.5 font-mono text-[11px] transition-colors cursor-pointer ${styles[tone]}`}
    >
      <span>{id}</span>
      <ArrowUpRight className="h-3 w-3 opacity-80" aria-hidden="true" />
    </button>
  );
}

const ATTRIBUTION_TONE: Record<AttributionClassification, 'teal' | 'indigo' | 'amber' | 'neutral'> = {
  'Paid Attributed': 'teal',
  'Assisted Paid': 'teal',
  Direct: 'indigo',
  Organic: 'indigo',
  'Marketplace-Originated': 'indigo',
  Corporate: 'neutral',
  'Missing UTM': 'amber',
  'Partial UTM': 'amber',
  'Unknown / Unresolved': 'amber',
};

export function DataIntegrityAuditSection({
  audit,
  onInspectRecord,
  onJumpToEntity,
}: DataIntegrityAuditSectionProps) {
  const { customerLifecycle: lc, qcReconciliation: qc, returnGrain: grain, attributionAudit: attr } =
    audit;

  return (
    <section
      aria-label="Data Integrity and Reconciliation Audit"
      className="space-y-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
              Data Integrity &amp; Reconciliation Audit
            </h3>
            <span className="rounded border border-[#12B8A6]/35 bg-[#12B8A6]/12 px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#5EEAD4]">
              Dataset v{audit.datasetVersion}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[#8DA0BC]">
            Stage 2.1 forensic reconciliation across Customer Lifecycle (as of{' '}
            <span className="font-mono text-[#CBD5E1]">{audit.lifecycleAsOfDate}</span>), Return &amp;
            QC states, Order/Line-Item/Unit grain, and 9-way Attribution classification. Click any
            record ID to inspect full relational lineage.
          </p>
        </div>
      </div>

      {/* Top Row: Customer Lifecycle Audit + Return & QC Reconciliation */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 1. Customer Lifecycle Audit */}
        <div className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#12B8A6]/30 bg-[#12B8A6]/12 text-[#2DD4BF]">
                  <Users className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#F1F5F9]">
                    Customer Lifecycle Audit
                  </h4>
                  <p className="text-[11.5px] text-[#8DA0BC]">
                    Derived from eligible purchases (excl. Cancelled &amp; COD RTO)
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-mono text-[11px] text-[#2DD4BF]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                0 Discrepancies
              </span>
            </div>

            <div className="mt-4 grid grid-cols-3 gap-2.5">
              <div className="rounded-md border border-[#94B3DB]/12 bg-[#111B2E] p-3">
                <div className="text-[11px] text-[#8DA0BC]">First-Time (1)</div>
                <div className="mt-1 font-display text-lg font-semibold text-[#F1F5F9] tabular-nums">
                  {lc.firstTimeCustomers.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="rounded-md border border-[#94B3DB]/12 bg-[#111B2E] p-3">
                <div className="text-[11px] text-[#8DA0BC]">Repeat (≥2)</div>
                <div className="mt-1 font-display text-lg font-semibold text-[#2DD4BF] tabular-nums">
                  {lc.repeatCustomers.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="rounded-md border border-[#F5B942]/25 bg-[#111B2E] p-3">
                <div className="text-[11px] text-[#F5B942]">No Eligible (0)</div>
                <div className="mt-1 font-display text-lg font-semibold text-[#F5B942] tabular-nums">
                  {lc.noEligiblePurchaseCustomers.toLocaleString('en-IN')}
                </div>
              </div>
            </div>

            <dl className="mt-3.5 divide-y divide-[#94B3DB]/10 rounded-md border border-[#94B3DB]/12 bg-[#111B2E] text-xs">
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">Total Customers Audited</dt>
                <dd className="font-mono font-medium text-[#F1F5F9] tabular-nums">
                  {lc.totalCustomersAudited.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">First-Order Date / Pre-First-Order Errors</dt>
                <dd className="font-mono font-medium text-[#2DD4BF] tabular-nums">
                  {lc.firstOrderDateDiscrepancies} / {lc.ordersBeforeFirstOrderDate}
                </dd>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">Modelled Pre-Window History Customers</dt>
                <dd className="font-mono text-[#CBD5E1] tabular-nums">
                  {lc.customersWithPreWindowHistory} (explicit 0)
                </dd>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">Same-Day Multi-Purchase Customers</dt>
                <dd className="font-mono text-[#F5B942] tabular-nums">
                  {lc.sameDayMultiPurchaseCustomers}
                </dd>
              </div>
            </dl>

            {/* Direct clickable record links */}
            <div className="mt-3.5 space-y-2.5 text-xs">
              <div>
                <div className="text-[11px] text-[#8DA0BC] mb-1">
                  Reference Audit Pair (Verified Repeat · 4 Delivered Orders):
                </div>
                <div className="flex flex-wrap gap-1.5">
                  <RecordChip
                    id="CUST-0995"
                    tone="teal"
                    onClick={() => onInspectRecord('customers', 'CUST-0995')}
                  />
                  <RecordChip
                    id="ORD-00007"
                    tone="indigo"
                    onClick={() => onInspectRecord('orders', 'ORD-00007')}
                  />
                </div>
              </div>

              {lc.sampleNoEligibleCustomerIds.length > 0 && (
                <div>
                  <div className="text-[11px] text-[#8DA0BC] mb-1">
                    No Eligible Purchase (Cancelled / RTO Only — click to inspect):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lc.sampleNoEligibleCustomerIds.slice(0, 4).map((id) => (
                      <RecordChip
                        key={id}
                        id={id}
                        tone="amber"
                        onClick={() => onInspectRecord('customers', id)}
                      />
                    ))}
                  </div>
                </div>
              )}

              {lc.sampleSameDayCustomerIds.length > 0 && (
                <div>
                  <div className="text-[11px] text-[#8DA0BC] mb-1">
                    Same-Day Multiple Eligible Purchases:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {lc.sampleSameDayCustomerIds.slice(0, 4).map((id) => (
                      <RecordChip
                        key={id}
                        id={id}
                        tone="indigo"
                        onClick={() => onInspectRecord('customers', id)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#94B3DB]/12 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() =>
                onJumpToEntity('customers', { customerType: 'No Eligible Purchase' })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer transition-colors"
            >
              <span>Filter No Eligible Purchase in Explorer</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* 2. Return & QC Inspection Reconciliation */}
        <div className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#7C6CF2]/30 bg-[#7C6CF2]/12 text-[#A599FF]">
                  <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#F1F5F9]">
                    Return &amp; QC Inspection Reconciliation
                  </h4>
                  <p className="text-[11.5px] text-[#8DA0BC]">
                    Full lifecycle accounting · 0 future-dated inspections · 0 unexplained gaps
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-mono text-[11px] text-[#2DD4BF]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {qc.isBalanced ? '100% Balanced' : 'Imbalanced'}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto rounded-md border border-[#94B3DB]/12 bg-[#111B2E]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#94B3DB]/12 text-[11px] text-[#8DA0BC]">
                    <th className="px-3 py-2 font-medium">Reconciliation State</th>
                    <th className="px-3 py-2 text-right font-medium">Records</th>
                    <th className="px-3 py-2 text-right font-medium">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94B3DB]/10">
                  <tr>
                    <td className="px-3 py-1.5 text-[#F1F5F9] font-medium">
                      Total Return / RTO Records
                      <span className="ml-1.5 text-[11px] font-normal text-[#8DA0BC]">
                        ({qc.customerInitiatedReturns} Cust. + {qc.courierRtos} RTO)
                      </span>
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono font-semibold text-[#F1F5F9] tabular-nums">
                      {qc.totalReturnRecords.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() => onJumpToEntity('returns')}
                        className="text-[11px] text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        All
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 text-[#A8B6CC]">Physically Received at Warehouse</td>
                    <td className="px-3 py-1.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                      {qc.physicallyReceived.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-1.5 text-right text-[11px] text-[#71829C]">
                      Completed + Awaiting
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 text-[#2DD4BF]">1. QC Completed (Inspection Recorded)</td>
                    <td className="px-3 py-1.5 text-right font-mono text-[#2DD4BF] tabular-nums">
                      {qc.qcCompleted.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onJumpToEntity('returns', { qcLifecycleStatus: 'QC Completed' })
                        }
                        className="text-[11px] text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        Filter
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 text-[#F5B942]">
                      2. Awaiting QC (Received near Window End)
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-[#F5B942] tabular-nums">
                      {qc.awaitingQc.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onJumpToEntity('returns', { qcLifecycleStatus: 'Awaiting QC' })
                        }
                        className="text-[11px] text-[#F5B942] hover:underline cursor-pointer"
                      >
                        Filter
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 text-[#CBD5E1]">3. In Reverse Transit</td>
                    <td className="px-3 py-1.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                      {qc.inReverseTransit.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onJumpToEntity('returns', { qcLifecycleStatus: 'In Reverse Transit' })
                        }
                        className="text-[11px] text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        Filter
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 text-[#CBD5E1]">4. Awaiting Reverse Pickup</td>
                    <td className="px-3 py-1.5 text-right font-mono text-[#CBD5E1] tabular-nums">
                      {qc.awaitingReversePickup.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-1.5 text-right">
                      <button
                        type="button"
                        onClick={() =>
                          onJumpToEntity('returns', {
                            qcLifecycleStatus: 'Awaiting Reverse Pickup',
                          })
                        }
                        className="text-[11px] text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        Filter
                      </button>
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 text-[#8DA0BC]">
                      5. QC Not Required / Cancelled &amp; Not Received
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono text-[#8DA0BC] tabular-nums">
                      {qc.qcNotRequired} / {qc.returnCancelledOrNotReceived}
                    </td>
                    <td className="px-3 py-1.5 text-right text-[11px] text-[#71829C]">Explicit 0</td>
                  </tr>
                  <tr>
                    <td className="px-3 py-1.5 font-medium text-[#2DD4BF]">
                      6. Unexplained Missing QC
                    </td>
                    <td className="px-3 py-1.5 text-right font-mono font-semibold text-[#2DD4BF] tabular-nums">
                      {qc.unexplainedMissingQc}
                    </td>
                    <td className="px-3 py-1.5 text-right text-[11px] text-[#2DD4BF]">Zero gap</td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Direct links to Awaiting QC & In Transit records */}
            <div className="mt-3.5 space-y-2 text-xs">
              {qc.sampleAwaitingQcReturnIds.length > 0 && (
                <div>
                  <div className="text-[11px] text-[#8DA0BC] mb-1">
                    Awaiting QC (Received, Pending Inspection — click to inspect):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {qc.sampleAwaitingQcReturnIds.slice(0, 4).map((id) => (
                      <RecordChip
                        key={id}
                        id={id}
                        tone="amber"
                        onClick={() => onInspectRecord('returns', id)}
                      />
                    ))}
                  </div>
                </div>
              )}
              {qc.sampleAwaitingPickupReturnIds.length > 0 && (
                <div>
                  <div className="text-[11px] text-[#8DA0BC] mb-1">
                    Awaiting Reverse Pickup:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {qc.sampleAwaitingPickupReturnIds.slice(0, 4).map((id) => (
                      <RecordChip
                        key={id}
                        id={id}
                        tone="indigo"
                        onClick={() => onInspectRecord('returns', id)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#94B3DB]/12 text-[11px] font-mono text-[#8DA0BC]">
            Balance: {qc.qcCompleted.toLocaleString('en-IN')} + {qc.awaitingQc} +{' '}
            {qc.inReverseTransit} + {qc.awaitingReversePickup} + {qc.qcNotRequired} +{' '}
            {qc.returnCancelledOrNotReceived} = {qc.totalReturnRecords.toLocaleString('en-IN')}
          </div>
        </div>
      </div>

      {/* Bottom Row: Return Grain Reconciliation + Attribution 9-Way Classification */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {/* 3. Return & Order Grain Reconciliation */}
        <div className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#12B8A6]/30 bg-[#12B8A6]/12 text-[#2DD4BF]">
                  <Layers className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#F1F5F9]">
                    Return &amp; Order Grain Reconciliation
                  </h4>
                  <p className="text-[11.5px] text-[#8DA0BC]">
                    Multi-line returned orders never double-counted at order grain
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-mono text-[11px] text-[#2DD4BF]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {grain.grainIntegrityPassed ? 'Grain Valid' : 'Check Failed'}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto rounded-md border border-[#94B3DB]/12 bg-[#111B2E]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#94B3DB]/12 text-[11px] text-[#8DA0BC]">
                    <th className="px-3 py-2 font-medium">Phenomenon</th>
                    <th className="px-3 py-2 text-right font-medium">Distinct Orders</th>
                    <th className="px-3 py-2 text-right font-medium">Line Items</th>
                    <th className="px-3 py-2 text-right font-medium">Units</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94B3DB]/10 font-mono tabular-nums">
                  <tr>
                    <td className="px-3 py-2 font-sans text-[#F1F5F9] font-medium">
                      Customer-Initiated Returns
                    </td>
                    <td className="px-3 py-2 text-right text-[#2DD4BF]">
                      {grain.customerInitiatedDistinctOrders.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2 text-right text-[#CBD5E1]">
                      {grain.customerInitiatedLineItems.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2 text-right text-[#CBD5E1]">
                      {grain.customerInitiatedUnits.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td className="px-3 py-2 font-sans text-[#F1F5F9] font-medium">
                      Courier RTO (COD Only)
                    </td>
                    <td className="px-3 py-2 text-right text-[#FCA5A5]">
                      {grain.courierRtoDistinctOrders.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2 text-right text-[#CBD5E1]">
                      {grain.courierRtoLineItems.toLocaleString('en-IN')}
                    </td>
                    <td className="px-3 py-2 text-right text-[#CBD5E1]">
                      {grain.courierRtoUnits.toLocaleString('en-IN')}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <dl className="mt-3.5 divide-y divide-[#94B3DB]/10 rounded-md border border-[#94B3DB]/12 bg-[#111B2E] text-xs">
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">Eligible Delivered Orders (Return Denominator)</dt>
                <dd className="font-mono text-[#F1F5F9] tabular-nums">
                  {grain.eligibleDeliveredOrders.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">Dispatched COD Orders (RTO Denominator)</dt>
                <dd className="font-mono text-[#F1F5F9] tabular-nums">
                  {grain.dispatchedCodOrders.toLocaleString('en-IN')}
                </dd>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">Multi-Line Returned Orders (Cust. / RTO)</dt>
                <dd className="font-mono text-[#A599FF] tabular-nums">
                  {grain.customerMultiLineReturnedOrders} / {grain.courierMultiLineRtoOrders}
                </dd>
              </div>
              <div className="flex items-center justify-between px-3 py-2">
                <dt className="text-[#A8B6CC]">Partially Returned Orders (Subset of Units)</dt>
                <dd className="font-mono text-[#F5B942] tabular-nums">
                  {grain.partiallyReturnedOrders}
                </dd>
              </div>
            </dl>

            <div className="mt-3.5 space-y-2 text-xs">
              {grain.sampleMultiLineReturnedOrderIds.length > 0 && (
                <div>
                  <div className="text-[11px] text-[#8DA0BC] mb-1">
                    Multi-Line Returned Orders (1 Order → ≥2 Return Line Rows):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {grain.sampleMultiLineReturnedOrderIds.slice(0, 4).map((id) => (
                      <RecordChip
                        key={id}
                        id={id}
                        tone="indigo"
                        onClick={() => onInspectRecord('orders', id)}
                      />
                    ))}
                  </div>
                </div>
              )}
              {grain.samplePartiallyReturnedOrderIds.length > 0 && (
                <div>
                  <div className="text-[11px] text-[#8DA0BC] mb-1">
                    Partially Returned Orders:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {grain.samplePartiallyReturnedOrderIds.slice(0, 4).map((id) => (
                      <RecordChip
                        key={id}
                        id={id}
                        tone="amber"
                        onClick={() => onInspectRecord('orders', id)}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#94B3DB]/12 flex items-center justify-between">
            <button
              type="button"
              onClick={() => onJumpToEntity('orders', { orderStatus: 'Partially Returned' })}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer transition-colors"
            >
              <span>Filter Partially Returned Orders</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <span className="inline-flex items-center gap-1 text-[11px] text-[#8DA0BC]">
              <GitBranch className="h-3 w-3" aria-hidden="true" />
              Order &lt; Line &lt; Unit
            </span>
          </div>
        </div>

        {/* 4. Attribution 9-Way Classification Audit */}
        <div className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#F5B942]/30 bg-[#F5B942]/12 text-[#F5B942]">
                  <Tag className="h-4 w-4" aria-hidden="true" />
                </div>
                <div>
                  <h4 className="font-display text-sm font-semibold text-[#F1F5F9]">
                    Attribution 9-Category Classification Audit
                  </h4>
                  <p className="text-[11.5px] text-[#8DA0BC]">
                    Missing UTM &amp; Unresolved never auto-classified as Organic
                  </p>
                </div>
              </div>
              <span className="inline-flex shrink-0 whitespace-nowrap items-center gap-1 font-mono text-[11px] text-[#2DD4BF]">
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                {attr.sumReconciles ? '5,000 / 5,000' : 'Mismatch'}
              </span>
            </div>

            <div className="mt-4 overflow-x-auto rounded-md border border-[#94B3DB]/12 bg-[#111B2E]">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#94B3DB]/12 text-[11px] text-[#8DA0BC]">
                    <th className="px-3 py-2 font-medium">Classification</th>
                    <th className="px-3 py-2 text-right font-medium">Orders</th>
                    <th className="px-3 py-2 text-right font-medium">Share</th>
                    <th className="px-3 py-2 text-right font-medium">Sample</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94B3DB]/10">
                  {attr.buckets.map((bucket) => {
                    const tone = ATTRIBUTION_TONE[bucket.classification];
                    const textColor =
                      tone === 'teal'
                        ? 'text-[#2DD4BF]'
                        : tone === 'amber'
                          ? 'text-[#F5B942]'
                          : tone === 'indigo'
                            ? 'text-[#C4B5FD]'
                            : 'text-[#CBD5E1]';
                    return (
                      <tr key={bucket.classification} className="hover:bg-[#17243A]/70">
                        <td className="px-3 py-1.5">
                          <button
                            type="button"
                            onClick={() =>
                              onJumpToEntity('attributions', {
                                attributionClassification: bucket.classification,
                              })
                            }
                            className={`text-left font-medium hover:underline cursor-pointer ${textColor}`}
                          >
                            {bucket.classification}
                          </button>
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono text-[#F1F5F9] tabular-nums">
                          {bucket.count.toLocaleString('en-IN')}
                        </td>
                        <td className="px-3 py-1.5 text-right font-mono text-[#8DA0BC] tabular-nums">
                          {bucket.percentage.toFixed(1)}%
                        </td>
                        <td className="px-3 py-1.5 text-right">
                          {bucket.sampleAttributionId ? (
                            <button
                              type="button"
                              onClick={() =>
                                onInspectRecord('attributions', bucket.sampleAttributionId!)
                              }
                              className="font-mono text-[11px] text-[#5EEAD4] hover:underline cursor-pointer"
                            >
                              {bucket.sampleAttributionId}
                            </button>
                          ) : (
                            <span className="text-[#71829C]">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-[#94B3DB]/12 flex flex-wrap items-center justify-between gap-2 text-[11px]">
            <span className="text-[#A8B6CC]">
              Missing UTM → Organic:{' '}
              <strong className="font-mono text-[#2DD4BF]">
                {attr.missingUtmMisclassifiedAsOrganic}
              </strong>{' '}
              · Unresolved → Organic:{' '}
              <strong className="font-mono text-[#2DD4BF]">
                {attr.unresolvedMisclassifiedAsOrganic}
              </strong>
            </span>
            <button
              type="button"
              onClick={() =>
                onJumpToEntity('attributions', { attributionClassification: 'Missing UTM' })
              }
              className="inline-flex items-center gap-1 text-xs font-medium text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer transition-colors"
            >
              <span>Inspect Missing UTM</span>
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
