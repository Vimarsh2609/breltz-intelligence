import React, { useMemo, useState } from 'react';
import {
  Download,
  FileSpreadsheet,
  FileText,
  History,
  MessageSquarePlus,
} from 'lucide-react';
import {
  FINANCIAL_ASSUMPTIONS_REGISTRY,
  type AnalyticsBundle,
  type EnterpriseAuditCategory,
  type EnterpriseAuditEvent,
} from '../../analytics';
import {
  DATA_DICTIONARY,
  DISCOVERY_CALL_REFERENCE_FACTS,
  SYNTHETIC_ASSUMPTIONS,
  UNVERIFIED_HYPOTHESES,
  getSyntheticDataRepository,
} from '../../data';
import { DataTable, type DataTableColumn } from '../ui/DataTable';

interface AuditProvenanceTabProps {
  bundle: AnalyticsBundle;
  windowLabel: string;
  auditLog: EnterpriseAuditEvent[];
  canExportReports: boolean;
  onAddManualNote: (target: string, note: string) => void;
  onExportDossierJson: () => void;
  onExportAuditCsv: () => void;
}

type EpistemicSectionId = 'transcript' | 'synthetic' | 'hypotheses' | 'financial';

interface EntityProvenanceRow extends Record<string, unknown> {
  key: string;
  label: string;
  domainGroup: string;
  recordCount: number;
  primaryKey: string;
  foreignKeysText: string;
  description: string;
}

const AUDIT_CATEGORIES: readonly (EnterpriseAuditCategory | 'All')[] = [
  'All',
  'System Baseline',
  'RBAC Policy',
  'Policy Denied',
  'Financial Sign-Off',
  'DQ Threshold',
  'Sensitivity Snapshot',
  'Workspace Policy',
  'Governance Export',
  'Manual Review Note',
];

export function AuditProvenanceTab({
  bundle,
  windowLabel,
  auditLog,
  canExportReports,
  onAddManualNote,
  onExportDossierJson,
  onExportAuditCsv,
}: AuditProvenanceTabProps) {
  const syntheticRepo = useMemo(() => getSyntheticDataRepository(), []);
  const [epistemicTab, setEpistemicTab] = useState<EpistemicSectionId>('transcript');
  const [auditCategory, setAuditCategory] = useState<EnterpriseAuditCategory | 'All'>('All');
  const [auditSearch, setAuditSearch] = useState('');
  const [noteTarget, setNoteTarget] = useState('Executive Governance Review');
  const [noteBody, setNoteBody] = useState('');

  const filteredAuditEvents = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLog
      .filter((e) => auditCategory === 'All' || e.category === auditCategory)
      .filter(
        (e) =>
          !q ||
          e.id.toLowerCase().includes(q) ||
          e.summary.toLowerCase().includes(q) ||
          e.detail.toLowerCase().includes(q) ||
          e.target.toLowerCase().includes(q) ||
          e.actorRole.toLowerCase().includes(q)
      );
  }, [auditLog, auditCategory, auditSearch]);

  const entityProvenanceRows = useMemo<EntityProvenanceRow[]>(() => {
    const ds = syntheticRepo.getDataset();
    return DATA_DICTIONARY.map((entry) => {
      const records = ds[entry.key] as unknown as readonly unknown[];
      return {
        key: entry.key,
        label: entry.label,
        domainGroup: entry.domainGroup,
        recordCount: records.length,
        primaryKey: entry.primaryKey,
        foreignKeysText:
          entry.foreignKeys.length > 0 ? entry.foreignKeys.join('; ') : 'Root Entity (None)',
        description: entry.description,
      };
    });
  }, [syntheticRepo]);

  const entityProvenanceColumns = useMemo<DataTableColumn<EntityProvenanceRow>[]>(
    () => [
      {
        key: 'label',
        label: 'Entity Table',
        render: (_v, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">{row.label}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">{row.key}</div>
          </div>
        ),
      },
      { key: 'domainGroup', label: 'Domain' },
      {
        key: 'recordCount',
        label: 'Records',
        align: 'right',
        render: (v) => (
          <span className="font-mono text-xs font-medium text-[#2DD4BF]">
            {Number(v).toLocaleString('en-IN')}
          </span>
        ),
      },
      {
        key: 'primaryKey',
        label: 'Primary Key',
        render: (v) => <span className="font-mono text-[11px] text-[#A599FF]">{String(v)}</span>,
      },
      {
        key: 'foreignKeysText',
        label: 'Foreign Key Links',
        render: (v) => (
          <div className="max-w-xs whitespace-normal font-mono text-[10.5px] text-[#94A3B8]">
            {String(v)}
          </div>
        ),
      },
    ],
    []
  );

  return (
    <div className="space-y-6">
      {/* Enterprise Governance Audit Trail & Dossier Export */}
      <section
        aria-labelledby="enterprise-audit-log-heading"
        className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#94B3DB]/14 pb-4">
          <div>
            <h3
              id="enterprise-audit-log-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
            >
              <History className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>Enterprise Governance Audit Trail ({auditLog.length} Events)</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Records RBAC toggles, blocked policy attempts, financial sign-offs, DQ SLA changes, sensitivity snapshots, and manual review notes. Persisted locally in this browser.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onExportDossierJson}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                canExportReports
                  ? 'border-[#12B8A6]/45 bg-[#12B8A6]/14 text-[#5EEAD4] hover:bg-[#12B8A6]/22'
                  : 'border-[#94B3DB]/18 bg-[#111B2E] text-[#7E92AF]'
              }`}
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Governance Dossier (JSON)</span>
            </button>
            <button
              type="button"
              onClick={onExportAuditCsv}
              className={`inline-flex items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                canExportReports
                  ? 'border-[#7C6CF2]/40 bg-[#7C6CF2]/14 text-[#C4B5FD] hover:bg-[#7C6CF2]/22'
                  : 'border-[#94B3DB]/18 bg-[#111B2E] text-[#7E92AF]'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Export Audit CSV</span>
            </button>
          </div>
        </div>

        {/* Manual Governance Review Note Form */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            onAddManualNote(noteTarget, noteBody);
            setNoteBody('');
          }}
          className="grid grid-cols-1 gap-2.5 rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3.5 lg:grid-cols-12 lg:items-end"
        >
          <div className="lg:col-span-3">
            <label htmlFor="audit-note-target" className="block text-[11px] text-[#8DA0BC] mb-1">
              Review Topic / Entity
            </label>
            <input
              id="audit-note-target"
              type="text"
              value={noteTarget}
              onChange={(e) => setNoteTarget(e.target.value)}
              className="w-full rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1.5 text-xs text-[#F1F5F9] focus:border-[#12B8A6]/55 focus:outline-none"
            />
          </div>
          <div className="lg:col-span-7">
            <label htmlFor="audit-note-body" className="block text-[11px] text-[#8DA0BC] mb-1">
              Log Governance Review Note
            </label>
            <input
              id="audit-note-body"
              type="text"
              value={noteBody}
              onChange={(e) => setNoteBody(e.target.value)}
              placeholder="Record stakeholder decision, exception sign-off, or audit observation..."
              className="w-full rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1.5 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#12B8A6]/55 focus:outline-none"
            />
          </div>
          <div className="lg:col-span-2">
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-1.5 rounded-md border border-[#12B8A6]/45 bg-[#12B8A6]/18 px-3 py-1.5 text-xs font-medium text-[#5EEAD4] hover:bg-[#12B8A6]/25 cursor-pointer"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Log Note</span>
            </button>
          </div>
        </form>

        {/* Audit Filters */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <label htmlFor="audit-category-filter" className="text-[11px] text-[#8DA0BC]">
              Category:
            </label>
            <select
              id="audit-category-filter"
              value={auditCategory}
              onChange={(e) => setAuditCategory(e.target.value as EnterpriseAuditCategory | 'All')}
              className="rounded-md border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1 text-xs text-[#E2E8F0]"
            >
              {AUDIT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="audit-search" className="sr-only">
              Search audit log
            </label>
            <input
              id="audit-search"
              type="search"
              value={auditSearch}
              onChange={(e) => setAuditSearch(e.target.value)}
              placeholder="Search audit events..."
              className="w-56 rounded-md border border-[#94B3DB]/22 bg-[#111B2E] px-2.5 py-1 text-xs text-[#F1F5F9] placeholder-[#64748B] focus:border-[#12B8A6]/55 focus:outline-none"
            />
          </div>
        </div>

        {/* Audit Event Stream */}
        <div className="max-h-[340px] overflow-y-auto divide-y divide-[#94B3DB]/12 rounded-md border border-[#94B3DB]/14 bg-[#111B2E]">
          {filteredAuditEvents.length === 0 ? (
            <div className="p-4 text-xs text-[#8DA0BC]">
              No audit events match the active filter.
            </div>
          ) : (
            filteredAuditEvents.map((ev) => {
              const catColor =
                ev.category === 'Policy Denied'
                  ? 'text-[#FCA5A5]'
                  : ev.category === 'Financial Sign-Off'
                    ? 'text-[#F5B942]'
                    : ev.category === 'RBAC Policy'
                      ? 'text-[#A599FF]'
                      : 'text-[#2DD4BF]';
              return (
                <div key={ev.id} className="p-3 text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-[10.5px] text-[#8DA0BC]">{ev.id}</span>
                      <span className={`font-mono text-[10.5px] font-semibold ${catColor}`}>
                        {ev.category}
                      </span>
                      <span className="text-[10.5px] text-[#64748B]">·</span>
                      <span className="font-mono text-[10.5px] text-[#CBD5E1]">{ev.target}</span>
                    </div>
                    <span className="font-mono text-[10.5px] text-[#7E92AF]">
                      {ev.actorRole} ({ev.actorName}) · {ev.timestamp.slice(0, 19).replace('T', ' ')} UTC
                    </span>
                  </div>
                  <div className="font-medium text-[#F1F5F9]">{ev.summary}</div>
                  <p className="text-[11px] leading-relaxed text-[#94A3B8]">{ev.detail}</p>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Synthetic Engine Provenance & Prototype Boundaries */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2">
            <FileText className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>Synthetic Data Engine Provenance &amp; Generation Methodology</span>
          </h3>
          <dl className="divide-y divide-[#94B3DB]/12 text-xs">
            {[
              ['Dataset Version', `v${bundle.datasetVersion} (Stage 2.1 Integrity Audited)`],
              ['Deterministic Seed', `${bundle.seedVersion} (Seeded PRNG — 100% reproducible)`],
              ['Temporal Coverage', '2025-12-01 to 2026-11-26 (361 days · 12M synthetic horizon)'],
              ['Lifecycle Reference Date', '2026-11-27 (First-Time/Repeat derived strictly from eligible orders)'],
              ['Normalized Schema', '13 interconnected tables · 28,108 total synthetic records'],
              ['Active Filter Window', `${windowLabel} (${bundle.commerce.totalOrders.toLocaleString('en-IN')} orders)`],
              ['External Integrations', 'None (100% deterministic in-browser prototype — zero live Breltz systems)'],
            ].map(([k, v]) => (
              <div key={k} className="flex items-center justify-between gap-4 py-2.5">
                <dt className="text-[#8DA0BC]">{k}</dt>
                <dd className="font-mono text-[#F1F5F9] text-right">{v}</dd>
              </div>
            ))}
          </dl>
        </section>

        <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3">
          <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
            Prototype Boundaries &amp; Explicit Non-Claims
          </h3>
          <ul className="space-y-2.5 text-xs text-[#CBD5E1] list-disc pl-4 leading-relaxed">
            <li>
              <strong className="text-[#F1F5F9]">Synthetic Transaction Records:</strong> All orders,
              customers, SKUs, support tickets, and return records are deterministically synthesized
              to mirror Breltz’s discovery context. They are not live operational or audited
              accounting data.
            </li>
            <li>
              <strong className="text-[#F1F5F9]">Automated Integrity ≠ Real-World Audit:</strong>{' '}
              Passing internal reconciliation checks proves mathematical consistency across the
              synthetic schema and UI modules — not factual confirmation of Breltz’s real P&amp;L.
            </li>
            <li>
              <strong className="text-[#F1F5F9]">Zero Fabricated Integrations or AI Claims:</strong>{' '}
              No live Shopify/Amazon/Myntra/Shiprocket APIs, SSO/IdP servers, or external LLM calls
              exist. All diagnostics and RBAC guards run deterministically in-browser.
            </li>
            <li>
              <strong className="text-[#F1F5F9]">Items Requiring Human Finance Verification:</strong>{' '}
              FIN-ASSUMP-01 (marketing scale ratio), FIN-ASSUMP-03 (Grade-B 40% impairment),
              FIN-ASSUMP-05 (pro-rata creative spend), and FIN-ASSUMP-07 (excluded marketplace
              commissions, GST &amp; fixed overheads).
            </li>
          </ul>
        </section>
      </div>

      {/* 13-Entity Normalized Schema */}
      <DataTable
        state="ready"
        title="Normalized Synthetic Schema & Live Entity Record Counts (13 Entities · 28,108 Records)"
        description="Complete relational inventory powering the single-source-of-truth analytics engine."
        columns={entityProvenanceColumns}
        rows={entityProvenanceRows}
        rowKey={(row) => row.key}
        pageSize={15}
      />

      {/* Four-Way Epistemic Separation Register */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-4">
        <div>
          <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
            Four-Way Epistemic Separation Register
          </h3>
          <p className="mt-1 text-xs text-[#94A3B8]">
            Strictly separates (A) discovery transcript facts from (B) synthetic prototype assumptions, (C) unverified hypotheses, and (D) financial modelling decisions.
          </p>
        </div>

        <div className="flex flex-wrap gap-2 border-b border-[#94B3DB]/14 pb-3">
          {[
            {
              id: 'transcript' as const,
              label: `A. Discovery Transcript Facts (${DISCOVERY_CALL_REFERENCE_FACTS.length})`,
            },
            {
              id: 'synthetic' as const,
              label: `B. Synthetic Prototype Records (${SYNTHETIC_ASSUMPTIONS.length})`,
            },
            {
              id: 'hypotheses' as const,
              label: `C. Unverified Hypotheses (${UNVERIFIED_HYPOTHESES.length})`,
            },
            {
              id: 'financial' as const,
              label: `D. Financial Modelling Decisions (${FINANCIAL_ASSUMPTIONS_REGISTRY.length})`,
            },
          ].map((sec) => (
            <button
              key={sec.id}
              type="button"
              onClick={() => setEpistemicTab(sec.id)}
              className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                epistemicTab === sec.id
                  ? 'border-[#12B8A6]/45 bg-[#12B8A6]/14 text-[#5EEAD4]'
                  : 'border-[#94B3DB]/18 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
              }`}
            >
              {sec.label}
            </button>
          ))}
        </div>

        {epistemicTab === 'transcript' && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {DISCOVERY_CALL_REFERENCE_FACTS.map((fact) => (
              <div
                key={fact.id}
                className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-[#2DD4BF]">
                    {fact.id} · {fact.category}
                  </span>
                  <span className="font-mono text-xs font-semibold text-[#F1F5F9]">
                    {fact.reportedValue}
                  </span>
                </div>
                <div className="font-medium text-[#E2E8F0]">{fact.metric}</div>
                <p className="text-[11px] text-[#8DA0BC] leading-relaxed">{fact.contextNote}</p>
              </div>
            ))}
          </div>
        )}

        {epistemicTab === 'synthetic' && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {SYNTHETIC_ASSUMPTIONS.map((item) => (
              <div
                key={item.id}
                className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3 text-xs space-y-1"
              >
                <div className="font-mono text-[10.5px] text-[#A599FF]">
                  {item.id} · {item.area}
                </div>
                <div className="font-medium text-[#E2E8F0]">{item.assumption}</div>
                <p className="text-[11px] text-[#8DA0BC] leading-relaxed">{item.rationale}</p>
              </div>
            ))}
          </div>
        )}

        {epistemicTab === 'hypotheses' && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {UNVERIFIED_HYPOTHESES.map((hyp) => (
              <div
                key={hyp.id}
                className="rounded-md border border-[#F5B942]/24 bg-[#111B2E] p-3 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-[#F5B942]">{hyp.id}</span>
                  <span className="text-[10.5px] text-[#8DA0BC]">
                    {hyp.relatedModules.join(' · ')}
                  </span>
                </div>
                <div className="font-medium text-[#F1F5F9] leading-relaxed">{hyp.hypothesis}</div>
                <p className="text-[11px] text-[#94A3B8] leading-relaxed">
                  Validation required: {hyp.validationRequired}
                </p>
              </div>
            ))}
          </div>
        )}

        {epistemicTab === 'financial' && (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {FINANCIAL_ASSUMPTIONS_REGISTRY.map((fin) => (
              <div
                key={fin.id}
                className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-[#F5B942]">
                    {fin.id} · {fin.classification}
                  </span>
                  <span className="font-mono text-[11px] text-[#2DD4BF]">{fin.value}</span>
                </div>
                <div className="font-medium text-[#E2E8F0]">{fin.name}</div>
                <p className="text-[11px] text-[#8DA0BC] leading-relaxed">{fin.sourceRationale}</p>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
