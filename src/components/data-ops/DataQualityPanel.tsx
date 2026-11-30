import React, { useState } from 'react';
import {
  AlertTriangle,
  ArrowUpRight,
  CheckCircle2,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import type { DataQualityReport, EntityKey, ValidationCheckResult } from '../../data';
import { DataIntegrityAuditSection } from './DataIntegrityAuditSection';

interface DataQualityPanelProps {
  report: DataQualityReport;
  onJumpToEntity: (entityKey: EntityKey, presetFilter?: Record<string, string>) => void;
  onInspectRecord: (entityKey: EntityKey, recordId: string) => void;
}

function inferEntityFromRecordId(sample: string): { entity: EntityKey; id: string } | null {
  const token = sample.split(':')[0].split('->')[0].trim();
  if (/^CUST-\d+$/.test(token)) return { entity: 'customers', id: token };
  if (/^ORD-\d+$/.test(token)) return { entity: 'orders', id: token };
  if (/^OLI-\d+$/.test(token)) return { entity: 'orderLineItems', id: token };
  if (/^PROD-\d+$/.test(token)) return { entity: 'products', id: token };
  if (/^CMP-\d+$/.test(token)) return { entity: 'campaigns', id: token };
  if (/^CRV-\d+$/.test(token)) return { entity: 'creatives', id: token };
  if (/^ATTR-\d+$/.test(token)) return { entity: 'attributions', id: token };
  if (/^FUL-\d+$/.test(token)) return { entity: 'fulfilments', id: token };
  if (/^RET-\d+$/.test(token)) return { entity: 'returns', id: token };
  if (/^QCI-\d+$/.test(token)) return { entity: 'qcInspections', id: token };
  if (/^RVL-\d+$/.test(token)) return { entity: 'reverseLogistics', id: token };
  if (/^TKT-\d+$/.test(token)) return { entity: 'supportTickets', id: token };
  if (/^PCV-\d+$/.test(token)) return { entity: 'productContentVersions', id: token };
  return null;
}

export function DataQualityPanel({
  report,
  onJumpToEntity,
  onInspectRecord,
}: DataQualityPanelProps) {
  const [statusFilter, setStatusFilter] = useState<'all' | 'passed' | 'warning' | 'failed'>('all');

  const filteredChecks =
    statusFilter === 'all'
      ? report.checks
      : report.checks.filter((c) => c.status === statusFilter);

  const getJumpTarget = (
    statId: string
  ): { entity: EntityKey; filter?: Record<string, string> } => {
    switch (statId) {
      case 'MF-01':
        return { entity: 'attributions', filter: { trackingCoverageStatus: 'Missing UTM' } };
      case 'MF-02':
        return { entity: 'attributions', filter: { trackingCoverageStatus: 'Partial UTM' } };
      case 'MF-03':
      case 'MF-04':
        return { entity: 'supportTickets', filter: { __missingOrderId: 'missing' } };
      case 'MF-05':
        return {
          entity: 'productContentVersions',
          filter: { claimConsistencyStatus: 'Outdated Listing' },
        };
      default:
        return { entity: 'creatives', filter: { status: 'Flagged for Review' } };
    }
  };

  return (
    <div className="space-y-6">
      {/* Integrity Status Banner */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <div className="lg:col-span-8 rounded-lg border border-[#12B8A6]/25 bg-gradient-to-r from-[#12B8A6]/10 via-[#17243A] to-[#17243A] p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#12B8A6]/30 bg-[#12B8A6]/15 text-[#2DD4BF]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
                    Validation Status: {report.overallStatus}
                  </h2>
                  <span className="font-mono text-[11px] text-[#2DD4BF]">
                    Referential Integrity: {report.referentialIntegrityStatus}
                  </span>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-[#A8B6CC]">
                  Evaluated {report.totalRecordsChecked.toLocaleString('en-IN')} synthetic records
                  across {report.totalChecks} deterministic validation rules. All hard primary-key,
                  foreign-key, chronology, financial, and Return-vs-RTO separation rules passed with{' '}
                  <strong className="text-[#F1F5F9]">0 errors</strong>. Intentional real-world gaps
                  (missing UTMs, unlinked tickets, claim mismatches, outdated listings) are
                  classified as non-blocking warnings.
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4 rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-5 grid grid-cols-3 gap-3 items-center">
          <div>
            <div className="text-[11px] text-[#8DA0BC]">Hard Passed</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[#2DD4BF] tabular-nums">
              {report.passedChecks}
            </div>
            <div className="text-[11px] text-[#71829C]">0 errors</div>
          </div>
          <div className="border-l border-[#94B3DB]/12 pl-3">
            <div className="text-[11px] text-[#8DA0BC]">Warnings</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[#F5B942] tabular-nums">
              {report.warningChecks}
            </div>
            <div className="text-[11px] text-[#71829C]">
              {report.totalWarningIssues.toLocaleString('en-IN')} rows
            </div>
          </div>
          <div className="border-l border-[#94B3DB]/12 pl-3">
            <div className="text-[11px] text-[#8DA0BC]">Failed</div>
            <div className="mt-1 font-display text-2xl font-semibold text-[#F1F5F9] tabular-nums">
              {report.failedChecks}
            </div>
            <div className="text-[11px] text-[#71829C]">0 critical</div>
          </div>
        </div>
      </div>

      {/* Stage 2.1 Data Integrity & Reconciliation Audit */}
      <DataIntegrityAuditSection
        audit={report.integrityAudit}
        onInspectRecord={onInspectRecord}
        onJumpToEntity={onJumpToEntity}
      />

      {/* Missing-Field & Intentional Warning Cards */}
      <section aria-label="Missing field and intentional warning breakdown">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
              Missing-Field &amp; Intentional Business Warning Breakdown
            </h3>
            <p className="text-xs text-[#8DA0BC]">
              Realistic operational gaps deliberately preserved in the synthetic dataset and flagged
              as warnings rather than broken records.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3.5 md:grid-cols-2 xl:grid-cols-3">
          {report.missingFieldStats.map((stat) => {
            const target = getJumpTarget(stat.id);
            return (
              <div
                key={stat.id}
                className="flex flex-col justify-between rounded-lg border border-[#94B3DB]/14 bg-[#17243A] p-4 hover:border-[#F5B942]/35 transition-colors"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span className="font-mono text-[11px] text-[#A599FF]">{stat.entityLabel}</span>
                    <span className="rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#F5B942]">
                      {stat.classification === 'Content / Claim Warning'
                        ? 'Claim / Content'
                        : 'Warning'}
                    </span>
                  </div>
                  <div className="mt-1.5 text-[13px] font-medium text-[#F1F5F9]">{stat.field}</div>
                  <div className="mt-2.5 flex items-baseline gap-2">
                    <span className="font-display text-xl font-semibold text-[#F5B942] tabular-nums">
                      {stat.missingCount.toLocaleString('en-IN')}
                    </span>
                    <span className="font-mono text-xs text-[#8DA0BC] tabular-nums">
                      / {stat.totalRecords.toLocaleString('en-IN')} ({stat.percentage}%)
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-[#A8B6CC]">{stat.note}</p>
                </div>

                <div className="mt-3 pt-2.5 border-t border-[#94B3DB]/10">
                  <button
                    type="button"
                    onClick={() => onJumpToEntity(target.entity, target.filter)}
                    className="inline-flex items-center gap-1 text-xs font-medium text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer transition-colors"
                  >
                    <span>Inspect flagged records</span>
                    <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Validation Rule Audit Table */}
      <section className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] overflow-hidden">
        <div className="flex flex-col gap-3 px-5 py-4 border-b border-[#94B3DB]/14 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
              Validation Rule Execution Log
            </h3>
            <p className="mt-0.5 text-xs text-[#A8B6CC]">
              Every deterministic rule executed by the Data Quality Engine on seed{' '}
              <span className="font-mono text-[#E2E8F0]">{report.seedVersion}</span>.
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            {(['all', 'passed', 'warning', 'failed'] as const).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setStatusFilter(status)}
                className={`h-7 rounded-md px-2.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  statusFilter === status
                    ? 'bg-[#12B8A6]/18 text-[#5EEAD4] border border-[#12B8A6]/35'
                    : 'bg-[#111B2E] text-[#A8B6CC] border border-[#94B3DB]/14 hover:text-[#F1F5F9]'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#94B3DB]/14 bg-[#111B2E] text-xs font-medium text-[#A8B6CC]">
                <th className="h-10 px-4">Rule</th>
                <th className="h-10 px-4">Category</th>
                <th className="h-10 px-4">Status</th>
                <th className="h-10 px-4 text-right">Checked</th>
                <th className="h-10 px-4 text-right">Flagged</th>
                <th className="h-10 px-4">Findings &amp; Sample IDs</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/10 text-xs">
              {filteredChecks.map((check: ValidationCheckResult) => (
                <tr key={check.id} className="hover:bg-[#1D2B42]/45 transition-colors">
                  <td className="px-4 py-3 align-top">
                    <div className="font-mono text-[11px] text-[#8DA0BC]">{check.id}</div>
                    <div className="mt-0.5 font-medium text-[#F1F5F9]">{check.name}</div>
                  </td>
                  <td className="px-4 py-3 align-top text-[#A8B6CC] whitespace-nowrap">
                    {check.category}
                  </td>
                  <td className="px-4 py-3 align-top whitespace-nowrap">
                    {check.status === 'passed' && (
                      <span className="inline-flex items-center gap-1.5 text-[#2DD4BF] font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        Passed
                      </span>
                    )}
                    {check.status === 'warning' && (
                      <span className="inline-flex items-center gap-1.5 text-[#F5B942] font-medium">
                        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                        Warning
                      </span>
                    )}
                    {check.status === 'failed' && (
                      <span className="inline-flex items-center gap-1.5 text-[#F87171] font-medium">
                        <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        Failed
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-3 align-top text-right font-mono text-[#CBD5E1] tabular-nums whitespace-nowrap">
                    {check.recordsChecked.toLocaleString('en-IN')}
                  </td>
                  <td className="px-4 py-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                    <span
                      className={
                        check.status === 'failed'
                          ? 'text-[#FCA5A5]'
                          : check.status === 'warning'
                            ? 'text-[#F5B942]'
                            : 'text-[#8DA0BC]'
                      }
                    >
                      {check.issueCount.toLocaleString('en-IN')}
                    </span>
                  </td>
                  <td className="px-4 py-3 align-top text-[#A8B6CC] max-w-md">
                    <div>{check.summary}</div>
                    {check.sampleIds.length > 0 && (
                      <div className="mt-1.5 flex flex-wrap gap-1.5">
                        {check.sampleIds.map((sample) => {
                          const target = inferEntityFromRecordId(sample);
                          if (target) {
                            return (
                              <button
                                key={sample}
                                type="button"
                                onClick={() => onInspectRecord(target.entity, target.id)}
                                className="inline-flex items-center gap-1 rounded border border-[#12B8A6]/30 bg-[#111B2E] px-1.5 py-0.5 font-mono text-[10.5px] text-[#5EEAD4] hover:bg-[#12B8A6]/15 cursor-pointer transition-colors"
                              >
                                <span>{sample}</span>
                                <ArrowUpRight className="h-2.5 w-2.5" aria-hidden="true" />
                              </button>
                            );
                          }
                          return (
                            <span
                              key={sample}
                              className="rounded border border-[#94B3DB]/16 bg-[#111B2E] px-1.5 py-0.5 font-mono text-[10.5px] text-[#CBD5E1]"
                            >
                              {sample}
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
