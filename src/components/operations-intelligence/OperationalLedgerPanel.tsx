import React, { useMemo } from 'react';
import { AlertTriangle, ArrowUpRight, ShieldAlert } from 'lucide-react';
import {
  formatInrExact,
  type OperationalInvestigationAction,
  type OperationalReturnRecord,
  type OperationsHandoffLink,
  type OperationsIntelligenceView,
} from '../../analytics';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface OperationalLedgerPanelProps {
  view: OperationsIntelligenceView;
  records: OperationalReturnRecord[];
  onSelectRecord: (record: OperationalReturnRecord) => void;
  onCrossModuleHandoff: (link: OperationsHandoffLink) => void;
  onResetFilters: () => void;
}

interface AlertRow extends Record<string, unknown> {
  id: string;
  priority: OperationalInvestigationAction['priority'];
  priorityScore: number;
  category: string;
  issueTitle: string;
  evidentialClass: OperationalInvestigationAction['evidentialClass'];
  affectedRecords: number;
  affectedUnits: number;
  evidence: string;
  exposureSummary: string;
  confidence: string;
  recommendedNextAction: string;
  responsibleTeam: string;
  destinationLabel: string;
}

interface LedgerRow extends Record<string, unknown> {
  returnId: string;
  orderId: string;
  customerName: string;
  customerId: string;
  sku: string;
  productName: string;
  channel: string;
  returnType: string;
  returnReasonCategory: string;
  courierPartner: string;
  pickupDateDisplay: string;
  warehouseReceiptDisplay: string;
  qcStatus: string;
  qcGradeDisplay: string;
  inventoryDisposition: string;
  refundStatus: string;
  totalReverseCost: number;
  totalElapsedDays: number;
  daysInCurrentStage: number;
  assignedOwner: string;
  isUserModified: boolean;
}

export function OperationalLedgerPanel({
  view,
  records,
  onSelectRecord,
  onCrossModuleHandoff,
  onResetFilters,
}: OperationalLedgerPanelProps) {
  const recordById = useMemo(() => {
    const map = new Map<string, OperationalReturnRecord>();
    for (const r of records) map.set(r.returnId, r);
    return map;
  }, [records]);

  const alertById = useMemo(() => {
    const map = new Map<string, OperationalInvestigationAction>();
    for (const a of view.alerts) map.set(a.id, a);
    return map;
  }, [view.alerts]);

  const alertRows = useMemo<AlertRow[]>(
    () =>
      view.alerts.map((a) => ({
        id: a.id,
        priority: a.priority,
        priorityScore: a.priorityScore,
        category: a.category,
        issueTitle: a.issueTitle,
        evidentialClass: a.evidentialClass,
        affectedRecords: a.affectedRecords,
        affectedUnits: a.affectedUnits,
        evidence: a.evidence,
        exposureSummary: a.exposureSummary,
        confidence: a.confidence,
        recommendedNextAction: a.recommendedNextAction,
        responsibleTeam: a.responsibleTeam,
        destinationLabel: a.handoff.label,
      })),
    [view.alerts]
  );

  const alertColumns = useMemo<DataTableColumn<AlertRow>[]>(
    () => [
      {
        key: 'priorityScore',
        label: 'Priority',
        render: (_v, row) => (
          <div className="min-w-[84px]">
            <div
              className={
                row.priority.startsWith('P1')
                  ? 'font-mono text-xs font-semibold text-[#FCA5A5] whitespace-nowrap'
                  : row.priority.startsWith('P2')
                    ? 'font-mono text-xs font-semibold text-[#F5B942] whitespace-nowrap'
                    : 'font-mono text-xs text-[#A5B4FC] whitespace-nowrap'
              }
            >
              {row.priority}
            </div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">Score {row.priorityScore}</div>
          </div>
        ),
      },
      {
        key: 'issueTitle',
        label: 'Operational Issue & Evidential Class',
        render: (_v, row) => (
          <div className="min-w-[165px] max-w-[240px] whitespace-normal">
            <div className="text-xs font-semibold text-[#F1F5F9] leading-snug">{row.issueTitle}</div>
            <div className="mt-0.5 font-mono text-[10.5px] text-[#2DD4BF]">
              {row.category} · {row.evidentialClass} ({row.confidence})
            </div>
          </div>
        ),
      },
      {
        key: 'affectedRecords',
        label: 'Scope',
        align: 'right',
        render: (_v, row) => (
          <div className="font-mono text-xs tabular-nums whitespace-nowrap">
            <div className="text-[#F1F5F9] font-semibold">{row.affectedRecords} rec</div>
            <div className="text-[10.5px] text-[#8DA0BC]">{row.affectedUnits} units</div>
          </div>
        ),
      },
      {
        key: 'evidence',
        label: 'Evidence & Exposure',
        render: (_v, row) => (
          <div className="min-w-[160px] max-w-[230px] whitespace-normal text-[11px]">
            <div className="text-[#CBD5E1] line-clamp-2">{row.evidence}</div>
            <div className="mt-0.5 font-mono text-[#F5B942]">{row.exposureSummary}</div>
          </div>
        ),
      },
      {
        key: 'recommendedNextAction',
        label: 'Recommended Action & Team',
        render: (_v, row) => (
          <div className="min-w-[155px] max-w-[215px] whitespace-normal text-[11px]">
            <div className="text-[#5EEAD4] line-clamp-2">{row.recommendedNextAction}</div>
            <div className="mt-0.5 text-[#8DA0BC]">{row.responsibleTeam}</div>
          </div>
        ),
      },
      {
        key: 'destinationLabel',
        label: 'Handoff',
        sortable: false,
        render: (_v, row) => (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              const action = alertById.get(row.id);
              if (action) onCrossModuleHandoff(action.handoff);
            }}
            className="inline-flex items-center gap-1 rounded border border-[#2DD4BF]/40 bg-[#12B8A6]/12 px-2 py-1 text-[11px] font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/22 whitespace-nowrap cursor-pointer"
          >
            <span>{row.destinationLabel}</span>
            <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
          </button>
        ),
      },
    ],
    [alertById, onCrossModuleHandoff]
  );

  const ledgerRows = useMemo<LedgerRow[]>(
    () =>
      records.map((r) => ({
        returnId: r.returnId,
        orderId: r.orderId,
        customerName: r.customerName,
        customerId: r.customerId,
        sku: r.sku,
        productName: r.productName,
        channel: r.channel,
        returnType: r.returnType,
        returnReasonCategory: r.returnReasonCategory,
        courierPartner: r.courierPartner,
        pickupDateDisplay: r.actualPickupDate ?? 'Pending',
        warehouseReceiptDisplay: r.warehouseReceiptDate ?? 'Unreceived',
        qcStatus: r.qcStatus,
        qcGradeDisplay: r.qcGrade ?? 'Uninspected',
        inventoryDisposition: r.inventoryDisposition,
        refundStatus: r.refundStatus,
        totalReverseCost: r.totalReverseCost,
        totalElapsedDays: r.totalElapsedDays,
        daysInCurrentStage: r.daysInCurrentStage,
        assignedOwner: r.assignedOwner,
        isUserModified: r.isUserModified,
      })),
    [records]
  );

  const ledgerColumns = useMemo<DataTableColumn<LedgerRow>[]>(
    () => [
      {
        key: 'returnId',
        label: 'Return / Order',
        render: (_v, row) => (
          <div className="min-w-[110px]">
            <div className="font-mono text-xs text-[#2DD4BF]">{row.returnId}</div>
            <div className="font-mono text-[10.5px] text-[#8DA0BC]">{row.orderId}</div>
          </div>
        ),
      },
      {
        key: 'customerName',
        label: 'Customer & SKU',
        render: (_v, row) => (
          <div className="min-w-[155px] max-w-[205px] whitespace-normal">
            <div className="text-xs text-[#F1F5F9]">{row.customerName}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">
              {row.sku} · {row.channel}
            </div>
          </div>
        ),
      },
      {
        key: 'returnType',
        label: 'Type & Reason',
        render: (_v, row) => (
          <div className="min-w-[152px] max-w-[200px] whitespace-normal">
            <div
              className={
                row.returnType === 'Courier RTO'
                  ? 'text-xs font-semibold text-[#F5B942]'
                  : 'text-xs font-medium text-[#FCA5A5]'
              }
            >
              {row.returnType === 'Courier RTO' ? 'Courier COD RTO' : 'Customer Return'}
            </div>
            <div className="text-[10.5px] text-[#CBD5E1] line-clamp-1">
              {row.returnReasonCategory}
            </div>
          </div>
        ),
      },
      {
        key: 'courierPartner',
        label: 'Courier / Pickup / Dock',
        render: (_v, row) => (
          <div className="min-w-[150px] font-mono text-[10.5px]">
            <div className="text-[#CBD5E1]">{row.courierPartner}</div>
            <div className="text-[#8DA0BC]">
              Pick: {row.pickupDateDisplay} · Dock: {row.warehouseReceiptDisplay}
            </div>
          </div>
        ),
      },
      {
        key: 'qcGradeDisplay',
        label: 'QC Status & Grade',
        render: (_v, row) => (
          <div className="min-w-[125px]">
            <div
              className={
                row.qcGradeDisplay === 'Grade A'
                  ? 'font-mono text-xs font-semibold text-[#2DD4BF]'
                  : row.qcGradeDisplay === 'Grade B'
                    ? 'font-mono text-xs font-semibold text-[#F5B942]'
                    : row.qcGradeDisplay === 'Non-Resellable'
                      ? 'font-mono text-xs font-semibold text-[#FCA5A5]'
                      : 'font-mono text-xs italic text-[#A5B4FC]'
              }
            >
              {row.qcGradeDisplay}
            </div>
            <div className="text-[10.5px] text-[#8DA0BC]">{row.qcStatus}</div>
          </div>
        ),
      },
      {
        key: 'inventoryDisposition',
        label: 'Disposition & Refund',
        render: (_v, row) => (
          <div className="min-w-[170px] max-w-[215px] whitespace-normal">
            <div className="text-[11px] text-[#F1F5F9] line-clamp-1">{row.inventoryDisposition}</div>
            <div className="text-[10.5px] text-[#8DA0BC] line-clamp-1">{row.refundStatus}</div>
          </div>
        ),
      },
      {
        key: 'totalReverseCost',
        label: 'Rev. Cost',
        align: 'right',
        render: (v) => (
          <span className="font-mono text-xs text-[#E2E8F0] tabular-nums">
            {formatInrExact(Number(v))}
          </span>
        ),
      },
      {
        key: 'totalElapsedDays',
        label: 'Ageing & Owner',
        render: (_v, row) => (
          <div className="min-w-[135px]">
            <div className="font-mono text-xs text-[#CBD5E1] tabular-nums">
              {row.totalElapsedDays}d ({row.daysInCurrentStage}d stage)
            </div>
            <div className="text-[10.5px] text-[#8DA0BC] truncate">
              {row.assignedOwner}
              {row.isUserModified ? ' *' : ''}
            </div>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Non-Causality & Evidential Classification Notice */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
        <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong className="text-[#F1F5F9]">Explainable Operational Prioritisation:</strong> Ranked
          alerts below are generated deterministically from the active filtered population. Every
          alert explicitly declares whether it is a{' '}
          <strong className="text-[#2DD4BF]">Verified Synthetic Observation</strong>,{' '}
          <strong className="text-[#F5B942]">Hypothesis</strong>, or{' '}
          <strong className="text-[#A5B4FC]">Recommended Investigation</strong> — never asserting
          unproven causation.
        </span>
      </div>

      {/* Ranked Operational Investigation & Alerts Table */}
      <DataTable
        state="ready"
        title="Ranked Operational Investigation & Alert Queue"
        description="Deterministic priority scoring across pickup/transit/receipt delays, QC backlog, Grade B & transit-damage concentrations, SKU defects, inventory blockage, refund delays, and Commuter 28L overlap."
        columns={alertColumns}
        rows={alertRows}
        rowKey={(r) => r.id}
        pageSize={10}
        onRowClick={(row) => {
          const action = alertById.get(row.id);
          if (action && action.sampleReturnIds[0]) {
            const rec = recordById.get(action.sampleReturnIds[0]);
            if (rec) onSelectRecord(rec);
          }
        }}
        headerActions={
          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#F5B942]">
            <ShieldAlert className="h-3.5 w-3.5" aria-hidden="true" />
            {view.alerts.length} prioritized actions
          </span>
        }
      />

      {/* Full Operational Investigation Ledger */}
      <DataTable
        state="ready"
        title="Operational Investigation Ledger (9-Entity Relational Spine)"
        description="Every return and COD RTO line in the active window. Click any row to open the Relational Record Inspector linking Order, Customer, SKU, Line Item, Return, Reverse Logistics, QC Inspection, Inventory Disposition, and Refund."
        columns={ledgerColumns}
        rows={ledgerRows}
        rowKey={(r) => r.returnId}
        pageSize={12}
        onRowClick={(row) => {
          const rec = recordById.get(row.returnId);
          if (rec) onSelectRecord(rec);
        }}
        emptyTitle="No operational ledger records match active filters"
        emptyDescription="Broaden the reporting window or clear filters to inspect all operational return and RTO records."
        emptyActionLabel="Reset Filters"
        onEmptyAction={onResetFilters}
      />
    </div>
  );
}
