import React, { useMemo } from 'react';
import { ArrowUpRight, BookOpen, IndianRupee, Scale, ShieldCheck } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  type OperationsCostComponentRow,
  type OperationsHandoffLink,
  type OperationsIntelligenceView,
} from '../../analytics';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { KpiCard } from '../ui/KpiCard';

interface CostFinancialImpactPanelProps {
  view: OperationsIntelligenceView;
  onCrossModuleHandoff: (link: OperationsHandoffLink) => void;
}

interface CostTableRow extends Record<string, unknown> {
  id: string;
  component: string;
  amount: number;
  customerReturnAmount: number;
  codRtoAmount: number;
  assumptionId: string;
  provenanceClass: OperationsCostComponentRow['provenanceClass'];
  accountingRole: OperationsCostComponentRow['accountingRole'];
  formulaNote: string;
}

export function CostFinancialImpactPanel({
  view,
  onCrossModuleHandoff,
}: CostFinancialImpactPanelProps) {
  const fin = view.financialImpact;

  const costRows = useMemo<CostTableRow[]>(
    () => fin.costComponents.map((c) => ({ ...c })),
    [fin.costComponents]
  );

  const costColumns = useMemo<DataTableColumn<CostTableRow>[]>(
    () => [
      {
        key: 'component',
        label: 'Operational Cost / Financial Component',
        render: (_v, row) => (
          <div className="min-w-[205px] max-w-sm whitespace-normal">
            <div className="font-medium text-[#F1F5F9]">{row.component}</div>
            <div className="text-[11px] text-[#8DA0BC] mt-0.5">{row.formulaNote}</div>
          </div>
        ),
      },
      {
        key: 'provenanceClass',
        label: 'Provenance & Role',
        render: (_v, row) => (
          <div className="min-w-[155px]">
            <div
              className={
                row.provenanceClass === 'Synthetic Record Value'
                  ? 'font-mono text-[11px] text-[#2DD4BF]'
                  : row.provenanceClass === 'Documented FIN-ASSUMP'
                    ? 'font-mono text-[11px] text-[#A5B4FC]'
                    : row.provenanceClass === 'Memo Only (Zero Double Count)'
                      ? 'font-mono text-[11px] text-[#F5B942]'
                      : 'font-mono text-[11px] italic text-[#94A3B8]'
              }
            >
              {row.provenanceClass}
            </div>
            <div className="text-[10.5px] text-[#7E92AF]">
              {row.accountingRole} · {row.assumptionId}
            </div>
          </div>
        ),
      },
      {
        key: 'customerReturnAmount',
        label: 'Customer Return',
        align: 'right',
        render: (v) => (
          <span className="font-mono text-xs text-[#CBD5E1] tabular-nums">
            {formatInrExact(Number(v))}
          </span>
        ),
      },
      {
        key: 'codRtoAmount',
        label: 'Courier COD RTO',
        align: 'right',
        render: (v) => (
          <span className="font-mono text-xs text-[#F5B942] tabular-nums">
            {formatInrExact(Number(v))}
          </span>
        ),
      },
      {
        key: 'amount',
        label: 'Active Window Total',
        align: 'right',
        render: (_v, row) => (
          <span
            className={`font-mono text-xs font-semibold tabular-nums ${
              row.provenanceClass === 'Not Modelled / Excluded'
                ? 'text-[#7E92AF] italic'
                : row.provenanceClass === 'Memo Only (Zero Double Count)'
                  ? 'text-[#5EEAD4]'
                  : 'text-[#F1F5F9]'
            }`}
          >
            {row.provenanceClass === 'Not Modelled / Excluded'
              ? 'Excluded (₹0)'
              : formatInrExact(row.amount)}
          </span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Zero Double Counting Accounting Guarantee */}
      <div className="rounded-lg border border-[#12B8A6]/30 bg-[#111B2E] p-4 flex items-start gap-3 text-xs">
        <Scale className="h-5 w-5 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1">
          <div className="font-semibold text-[#F1F5F9]">
            FIN-ASSUMP Reconciled Operations Financial Ledger (Zero Double Counting)
          </div>
          <p className="text-[#CBD5E1] leading-relaxed">{fin.zeroDoubleCountNote}</p>
        </div>
      </div>

      {/* 6 Headline Financial Exposure KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard
          state="ready"
          label="Total Reverse Logistics Cost"
          value={formatInrCompact(fin.totalReverseLogisticsCost)}
          unitHint="Synthetic P&L"
          comparisonHint={`Pickup ${formatInrCompact(fin.reversePickupCost)} + Transit ${formatInrCompact(fin.reverseTransitCost)}`}
          footnote={`Warehouse QC & processing: ${formatInrCompact(fin.qcProcessingCost)}`}
          tone="crimson"
          iconName="IndianRupee"
        />
        <KpiCard
          state="ready"
          label="Returned Inventory Write-Down"
          value={formatInrCompact(fin.totalReturnedInventoryWriteDown)}
          unitHint="FIN-ASSUMP-03"
          comparisonHint={`Grade B (40%): ${formatInrCompact(fin.gradeBImpairmentCost)} · NR (100%): ${formatInrCompact(fin.nonResellableWriteDownCost)}`}
          footnote="Grade A = 0% write-off; uninspected = 0% until QC completes"
          tone="amber"
          iconName="ShieldAlert"
        />
        <KpiCard
          state="ready"
          label="Customer Refund Outflow"
          value={formatInrCompact(fin.customerRefundOutflow)}
          unitHint="Cust Returns Only"
          comparisonHint={`COD RTO Forward Freight Lost: ${formatInrCompact(fin.rtoForwardFreightLost)}`}
          footnote="Reduces Delivered Revenue → Retained Revenue (never double-counted)"
          tone="crimson"
          iconName="RotateCcw"
        />
        <KpiCard
          state="ready"
          label="Estimated Resale Recovery (Memo)"
          value={formatInrCompact(fin.memoResaleRecoveryValue)}
          unitHint="Memo Only"
          comparisonHint="Sum of QcInspection.recoveryValue"
          footnote="Strictly memo — NEVER subtracted from COGS write-down"
          tone="teal"
          iconName="CheckCircle2"
        />
        <KpiCard
          state="ready"
          label="Blocked Inventory Exposure (Memo)"
          value={formatInrCompact(fin.blockedInventoryCapitalAtCogs)}
          unitHint="Working Capital"
          comparisonHint="Uninspected units valued at historical OrderLineItem.unitCogs"
          footnote="Balance-sheet capital tie-up — not a P&L expense"
          tone="indigo"
          iconName="Database"
        />
        <KpiCard
          state="ready"
          label="Modelled Contribution After Marketing"
          value={fin.contributionAfterMarketingFormatted}
          unitHint={fin.contributionMarginPctFormatted}
          comparisonHint="Reconciled 1:1 to Central Contribution Bridge"
          footnote="Excludes marketplace commissions, GST & fixed overhead (FIN-ASSUMP-07)"
          tone="neutral"
          iconName="Target"
        />
      </div>

      {/* Separated Cost Components Table */}
      <DataTable
        state="ready"
        title="Operations Cost & Financial Impact Components (Customer Return vs. COD RTO)"
        description="Every operational cost, revenue deduction, memo line, and excluded scope item is explicitly separated with provenance and FIN-ASSUMP reference."
        columns={costColumns}
        rows={costRows}
        rowKey={(r) => r.id}
        pageSize={12}
        headerActions={
          <button
            type="button"
            onClick={() =>
              onCrossModuleHandoff({
                targetModule: 'settings-governance',
                label: 'Settings & Governance',
                description: 'Open full FIN-ASSUMP registry & sensitivity controls',
                context: {
                  label: 'Operations financial assumptions & zero double-count reconciliation',
                },
              })
            }
            className="inline-flex items-center gap-1 rounded border border-[#2DD4BF]/40 bg-[#12B8A6]/12 px-2.5 py-1 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/22 cursor-pointer"
          >
            <span>Inspect FIN-ASSUMP Registry</span>
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        }
      />

      {/* Central Contribution Margin Bridge (Directly from bundle.contribution) */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <IndianRupee className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
              Central Modelled Contribution-Margin Bridge (Supported Components Only)
            </h3>
          </div>
          <span className="font-mono text-[11px] text-[#8DA0BC]">
            Single source: AnalyticsBundle.contribution (Excl. FIN-ASSUMP-07 items)
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-[#94B3DB]/14 bg-[#111B2E] text-[#8DA0BC]">
                <th className="px-3.5 py-2.5 font-medium">Bridge Step</th>
                <th className="px-3.5 py-2.5 font-medium text-right">Amount (INR)</th>
                <th className="px-3.5 py-2.5 font-medium text-right">% of Retained Rev</th>
                <th className="px-3.5 py-2.5 font-medium">Governance Note</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/10">
              {fin.contributionBridgeSteps.map((step) => (
                <tr
                  key={step.id}
                  className={
                    step.kind === 'total' || step.kind === 'subtotal'
                      ? 'bg-[#111B2E]/90 font-semibold'
                      : 'hover:bg-[#111B2E]/45'
                  }
                >
                  <td className="px-3.5 py-2.5 text-[#F1F5F9] whitespace-nowrap">{step.label}</td>
                  <td
                    className={`px-3.5 py-2.5 text-right font-mono tabular-nums whitespace-nowrap ${
                      step.kind === 'deduction'
                        ? 'text-[#FCA5A5]'
                        : step.kind === 'total'
                          ? 'text-[#2DD4BF]'
                          : 'text-[#F1F5F9]'
                    }`}
                  >
                    {formatInrExact(step.amount)}
                  </td>
                  <td className="px-3.5 py-2.5 text-right font-mono text-[#A8B6CC] tabular-nums whitespace-nowrap">
                    {step.pctOfRetainedRevenue !== null
                      ? `${step.pctOfRetainedRevenue.toFixed(1)}%`
                      : '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#8DA0BC]">{step.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Applicable FIN-ASSUMP Registry Cards */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
          <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
            Documented Financial Assumptions Governing Operations Calculations
          </h3>
        </div>
        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {fin.applicableAssumptions.map((a) => (
            <div
              key={a.id}
              className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-4 space-y-1.5 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono font-semibold text-[#2DD4BF]">{a.id}</span>
                <span className="font-mono text-[10.5px] text-[#F5B942]">
                  {a.classification} · {a.confidenceClassification} confidence
                </span>
              </div>
              <div className="font-semibold text-[#F1F5F9]">{a.name}</div>
              <p className="text-[#A8B6CC] leading-relaxed">{a.description}</p>
              <div className="pt-1 text-[11px] text-[#8DA0BC]">
                <ShieldCheck className="inline h-3 w-3 text-[#2DD4BF] mr-1" aria-hidden="true" />
                {a.impactSummary}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
