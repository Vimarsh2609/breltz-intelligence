import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Layers, PackageSearch } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  safePercent,
  type AnalyticsBundle,
  type ReturnIntelligenceView,
} from '../../analytics';
import type { EntityKey } from '../../data';
import type { ModuleId } from '../../types/platform';
import { HorizontalComparisonChart } from '../charts/AnalyticsCharts';
import { Button } from '../ui/Button';
import { ChartContainer } from '../ui/ChartContainer';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { Drawer } from '../ui/Drawer';

type ProductViewMode = 'productLine' | 'sku' | 'category' | 'colour' | 'version';

interface ProductVariantReturnsPanelProps {
  bundle: AnalyticsBundle;
  view: ReturnIntelligenceView;
  onInspectRecords: (opts: {
    title: string;
    subtitle: string;
    entityKey: EntityKey;
    recordIds: string[];
  }) => void;
  onNavigateWithContext: (
    targetModule: ModuleId,
    context: { label: string; productName?: string; colour?: string }
  ) => void;
}

interface ProductDrawerSelection {
  title: string;
  subtitle: string;
  dimensionLabel: string;
  distinctDeliveredOrders: number;
  distinctReturnedOrders: number;
  deliveredUnits: number;
  returnedUnits: number;
  deliveredLineItems?: number;
  returnedLineItems?: number;
  variantOverlap?: number;
  customerReturnRate: string;
  unitReturnRate: string;
  lineItemReturnRate?: string;
  refundValue: number;
  retainedRevenue: number;
  topReason: string;
  qcGrades?: { gradeA: number; gradeB: number; nonResellable: number };
  sampleReturnIds?: string[];
  productNameForContext?: string;
  colourForContext?: string;
}

interface UnifiedRow extends Record<string, unknown> {
  id: string;
  primaryLabel: string;
  secondaryLabel: string;
  deliveredOrders: number;
  returnedOrders: number;
  deliveredUnits: number;
  returnedUnits: number;
  returnRateVal: number | null;
  returnRateFormatted: string;
  unitRateFormatted: string;
  refundValue: number;
  retainedRevenue: number;
  topReason: string;
  qcSummary: string;
  drawerPayload: ProductDrawerSelection;
}

const VIEW_MODES: { id: ProductViewMode; label: string }[] = [
  { id: 'productLine', label: 'Product Lines' },
  { id: 'sku', label: 'SKU Variants' },
  { id: 'category', label: 'Categories' },
  { id: 'colour', label: 'Colour Variants' },
  { id: 'version', label: 'Product Versions' },
];

export function ProductVariantReturnsPanel({
  bundle,
  view,
  onInspectRecords,
  onNavigateWithContext,
}: ProductVariantReturnsPanelProps) {
  const [mode, setMode] = useState<ProductViewMode>('productLine');
  const [drawerItem, setDrawerItem] = useState<ProductDrawerSelection | null>(null);

  const commuter28L = useMemo(
    () => bundle.products.byProductName.find((p) => p.productName === 'Commuter 28L'),
    [bundle.products.byProductName]
  );

  const tableRows = useMemo<UnifiedRow[]>(() => {
    if (mode === 'productLine') {
      return bundle.products.byProductName.map((p) => {
        const matchingSkus = bundle.products.bySku.filter((s) => s.productName === p.productName);
        const qcGrades = matchingSkus.reduce(
          (acc, s) => ({
            gradeA: acc.gradeA + s.qcGrades.gradeA,
            gradeB: acc.gradeB + s.qcGrades.gradeB,
            nonResellable: acc.nonResellable + s.qcGrades.nonResellable,
          }),
          { gradeA: 0, gradeB: 0, nonResellable: 0 }
        );
        const reasonTally = new Map<string, number>();
        for (const s of matchingSkus) {
          for (const [rKey, cnt] of Object.entries(s.reasonCounts)) {
            reasonTally.set(rKey, (reasonTally.get(rKey) ?? 0) + cnt);
          }
        }
        let topReason = '—';
        let topReasonCount = 0;
        for (const [rKey, cnt] of reasonTally.entries()) {
          if (cnt > topReasonCount) {
            topReason = rKey;
            topReasonCount = cnt;
          }
        }
        const sampleReturnIds = matchingSkus.flatMap((s) => s.sampleReturnIds).slice(0, 20);
        return {
          id: p.productName,
          primaryLabel: p.productName,
          secondaryLabel: `${p.skuCount} SKUs · ${p.category}${p.variantOrderOverlapCount > 0 ? ` · ${p.variantOrderOverlapCount} multi-variant overlap` : ''}`,
          deliveredOrders: p.distinctDeliveredOrders,
          returnedOrders: p.distinctReturnedOrders,
          deliveredUnits: p.unitsSold,
          returnedUnits: p.unitsReturned,
          returnRateVal: p.customerReturnRate.value,
          returnRateFormatted: p.customerReturnRate.formatted,
          unitRateFormatted: p.returnUnitRate.formatted,
          refundValue: p.refundValue,
          retainedRevenue: p.retainedRevenue,
          topReason,
          qcSummary: `A:${qcGrades.gradeA} · B:${qcGrades.gradeB} · NR:${qcGrades.nonResellable}`,
          drawerPayload: {
            title: p.productName,
            subtitle: `${p.category} · ${p.skuCount} active SKU variants`,
            dimensionLabel: 'Product Line',
            distinctDeliveredOrders: p.distinctDeliveredOrders,
            distinctReturnedOrders: p.distinctReturnedOrders,
            deliveredUnits: p.unitsSold,
            returnedUnits: p.unitsReturned,
            deliveredLineItems: p.deliveredLineItems,
            returnedLineItems: p.returnedLineItems,
            variantOverlap: p.variantOrderOverlapCount,
            customerReturnRate: p.customerReturnRate.formatted,
            unitReturnRate: p.returnUnitRate.formatted,
            lineItemReturnRate: p.returnLineItemRate.formatted,
            refundValue: p.refundValue,
            retainedRevenue: p.retainedRevenue,
            topReason,
            qcGrades,
            sampleReturnIds,
            productNameForContext: p.productName,
          },
        };
      });
    }

    if (mode === 'sku') {
      return bundle.products.bySku.map((s) => ({
        id: s.productId,
        primaryLabel: `${s.productName} · ${s.colour}`,
        secondaryLabel: `${s.sku} · ${s.category} · ${s.variant}`,
        deliveredOrders: s.distinctDeliveredOrders,
        returnedOrders: s.distinctReturnedOrders,
        deliveredUnits: s.unitsSold,
        returnedUnits: s.unitsReturned,
        returnRateVal: s.customerReturnRate.value,
        returnRateFormatted: s.customerReturnRate.formatted,
        unitRateFormatted: s.returnUnitRate.formatted,
        refundValue: s.refundValue,
        retainedRevenue: s.retainedRevenue,
        topReason: s.topReturnReason,
        qcSummary: `A:${s.qcGrades.gradeA} · B:${s.qcGrades.gradeB} · NR:${s.qcGrades.nonResellable}`,
        drawerPayload: {
          title: `${s.productName} — ${s.colour}`,
          subtitle: `SKU ${s.sku} · ${s.category} · ${s.variant}`,
          dimensionLabel: 'SKU Variant',
          distinctDeliveredOrders: s.distinctDeliveredOrders,
          distinctReturnedOrders: s.distinctReturnedOrders,
          deliveredUnits: s.unitsSold,
          returnedUnits: s.unitsReturned,
          customerReturnRate: s.customerReturnRate.formatted,
          unitReturnRate: s.returnUnitRate.formatted,
          refundValue: s.refundValue,
          retainedRevenue: s.retainedRevenue,
          topReason: s.topReturnReason,
          qcGrades: s.qcGrades,
          sampleReturnIds: s.sampleReturnIds,
          productNameForContext: s.productName,
          colourForContext: s.colour,
        },
      }));
    }

    if (mode === 'category') {
      return view.byCategory.map((cat) => ({
        id: cat.category,
        primaryLabel: cat.category,
        secondaryLabel: `${cat.skuCount} SKUs · ${cat.deliveredLineItems} delivered lines`,
        deliveredOrders: cat.distinctDeliveredOrders,
        returnedOrders: cat.distinctReturnedOrders,
        deliveredUnits: cat.deliveredUnits,
        returnedUnits: cat.returnedUnits,
        returnRateVal: cat.customerReturnRate.value,
        returnRateFormatted: cat.customerReturnRate.formatted,
        unitRateFormatted: cat.returnUnitRate.formatted,
        refundValue: cat.refundValue,
        retainedRevenue: cat.retainedRevenue,
        topReason: cat.topReason,
        qcSummary: `A:${cat.qcGrades.gradeA} · B:${cat.qcGrades.gradeB} · NR:${cat.qcGrades.nonResellable}`,
        drawerPayload: {
          title: `${cat.category} Category`,
          subtitle: `${cat.skuCount} SKUs across active window`,
          dimensionLabel: 'Product Category',
          distinctDeliveredOrders: cat.distinctDeliveredOrders,
          distinctReturnedOrders: cat.distinctReturnedOrders,
          deliveredUnits: cat.deliveredUnits,
          returnedUnits: cat.returnedUnits,
          deliveredLineItems: cat.deliveredLineItems,
          returnedLineItems: cat.returnedLineItems,
          customerReturnRate: cat.customerReturnRate.formatted,
          unitReturnRate: cat.returnUnitRate.formatted,
          refundValue: cat.refundValue,
          retainedRevenue: cat.retainedRevenue,
          topReason: cat.topReason,
          qcGrades: cat.qcGrades,
        },
      }));
    }

    if (mode === 'colour') {
      return bundle.products.byColour.map((col) => {
        const matchingSkus = bundle.products.bySku.filter((s) => s.colour === col.colour);
        const qcGrades = matchingSkus.reduce(
          (acc, s) => ({
            gradeA: acc.gradeA + s.qcGrades.gradeA,
            gradeB: acc.gradeB + s.qcGrades.gradeB,
            nonResellable: acc.nonResellable + s.qcGrades.nonResellable,
          }),
          { gradeA: 0, gradeB: 0, nonResellable: 0 }
        );
        const sampleReturnIds = matchingSkus.flatMap((s) => s.sampleReturnIds).slice(0, 20);
        const unitRate = safePercent(col.unitsReturned, col.unitsSold, 1);
        return {
          id: col.colour,
          primaryLabel: col.colour,
          secondaryLabel: `${matchingSkus.length} SKUs · Colour Mismatch: ${col.colourMismatchReturnCount}`,
          deliveredOrders: col.distinctDeliveredOrders,
          returnedOrders: col.distinctReturnedOrders,
          deliveredUnits: col.unitsSold,
          returnedUnits: col.unitsReturned,
          returnRateVal: col.customerReturnRate.value,
          returnRateFormatted: col.customerReturnRate.formatted,
          unitRateFormatted: unitRate.formatted,
          refundValue: col.refundValue,
          retainedRevenue: col.retainedRevenue,
          topReason:
            col.colourMismatchReturnCount > 0
              ? `Colour Mismatch (${col.colourMismatchReturnCount})`
              : 'Mixed',
          qcSummary: `A:${qcGrades.gradeA} · B:${qcGrades.gradeB} · NR:${qcGrades.nonResellable}`,
          drawerPayload: {
            title: `${col.colour} Colourway`,
            subtitle: `${matchingSkus.length} SKUs · ${col.colourMismatchReturnCount} explicit Colour Mismatch returns`,
            dimensionLabel: 'Colour Variant',
            distinctDeliveredOrders: col.distinctDeliveredOrders,
            distinctReturnedOrders: col.distinctReturnedOrders,
            deliveredUnits: col.unitsSold,
            returnedUnits: col.unitsReturned,
            customerReturnRate: col.customerReturnRate.formatted,
            unitReturnRate: unitRate.formatted,
            refundValue: col.refundValue,
            retainedRevenue: col.retainedRevenue,
            topReason:
              col.colourMismatchReturnCount > 0
                ? `Colour Mismatch (${col.colourMismatchReturnCount} lines)`
                : 'Mixed reasons',
            qcGrades,
            sampleReturnIds,
            colourForContext: col.colour,
          },
        };
      });
    }

    return view.byVersion.map((ver) => ({
      id: ver.productVersion,
      primaryLabel: `Version ${ver.productVersion}`,
      secondaryLabel: `${ver.skuCount} SKUs · ${ver.productNames.slice(0, 3).join(', ')}${ver.productNames.length > 3 ? '…' : ''}`,
      deliveredOrders: ver.distinctDeliveredOrders,
      returnedOrders: ver.distinctReturnedOrders,
      deliveredUnits: ver.deliveredUnits,
      returnedUnits: ver.returnedUnits,
      returnRateVal: ver.customerReturnRate.value,
      returnRateFormatted: ver.customerReturnRate.formatted,
      unitRateFormatted: ver.returnUnitRate.formatted,
      refundValue: ver.refundValue,
      retainedRevenue: ver.retainedRevenue,
      topReason: ver.topReason,
      qcSummary: `A:${ver.qcGrades.gradeA} · B:${ver.qcGrades.gradeB} · NR:${ver.qcGrades.nonResellable}`,
      drawerPayload: {
        title: `Catalog Version ${ver.productVersion}`,
        subtitle: `${ver.skuCount} SKUs (${ver.productNames.join(', ')})`,
        dimensionLabel: 'Product Version',
        distinctDeliveredOrders: ver.distinctDeliveredOrders,
        distinctReturnedOrders: ver.distinctReturnedOrders,
        deliveredUnits: ver.deliveredUnits,
        returnedUnits: ver.returnedUnits,
        customerReturnRate: ver.customerReturnRate.formatted,
        unitReturnRate: ver.returnUnitRate.formatted,
        refundValue: ver.refundValue,
        retainedRevenue: ver.retainedRevenue,
        topReason: ver.topReason,
        qcGrades: ver.qcGrades,
      },
    }));
  }, [mode, bundle.products, view.byCategory, view.byVersion]);

  const topByRate = useMemo(
    () =>
      [...tableRows]
        .filter((r) => r.deliveredOrders > 0 && r.returnRateVal !== null)
        .sort((a, b) => (b.returnRateVal ?? 0) - (a.returnRateVal ?? 0))
        .slice(0, 6),
    [tableRows]
  );

  const topByVolume = useMemo(
    () =>
      [...tableRows]
        .filter((r) => r.returnedOrders > 0)
        .sort((a, b) => b.returnedOrders - a.returnedOrders)
        .slice(0, 6),
    [tableRows]
  );

  const columns = useMemo<DataTableColumn<UnifiedRow>[]>(
    () => [
      {
        key: 'primaryLabel',
        label: 'Product / Variant',
        render: (_val, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">{row.primaryLabel}</div>
            <div className="text-[11px] text-[#7E92AF]">{row.secondaryLabel}</div>
          </div>
        ),
      },
      {
        key: 'deliveredOrders',
        label: 'Delivered / Ret. Orders',
        align: 'right',
        render: (_val, row) => (
          <div className="tabular-nums">
            <span className="text-[#F1F5F9]">{row.returnedOrders.toLocaleString('en-IN')}</span>
            <span className="text-[#7E92AF]"> / {row.deliveredOrders.toLocaleString('en-IN')}</span>
          </div>
        ),
      },
      {
        key: 'returnedUnits',
        label: 'Ret. / Deliv. Units',
        align: 'right',
        render: (_val, row) => (
          <div className="tabular-nums text-xs">
            <span className="text-[#CBD5E1]">{row.returnedUnits.toLocaleString('en-IN')}</span>
            <span className="text-[#7E92AF]"> / {row.deliveredUnits.toLocaleString('en-IN')}</span>
          </div>
        ),
      },
      {
        key: 'returnRateVal',
        label: 'Order / Unit Rate',
        align: 'right',
        render: (_val, row) => (
          <div className="tabular-nums">
            <span
              className={
                (row.returnRateVal ?? 0) >= 24
                  ? 'font-semibold text-[#FCA5A5]'
                  : (row.returnRateVal ?? 0) >= 18
                    ? 'font-medium text-[#F5B942]'
                    : 'text-[#2DD4BF]'
              }
            >
              {row.returnRateFormatted}
            </span>
            <div className="text-[11px] text-[#7E92AF]">Unit {row.unitRateFormatted}</div>
          </div>
        ),
      },
      {
        key: 'topReason',
        label: 'Top Reason & QC',
        render: (_val, row) => (
          <div>
            <div className="text-xs text-[#E2E8F0]">{row.topReason}</div>
            <div className="font-mono text-[10px] text-[#7E92AF]">{row.qcSummary}</div>
          </div>
        ),
      },
      {
        key: 'refundValue',
        label: 'Refunds / Retained Rev',
        align: 'right',
        render: (_val, row) => (
          <div className="tabular-nums">
            <div className="text-[#FCA5A5]">{formatInrCompact(row.refundValue)}</div>
            <div className="text-[11px] text-[#2DD4BF]">{formatInrCompact(row.retainedRevenue)}</div>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Dimension Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] px-4 py-3">
        <div>
          <div className="text-xs font-semibold text-[#F1F5F9]">
            Product &amp; Variant Return Granularity
          </div>
          <p className="text-[11px] text-[#8DA0BC]">
            Compare Return Rate (%) vs. Return Volume (Orders/Units) separately. Click any row to open the Product Investigation Drawer.
          </p>
        </div>
        <div
          role="group"
          aria-label="Product return breakdown dimension"
          className="flex flex-wrap items-center gap-1.5"
        >
          {VIEW_MODES.map((m) => (
            <button
              key={m.id}
              type="button"
              aria-pressed={mode === m.id}
              onClick={() => setMode(m.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                mode === m.id
                  ? 'bg-[#12B8A6]/18 text-[#2DD4BF] border border-[#12B8A6]/40'
                  : 'bg-[#17243A] text-[#A8B6CC] border border-[#94B3DB]/14 hover:text-[#F1F5F9] hover:border-[#94B3DB]/30'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Commuter 28L Multi-Grain & Basket Overlap Reconciliation Card */}
      {commuter28L && (
        <div className="rounded-lg border border-[#7C6CF2]/28 bg-[#111B2E] p-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[#A599FF]" aria-hidden="true" />
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#A599FF]">
                  Hero Product Multi-Grain Reconciliation · Commuter 28L
                </span>
              </div>
              <p className="mt-1 text-xs text-[#A8B6CC]">
                Order, Line-Item, Unit, and Multi-Variant Basket Overlap are tracked separately—variant-level order counts are never summed as distinct product-line orders.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                onNavigateWithContext('product-content-audit', {
                  label: 'Audit Commuter 28L 15.6" vs 16" Spec & Listing Mismatches',
                  productName: 'Commuter 28L',
                })
              }
              className="inline-flex items-center gap-1 rounded-md border border-[#7C6CF2]/35 bg-[#7C6CF2]/12 px-2.5 py-1.5 text-xs font-medium text-[#A599FF] hover:bg-[#7C6CF2]/20 transition-colors cursor-pointer"
            >
              Open Product &amp; Content Audit
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="mt-3.5 grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="rounded-md border border-[#94B3DB]/14 bg-[#0D1627] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E92AF]">
                Distinct Order Grain
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-[#FCA5A5] tabular-nums">
                {commuter28L.customerReturnRate.formatted}
              </div>
              <div className="text-[11px] text-[#8DA0BC] tabular-nums">
                {commuter28L.distinctReturnedOrders} / {commuter28L.distinctDeliveredOrders} distinct orders
              </div>
            </div>
            <div className="rounded-md border border-[#94B3DB]/14 bg-[#0D1627] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E92AF]">
                Line-Item Grain
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-[#F5B942] tabular-nums">
                {commuter28L.returnLineItemRate.formatted}
              </div>
              <div className="text-[11px] text-[#8DA0BC] tabular-nums">
                {commuter28L.returnedLineItems} / {commuter28L.deliveredLineItems} line items
              </div>
            </div>
            <div className="rounded-md border border-[#94B3DB]/14 bg-[#0D1627] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E92AF]">
                Unit Grain
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-[#A599FF] tabular-nums">
                {commuter28L.returnUnitRate.formatted}
              </div>
              <div className="text-[11px] text-[#8DA0BC] tabular-nums">
                {commuter28L.unitsReturned} / {commuter28L.unitsSold} delivered units
              </div>
            </div>
            <div className="rounded-md border border-[#94B3DB]/14 bg-[#0D1627] p-3">
              <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E92AF]">
                Multi-Variant Overlap
              </div>
              <div className="mt-1 font-display text-lg font-semibold text-[#2DD4BF] tabular-nums">
                {commuter28L.variantOrderOverlapCount}
              </div>
              <div className="text-[11px] text-[#8DA0BC]">
                Baskets holding ≥2 Commuter 28L colours (deduplicated)
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Volume vs Rate Dual Comparison */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        <ChartContainer
          state="ready"
          title="Highest Return Rate (%) — Rate Intensity"
          subtitle="Ranked by Order Return Rate (%). Highlights high-friction products/variants even when order volume is moderate."
          metaLabel={`Top ${topByRate.length} by Rate`}
        >
          <HorizontalComparisonChart
            items={topByRate.map((r) => ({
              id: r.id,
              label: r.primaryLabel,
              sublabel: `${r.returnedOrders} / ${r.deliveredOrders} delivered orders · Unit rate ${r.unitRateFormatted} · Top: ${r.topReason}`,
              value: r.returnRateVal,
              formattedValue: r.returnRateFormatted,
              secondaryValue: formatInrCompact(r.refundValue),
              tone: (r.returnRateVal ?? 0) >= 24 ? 'crimson' : 'amber',
            }))}
            onSelectItem={(item) => {
              const found = tableRows.find((r) => r.id === item.id);
              if (found) setDrawerItem(found.drawerPayload);
            }}
          />
        </ChartContainer>

        <ChartContainer
          state="ready"
          title="Highest Return Volume (Orders) — Financial Scale"
          subtitle="Ranked by Returned Order Count. Distinguishes major refund & reverse-logistics drivers from small-sample rate spikes."
          metaLabel={`Top ${topByVolume.length} by Volume`}
        >
          <HorizontalComparisonChart
            items={topByVolume.map((r) => ({
              id: r.id,
              label: r.primaryLabel,
              sublabel: `${r.returnedOrders}/${r.deliveredOrders} delivered orders · ${r.returnedUnits}/${r.deliveredUnits} units · Refunds ${formatInrCompact(r.refundValue)}`,
              value: r.returnedOrders,
              formattedValue: `${r.returnedOrders} ord`,
              secondaryValue: r.returnRateFormatted,
              tone: 'indigo',
            }))}
            onSelectItem={(item) => {
              const found = tableRows.find((r) => r.id === item.id);
              if (found) setDrawerItem(found.drawerPayload);
            }}
          />
        </ChartContainer>
      </div>

      {/* Full Interactive Product / Variant Table */}
      <DataTable
        state="ready"
        title={`Return Diagnostics by ${VIEW_MODES.find((m) => m.id === mode)?.label ?? 'Product'}`}
        description="Click any row to open the detailed Product & Variant Investigation Drawer with multi-grain metrics, QC breakdown, and record drilldown."
        columns={columns}
        rows={tableRows}
        rowKey={(row) => row.id}
        pageSize={10}
        onRowClick={(row) => setDrawerItem(row.drawerPayload)}
      />

      {/* Product / Variant Investigation Drawer */}
      <Drawer
        open={Boolean(drawerItem)}
        onClose={() => setDrawerItem(null)}
        title={drawerItem?.title ?? 'Product Investigation'}
        subtitle={drawerItem?.subtitle}
        widthClass="max-w-xl"
        footer={
          drawerItem && (
            <div className="flex flex-wrap items-center justify-between w-full gap-2">
              <Button
                variant="secondary"
                size="sm"
                onClick={() => {
                  onNavigateWithContext('product-content-audit', {
                    label: `Audit ${drawerItem.title} Content & PDP Claims`,
                    productName: drawerItem.productNameForContext,
                    colour: drawerItem.colourForContext,
                  });
                  setDrawerItem(null);
                }}
              >
                Open in Product &amp; Content Audit
              </Button>
              {drawerItem.sampleReturnIds && drawerItem.sampleReturnIds.length > 0 && (
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    onInspectRecords({
                      title: `${drawerItem.title} — Return Records`,
                      subtitle: `${drawerItem.distinctReturnedOrders} returned orders · ${formatInrExact(drawerItem.refundValue)} refunded`,
                      entityKey: 'returns',
                      recordIds: drawerItem.sampleReturnIds ?? [],
                    });
                    setDrawerItem(null);
                  }}
                >
                  Inspect Return Records ({drawerItem.sampleReturnIds.length})
                </Button>
              )}
            </div>
          )
        }
      >
        {drawerItem && (
          <div className="space-y-5">
            <div className="rounded-lg border border-[#94B3DB]/14 bg-[#0D1627] p-4">
              <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
                <PackageSearch className="h-3.5 w-3.5" aria-hidden="true" />
                {drawerItem.dimensionLabel} Return Profile
              </div>
              <div className="mt-3 grid grid-cols-2 gap-3">
                <div className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-3">
                  <div className="text-[11px] text-[#8DA0BC]">Order Return Rate</div>
                  <div className="mt-0.5 font-display text-xl font-semibold text-[#FCA5A5] tabular-nums">
                    {drawerItem.customerReturnRate}
                  </div>
                  <div className="text-[11px] text-[#7E92AF] tabular-nums">
                    {drawerItem.distinctReturnedOrders} / {drawerItem.distinctDeliveredOrders} orders
                  </div>
                </div>
                <div className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-3">
                  <div className="text-[11px] text-[#8DA0BC]">Unit Return Rate</div>
                  <div className="mt-0.5 font-display text-xl font-semibold text-[#A599FF] tabular-nums">
                    {drawerItem.unitReturnRate}
                  </div>
                  <div className="text-[11px] text-[#7E92AF] tabular-nums">
                    {drawerItem.returnedUnits} / {drawerItem.deliveredUnits} units
                  </div>
                </div>
                <div className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-3">
                  <div className="text-[11px] text-[#8DA0BC]">Cash Refund Outflow</div>
                  <div className="mt-0.5 font-display text-lg font-semibold text-[#FCA5A5] tabular-nums">
                    {formatInrExact(drawerItem.refundValue)}
                  </div>
                </div>
                <div className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-3">
                  <div className="text-[11px] text-[#8DA0BC]">Retained Net Revenue</div>
                  <div className="mt-0.5 font-display text-lg font-semibold text-[#2DD4BF] tabular-nums">
                    {formatInrExact(drawerItem.retainedRevenue)}
                  </div>
                </div>
              </div>

              {drawerItem.lineItemReturnRate && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded border border-[#94B3DB]/12 bg-[#111B2E] px-3 py-2 text-xs">
                  <span className="text-[#8DA0BC]">
                    Line-Item Return Rate:{' '}
                    <strong className="text-[#F1F5F9] tabular-nums">
                      {drawerItem.lineItemReturnRate}
                    </strong>{' '}
                    ({drawerItem.returnedLineItems}/{drawerItem.deliveredLineItems} lines)
                  </span>
                  {typeof drawerItem.variantOverlap === 'number' && (
                    <span className="font-mono text-[11px] text-[#2DD4BF]">
                      Multi-Variant Overlap: {drawerItem.variantOverlap} baskets
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="rounded-lg border border-[#94B3DB]/14 bg-[#0D1627] p-4 space-y-2.5">
              <div className="font-mono text-[11px] uppercase tracking-wider text-[#CBD5E1]">
                Dominant Return Driver &amp; QC Disposition
              </div>
              <div className="text-xs text-[#CBD5E1]">
                Primary Customer Return Reason:{' '}
                <span className="font-semibold text-[#F5B942]">{drawerItem.topReason}</span>
              </div>
              {drawerItem.qcGrades && (
                <div className="grid grid-cols-3 gap-2 pt-1">
                  <div className="rounded border border-[#12B8A6]/22 bg-[#12B8A6]/8 p-2.5 text-center">
                    <div className="font-mono text-[10px] uppercase text-[#2DD4BF]">Grade A</div>
                    <div className="mt-0.5 font-display text-base font-semibold text-[#F1F5F9] tabular-nums">
                      {drawerItem.qcGrades.gradeA}
                    </div>
                  </div>
                  <div className="rounded border border-[#F5B942]/22 bg-[#F5B942]/8 p-2.5 text-center">
                    <div className="font-mono text-[10px] uppercase text-[#F5B942]">Grade B</div>
                    <div className="mt-0.5 font-display text-base font-semibold text-[#F1F5F9] tabular-nums">
                      {drawerItem.qcGrades.gradeB}
                    </div>
                  </div>
                  <div className="rounded border border-[#F87171]/22 bg-[#F87171]/8 p-2.5 text-center">
                    <div className="font-mono text-[10px] uppercase text-[#FCA5A5]">
                      Non-Resellable
                    </div>
                    <div className="mt-0.5 font-display text-base font-semibold text-[#F1F5F9] tabular-nums">
                      {drawerItem.qcGrades.nonResellable}
                    </div>
                  </div>
                </div>
              )}
              <p className="text-[11px] leading-relaxed text-[#7E92AF]">
                QC counts reflect completed physical inspections only; pickup-pending and in-transit returns are excluded from QC grade rates.
              </p>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
