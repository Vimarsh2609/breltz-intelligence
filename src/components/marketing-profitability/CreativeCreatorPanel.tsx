import React, { useMemo, useState } from 'react';
import { AlertTriangle, ShieldCheck, X } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  getCreativeInvestigationDetail,
  getCreatorInvestigationDetail,
  type CreativeInvestigationRow,
  type CreatorInvestigationRow,
  type FilteredAnalyticsSlice,
  type IndexedDataset,
  type MarketingProfitabilityView,
  type NonCausalSignalLabel,
} from '../../analytics';
import type { EntityKey } from '../../data';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface CreativeCreatorPanelProps {
  view: MarketingProfitabilityView;
  slice: FilteredAnalyticsSlice;
  indexed: IndexedDataset;
  searchQuery: string;
  onInspectRecord: (entityKey: EntityKey, recordId: string) => void;
  onInspectList: (opts: {
    title: string;
    subtitle: string;
    entityKey: EntityKey;
    recordIds: string[];
  }) => void;
}

type CreativeQuickFilter = 'all' | 'mismatch' | 'discovery' | 'external';

interface CreativeGridRow extends Record<string, unknown> {
  creativeId: string;
  creativeName: string;
  creatorName: string;
  productionSourceType: string;
  platform: string;
  campaignId: string;
  campaignName: string;
  creativeFormat: string;
  productName: string;
  promotedColour: string;
  officialLaptopSpec: string;
  advertisedLaptopClaim: string;
  hasClaimMismatch: boolean;
  isDiscoveryInspiredExample: boolean;
  allocatedAlignedSpend: number;
  attributedOrders: number;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  customerReturnRateVal: number | null;
  customerReturnRateFormatted: string;
  rtoRateFormatted: string;
  laptopFitReturnCount: number;
  colourMismatchReturnCount: number;
  sizeDimensionReturnCount: number;
  attributedRetainedRevenue: number;
  returnAdjustedRoasVal: number | null;
  returnAdjustedRoasFormatted: string;
  parentCampaignCreativeLinkageFormatted: string;
  evidenceSignalLabel: NonCausalSignalLabel;
  lowVolumeCaution: boolean;
}

interface CreatorGridRow extends Record<string, unknown> {
  creatorName: string;
  sourceCategory: string;
  creativeCount: number;
  platformsText: string;
  promotedProductsText: string;
  attributedOrders: number;
  eligibleDeliveredOrders: number;
  returnedOrders: number;
  customerReturnRateVal: number | null;
  customerReturnRateFormatted: string;
  rtoRateFormatted: string;
  laptopFitReturnCount: number;
  colourMismatchReturnCount: number;
  sizeDimensionReturnCount: number;
  attributedRetainedRevenue: number;
  returnAdjustedRoasFormatted: string;
  attributionConfidence: string;
  creativeSpreadNote: string;
  hasClaimMismatch: boolean;
  evidenceSignalLabel: NonCausalSignalLabel;
}

const SIGNAL_STYLE: Record<NonCausalSignalLabel, string> = {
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

export function CreativeCreatorPanel({
  view,
  slice,
  indexed,
  searchQuery,
  onInspectRecord,
  onInspectList,
}: CreativeCreatorPanelProps) {
  const [quickFilter, setQuickFilter] = useState<CreativeQuickFilter>('all');
  const [selectedCreativeId, setSelectedCreativeId] = useState<string | null>(null);
  const [selectedCreatorName, setSelectedCreatorName] = useState<string | null>(null);

  const creativeRows = useMemo<CreativeGridRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return view.creatives
      .filter((cr) => {
        if (quickFilter === 'mismatch' && !cr.hasClaimMismatch) return false;
        if (quickFilter === 'discovery' && !cr.isDiscoveryInspiredExample) return false;
        if (quickFilter === 'external' && cr.productionSourceType !== 'External Creator') return false;
        if (!q) return true;
        return (
          cr.creativeId.toLowerCase().includes(q) ||
          cr.creativeName.toLowerCase().includes(q) ||
          cr.creatorName.toLowerCase().includes(q) ||
          cr.campaignName.toLowerCase().includes(q) ||
          cr.productName.toLowerCase().includes(q) ||
          cr.promotedColour.toLowerCase().includes(q)
        );
      })
      .map((cr: CreativeInvestigationRow) => ({
        creativeId: cr.creativeId,
        creativeName: cr.creativeName,
        creatorName: cr.creatorName,
        productionSourceType: cr.productionSourceType,
        platform: cr.platform,
        campaignId: cr.campaignId,
        campaignName: cr.campaignName,
        creativeFormat: cr.creativeFormat,
        productName: cr.productName,
        promotedColour: cr.promotedColour,
        officialLaptopSpec: cr.officialLaptopSpec,
        advertisedLaptopClaim: cr.advertisedLaptopClaim,
        hasClaimMismatch: cr.hasClaimMismatch,
        isDiscoveryInspiredExample: cr.isDiscoveryInspiredExample,
        allocatedAlignedSpend: cr.allocatedAlignedSpend,
        attributedOrders: cr.attributedOrders,
        eligibleDeliveredOrders: cr.eligibleDeliveredOrders,
        returnedOrders: cr.returnedOrders,
        customerReturnRateVal: cr.customerReturnRate.value,
        customerReturnRateFormatted: cr.customerReturnRate.formatted,
        rtoRateFormatted: cr.rtoRate.formatted,
        laptopFitReturnCount: cr.laptopFitReturnCount,
        colourMismatchReturnCount: cr.colourMismatchReturnCount,
        sizeDimensionReturnCount: cr.sizeDimensionReturnCount,
        attributedRetainedRevenue: cr.attributedRetainedRevenue,
        returnAdjustedRoasVal: cr.returnAdjustedRoas.value,
        returnAdjustedRoasFormatted: cr.returnAdjustedRoas.formatted,
        parentCampaignCreativeLinkageFormatted: cr.parentCampaignCreativeLinkagePct.formatted,
        evidenceSignalLabel: cr.evidenceSignalLabel,
        lowVolumeCaution: cr.lowVolumeCaution,
      }));
  }, [view.creatives, quickFilter, searchQuery]);

  const creatorRows = useMemo<CreatorGridRow[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    return view.creators
      .filter((c) => {
        if (quickFilter === 'external' && c.sourceCategory !== 'External Creator') return false;
        if (!q) return true;
        return (
          c.creatorName.toLowerCase().includes(q) ||
          c.platforms.some((p) => p.toLowerCase().includes(q)) ||
          c.promotedProducts.some((p) => p.toLowerCase().includes(q))
        );
      })
      .map((c: CreatorInvestigationRow) => ({
        creatorName: c.creatorName,
        sourceCategory: c.sourceCategory,
        creativeCount: c.creativeCount,
        platformsText: c.platforms.join(', '),
        promotedProductsText: c.promotedProducts.slice(0, 3).join(', '),
        attributedOrders: c.attributedOrders,
        eligibleDeliveredOrders: c.eligibleDeliveredOrders,
        returnedOrders: c.returnedOrders,
        customerReturnRateVal: c.customerReturnRate.value,
        customerReturnRateFormatted: c.customerReturnRate.formatted,
        rtoRateFormatted: c.rtoRate.formatted,
        laptopFitReturnCount: c.laptopFitReturnCount,
        colourMismatchReturnCount: c.colourMismatchReturnCount,
        sizeDimensionReturnCount: c.sizeDimensionReturnCount,
        attributedRetainedRevenue: c.attributedRetainedRevenue,
        returnAdjustedRoasFormatted: c.returnAdjustedRoas.formatted,
        attributionConfidence: c.attributionConfidence,
        creativeSpreadNote: c.creativeSpreadNote,
        hasClaimMismatch: c.hasClaimMismatch,
        evidenceSignalLabel: c.evidenceSignalLabel,
      }));
  }, [view.creators, quickFilter, searchQuery]);

  const creativeDetail = useMemo(() => {
    if (!selectedCreativeId) return null;
    return getCreativeInvestigationDetail(selectedCreativeId, view, slice, indexed);
  }, [selectedCreativeId, view, slice, indexed]);

  const creatorDetail = useMemo(() => {
    if (!selectedCreatorName) return null;
    return getCreatorInvestigationDetail(selectedCreatorName, view, slice, indexed);
  }, [selectedCreatorName, view, slice, indexed]);

  const mismatchCount = useMemo(
    () => view.creatives.filter((c) => c.hasClaimMismatch).length,
    [view.creatives]
  );
  const discoveryCount = useMemo(
    () => view.creatives.filter((c) => c.isDiscoveryInspiredExample).length,
    [view.creatives]
  );
  const externalCount = useMemo(
    () => view.creatives.filter((c) => c.productionSourceType === 'External Creator').length,
    [view.creatives]
  );

  const creativeColumns = useMemo<DataTableColumn<CreativeGridRow>[]>(
    () => [
      {
        key: 'creativeId',
        label: 'Creative & Creator',
        render: (_v, row) => (
          <div className="min-w-[200px]">
            <div className="font-medium text-[#F1F5F9] flex flex-wrap items-center gap-1.5">
              <span>{row.creativeName}</span>
              {row.isDiscoveryInspiredExample && (
                <span className="font-mono text-[10px] text-[#2DD4BF]">[Discovery Case]</span>
              )}
              {row.lowVolumeCaution && (
                <span className="font-mono text-[10px] text-[#8DA0BC]">[Low Vol]</span>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#7E92AF]">
              {row.creativeId} · {row.creatorName} · {row.platform}
            </div>
            <div className="text-[11px] text-[#64748B]">
              {row.campaignId} · {row.creativeFormat}
            </div>
          </div>
        ),
      },
      {
        key: 'productName',
        label: 'SKU & Spec Claim',
        render: (_v, row) => (
          <div className="min-w-[155px]">
            <div className="text-xs text-[#F1F5F9]">
              {formatProductLabel(row.productName, row.promotedColour)}
            </div>
            <div
              className={`font-mono text-[11px] mt-0.5 ${
                row.hasClaimMismatch ? 'text-[#FCA5A5] font-medium' : 'text-[#2DD4BF]'
              }`}
            >
              {row.advertisedLaptopClaim} vs {row.officialLaptopSpec}
              {row.hasClaimMismatch ? ' · MISMATCH' : ''}
            </div>
          </div>
        ),
      },
      {
        key: 'allocatedAlignedSpend',
        label: 'Alloc. Spend',
        align: 'right',
        render: (v) => (
          <div>
            <div className="font-mono text-xs text-[#E2E8F0]">
              {formatInrCompact(Number(v))}
            </div>
            <div className="font-mono text-[10px] text-[#F5B942]">FIN-ASSUMP-05</div>
          </div>
        ),
      },
      {
        key: 'attributedOrders',
        label: 'Orders',
        align: 'right',
        render: (_v, row) => (
          <div>
            <div className="font-mono text-xs text-[#F1F5F9]">
              {row.attributedOrders.toLocaleString('en-IN')}
            </div>
            <div className="font-mono text-[10px] text-[#7E92AF]">
              Linkage {row.parentCampaignCreativeLinkageFormatted}
            </div>
          </div>
        ),
      },
      {
        key: 'attributedRetainedRevenue',
        label: 'Retained Rev',
        align: 'right',
        render: (_v, row) => (
          <div>
            <div className="font-mono text-xs text-[#2DD4BF] font-medium">
              {formatInrCompact(row.attributedRetainedRevenue)}
            </div>
            <div className="font-mono text-[10px] text-[#8DA0BC]">
              ROAS {row.returnAdjustedRoasFormatted}
            </div>
          </div>
        ),
      },
      {
        key: 'customerReturnRateVal',
        label: 'Cust. Return',
        align: 'right',
        render: (_v, row) => (
          <div>
            <div
              className={`font-mono text-xs font-medium ${
                row.customerReturnRateVal !== null && row.customerReturnRateVal >= 26
                  ? 'text-[#FCA5A5]'
                  : 'text-[#F1F5F9]'
              }`}
            >
              {row.customerReturnRateFormatted}
            </div>
            <div className="font-mono text-[10px] text-[#7E92AF]">
              {row.returnedOrders}/{row.eligibleDeliveredOrders} · RTO {row.rtoRateFormatted}
            </div>
          </div>
        ),
      },
      {
        key: 'laptopFitReturnCount',
        label: 'Fit / Col / Size',
        align: 'right',
        render: (_v, row) => (
          <div className="font-mono text-xs text-[#CBD5E1]">
            <span className={row.laptopFitReturnCount > 0 ? 'text-[#FCA5A5] font-medium' : ''}>
              {row.laptopFitReturnCount}
            </span>
            {' / '}
            <span className={row.colourMismatchReturnCount > 0 ? 'text-[#F5B942] font-medium' : ''}>
              {row.colourMismatchReturnCount}
            </span>
            {' / '}
            <span>{row.sizeDimensionReturnCount}</span>
          </div>
        ),
      },
      {
        key: 'evidenceSignalLabel',
        label: 'Evidence Signal',
        render: (_v, row) => (
          <span
            className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap ${
              SIGNAL_STYLE[row.evidenceSignalLabel]
            }`}
          >
            {row.evidenceSignalLabel}
          </span>
        ),
      },
    ],
    []
  );

  const creatorColumns = useMemo<DataTableColumn<CreatorGridRow>[]>(
    () => [
      {
        key: 'creatorName',
        label: 'Creator / Production Source',
        render: (_v, row) => (
          <div className="min-w-[190px]">
            <div className="font-medium text-[#F1F5F9] flex items-center gap-1.5">
              <span>{row.creatorName}</span>
              {row.hasClaimMismatch && (
                <span className="font-mono text-[10px] text-[#FCA5A5]">[16&quot; Claim]</span>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#7E92AF]">
              {row.sourceCategory} · {row.platformsText}
            </div>
          </div>
        ),
      },
      {
        key: 'creativeCount',
        label: 'Creatives',
        align: 'right',
        render: (v) => <span className="font-mono text-xs text-[#F1F5F9]">{Number(v)}</span>,
      },
      {
        key: 'attributedOrders',
        label: 'Attr. Orders',
        align: 'right',
        render: (v) => (
          <span className="font-mono text-xs text-[#F1F5F9]">
            {Number(v).toLocaleString('en-IN')}
          </span>
        ),
      },
      {
        key: 'customerReturnRateVal',
        label: 'Cust. Return Rate',
        align: 'right',
        render: (_v, row) => (
          <div>
            <div
              className={`font-mono text-xs font-medium ${
                row.customerReturnRateVal !== null && row.customerReturnRateVal >= 26
                  ? 'text-[#FCA5A5]'
                  : 'text-[#F1F5F9]'
              }`}
            >
              {row.customerReturnRateFormatted}
            </div>
            <div className="font-mono text-[10px] text-[#7E92AF]">
              {row.returnedOrders}/{row.eligibleDeliveredOrders} · RTO {row.rtoRateFormatted}
            </div>
          </div>
        ),
      },
      {
        key: 'creativeSpreadNote',
        label: 'Per-Creative Variance',
        render: (_v, row) => (
          <span className="font-mono text-[11px] text-[#A8B6CC]">{row.creativeSpreadNote}</span>
        ),
      },
      {
        key: 'laptopFitReturnCount',
        label: 'Fit / Col / Size',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-xs text-[#CBD5E1]">
            {row.laptopFitReturnCount} / {row.colourMismatchReturnCount} /{' '}
            {row.sizeDimensionReturnCount}
          </span>
        ),
      },
      {
        key: 'attributedRetainedRevenue',
        label: 'Retained Rev',
        align: 'right',
        render: (_v, row) => (
          <div>
            <div className="font-mono text-xs text-[#2DD4BF] font-medium">
              {formatInrCompact(row.attributedRetainedRevenue)}
            </div>
            <div className="font-mono text-[10px] text-[#8DA0BC]">
              Conf: {row.attributionConfidence}
            </div>
          </div>
        ),
      },
      {
        key: 'evidenceSignalLabel',
        label: 'Signal (Non-Causal)',
        render: (_v, row) => (
          <span
            className={`inline-block rounded border px-2 py-0.5 font-mono text-[10px] whitespace-nowrap ${
              SIGNAL_STYLE[row.evidenceSignalLabel]
            }`}
          >
            {row.evidenceSignalLabel}
          </span>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Governance Guardrail: FIN-ASSUMP-05 Spend Allocation & Non-Causality */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-lg border border-[#F5B942]/30 bg-[#0E1626] p-4 flex items-start gap-3">
          <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-[#CBD5E1] leading-relaxed">
            <strong className="text-[#F1F5F9]">Creative Spend Allocation (FIN-ASSUMP-05 · Low Confidence):</strong>{' '}
            The v2.1.0 dataset stores marketing spend at campaign level only. Creative spend below is
            allocated pro-rata by attributed order share within each parent campaign (reconciled
            exactly to campaign aligned spend). Orders missing <span className="font-mono">creativeId</span>{' '}
            (Partial UTM) remain at campaign level and are excluded from creative denominators.
          </div>
        </div>
        <div className="rounded-lg border border-[#2DD4BF]/25 bg-[#0E1626] p-4 flex items-start gap-3">
          <ShieldCheck className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="text-xs text-[#CBD5E1] leading-relaxed">
            <strong className="text-[#F1F5F9]">Epistemic Non-Causality &amp; Creator Separation:</strong>{' '}
            Elevated return rates on a creative or creator reflect an <em>Observed Association</em> or{' '}
            <em>Investigation Signal</em> — never proof that a creator caused returns. Product sizing,
            PDP copy, lighting, and channel mix often drive variance across a single creator&apos;s
            creatives. Inspect individual creatives before drawing conclusions.
          </div>
        </div>
      </div>

      {/* Quick Filter Bar for Creatives */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { id: 'all', label: `All Creatives (${view.creatives.length})` },
              { id: 'mismatch', label: `16" Spec Mismatch (${mismatchCount})` },
              { id: 'discovery', label: `Discovery Examples (${discoveryCount})` },
              { id: 'external', label: `External Creators (${externalCount})` },
            ] as { id: CreativeQuickFilter; label: string }[]
          ).map((btn) => (
            <button
              key={btn.id}
              type="button"
              onClick={() => setQuickFilter(btn.id)}
              className={`rounded border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                quickFilter === btn.id
                  ? 'border-[#2DD4BF]/60 bg-[#2DD4BF]/12 text-[#2DD4BF]'
                  : 'border-[#1E2E4A] bg-[#0E1626] text-[#94A3B8] hover:text-[#F1F5F9] hover:border-[#2C4166]'
              }`}
            >
              {btn.label}
            </button>
          ))}
        </div>
        <div className="font-mono text-[11px] text-[#7E92AF]">
          Click any creative or creator row to open its investigation drawer
        </div>
      </div>

      {/* SECTION A: Creative-Level Investigation Table */}
      <DataTable
        state="ready"
        title="Creative-Level Performance & Return Association"
        description="Single-touch creative attribution with pro-rata spend disclosure (FIN-ASSUMP-05), spec-claim verification, Laptop Fit / Colour Mismatch / Size return counts, and non-causal signal classification."
        columns={creativeColumns}
        rows={creativeRows}
        rowKey={(row) => row.creativeId}
        pageSize={10}
        onRowClick={(row) => {
          setSelectedCreatorName(null);
          setSelectedCreativeId(row.creativeId);
        }}
      />

      {/* SECTION B: Separate Creator-Level Comparison Table */}
      <div className="space-y-2">
        <div className="rounded-md border border-[#1E2E4A] bg-[#0B1220] px-3.5 py-2.5 text-xs text-[#A8B6CC]">
          <strong className="text-[#F1F5F9]">Creator vs. Creative Separation Rule:</strong> Creator
          rows below aggregate all creatives produced by that creator, alongside the min–max return
          rate spread across their individual creatives. Never judge a creator by a blended average
          without opening the Creator Investigation Drawer to inspect each creative separately.
        </div>
        <DataTable
          state="ready"
          title="Creator-Level Comparison (Separated from Individual Creatives)"
          description="Aggregated attributed performance across creators and production studios. Click any creator row to inspect individual creative variance, reason mix, and linked orders."
          columns={creatorColumns}
          rows={creatorRows}
          rowKey={(row) => row.creatorName}
          pageSize={10}
          onRowClick={(row) => {
            setSelectedCreativeId(null);
            setSelectedCreatorName(row.creatorName);
          }}
        />
      </div>

      {/* Creative Detail Drawer */}
      {creativeDetail && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#040812]/70 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Creative investigation drawer for ${creativeDetail.creative.creativeName}`}
          onClick={() => setSelectedCreativeId(null)}
        >
          <div
            className="h-full w-full max-w-2xl overflow-y-auto border-l border-[#1E2E4A] bg-[#0B1220] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#1E2E4A] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#7E92AF]">
                  <span>{creativeDetail.creative.creativeId}</span>
                  <span>·</span>
                  <span>{creativeDetail.creative.platform}</span>
                  <span>·</span>
                  <span>{creativeDetail.creative.creativeFormat}</span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] ${
                      SIGNAL_STYLE[creativeDetail.creative.evidenceSignalLabel]
                    }`}
                  >
                    {creativeDetail.creative.evidenceSignalLabel}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#F1F5F9]">
                  {creativeDetail.creative.creativeName}
                </h3>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Creator: <strong className="text-[#E2E8F0]">{creativeDetail.creative.creatorName}</strong> · Campaign:{' '}
                  <button
                    type="button"
                    onClick={() => onInspectRecord('campaigns', creativeDetail.creative.campaignId)}
                    className="font-mono text-[#2DD4BF] hover:underline cursor-pointer"
                  >
                    {creativeDetail.creative.campaignId}
                  </button>{' '}
                  ({creativeDetail.creative.campaignName})
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCreativeId(null)}
                className="rounded border border-[#1E2E4A] bg-[#111B2E] p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                aria-label="Close creative detail drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Claim & Copy Inspection */}
            <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 space-y-2 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-[#F1F5F9]">
                  Promoted Product:{' '}
                  {formatProductLabel(
                    creativeDetail.creative.productName,
                    creativeDetail.creative.promotedColour
                  )}
                </span>
                <span
                  className={`font-mono text-[11px] font-medium ${
                    creativeDetail.creative.hasClaimMismatch ? 'text-[#FCA5A5]' : 'text-[#2DD4BF]'
                  }`}
                >
                  Claim: {creativeDetail.creative.advertisedLaptopClaim} · Official:{' '}
                  {creativeDetail.creative.officialLaptopSpec}
                </span>
              </div>
              <p className="text-[#CBD5E1] leading-relaxed">
                <span className="text-[#7E92AF]">Creative Copy / Claim: </span>
                &ldquo;{creativeDetail.creative.advertisedProductClaim}&rdquo;
              </p>
              <p className="text-[#A8B6CC] leading-relaxed">
                <span className="text-[#7E92AF]">Signal Interpretation: </span>
                {creativeDetail.creative.signalNote}
              </p>
            </div>

            {/* Metrics Grid */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Alloc. Spend (FIN-ASSUMP-05)
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#F1F5F9]">
                  {formatInrExact(creativeDetail.creative.allocatedAlignedSpend)}
                </div>
                <div className="font-mono text-[10px] text-[#F5B942]">Low conf. pro-rata</div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Retained Revenue
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#2DD4BF]">
                  {formatInrExact(creativeDetail.creative.attributedRetainedRevenue)}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF]">
                  Ret.-Adj. ROAS {creativeDetail.creative.returnAdjustedRoas.formatted}
                </div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Cust. Return vs. RTO
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#FCA5A5]">
                  {creativeDetail.creative.customerReturnRate.formatted}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF]">
                  COD RTO: {creativeDetail.creative.rtoRate.formatted}
                </div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Refund + Rev. Logistics
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#F5B942]">
                  {formatInrExact(
                    creativeDetail.creative.refundExposure +
                      creativeDetail.creative.reverseLogisticsCost
                  )}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF]">
                  Rev. log: {formatInrExact(creativeDetail.creative.reverseLogisticsCost)}
                </div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Fit / Colour / Size
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#F1F5F9]">
                  {creativeDetail.creative.laptopFitReturnCount} /{' '}
                  {creativeDetail.creative.colourMismatchReturnCount} /{' '}
                  {creativeDetail.creative.sizeDimensionReturnCount}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF]">Customer return reasons</div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Parent Creative Linkage
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#818CF8]">
                  {creativeDetail.creative.parentCampaignCreativeLinkagePct.formatted}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF]">
                  {creativeDetail.creative.attributedOrders} attributed orders
                </div>
              </div>
            </div>

            {/* Return Reasons Breakdown */}
            <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Linked Return Reasons (Customer-Initiated vs. COD RTO Separated)
              </h4>
              {creativeDetail.reasonBreakdown.length === 0 ? (
                <p className="text-xs text-[#7E92AF]">
                  No returns recorded for orders attributed to this creative in the active window.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {creativeDetail.reasonBreakdown.map((item) => (
                    <div
                      key={`${item.returnType}-${item.reason}`}
                      className="flex items-center justify-between text-xs border-b border-[#1E2E4A]/60 pb-1.5 last:border-none last:pb-0"
                    >
                      <div className="flex items-center gap-2">
                        <span
                          className={`font-mono text-[10px] ${
                            item.returnType === 'Customer-Initiated Return'
                              ? 'text-[#FCA5A5]'
                              : 'text-[#F5B942]'
                          }`}
                        >
                          [{item.returnType === 'Customer-Initiated Return' ? 'Customer' : 'COD RTO'}]
                        </span>
                        <span className="text-[#E2E8F0]">{item.reason}</span>
                      </div>
                      <span className="font-mono font-medium text-[#F1F5F9]">{item.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* SKU Breakdown */}
            <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 space-y-2.5">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Attributed SKU Mix
              </h4>
              {creativeDetail.skuBreakdown.length === 0 ? (
                <p className="text-xs text-[#7E92AF]">No order lines in active window.</p>
              ) : (
                <div className="space-y-1.5">
                  {creativeDetail.skuBreakdown.map((s) => (
                    <div
                      key={s.sku}
                      className="flex items-center justify-between text-xs border-b border-[#1E2E4A]/60 pb-1.5 last:border-none last:pb-0"
                    >
                      <div>
                        <span className="text-[#F1F5F9] font-medium">
                          {formatProductLabel(s.productName, s.colour)}
                        </span>{' '}
                        <span className="font-mono text-[10px] text-[#64748B]">{s.sku}</span>
                      </div>
                      <div className="font-mono text-xs text-[#CBD5E1]">
                        {s.orders} orders · {s.returnedLines} returned lines
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Underlying Record Actions */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[#1E2E4A] pt-4">
              <button
                type="button"
                onClick={() => onInspectRecord('creatives', creativeDetail.creative.creativeId)}
                className="rounded border border-[#2DD4BF]/40 bg-[#2DD4BF]/10 px-3 py-1.5 text-xs font-medium text-[#2DD4BF] hover:bg-[#2DD4BF]/20 cursor-pointer"
              >
                Inspect Creative Record
              </button>
              <button
                type="button"
                disabled={creativeDetail.linkedOrderIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `Attributed Orders · ${creativeDetail.creative.creativeId}`,
                    subtitle: `${creativeDetail.linkedOrderIds.length} orders · ${creativeDetail.creative.creativeName}`,
                    entityKey: 'orders',
                    recordIds: creativeDetail.linkedOrderIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-3 py-1.5 text-xs text-[#E2E8F0] hover:border-[#2DD4BF]/40 disabled:opacity-40 cursor-pointer"
              >
                Attributed Orders ({creativeDetail.linkedOrderIds.length})
              </button>
              <button
                type="button"
                disabled={creativeDetail.linkedCustomerReturnIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `Customer-Initiated Returns · ${creativeDetail.creative.creativeId}`,
                    subtitle: `${creativeDetail.linkedCustomerReturnIds.length} customer returns`,
                    entityKey: 'returns',
                    recordIds: creativeDetail.linkedCustomerReturnIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-3 py-1.5 text-xs text-[#FCA5A5] hover:border-[#FCA5A5]/40 disabled:opacity-40 cursor-pointer"
              >
                Customer Returns ({creativeDetail.linkedCustomerReturnIds.length})
              </button>
              <button
                type="button"
                disabled={creativeDetail.linkedRtoReturnIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `COD RTO Records · ${creativeDetail.creative.creativeId}`,
                    subtitle: `${creativeDetail.linkedRtoReturnIds.length} RTO records (excluded from customer return rate)`,
                    entityKey: 'returns',
                    recordIds: creativeDetail.linkedRtoReturnIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-3 py-1.5 text-xs text-[#F5B942] hover:border-[#F5B942]/40 disabled:opacity-40 cursor-pointer"
              >
                COD RTO ({creativeDetail.linkedRtoReturnIds.length})
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Creator Investigation Drawer */}
      {creatorDetail && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#040812]/70 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Creator investigation drawer for ${creatorDetail.creator.creatorName}`}
          onClick={() => setSelectedCreatorName(null)}
        >
          <div
            className="h-full w-full max-w-2xl overflow-y-auto border-l border-[#1E2E4A] bg-[#0B1220] p-6 shadow-2xl space-y-5"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#1E2E4A] pb-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px] text-[#7E92AF]">
                  <span>{creatorDetail.creator.sourceCategory}</span>
                  <span>·</span>
                  <span>{creatorDetail.creator.creativeCount} Creatives</span>
                  <span>·</span>
                  <span
                    className={`rounded border px-1.5 py-0.5 text-[10px] ${
                      SIGNAL_STYLE[creatorDetail.creator.evidenceSignalLabel]
                    }`}
                  >
                    {creatorDetail.creator.evidenceSignalLabel}
                  </span>
                </div>
                <h3 className="mt-1 text-base font-semibold text-[#F1F5F9]">
                  {creatorDetail.creator.creatorName}
                </h3>
                <p className="mt-0.5 text-xs text-[#94A3B8]">
                  Platforms: {creatorDetail.creator.platforms.join(', ')} · Creative Return Spread:{' '}
                  <span className="font-mono text-[#E2E8F0]">
                    {creatorDetail.creator.creativeSpreadNote}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedCreatorName(null)}
                className="rounded border border-[#1E2E4A] bg-[#111B2E] p-1.5 text-[#94A3B8] hover:text-[#F1F5F9] cursor-pointer"
                aria-label="Close creator investigation drawer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-lg border border-[#F5B942]/30 bg-[#0E1626] p-3.5 text-xs text-[#CBD5E1] leading-relaxed">
              <strong className="text-[#F1F5F9]">Non-Causality Reminder:</strong> Creator-level
              metrics below are observed associations across attributed orders. Inspect each
              individual creative separately — product spec mismatches, colour rendering, or PDP
              copy discrepancies may explain return elevation rather than creator quality.
            </div>

            {/* Creator Summary Metrics */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Attr. Orders
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#F1F5F9]">
                  {creatorDetail.creator.attributedOrders.toLocaleString('en-IN')}
                </div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Cust. Return Rate
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#FCA5A5]">
                  {creatorDetail.creator.customerReturnRate.formatted}
                </div>
                <div className="font-mono text-[10px] text-[#7E92AF]">
                  RTO {creatorDetail.creator.rtoRate.formatted}
                </div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Retained Rev
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#2DD4BF]">
                  {formatInrCompact(creatorDetail.creator.attributedRetainedRevenue)}
                </div>
              </div>
              <div className="rounded border border-[#1E2E4A] bg-[#0E1626] p-3">
                <div className="text-[10px] uppercase tracking-wider text-[#7E92AF]">
                  Fit / Col / Size
                </div>
                <div className="mt-1 font-mono text-sm font-semibold text-[#F1F5F9]">
                  {creatorDetail.creator.laptopFitReturnCount} /{' '}
                  {creatorDetail.creator.colourMismatchReturnCount} /{' '}
                  {creatorDetail.creator.sizeDimensionReturnCount}
                </div>
              </div>
            </div>

            {/* Individual Creatives by This Creator (Explicitly Separated) */}
            <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 space-y-3">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Individual Creatives by {creatorDetail.creator.creatorName} (Separated View)
              </h4>
              <div className="space-y-2.5">
                {creatorDetail.creatives.map((cr) => (
                  <div
                    key={cr.creativeId}
                    className="rounded border border-[#1E2E4A] bg-[#0B1220] p-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCreatorName(null);
                            setSelectedCreativeId(cr.creativeId);
                          }}
                          className="text-xs font-semibold text-[#2DD4BF] hover:underline cursor-pointer text-left"
                        >
                          {cr.creativeName}
                        </button>
                        <span className="font-mono text-[10px] text-[#7E92AF]">
                          {cr.creativeId}
                        </span>
                        {cr.hasClaimMismatch && (
                          <span className="font-mono text-[10px] text-[#FCA5A5]">
                            [16&quot; Claim Mismatch]
                          </span>
                        )}
                      </div>
                      <div className="text-[11px] text-[#94A3B8]">
                        {formatProductLabel(cr.productName, cr.promotedColour)} · {cr.creativeFormat} · Claim:{' '}
                        <span className="font-mono text-[#CBD5E1]">
                          {cr.advertisedLaptopClaim}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 font-mono text-xs shrink-0">
                      <div className="text-right">
                        <div className="text-[#F1F5F9]">{cr.attributedOrders} ord</div>
                        <div className="text-[10px] text-[#7E92AF]">
                          Ret {formatInrCompact(cr.attributedRetainedRevenue)}
                        </div>
                      </div>
                      <div className="text-right">
                        <div
                          className={
                            (cr.customerReturnRate.value ?? 0) >= 26
                              ? 'text-[#FCA5A5] font-medium'
                              : 'text-[#2DD4BF]'
                          }
                        >
                          {cr.customerReturnRate.formatted}
                        </div>
                        <div className="text-[10px] text-[#7E92AF]">
                          Fit {cr.laptopFitReturnCount} · Col {cr.colourMismatchReturnCount}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Customer Return Reasons for This Creator */}
            <div className="rounded-lg border border-[#1E2E4A] bg-[#0E1626] p-4 space-y-2">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#94A3B8]">
                Customer-Initiated Return Reasons (Excludes COD RTO)
              </h4>
              {creatorDetail.reasonBreakdown.length === 0 ? (
                <p className="text-xs text-[#7E92AF]">
                  No customer-initiated returns attributed to this creator in the active window.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {creatorDetail.reasonBreakdown.map((r) => (
                    <div
                      key={r.reason}
                      className="flex items-center justify-between text-xs border-b border-[#1E2E4A]/60 pb-1.5 last:border-none last:pb-0"
                    >
                      <span className="text-[#E2E8F0]">{r.reason}</span>
                      <span className="font-mono font-medium text-[#F1F5F9]">{r.count}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Underlying Record Drill-downs */}
            <div className="flex flex-wrap items-center gap-2 border-t border-[#1E2E4A] pt-4">
              <button
                type="button"
                disabled={creatorDetail.linkedOrderIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `Attributed Orders · ${creatorDetail.creator.creatorName}`,
                    subtitle: `${creatorDetail.linkedOrderIds.length} orders across ${creatorDetail.creatives.length} creatives`,
                    entityKey: 'orders',
                    recordIds: creatorDetail.linkedOrderIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-3 py-1.5 text-xs text-[#E2E8F0] hover:border-[#2DD4BF]/40 disabled:opacity-40 cursor-pointer"
              >
                Attributed Orders ({creatorDetail.linkedOrderIds.length})
              </button>
              <button
                type="button"
                disabled={creatorDetail.linkedCustomerReturnIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `Customer Returns · ${creatorDetail.creator.creatorName}`,
                    subtitle: `${creatorDetail.linkedCustomerReturnIds.length} customer-initiated returns`,
                    entityKey: 'returns',
                    recordIds: creatorDetail.linkedCustomerReturnIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-3 py-1.5 text-xs text-[#FCA5A5] hover:border-[#FCA5A5]/40 disabled:opacity-40 cursor-pointer"
              >
                Customer Returns ({creatorDetail.linkedCustomerReturnIds.length})
              </button>
              <button
                type="button"
                disabled={creatorDetail.linkedRtoReturnIds.length === 0}
                onClick={() =>
                  onInspectList({
                    title: `COD RTO Records · ${creatorDetail.creator.creatorName}`,
                    subtitle: `${creatorDetail.linkedRtoReturnIds.length} COD RTO records`,
                    entityKey: 'returns',
                    recordIds: creatorDetail.linkedRtoReturnIds,
                  })
                }
                className="rounded border border-[#1E2E4A] bg-[#111B2E] px-3 py-1.5 text-xs text-[#F5B942] hover:border-[#F5B942]/40 disabled:opacity-40 cursor-pointer"
              >
                COD RTO ({creatorDetail.linkedRtoReturnIds.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
