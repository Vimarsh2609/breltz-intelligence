import React, { useMemo } from 'react';
import { AlertTriangle, ArrowUpRight, Layers, PackageCheck, ShieldCheck } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  type OperationalReturnRecord,
  type OperationsHandoffLink,
  type OperationsIntelligenceView,
} from '../../analytics';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface InventoryRecoveryPanelProps {
  view: OperationsIntelligenceView;
  records: OperationalReturnRecord[];
  onSelectRecord: (record: OperationalReturnRecord) => void;
  onCrossModuleHandoff: (link: OperationsHandoffLink) => void;
}

interface OverlapTableRow extends Record<string, unknown> {
  sku: string;
  productName: string;
  productLine: string;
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

interface UnitDispositionRow extends Record<string, unknown> {
  returnId: string;
  orderId: string;
  sku: string;
  productLabel: string;
  variant: string;
  returnedQuantity: number;
  qcOutcome: string;
  inventoryLocation: string;
  inventoryAvailability: string;
  inventoryDisposition: string;
  dispositionDateDisplay: string;
  recoveryStatus: string;
  returnedCogsValue: number;
}

export function InventoryRecoveryPanel({
  view,
  records,
  onSelectRecord,
  onCrossModuleHandoff,
}: InventoryRecoveryPanelProps) {
  const { unitSummary, funnel, blockageBreakdown, stockOutOverlap, commuter28LHighlight } =
    view.inventoryRecovery;

  const recordById = useMemo(() => {
    const map = new Map<string, OperationalReturnRecord>();
    for (const r of records) map.set(r.returnId, r);
    return map;
  }, [records]);

  const maxFunnelUnits = Math.max(1, unitSummary.returnedUnits);

  const overlapRows = useMemo<OverlapTableRow[]>(
    () => stockOutOverlap.map((r) => ({ ...r })),
    [stockOutOverlap]
  );

  const overlapColumns = useMemo<DataTableColumn<OverlapTableRow>[]>(
    () => [
      {
        key: 'productName',
        label: 'SKU & Product',
        render: (_v, row) => (
          <div>
            <div className={row.isCommuter28L ? 'font-semibold text-[#2DD4BF]' : 'font-medium text-[#F1F5F9]'}>
              {row.productName}
            </div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">
              {row.sku} · {row.productLine}
            </div>
          </div>
        ),
      },
      {
        key: 'deliveredUnitsInWindow',
        label: 'Delivered Units',
        align: 'right',
        render: (v) => <span className="font-mono">{Number(v)}</span>,
      },
      {
        key: 'returnedUnitsInWindow',
        label: 'Returned Units',
        align: 'right',
        render: (v) => <span className="font-mono text-[#FCA5A5]">{Number(v)}</span>,
      },
      {
        key: 'blockedUnitsCurrently',
        label: 'Blocked Now',
        align: 'right',
        render: (v) => (
          <span className={Number(v) > 0 ? 'font-mono font-semibold text-[#F5B942]' : 'font-mono text-[#7E92AF]'}>
            {Number(v)}
          </span>
        ),
      },
      {
        key: 'gradeARestockedUnits',
        label: 'Grade A Restocked',
        align: 'right',
        render: (v) => <span className="font-mono text-[#2DD4BF]">{Number(v)}</span>,
      },
      {
        key: 'gradeAAwaitingRestockUnits',
        label: 'Grade A Pending Check',
        align: 'right',
        render: (v) => <span className="font-mono text-[#A5B4FC]">{Number(v)}</span>,
      },
      {
        key: 'blockedCogsValue',
        label: 'Blocked COGS',
        align: 'right',
        render: (v) => <span className="font-mono text-[#E2E8F0]">{formatInrCompact(Number(v))}</span>,
      },
      {
        key: 'overlapSignal',
        label: 'Stock-Out Overlap Signal',
        render: (v) => (
          <span
            className={
              String(v).includes('High')
                ? 'text-xs font-semibold text-[#FCA5A5]'
                : String(v).includes('Elevated')
                  ? 'text-xs text-[#F5B942]'
                  : 'text-xs text-[#A8B6CC]'
            }
          >
            {String(v)}
          </span>
        ),
      },
    ],
    []
  );

  const unitDispositionRows = useMemo<UnitDispositionRow[]>(
    () =>
      records.map((r) => ({
        returnId: r.returnId,
        orderId: r.orderId,
        sku: r.sku,
        productLabel: r.productName,
        variant: r.variant,
        returnedQuantity: r.returnedQuantity,
        qcOutcome: r.qcGrade ?? r.qcStatus,
        inventoryLocation: r.inventoryLocation,
        inventoryAvailability: r.inventoryAvailability,
        inventoryDisposition: r.inventoryDisposition,
        dispositionDateDisplay: r.dispositionDate ?? 'Pending verification',
        recoveryStatus: r.recoveryStatus,
        returnedCogsValue: r.returnedCogsValue,
      })),
    [records]
  );

  const dispositionColumns = useMemo<DataTableColumn<UnitDispositionRow>[]>(
    () => [
      {
        key: 'returnId',
        label: 'Return / Order',
        render: (_v, row) => (
          <div className="min-w-[112px]">
            <div className="font-mono text-xs text-[#2DD4BF]">{row.returnId}</div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">{row.orderId}</div>
          </div>
        ),
      },
      {
        key: 'productLabel',
        label: 'SKU & Units',
        render: (_v, row) => (
          <div className="min-w-[162px] max-w-[215px] whitespace-normal">
            <div className="text-xs text-[#F1F5F9]">{row.productLabel}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">
              {row.sku} · {row.variant} · <strong className="text-[#CBD5E1]">{row.returnedQuantity}u</strong>
            </div>
          </div>
        ),
      },
      {
        key: 'qcOutcome',
        label: 'QC Outcome',
        render: (v) => (
          <span
            className={
              v === 'Grade A'
                ? 'font-mono text-xs font-semibold text-[#2DD4BF]'
                : v === 'Grade B'
                  ? 'font-mono text-xs font-semibold text-[#F5B942]'
                  : v === 'Non-Resellable'
                    ? 'font-mono text-xs font-semibold text-[#FCA5A5]'
                    : 'font-mono text-xs italic text-[#A5B4FC]'
            }
          >
            {String(v)}
          </span>
        ),
      },
      {
        key: 'inventoryLocation',
        label: 'Current Location & Availability',
        render: (_v, row) => (
          <div className="min-w-[180px] max-w-[235px] whitespace-normal">
            <div className="text-xs text-[#CBD5E1]">{row.inventoryLocation}</div>
            <div className="text-[10.5px] text-[#8DA0BC]">{row.inventoryAvailability}</div>
          </div>
        ),
      },
      {
        key: 'inventoryDisposition',
        label: 'Final Disposition & Date',
        render: (_v, row) => (
          <div className="min-w-[175px]">
            <div className="text-xs font-medium text-[#F1F5F9]">{row.inventoryDisposition}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">{row.dispositionDateDisplay}</div>
          </div>
        ),
      },
      {
        key: 'returnedCogsValue',
        label: 'Unit COGS',
        align: 'right',
        render: (v) => <span className="font-mono text-xs">{formatInrExact(Number(v))}</span>,
      },
    ],
    []
  );

  const unitCards = [
    { label: 'Total Returned & RTO Units', val: unitSummary.returnedUnits, sub: `${unitSummary.customerReturnedUnits} Cust · ${unitSummary.rtoReturnedUnits} RTO`, tone: 'text-[#F1F5F9]' },
    { label: 'Grade A Recoverable Units', val: unitSummary.gradeARecoverableUnits, sub: 'Must pass restocking check', tone: 'text-[#2DD4BF]' },
    { label: 'Grade B Units', val: unitSummary.gradeBUnits, sub: 'Refurbishment / outlet path', tone: 'text-[#F5B942]' },
    { label: 'Non-Resellable Units', val: unitSummary.nonResellableUnits, sub: '100% COGS write-off', tone: 'text-[#FCA5A5]' },
    { label: 'Awaiting Inspection', val: unitSummary.awaitingInspectionUnits, sub: 'Transit + dock QC pending', tone: 'text-[#A5B4FC]' },
    { label: 'Awaiting Refurbishment', val: unitSummary.awaitingRefurbishmentUnits, sub: 'Grade B refurb bench', tone: 'text-[#F5B942]' },
    { label: 'Awaiting Restocking', val: unitSummary.awaitingRestockingUnits, sub: 'Grade A putaway check', tone: 'text-[#5EEAD4]' },
    { label: 'Restocked to Sellable', val: unitSummary.restockedToSellableUnits, sub: 'Cleared for primary orders', tone: 'text-[#2DD4BF]' },
    { label: 'Allocated to Outlet / Seconds', val: unitSummary.allocatedToOutletUnits, sub: 'Secondary channel stock', tone: 'text-[#F5B942]' },
    { label: 'Written Off / Disposed', val: unitSummary.writtenOffUnits, sub: 'Removed from inventory', tone: 'text-[#FCA5A5]' },
  ];

  return (
    <div className="space-y-6">
      {/* Restocking Eligibility Guardrail */}
      <div className="rounded-lg border border-[#12B8A6]/28 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
        <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong className="text-[#F1F5F9]">Restocking Eligibility Guardrail:</strong> Returned
          units cannot immediately fulfil new customer orders. Even{' '}
          <strong className="text-[#2DD4BF]">Grade A</strong> stock must complete physical QC
          inspection AND restocking verification before entering sellable inventory (
          <span className="font-mono text-[#5EEAD4]">{unitSummary.awaitingRestockingUnits}</span>{' '}
          Grade A units remain in putaway verification).
        </span>
      </div>

      {/* 10 Unit-Grain Inventory Counters */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {unitCards.map((c) => (
          <div
            key={c.label}
            className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-3.5 space-y-1"
          >
            <div className="text-[11px] text-[#A8B6CC] leading-tight">{c.label}</div>
            <div className={`font-mono text-xl font-semibold tabular-nums ${c.tone}`}>
              {c.val.toLocaleString('en-IN')}
            </div>
            <div className="text-[10.5px] text-[#7E92AF]">{c.sub}</div>
          </div>
        ))}
      </div>

      {/* Inventory Recovery Funnel + Blockage Analysis */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Funnel */}
        <section className="xl:col-span-7 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Layers className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                End-to-End Inventory Recovery Funnel (Unit Grain)
              </h3>
            </div>
            <span className="font-mono text-[11px] text-[#8DA0BC]">
              Historical Unit COGS (FIN-ASSUMP-06)
            </span>
          </div>

          <div className="space-y-2.5">
            {funnel.map((step) => {
              const widthPct =
                step.units > 0 ? Math.max(4, Math.round((step.units / maxFunnelUnits) * 100)) : 0;
              const barColour =
                step.tone === 'teal'
                  ? 'bg-[#12B8A6]'
                  : step.tone === 'amber'
                    ? 'bg-[#F5B942]'
                    : step.tone === 'crimson'
                      ? 'bg-[#EF4444]'
                      : step.tone === 'indigo'
                        ? 'bg-[#818CF8]'
                        : 'bg-[#64748B]';
              return (
                <div
                  key={step.id}
                  className="rounded border border-[#94B3DB]/12 bg-[#111B2E] px-3.5 py-2.5 space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-[#F1F5F9]">{step.label}</span>
                    <span className="font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                      <strong className="text-[#F1F5F9]">{step.units}u</strong> (
                      {step.shareOfReturnedUnitsPct !== null
                        ? `${step.shareOfReturnedUnitsPct.toFixed(1)}%`
                        : 'N/A'}
                      ) · COGS {formatInrCompact(step.cogsValue)}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded bg-[#0E1626] overflow-hidden">
                    <div className={`h-full rounded ${barColour}`} style={{ width: `${widthPct}%` }} />
                  </div>
                  <div className="text-[10.5px] text-[#8DA0BC]">{step.note}</div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Blockage Analysis + Commuter 28L Highlight */}
        <div className="xl:col-span-5 space-y-4">
          <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                Blocked Inventory Capital Breakdown
              </h3>
              <span className="font-mono text-xs font-semibold text-[#F5B942]">
                {unitSummary.totalBlockedUnits}u · {formatInrCompact(unitSummary.totalBlockedCogs)}
              </span>
            </div>
            <p className="text-xs text-[#8DA0BC]">
              Valued strictly at historical <span className="font-mono">OrderLineItem.unitCogs</span>{' '}
              (FIN-ASSUMP-06). Uninspected COGS (
              <span className="font-mono text-[#CBD5E1]">
                {formatInrCompact(unitSummary.uninspectedBlockedCogs)}
              </span>
              ) reconciles 1:1 with the Contribution Bridge memo line.
            </p>
            <div className="space-y-2">
              {blockageBreakdown.map((b) => (
                <div
                  key={b.stage}
                  className="rounded border border-[#94B3DB]/12 bg-[#111B2E] px-3 py-2.5 text-xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium text-[#F1F5F9]">{b.stage}</span>
                    <span className="font-mono text-[#F5B942] tabular-nums shrink-0">
                      {b.units}u · {formatInrCompact(b.cogsExposure)}
                    </span>
                  </div>
                  <div className="mt-0.5 text-[11px] text-[#8DA0BC]">
                    {b.records} lines (
                    {b.shareOfBlockedUnitsPct !== null
                      ? `${b.shareOfBlockedUnitsPct.toFixed(1)}% of blocked`
                      : 'N/A'}
                    ) — {b.note}
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Commuter 28L Stock-Out & Return-Inventory Overlap Callout */}
          <section className="rounded-lg border border-[#F5B942]/32 bg-[#111B2E] p-4 space-y-3 text-xs">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2 font-semibold text-[#F1F5F9]">
                <AlertTriangle className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
                <span>Commuter 28L Stock-Out &amp; Return-Inventory Overlap</span>
              </div>
              <button
                type="button"
                onClick={() =>
                  onCrossModuleHandoff({
                    targetModule: 'product-content-audit',
                    label: 'Product & Content Audit (Commuter)',
                    description: 'Inspect Commuter 28L PDP specs & return concentration',
                    context: {
                      label: 'Commuter 28L blocked return inventory & stock-out overlap',
                      productName: 'Commuter',
                    },
                  })
                }
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#2DD4BF] hover:underline shrink-0 cursor-pointer"
              >
                <span>Audit Commuter</span>
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
              </button>
            </div>
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10px] text-[#8DA0BC]">Delivered</div>
                <div className="font-mono text-base font-semibold text-[#F1F5F9]">
                  {commuter28LHighlight.deliveredUnits}u
                </div>
              </div>
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10px] text-[#8DA0BC]">Blocked Now</div>
                <div className="font-mono text-base font-semibold text-[#F5B942]">
                  {commuter28LHighlight.blockedUnits}u
                </div>
              </div>
              <div className="rounded bg-[#0E1626] p-2.5">
                <div className="text-[10px] text-[#8DA0BC]">Grade A Restocked</div>
                <div className="font-mono text-base font-semibold text-[#2DD4BF]">
                  {commuter28LHighlight.gradeARestockedUnits}u
                </div>
              </div>
            </div>
            <p className="text-[11px] text-[#A8B6CC] leading-relaxed">
              {commuter28LHighlight.transcriptNote}
            </p>
          </section>
        </div>
      </div>

      {/* SKU Stock-Out & Return-Inventory Overlap Table */}
      <DataTable
        state="ready"
        title="SKU Stock-Out & Blocked Return-Inventory Overlap Analysis"
        description="Compares delivered SKU demand against units tied up in reverse transit, QC dock, and post-QC verification (Commuter 28L highlighted first)."
        columns={overlapColumns}
        rows={overlapRows}
        rowKey={(r) => r.sku}
        pageSize={8}
      />

      {/* Returned Unit Disposition Ledger */}
      <DataTable
        state="ready"
        title="Returned Unit Inventory Disposition & Availability Register"
        description="Tracks every returned line's location, availability status, QC outcome, final disposition, and historical COGS. Click any row for the 9-Entity Relational Inspector."
        columns={dispositionColumns}
        rows={unitDispositionRows}
        rowKey={(r) => r.returnId}
        pageSize={10}
        onRowClick={(row) => {
          const rec = recordById.get(row.returnId);
          if (rec) onSelectRecord(rec);
        }}
        headerActions={
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#2DD4BF]">
            <PackageCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Unit-Grain Reconciled
          </span>
        }
      />
    </div>
  );
}
