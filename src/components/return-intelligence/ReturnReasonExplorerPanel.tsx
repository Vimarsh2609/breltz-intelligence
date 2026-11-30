import React from 'react';
import { Filter, ShieldAlert } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  type AnalyticsBundle,
  type ReasonExplorerRow,
  type ReturnIntelligenceView,
} from '../../analytics';
import type { EntityKey, ReturnReasonCategory } from '../../data';
import { HorizontalComparisonChart } from '../charts/AnalyticsCharts';
import { ChartContainer } from '../ui/ChartContainer';

interface ReturnReasonExplorerPanelProps {
  bundle: AnalyticsBundle;
  view: ReturnIntelligenceView;
  activeReasonFilter: string;
  onFilterByReason: (reason: ReturnReasonCategory) => void;
  onInspectRecords: (opts: {
    title: string;
    subtitle: string;
    entityKey: EntityKey;
    recordIds: string[];
  }) => void;
}

function ReasonAssociationTable({
  rows,
  title,
  accentClass,
  activeReasonFilter,
  onFilterByReason,
  onInspectRecords,
}: {
  rows: ReasonExplorerRow[];
  title: string;
  accentClass: string;
  activeReasonFilter: string;
  onFilterByReason: (reason: ReturnReasonCategory) => void;
  onInspectRecords: ReturnReasonExplorerPanelProps['onInspectRecords'];
}) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-5 text-xs text-[#8DA0BC]">
        No {title.toLowerCase()} matched the active filters.
      </div>
    );
  }

  return (
    <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#94B3DB]/12 bg-[#17243A]/60">
        <span className={`font-mono text-[11px] uppercase tracking-wider ${accentClass}`}>
          {title} — Product, Colour &amp; Channel Associations
        </span>
        <span className="font-mono text-[11px] text-[#8DA0BC]">
          Denominator: {rows[0]?.denominatorCount.toLocaleString('en-IN') ?? 0} {rows[0]?.denominatorLabel ?? 'lines'}
        </span>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-left text-xs border-collapse">
          <thead>
            <tr className="border-b border-[#94B3DB]/12 text-[11px] text-[#8DA0BC]">
              <th className="py-2.5 px-4 font-medium">Return Reason</th>
              <th className="py-2.5 px-3 font-medium text-right">Lines / Orders / Units</th>
              <th className="py-2.5 px-3 font-medium text-right">Share %</th>
              <th className="py-2.5 px-3 font-medium text-right">Refunds / Rev. Cost</th>
              <th className="py-2.5 px-3 font-medium">Top Product &amp; Colour</th>
              <th className="py-2.5 px-3 font-medium">Top Channel</th>
              <th className="py-2.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#94B3DB]/10">
            {rows.map((row) => {
              const isSelected = activeReasonFilter === row.reason;
              return (
                <tr
                  key={`${row.returnType}-${row.reason}`}
                  className={`transition-colors ${
                    isSelected ? 'bg-[#12B8A6]/10' : 'hover:bg-[#17243A]/60'
                  }`}
                >
                  <td className="py-2.5 px-4 font-medium text-[#F1F5F9]">{row.reason}</td>
                  <td className="py-2.5 px-3 text-right tabular-nums text-[#CBD5E1]">
                    {row.lineCount}L · {row.distinctOrders}O · {row.units}U
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#2DD4BF]">
                    {row.sharePct !== null ? `${row.sharePct.toFixed(1)}%` : 'N/A'}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular-nums">
                    <div className="text-[#FCA5A5]">{formatInrCompact(row.refundValue)}</div>
                    <div className="text-[10px] text-[#7E92AF]">
                      Rev {formatInrCompact(row.reverseLogisticsCost)}
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="text-[#E2E8F0]">
                      {row.topProduct}{' '}
                      <span className="text-[#7E92AF]">({row.topProductCount})</span>
                    </div>
                    <div className="text-[11px] text-[#8DA0BC]">
                      {row.topColour} ({row.topColourCount})
                    </div>
                  </td>
                  <td className="py-2.5 px-3 text-[#CBD5E1]">
                    {row.topChannel}{' '}
                    <span className="text-[#7E92AF]">({row.topChannelCount})</span>
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1.5">
                      {row.reason !== 'Unclassified' && (
                        <button
                          type="button"
                          onClick={() => onFilterByReason(row.reason as ReturnReasonCategory)}
                          className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2 py-1 text-[11px] text-[#CBD5E1] hover:border-[#12B8A6]/40 hover:text-[#2DD4BF] cursor-pointer"
                        >
                          <Filter className="h-3 w-3" aria-hidden="true" />
                          Filter
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          onInspectRecords({
                            title: `${row.returnType}: ${row.reason}`,
                            subtitle: `${row.lineCount} lines · ${row.distinctOrders} orders · ${formatInrExact(row.refundValue)} refunded`,
                            entityKey: 'returns',
                            recordIds: row.sampleReturnIds,
                          })
                        }
                        className="rounded border border-[#12B8A6]/30 bg-[#12B8A6]/12 px-2 py-1 text-[11px] font-medium text-[#2DD4BF] hover:bg-[#12B8A6]/22 cursor-pointer"
                      >
                        Records
                      </button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function ReturnReasonExplorerPanel({
  bundle,
  view,
  activeReasonFilter,
  onFilterByReason,
  onInspectRecords,
}: ReturnReasonExplorerPanelProps) {
  const custSummary = view.customerReasonSummary;
  const rtoSummary = view.rtoReasonSummary;

  return (
    <div className="space-y-6">
      {/* Strict Separation Guardrail + Exact Unrounded Total */}
      <div className="space-y-1.5 rounded-lg border border-[#12B8A6]/24 bg-[#111B2E] px-4 py-3 text-xs">
        <div className="flex items-start gap-2 text-[#CBD5E1]">
          <ShieldAlert className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            <strong className="text-[#F1F5F9]">Strict Denominator Separation:</strong> Customer-Initiated Return Reasons reconcile to{' '}
            <span className="font-mono text-[#2DD4BF]">
              {custSummary.exactTotalPct !== null ? `${custSummary.exactTotalPct.toFixed(1)}%` : '0.0%'}
            </span>{' '}
            exact unrounded total across Customer-Initiated lines only ({bundle.returns.customerReturnLineCount} lines; {custSummary.unclassifiedLines} unclassified). COD RTO Reasons are isolated on their own{' '}
            <span className="font-mono text-[#F5B942]">
              {rtoSummary.exactTotalPct !== null ? `${rtoSummary.exactTotalPct.toFixed(1)}%` : '0.0%'}
            </span>{' '}
            RTO denominator ({bundle.returns.rtoLineCount} lines).
          </span>
        </div>
        {(custSummary.roundingNote || rtoSummary.roundingNote) && (
          <div className="pl-6 text-[11px] text-[#8DA0BC]">
            {custSummary.roundingNote && <div>Rounding note: {custSummary.roundingNote}</div>}
            {rtoSummary.roundingNote && <div>Rounding note: {rtoSummary.roundingNote}</div>}
          </div>
        )}
      </div>

      {/* Charts side-by-side */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ChartContainer
            state="ready"
            title="Customer-Initiated Return Reasons (100% Customer Return Denominator)"
            subtitle="Click any bar to inspect underlying Customer-Initiated return records. Courier RTO records are never mixed into this chart."
            metaLabel={`${bundle.returns.customerReturnLineCount} cust. lines`}
          >
            <HorizontalComparisonChart
              items={view.customerReasons.map((r) => ({
                id: r.reason,
                label: r.reason,
                sublabel: `${r.lineCount}/${r.denominatorCount} lines · ${r.distinctOrders} orders · ${r.units} units · Top: ${r.topProduct} (${r.topColour})`,
                value: r.sharePct,
                formattedValue: r.sharePct === null ? 'N/A' : `${r.sharePct.toFixed(1)}%`,
                secondaryValue: formatInrCompact(r.refundValue),
                tone:
                  r.reason === 'Laptop Fit Issue' || r.reason === 'Colour Mismatch'
                    ? 'crimson'
                    : 'indigo',
              }))}
              onSelectItem={(item) => {
                const found = view.customerReasons.find((r) => r.reason === item.id);
                if (!found) return;
                onInspectRecords({
                  title: `Customer Return Reason: ${found.reason}`,
                  subtitle: `${found.lineCount} lines · ${found.distinctOrders} orders · ${formatInrExact(found.refundValue)} refunded`,
                  entityKey: 'returns',
                  recordIds: found.sampleReturnIds,
                });
              }}
            />
          </ChartContainer>
        </div>

        <div className="xl:col-span-5">
          <ChartContainer
            state="ready"
            title="COD RTO Reasons (Separate Courier RTO Denominator)"
            subtitle="Undelivered COD shipments returned prior to handover. Tracked strictly separately from post-delivery customer returns."
            metaLabel={`${bundle.returns.rtoLineCount} RTO lines`}
          >
            <HorizontalComparisonChart
              items={view.rtoReasons.map((r) => ({
                id: r.reason,
                label: r.reason,
                sublabel: `${r.lineCount}/${r.denominatorCount} RTO lines · ${r.distinctOrders} orders · Top channel: ${r.topChannel}`,
                value: r.sharePct,
                formattedValue: r.sharePct === null ? 'N/A' : `${r.sharePct.toFixed(1)}%`,
                secondaryValue: `Rev ${formatInrCompact(r.reverseLogisticsCost)}`,
                tone: 'amber',
              }))}
              onSelectItem={(item) => {
                const found = view.rtoReasons.find((r) => r.reason === item.id);
                if (!found) return;
                onInspectRecords({
                  title: `Courier RTO Reason: ${found.reason}`,
                  subtitle: `${found.lineCount} RTO lines · ${found.distinctOrders} orders · ₹0 cash refund (unpaid COD)`,
                  entityKey: 'returns',
                  recordIds: found.sampleReturnIds,
                });
              }}
            />
          </ChartContainer>
        </div>
      </div>

      {/* Association Tables */}
      <ReasonAssociationTable
        rows={view.customerReasons}
        title="Customer-Initiated Return Reasons"
        accentClass="text-[#FCA5A5]"
        activeReasonFilter={activeReasonFilter}
        onFilterByReason={onFilterByReason}
        onInspectRecords={onInspectRecords}
      />

      <ReasonAssociationTable
        rows={view.rtoReasons}
        title="Courier COD RTO Reasons (Operational)"
        accentClass="text-[#F5B942]"
        activeReasonFilter={activeReasonFilter}
        onFilterByReason={onFilterByReason}
        onInspectRecords={onInspectRecords}
      />
    </div>
  );
}
