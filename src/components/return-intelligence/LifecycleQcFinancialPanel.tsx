import React from 'react';
import { ArrowUpRight, CheckCircle2, Info, PackageCheck, ShieldAlert } from 'lucide-react';
import {
  FINANCIAL_ASSUMPTIONS_REGISTRY,
  formatInrCompact,
  formatInrExact,
  type AnalyticsBundle,
  type ReturnIntelligenceView,
} from '../../analytics';
import type { EntityKey } from '../../data';
import type { ModuleId } from '../../types/platform';
import { StackedDistributionBar } from '../charts/AnalyticsCharts';
import { ChartContainer } from '../ui/ChartContainer';

interface LifecycleQcFinancialPanelProps {
  bundle: AnalyticsBundle;
  view: ReturnIntelligenceView;
  onInspectRecords: (opts: {
    title: string;
    subtitle: string;
    entityKey: EntityKey;
    recordIds: string[];
  }) => void;
  onNavigateWithContext: (targetModule: ModuleId, context: { label: string }) => void;
}

const STAGE_COLORS: Record<string, string> = {
  'QC Completed': '#12B8A6',
  'Awaiting QC': '#7C6CF2',
  'In Reverse Transit': '#F5B942',
  'Awaiting Reverse Pickup': '#64748B',
  'Return Cancelled / Not Received': '#475569',
};

export function LifecycleQcFinancialPanel({
  bundle,
  view,
  onInspectRecords,
  onNavigateWithContext,
}: LifecycleQcFinancialPanelProps) {
  const qc = view.qcUnitSummary;
  const leak = bundle.contribution.returnRelatedCostLeakage;

  const finAssump03 = FINANCIAL_ASSUMPTIONS_REGISTRY.find((a) => a.id === 'FIN-ASSUMP-03');
  const finAssump04 = FINANCIAL_ASSUMPTIONS_REGISTRY.find((a) => a.id === 'FIN-ASSUMP-04');

  const directLeakageTotal =
    leak.rtoForwardFreightLost +
    leak.reverseLogistics +
    leak.inventoryWriteDown;

  return (
    <div className="space-y-6">
      {/* Section 7A: End-to-End Return Lifecycle Funnel */}
      <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#94B3DB]/12 bg-[#17243A]/60">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              End-to-End Return Lifecycle Funnel (Customer-Initiated vs. Courier RTO)
            </h3>
            <p className="text-[11px] text-[#8DA0BC]">
              Pickup-pending, in-transit, and awaiting-QC records are tracked transparently as uninspected pipeline items and are NEVER classified as QC failures.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              onNavigateWithContext('operations-reverse-logistics', {
                label: 'Inspect Reverse Pickup, Transit & Warehouse QC Queues',
              })
            }
            className="inline-flex items-center gap-1 rounded-md border border-[#12B8A6]/35 bg-[#12B8A6]/12 px-2.5 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#12B8A6]/20 cursor-pointer"
          >
            Operations &amp; Reverse Logistics
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>

        <div className="p-4 space-y-4">
          <StackedDistributionBar
            totalLabel="Current Pipeline Disposition Across All Return & RTO Lines"
            segments={view.lifecycleStages
              .filter((s) => s.stageKey !== 'initiated' && s.totalCount > 0)
              .map((stage) => ({
                id: stage.stageKey,
                label: stage.label.replace(/^\d+\.\s*/, ''),
                count: stage.totalCount,
                color: STAGE_COLORS[stage.stageKey] ?? '#64748B',
              }))}
            onSelectSegment={(seg) => {
              const stage = view.lifecycleStages.find((s) => s.stageKey === seg.id);
              if (!stage) return;
              onInspectRecords({
                title: `Lifecycle Stage: ${stage.label}`,
                subtitle: `${stage.totalCount} total lines (${stage.customerInitiatedCount} Customer · ${stage.courierRtoCount} RTO)`,
                entityKey: 'returns',
                recordIds: stage.sampleReturnIds,
              });
            }}
          />

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {view.lifecycleStages.map((stage) => (
              <div
                key={stage.stageKey}
                className="rounded-md border border-[#94B3DB]/14 bg-[#0D1627] p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#F1F5F9]">{stage.label}</div>
                    <p className="mt-0.5 text-[11px] leading-snug text-[#8DA0BC]">
                      {stage.description}
                    </p>
                  </div>
                  {stage.isUninspected && (
                    <span className="shrink-0 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-1.5 py-0.5 font-mono text-[10px] text-[#F5B942]">
                      Uninspected
                    </span>
                  )}
                </div>

                <div className="flex items-end justify-between gap-2 pt-2 border-t border-[#94B3DB]/10">
                  <div className="tabular-nums">
                    <span className="font-display text-lg font-semibold text-[#F1F5F9]">
                      {stage.totalCount.toLocaleString('en-IN')}
                    </span>
                    <span className="ml-1.5 font-mono text-[11px] text-[#2DD4BF]">
                      {stage.sharePct !== null ? `${stage.sharePct.toFixed(1)}%` : 'N/A'}
                    </span>
                    <div className="text-[10px] text-[#7E92AF]">
                      Cust: {stage.customerInitiatedCount} · RTO: {stage.courierRtoCount}
                    </div>
                  </div>
                  {stage.sampleReturnIds.length > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        onInspectRecords({
                          title: stage.label,
                          subtitle: `${stage.totalCount} return records (${stage.customerInitiatedCount} Customer · ${stage.courierRtoCount} RTO)`,
                          entityKey: 'returns',
                          recordIds: stage.sampleReturnIds,
                        })
                      }
                      className="rounded border border-[#94B3DB]/22 bg-[#17243A] px-2 py-1 text-[11px] text-[#CBD5E1] hover:border-[#12B8A6]/40 hover:text-[#2DD4BF] cursor-pointer"
                    >
                      Inspect
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Section 7B: Warehouse QC Outcome Analysis (Lines & Units) */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-6">
          <ChartContainer
            state="ready"
            title="Warehouse QC Grading & Disposition (Completed Inspections Only)"
            subtitle={`Denominator strictly equals ${qc.qcCompletedLines} completed QC inspections (${qc.qcCompletedUnits} units). ${qc.uninspectedLines} uninspected lines (${qc.uninspectedUnits} units) are excluded.`}
            metaLabel={`Resellable ${qc.resellableUnitSharePct.formatted} units`}
          >
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-md border border-[#12B8A6]/24 bg-[#0D1627] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono uppercase text-[#2DD4BF]">Grade A · Primary Stock</span>
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-[#F1F5F9] tabular-nums">
                    {qc.gradeA.sharePct !== null ? `${qc.gradeA.sharePct.toFixed(1)}%` : 'N/A'}
                  </div>
                  <div className="text-[11px] text-[#8DA0BC] tabular-nums">
                    {qc.gradeA.lines} lines · {qc.gradeA.units} units · 0% COGS write-down
                  </div>
                </div>

                <div className="rounded-md border border-[#F5B942]/24 bg-[#0D1627] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono uppercase text-[#F5B942]">Grade B · Refurb / Outlet</span>
                    <PackageCheck className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-[#F1F5F9] tabular-nums">
                    {qc.gradeB.sharePct !== null ? `${qc.gradeB.sharePct.toFixed(1)}%` : 'N/A'}
                  </div>
                  <div className="text-[11px] text-[#8DA0BC] tabular-nums">
                    {qc.gradeB.lines} lines · {qc.gradeB.units} units · Write-down{' '}
                    {formatInrCompact(qc.gradeB.writeDownCost)}
                  </div>
                </div>

                <div className="rounded-md border border-[#F87171]/24 bg-[#0D1627] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono uppercase text-[#FCA5A5]">Non-Resellable · Write-Off</span>
                    <ShieldAlert className="h-3.5 w-3.5 text-[#FCA5A5]" aria-hidden="true" />
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-[#F1F5F9] tabular-nums">
                    {qc.nonResellable.sharePct !== null
                      ? `${qc.nonResellable.sharePct.toFixed(1)}%`
                      : 'N/A'}
                  </div>
                  <div className="text-[11px] text-[#8DA0BC] tabular-nums">
                    {qc.nonResellable.lines} lines · {qc.nonResellable.units} units · Write-down{' '}
                    {formatInrCompact(qc.nonResellable.writeDownCost)}
                  </div>
                </div>

                <div className="rounded-md border border-[#7C6CF2]/24 bg-[#0D1627] p-3">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-mono uppercase text-[#A599FF]">Damaged in Transit</span>
                    <Info className="h-3.5 w-3.5 text-[#A599FF]" aria-hidden="true" />
                  </div>
                  <div className="mt-1 font-display text-xl font-semibold text-[#F1F5F9] tabular-nums">
                    {qc.damagedInTransit.lines.toLocaleString('en-IN')} lines
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-[#8DA0BC] tabular-nums">
                    <span>
                      {qc.damagedInTransit.units} units (
                      {qc.damagedInTransit.shareOfCompletedPct !== null
                        ? `${qc.damagedInTransit.shareOfCompletedPct.toFixed(1)}%`
                        : 'N/A'}{' '}
                      of QC&apos;d)
                    </span>
                    {qc.damagedInTransit.sampleReturnIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          onInspectRecords({
                            title: 'Transit & Packaging Damaged Returns',
                            subtitle: `${qc.damagedInTransit.lines} lines (${qc.damagedInTransit.units} units)`,
                            entityKey: 'returns',
                            recordIds: qc.damagedInTransit.sampleReturnIds,
                          })
                        }
                        className="text-[#2DD4BF] hover:underline cursor-pointer"
                      >
                        Inspect
                      </button>
                    )}
                  </div>
                </div>
              </div>

              <div className="rounded-md border border-[#94B3DB]/12 bg-[#0D1627] px-3.5 py-2.5 text-[11px] text-[#8DA0BC]">
                Total Returned Units in Window:{' '}
                <strong className="text-[#F1F5F9] tabular-nums">
                  {qc.totalReturnedUnits.toLocaleString('en-IN')}
                </strong>{' '}
                ({qc.customerReturnedUnits} Customer + {qc.rtoReturnedUnits} RTO) · QC Completed:{' '}
                <strong className="text-[#2DD4BF] tabular-nums">
                  {qc.qcCompletedUnits.toLocaleString('en-IN')} units
                </strong>{' '}
                · Pending/In-Transit:{' '}
                <strong className="text-[#F5B942] tabular-nums">
                  {qc.uninspectedUnits.toLocaleString('en-IN')} units
                </strong>
              </div>
            </div>
          </ChartContainer>
        </div>

        {/* Section 8: Return Cost & Revenue Impact (Zero Double-Counting) */}
        <div className="xl:col-span-6">
          <ChartContainer
            state="ready"
            title="Return Cost & Revenue Impact (Synthetic / Modelled — Zero Double-Counting)"
            subtitle="Separates cash refunds (revenue reduction), direct return/RTO cost leakage, and non-additive memo balances. Not audited statutory accounting data."
            metaLabel="FIN-ASSUMP-03 · FIN-ASSUMP-04"
          >
            <div className="space-y-3">
              {/* Revenue Reduction */}
              <div className="rounded-md border border-[#F87171]/22 bg-[#0D1627] p-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#F1F5F9]">
                      A. Customer Cash Refund Outflow (Revenue Reduction)
                    </div>
                    <div className="text-[11px] text-[#8DA0BC]">
                      Deducted from Delivered Net Order Revenue to arrive at Retained Revenue. Unpaid COD RTO = ₹0 refund.
                    </div>
                  </div>
                  <div className="text-right font-mono text-sm font-semibold text-[#FCA5A5] tabular-nums shrink-0">
                    {formatInrExact(leak.refunds)}
                  </div>
                </div>
              </div>

              {/* Direct Cost Leakage */}
              <div className="rounded-md border border-[#F5B942]/24 bg-[#0D1627] p-3 space-y-2">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#94B3DB]/10">
                  <div className="text-xs font-semibold text-[#F1F5F9]">
                    B. Direct Return &amp; RTO Cost Leakage (Margin Expense)
                  </div>
                  <div className="font-mono text-sm font-semibold text-[#F5B942] tabular-nums">
                    {formatInrExact(directLeakageTotal)}
                  </div>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1]">
                    1. Lost Forward Freight on COD RTO{' '}
                    <span className="font-mono text-[10px] text-[#7E92AF]">(FIN-ASSUMP-04)</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#E2E8F0]">
                    {formatInrExact(leak.rtoForwardFreightLost)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1]">
                    2. Reverse Logistics (Pickup {formatInrCompact(bundle.returns.reversePickupCost)} + Transit {formatInrCompact(bundle.returns.reverseShippingCost)} + QC {formatInrCompact(bundle.returns.returnProcessingCost)})
                  </span>
                  <span className="font-mono tabular-nums text-[#E2E8F0]">
                    {formatInrExact(leak.reverseLogistics)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1]">
                    3. Returned Inventory Write-Down{' '}
                    <span className="font-mono text-[10px] text-[#7E92AF]">(FIN-ASSUMP-03)</span>
                  </span>
                  <span className="font-mono tabular-nums text-[#E2E8F0]">
                    {formatInrExact(leak.inventoryWriteDown)}
                  </span>
                </div>
              </div>

              {/* Non-Additive Memo Balances */}
              <div className="rounded-md border border-[#12B8A6]/24 bg-[#0D1627] p-3 space-y-1.5">
                <div className="font-mono text-[10px] uppercase tracking-wider text-[#2DD4BF]">
                  C. Memo Balances Only (Never Double-Counted Into Cost Leakage)
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1]">
                    Estimated QC Resale Recovery Value (Memo)
                  </span>
                  <span className="font-mono tabular-nums text-[#2DD4BF]">
                    {formatInrExact(qc.estimatedResaleValueMemo)}
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[#CBD5E1]">
                    Blocked Inventory Capital at COGS (In-Transit / Pending QC Memo)
                  </span>
                  <span className="font-mono tabular-nums text-[#A599FF]">
                    {formatInrExact(qc.blockedInventoryCapitalMemo)}
                  </span>
                </div>
              </div>

              {/* Assumptions Governance Footer */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-[#7E92AF]">
                <span>
                  {finAssump03?.id}: {finAssump03?.value} · {finAssump04?.id}: {finAssump04?.value}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onNavigateWithContext('settings-governance', {
                      label: 'Review FIN-ASSUMP-03 & FIN-ASSUMP-04 Governance Registry',
                    })
                  }
                  className="inline-flex items-center gap-1 font-medium text-[#2DD4BF] hover:underline cursor-pointer"
                >
                  Open Assumptions Registry
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </div>
          </ChartContainer>
        </div>
      </div>
    </div>
  );
}
