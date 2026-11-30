import React, { useMemo, useState } from 'react';
import { AlertTriangle, ArrowUpRight, GitBranch, ShieldAlert } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  type DiscoveryInvestigationCase,
  type MarketingProfitabilityView,
  type MarketingReturnChainRow,
  type NonCausalSignalLabel,
} from '../../analytics';
import type { EntityKey } from '../../data';
import type { ModuleId } from '../../types/platform';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface MarketingReturnInvestigationPanelProps {
  view: MarketingProfitabilityView;
  searchQuery: string;
  onInspectRecord: (entityKey: EntityKey, recordId: string) => void;
  onInspectList: (opts: {
    title: string;
    subtitle: string;
    entityKey: EntityKey;
    recordIds: string[];
  }) => void;
  onNavigateWithContext: (
    targetModule: ModuleId,
    context: {
      label: string;
      channel?: string;
      productName?: string;
      colour?: string;
      reason?: string;
    }
  ) => void;
}

type ChainFilterMode = 'all' | 'customer' | 'rto' | 'mismatch' | 'missing-creative';

interface ChainGridRow extends Record<string, unknown> {
  returnId: string;
  returnInitiatedDate: string;
  campaignId: string;
  campaignName: string;
  platform: string;
  creativeId: string | null;
  creativeName: string;
  creatorName: string;
  orderId: string;
  orderDate: string;
  channel: string;
  attributionClassification: string;
  customerId: string;
  customerName: string;
  productId: string;
  sku: string;
  productName: string;
  colour: string;
  returnType: string;
  returnReasonCategory: string;
  refundAmount: number;
  reverseLogisticsCost: number;
  qcGrade: string;
  qcLifecycleStatus: string;
  hasClaimMismatch: boolean;
}

const BADGE_STYLE: Record<NonCausalSignalLabel, string> = {
  'Investigation Signal': 'text-[#FCA5A5] border-[#FCA5A5]/35 bg-[#FCA5A5]/10',
  'Hypothesis Requiring Validation': 'text-[#F5B942] border-[#F5B942]/35 bg-[#F5B942]/10',
  'Observed Association': 'text-[#93C5FD] border-[#93C5FD]/35 bg-[#93C5FD]/10',
  'Insufficient Evidence': 'text-[#8DA0BC] border-[#1E2E4A] bg-[#0B1220]',
};

function formatProductLabel(productName: string, colour: string): string {
  if (!colour || productName.toLowerCase().includes(colour.toLowerCase())) {
    return productName;
  }
  return `${productName} (${colour})`;
}

export function MarketingReturnInvestigationPanel({
  view,
  searchQuery,
  onInspectRecord,
  onInspectList,
  onNavigateWithContext,
}: MarketingReturnInvestigationPanelProps) {
  const [chainFilter, setChainFilter] = useState<ChainFilterMode>('all');

  const chainRows = useMemo<ChainGridRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return view.linkageChainRows
      .filter((row: MarketingReturnChainRow) => {
        if (chainFilter === 'customer' && row.returnType !== 'Customer-Initiated Return') return false;
        if (chainFilter === 'rto' && row.returnType !== 'Courier RTO') return false;
        if (chainFilter === 'mismatch' && !row.hasClaimMismatch) return false;
        if (chainFilter === 'missing-creative' && row.creativeId !== null) return false;
        if (!q) return true;
        return (
          row.returnId.toLowerCase().includes(q) ||
          row.orderId.toLowerCase().includes(q) ||
          row.campaignId.toLowerCase().includes(q) ||
          row.campaignName.toLowerCase().includes(q) ||
          (row.creativeId ?? '').toLowerCase().includes(q) ||
          row.creatorName.toLowerCase().includes(q) ||
          row.customerName.toLowerCase().includes(q) ||
          row.productName.toLowerCase().includes(q) ||
          row.colour.toLowerCase().includes(q) ||
          row.returnReasonCategory.toLowerCase().includes(q)
        );
      })
      .map((row) => ({ ...row }));
  }, [view.linkageChainRows, chainFilter, searchQuery]);

  const chainColumns = useMemo<DataTableColumn<ChainGridRow>[]>(
    () => [
      {
        key: 'campaignId',
        label: 'Campaign → Creative → Creator',
        render: (_v, row) => (
          <div className="min-w-[210px] space-y-0.5">
            <div className="flex flex-wrap items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectRecord('campaigns', row.campaignId);
                }}
                className="font-mono text-[#2DD4BF] hover:underline cursor-pointer"
              >
                {row.campaignId}
              </button>
              <span className="text-[#475569]">→</span>
              {row.creativeId ? (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onInspectRecord('creatives', row.creativeId!);
                  }}
                  className="font-mono text-[#818CF8] hover:underline cursor-pointer"
                >
                  {row.creativeId}
                </button>
              ) : (
                <span className="font-mono text-[11px] text-[#F5B942]">Missing creativeId</span>
              )}
              {row.hasClaimMismatch && (
                <span className="font-mono text-[10px] text-[#FCA5A5]">[16&quot; Claim]</span>
              )}
            </div>
            <div className="text-[11px] text-[#94A3B8] truncate max-w-[260px]">
              {row.creatorName} · {row.platform}
            </div>
          </div>
        ),
      },
      {
        key: 'orderId',
        label: 'Order & Customer',
        render: (_v, row) => (
          <div className="min-w-[165px] space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectRecord('orders', row.orderId);
                }}
                className="font-mono text-[#F1F5F9] hover:text-[#2DD4BF] hover:underline cursor-pointer"
              >
                {row.orderId}
              </button>
              <span className="font-mono text-[10px] text-[#7E92AF]">{row.orderDate}</span>
            </div>
            <div className="text-[11px] text-[#94A3B8]">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectRecord('customers', row.customerId);
                }}
                className="hover:text-[#F1F5F9] hover:underline cursor-pointer"
              >
                {row.customerName}
              </button>{' '}
              · {row.channel}
            </div>
          </div>
        ),
      },
      {
        key: 'sku',
        label: 'Product SKU',
        render: (_v, row) => (
          <div className="min-w-[150px]">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onInspectRecord('products', row.productId);
              }}
              className="text-xs font-medium text-[#F1F5F9] hover:text-[#2DD4BF] hover:underline cursor-pointer text-left"
            >
              {formatProductLabel(row.productName, row.colour)}
            </button>
            <div className="font-mono text-[10px] text-[#7E92AF]">{row.sku}</div>
          </div>
        ),
      },
      {
        key: 'returnId',
        label: 'Return & Reason',
        render: (_v, row) => (
          <div className="min-w-[180px] space-y-0.5">
            <div className="flex items-center gap-1.5 text-xs">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onInspectRecord('returns', row.returnId);
                }}
                className="font-mono text-[#FCA5A5] hover:underline cursor-pointer"
              >
                {row.returnId}
              </button>
              <span
                className={`font-mono text-[10px] ${
                  row.returnType === 'Courier RTO' ? 'text-[#F5B942]' : 'text-[#A8B6CC]'
                }`}
              >
                [{row.returnType === 'Courier RTO' ? 'COD RTO' : 'Customer'}]
              </span>
            </div>
            <div className="text-[11px] text-[#CBD5E1]">{row.returnReasonCategory}</div>
          </div>
        ),
      },
      {
        key: 'refundAmount',
        label: 'Refund & Rev. Log',
        align: 'right',
        render: (_v, row) => (
          <div className="font-mono text-xs">
            <div className="text-[#F1F5F9]">{formatInrExact(row.refundAmount)}</div>
            <div className="text-[10px] text-[#7E92AF]">
              RevLog {formatInrExact(row.reverseLogisticsCost)}
            </div>
          </div>
        ),
      },
      {
        key: 'qcGrade',
        label: 'QC Outcome',
        render: (_v, row) => (
          <div className="font-mono text-[11px]">
            <div className="text-[#CBD5E1]">{row.qcGrade}</div>
            <div className="text-[10px] text-[#7E92AF]">{row.qcLifecycleStatus}</div>
          </div>
        ),
      },
    ],
    [onInspectRecord]
  );

  return (
    <div className="space-y-6">
      {/* Framing Banner */}
      <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 flex items-start gap-3">
        <GitBranch className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="text-xs text-[#CBD5E1] leading-relaxed">
          <strong className="text-[#F1F5F9]">
            Discovery-Backed Marketing-to-Return Investigation:
          </strong>{' '}
          The four cases below connect paid campaigns, creative claims, and channel PDP content
          versions directly to attributed orders and return outcomes inside the active reporting
          window. Every case preserves strict epistemic boundaries between verified synthetic
          observations and hypotheses requiring controlled validation.
        </div>
      </div>

      {/* 4 Discovery-Backed Investigation Case Cards (A, B, C, D) */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        {view.investigations.map((inv: DiscoveryInvestigationCase) => (
          <section
            key={inv.id}
            className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-3.5">
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#1E2E4A] pb-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#2DD4BF]">
                    <span>CASE {inv.code}</span>
                    <span className="text-[#475569]">·</span>
                    <span className="text-[#7E92AF]">{inv.id}</span>
                  </div>
                  <h3 className="mt-1 text-sm font-semibold text-[#F1F5F9]">{inv.title}</h3>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">{inv.subtitle}</p>
                </div>
                <span
                  className={`rounded border px-2 py-0.5 font-mono text-[10px] shrink-0 ${
                    BADGE_STYLE[inv.evidentialBadge]
                  }`}
                >
                  {inv.evidentialBadge}
                </span>
              </div>

              {/* Metrics Strip */}
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                <div className="rounded border border-[#1E2E4A] bg-[#0B1220] p-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                    Affected Orders
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[#F1F5F9]">
                    {inv.affectedOrders.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded border border-[#1E2E4A] bg-[#0B1220] p-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                    Cust. Return Rate
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[#FCA5A5]">
                    {inv.returnRateFormatted}
                  </div>
                </div>
                <div className="rounded border border-[#1E2E4A] bg-[#0B1220] p-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#7E92AF] truncate">
                    {inv.focusReturnLabel}
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[#F5B942]">
                    {inv.focusReturnCount.toLocaleString('en-IN')}
                  </div>
                </div>
                <div className="rounded border border-[#1E2E4A] bg-[#0B1220] p-2.5">
                  <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                    Refund + RevLog
                  </div>
                  <div className="mt-0.5 font-mono text-sm font-semibold text-[#E2E8F0]">
                    {formatInrCompact(inv.refundExposure + inv.reverseLogisticsCost)}
                  </div>
                </div>
              </div>

              {/* Verified Observation */}
              <div className="text-xs text-[#CBD5E1] leading-relaxed">
                <span className="font-semibold text-[#F1F5F9]">Synthetic Observation: </span>
                {inv.verifiedObservation}
              </div>

              {/* Explicit Epistemic Guardrail */}
              <div className="rounded border border-[#F5B942]/30 bg-[#111B2E] p-3 flex items-start gap-2.5 text-xs text-[#E2E8F0] leading-relaxed">
                {inv.id === 'INV-RIYA' ? (
                  <ShieldAlert className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
                )}
                <div>
                  <span className="font-semibold text-[#F5B942]">Epistemic Guardrail: </span>
                  {inv.epistemicGuardrail}
                </div>
              </div>

              {/* Affected Creatives */}
              {inv.affectedCreatives.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E92AF]">
                    Linked Creatives ({inv.affectedCreatives.length})
                  </div>
                  <div className="space-y-1.5">
                    {inv.affectedCreatives.map((cr) => (
                      <div
                        key={cr.creativeId}
                        className="rounded border border-[#1E2E4A] bg-[#0B1220] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => onInspectRecord('creatives', cr.creativeId)}
                              className="font-mono text-[#2DD4BF] hover:underline cursor-pointer"
                            >
                              {cr.creativeId}
                            </button>
                            <span className="text-[#F1F5F9] font-medium">{cr.creativeName}</span>
                            <span className="text-[#7E92AF]">({cr.promotedColour})</span>
                          </div>
                          <div className="text-[11px] text-[#94A3B8]">
                            {cr.creatorName} · {cr.creativeFormat} · {cr.claimSummary}
                          </div>
                        </div>
                        <div className="font-mono text-[11px] text-[#CBD5E1] shrink-0">
                          {cr.orders} ord · {cr.focusReturns} focus ret.
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Affected PDP Listings */}
              {inv.affectedListings.length > 0 && (
                <div className="space-y-1.5">
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#7E92AF]">
                    Linked Channel PDP Versions ({inv.affectedListings.length})
                  </div>
                  <div className="space-y-1.5">
                    {inv.affectedListings.map((pdp) => (
                      <div
                        key={pdp.contentVersionId}
                        className="rounded border border-[#1E2E4A] bg-[#0B1220] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                onInspectRecord('productContentVersions', pdp.contentVersionId)
                              }
                              className="font-mono text-[#818CF8] hover:underline cursor-pointer"
                            >
                              {pdp.contentVersionId}
                            </button>
                            <span className="text-[#F1F5F9] font-medium">
                              {pdp.channel} · {formatProductLabel(pdp.productName, pdp.colour)}
                            </span>
                          </div>
                          <div className="font-mono text-[11px] text-[#94A3B8]">
                            Claim: {pdp.advertisedClaim} · Images: {pdp.imageSetVersion} · Dims:{' '}
                            {pdp.dimensionsVisibility}
                          </div>
                        </div>
                        <span className="font-mono text-[10px] text-[#FCA5A5]">
                          {pdp.contentStatus}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Recommended Next Step */}
              <div className="text-xs text-[#A8B6CC] leading-relaxed">
                <span className="font-semibold text-[#2DD4BF]">Next Validation Step: </span>
                {inv.recommendedNextStep}
              </div>
            </div>

            {/* Footer Drill-down & Cross-Module Handoff Buttons */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[#1E2E4A] pt-3">
              <button
                type="button"
                disabled={inv.linkedOrderIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `Case ${inv.code} · Underlying Orders`,
                    subtitle: `${inv.linkedOrderIds.length} orders · ${inv.title}`,
                    entityKey: 'orders',
                    recordIds: inv.linkedOrderIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2.5 py-1.5 text-xs text-[#E2E8F0] hover:border-[#2DD4BF]/40 disabled:opacity-40 cursor-pointer"
              >
                Orders ({inv.linkedOrderIds.length})
              </button>
              <button
                type="button"
                disabled={inv.linkedReturnIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `Case ${inv.code} · Linked Returns`,
                    subtitle: `${inv.linkedReturnIds.length} returns · ${inv.title}`,
                    entityKey: 'returns',
                    recordIds: inv.linkedReturnIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2.5 py-1.5 text-xs text-[#FCA5A5] hover:border-[#FCA5A5]/40 disabled:opacity-40 cursor-pointer"
              >
                Returns ({inv.linkedReturnIds.length})
              </button>
              <button
                type="button"
                onClick={() =>
                  onNavigateWithContext(inv.primaryHandoff.targetModule, {
                    label: inv.primaryHandoff.label,
                    channel: inv.primaryHandoff.channel,
                    productName: inv.primaryHandoff.productName,
                    colour: inv.primaryHandoff.colour,
                    reason: inv.primaryHandoff.reason,
                  })
                }
                className="inline-flex items-center gap-1 rounded border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-2.5 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/20 cursor-pointer"
              >
                <span>{inv.primaryHandoff.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              {inv.secondaryHandoff && (
                <button
                  type="button"
                  onClick={() =>
                    onNavigateWithContext(inv.secondaryHandoff!.targetModule, {
                      label: inv.secondaryHandoff!.label,
                      channel: inv.secondaryHandoff!.channel,
                      productName: inv.secondaryHandoff!.productName,
                      colour: inv.secondaryHandoff!.colour,
                      reason: inv.secondaryHandoff!.reason,
                    })
                  }
                  className="inline-flex items-center gap-1 rounded border border-[#818CF8]/40 bg-[#818CF8]/10 px-2.5 py-1.5 text-xs font-medium text-[#A5B4FC] hover:bg-[#818CF8]/20 cursor-pointer"
                >
                  <span>{inv.secondaryHandoff.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </section>
        ))}
      </div>

      {/* End-to-End Traceable Linkage Explorer */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `All Attributed Returns (${view.linkageChainRows.length})` },
                {
                  id: 'customer',
                  label: `Customer-Initiated (${
                    view.linkageChainRows.filter(
                      (r) => r.returnType === 'Customer-Initiated Return'
                    ).length
                  })`,
                },
                {
                  id: 'rto',
                  label: `COD RTO (${
                    view.linkageChainRows.filter((r) => r.returnType === 'Courier RTO').length
                  })`,
                },
                {
                  id: 'mismatch',
                  label: `16" Claim Creatives (${
                    view.linkageChainRows.filter((r) => r.hasClaimMismatch).length
                  })`,
                },
                {
                  id: 'missing-creative',
                  label: `Missing Creative ID (${
                    view.linkageChainRows.filter((r) => r.creativeId === null).length
                  })`,
                },
              ] as { id: ChainFilterMode; label: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setChainFilter(btn.id)}
                className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  chainFilter === btn.id
                    ? 'border-[#2DD4BF]/60 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                    : 'border-[#1E2E4A] bg-[#0E1626] text-[#94A3B8] hover:text-[#F1F5F9]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <span className="font-mono text-[11px] text-[#7E92AF]">
            Click any entity ID to inspect its relational record
          </span>
        </div>

        <DataTable
          state="ready"
          title="End-to-End Traceable Linkage Explorer (Campaign → Creative → Order → Return → QC)"
          description="Every row traces a campaign-attributed return across the full relational graph in the active reporting window. Clicking any row opens the synthetic return record."
          columns={chainColumns}
          rows={chainRows}
          rowKey={(row) => row.returnId}
          pageSize={12}
          onRowClick={(row) => onInspectRecord('returns', row.returnId)}
        />
      </div>
    </div>
  );
}
