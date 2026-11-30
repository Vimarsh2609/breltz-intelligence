import React, { useMemo, useState } from 'react';
import { AlertTriangle, Clock, ShieldAlert, Truck } from 'lucide-react';
import {
  formatInrCompact,
  type OperationalReturnRecord,
  type OperationsIntelligenceView,
} from '../../analytics';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

type DelayPreset =
  | 'all'
  | 'pickup-delayed'
  | 'transit-delayed'
  | 'receipt-delayed'
  | 'refund-delayed'
  | 'blocked-only';

interface ReverseLogisticsTrackerPanelProps {
  view: OperationsIntelligenceView;
  records: OperationalReturnRecord[];
  onSelectRecord: (record: OperationalReturnRecord) => void;
  onResetFilters: () => void;
}

interface TrackerTableRow extends Record<string, unknown> {
  returnId: string;
  orderId: string;
  customerId: string;
  customerName: string;
  productLabel: string;
  sku: string;
  variantColour: string;
  channel: string;
  paymentMode: string;
  returnType: string;
  returnInitiatedDate: string;
  actualPickupDateDisplay: string;
  courierPartner: string;
  warehouseReceiptDisplay: string;
  lifecycleStage: string;
  daysInCurrentStage: number;
  totalElapsedDays: number;
  ageingBucket: string;
  expectedNextAction: string;
  assignedOwner: string;
  refundStatus: string;
  delayFlagsText: string;
  isAnyDelayed: boolean;
  isUserModified: boolean;
}

interface CourierSummaryRow extends Record<string, unknown> {
  partner: string;
  totalReturnRecords: number;
  customerReturnRecords: number;
  rtoRecords: number;
  avgReverseTransitVal: number;
  avgReverseTransitFormatted: string;
  delayedTransitCount: number;
  totalReverseCost: number;
}

function formatProductWithColour(productName: string, colour: string): string {
  if (!colour || colour === '—') return productName;
  if (productName.toLowerCase().includes(colour.toLowerCase())) return productName;
  return `${productName} (${colour})`;
}

export function ReverseLogisticsTrackerPanel({
  view,
  records,
  onSelectRecord,
  onResetFilters,
}: ReverseLogisticsTrackerPanelProps) {
  const [delayPreset, setDelayPreset] = useState<DelayPreset>('all');

  const recordById = useMemo(() => {
    const map = new Map<string, OperationalReturnRecord>();
    for (const r of records) map.set(r.returnId, r);
    return map;
  }, [records]);

  const presetRecords = useMemo(() => {
    switch (delayPreset) {
      case 'pickup-delayed':
        return records.filter((r) => r.isPickupDelayed);
      case 'transit-delayed':
        return records.filter((r) => r.isReverseTransitDelayed);
      case 'receipt-delayed':
        return records.filter((r) => r.isWarehouseReceiptDelayed);
      case 'refund-delayed':
        return records.filter((r) => r.isRefundDelayed);
      case 'blocked-only':
        return records.filter((r) => r.isBlockedInReverseOps);
      default:
        return records;
    }
  }, [records, delayPreset]);

  const delayCounts = useMemo(
    () => ({
      all: records.length,
      pickup: records.filter((r) => r.isPickupDelayed).length,
      transit: records.filter((r) => r.isReverseTransitDelayed).length,
      receipt: records.filter((r) => r.isWarehouseReceiptDelayed).length,
      refund: records.filter((r) => r.isRefundDelayed).length,
      blocked: records.filter((r) => r.isBlockedInReverseOps).length,
    }),
    [records]
  );

  const trackerRows = useMemo<TrackerTableRow[]>(
    () =>
      presetRecords.map((r) => {
        const flags: string[] = [];
        if (r.isPickupDelayed) flags.push('Pickup >3d');
        if (r.isReverseTransitDelayed) flags.push('Transit >9d');
        if (r.isWarehouseReceiptDelayed) flags.push('Unreceived >10d');
        if (r.isRefundDelayed) flags.push('Refund Delayed');
        return {
          returnId: r.returnId,
          orderId: r.orderId,
          customerId: r.customerId,
          customerName: r.customerName,
          productLabel: formatProductWithColour(r.productName, r.colour),
          sku: r.sku,
          variantColour: `${r.variant} · ${r.colour}`,
          channel: r.channel,
          paymentMode: r.paymentMode,
          returnType: r.returnType,
          returnInitiatedDate: r.returnInitiatedDate,
          actualPickupDateDisplay: r.actualPickupDate ?? 'Pending pickup',
          courierPartner: r.courierPartner,
          warehouseReceiptDisplay: r.warehouseReceiptDate ?? 'Not yet received',
          lifecycleStage: r.lifecycleStage,
          daysInCurrentStage: r.daysInCurrentStage,
          totalElapsedDays: r.totalElapsedDays,
          ageingBucket: r.ageingBucket,
          expectedNextAction: r.expectedNextAction,
          assignedOwner: r.assignedOwner,
          refundStatus: r.refundStatus,
          delayFlagsText: flags.length > 0 ? flags.join(' · ') : 'Within SLA',
          isAnyDelayed: flags.length > 0,
          isUserModified: r.isUserModified,
        };
      }),
    [presetRecords]
  );

  const trackerColumns = useMemo<DataTableColumn<TrackerTableRow>[]>(
    () => [
      {
        key: 'returnId',
        label: 'Return / Order',
        render: (_v, row) => (
          <div className="min-w-[116px]">
            <div className="font-mono text-xs text-[#2DD4BF]">{row.returnId}</div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">{row.orderId}</div>
          </div>
        ),
      },
      {
        key: 'returnType',
        label: 'Type & Channel',
        render: (_v, row) => (
          <div className="min-w-[134px]">
            <div
              className={
                row.returnType === 'Courier RTO'
                  ? 'text-xs font-semibold text-[#F5B942]'
                  : 'text-xs font-medium text-[#FCA5A5]'
              }
            >
              {row.returnType === 'Courier RTO' ? 'Courier COD RTO' : 'Customer Return'}
            </div>
            <div className="text-[10.5px] text-[#8DA0BC]">
              {row.channel} · {row.paymentMode}
            </div>
          </div>
        ),
      },
      {
        key: 'productLabel',
        label: 'SKU & Customer',
        render: (_v, row) => (
          <div className="min-w-[168px] max-w-[220px] whitespace-normal">
            <div className="text-xs text-[#F1F5F9] leading-snug">{row.productLabel}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">
              {row.sku} · {row.customerName}
            </div>
          </div>
        ),
      },
      {
        key: 'courierPartner',
        label: 'Courier & Milestones',
        render: (_v, row) => (
          <div className="min-w-[165px]">
            <div className="text-xs text-[#CBD5E1]">{row.courierPartner}</div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">
              Init {row.returnInitiatedDate} · Pick {row.actualPickupDateDisplay}
            </div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">
              Dock: {row.warehouseReceiptDisplay}
            </div>
          </div>
        ),
      },
      {
        key: 'lifecycleStage',
        label: 'Lifecycle Stage',
        render: (_v, row) => (
          <div className="min-w-[138px]">
            <div className="text-xs font-semibold text-[#A5B4FC]">{row.lifecycleStage}</div>
            <div
              className={
                row.isAnyDelayed
                  ? 'font-mono text-[10.5px] text-[#FCA5A5]'
                  : 'font-mono text-[10.5px] text-[#2DD4BF]'
              }
            >
              {row.delayFlagsText}
            </div>
          </div>
        ),
      },
      {
        key: 'daysInCurrentStage',
        label: 'Ageing',
        align: 'right',
        render: (_v, row) => (
          <div className="font-mono text-xs tabular-nums whitespace-nowrap">
            <div className={row.daysInCurrentStage >= 8 ? 'text-[#FCA5A5] font-semibold' : 'text-[#F1F5F9]'}>
              {row.daysInCurrentStage}d stage
            </div>
            <div className="text-[10.5px] text-[#8DA0BC]">
              {row.totalElapsedDays}d total ({row.ageingBucket})
            </div>
          </div>
        ),
      },
      {
        key: 'refundStatus',
        label: 'Refund & Next Action',
        render: (_v, row) => (
          <div className="min-w-[185px] max-w-[235px] whitespace-normal">
            <div className="text-[11px] font-medium text-[#CBD5E1]">{row.refundStatus}</div>
            <div className="text-[10.5px] text-[#5EEAD4] line-clamp-2">{row.expectedNextAction}</div>
            <div className="text-[10px] text-[#7E92AF] mt-0.5">
              {row.assignedOwner}
              {row.isUserModified ? ' (Updated)' : ''}
            </div>
          </div>
        ),
      },
    ],
    []
  );

  const courierRows = useMemo<CourierSummaryRow[]>(
    () =>
      view.tracker.courierSummary.map((c) => ({
        partner: c.partner,
        totalReturnRecords: c.totalReturnRecords,
        customerReturnRecords: c.customerReturnRecords,
        rtoRecords: c.rtoRecords,
        avgReverseTransitVal: c.avgReverseTransitDays.value ?? -1,
        avgReverseTransitFormatted: c.avgReverseTransitDays.formatted,
        delayedTransitCount: c.delayedTransitCount,
        totalReverseCost: c.totalReverseCost,
      })),
    [view.tracker.courierSummary]
  );

  const courierColumns = useMemo<DataTableColumn<CourierSummaryRow>[]>(
    () => [
      {
        key: 'partner',
        label: 'Courier Partner',
        render: (v) => <span className="font-medium text-[#F1F5F9]">{String(v)}</span>,
      },
      {
        key: 'totalReturnRecords',
        label: 'Total Reverse Lines',
        align: 'right',
        render: (v) => <span className="font-mono font-semibold">{Number(v)}</span>,
      },
      {
        key: 'customerReturnRecords',
        label: 'Customer Returns',
        align: 'right',
        render: (v) => <span className="font-mono text-[#FCA5A5]">{Number(v)}</span>,
      },
      {
        key: 'rtoRecords',
        label: 'Courier RTO',
        align: 'right',
        render: (v) => <span className="font-mono text-[#F5B942]">{Number(v)}</span>,
      },
      {
        key: 'avgReverseTransitVal',
        label: 'Avg Reverse Transit',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-[#CBD5E1]">{row.avgReverseTransitFormatted}</span>
        ),
      },
      {
        key: 'delayedTransitCount',
        label: 'Transit Alerts (>9–10d)',
        align: 'right',
        render: (v) => (
          <span className={Number(v) > 0 ? 'font-mono font-semibold text-[#FCA5A5]' : 'font-mono text-[#7E92AF]'}>
            {Number(v)}
          </span>
        ),
      },
      {
        key: 'totalReverseCost',
        label: 'Reverse Logistics Cost',
        align: 'right',
        render: (v) => <span className="font-mono text-[#E2E8F0]">{formatInrCompact(Number(v))}</span>,
      },
    ],
    []
  );

  const presetButtons: { id: DelayPreset; label: string; count: number; alert?: boolean }[] = [
    { id: 'all', label: 'All Tracked Records', count: delayCounts.all },
    { id: 'pickup-delayed', label: 'Delayed Pickup (>3d)', count: delayCounts.pickup, alert: delayCounts.pickup > 0 },
    { id: 'transit-delayed', label: 'Delayed Transit (>9–10d)', count: delayCounts.transit, alert: delayCounts.transit > 0 },
    { id: 'receipt-delayed', label: 'Warehouse Receipt Delay (>10d)', count: delayCounts.receipt, alert: delayCounts.receipt > 0 },
    { id: 'refund-delayed', label: 'Refund Delay', count: delayCounts.refund, alert: delayCounts.refund > 0 },
    { id: 'blocked-only', label: 'Blocked Inventory Only', count: delayCounts.blocked },
  ];

  return (
    <div className="space-y-5">
      {/* Zero Live Carrier API Disclosure */}
      <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
        <Truck className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong className="text-[#F1F5F9]">Synthetic Operational Tracking (No Live Carrier API):</strong>{' '}
          Pickup dates, reverse transit durations, and warehouse receipts come strictly from v2.1.0
          synthetic Fulfilment &amp; Return records. Scheduled pickup timestamps and live courier
          AWB scan pings are not captured in the synthetic schema and are never fabricated.
        </span>
      </div>

      {/* Ageing Buckets Strip */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
        {view.tracker.ageingDistribution.map((b) => (
          <div
            key={b.bucket}
            className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-3.5 space-y-1"
          >
            <div className="flex items-center justify-between text-[11px] font-mono text-[#8DA0BC]">
              <span>Ageing {b.bucket}</span>
              <Clock className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
            </div>
            <div className="font-mono text-xl font-semibold text-[#F1F5F9] tabular-nums">
              {b.totalRecords}
            </div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">
              <span className="text-[#FCA5A5]">{b.customerReturnRecords} Cust</span> ·{' '}
              <span className="text-[#F5B942]">{b.rtoRecords} RTO</span>
            </div>
          </div>
        ))}
      </div>

      {/* Delay Alert Preset Buttons */}
      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Delay alert filters">
        {presetButtons.map((btn) => {
          const active = delayPreset === btn.id;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => setDelayPreset(btn.id)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'border-[#2DD4BF]/60 bg-[#12B8A6]/15 text-[#F1F5F9]'
                  : btn.alert
                    ? 'border-[#F5B942]/30 bg-[#111B2E] text-[#F5B942] hover:border-[#F5B942]/60'
                    : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
              }`}
            >
              {btn.alert && <AlertTriangle className="h-3 w-3" aria-hidden="true" />}
              <span>{btn.label}</span>
              <span className="font-mono text-[11px] opacity-85 tabular-nums">({btn.count})</span>
            </button>
          );
        })}
      </div>

      {/* Main Reverse Logistics Tracker Table */}
      <DataTable
        state="ready"
        title="Reverse Logistics Operational Tracker"
        description="End-to-end return & RTO milestone tracking with ageing, delay flags, owner, and refund status. Click any row to open the 9-Entity Relational Record Inspector."
        columns={trackerColumns}
        rows={trackerRows}
        rowKey={(row) => row.returnId}
        pageSize={12}
        onRowClick={(row) => {
          const rec = recordById.get(row.returnId);
          if (rec) onSelectRecord(rec);
        }}
        emptyTitle="No tracked reverse shipments match active filters"
        emptyDescription="Clear the delay preset or reset global filters to inspect all reverse logistics records."
        emptyActionLabel="Reset Tracker Filters"
        onEmptyAction={() => {
          setDelayPreset('all');
          onResetFilters();
        }}
        headerActions={
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8DA0BC]">
            <ShieldAlert className="h-3.5 w-3.5 text-[#F5B942]" aria-hidden="true" />
            Click row for 9-entity inspector
          </span>
        }
      />

      {/* Courier Partner Reverse Performance Table */}
      <DataTable
        state="ready"
        title="Courier Partner Reverse Transit & Delay Summary"
        description="Compares Customer-Initiated Return vs. COD RTO volume, average reverse transit duration, SLA outliers (>9–10d), and total reverse logistics cost."
        columns={courierColumns}
        rows={courierRows}
        rowKey={(row) => row.partner}
        pageSize={8}
      />
    </div>
  );
}
