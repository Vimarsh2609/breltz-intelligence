import React, { useState } from 'react';
import { AlertTriangle, Compass, Users } from 'lucide-react';
import {
  formatInrCompact,
  type AnalyticsBundle,
  type ReturnIntelligenceView,
} from '../../analytics';
import type { SalesChannel } from '../../data';
import { HorizontalComparisonChart } from '../charts/AnalyticsCharts';
import { ChartContainer } from '../ui/ChartContainer';

type CohortTab = 'lifecycle' | 'segment' | 'geography';

interface ChannelCohortPanelProps {
  bundle: AnalyticsBundle;
  view: ReturnIntelligenceView;
  activeChannelFilter: string;
  onFilterChannel: (channel: SalesChannel) => void;
}

export function ChannelCohortPanel({
  bundle,
  view,
  activeChannelFilter,
  onFilterChannel,
}: ChannelCohortPanelProps) {
  const [cohortTab, setCohortTab] = useState<CohortTab>('lifecycle');

  const lifecycleCohorts = bundle.commerce.newVsRepeatDistribution.filter(
    (c) => c.customerType === 'First-Time' || c.customerType === 'Repeat'
  );

  return (
    <div className="space-y-6">
      {/* Channel Return & COD RTO Comparison */}
      <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#94B3DB]/12 bg-[#17243A]/60">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Channel Return &amp; COD RTO Comparison
            </h3>
            <p className="text-[11px] text-[#8DA0BC]">
              Website, Amazon, Myntra, and Corporate &amp; Pop-Up — Customer-Initiated Returns and COD RTO are strictly separated on distinct denominators.
            </p>
          </div>
          <span className="font-mono text-[11px] text-[#2DD4BF]">
            Click any channel row to filter Return Intelligence
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="border-b border-[#94B3DB]/12 text-[11px] text-[#8DA0BC]">
                <th className="py-2.5 px-4 font-medium">Channel</th>
                <th className="py-2.5 px-3 font-medium text-right">Eligible Delivered</th>
                <th className="py-2.5 px-3 font-medium text-right">Cust. Returned</th>
                <th className="py-2.5 px-3 font-medium text-right">Cust. Return Rate</th>
                <th className="py-2.5 px-3 font-medium text-right">Dispatched COD</th>
                <th className="py-2.5 px-3 font-medium text-right">COD RTO / Rate</th>
                <th className="py-2.5 px-3 font-medium text-right">Refund Value</th>
                <th className="py-2.5 px-4 font-medium text-right">Reverse Logistics</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/10">
              {bundle.channels.map((ch) => {
                const isSelected = activeChannelFilter === ch.channel;
                const retRate = ch.customerReturnRate.value ?? 0;
                return (
                  <tr
                    key={ch.channel}
                    className={`transition-colors ${
                      isSelected ? 'bg-[#12B8A6]/10' : 'hover:bg-[#17243A]/60'
                    }`}
                  >
                    <td className="py-2.5 px-4">
                      <button
                        type="button"
                        onClick={() => onFilterChannel(ch.channel)}
                        className="text-left font-medium text-[#F1F5F9] hover:text-[#2DD4BF] transition-colors cursor-pointer"
                      >
                        {ch.channel}
                      </button>
                      {ch.channel === 'Website' && (
                        <div className="text-[10px] text-[#8DA0BC]">
                          Target goal: &lt;12% within 2 quarters
                        </div>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#CBD5E1]">
                      {ch.eligibleDeliveredOrders.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#CBD5E1]">
                      {ch.customerReturnedOrders.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      <span
                        className={
                          retRate >= 25
                            ? 'font-semibold text-[#FCA5A5]'
                            : retRate >= 18
                              ? 'font-medium text-[#F5B942]'
                              : 'text-[#2DD4BF]'
                        }
                      >
                        {ch.customerReturnRate.formatted}
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#CBD5E1]">
                      {ch.dispatchedCodOrders.toLocaleString('en-IN')}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums">
                      <span className="text-[#F5B942] font-mono">{ch.rtoRate.formatted}</span>
                      <span className="ml-1.5 text-[11px] text-[#7E92AF]">
                        ({ch.rtoOrders}/{ch.dispatchedCodOrders})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular-nums text-[#FCA5A5]">
                      {formatInrCompact(ch.refunds)}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular-nums text-[#F5B942]">
                      {formatInrCompact(ch.reverseLogisticsCost)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Cohort Section */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] px-4 py-3">
          <div className="flex items-start gap-2.5">
            <Users className="h-4 w-4 text-[#A599FF] mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <div className="text-xs font-semibold text-[#F1F5F9]">
                Customer Cohort Return Diagnostics (Observational — Non-Causal)
              </div>
              <p className="text-[11px] text-[#8DA0BC]">
                Differences across First-Time vs. Repeat buyers, segments, or cities show observed correlation and may reflect SKU/channel mix—never assume causation.
              </p>
            </div>
          </div>

          <div
            role="group"
            aria-label="Customer cohort view switcher"
            className="flex items-center gap-1.5"
          >
            {(
              [
                { id: 'lifecycle', label: 'First-Time vs. Repeat' },
                { id: 'segment', label: 'Customer Segments' },
                { id: 'geography', label: 'Top Geographies' },
              ] as { id: CohortTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                aria-pressed={cohortTab === t.id}
                onClick={() => setCohortTab(t.id)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  cohortTab === t.id
                    ? 'bg-[#7C6CF2]/20 text-[#A599FF] border border-[#7C6CF2]/40'
                    : 'bg-[#17243A] text-[#A8B6CC] border border-[#94B3DB]/14 hover:text-[#F1F5F9]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        </div>

        {cohortTab === 'lifecycle' && (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="xl:col-span-7">
              <ChartContainer
                state="ready"
                title="First-Time vs. Repeat Customer Return Rate"
                subtitle="Customer lifecycle derived strictly from eligible non-cancelled, non-RTO purchase history (Stage 2.1 audit rule)."
                metaLabel="Audited Lifecycle Split"
              >
                <HorizontalComparisonChart
                  items={lifecycleCohorts.map((c) => ({
                    id: c.customerType,
                    label: `${c.customerType} Customers`,
                    sublabel: `${c.distinctCustomers.toLocaleString('en-IN')} buyers · ${c.customerReturnedOrders}/${c.eligibleDeliveredOrders} delivered orders returned`,
                    value: c.customerReturnRate.value,
                    formattedValue: c.customerReturnRate.formatted,
                    secondaryValue: `${c.eligibleDeliveredOrders} deliv`,
                    tone: c.customerType === 'First-Time' ? 'amber' : 'teal',
                  }))}
                />
              </ChartContainer>
            </div>
            <div className="xl:col-span-5 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-4 flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
                  <Compass className="h-3.5 w-3.5" aria-hidden="true" />
                  Observational Interpretation Guardrail
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#CBD5E1]">
                  First-Time buyers and Repeat buyers differ in product familiarity, channel entry mix (paid social vs. direct repeat), and average basket composition. Any return-rate gap should be read as an <strong className="text-[#F1F5F9]">investigative signal</strong> for improving pre-purchase sizing and expectation clarity—not as proof that cohort status alone causes returns.
                </p>
              </div>
              <div className="rounded-md border border-[#94B3DB]/12 bg-[#0D1627] p-3 text-[11px] text-[#8DA0BC]">
                Zero-order prospects and cancelled/RTO-only accounts are strictly excluded from First-Time and Repeat delivered denominators.
              </div>
            </div>
          </div>
        )}

        {cohortTab === 'segment' && (
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#94B3DB]/12 bg-[#17243A]/60 text-[11px] text-[#8DA0BC]">
                    <th className="py-2.5 px-4 font-medium">Customer Segment</th>
                    <th className="py-2.5 px-3 font-medium text-right">Buyers</th>
                    <th className="py-2.5 px-3 font-medium text-right">Ret. / Deliv. Orders</th>
                    <th className="py-2.5 px-3 font-medium text-right">Cust. Return Rate</th>
                    <th className="py-2.5 px-3 font-medium text-right">COD RTO / Rate</th>
                    <th className="py-2.5 px-3 font-medium text-right">Refunds</th>
                    <th className="py-2.5 px-4 font-medium text-right">Reverse Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94B3DB]/10">
                  {view.bySegment.map((seg) => (
                    <tr key={seg.segment} className="hover:bg-[#17243A]/50">
                      <td className="py-2.5 px-4 font-medium text-[#F1F5F9]">
                        {seg.segment}
                        {seg.lowVolumeCaution && (
                          <span className="ml-2 inline-flex items-center gap-1 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-1.5 py-0.5 text-[10px] text-[#F5B942]">
                            <AlertTriangle className="h-2.5 w-2.5" aria-hidden="true" />
                            Low n
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#CBD5E1]">
                        {seg.distinctCustomers.toLocaleString('en-IN')}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#CBD5E1]">
                        {seg.customerReturnedOrders} / {seg.eligibleDeliveredOrders}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#FCA5A5]">
                        {seg.customerReturnRate.formatted}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#F5B942]">
                        {seg.rtoRate.formatted}{' '}
                        <span className="text-[#7E92AF]">({seg.rtoOrders}/{seg.dispatchedCodOrders})</span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#FCA5A5]">
                        {formatInrCompact(seg.refundValue)}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-[#F5B942]">
                        {formatInrCompact(seg.reverseLogisticsCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {cohortTab === 'geography' && (
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#94B3DB]/12 bg-[#17243A]/60 text-[11px] text-[#8DA0BC]">
                    <th className="py-2.5 px-4 font-medium">City &amp; State (Top 12 by Volume)</th>
                    <th className="py-2.5 px-3 font-medium text-right">Ret. / Deliv. Orders</th>
                    <th className="py-2.5 px-3 font-medium text-right">Cust. Return Rate</th>
                    <th className="py-2.5 px-3 font-medium text-right">COD RTO / Rate</th>
                    <th className="py-2.5 px-3 font-medium text-right">Refunds</th>
                    <th className="py-2.5 px-4 font-medium text-right">Reverse Cost</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#94B3DB]/10">
                  {view.byGeography.map((geo) => (
                    <tr key={`${geo.city}-${geo.state}`} className="hover:bg-[#17243A]/50">
                      <td className="py-2.5 px-4">
                        <span className="font-medium text-[#F1F5F9]">{geo.city}</span>
                        <span className="ml-1.5 text-[11px] text-[#7E92AF]">{geo.state}</span>
                        {geo.lowVolumeCaution && (
                          <span className="ml-2 inline-flex items-center gap-1 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-1.5 py-0.5 text-[10px] text-[#F5B942]">
                            n &lt; 25
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#CBD5E1]">
                        {geo.customerReturnedOrders} / {geo.eligibleDeliveredOrders}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#FCA5A5]">
                        {geo.customerReturnRate.formatted}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#F5B942]">
                        {geo.rtoRate.formatted}{' '}
                        <span className="text-[#7E92AF]">({geo.rtoOrders}/{geo.dispatchedCodOrders})</span>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular-nums text-[#FCA5A5]">
                        {formatInrCompact(geo.refundValue)}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-[#F5B942]">
                        {formatInrCompact(geo.reverseLogisticsCost)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
