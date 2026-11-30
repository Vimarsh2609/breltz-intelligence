import React, { useMemo, useState } from 'react';
import { AlertTriangle, X } from 'lucide-react';
import {
  formatInrCompact,
  formatInrExact,
  getCampaignInvestigationDetail,
  type CampaignInvestigationRow,
  type FilteredAnalyticsSlice,
  type IndexedDataset,
  type MarketingProfitabilityView,
} from '../../analytics';
import type { EntityKey } from '../../data';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface CampaignProfitabilityPanelProps {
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

interface CampaignGridRow extends Record<string, unknown> {
  campaignId: string;
  campaignName: string;
  platform: string;
  objective: string;
  reportingPeriod: string;
  alignedSpend: number;
  rawSpendCompanyScale: number;
  attributedOrders: number;
  attributedGrossRevenue: number;
  attributedRetainedRevenue: number;
  refundExposure: number;
  returnAdjustedRoasVal: number | null;
  returnAdjustedRoasFormatted: string;
  grossRoasVal: number | null;
  grossRoasFormatted: string;
  roasCompressionPct: number | null;
  customerReturnRateVal: number | null;
  customerReturnRateFormatted: string;
  returnedOrders: number;
  eligibleDeliveredOrders: number;
  rtoRateFormatted: string;
  rtoOrders: number;
  dispatchedCodOrders: number;
  attributionCoverageFormatted: string;
  creativeLinkageFormatted: string;
  ordersMissingCreativeId: number;
  confidence: string;
  historicalRuleCategory: string;
  investigationFlag: string;
  hasSpecMismatchCreative: boolean;
  lowVolumeCaution: boolean;
}

export function CampaignProfitabilityPanel({
  view,
  slice,
  indexed,
  searchQuery,
  onInspectRecord,
  onInspectList,
}: CampaignProfitabilityPanelProps) {
  const [selectedCampaignId, setSelectedCampaignId] = useState<string | null>(null);
  const [ruleFilter, setRuleFilter] = useState<'all' | 'scale-trap' | 'below-18' | 'mismatch'>('all');

  const filteredCampaigns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return view.campaigns.filter((c) => {
      if (
        q &&
        !c.campaignId.toLowerCase().includes(q) &&
        !c.campaignName.toLowerCase().includes(q) &&
        !c.platform.toLowerCase().includes(q) &&
        !c.objective.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (ruleFilter === 'scale-trap') {
        return c.investigationFlag === 'Do Not Auto-Scale — Investigate Returns / Tracking';
      }
      if (ruleFilter === 'below-18') {
        return c.historicalRuleCategory === 'Historically Stop/Review (<1.8× Gross)';
      }
      if (ruleFilter === 'mismatch') {
        return c.hasSpecMismatchCreative;
      }
      return true;
    });
  }, [view.campaigns, searchQuery, ruleFilter]);

  const rows = useMemo<CampaignGridRow[]>(
    () =>
      filteredCampaigns.map((c: CampaignInvestigationRow) => ({
        campaignId: c.campaignId,
        campaignName: c.campaignName,
        platform: c.platform,
        objective: c.objective,
        reportingPeriod: c.reportingPeriod,
        alignedSpend: c.alignedSpend,
        rawSpendCompanyScale: c.rawSpendCompanyScale,
        attributedOrders: c.attributedOrders,
        attributedGrossRevenue: c.attributedGrossRevenue,
        attributedRetainedRevenue: c.attributedRetainedRevenue,
        refundExposure: c.refundExposure,
        returnAdjustedRoasVal: c.returnAdjustedRoas.value,
        returnAdjustedRoasFormatted: c.returnAdjustedRoas.formatted,
        grossRoasVal: c.grossRoas.value,
        grossRoasFormatted: c.grossRoas.formatted,
        roasCompressionPct: c.roasCompressionPct,
        customerReturnRateVal: c.customerReturnRate.value,
        customerReturnRateFormatted: c.customerReturnRate.formatted,
        returnedOrders: c.returnedOrders,
        eligibleDeliveredOrders: c.eligibleDeliveredOrders,
        rtoRateFormatted: c.rtoRate.formatted,
        rtoOrders: c.rtoOrders,
        dispatchedCodOrders: c.dispatchedCodOrders,
        attributionCoverageFormatted: c.attributionCoveragePct.formatted,
        creativeLinkageFormatted: c.creativeLinkageCoveragePct.formatted,
        ordersMissingCreativeId: c.ordersMissingCreativeId,
        confidence: c.confidence,
        historicalRuleCategory: c.historicalRuleCategory,
        investigationFlag: c.investigationFlag,
        hasSpecMismatchCreative: c.hasSpecMismatchCreative,
        lowVolumeCaution: c.lowVolumeCaution,
      })),
    [filteredCampaigns]
  );

  const selectedDetail = useMemo(
    () =>
      selectedCampaignId
        ? getCampaignInvestigationDetail(selectedCampaignId, view, slice, indexed)
        : null,
    [selectedCampaignId, view, slice, indexed]
  );

  const scaleTrapCount = view.campaigns.filter(
    (c) => c.investigationFlag === 'Do Not Auto-Scale — Investigate Returns / Tracking'
  ).length;
  const below18Count = view.campaigns.filter(
    (c) => c.historicalRuleCategory === 'Historically Stop/Review (<1.8× Gross)'
  ).length;
  const specMismatchCount = view.campaigns.filter((c) => c.hasSpecMismatchCreative).length;

  const columns = useMemo<DataTableColumn<CampaignGridRow>[]>(
    () => [
      {
        key: 'campaignName',
        label: 'Campaign & Platform',
        render: (_v, r) => (
          <div className="min-w-[210px]">
            <div className="font-medium text-[#F1F5F9]">
              {r.campaignName}
              {r.hasSpecMismatchCreative && (
                <span className="ml-1.5 font-mono text-[10px] text-[#F5B942]">[16&quot; Claim]</span>
              )}
            </div>
            <div className="font-mono text-[11px] text-[#7E92AF] mt-0.5">
              {r.campaignId} · {r.platform} · {r.objective}
            </div>
            <div className="font-mono text-[10px] text-[#64748B]">{r.reportingPeriod}</div>
          </div>
        ),
      },
      {
        key: 'alignedSpend',
        label: 'Aligned Spend',
        align: 'right',
        render: (_v, r) => (
          <div className="font-mono tabular-nums whitespace-nowrap">
            <div className="text-[#F1F5F9]">{formatInrCompact(r.alignedSpend)}</div>
            <div className="text-[10px] text-[#7E92AF]">Co: {formatInrCompact(r.rawSpendCompanyScale)}</div>
          </div>
        ),
      },
      {
        key: 'attributedRetainedRevenue',
        label: 'Gross → Retained',
        align: 'right',
        render: (_v, r) => (
          <div className="font-mono tabular-nums whitespace-nowrap">
            <div className="text-[#2DD4BF] font-medium">{formatInrCompact(r.attributedRetainedRevenue)}</div>
            <div className="text-[10px] text-[#7E92AF]">
              Gross {formatInrCompact(r.attributedGrossRevenue)} · {r.attributedOrders} ord
            </div>
            <div className="text-[10px] text-[#FCA5A5]">Ref −{formatInrCompact(r.refundExposure)}</div>
          </div>
        ),
      },
      {
        key: 'returnAdjustedRoasVal',
        label: 'Gross → Ret.-Adj. ROAS',
        align: 'right',
        render: (_v, r) => (
          <div className="font-mono tabular-nums whitespace-nowrap">
            <div className="text-[#F1F5F9] font-semibold">{r.returnAdjustedRoasFormatted}</div>
            <div className="text-[10px] text-[#94A3B8]">
              Gross {r.grossRoasFormatted}
              {r.roasCompressionPct !== null ? ` (−${r.roasCompressionPct}%)` : ''}
            </div>
          </div>
        ),
      },
      {
        key: 'customerReturnRateVal',
        label: 'Ret. / COD RTO',
        align: 'right',
        render: (_v, r) => (
          <div className="font-mono tabular-nums whitespace-nowrap">
            <div
              className={
                (r.customerReturnRateVal ?? 0) >= 24
                  ? 'text-[#FCA5A5] font-medium'
                  : 'text-[#CBD5E1]'
              }
            >
              {r.customerReturnRateFormatted} ({r.returnedOrders}/{r.eligibleDeliveredOrders})
            </div>
            <div className="text-[10px] text-[#F5B942]">
              RTO {r.rtoRateFormatted} ({r.rtoOrders}/{r.dispatchedCodOrders})
            </div>
          </div>
        ),
      },
      {
        key: 'ordersMissingCreativeId',
        label: 'UTM / Creative Cov.',
        align: 'right',
        render: (_v, r) => (
          <div className="font-mono tabular-nums whitespace-nowrap">
            <div className="text-[#CBD5E1]">Attr {r.attributionCoverageFormatted}</div>
            <div className="text-[10px] text-[#8DA0BC]">
              Crv {r.creativeLinkageFormatted}
              {r.ordersMissingCreativeId > 0 ? ` (${r.ordersMissingCreativeId} null)` : ''}
            </div>
            <div
              className={`text-[10px] ${
                r.confidence === 'High'
                  ? 'text-[#2DD4BF]'
                  : r.confidence === 'Medium'
                    ? 'text-[#F5B942]'
                    : 'text-[#FCA5A5]'
              }`}
            >
              {r.confidence} Conf.
            </div>
          </div>
        ),
      },
      {
        key: 'investigationFlag',
        label: 'Historical Rule vs. Audit',
        render: (_v, r) => (
          <div className="min-w-[185px] max-w-[230px]">
            <div
              className={`text-[11px] font-medium ${
                r.investigationFlag.startsWith('Do Not Auto-Scale')
                  ? 'text-[#FCA5A5]'
                  : r.investigationFlag.startsWith('Low Gross')
                    ? 'text-[#F5B942]'
                    : r.investigationFlag.startsWith('Monitor')
                      ? 'text-[#93C5FD]'
                      : 'text-[#2DD4BF]'
              }`}
            >
              {r.investigationFlag}
            </div>
            <div className="font-mono text-[10px] text-[#7E92AF] mt-0.5">
              Rule: {r.historicalRuleCategory}
            </div>
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-5">
      {/* Transcript Historical Decision Rule Audit Guardrail */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#0E1626] px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-start gap-2.5 max-w-3xl">
          <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
          <p className="text-[#CBD5E1] leading-relaxed">
            <strong className="text-[#F1F5F9]">Historical Decision Rule Audit (Transcript):</strong>{' '}
            Breltz historically scaled campaigns above <span className="font-mono text-[#F1F5F9]">3.0×</span> platform-reported ROAS and considered stopping below <span className="font-mono text-[#F1F5F9]">1.8×</span> for a week. These are historical rules — <strong>not</strong> automatic recommendations. Campaigns crossing <span className="font-mono">3.0×</span> Gross ROAS with elevated returns, spec-mismatch creatives, or weak creative linkage are explicitly flagged <em>Do Not Auto-Scale</em>.
          </p>
        </div>

        {/* Segmented Audit Filter Buttons */}
        <div className="flex flex-wrap items-center gap-1 rounded-md border border-[#1E2E4A] bg-[#0B1220] p-1">
          {[
            { id: 'all' as const, label: `All (${view.campaigns.length})` },
            { id: 'scale-trap' as const, label: `Do Not Auto-Scale (${scaleTrapCount})` },
            { id: 'below-18' as const, label: `<1.8× Gross (${below18Count})` },
            { id: 'mismatch' as const, label: `16" Claim (${specMismatchCount})` },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setRuleFilter(opt.id)}
              className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                ruleFilter === opt.id
                  ? 'bg-[#12B8A6]/20 text-[#2DD4BF]'
                  : 'text-[#8DA0BC] hover:text-[#F1F5F9]'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Campaign Investigation Table */}
      <DataTable
        state="ready"
        title="Campaign Profitability & Return-Adjusted Audit"
        description="Click any campaign row to open the Campaign Investigation Drawer (Campaign → Creatives, linked orders, customer returns, COD RTOs, product/colour mix, and attribution gaps)."
        columns={columns}
        rows={rows}
        rowKey={(row) => row.campaignId}
        pageSize={15}
        onRowClick={(row) => setSelectedCampaignId(row.campaignId)}
      />

      {/* Campaign Detail Drawer */}
      {selectedDetail && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-[#040812]/70 backdrop-blur-[2px]"
          role="dialog"
          aria-modal="true"
          aria-label={`Campaign Investigation: ${selectedDetail.campaign.campaignName}`}
        >
          <div className="w-full max-w-2xl bg-[#0B1220] border-l border-[#1E2E4A] h-full flex flex-col shadow-2xl">
            <div className="px-5 py-4 border-b border-[#1E2E4A] flex items-start justify-between gap-3">
              <div>
                <div className="font-mono text-[11px] text-[#2DD4BF]">
                  {selectedDetail.campaign.campaignId} · {selectedDetail.campaign.platform} ·{' '}
                  {selectedDetail.campaign.objective}
                </div>
                <h3 className="text-base font-semibold text-[#F1F5F9] mt-0.5">
                  {selectedDetail.campaign.campaignName}
                </h3>
                <div className="text-xs text-[#8DA0BC] mt-0.5">
                  Active window: {selectedDetail.campaign.reportingPeriod} · {selectedDetail.campaign.status}
                </div>
              </div>
              <button
                type="button"
                aria-label="Close campaign detail drawer"
                onClick={() => setSelectedCampaignId(null)}
                className="rounded-md p-1.5 text-[#8DA0BC] hover:bg-[#162238] hover:text-[#F1F5F9]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* Investigation Flag Notice */}
              <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] p-3.5 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#F1F5F9]">
                    {selectedDetail.campaign.investigationFlag}
                  </span>
                  <span className="font-mono text-[11px] text-[#94A3B8]">
                    {selectedDetail.campaign.historicalRuleCategory}
                  </span>
                </div>
                <p className="text-[#CBD5E1] leading-relaxed">
                  {selectedDetail.campaign.investigationNote}
                </p>
              </div>

              {/* KPI Summary Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono tabular-nums">
                <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] p-3">
                  <div className="text-[10px] text-[#7E92AF]">Aligned Spend</div>
                  <div className="text-sm font-semibold text-[#F1F5F9] mt-0.5">
                    {formatInrCompact(selectedDetail.campaign.alignedSpend)}
                  </div>
                  <div className="text-[10px] text-[#64748B]">
                    Co: {formatInrCompact(selectedDetail.campaign.rawSpendCompanyScale)}
                  </div>
                </div>
                <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] p-3">
                  <div className="text-[10px] text-[#7E92AF]">Ret.-Adj. / Gross ROAS</div>
                  <div className="text-sm font-semibold text-[#2DD4BF] mt-0.5">
                    {selectedDetail.campaign.returnAdjustedRoas.formatted}
                  </div>
                  <div className="text-[10px] text-[#94A3B8]">
                    Gross {selectedDetail.campaign.grossRoas.formatted}
                  </div>
                </div>
                <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] p-3">
                  <div className="text-[10px] text-[#7E92AF]">Refund + Rev. Ops</div>
                  <div className="text-sm font-semibold text-[#FCA5A5] mt-0.5">
                    {formatInrCompact(
                      selectedDetail.campaign.refundExposure +
                        selectedDetail.campaign.reverseLogisticsCost
                    )}
                  </div>
                  <div className="text-[10px] text-[#8DA0BC]">
                    Ref {formatInrCompact(selectedDetail.campaign.refundExposure)}
                  </div>
                </div>
                <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] p-3">
                  <div className="text-[10px] text-[#7E92AF]">Ret. / COD RTO</div>
                  <div className="text-sm font-semibold text-[#F1F5F9] mt-0.5">
                    {selectedDetail.campaign.customerReturnRate.formatted}
                  </div>
                  <div className="text-[10px] text-[#F5B942]">
                    RTO {selectedDetail.campaign.rtoRate.formatted}
                  </div>
                </div>
              </div>

              {/* Linked Entity Action Buttons */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => onInspectRecord('campaigns', selectedDetail.campaign.campaignId)}
                  className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2.5 py-1.5 font-mono text-[11px] text-[#CBD5E1] hover:border-[#2DD4BF]/50"
                >
                  Inspect Raw Campaign Record
                </button>
                <button
                  type="button"
                  disabled={selectedDetail.linkedOrderIds.length === 0}
                  onClick={() =>
                    onInspectList({
                      title: `${selectedDetail.campaign.campaignId} — Attributed Orders`,
                      subtitle: `${selectedDetail.linkedOrderIds.length} orders in active window`,
                      entityKey: 'orders',
                      recordIds: selectedDetail.linkedOrderIds.slice(0, 40),
                    })
                  }
                  className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2.5 py-1.5 font-mono text-[11px] text-[#2DD4BF] hover:border-[#2DD4BF]/50 disabled:opacity-40"
                >
                  Orders ({selectedDetail.linkedOrderIds.length})
                </button>
                <button
                  type="button"
                  disabled={selectedDetail.linkedCustomerReturnIds.length === 0}
                  onClick={() =>
                    onInspectList({
                      title: `${selectedDetail.campaign.campaignId} — Customer-Initiated Returns`,
                      subtitle: `${selectedDetail.linkedCustomerReturnIds.length} customer return lines`,
                      entityKey: 'returns',
                      recordIds: selectedDetail.linkedCustomerReturnIds.slice(0, 40),
                    })
                  }
                  className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2.5 py-1.5 font-mono text-[11px] text-[#FCA5A5] hover:border-[#FCA5A5]/50 disabled:opacity-40"
                >
                  Customer Returns ({selectedDetail.linkedCustomerReturnIds.length})
                </button>
                <button
                  type="button"
                  disabled={selectedDetail.linkedRtoReturnIds.length === 0}
                  onClick={() =>
                    onInspectList({
                      title: `${selectedDetail.campaign.campaignId} — COD RTO Records`,
                      subtitle: `${selectedDetail.linkedRtoReturnIds.length} courier RTO lines`,
                      entityKey: 'returns',
                      recordIds: selectedDetail.linkedRtoReturnIds.slice(0, 40),
                    })
                  }
                  className="rounded border border-[#1E2E4A] bg-[#111B2E] px-2.5 py-1.5 font-mono text-[11px] text-[#F5B942] hover:border-[#F5B942]/50 disabled:opacity-40"
                >
                  COD RTO ({selectedDetail.linkedRtoReturnIds.length})
                </button>
                {selectedDetail.missingCreativeOrderIds.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      onInspectList({
                        title: `${selectedDetail.campaign.campaignId} — Orders Missing Creative ID`,
                        subtitle: `${selectedDetail.missingCreativeOrderIds.length} partial-UTM orders without creativeId`,
                        entityKey: 'orders',
                        recordIds: selectedDetail.missingCreativeOrderIds.slice(0, 40),
                      })
                    }
                    className="rounded border border-[#F5B942]/40 bg-[#111B2E] px-2.5 py-1.5 font-mono text-[11px] text-[#F5B942]"
                  >
                    Missing Creative ID ({selectedDetail.missingCreativeOrderIds.length})
                  </button>
                )}
              </div>

              {/* Campaign -> AdSet -> Creative Hierarchy */}
              <div className="space-y-2">
                <h4 className="font-semibold text-[#F1F5F9]">
                  Campaign → Creative Hierarchy ({selectedDetail.creatives.length} creatives)
                </h4>
                <p className="text-[11px] text-[#7E92AF]">{selectedDetail.adSetGrainNote}</p>
                <div className="divide-y divide-[#1E2E4A]/70 rounded-md border border-[#1E2E4A] bg-[#0E1626]">
                  {selectedDetail.creatives.length === 0 ? (
                    <div className="p-3 text-[#7E92AF]">No creatives active in this filter slice.</div>
                  ) : (
                    selectedDetail.creatives.map((cr) => (
                      <div key={cr.creativeId} className="p-3 flex items-center justify-between gap-3">
                        <div>
                          <div className="font-medium text-[#F1F5F9]">
                            {cr.creativeName}
                            {cr.hasClaimMismatch && (
                              <span className="ml-1.5 font-mono text-[10px] text-[#FCA5A5]">
                                [16&quot; Mismatch]
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-[#7E92AF]">
                            {cr.creativeId} · {cr.creatorName} · {cr.promotedColour} · {cr.creativeFormat}
                          </div>
                        </div>
                        <div className="text-right font-mono tabular-nums whitespace-nowrap">
                          <div className="text-[#CBD5E1]">
                            {cr.attributedOrders} ord · Ret {cr.customerReturnRate.formatted}
                          </div>
                          <div className="text-[11px] text-[#2DD4BF]">
                            {formatInrCompact(cr.attributedRetainedRevenue)} · {cr.returnAdjustedRoas.formatted}
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Product & Colour Distribution */}
              <div className="space-y-2">
                <h4 className="font-semibold text-[#F1F5F9]">Product &amp; Colour Distribution</h4>
                <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-[#1E2E4A] text-[#7E92AF]">
                        <th className="py-2 px-3">Product &amp; Colour</th>
                        <th className="py-2 px-3 text-right">Orders</th>
                        <th className="py-2 px-3 text-right">Return Rate</th>
                        <th className="py-2 px-3 text-right">Retained Rev</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#1E2E4A]/60 font-mono tabular-nums">
                      {selectedDetail.productColourBreakdown.slice(0, 8).map((pc) => (
                        <tr key={`${pc.productName}-${pc.colour}`}>
                          <td className="py-1.5 px-3 font-sans text-[#CBD5E1]">
                            {pc.productName} <span className="text-[#7E92AF]">({pc.colour})</span>
                          </td>
                          <td className="py-1.5 px-3 text-right text-[#F1F5F9]">{pc.orders}</td>
                          <td className="py-1.5 px-3 text-right text-[#CBD5E1]">
                            {pc.returnRate.formatted}
                          </td>
                          <td className="py-1.5 px-3 text-right text-[#2DD4BF]">
                            {formatInrExact(pc.retainedRevenue)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Reason Breakdown (Customer vs RTO separated) & Attribution Classification */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <h4 className="font-semibold text-[#F1F5F9]">Customer-Initiated Return Reasons</h4>
                  <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] p-3 space-y-1.5 font-mono text-[11px]">
                    {selectedDetail.customerReasonBreakdown.length === 0 ? (
                      <div className="text-[#7E92AF]">None in active window</div>
                    ) : (
                      selectedDetail.customerReasonBreakdown.map((r) => (
                        <div key={r.reason} className="flex justify-between gap-2">
                          <span className="font-sans text-[#CBD5E1]">{r.reason}</span>
                          <span className="text-[#FCA5A5] tabular-nums">
                            {r.count} ({r.sharePct?.toFixed(1) ?? '0.0'}%)
                          </span>
                        </div>
                      ))
                    )}
                    {selectedDetail.rtoReasonBreakdown.length > 0 && (
                      <div className="pt-2 mt-2 border-t border-[#1E2E4A] space-y-1">
                        <div className="text-[10px] text-[#F5B942] font-sans font-medium">
                          Separate COD RTO Reasons
                        </div>
                        {selectedDetail.rtoReasonBreakdown.map((r) => (
                          <div key={r.reason} className="flex justify-between gap-2">
                            <span className="font-sans text-[#94A3B8]">{r.reason}</span>
                            <span className="text-[#F5B942] tabular-nums">{r.count}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  <h4 className="font-semibold text-[#F1F5F9]">Attribution Classification Mix</h4>
                  <div className="rounded-md border border-[#1E2E4A] bg-[#0E1626] p-3 space-y-1.5 font-mono text-[11px]">
                    {selectedDetail.attributionBreakdown.length === 0 ? (
                      <div className="text-[#7E92AF]">None in active window</div>
                    ) : (
                      selectedDetail.attributionBreakdown.map((a) => (
                        <div key={a.classification} className="flex justify-between gap-2">
                          <span className="font-sans text-[#CBD5E1]">{a.classification}</span>
                          <span className="text-[#2DD4BF] tabular-nums">
                            {a.orders} ({a.sharePct?.toFixed(1) ?? '0.0'}%)
                          </span>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
