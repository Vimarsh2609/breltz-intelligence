import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Clock,
  Download,
  FileWarning,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import {
  exportJobErrorReportCsv,
  type SyncJobRecord,
  type SyncJobStatus,
} from '../../analytics';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

interface SyncMonitoringJobHistoryPanelProps {
  jobs: SyncJobRecord[];
  onRetryJob: (job: SyncJobRecord) => void;
  onCancelJob: (jobId: string) => void;
}

function getJobStatusStyle(status: SyncJobStatus): string {
  switch (status) {
    case 'Completed':
      return 'text-[#2DD4BF]';
    case 'Completed with Warnings':
      return 'text-[#F5B942]';
    case 'Failed':
      return 'text-[#FCA5A5]';
    case 'Running':
      return 'text-[#5EEAD4]';
    case 'Queued':
      return 'text-[#A599FF]';
    case 'Cancelled':
      return 'text-[#8DA0BC]';
  }
}

function triggerCsvDownload(csvText: string, filename: string) {
  const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function SyncMonitoringJobHistoryPanel({
  jobs,
  onRetryJob,
  onCancelJob,
}: SyncMonitoringJobHistoryPanelProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedJobId, setSelectedJobId] = useState<string | null>(null);

  const selectedJob = useMemo(
    () => jobs.find((j) => j.jobId === selectedJobId) ?? null,
    [jobs, selectedJobId]
  );

  const filteredJobs = useMemo(
    () =>
      statusFilter === 'all'
        ? jobs
        : jobs.filter((j) => j.status === statusFilter),
    [jobs, statusFilter]
  );

  const counts = useMemo(
    () => ({
      total: jobs.length,
      completed: jobs.filter((j) => j.status === 'Completed').length,
      warnings: jobs.filter((j) => j.status === 'Completed with Warnings').length,
      failed: jobs.filter((j) => j.status === 'Failed').length,
      queued: jobs.filter((j) => j.status === 'Queued' || j.status === 'Running').length,
    }),
    [jobs]
  );

  return (
    <div className="space-y-5">
      {/* Explicit Simulated Execution Banner */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#111B2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#E2E8F0]">
          <span className="font-semibold text-[#F5B942]">Simulated Sync Job Ledger:</span> Every
          scheduled job and retry run below is explicitly tagged{' '}
          <span className="font-mono text-[#FDE68A]">Simulated</span>. No external API sync is
          invented; manual CSV/XLSX staging imports also record their real local validation jobs
          here.
        </div>
        <div className="flex items-center gap-3 font-mono text-[11px] text-[#8DA0BC] tabular-nums">
          <span>Completed: {counts.completed}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#F5B942]">Warnings: {counts.warnings}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#FCA5A5]">Failed: {counts.failed}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#A599FF]">Queued: {counts.queued}</span>
        </div>
      </div>

      {/* Historical Job Timeline Strip */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
            Historical Job Execution Timeline (Simulated & Local Staging)
          </h3>
          <label className="inline-flex items-center gap-2 text-xs text-[#A8B6CC]">
            <span>Filter Status</span>
            <select
              aria-label="Filter sync jobs by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9]"
            >
              <option value="all">All Statuses ({jobs.length})</option>
              <option value="Queued">Queued</option>
              <option value="Running">Running</option>
              <option value="Completed">Completed</option>
              <option value="Completed with Warnings">Completed with Warnings</option>
              <option value="Failed">Failed</option>
              <option value="Cancelled">Cancelled</option>
            </select>
          </label>
        </div>

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {filteredJobs.slice(0, 4).map((job) => (
            <button
              key={job.jobId}
              type="button"
              onClick={() => setSelectedJobId(job.jobId)}
              className="rounded border border-[#94B3DB]/14 bg-[#17243A]/60 p-3 text-left hover:border-[#2DD4BF]/45 transition-colors cursor-pointer space-y-1"
            >
              <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
                <span className="text-[#F1F5F9] font-medium">{job.jobId}</span>
                <span className={getJobStatusStyle(job.status)}>{job.status}</span>
              </div>
              <div className="text-xs font-medium text-[#CBD5E1] truncate">
                {job.connectorName} · {job.importType}
              </div>
              <div className="font-mono text-[10.5px] text-[#8DA0BC] tabular-nums">
                {job.startTime} · {job.recordsAccepted}/{job.recordsProcessed} accepted
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Job History Table */}
      <div className="overflow-x-auto rounded-lg border border-[#94B3DB]/16 bg-[#111B2E]">
        <table className="w-full min-w-[1060px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[11px] font-medium text-[#8DA0BC]">
              <th className="px-3 py-2.5">Job ID</th>
              <th className="px-3 py-2.5">Connector & Type</th>
              <th className="px-3 py-2.5">Start / End Time</th>
              <th className="px-3 py-2.5 text-right">Duration</th>
              <th className="px-3 py-2.5 text-right">Processed</th>
              <th className="px-3 py-2.5 text-right">Accepted</th>
              <th className="px-3 py-2.5 text-right">Rejected</th>
              <th className="px-3 py-2.5 text-right">Warn / Err</th>
              <th className="px-3 py-2.5">Status</th>
              <th className="px-3 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#94B3DB]/10">
            {filteredJobs.map((job) => (
              <tr key={job.jobId} className="hover:bg-[#17243A]/50 transition-colors">
                <td className="px-3 py-2.5 align-top">
                  <div className="font-mono font-medium text-[#F1F5F9]">{job.jobId}</div>
                  <div className="font-mono text-[10px] text-[#F5B942]">Simulated</div>
                </td>
                <td className="px-3 py-2.5 align-top">
                  <div className="font-medium text-[#E2E8F0]">{job.connectorName}</div>
                  <div className="text-[11px] text-[#8DA0BC]">{job.importType}</div>
                </td>
                <td className="px-3 py-2.5 align-top font-mono text-[11px] text-[#A8B6CC]">
                  <div>{job.startTime}</div>
                  <div className="text-[#7E92AF]">{job.endTime ?? 'Pending'}</div>
                </td>
                <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums text-[#CBD5E1]">
                  {job.durationSec > 0 ? `${job.durationSec}s` : '—'}
                </td>
                <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums text-[#F1F5F9]">
                  {job.recordsProcessed.toLocaleString('en-IN')}
                </td>
                <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums text-[#2DD4BF]">
                  {job.recordsAccepted.toLocaleString('en-IN')}
                </td>
                <td
                  className={`px-3 py-2.5 align-top text-right font-mono tabular-nums ${
                    job.recordsRejected > 0 ? 'text-[#FCA5A5] font-semibold' : 'text-[#8DA0BC]'
                  }`}
                >
                  {job.recordsRejected.toLocaleString('en-IN')}
                </td>
                <td className="px-3 py-2.5 align-top text-right font-mono tabular-nums">
                  <span className={job.warningCount > 0 ? 'text-[#F5B942]' : 'text-[#7E92AF]'}>
                    {job.warningCount}
                  </span>
                  <span className="text-[#64748B]"> / </span>
                  <span className={job.errorCount > 0 ? 'text-[#FCA5A5]' : 'text-[#7E92AF]'}>
                    {job.errorCount}
                  </span>
                </td>
                <td className="px-3 py-2.5 align-top">
                  <span className={`font-mono text-[11px] font-semibold ${getJobStatusStyle(job.status)}`}>
                    {job.status}
                  </span>
                </td>
                <td className="px-3 py-2.5 align-top text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => setSelectedJobId(job.jobId)}
                    className="rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-[#E2E8F0] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] cursor-pointer"
                  >
                    Inspect Job
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Job Detail Drawer */}
      <Drawer
        open={Boolean(selectedJob)}
        onClose={() => setSelectedJobId(null)}
        title={selectedJob ? `Job ${selectedJob.jobId} — ${selectedJob.connectorName}` : 'Job Details'}
        subtitle={
          selectedJob
            ? `${selectedJob.importType} · Status: ${selectedJob.status} · Simulated Execution`
            : undefined
        }
        widthClass="max-w-xl"
        footer={
          selectedJob ? (
            <>
              {selectedJob.rejectedSamples.length > 0 && (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<Download className="h-3.5 w-3.5" />}
                  onClick={() =>
                    triggerCsvDownload(
                      exportJobErrorReportCsv(selectedJob),
                      `${selectedJob.jobId.toLowerCase()}_error_report.csv`
                    )
                  }
                >
                  Download Error Report (CSV)
                </Button>
              )}
              {(selectedJob.status === 'Queued' || selectedJob.status === 'Running') && (
                <Button
                  variant="secondary"
                  size="sm"
                  leftIcon={<XCircle className="h-3.5 w-3.5" />}
                  onClick={() => onCancelJob(selectedJob.jobId)}
                >
                  Cancel Job
                </Button>
              )}
              {(selectedJob.status === 'Failed' || selectedJob.status === 'Completed with Warnings') && (
                <Button
                  variant="primary"
                  size="sm"
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => {
                    onRetryJob(selectedJob);
                    setSelectedJobId(null);
                  }}
                >
                  Simulate Retry
                </Button>
              )}
            </>
          ) : undefined
        }
      >
        {selectedJob && (
          <div className="space-y-5 text-xs">
            <div className="rounded border border-[#F5B942]/30 bg-[#F5B942]/10 p-3 text-[#FDE68A]">
              Simulated Job Detail: Triggered by <strong>{selectedJob.triggeredBy}</strong>. No live
              external API calls or credentials are used.
            </div>

            <dl className="grid grid-cols-2 gap-3 rounded border border-[#94B3DB]/14 bg-[#17243A]/50 p-3.5">
              <div>
                <dt className="text-[11px] text-[#7E92AF]">Start Time</dt>
                <dd className="mt-0.5 font-mono text-[#F1F5F9]">{selectedJob.startTime}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#7E92AF]">End Time</dt>
                <dd className="mt-0.5 font-mono text-[#F1F5F9]">
                  {selectedJob.endTime ?? 'Not finished'}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#7E92AF]">Records Processed / Accepted</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-[#2DD4BF]">
                  {selectedJob.recordsProcessed.toLocaleString('en-IN')} /{' '}
                  {selectedJob.recordsAccepted.toLocaleString('en-IN')}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#7E92AF]">Rejected / Errors / Warnings</dt>
                <dd className="mt-0.5 font-mono tabular-nums text-[#FCA5A5]">
                  {selectedJob.recordsRejected} rej · {selectedJob.errorCount} err ·{' '}
                  {selectedJob.warningCount} warn
                </dd>
              </div>
            </dl>

            {/* Error & Warning Logs */}
            <div className="space-y-2">
              <h4 className="font-display text-xs font-semibold text-[#F1F5F9]">
                Diagnostic Logs ({selectedJob.errorLogs.length})
              </h4>
              {selectedJob.errorLogs.length === 0 ? (
                <div className="rounded border border-[#94B3DB]/14 bg-[#0D1627] p-3 text-[#8DA0BC]">
                  No errors or warnings recorded for this simulated run.
                </div>
              ) : (
                <ul className="space-y-2">
                  {selectedJob.errorLogs.map((log, i) => (
                    <li
                      key={i}
                      className="rounded border border-[#94B3DB]/14 bg-[#0D1627] p-3 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                        <span
                          className={
                            log.level === 'ERROR'
                              ? 'text-[#FCA5A5] font-semibold'
                              : 'text-[#F5B942] font-semibold'
                          }
                        >
                          [{log.level}] {log.code}
                        </span>
                        <span className="text-[#7E92AF]">{log.timestamp}</span>
                      </div>
                      <div className="text-[#CBD5E1]">{log.message}</div>
                      <div className="font-mono text-[10.5px] text-[#7E92AF]">
                        Ref: {log.recordRef}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Rejected Record Samples */}
            <div className="space-y-2">
              <h4 className="font-display text-xs font-semibold text-[#F1F5F9]">
                Quarantined / Rejected Record Samples ({selectedJob.rejectedSamples.length})
              </h4>
              {selectedJob.rejectedSamples.length === 0 ? (
                <div className="rounded border border-[#94B3DB]/14 bg-[#0D1627] p-3 text-[#8DA0BC]">
                  Zero rejected records in this job.
                </div>
              ) : (
                <ul className="space-y-2">
                  {selectedJob.rejectedSamples.map((sample, i) => (
                    <li
                      key={i}
                      className="rounded border border-[#F87171]/25 bg-[#1B1827] p-3 space-y-1"
                    >
                      <div className="font-mono text-[11px] font-medium text-[#FCA5A5]">
                        Row #{sample.rowNumber} · {sample.recordId} — {sample.reason}
                      </div>
                      <div className="font-mono text-[10.5px] text-[#A8B6CC] break-all">
                        {sample.rawSnippet}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
