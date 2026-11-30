import React, { useCallback, useMemo, useState } from 'react';
import { ArrowUpRight, BookOpen, Calendar, Database, ExternalLink } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import {
  annotateRelatedLinksForWindow,
  getAnalyticsRepository,
  getRecordWindowContext,
  type AnalyticsDateWindow,
  type AnnotatedRelatedRecordLink,
  type ExecutivePeriodComparisons,
  type RecordWindowContext,
} from '../../analytics';
import {
  getEntityDictionaryEntry,
  getSyntheticDataRepository,
  type EntityKey,
} from '../../data';
import { RecordDetailDrawer, type InspectedRecord } from '../data-ops/RecordDetailDrawer';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

// ============================================================================
// DRILL-DOWN LIST STATE + RELATIONAL RECORD INSPECTOR HOOK
// ============================================================================

export interface DrilldownListRequest {
  title: string;
  subtitle: string;
  entityKey: EntityKey;
  recordIds: string[];
  formulaNote?: string;
}

export function useAnalyticsDrilldown() {
  const repo = useMemo(() => getSyntheticDataRepository(), []);
  const analyticsRepo = useMemo(() => getAnalyticsRepository(), []);
  const indexed = useMemo(() => analyticsRepo.getIndexedDataset(), [analyticsRepo]);
  const { dateRange } = useWorkspace();

  const activeDateWindow = useMemo<AnalyticsDateWindow>(
    () => ({
      startDate: dateRange.startDate,
      endDate: dateRange.endDate,
      label: dateRange.label,
    }),
    [dateRange.startDate, dateRange.endDate, dateRange.label]
  );

  const [listRequest, setListRequest] = useState<DrilldownListRequest | null>(null);
  const [inspected, setInspected] = useState<InspectedRecord | null>(null);
  const [history, setHistory] = useState<InspectedRecord[]>([]);

  const openRecord = useCallback(
    (entityKey: EntityKey, recordId: string) => {
      const record = repo.getRecordById(entityKey, recordId) as unknown as Record<string, unknown> | null;
      if (!record) return;
      setInspected((prev) => {
        if (prev) {
          setHistory((h) => [...h, prev]);
        }
        return { entityKey, recordId, record };
      });
    },
    [repo]
  );

  const openList = useCallback((req: DrilldownListRequest) => {
    setListRequest(req);
  }, []);

  const closeRecord = useCallback(() => {
    setInspected(null);
    setHistory([]);
  }, []);

  const closeList = useCallback(() => {
    setListRequest(null);
  }, []);

  const navigateBackRecord = useCallback(() => {
    setHistory((prev) => {
      if (prev.length === 0) {
        setInspected(null);
        return [];
      }
      const next = prev[prev.length - 1];
      setInspected(next);
      return prev.slice(0, -1);
    });
  }, []);

  const inspectedWindowContext = useMemo<RecordWindowContext | null>(() => {
    if (!inspected) return null;
    return getRecordWindowContext(
      inspected.entityKey,
      inspected.recordId,
      activeDateWindow,
      indexed
    );
  }, [inspected, activeDateWindow, indexed]);

  const relatedLinks = useMemo<AnnotatedRelatedRecordLink[]>(() => {
    if (!inspected) return [];
    const rawLinks = repo.getRelatedRecords(inspected.entityKey, inspected.recordId);
    return annotateRelatedLinksForWindow(rawLinks, activeDateWindow, indexed);
  }, [repo, inspected, activeDateWindow, indexed]);

  return {
    listRequest,
    inspected,
    activeDateWindow,
    inspectedWindowContext,
    historyDepth: history.length,
    relatedLinks,
    openRecord,
    openList,
    closeRecord,
    closeList,
    navigateBackRecord,
  };
}

// ============================================================================
// DRILL-DOWN OVERLAY (List Drawer + Relational RecordDetailDrawer)
// ============================================================================

interface AnalyticsDrilldownOverlayProps {
  drilldown: ReturnType<typeof useAnalyticsDrilldown>;
}

function summarizeRecord(entityKey: EntityKey, rec: Record<string, unknown>): string {
  switch (entityKey) {
    case 'orders':
      return `${String(rec.orderDate)} · ${String(rec.channel)} · ${String(rec.paymentMode)} · ${String(rec.orderStatus)} · ₹${Number(rec.netOrderValue ?? 0).toLocaleString('en-IN')}`;
    case 'returns':
      return `${String(rec.returnInitiatedDate)} · ${String(rec.orderId)} · ${String(rec.returnReasonCategory)} · ${String(rec.qcLifecycleStatus)} · ₹${Number(rec.refundAmount ?? 0).toLocaleString('en-IN')}`;
    case 'customers':
      return `${String(rec.customerType)} · ${String(rec.city)} (${String(rec.cityTier)}) · ${String(rec.eligibleOrderCount)} eligible orders`;
    case 'products':
      return `${String(rec.productName)} · ${String(rec.colour)} · ${String(rec.category)} · ₹${Number(rec.listPrice ?? 0).toLocaleString('en-IN')}`;
    case 'campaigns':
      return `${String(rec.campaignName)} · ${String(rec.platform)} · Spend ₹${Number(rec.spend ?? 0).toLocaleString('en-IN')}`;
    case 'creatives':
      return `${String(rec.creativeName)} · ${String(rec.creativeFormat)} · Claimed ${String(rec.advertisedLaptopClaim)}`;
    case 'supportTickets':
      return `${String(rec.ticketDate)} · ${String(rec.issueCategory)} · ${String(rec.resolutionStatus)} · Order: ${String(rec.orderId ?? 'Unlinked')}`;
    case 'qcInspections':
      return `${String(rec.inspectionDate)} · ${String(rec.returnId)} · ${String(rec.qcGrade)} · ${String(rec.resellableStatus)}`;
    case 'productContentVersions':
      return `${String(rec.channel)} · ${String(rec.productId)} · Claim: ${String(rec.advertisedLaptopCompatibility)} · Status: ${String(rec.contentStatus)}`;
    default:
      return Object.entries(rec)
        .slice(1, 4)
        .map(([k, v]) => `${k}: ${String(v)}`)
        .join(' · ');
  }
}

export function AnalyticsDrilldownOverlay({ drilldown }: AnalyticsDrilldownOverlayProps) {
  const repo = useMemo(() => getSyntheticDataRepository(), []);
  const {
    listRequest,
    inspected,
    activeDateWindow,
    inspectedWindowContext,
    historyDepth,
    relatedLinks,
  } = drilldown;
  const dictEntry = listRequest ? getEntityDictionaryEntry(listRequest.entityKey) : null;

  const listItems = useMemo(() => {
    if (!listRequest) return [];
    const results: { id: string; rec: Record<string, unknown> }[] = [];
    for (const id of listRequest.recordIds.slice(0, 80)) {
      const rec = repo.getRecordById(listRequest.entityKey, id) as unknown as Record<string, unknown> | null;
      if (rec) results.push({ id, rec });
    }
    return results;
  }, [listRequest, repo]);

  return (
    <>
      <Drawer
        open={Boolean(listRequest)}
        onClose={drilldown.closeList}
        widthClass="max-w-xl"
        title={listRequest?.title ?? 'Underlying Synthetic Records'}
        subtitle={listRequest?.subtitle}
        footer={
          <Button variant="primary" size="sm" onClick={drilldown.closeList}>
            Close
          </Button>
        }
      >
        {listRequest && dictEntry && (
          <div className="space-y-4">
            <div className="rounded-md border border-[#94B3DB]/16 bg-[#17243A] px-3.5 py-2.5 text-xs text-[#A8B6CC] space-y-1">
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-[#F1F5F9]">
                  {dictEntry.label} ({listRequest.recordIds.length.toLocaleString('en-IN')} matching records)
                </span>
                <span className="font-mono text-[11px] text-[#2DD4BF]">
                  Showing {listItems.length}
                </span>
              </div>
              <div className="flex items-center gap-1.5 font-mono text-[10.5px] text-[#8DA0BC]">
                <Calendar className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
                <span>
                  Active reporting window: {activeDateWindow.startDate} → {activeDateWindow.endDate} (inclusive)
                </span>
              </div>
              {listRequest.formulaNote && (
                <p className="text-[11.5px] text-[#8DA0BC]">{listRequest.formulaNote}</p>
              )}
            </div>

            {listItems.length === 0 ? (
              <p className="py-6 text-center text-xs text-[#8DA0BC]">
                No underlying records matched this slice.
              </p>
            ) : (
              <ul className="space-y-1.5">
                {listItems.map(({ id, rec }) => (
                  <li key={id}>
                    <button
                      type="button"
                      onClick={() => drilldown.openRecord(listRequest.entityKey, id)}
                      className="group flex w-full items-center justify-between gap-3 rounded-md border border-[#94B3DB]/14 bg-[#17243A] px-3.5 py-2.5 text-left hover:border-[#12B8A6]/40 hover:bg-[#1D2B42] transition-colors cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="font-mono text-xs font-medium text-[#2DD4BF]">{id}</div>
                        <div className="mt-0.5 text-xs text-[#A8B6CC] truncate">
                          {summarizeRecord(listRequest.entityKey, rec)}
                        </div>
                      </div>
                      <ArrowUpRight
                        className="h-3.5 w-3.5 shrink-0 text-[#71829C] group-hover:text-[#2DD4BF]"
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Drawer>

      <RecordDetailDrawer
        inspected={inspected}
        historyDepth={historyDepth}
        relatedLinks={relatedLinks}
        activeDateWindow={activeDateWindow}
        inspectedWindowContext={inspectedWindowContext}
        onClose={drilldown.closeRecord}
        onNavigateBack={drilldown.navigateBackRecord}
        onSelectRelated={drilldown.openRecord}
      />
    </>
  );
}

// ============================================================================
// MODULE PROVENANCE BAR (Subtle, Honest, Single-Line)
// ============================================================================

interface ModuleProvenanceBarProps {
  datasetVersion: string;
  seed: string;
  startDate: string;
  endDate: string;
  matchedOrders: number;
  comparison?: ExecutivePeriodComparisons;
  extraNote?: string;
}

export function ModuleProvenanceBar({
  datasetVersion,
  seed,
  startDate,
  endDate,
  matchedOrders,
  comparison,
  extraNote,
}: ModuleProvenanceBarProps) {
  const { navigateToModule } = useRouter();

  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 rounded-md border border-[#94B3DB]/12 bg-[#111B2E]/90 px-3.5 py-2 text-[11.5px] text-[#8DA0BC]">
      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
        <span className="inline-flex items-center gap-1.5 font-medium text-[#CBD5E1]">
          <Database className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
          <span>Synthetic Prototype Data</span>
        </span>
        <span aria-hidden="true" className="text-[#4B5F7E]">·</span>
        <span className="font-mono text-[11px] tabular-nums">
          v{datasetVersion} ({seed})
        </span>
        <span aria-hidden="true" className="text-[#4B5F7E]">·</span>
        <span className="font-mono text-[11px] tabular-nums text-[#A8B6CC]">
          {startDate} → {endDate} ({matchedOrders.toLocaleString('en-IN')} orders)
        </span>
        {comparison && (
          <>
            <span aria-hidden="true" className="text-[#4B5F7E]">·</span>
            <span className="text-[11px]">
              {comparison.comparableWindowAvailable && comparison.previousWindow
                ? `Prior comparison: ${comparison.previousWindow.startDate} → ${comparison.previousWindow.endDate}`
                : comparison.incompletenessNote ?? 'Prior window unavailable'}
            </span>
          </>
        )}
        {extraNote && (
          <>
            <span aria-hidden="true" className="text-[#4B5F7E]">·</span>
            <span className="text-[11px] text-[#F5B942]">{extraNote}</span>
          </>
        )}
      </div>

      <div className="flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={() => navigateToModule('settings-governance')}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A8B6CC] hover:text-[#2DD4BF] transition-colors cursor-pointer"
        >
          <BookOpen className="h-3 w-3" aria-hidden="true" />
          <span>Formulas & Reconciliation</span>
        </button>
        <button
          type="button"
          onClick={() => navigateToModule('data-integrations')}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#A8B6CC] hover:text-[#2DD4BF] transition-colors cursor-pointer"
        >
          <span>Data Ops</span>
          <ExternalLink className="h-3 w-3" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
