import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, ShieldAlert, ShieldCheck, Users } from 'lucide-react';
import type {
  OperationalReturnRecord,
  OperationsIntelligenceView,
  QcComparisonRow,
  QcInspectionDetailRecord,
} from '../../analytics';
import { HorizontalComparisonChart } from '../charts/AnalyticsCharts';
import { ChartContainer } from '../ui/ChartContainer';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { KpiCard } from '../ui/KpiCard';

interface WarehouseQcPanelProps {
  view: OperationsIntelligenceView;
  recordById: Map<string, OperationalReturnRecord>;
  onSelectRecord: (record: OperationalReturnRecord) => void;
}

interface QcTableRow extends Record<string, unknown> {
  rowKey: string;
  inspectionIdDisplay: string;
  returnId: string;
  orderId: string;
  productLabel: string;
  sku: string;
  variant: string;
  channel: string;
  returnType: string;
  receiptDate: string;
  inspectionDate: string;
  turnaroundDisplay: string;
  inspectorName: string;
  inspectionStatus: string;
  qcGrade: string;
  productCondition: string;
  packagingCondition: string;
  tagsIntact: string;
  zipperAndStitchingCondition: string;
  laptopCompartmentCondition: string;
  damageCategory: string;
  damageInTransitLabel: string;
  finalRecommendation: string;
}

interface ComparisonTableRow extends Record<string, unknown> {
  key: string;
  label: string;
  sublabel: string;
  physicallyReceived: number;
  inspectedCount: number;
  pendingQcCount: number;
  gradeAPctVal: number;
  gradeAPctFormatted: string;
  gradeBPctVal: number;
  gradeBPctFormatted: string;
  nonResellablePctVal: number;
  nonResellablePctFormatted: string;
  damageInTransitFormatted: string;
  avgTurnaroundFormatted: string;
  splitLabel: string;
}

interface InspectorTableRow extends Record<string, unknown> {
  inspectorName: string;
  inspectedRecords: number;
  inspectedUnits: number;
  gradeACount: number;
  gradeBCount: number;
  nonResellableCount: number;
  gradeAPctFormatted: string;
  avgTurnaroundFormatted: string;
}

function mapComparisonRows(rows: QcComparisonRow[]): ComparisonTableRow[] {
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    sublabel: r.sublabel,
    physicallyReceived: r.physicallyReceived,
    inspectedCount: r.inspectedCount,
    pendingQcCount: r.pendingQcCount,
    gradeAPctVal: r.gradeAPct.value ?? -1,
    gradeAPctFormatted: r.gradeAPct.formatted,
    gradeBPctVal: r.gradeBPct.value ?? -1,
    gradeBPctFormatted: r.gradeBPct.formatted,
    nonResellablePctVal: r.nonResellablePct.value ?? -1,
    nonResellablePctFormatted: r.nonResellablePct.formatted,
    damageInTransitFormatted: r.damageInTransitRate.formatted,
    avgTurnaroundFormatted: r.avgTurnaroundDays.formatted,
    splitLabel: `${r.customerReturnInspected} Cust · ${r.rtoInspected} RTO`,
  }));
}

export function WarehouseQcPanel({
  view,
  recordById,
  onSelectRecord,
}: WarehouseQcPanelProps) {
  const [comparisonSlice, setComparisonSlice] = useState<'product' | 'channel' | 'inspector'>('product');
  const [gradeFilter, setGradeFilter] = useState<string>('all');

  const { summary, inspections, defectDistribution, byProduct, byChannel, byInspector } =
    view.qcWorkspace;

  const filteredInspections = useMemo(
    () =>
      inspections.filter((q) => {
        if (gradeFilter === 'all') return true;
        return q.qcGrade === gradeFilter;
      }),
    [inspections, gradeFilter]
  );

  const inspectionRows = useMemo<QcTableRow[]>(
    () =>
      filteredInspections.map((q: QcInspectionDetailRecord) => ({
        rowKey: q.inspectionId ?? `PENDING-${q.returnId}`,
        inspectionIdDisplay: q.inspectionId ?? 'Pending QC',
        returnId: q.returnId,
        orderId: q.orderId,
        productLabel: q.productName,
        sku: q.sku,
        variant: q.variant,
        channel: q.channel,
        returnType: q.returnType,
        receiptDate: q.receiptDate ?? '—',
        inspectionDate: q.inspectionDate ?? 'Uninspected',
        turnaroundDisplay: q.turnaroundDays !== null ? `${q.turnaroundDays}d` : 'Pending',
        inspectorName: q.inspectorName,
        inspectionStatus: q.inspectionStatus,
        qcGrade: q.qcGrade,
        productCondition: q.productCondition,
        packagingCondition: q.packagingCondition,
        tagsIntact: q.tagsIntact,
        zipperAndStitchingCondition: q.zipperAndStitchingCondition,
        laptopCompartmentCondition: q.laptopCompartmentCondition,
        damageCategory: q.damageCategory,
        damageInTransitLabel: q.damageInTransit ? 'Yes — Transit Damage' : 'No',
        finalRecommendation: q.finalRecommendation,
      })),
    [filteredInspections]
  );

  const inspectionColumns = useMemo<DataTableColumn<QcTableRow>[]>(
    () => [
      {
        key: 'inspectionIdDisplay',
        label: 'QC ID / Return',
        render: (_v, row) => (
          <div className="min-w-[116px]">
            <div
              className={
                row.inspectionStatus === 'Completed'
                  ? 'font-mono text-xs text-[#2DD4BF]'
                  : 'font-mono text-xs italic text-[#F5B942]'
              }
            >
              {row.inspectionIdDisplay}
            </div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">
              {row.returnId} · {row.orderId}
            </div>
          </div>
        ),
      },
      {
        key: 'productLabel',
        label: 'SKU & Channel',
        render: (_v, row) => (
          <div className="min-w-[162px] max-w-[210px] whitespace-normal">
            <div className="text-xs text-[#F1F5F9] leading-snug">{row.productLabel}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">
              {row.sku} · {row.channel} · {row.returnType === 'Courier RTO' ? 'RTO' : 'Cust Ret'}
            </div>
          </div>
        ),
      },
      {
        key: 'qcGrade',
        label: 'QC Outcome',
        render: (_v, row) => (
          <div className="min-w-[125px]">
            <div
              className={
                row.qcGrade === 'Grade A'
                  ? 'font-mono text-xs font-semibold text-[#2DD4BF]'
                  : row.qcGrade === 'Grade B'
                    ? 'font-mono text-xs font-semibold text-[#F5B942]'
                    : row.qcGrade === 'Non-Resellable'
                      ? 'font-mono text-xs font-semibold text-[#FCA5A5]'
                      : 'font-mono text-xs italic text-[#A5B4FC]'
              }
            >
              {row.qcGrade}
            </div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">
              Tags: {row.tagsIntact}
            </div>
          </div>
        ),
      },
      {
        key: 'receiptDate',
        label: 'Dates & Turnaround',
        render: (_v, row) => (
          <div className="min-w-[140px] font-mono text-[10.5px]">
            <div className="text-[#CBD5E1]">Dock: {row.receiptDate}</div>
            <div className="text-[#8DA0BC]">
              QC: {row.inspectionDate} ({row.turnaroundDisplay})
            </div>
          </div>
        ),
      },
      {
        key: 'damageCategory',
        label: 'Condition & Defect Checks',
        render: (_v, row) => (
          <div className="min-w-[188px] max-w-[240px] whitespace-normal text-[11px]">
            <div className="text-[#F1F5F9] font-medium">{row.damageCategory}</div>
            <div className="text-[#8DA0BC] line-clamp-1">Zipper/Seam: {row.zipperAndStitchingCondition}</div>
            <div className="text-[#7E92AF] line-clamp-1">Sleeve: {row.laptopCompartmentCondition}</div>
          </div>
        ),
      },
      {
        key: 'damageInTransitLabel',
        label: 'Transit Damage',
        render: (v) => (
          <span
            className={
              String(v).startsWith('Yes')
                ? 'font-mono text-xs font-semibold text-[#FCA5A5]'
                : 'font-mono text-xs text-[#7E92AF]'
            }
          >
            {String(v)}
          </span>
        ),
      },
      {
        key: 'inspectorName',
        label: 'Inspector & Recommendation',
        render: (_v, row) => (
          <div className="min-w-[180px] max-w-[240px] whitespace-normal">
            <div className="text-[11px] text-[#CBD5E1]">{row.inspectorName}</div>
            <div className="text-[10.5px] text-[#5EEAD4] line-clamp-2">
              {row.finalRecommendation}
            </div>
          </div>
        ),
      },
    ],
    []
  );

  const comparisonRows = useMemo(
    () => (comparisonSlice === 'product' ? mapComparisonRows(byProduct) : mapComparisonRows(byChannel)),
    [comparisonSlice, byProduct, byChannel]
  );

  const comparisonColumns = useMemo<DataTableColumn<ComparisonTableRow>[]>(
    () => [
      {
        key: 'label',
        label: comparisonSlice === 'product' ? 'Product / SKU' : 'Sales Channel',
        render: (_v, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">{row.label}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">{row.sublabel}</div>
          </div>
        ),
      },
      {
        key: 'inspectedCount',
        label: 'Insp. / Pend',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-xs tabular-nums whitespace-nowrap">
            <span className="text-[#F1F5F9] font-semibold">{row.inspectedCount}</span>
            <span className="text-[#4B5F7E]"> / </span>
            <span className="text-[#A5B4FC]">{row.pendingQcCount}</span>
          </span>
        ),
      },
      {
        key: 'gradeAPctVal',
        label: 'Grade A',
        align: 'right',
        render: (_v, row) => <span className="font-mono text-[#2DD4BF]">{row.gradeAPctFormatted}</span>,
      },
      {
        key: 'gradeBPctVal',
        label: 'Grade B',
        align: 'right',
        render: (_v, row) => <span className="font-mono text-[#F5B942]">{row.gradeBPctFormatted}</span>,
      },
      {
        key: 'nonResellablePctVal',
        label: 'Non-Resell.',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-[#FCA5A5]">{row.nonResellablePctFormatted}</span>
        ),
      },
      {
        key: 'damageInTransitFormatted',
        label: 'Transit Dmg',
        align: 'right',
        render: (v) => <span className="font-mono text-[#CBD5E1]">{String(v)}</span>,
      },
      {
        key: 'avgTurnaroundFormatted',
        label: 'Turnaround',
        align: 'right',
        render: (v) => <span className="font-mono text-[#A5B4FC]">{String(v)}</span>,
      },
      {
        key: 'splitLabel',
        label: 'Split',
        render: (v) => <span className="font-mono text-[11px] text-[#8DA0BC] whitespace-nowrap">{String(v)}</span>,
      },
    ],
    [comparisonSlice]
  );

  const inspectorRows = useMemo<InspectorTableRow[]>(
    () =>
      byInspector.map((i) => ({
        inspectorName: i.inspectorName,
        inspectedRecords: i.inspectedRecords,
        inspectedUnits: i.inspectedUnits,
        gradeACount: i.gradeACount,
        gradeBCount: i.gradeBCount,
        nonResellableCount: i.nonResellableCount,
        gradeAPctFormatted: i.gradeAPct.formatted,
        avgTurnaroundFormatted: i.avgTurnaroundDays.formatted,
      })),
    [byInspector]
  );

  const inspectorColumns = useMemo<DataTableColumn<InspectorTableRow>[]>(
    () => [
      {
        key: 'inspectorName',
        label: 'Warehouse QC Inspector (Simulated Assignment)',
        render: (v) => <span className="font-medium text-[#F1F5F9]">{String(v)}</span>,
      },
      {
        key: 'inspectedRecords',
        label: 'Completed Inspections',
        align: 'right',
        render: (v) => <span className="font-mono font-semibold">{Number(v)}</span>,
      },
      {
        key: 'inspectedUnits',
        label: 'Units Graded',
        align: 'right',
        render: (v) => <span className="font-mono">{Number(v)}</span>,
      },
      {
        key: 'gradeACount',
        label: 'Grade A',
        align: 'right',
        render: (v) => <span className="font-mono text-[#2DD4BF]">{Number(v)}</span>,
      },
      {
        key: 'gradeBCount',
        label: 'Grade B',
        align: 'right',
        render: (v) => <span className="font-mono text-[#F5B942]">{Number(v)}</span>,
      },
      {
        key: 'nonResellableCount',
        label: 'Non-Resellable',
        align: 'right',
        render: (v) => <span className="font-mono text-[#FCA5A5]">{Number(v)}</span>,
      },
      {
        key: 'gradeAPctFormatted',
        label: 'Grade A Share',
        align: 'right',
        render: (v) => <span className="font-mono text-[#5EEAD4]">{String(v)}</span>,
      },
      {
        key: 'avgTurnaroundFormatted',
        label: 'Avg Turnaround',
        align: 'right',
        render: (v) => <span className="font-mono text-[#A5B4FC]">{String(v)}</span>,
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* QC Denominator & Non-Inference Guardrail */}
      <div className="rounded-lg border border-[#12B8A6]/28 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
        <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong className="text-[#F1F5F9]">QC Governance &amp; Non-Inference Rule:</strong>{' '}
          <span className="font-mono text-[#A5B4FC]">{summary.qcPendingRecords}</span> physically
          received records are currently <strong className="text-[#F1F5F9]">QC Pending / Uninspected</strong>{' '}
          and are strictly excluded from all Grade A / B / Non-Resellable and Damage-in-Transit
          denominators. No product defect is inferred merely because a return was initiated.
        </span>
      </div>

      {/* 4 Headline QC KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          state="ready"
          label="QC Completion Rate"
          value={summary.qcCompletionRate.formatted}
          unitHint="Received Basis"
          comparisonHint={`${summary.qcCompletedRecords} inspected / ${summary.physicallyReceivedRecords} received`}
          footnote={`${summary.qcPendingRecords} awaiting QC (${summary.pendingQcUnits} units)`}
          tone="teal"
          iconName="CheckCircle2"
        />
        <KpiCard
          state="ready"
          label="Grade A — Resellable as New"
          value={summary.gradeARate.formatted}
          unitHint={`${summary.gradeAUnits} Units`}
          comparisonHint={`${summary.gradeARecords} / ${summary.qcCompletedRecords} completed inspections`}
          footnote="Unused, tags intact; requires restocking verification"
          tone="teal"
          iconName="CheckCircle2"
        />
        <KpiCard
          state="ready"
          label="Avg QC Turnaround Time"
          value={summary.avgQcTurnaroundDays.formatted}
          unitHint="Dock → Graded"
          comparisonHint={`Grade B: ${summary.gradeBRate.formatted} · Non-Resellable: ${summary.nonResellableRate.formatted}`}
          footnote="Excludes pending/uninspected returns"
          tone="indigo"
          iconName="Clock"
        />
        <KpiCard
          state="ready"
          label="Damage-in-Transit Rate"
          value={summary.damageInTransitRate.formatted}
          unitHint={`${summary.damageInTransitRecords} Inspected`}
          comparisonHint="Transcript benchmark: ~4–5% (reference only)"
          footnote="Transit Water Damage or Damaged-in-Transit inspected items"
          tone="crimson"
          iconName="ShieldAlert"
        />
      </div>

      {/* QC Grade Outcome Cards + Defect Category Chart */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5 space-y-3">
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-4 space-y-2.5 text-xs">
            <div className="flex items-center gap-2 font-display text-sm font-semibold text-[#F1F5F9]">
              <ClipboardCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              Canonical QC Grading Outcomes
            </div>
            <div className="rounded border border-[#12B8A6]/30 bg-[#111B2E] p-3">
              <div className="flex justify-between font-mono text-xs text-[#2DD4BF] font-semibold">
                <span>Grade A — Resellable as New</span>
                <span>
                  {summary.gradeARecords} ({summary.gradeARate.formatted})
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#A8B6CC]">
                Unused, tags intact, zero material damage. Eligible for primary inventory only after
                restocking verification.
              </p>
            </div>
            <div className="rounded border border-[#F5B942]/30 bg-[#111B2E] p-3">
              <div className="flex justify-between font-mono text-xs text-[#F5B942] font-semibold">
                <span>Grade B — Refurbishment / Outlet</span>
                <span>
                  {summary.gradeBRecords} ({summary.gradeBRate.formatted})
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#A8B6CC]">
                Recoverable cosmetic/packaging defects routed to refurbishment or seconds sale (40%
                COGS impairment per FIN-ASSUMP-03).
              </p>
            </div>
            <div className="rounded border border-[#EF4444]/30 bg-[#111B2E] p-3">
              <div className="flex justify-between font-mono text-xs text-[#FCA5A5] font-semibold">
                <span>Non-Resellable — Write-Off / Disposal</span>
                <span>
                  {summary.nonResellableRecords} ({summary.nonResellableRate.formatted})
                </span>
              </div>
              <p className="mt-1 text-[11px] text-[#A8B6CC]">
                Cannot reasonably be sold as new or seconds (100% historical COGS write-off per
                FIN-ASSUMP-03).
              </p>
            </div>
            <div className="rounded border border-[#818CF8]/30 bg-[#111B2E] p-3">
              <div className="flex justify-between font-mono text-xs text-[#A5B4FC] font-semibold">
                <span>QC Pending / Uninspected</span>
                <span>{summary.qcPendingRecords} (Excluded from %)</span>
              </div>
              <p className="mt-1 text-[11px] text-[#A8B6CC]">
                Physically received at dock; never counted in QC pass/fail rates or defect totals.
              </p>
            </div>
          </div>
        </div>

        <div className="xl:col-span-7">
          <ChartContainer
            state={summary.qcCompletedRecords > 0 ? 'ready' : 'empty'}
            title="QC Defect & Condition Category Distribution (Inspected Records Only)"
            subtitle="Separates mint-condition Grade A returns from packaging wear, scuffs, zipper/stitching defects, and transit water damage."
            metaLabel={`${summary.qcCompletedRecords} inspected`}
          >
            <HorizontalComparisonChart
              items={defectDistribution.map((d) => ({
                id: d.damageCategory,
                label: d.damageCategory,
                sublabel: `${d.units} units · ${d.customerReturnRecords} Cust Return · ${d.rtoRecords} COD RTO`,
                value: d.records,
                formattedValue: `${d.records}`,
                secondaryValue:
                  d.shareOfInspectedPct !== null ? `${d.shareOfInspectedPct.toFixed(1)}%` : 'N/A',
                tone:
                  d.damageCategory === 'None (Mint Condition)'
                    ? 'teal'
                    : d.damageCategory === 'Transit Water Damage' ||
                        d.damageCategory === 'Fabric Tear / Stain'
                      ? 'crimson'
                      : d.damageCategory === 'Zipper / Strap Defect'
                        ? 'amber'
                        : 'indigo',
              }))}
            />
          </ChartContainer>
        </div>
      </div>

      {/* Product / Channel / Inspector Comparison Switcher */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#F1F5F9]">
            <Users className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span>QC Benchmark Dimension:</span>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="QC comparison dimension">
            {(
              [
                { id: 'product', label: 'By Product / SKU' },
                { id: 'channel', label: 'By Sales Channel' },
                { id: 'inspector', label: 'By Inspector Workload' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setComparisonSlice(opt.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  comparisonSlice === opt.id
                    ? 'border-[#2DD4BF]/60 bg-[#12B8A6]/15 text-[#F1F5F9]'
                    : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {comparisonSlice === 'inspector' ? (
          <DataTable
            state="ready"
            title="Warehouse QC Inspector Workload & Turnaround (Simulated Assignment)"
            description="Deterministic inspector workload distribution (labelled simulated because v2.1.0 QcInspection does not store inspector names)."
            columns={inspectorColumns}
            rows={inspectorRows}
            rowKey={(r) => r.inspectorName}
            pageSize={8}
          />
        ) : (
          <DataTable
            state="ready"
            title={
              comparisonSlice === 'product'
                ? 'Product / SKU-Level QC Grade Comparison'
                : 'Channel-Level QC Grade Comparison'
            }
            description="All percentages use Completed QC Inspections as denominator; QC Pending items are displayed separately."
            columns={comparisonColumns}
            rows={comparisonRows}
            rowKey={(r) => r.key}
            pageSize={10}
          />
        )}
      </div>

      {/* Inspection Ledger with Grade Quick-Filter */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label="QC grade filter">
          {['all', 'Grade A', 'Grade B', 'Non-Resellable', 'QC Pending / Uninspected'].map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => setGradeFilter(g)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                gradeFilter === g
                  ? 'border-[#2DD4BF]/60 bg-[#12B8A6]/15 text-[#F1F5F9]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
              }`}
            >
              {g === 'all' ? `All Received (${inspections.length})` : g}
            </button>
          ))}
        </div>

        <DataTable
          state="ready"
          title="Warehouse QC & Physical Inspection Register"
          description="Includes physically received completed inspections and QC Pending dock records. Click any row to open the full 9-Entity Relational Inspector."
          columns={inspectionColumns}
          rows={inspectionRows}
          rowKey={(r) => r.rowKey}
          pageSize={10}
          onRowClick={(row) => {
            const rec = recordById.get(row.returnId);
            if (rec) onSelectRecord(rec);
          }}
        />
      </div>
    </div>
  );
}
