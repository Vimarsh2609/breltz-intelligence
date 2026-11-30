import React, { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  ChevronDown,
  ChevronUp,
  Database,
  Plug,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import type {
  CommandCentreSummary,
  ConnectorId,
  ConnectorStatus,
  SourceConnectorRecord,
} from '../../analytics';
import { KpiCard } from '../ui/KpiCard';

interface IntegrationCommandCentrePanelProps {
  summary: CommandCentreSummary;
  connectors: SourceConnectorRecord[];
  reportingWindow: { startDate: string; endDate: string; label: string };
  onInspectConnector: (connectorId: ConnectorId) => void;
  onStartImportForSource: (connectorId: ConnectorId) => void;
  onJumpToQuality: () => void;
  onJumpToJobs: () => void;
}

function getStatusTextStyle(status: ConnectorStatus): string {
  switch (status) {
    case 'Connected':
      return 'text-[#2DD4BF]';
    case 'Simulated':
      return 'text-[#5EEAD4]';
    case 'Import Available':
      return 'text-[#A599FF]';
    case 'Awaiting Configuration':
      return 'text-[#F5B942]';
    case 'Failed':
      return 'text-[#FCA5A5]';
    case 'Disabled':
      return 'text-[#8DA0BC]';
  }
}

function getQualityTextStyle(status: SourceConnectorRecord['dataQualityStatus']): string {
  switch (status) {
    case 'Healthy':
      return 'text-[#2DD4BF]';
    case 'Warnings Active':
      return 'text-[#F5B942]';
    case 'Pending Import':
      return 'text-[#A599FF]';
    case 'Attention Required':
      return 'text-[#FCA5A5]';
  }
}

export function IntegrationCommandCentrePanel({
  summary,
  connectors,
  reportingWindow,
  onInspectConnector,
  onStartImportForSource,
  onJumpToQuality,
  onJumpToJobs,
}: IntegrationCommandCentrePanelProps) {
  const [showHealthFormula, setShowHealthFormula] = useState(false);

  return (
    <div className="space-y-6">
      {/* Separation Notice: Integration Health vs. Business Performance */}
      <div className="rounded-lg border border-[#94B3DB]/18 bg-[#111B2E] px-4 py-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-[#F1F5F9]">
            Data Operations Health Is Tracked Separately From Business Performance
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#A8B6CC] leading-relaxed">
            {summary.integrationHealth.businessPerformanceSeparationNote} Live external OAuth/API
            connections: <span className="font-mono text-[#F5B942] tabular-nums">{summary.connectedSources}</span> (all
            sources below are explicitly labelled Simulated, Import Available, or Awaiting Configuration).
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowHealthFormula((prev) => !prev)}
          aria-expanded={showHealthFormula}
          className="inline-flex items-center gap-1.5 self-start sm:self-center shrink-0 rounded border border-[#94B3DB]/22 bg-[#17243A] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>Health Score Formula ({summary.integrationHealth.overallScore}/100)</span>
          {showHealthFormula ? (
            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
          )}
        </button>
      </div>

      {/* Expandable Transparent Health Formula Breakdown */}
      {showHealthFormula && (
        <section
          aria-label="Transparent integration health score formula"
          className="rounded-lg border border-[#2DD4BF]/25 bg-[#111B2E] p-4 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Transparent Integration Health Score Calculation
            </h3>
            <span className="font-mono text-xs text-[#2DD4BF] tabular-nums">
              Composite Score: {summary.integrationHealth.overallScore.toFixed(1)} / 100
            </span>
          </div>
          <p className="text-xs text-[#A8B6CC]">{summary.integrationHealth.formulaDescription}</p>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {summary.integrationHealth.components.map((comp) => (
              <div
                key={comp.category}
                className="rounded border border-[#94B3DB]/14 bg-[#17243A] p-3 space-y-1"
              >
                <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#E2E8F0]">
                  <span>{comp.category}</span>
                  <span className="font-mono text-[11px] text-[#8DA0BC] tabular-nums">
                    {comp.weightPct}% wt
                  </span>
                </div>
                <div className="font-mono text-base font-semibold text-[#2DD4BF] tabular-nums">
                  {comp.score.toFixed(1)}%
                </div>
                <div className="font-mono text-[11px] text-[#CBD5E1] tabular-nums">
                  +{comp.weightedContribution.toFixed(1)} pts
                </div>
                <p className="text-[11px] text-[#8DA0BC] leading-snug">{comp.note}</p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Row 1: Primary Integration & Ingestion KPI Strip */}
      <section aria-label="Integration coverage and ingestion overview">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <KpiCard
            label="Registered Data Sources"
            value={String(summary.totalRegisteredSources)}
            unitHint={`${summary.connectedSources} live · ${summary.simulatedSources} sim`}
            comparisonHint={`${summary.sourcesRequiringConfig} requiring config or upload`}
            footnote="Zero live OAuth credentials claimed"
            tone="teal"
            iconName="Database"
            state="ready"
          />
          <KpiCard
            label="Records Ingested"
            value={summary.recordsIngested.toLocaleString('en-IN')}
            unitHint={`${summary.stagingApprovedRecords} staged`}
            comparisonHint={`Last: ${summary.lastSuccessfulImport.replace(/\s*\(.*\)$/, '')}`}
            footnote="v2.1.0 baseline + staging overlay"
            tone="indigo"
            iconName="Layers"
            state="ready"
          />
          <KpiCard
            label="Rejected & Awaiting Queue"
            value={`${summary.recordsRejected} / ${summary.recordsAwaitingValidation}`}
            unitHint="Rej / Awaiting"
            comparisonHint="Quarantined vs. pending approval"
            footnote="Explicit approval required to promote"
            tone={summary.recordsRejected > 0 ? 'amber' : 'teal'}
            iconName="ShieldAlert"
            state="ready"
          />
          <KpiCard
            label="Integration Health Score"
            value={`${summary.integrationHealth.overallScore.toFixed(1)}/100`}
            unitHint="Pipeline QA only"
            comparisonHint={`${summary.dataQualityWarnings} quality rule alerts`}
            footnote={`Window: ${reportingWindow.startDate} → ${reportingWindow.endDate}`}
            tone="teal"
            iconName="CheckCircle2"
            state="ready"
          />
        </div>
      </section>

      {/* Row 2: Key Data-Quality & Reconciliation Signal Strip */}
      <section aria-label="Identifier and integrity telemetry">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
            <div className="text-[11px] font-medium text-[#8DA0BC]">Missing Order IDs</div>
            <div className="mt-1 font-mono text-xl font-semibold text-[#F5B942] tabular-nums">
              {summary.missingOrderIds.toLocaleString('en-IN')}
            </div>
            <div className="mt-1 text-[11px] text-[#7E92AF]">
              Freshdesk tickets (active window)
            </div>
          </div>

          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
            <div className="text-[11px] font-medium text-[#8DA0BC]">Missing UTM Records</div>
            <div className="mt-1 font-mono text-xl font-semibold text-[#F5B942] tabular-nums">
              {summary.missingUtmRecords.toLocaleString('en-IN')}
            </div>
            <div className="mt-1 text-[11px] text-[#7E92AF]">
              Isolated from Organic traffic
            </div>
          </div>

          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
            <div className="text-[11px] font-medium text-[#8DA0BC]">Duplicate Records</div>
            <div className="mt-1 font-mono text-xl font-semibold text-[#F1F5F9] tabular-nums">
              {summary.duplicateRecords.toLocaleString('en-IN')}
            </div>
            <div className="mt-1 text-[11px] text-[#7E92AF]">
              Baseline PKs intact; staging blocked
            </div>
          </div>

          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5">
            <div className="text-[11px] font-medium text-[#8DA0BC]">Unmatched Foreign Keys</div>
            <div className="mt-1 font-mono text-xl font-semibold text-[#F1F5F9] tabular-nums">
              {summary.unmatchedForeignKeys.toLocaleString('en-IN')}
            </div>
            <div className="mt-1 text-[11px] text-[#7E92AF]">
              Orders, SKUs, Returns & QC FKs
            </div>
          </div>

          <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] p-3.5 flex flex-col justify-between">
            <div className="text-[11px] font-medium text-[#8DA0BC]">Quick Audits</div>
            <div className="mt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onJumpToQuality}
                className="text-xs font-medium text-[#2DD4BF] hover:underline cursor-pointer"
              >
                15 Quality Rules →
              </button>
              <button
                type="button"
                onClick={onJumpToJobs}
                className="text-xs font-medium text-[#A599FF] hover:underline cursor-pointer"
              >
                Job History →
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Source-Health Cards Grid (All 9 Required Breltz Sources) */}
      <section aria-label="Registered source health cards" className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Source System Health Directory ({connectors.length} Systems)
            </h2>
            <p className="text-xs text-[#8DA0BC]">
              Connection status, record volume, failed rows, quality state, and configuration status
              across Breltz’s commerce, advertising, fulfilment, logistics, and CX stack.
            </p>
          </div>
          <div className="flex items-center gap-3 text-[11px] text-[#8DA0BC]">
            <span>Connected: {summary.connectedSources}</span>
            <span aria-hidden="true">·</span>
            <span>Simulated: {summary.simulatedSources}</span>
            <span aria-hidden="true">·</span>
            <span>Needs Config / Upload: {summary.sourcesRequiringConfig}</span>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {connectors.map((conn) => (
            <article
              key={conn.connectorId}
              className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 flex flex-col justify-between gap-3 hover:border-[#94B3DB]/32 transition-colors"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h3 className="font-display text-sm font-semibold text-[#F1F5F9] truncate">
                      {conn.sourceName}
                    </h3>
                    <div className="mt-0.5 text-[11.5px] text-[#8DA0BC] leading-snug">
                      {conn.businessFunction}
                    </div>
                  </div>
                  <span
                    className={`font-mono text-[11px] font-semibold shrink-0 whitespace-nowrap ${getStatusTextStyle(conn.status)}`}
                  >
                    {conn.status}
                  </span>
                </div>

                {/* Clean unboxed metadata separator line */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-[#A8B6CC]">
                  <span>{conn.integrationType}</span>
                  <span aria-hidden="true">·</span>
                  <span className={getQualityTextStyle(conn.dataQualityStatus)}>
                    DQ: {conn.dataQualityStatus}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono text-[#7E92AF]">{conn.connectorId}</span>
                </div>

                <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 border-t border-[#94B3DB]/10 pt-2.5 text-[11px]">
                  <div>
                    <dt className="text-[#7E92AF]">Records</dt>
                    <dd className="font-mono font-medium text-[#F1F5F9] tabular-nums">
                      {conn.recordCount.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-[#7E92AF]">Failed Records</dt>
                    <dd
                      className={`font-mono font-medium tabular-nums ${
                        conn.failedRecordCount > 0 ? 'text-[#FCA5A5]' : 'text-[#2DD4BF]'
                      }`}
                    >
                      {conn.failedRecordCount.toLocaleString('en-IN')}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#7E92AF]">Last Sync</dt>
                    <dd className="font-mono text-[#CBD5E1] truncate">{conn.lastSync}</dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#7E92AF]">Last Successful Import</dt>
                    <dd className="font-mono text-[#CBD5E1] truncate">
                      {conn.lastSuccessfulImport}
                    </dd>
                  </div>
                  <div className="col-span-2">
                    <dt className="text-[#7E92AF]">Configuration</dt>
                    <dd className="text-[#A8B6CC] truncate">{conn.configurationStatus}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex items-center justify-between gap-2 border-t border-[#94B3DB]/10 pt-2.5">
                <button
                  type="button"
                  onClick={() => onInspectConnector(conn.connectorId)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] hover:text-[#2DD4BF] cursor-pointer whitespace-nowrap"
                >
                  <Plug className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Configure (Simulated)</span>
                </button>
                <button
                  type="button"
                  onClick={() => onStartImportForSource(conn.connectorId)}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2DD4BF] hover:underline cursor-pointer whitespace-nowrap"
                >
                  <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Stage File</span>
                  <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
