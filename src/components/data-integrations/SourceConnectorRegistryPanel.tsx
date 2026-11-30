import React, { useMemo, useState } from 'react';
import { CheckCircle2, Lock, Plug, RefreshCw, Settings2, ShieldAlert, Upload } from 'lucide-react';
import type {
  ConnectorId,
  ConnectorStatus,
  GovernanceRole,
  SourceConnectorRecord,
} from '../../analytics';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

interface SourceConnectorRegistryPanelProps {
  connectors: SourceConnectorRecord[];
  selectedConnectorId: ConnectorId | null;
  activeRole: GovernanceRole;
  canManageConnectors: boolean;
  onSelectConnector: (id: ConnectorId | null) => void;
  onUpdateConnector: (
    connectorId: ConnectorId,
    patch: {
      status?: ConnectorStatus;
      importFrequency?: string;
      scheduleCronLabel?: string;
      note?: string;
    }
  ) => void;
  onRunSimulatedCheck: (connector: SourceConnectorRecord) => string;
  onJumpToImport: (connectorId: ConnectorId) => void;
}

const STATUS_OPTIONS: ConnectorStatus[] = [
  'Simulated',
  'Awaiting Configuration',
  'Import Available',
  'Failed',
  'Disabled',
];

function getStatusColor(status: ConnectorStatus): string {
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

export function SourceConnectorRegistryPanel({
  connectors,
  selectedConnectorId,
  activeRole,
  canManageConnectors,
  onSelectConnector,
  onUpdateConnector,
  onRunSimulatedCheck,
  onJumpToImport,
}: SourceConnectorRegistryPanelProps) {
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [checkResultMessage, setCheckResultMessage] = useState<string | null>(null);
  const [draftFrequency, setDraftFrequency] = useState<string>('');
  const [draftStatus, setDraftStatus] = useState<ConnectorStatus>('Simulated');

  const selectedConnector = useMemo(
    () => connectors.find((c) => c.connectorId === selectedConnectorId) ?? null,
    [connectors, selectedConnectorId]
  );

  const filteredConnectors = useMemo(
    () =>
      connectors.filter((c) => {
        if (statusFilter !== 'all' && c.status !== statusFilter) return false;
        if (typeFilter !== 'all' && c.integrationType !== typeFilter) return false;
        return true;
      }),
    [connectors, statusFilter, typeFilter]
  );

  const openDrawerFor = (conn: SourceConnectorRecord) => {
    setDraftFrequency(conn.importFrequency);
    setDraftStatus(conn.status);
    setCheckResultMessage(null);
    onSelectConnector(conn.connectorId);
  };

  return (
    <div className="space-y-4">
      {/* Prototype Integrity Notice */}
      <div className="rounded-lg border border-[#F5B942]/30 bg-[#111B2E] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="text-xs text-[#E2E8F0]">
          <span className="font-semibold text-[#F5B942]">Simulated Connector Governance:</span> All
          API, OAuth, and scheduled connector actions below are strictly simulated. No external
          OAuth tokens, API keys, or live Shopify/Meta/Google/Amazon/Unicommerce/Shiprocket/Freshdesk
          sessions are fabricated or stored.
        </div>
        {!canManageConnectors && (
          <div className="inline-flex items-center gap-1.5 text-xs text-[#FCA5A5]">
            <Lock className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Role “{activeRole}” is read-only for connector configuration</span>
          </div>
        )}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          <label className="inline-flex items-center gap-2 text-xs text-[#A8B6CC]">
            <span>Status</span>
            <select
              aria-label="Filter connectors by status"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-8 rounded border border-[#94B3DB]/20 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9] cursor-pointer"
            >
              <option value="all">All Statuses ({connectors.length})</option>
              <option value="Simulated">Simulated</option>
              <option value="Import Available">Import Available</option>
              <option value="Awaiting Configuration">Awaiting Configuration</option>
              <option value="Failed">Failed</option>
              <option value="Disabled">Disabled</option>
            </select>
          </label>

          <label className="inline-flex items-center gap-2 text-xs text-[#A8B6CC]">
            <span>Integration Type</span>
            <select
              aria-label="Filter connectors by type"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="h-8 rounded border border-[#94B3DB]/20 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9] cursor-pointer"
            >
              <option value="all">All Connection Types</option>
              <option value="OAuth 2.0">OAuth 2.0 (Simulated)</option>
              <option value="REST API">REST API (Simulated)</option>
              <option value="CSV/XLSX File Import">CSV/XLSX File Import</option>
              <option value="Manual Spreadsheet Upload">Manual Spreadsheet Upload</option>
              <option value="Scheduled Batch Import">Scheduled Batch Import</option>
            </select>
          </label>
        </div>

        <div className="font-mono text-[11px] text-[#8DA0BC] tabular-nums">
          Showing {filteredConnectors.length} of {connectors.length} connectors
        </div>
      </div>

      {/* Registry Table */}
      <div className="overflow-x-auto rounded-lg border border-[#94B3DB]/16 bg-[#111B2E]">
        <table className="w-full min-w-[980px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[11px] font-medium text-[#8DA0BC]">
              <th className="px-3.5 py-2.5">Connector</th>
              <th className="px-3.5 py-2.5">Provider & Function</th>
              <th className="px-3.5 py-2.5">Type & Auth Status</th>
              <th className="px-3.5 py-2.5">Canonical Entities</th>
              <th className="px-3.5 py-2.5">Frequency & Last Sync</th>
              <th className="px-3.5 py-2.5">Owner</th>
              <th className="px-3.5 py-2.5">Status</th>
              <th className="px-3.5 py-2.5 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#94B3DB]/10">
            {filteredConnectors.map((conn) => (
              <tr
                key={conn.connectorId}
                className="hover:bg-[#17243A]/60 transition-colors"
              >
                <td className="px-3.5 py-3 align-top">
                  <div className="font-medium text-[#F1F5F9]">{conn.sourceName}</div>
                  <div className="font-mono text-[11px] text-[#7E92AF]">{conn.connectorId}</div>
                </td>
                <td className="px-3.5 py-3 align-top max-w-[220px]">
                  <div className="text-[#CBD5E1]">{conn.provider}</div>
                  <div className="mt-0.5 text-[11px] text-[#8DA0BC] leading-snug">
                    {conn.businessFunction}
                  </div>
                </td>
                <td className="px-3.5 py-3 align-top">
                  <div className="font-medium text-[#E2E8F0]">{conn.integrationType}</div>
                  <div className="mt-0.5 text-[11px] text-[#8DA0BC]">
                    {conn.authenticationStatus}
                  </div>
                </td>
                <td className="px-3.5 py-3 align-top max-w-[180px]">
                  <div className="font-mono text-[11px] text-[#A8B6CC] leading-relaxed">
                    {conn.entitiesAvailable.join(' · ')}
                  </div>
                </td>
                <td className="px-3.5 py-3 align-top">
                  <div className="text-[#CBD5E1]">{conn.importFrequency}</div>
                  <div className="mt-0.5 font-mono text-[11px] text-[#7E92AF]">{conn.lastSync}</div>
                </td>
                <td className="px-3.5 py-3 align-top">
                  <div className="text-[#CBD5E1]">{conn.syncOwner}</div>
                  <div className="mt-0.5 text-[10.5px] text-[#7E92AF]">
                    {conn.permissionsSummary}
                  </div>
                </td>
                <td className="px-3.5 py-3 align-top">
                  <span className={`font-mono text-[11.5px] font-semibold ${getStatusColor(conn.status)}`}>
                    {conn.status}
                  </span>
                </td>
                <td className="px-3.5 py-3 align-top text-right whitespace-nowrap">
                  <button
                    type="button"
                    onClick={() => openDrawerFor(conn)}
                    className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1 text-[11.5px] font-medium text-[#E2E8F0] hover:border-[#2DD4BF]/50 hover:text-[#2DD4BF] cursor-pointer"
                  >
                    <Settings2 className="h-3 w-3" aria-hidden="true" />
                    <span>Inspect & Config</span>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Connector Detail & Simulated Configuration Drawer */}
      <Drawer
        open={Boolean(selectedConnector)}
        onClose={() => onSelectConnector(null)}
        title={selectedConnector ? `${selectedConnector.sourceName} Connector` : 'Connector Details'}
        subtitle={
          selectedConnector
            ? `${selectedConnector.connectorId} · ${selectedConnector.integrationType} · Explicitly Simulated Prototype Configuration`
            : undefined
        }
        widthClass="max-w-xl"
        footer={
          selectedConnector ? (
            <>
              <Button variant="secondary" size="sm" onClick={() => onSelectConnector(null)}>
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                disabled={!canManageConnectors}
                onClick={() => {
                  onUpdateConnector(selectedConnector.connectorId, {
                    status: draftStatus,
                    importFrequency: draftFrequency,
                    scheduleCronLabel: draftFrequency,
                    note: `Simulated connector settings updated (${draftStatus} / ${draftFrequency})`,
                  });
                  setCheckResultMessage(
                    `Saved simulated configuration for ${selectedConnector.sourceName} (${draftStatus} · ${draftFrequency}). Logged to Audit Trail.`
                  );
                }}
              >
                Save Simulated Config
              </Button>
            </>
          ) : undefined
        }
      >
        {selectedConnector && (
          <div className="space-y-5 text-xs">
            {/* Simulated Mode Banner */}
            <div className="rounded border border-[#F5B942]/35 bg-[#F5B942]/10 p-3 text-[#FDE68A] space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>Simulated Configuration Workspace — No Live External Credentials</span>
              </div>
              <p className="text-[11.5px] leading-relaxed text-[#E2E8F0]">
                This drawer configures simulated prototype connector state only. Credentials, API
                secrets, and OAuth tokens are never requested, displayed, or fabricated.
              </p>
            </div>

            {/* Metadata Grid */}
            <dl className="grid grid-cols-2 gap-3 rounded border border-[#94B3DB]/14 bg-[#17243A]/50 p-3.5">
              <div>
                <dt className="text-[11px] text-[#7E92AF]">Provider</dt>
                <dd className="mt-0.5 font-medium text-[#F1F5F9]">{selectedConnector.provider}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#7E92AF]">Connection Type</dt>
                <dd className="mt-0.5 font-medium text-[#F1F5F9]">
                  {selectedConnector.integrationType}
                </dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#7E92AF]">Auth Status</dt>
                <dd className="mt-0.5 text-[#F5B942]">{selectedConnector.authenticationStatus}</dd>
              </div>
              <div>
                <dt className="text-[11px] text-[#7E92AF]">Sync Owner</dt>
                <dd className="mt-0.5 text-[#CBD5E1]">{selectedConnector.syncOwner}</dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] text-[#7E92AF]">Conceptual Scopes / Permissions</dt>
                <dd className="mt-0.5 font-mono text-[11px] text-[#A8B6CC]">
                  {selectedConnector.permissionsSummary}
                </dd>
              </div>
              <div className="col-span-2">
                <dt className="text-[11px] text-[#7E92AF]">Supported Formats & Scope</dt>
                <dd className="mt-0.5 text-[#CBD5E1]">
                  {selectedConnector.configSummary.fileFormatSupport} · Batch Cap:{' '}
                  <span className="font-mono tabular-nums">
                    {selectedConnector.configSummary.batchSizeLimit.toLocaleString('en-IN')}
                  </span>{' '}
                  rows · {selectedConnector.endpointOrFormatNote}
                </dd>
              </div>
            </dl>

            {/* Connector-Type-Specific Configuration Experience */}
            <div className="space-y-3 rounded border border-[#94B3DB]/14 bg-[#0D1627] p-4">
              <div className="font-display text-xs font-semibold text-[#F1F5F9]">
                {selectedConnector.integrationType} Settings (Simulated)
              </div>

              {(selectedConnector.integrationType === 'OAuth 2.0' ||
                selectedConnector.integrationType === 'REST API') && (
                <div className="space-y-2 text-[11.5px] text-[#A8B6CC]">
                  <p>
                    Production integration requires server-side secret vaulting or verified OAuth
                    consent. In this prototype, live external handshakes are disabled to prevent
                    fabricated API responses.
                  </p>
                  <div className="rounded border border-[#94B3DB]/14 bg-[#111B2E] px-3 py-2 font-mono text-[11px] text-[#8DA0BC]">
                    Credential Vault Status: Not Connected (Zero keys stored in browser or logs)
                  </div>
                </div>
              )}

              {(selectedConnector.integrationType === 'CSV/XLSX File Import' ||
                selectedConnector.integrationType === 'Manual Spreadsheet Upload') && (
                <div className="space-y-2 text-[11.5px] text-[#A8B6CC]">
                  <p>
                    Use the Import & Ingestion Studio to upload real CSV or XLSX exports into the
                    isolated staging workflow with schema, primary-key, and foreign-key checks.
                  </p>
                  <Button
                    variant="secondary"
                    size="sm"
                    leftIcon={<Upload className="h-3.5 w-3.5" />}
                    onClick={() => {
                      const id = selectedConnector.connectorId;
                      onSelectConnector(null);
                      onJumpToImport(id);
                    }}
                  >
                    Open in Import Studio
                  </Button>
                </div>
              )}

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 pt-2">
                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#A8B6CC]">
                    Connector Status (Simulated)
                  </span>
                  <select
                    aria-label="Connector simulated status"
                    disabled={!canManageConnectors}
                    value={draftStatus}
                    onChange={(e) => setDraftStatus(e.target.value as ConnectorStatus)}
                    className="w-full h-8 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9] disabled:opacity-50"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-[11px] font-medium text-[#A8B6CC]">
                    Import Frequency (Simulated)
                  </span>
                  <select
                    aria-label="Connector simulated import frequency"
                    disabled={!canManageConnectors}
                    value={draftFrequency}
                    onChange={(e) => setDraftFrequency(e.target.value)}
                    className="w-full h-8 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 text-xs text-[#F1F5F9] disabled:opacity-50"
                  >
                    <option value="Every 30 Mins (Simulated)">Every 30 Mins (Simulated)</option>
                    <option value="Hourly Batch (Simulated)">Hourly Batch (Simulated)</option>
                    <option value="Every 2 Hours (Simulated)">Every 2 Hours (Simulated)</option>
                    <option value="Every 4 Hours (Simulated)">Every 4 Hours (Simulated)</option>
                    <option value="Every 6 Hours (Pending Setup)">Every 6 Hours (Simulated)</option>
                    <option value="Daily 06:00 IST (Simulated)">Daily 06:00 IST (Simulated)</option>
                    <option value="Manual Daily Upload (CSV / XLSX)">Manual Daily Upload (CSV / XLSX)</option>
                    <option value="Manual Weekly Report Upload">Manual Weekly Report Upload</option>
                  </select>
                </label>
              </div>

              <div className="pt-2 flex flex-wrap items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={!canManageConnectors}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={() => {
                    const msg = onRunSimulatedCheck(selectedConnector);
                    setCheckResultMessage(msg);
                  }}
                >
                  Run Simulated Config Check
                </Button>
                <span className="text-[11px] text-[#7E92AF]">
                  Verifies local mapping readiness without calling external APIs.
                </span>
              </div>

              {checkResultMessage && (
                <div
                  role="status"
                  className="rounded border border-[#2DD4BF]/30 bg-[#12B8A6]/10 p-2.5 text-[11.5px] text-[#5EEAD4] flex items-start gap-2"
                >
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{checkResultMessage}</span>
                </div>
              )}
            </div>

            {/* Available Canonical Entities */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-medium text-[#8DA0BC]">
                Canonical Entities Served ({selectedConnector.entitiesAvailable.length})
              </div>
              <div className="font-mono text-[11.5px] text-[#CBD5E1]">
                {selectedConnector.entitiesAvailable.join(' · ')}
              </div>
            </div>
          </div>
        )}
      </Drawer>
    </div>
  );
}
