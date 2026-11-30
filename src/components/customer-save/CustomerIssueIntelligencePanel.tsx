import React, { useMemo, useState } from 'react';
import { FileSearch, Filter, MessageSquareQuote, Users } from 'lucide-react';
import type {
  CustomerIssueTaxonomyCategory,
  CustomerSaveCentreView,
  IssueBreakdownRow,
} from '../../analytics';
import type { EntityKey } from '../../data';
import { HorizontalComparisonChart } from '../charts/AnalyticsCharts';
import { ChartContainer } from '../ui/ChartContainer';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface CustomerIssueIntelligencePanelProps {
  view: CustomerSaveCentreView;
  onFilterByIssueCategory: (category: CustomerIssueTaxonomyCategory) => void;
  onInspectEntity: (entityKey: EntityKey, recordId: string) => void;
  onInspectTicketList: (title: string, subtitle: string, ticketIds: string[]) => void;
}

interface CategoryTableRow extends Record<string, unknown> {
  category: CustomerIssueTaxonomyCategory;
  ticketCount: number;
  ticketShareFormatted: string;
  uniqueCustomers: number;
  linkedOrderCases: number;
  unlinkedTickets: number;
  avgConfidenceFormatted: string;
  avgResolutionHoursFormatted: string;
  customerReturnedCases: number;
  eligibleDeliveredCases: number;
  conversionRateVal: number;
  conversionRateFormatted: string;
  topProduct: string;
  sampleTicketIds: string[];
}

interface BreakdownTableRow extends Record<string, unknown> {
  key: string;
  label: string;
  sublabel: string;
  totalTickets: number;
  laptopFit: number;
  colourMismatch: number;
  sizeDimensions: number;
  qualityDefect: number;
  deliveryFulfilment: number;
  returnConversionVal: number;
  returnConversionFormatted: string;
  topIssue: CustomerIssueTaxonomyCategory;
}

interface VerbatimAuditRow extends Record<string, unknown> {
  ticketId: string;
  ticketDate: string;
  customerName: string;
  orderIdDisplay: string;
  rawOrderId: string | null;
  channel: string;
  rawMessage: string;
  structuredCategory: string;
  deterministicCategory: string;
  confidencePct: number;
  confidenceLevel: string;
  matchedKeywordsText: string;
}

function mapBreakdownRows(rows: IssueBreakdownRow[]): BreakdownTableRow[] {
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    sublabel: r.sublabel,
    totalTickets: r.totalTickets,
    laptopFit: r.laptopFit,
    colourMismatch: r.colourMismatch,
    sizeDimensions: r.sizeDimensions,
    qualityDefect: r.qualityDefect,
    deliveryFulfilment: r.deliveryFulfilment,
    returnConversionVal: r.returnConversionRate.value ?? -1,
    returnConversionFormatted: r.returnConversionRate.formatted,
    topIssue: r.topIssue,
  }));
}

export function CustomerIssueIntelligencePanel({
  view,
  onFilterByIssueCategory,
  onInspectEntity,
  onInspectTicketList,
}: CustomerIssueIntelligencePanelProps) {
  const [breakdownView, setBreakdownView] = useState<'product' | 'colour' | 'channel'>('product');
  const { issueIntelligence } = view;

  const categoryRows = useMemo<CategoryTableRow[]>(
    () =>
      issueIntelligence.byCategory.map((row) => ({
        category: row.category,
        ticketCount: row.ticketCount,
        ticketShareFormatted:
          row.ticketSharePct !== null ? `${row.ticketSharePct.toFixed(1)}%` : 'N/A',
        uniqueCustomers: row.uniqueCustomers,
        linkedOrderCases: row.linkedOrderCases,
        unlinkedTickets: row.unlinkedTickets,
        avgConfidenceFormatted:
          row.avgConfidencePct !== null ? `${row.avgConfidencePct.toFixed(0)}%` : '—',
        avgResolutionHoursFormatted:
          row.avgResolutionHoursEst !== null ? `${row.avgResolutionHoursEst.toFixed(1)}h (est)` : '—',
        customerReturnedCases: row.customerReturnedCases,
        eligibleDeliveredCases: row.eligibleDeliveredCases,
        conversionRateVal: row.issueToReturnConversionRate.value ?? -1,
        conversionRateFormatted: row.issueToReturnConversionRate.formatted,
        topProduct: row.topProduct,
        sampleTicketIds: row.sampleTicketIds,
      })),
    [issueIntelligence.byCategory]
  );

  const categoryColumns = useMemo<DataTableColumn<CategoryTableRow>[]>(
    () => [
      {
        key: 'category',
        label: '10-Category Taxonomy',
        render: (_v, row) => (
          <div className="min-w-[165px]">
            <div className="font-medium text-[#F1F5F9]">{row.category}</div>
            <div className="text-[10.5px] text-[#7E92AF]">Top SKU: {row.topProduct}</div>
          </div>
        ),
      },
      {
        key: 'ticketCount',
        label: 'Tickets',
        align: 'right',
        render: (_v, row) => (
          <div className="font-mono tabular-nums">
            <span className="text-[#F1F5F9] font-medium">{row.ticketCount}</span>{' '}
            <span className="text-[11px] text-[#8DA0BC]">({row.ticketShareFormatted})</span>
          </div>
        ),
      },
      {
        key: 'uniqueCustomers',
        label: 'Unique Customers',
        align: 'right',
        render: (v) => <span className="font-mono tabular-nums">{Number(v)}</span>,
      },
      {
        key: 'linkedOrderCases',
        label: 'Linked / Unlinked',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-xs tabular-nums">
            <span className="text-[#CBD5E1]">{row.linkedOrderCases}</span>
            <span className="text-[#4B5F7E]"> / </span>
            <span className={row.unlinkedTickets > 0 ? 'text-[#F5B942]' : 'text-[#7E92AF]'}>
              {row.unlinkedTickets}
            </span>
          </span>
        ),
      },
      {
        key: 'conversionRateVal',
        label: 'Issue → Return Conversion',
        align: 'right',
        render: (_v, row) => (
          <div className="font-mono tabular-nums">
            <span
              className={
                row.conversionRateVal >= 25
                  ? 'text-[#FCA5A5] font-semibold'
                  : row.conversionRateVal >= 12
                    ? 'text-[#F5B942]'
                    : 'text-[#2DD4BF]'
              }
            >
              {row.conversionRateFormatted}
            </span>
            <div className="text-[10px] text-[#7E92AF]">
              {row.customerReturnedCases}/{row.eligibleDeliveredCases} delivered
            </div>
          </div>
        ),
      },
      {
        key: 'avgResolutionHoursFormatted',
        label: 'Est. Resolution',
        align: 'right',
        render: (v) => <span className="font-mono text-xs text-[#CBD5E1]">{String(v)}</span>,
      },
      {
        key: 'avgConfidenceFormatted',
        label: 'Rule Confidence',
        align: 'right',
        render: (v) => <span className="font-mono text-xs text-[#A5B4FC]">{String(v)}</span>,
      },
    ],
    []
  );

  const activeBreakdownRows = useMemo<BreakdownTableRow[]>(() => {
    if (breakdownView === 'product') return mapBreakdownRows(issueIntelligence.byProductSku);
    if (breakdownView === 'colour') return mapBreakdownRows(issueIntelligence.byColour);
    return mapBreakdownRows(issueIntelligence.byChannel);
  }, [breakdownView, issueIntelligence]);

  const breakdownColumns = useMemo<DataTableColumn<BreakdownTableRow>[]>(
    () => [
      {
        key: 'label',
        label:
          breakdownView === 'product'
            ? 'Product / SKU'
            : breakdownView === 'colour'
              ? 'Colourway'
              : 'Sales Channel',
        render: (_v, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">{row.label}</div>
            {row.sublabel && <div className="font-mono text-[10.5px] text-[#7E92AF]">{row.sublabel}</div>}
          </div>
        ),
      },
      {
        key: 'totalTickets',
        label: 'Tickets',
        align: 'right',
        render: (v) => <span className="font-mono font-semibold text-[#F1F5F9]">{Number(v)}</span>,
      },
      {
        key: 'laptopFit',
        label: 'Laptop Fit',
        align: 'right',
        render: (v) => (
          <span className={Number(v) > 0 ? 'font-mono text-[#FCA5A5]' : 'font-mono text-[#4B5F7E]'}>
            {Number(v)}
          </span>
        ),
      },
      {
        key: 'colourMismatch',
        label: 'Colour',
        align: 'right',
        render: (v) => (
          <span className={Number(v) > 0 ? 'font-mono text-[#F5B942]' : 'font-mono text-[#4B5F7E]'}>
            {Number(v)}
          </span>
        ),
      },
      {
        key: 'sizeDimensions',
        label: 'Size / Dim',
        align: 'right',
        render: (v) => <span className="font-mono text-[#CBD5E1]">{Number(v)}</span>,
      },
      {
        key: 'qualityDefect',
        label: 'Quality',
        align: 'right',
        render: (v) => <span className="font-mono text-[#CBD5E1]">{Number(v)}</span>,
      },
      {
        key: 'deliveryFulfilment',
        label: 'Delivery',
        align: 'right',
        render: (v) => <span className="font-mono text-[#CBD5E1]">{Number(v)}</span>,
      },
      {
        key: 'topIssue',
        label: 'Top Issue',
        render: (v) => <span className="text-xs text-[#5EEAD4]">{String(v)}</span>,
      },
      {
        key: 'returnConversionVal',
        label: 'Return Conv.',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-xs text-[#E2E8F0]">{row.returnConversionFormatted}</span>
        ),
      },
    ],
    [breakdownView]
  );

  const verbatimRows = useMemo<VerbatimAuditRow[]>(
    () =>
      issueIntelligence.verbatimAuditSamples.map((s) => ({
        ticketId: s.ticketId,
        ticketDate: s.ticketDate,
        customerName: s.customerName,
        orderIdDisplay: s.orderId ?? 'Unlinked',
        rawOrderId: s.orderId,
        channel: s.channel,
        rawMessage: s.rawMessage,
        structuredCategory: s.structuredCategory,
        deterministicCategory: s.deterministicCategory,
        confidencePct: s.confidencePct,
        confidenceLevel: s.confidenceLevel,
        matchedKeywordsText:
          s.matchedKeywords.length > 0 ? s.matchedKeywords.join(', ') : 'Fallback / Unclassified',
      })),
    [issueIntelligence.verbatimAuditSamples]
  );

  const verbatimColumns = useMemo<DataTableColumn<VerbatimAuditRow>[]>(
    () => [
      {
        key: 'ticketId',
        label: 'Ticket',
        render: (_v, row) => (
          <div className="min-w-[105px]">
            <div className="font-mono text-xs text-[#2DD4BF]">{row.ticketId}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">{row.ticketDate}</div>
          </div>
        ),
      },
      {
        key: 'customerName',
        label: 'Customer & Order',
        render: (_v, row) => (
          <div className="min-w-[128px]">
            <div className="text-xs text-[#F1F5F9]">{row.customerName}</div>
            <div
              className={
                row.rawOrderId
                  ? 'font-mono text-[10.5px] text-[#8DA0BC]'
                  : 'font-mono text-[10.5px] italic text-[#F5B942]'
              }
            >
              {row.orderIdDisplay} · {row.channel}
            </div>
          </div>
        ),
      },
      {
        key: 'rawMessage',
        label: 'Verbatim Original Customer Message (Preserved)',
        render: (v) => (
          <div className="min-w-[260px] max-w-md whitespace-normal text-xs text-[#F1F5F9] italic leading-relaxed">
            &ldquo;{String(v)}&rdquo;
          </div>
        ),
      },
      {
        key: 'deterministicCategory',
        label: 'Deterministic Taxonomy',
        render: (_v, row) => (
          <div className="min-w-[140px]">
            <div className="text-xs font-semibold text-[#2DD4BF]">{row.deterministicCategory}</div>
            <div className="text-[10.5px] text-[#8DA0BC]">
              CRM Tag: {row.structuredCategory}
            </div>
          </div>
        ),
      },
      {
        key: 'matchedKeywordsText',
        label: 'Rule Evidence & Confidence',
        render: (_v, row) => (
          <div className="min-w-[155px] max-w-[210px] whitespace-normal">
            <div className="font-mono text-[11px] text-[#CBD5E1]">{row.matchedKeywordsText}</div>
            <div className="font-mono text-[10.5px] text-[#A5B4FC]">
              {row.confidencePct}% ({row.confidenceLevel})
            </div>
          </div>
        ),
      },
    ],
    []
  );

  const maxTrendTotal = useMemo(
    () => Math.max(1, ...issueIntelligence.trendsOverTime.map((t) => t.totalTickets)),
    [issueIntelligence.trendsOverTime]
  );

  const nonZeroCategories = issueIntelligence.byCategory.filter((c) => c.ticketCount > 0);

  return (
    <div className="space-y-6">
      {/* Top Row: Frequency Chart + First-Time vs Repeat Cohort */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-7">
          <ChartContainer
            state={nonZeroCategories.length > 0 ? 'ready' : 'empty'}
            title="Issue Taxonomy Frequency (Deterministic Keyword Rules)"
            subtitle="Click any issue category bar to filter the entire Customer Save Centre to that taxonomy bucket."
            metaLabel={`${nonZeroCategories.length} active / 10 canonical`}
          >
            <HorizontalComparisonChart
              items={nonZeroCategories.map((c) => ({
                id: c.category,
                label: c.category,
                sublabel: `Return conv: ${c.issueToReturnConversionRate.formatted} · ${c.uniqueCustomers} unique customers`,
                value: c.ticketCount,
                formattedValue: `${c.ticketCount}`,
                secondaryValue: c.ticketSharePct !== null ? `${c.ticketSharePct.toFixed(1)}%` : 'N/A',
                tone:
                  c.category === 'Laptop Fit' || c.category === 'Quality / Stitching Defect'
                    ? 'crimson'
                    : c.category === 'Colour Mismatch' || c.category === 'Size & Dimensions'
                      ? 'amber'
                      : 'indigo',
              }))}
              onSelectItem={(item) =>
                onFilterByIssueCategory(item.id as CustomerIssueTaxonomyCategory)
              }
            />
          </ChartContainer>
        </div>

        <div className="xl:col-span-5 space-y-4">
          {/* First-Time vs Repeat Cohort Comparison */}
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
                <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                  First-Time vs. Repeat Customer Issues
                </h3>
              </div>
              <span className="font-mono text-[11px] text-[#8DA0BC]">Lifecycle Grain</span>
            </div>
            <p className="text-xs text-[#A8B6CC]">
              Compares pre-return friction and issue-to-return conversion between Stage 2.1
              order-derived First-Time and Repeat customer cohorts.
            </p>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {issueIntelligence.byCustomerCohort.map((c) => (
                <div
                  key={c.cohort}
                  className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3.5 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-xs font-semibold text-[#F1F5F9]">
                      {c.cohort}
                    </span>
                    <span className="font-mono text-xs text-[#2DD4BF] tabular-nums">
                      {c.totalTickets} tickets
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8DA0BC]">
                    Unique customers:{' '}
                    <span className="font-mono text-[#CBD5E1]">{c.uniqueCustomers}</span>
                  </div>
                  <div className="text-[11px] text-[#8DA0BC]">
                    Top issue: <span className="text-[#F5B942]">{c.topIssue}</span>
                  </div>
                  <div className="text-[11px] text-[#8DA0BC]">
                    Issue → Return Conv:{' '}
                    <span className="font-mono text-[#FCA5A5]">
                      {c.returnConversionRate.formatted}
                    </span>
                  </div>
                  <div className="text-[11px] text-[#8DA0BC]">
                    Est. resolution:{' '}
                    <span className="font-mono text-[#CBD5E1]">
                      {c.avgResolutionHoursEst !== null
                        ? `${c.avgResolutionHoursEst.toFixed(1)}h`
                        : 'N/A'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Issue Trend Over Time */}
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                Issue Volume Trend Over Time
              </h3>
              <span className="font-mono text-[11px] text-[#8DA0BC]">
                {issueIntelligence.trendsOverTime.length} periods
              </span>
            </div>
            {issueIntelligence.trendsOverTime.length === 0 ? (
              <p className="text-xs text-[#8DA0BC]">No support tickets in the active window.</p>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {issueIntelligence.trendsOverTime.map((pt) => {
                  const pctWidth = Math.max(4, Math.round((pt.totalTickets / maxTrendTotal) * 100));
                  return (
                    <div key={pt.bucketKey} className="space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="font-mono text-[#CBD5E1]">{pt.label}</span>
                        <span className="font-mono text-[#8DA0BC] tabular-nums">
                          {pt.totalTickets} total · Fit {pt.laptopFit} · Colour {pt.colourMismatch} ·
                          Size {pt.sizeDimensions}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded bg-[#0E1626] overflow-hidden">
                        <div
                          className="h-full rounded bg-gradient-to-r from-[#12B8A6] to-[#818CF8]"
                          style={{ width: `${pctWidth}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Full 10-Category Taxonomy Matrix */}
      <DataTable
        state="ready"
        title="10-Category Customer Issue Taxonomy & Return Conversion Ledger"
        description="Every canonical issue category (including Unclassified and Other) with linked vs unlinked tickets, deterministic rule confidence, estimated resolution time, and issue-to-return conversion. Click any row to inspect matching tickets."
        columns={categoryColumns}
        rows={categoryRows}
        rowKey={(row) => row.category}
        pageSize={10}
        onRowClick={(row) => {
          if (row.sampleTicketIds.length > 0) {
            onInspectTicketList(
              `Support Tickets: ${row.category}`,
              `${row.ticketCount} tickets in active window · Return conv ${row.conversionRateFormatted}`,
              row.sampleTicketIds
            );
          }
        }}
      />

      {/* Product / SKU, Colour, Channel Breakdown Switcher */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
            <Filter className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span className="font-semibold text-[#F1F5F9]">Issue Breakdown Slice:</span>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Breakdown dimension">
            {(
              [
                { id: 'product', label: 'By Product / SKU' },
                { id: 'colour', label: 'By Colourway' },
                { id: 'channel', label: 'By Sales Channel' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setBreakdownView(opt.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  breakdownView === opt.id
                    ? 'border-[#2DD4BF]/60 bg-[#12B8A6]/15 text-[#F1F5F9]'
                    : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <DataTable
          state="ready"
          title={
            breakdownView === 'product'
              ? 'Customer Issues by Product & SKU'
              : breakdownView === 'colour'
                ? 'Customer Issues by Colourway'
                : 'Customer Issues by Sales Channel'
          }
          description="Highlights where laptop-fit, colour-mismatch, dimension, quality, and delivery friction concentrate before returns are initiated."
          columns={breakdownColumns}
          rows={activeBreakdownRows}
          rowKey={(row) => row.key}
          pageSize={10}
        />
      </div>

      {/* Verbatim Message vs Deterministic Classification Auditor */}
      <div className="space-y-2">
        <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#CBD5E1]">
          <MessageSquareQuote className="h-4 w-4 text-[#2DD4BF] shrink-0 mt-0.5" aria-hidden="true" />
          <div>
            <strong className="text-[#F1F5F9]">
              Verbatim Customer Voice Preservation Audit:
            </strong>{' '}
            Original free-text customer messages from Freshdesk / support records are never
            overwritten. Each ticket below displays the exact raw text alongside its deterministic
            keyword classification, matched rule tokens, and confidence score. Click any row to
            inspect the full support ticket record.
          </div>
        </div>

        <DataTable
          state="ready"
          title="Verbatim Raw Message vs. Deterministic Keyword Classification Auditor"
          description="Auditable classification transparency — vague or empty dropdowns are routed explicitly to Unclassified rather than forced into a false root cause."
          columns={verbatimColumns}
          rows={verbatimRows}
          rowKey={(row) => row.ticketId}
          pageSize={8}
          onRowClick={(row) => onInspectEntity('supportTickets', row.ticketId)}
          headerActions={
            <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#8DA0BC]">
              <FileSearch className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              Deterministic Rules
            </span>
          }
        />
      </div>
    </div>
  );
}
