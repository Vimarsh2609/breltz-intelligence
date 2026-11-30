import React, { useState } from 'react';
import { Info } from 'lucide-react';
import { formatInrCompact, formatInrExact, type AnalyticsBundle } from '../../analytics';
import { KpiCard } from '../ui/KpiCard';

interface ReturnCommandCenterKpisProps {
  bundle: AnalyticsBundle;
  startDate: string;
  endDate: string;
}

interface GovernedKpiSpec {
  id: string;
  label: string;
  value: string;
  unitHint: string;
  cardComparison: string;
  cardFootnote: string;
  numeratorText: string;
  denominatorText: string;
  grain: string;
  exclusions: string;
  tone: 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';
  iconName:
    | 'RotateCcw'
    | 'Layers'
    | 'Truck'
    | 'Percent'
    | 'IndianRupee'
    | 'CheckCircle2'
    | 'ShieldAlert'
    | 'Clock';
}

export function ReturnCommandCenterKpis({
  bundle,
  startDate,
  endDate,
}: ReturnCommandCenterKpisProps) {
  const [showDefinitions, setShowDefinitions] = useState(false);

  const r = bundle.returns;
  const c = bundle.commerce;

  const kpis: GovernedKpiSpec[] = [
    {
      id: 'cust-return-order',
      label: 'Customer Return Rate (Order)',
      value: r.customerInitiatedReturnRate.formatted,
      unitHint: 'Order Grain',
      cardComparison: `${r.customerReturnOrderCount.toLocaleString('en-IN')} / ${c.eligibleDeliveredOrderCount.toLocaleString('en-IN')} delivered orders`,
      cardFootnote: 'Excl. COD RTO, Cancelled & In-Transit',
      numeratorText: `${r.customerReturnOrderCount.toLocaleString('en-IN')} returned orders`,
      denominatorText: `${c.eligibleDeliveredOrderCount.toLocaleString('en-IN')} eligible delivered orders`,
      grain: 'Distinct Order Grain (multi-line returns counted once)',
      exclusions: 'Excludes Courier RTO, Cancelled & In-Transit orders',
      tone: 'crimson',
      iconName: 'RotateCcw',
    },
    {
      id: 'cust-return-unit',
      label: 'Customer-Returned Unit Rate',
      value: r.returnUnitRate.formatted,
      unitHint: 'Unit Grain',
      cardComparison: `${r.customerReturnUnitCount.toLocaleString('en-IN')} / ${c.unitsDelivered.toLocaleString('en-IN')} delivered units`,
      cardFootnote: 'Qty-weighted · Excl. RTO & Cancelled',
      numeratorText: `${r.customerReturnUnitCount.toLocaleString('en-IN')} returned units`,
      denominatorText: `${c.unitsDelivered.toLocaleString('en-IN')} eligible delivered units`,
      grain: 'Physical Unit Grain (quantity-weighted)',
      exclusions: 'Excludes Courier RTO units, Cancelled & undelivered shipments',
      tone: 'indigo',
      iconName: 'Layers',
    },
    {
      id: 'cust-return-line',
      label: 'Customer-Returned Line-Item Rate',
      value: r.returnLineItemRate.formatted,
      unitHint: 'Line-Item Grain',
      cardComparison: `${r.customerReturnLineCount.toLocaleString('en-IN')} / ${r.returnLineItemRate.denominator.toLocaleString('en-IN')} delivered lines`,
      cardFootnote: 'SKU-variant line grain · Excl. RTO',
      numeratorText: `${r.customerReturnLineCount.toLocaleString('en-IN')} returned lines`,
      denominatorText: `${r.returnLineItemRate.denominator.toLocaleString('en-IN')} eligible delivered line items`,
      grain: 'Order Line-Item Grain (SKU-variant row level)',
      exclusions: 'Excludes Courier RTO lines & pre-dispatch cancellations',
      tone: 'indigo',
      iconName: 'Layers',
    },
    {
      id: 'cod-rto-rate',
      label: 'COD RTO Rate (Operational)',
      value: r.rtoRate.formatted,
      unitHint: 'Dispatched COD',
      cardComparison: `${r.rtoOrderCount.toLocaleString('en-IN')} / ${c.dispatchedCodOrderCount.toLocaleString('en-IN')} dispatched COD`,
      cardFootnote: 'Never blended with customer returns',
      numeratorText: `${r.rtoOrderCount.toLocaleString('en-IN')} COD RTO orders`,
      denominatorText: `${c.dispatchedCodOrderCount.toLocaleString('en-IN')} dispatched COD orders`,
      grain: 'Dispatched COD Shipment Grain',
      exclusions: 'Never combined with Customer-Initiated Returns; excludes Prepaid & Cancelled',
      tone: 'amber',
      iconName: 'Truck',
    },
    {
      id: 'partial-full-split',
      label: 'Partial vs. Full Return Split',
      value: r.partialReturnPct.formatted,
      unitHint: `Full ${r.fullReturnPct.formatted}`,
      cardComparison: `${r.partialReturnOrderCount} partial · ${r.fullReturnOrderCount} full (${r.customerReturnOrderCount} ret)`,
      cardFootnote: 'Customer-returned orders · Excl. RTO',
      numeratorText: `${r.partialReturnOrderCount.toLocaleString('en-IN')} partial / ${r.fullReturnOrderCount.toLocaleString('en-IN')} full`,
      denominatorText: `${r.customerReturnOrderCount.toLocaleString('en-IN')} customer-returned orders`,
      grain: 'Customer-Returned Order Grain',
      exclusions: 'Excludes Courier RTO (all RTO shipments return intact before handover)',
      tone: 'teal',
      iconName: 'Percent',
    },
    {
      id: 'customer-refund-outflow',
      label: 'Customer Refund Outflow',
      value: formatInrCompact(r.refundValue),
      unitHint: 'Cash Refunded',
      cardComparison: `${formatInrExact(r.refundValue)} cash refunded`,
      cardFootnote: 'Excl. unpaid COD RTO & reverse fees',
      numeratorText: `${formatInrExact(r.refundValue)} cash refunded`,
      denominatorText: `vs. ${formatInrCompact(r.customerReturnValue)} gross returned value`,
      grain: 'Return Record Settlement Grain',
      exclusions: 'Excludes unpaid COD RTO (₹0 cash refund) & reverse shipping fees',
      tone: 'crimson',
      iconName: 'IndianRupee',
    },
    {
      id: 'qc-resellable-share',
      label: 'QC Resellable Share (A + B)',
      value: r.resellablePct.formatted,
      unitHint: `NR ${r.nonResellablePct.formatted}`,
      cardComparison: `${r.resellableCount.toLocaleString('en-IN')} / ${r.resellablePct.denominator.toLocaleString('en-IN')} completed QC`,
      cardFootnote: 'Excl. Pickup Pending, Transit & Pending QC',
      numeratorText: `${r.resellableCount.toLocaleString('en-IN')} Grade A/B lines`,
      denominatorText: `${r.resellablePct.denominator.toLocaleString('en-IN')} QC-completed inspections`,
      grain: 'Completed QC Inspection Grain',
      exclusions: 'Excludes Pickup Pending, In Transit & Awaiting QC (never classified as failures)',
      tone: 'teal',
      iconName: 'CheckCircle2',
    },
    {
      id: 'reverse-logistics-cost',
      label: 'Reverse Logistics Cost',
      value: formatInrCompact(r.totalReverseLogisticsCost),
      unitHint:
        r.totalReturnRecordCount > 0
          ? `Avg ${formatInrExact(Math.round(r.totalReverseLogisticsCost / r.totalReturnRecordCount))}/ret`
          : 'Avg N/A',
      cardComparison: `${r.totalReturnRecordCount.toLocaleString('en-IN')} ret/RTO lines · ${r.avgReverseTransitDays.formatted} transit`,
      cardFootnote: 'Synthetic pickup + transit + QC cost',
      numeratorText: `${formatInrCompact(r.reversePickupCost)} pickup + ${formatInrCompact(r.reverseShippingCost)} transit + ${formatInrCompact(r.returnProcessingCost)} QC`,
      denominatorText: `${r.totalReturnRecordCount.toLocaleString('en-IN')} return/RTO lines · ${r.avgReverseTransitDays.formatted} transit`,
      grain: 'Reverse Logistics Shipment Grain',
      exclusions: 'Modelled synthetic cost; excludes forward COD freight & inventory write-down',
      tone: 'amber',
      iconName: 'Clock',
    },
  ];

  return (
    <section aria-label="Return Intelligence Command Centre KPIs" className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
            Return Intelligence Command Centre
          </h2>
          <p className="text-xs text-[#8DA0BC]">
            Reporting Period:{' '}
            <span className="font-mono text-[#CBD5E1]">
              {startDate} → {endDate}
            </span>{' '}
            · All 8 KPIs derive directly from governed central definitions (zero blended RTO/return rates).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowDefinitions((prev) => !prev)}
          aria-expanded={showDefinitions}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:border-[#12B8A6]/40 hover:text-[#2DD4BF] transition-colors cursor-pointer"
        >
          <Info className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
          {showDefinitions ? 'Hide Grain & Exclusion Audit' : 'Inspect Grain & Exclusions'}
        </button>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map((kpi) => (
          <KpiCard
            key={kpi.id}
            state="ready"
            label={kpi.label}
            value={kpi.value}
            unitHint={kpi.unitHint}
            comparisonHint={kpi.cardComparison}
            footnote={kpi.cardFootnote}
            tone={kpi.tone}
            iconName={kpi.iconName}
          />
        ))}
      </div>

      {showDefinitions && (
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#94B3DB]/12">
            <span className="font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
              KPI Governance Specification · Active Period {startDate} to {endDate}
            </span>
            <span className="font-mono text-[11px] text-[#8DA0BC]">
              Synthetic Dataset v{bundle.datasetVersion} · Seed {bundle.seedVersion}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4">
            {kpis.map((kpi) => (
              <div
                key={`def-${kpi.id}`}
                className="rounded-md border border-[#94B3DB]/12 bg-[#0D1627] p-3 text-[11px] space-y-1"
              >
                <div className="font-medium text-[#F1F5F9]">{kpi.label}</div>
                <div className="text-[#CBD5E1]">
                  <span className="text-[#7E92AF]">Numerator:</span> {kpi.numeratorText}
                </div>
                <div className="text-[#CBD5E1]">
                  <span className="text-[#7E92AF]">Denominator:</span> {kpi.denominatorText}
                </div>
                <div className="text-[#A599FF]">
                  <span className="text-[#7E92AF]">Grain:</span> {kpi.grain}
                </div>
                <div className="text-[#8DA0BC]">
                  <span className="text-[#7E92AF]">Exclusions:</span> {kpi.exclusions}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
