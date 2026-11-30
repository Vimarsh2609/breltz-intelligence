import React from 'react';
import { AlertTriangle, ShieldCheck } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  type AttributionClassificationDetailRow,
  type MarketingProfitabilityView,
} from '../../analytics';
import type { AttributionClassification, EntityKey } from '../../data';
import { StackedDistributionBar } from '../charts/AnalyticsCharts';
import { ChartContainer } from '../ui/ChartContainer';

interface AttributionIntelligencePanelProps {
  view: MarketingProfitabilityView;
  activeClassificationFilter: string;
  onFilterClassification: (cls: string) => void;
  onInspectRecords: (opts: {
    title: string;
    subtitle: string;
    entityKey: EntityKey;
    recordIds: string[];
  }) => void;
}

const ATTRIBUTION_COLORS: Record<AttributionClassification, string> = {
  'Paid Attributed': '#12B8A6',
  'Assisted Paid': '#2DD4BF',
  'Partial UTM': '#38BDF8',
  'Marketplace-Originated': '#7C6CF2',
  Organic: '#6366F1',
  Direct: '#94A3B8',
  Corporate: '#64748B',
  'Missing UTM': '#F5B942',
  'Unknown / Unresolved': '#F87171',
};

export function AttributionIntelligencePanel({
  view,
  activeClassificationFilter,
  onFilterClassification,
  onInspectRecords,
}: AttributionIntelligencePanelProps) {
  const { classifications, coverageGovernance, qualityOverTime } = view.attribution;

  return (
    <div className="space-y-6">
      {/* Dual Coverage Governance Banner: Discovery ~40% vs. Prototype Observed */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#0E1626] p-4 space-y-3">
        <div className="flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-[#F1F5F9]">
              Attribution Coverage Governance: Transcript Baseline vs. Synthetic Prototype
            </h2>
            <p className="text-xs text-[#CBD5E1] leading-relaxed">
              {coverageGovernance.comparabilityWarning}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 pt-3 border-t border-[#1E2E4A] md:grid-cols-4 text-xs">
          <div>
            <div className="text-[#7E92AF] text-[11px]">Discovery Baseline (Transcript-Reported)</div>
            <div className="font-mono text-lg font-semibold text-[#93C5FD] tabular-nums mt-0.5">
              ~{coverageGovernance.discoveryBaselinePct}%
            </div>
            <div className="text-[11px] text-[#8DA0BC] mt-0.5">
              Shopify UTM / source coverage reported during discovery call
            </div>
          </div>

          <div>
            <div className="text-[#7E92AF] text-[11px]">Prototype Observed — Known Source</div>
            <div className="font-mono text-lg font-semibold text-[#2DD4BF] tabular-nums mt-0.5">
              {coverageGovernance.prototypeOverallCoverage.formatted}
            </div>
            <div className="font-mono text-[11px] text-[#8DA0BC] tabular-nums mt-0.5">
              {coverageGovernance.prototypeOverallCoverage.numerator.toLocaleString('en-IN')} /{' '}
              {coverageGovernance.prototypeOverallCoverage.denominator.toLocaleString('en-IN')} orders (7 non-gap states)
            </div>
          </div>

          <div>
            <div className="text-[#7E92AF] text-[11px]">Prototype Observed — Paid UTM States</div>
            <div className="font-mono text-lg font-semibold text-[#F1F5F9] tabular-nums mt-0.5">
              {coverageGovernance.prototypePaidUtmCoverage.formatted}
            </div>
            <div className="font-mono text-[11px] text-[#8DA0BC] tabular-nums mt-0.5">
              {coverageGovernance.prototypePaidUtmCoverage.numerator.toLocaleString('en-IN')} /{' '}
              {coverageGovernance.prototypePaidUtmCoverage.denominator.toLocaleString('en-IN')} Paid + Assisted + Partial
            </div>
          </div>

          <div>
            <div className="text-[#7E92AF] text-[11px]">Explicit Tracking Gaps (Never Organic)</div>
            <div className="font-mono text-lg font-semibold text-[#F5B942] tabular-nums mt-0.5">
              {(
                coverageGovernance.missingUtmOrders +
                coverageGovernance.partialUtmOrders +
                coverageGovernance.unresolvedOrders
              ).toLocaleString('en-IN')}
            </div>
            <div className="font-mono text-[11px] text-[#8DA0BC] tabular-nums mt-0.5">
              {coverageGovernance.missingUtmOrders} Missing · {coverageGovernance.partialUtmOrders} Partial ·{' '}
              {coverageGovernance.unresolvedOrders} Unresolved
            </div>
          </div>
        </div>
      </div>

      {/* Interactive 9-State Attribution Flow / Distribution Bar */}
      <ChartContainer
        state="ready"
        title="9-State Attribution Classification Explorer"
        subtitle="Click any segment below or in the table to open matching underlying orders and inspect their related return records. Missing UTM and Unknown / Unresolved are never folded into Organic."
        metaLabel={`${coverageGovernance.totalOrders.toLocaleString('en-IN')} total orders`}
      >
        <StackedDistributionBar
          totalLabel="All orders in active window (100%)"
          segments={classifications.map((c) => ({
            id: c.classification,
            label: c.classification,
            count: c.orders,
            color: ATTRIBUTION_COLORS[c.classification] ?? '#64748B',
            note: `Retained ${formatInrCompact(c.retainedRevenue)} · Ret ${c.customerReturnRate.formatted}`,
          }))}
          onSelectSegment={(seg) => {
            const found = classifications.find((c) => c.classification === seg.id);
            if (!found || found.orders === 0) return;
            onInspectRecords({
              title: `Attribution Classification: ${found.classification}`,
              subtitle: `${found.orders.toLocaleString('en-IN')} orders · Retained ${formatInrExact(found.retainedRevenue)} · ${found.returnRecordCount} linked return/RTO records`,
              entityKey: 'orders',
              recordIds: found.sampleOrderIds,
            });
          }}
        />
      </ChartContainer>

      {/* Complete 9-State Attribution Table with Orders, Retained Revenue, Customer Return Rate & COD RTO Rate */}
      <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] overflow-hidden">
        <div className="border-b border-[#1E2E4A] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9]">
              Attribution Classification Breakdown (Orders, Revenue, Customer Returns &amp; COD RTO)
            </h3>
            <p className="text-xs text-[#8DA0BC]">
              Customer-Initiated Return Rate (delivered orders denominator) and COD RTO Rate (dispatched COD denominator) stay strictly separated per classification.
            </p>
          </div>
          {activeClassificationFilter !== 'all' && (
            <button
              type="button"
              onClick={() => onFilterClassification('all')}
              className="text-xs font-medium text-[#2DD4BF] hover:underline whitespace-nowrap shrink-0"
            >
              Clear Filter ({activeClassificationFilter})
            </button>
          )}
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-[#1E2E4A] text-[11px] text-[#7E92AF]">
                <th className="py-2.5 px-4 font-medium">Classification</th>
                <th className="py-2.5 px-3 font-medium text-right">Orders &amp; Share</th>
                <th className="py-2.5 px-3 font-medium text-right">Gross Rev</th>
                <th className="py-2.5 px-3 font-medium text-right">Retained Rev</th>
                <th className="py-2.5 px-3 font-medium text-right">Cust. Return Rate</th>
                <th className="py-2.5 px-3 font-medium text-right">COD RTO Rate</th>
                <th className="py-2.5 px-4 font-medium text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1E2E4A]/70">
              {classifications.map((row: AttributionClassificationDetailRow) => {
                const isGap = row.trackingCategory === 'Tracking Gap';
                const isActive = activeClassificationFilter === row.classification;
                return (
                  <tr
                    key={row.classification}
                    className={`transition-colors ${
                      isActive ? 'bg-[#12B8A6]/10' : 'hover:bg-[#111B2E]/60'
                    }`}
                  >
                    <td className="py-2.5 px-4 align-top">
                      <div className="flex items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 rounded-sm shrink-0"
                          style={{ backgroundColor: ATTRIBUTION_COLORS[row.classification] }}
                          aria-hidden="true"
                        />
                        <span className={`font-medium ${isGap ? 'text-[#F5B942]' : 'text-[#F1F5F9]'}`}>
                          {row.classification}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#7E92AF] mt-0.5 pl-4">
                        {row.trackingCategory} · {row.returnRecordCount} return/RTO lines
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="text-[#F1F5F9]">{row.orders.toLocaleString('en-IN')}</div>
                      <div className="text-[11px] text-[#7E92AF]">
                        {row.orderSharePct !== null ? `${row.orderSharePct.toFixed(1)}%` : 'N/A'}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums text-[#CBD5E1] whitespace-nowrap">
                      {formatInrCompact(row.grossRevenue)}
                    </td>
                    <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="text-[#2DD4BF] font-medium">
                        {formatInrCompact(row.retainedRevenue)}
                      </div>
                      <div className="text-[11px] text-[#7E92AF]">
                        Ref −{formatInrCompact(row.refunds)}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div
                        className={
                          (row.customerReturnRate.value ?? 0) >= 24
                            ? 'text-[#FCA5A5] font-medium'
                            : 'text-[#CBD5E1]'
                        }
                      >
                        {row.customerReturnRate.formatted}
                      </div>
                      <div className="text-[11px] text-[#7E92AF]">
                        {row.customerReturnedOrders}/{row.eligibleDeliveredOrders} deliv.
                      </div>
                    </td>
                    <td className="py-2.5 px-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                      <div className="text-[#F5B942]">{row.rtoRate.formatted}</div>
                      <div className="text-[11px] text-[#7E92AF]">
                        {row.rtoOrders}/{row.dispatchedCodOrders} COD
                      </div>
                    </td>
                    <td className="py-2.5 px-4 align-top text-right whitespace-nowrap">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onFilterClassification(isActive ? 'all' : row.classification)
                          }
                          className="text-[11px] font-medium text-[#93C5FD] hover:text-[#F1F5F9]"
                        >
                          {isActive ? 'Unfilter' : 'Filter'}
                        </button>
                        <button
                          type="button"
                          disabled={row.sampleOrderIds.length === 0}
                          onClick={() =>
                            onInspectRecords({
                              title: `${row.classification} — Orders`,
                              subtitle: `${row.orders} orders in active window`,
                              entityKey: 'orders',
                              recordIds: row.sampleOrderIds,
                            })
                          }
                          className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1] hover:border-[#2DD4BF]/50 disabled:opacity-40"
                        >
                          Orders
                        </button>
                        <button
                          type="button"
                          disabled={row.sampleReturnIds.length === 0}
                          onClick={() =>
                            onInspectRecords({
                              title: `${row.classification} — Linked Returns & RTO`,
                              subtitle: `${row.returnRecordCount} return/RTO lines linked to ${row.classification} orders`,
                              entityKey: 'returns',
                              recordIds: row.sampleReturnIds,
                            })
                          }
                          className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2 py-0.5 font-mono text-[11px] text-[#2DD4BF] hover:border-[#2DD4BF]/50 disabled:opacity-40"
                        >
                          Returns ({row.returnRecordCount})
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

      {/* Attribution Quality Over Time */}
      <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] overflow-hidden">
        <div className="border-b border-[#1E2E4A] px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-[#F1F5F9] flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>Attribution Quality Over Time</span>
            </h3>
            <p className="text-xs text-[#8DA0BC]">
              Monitors Known-Source Coverage %, Paid UTM %, Partial UTM %, Missing UTM %, and Unresolved % across the active reporting window.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#7E92AF]">
            {qualityOverTime.length} time buckets
          </span>
        </div>

        {qualityOverTime.length === 0 ? (
          <div className="px-4 py-8 text-center text-xs text-[#8DA0BC]">
            No orders in active window to plot attribution quality over time.
          </div>
        ) : (
          <div className="p-4 space-y-4">
            <div className="space-y-2.5">
              {qualityOverTime.map((pt) => {
                const knownW = pt.knownSourcePct ?? 0;
                const missingW = pt.missingUtmPct ?? 0;
                const unresW = pt.unresolvedPct ?? 0;
                return (
                  <div key={pt.bucketKey} className="grid grid-cols-12 items-center gap-3 text-xs">
                    <div className="col-span-2 font-mono text-[11px] text-[#CBD5E1] whitespace-nowrap">
                      {pt.label}
                      <span className="text-[#64748B] ml-1.5">({pt.totalOrders})</span>
                    </div>
                    <div className="col-span-6">
                      <div className="h-2.5 w-full rounded bg-[#162238] overflow-hidden flex">
                        <div
                          style={{ width: `${knownW}%` }}
                          className="bg-[#12B8A6] h-full"
                          title={`Known source: ${knownW}%`}
                        />
                        <div
                          style={{ width: `${missingW}%` }}
                          className="bg-[#F5B942] h-full"
                          title={`Missing UTM: ${missingW}%`}
                        />
                        <div
                          style={{ width: `${unresW}%` }}
                          className="bg-[#F87171] h-full"
                          title={`Unresolved: ${unresW}%`}
                        />
                      </div>
                    </div>
                    <div className="col-span-4 text-right font-mono text-[11px] tabular-nums whitespace-nowrap">
                      <span className="text-[#2DD4BF]">{pt.knownSourcePct?.toFixed(1) ?? 'N/A'}% known</span>
                      <span className="text-[#475569]"> · </span>
                      <span className="text-[#38BDF8]">{pt.partialUtmOrders} partial</span>
                      <span className="text-[#475569]"> · </span>
                      <span className="text-[#F5B942]">{pt.missingUtmOrders} miss</span>
                      <span className="text-[#475569]"> · </span>
                      <span className="text-[#FCA5A5]">{pt.unresolvedOrders} unres</span>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="flex flex-wrap items-center gap-4 pt-2 border-t border-[#1E2E4A] text-[11px] text-[#8DA0BC]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#12B8A6]" /> Known Source (incl. Partial UTM)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#F5B942]" /> Missing UTM
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-sm bg-[#F87171]" /> Unknown / Unresolved
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
