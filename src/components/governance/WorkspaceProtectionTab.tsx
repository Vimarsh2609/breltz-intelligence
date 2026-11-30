import React from 'react';
import {
  Bell,
  HardDrive,
  Lock,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  DATA_RETENTION_POLICIES,
  type BrowserStorageKeyDiagnostic,
  type GovernanceAlertRule,
  type WorkspacePreferencesConfig,
} from '../../analytics';
import type { DateRangePresetId } from '../../types/platform';

interface WorkspaceProtectionTabProps {
  preferences: WorkspacePreferencesConfig;
  alertRules: GovernanceAlertRule[];
  storageDiagnostics: BrowserStorageKeyDiagnostic[];
  canManagePolicies: boolean;
  onUpdatePreferences: (patch: Partial<WorkspacePreferencesConfig>, applyPresetNow?: boolean) => void;
  onToggleAlertRule: (ruleId: string) => void;
  onResetGovernanceState: () => void;
}

const DATE_PRESETS: { id: DateRangePresetId; label: string }[] = [
  { id: 'last-30d', label: 'Last 30 Days (2026-10-28 → 2026-11-26)' },
  { id: 'last-90d', label: 'Last 90 Days (2026-08-29 → 2026-11-26)' },
  { id: 'full-12m', label: 'Full 12M Horizon (2025-12-01 → 2026-11-26)' },
];

export function WorkspaceProtectionTab({
  preferences,
  alertRules,
  storageDiagnostics,
  canManagePolicies,
  onUpdatePreferences,
  onToggleAlertRule,
  onResetGovernanceState,
}: WorkspaceProtectionTabProps) {
  const totalBytes = storageDiagnostics.reduce((s, item) => s + item.bytes, 0);

  return (
    <div className="space-y-6">
      {/* Section A: Workspace & Reporting Defaults */}
      <section
        aria-labelledby="workspace-defaults-heading"
        className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#94B3DB]/14 pb-3.5">
          <div>
            <h3
              id="workspace-defaults-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
            >
              <SlidersHorizontal className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>Workspace Reporting Defaults &amp; Privacy Guardrails</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Configure default reporting window, currency display conventions, and simulated PII protection policies persisted locally in this browser.
            </p>
          </div>
          {!canManagePolicies && (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-2.5 py-1 text-[11px] text-[#FDE68A]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Admin role required to edit policies</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-4 space-y-3">
            <div>
              <label
                htmlFor="pref-default-window"
                className="block text-xs font-medium text-[#F1F5F9] mb-1.5"
              >
                Default Analytical Reporting Window
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <select
                  id="pref-default-window"
                  value={preferences.defaultDatePreset}
                  onChange={(e) =>
                    onUpdatePreferences(
                      { defaultDatePreset: e.target.value as DateRangePresetId },
                      true
                    )
                  }
                  className="flex-1 min-w-[220px] rounded-md border border-[#94B3DB]/24 bg-[#17243A] px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#12B8A6]/55 focus:outline-none"
                >
                  {DATE_PRESETS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <p className="mt-1.5 text-[11px] text-[#8DA0BC]">
                Changing this immediately updates the active workspace date range across all 9 Breltz modules.
              </p>
            </div>

            <div className="border-t border-[#94B3DB]/12 pt-3">
              <label
                htmlFor="pref-currency-mode"
                className="block text-xs font-medium text-[#F1F5F9] mb-1.5"
              >
                INR Currency Display Convention
              </label>
              <select
                id="pref-currency-mode"
                value={preferences.currencyDisplayMode}
                onChange={(e) =>
                  onUpdatePreferences({
                    currencyDisplayMode: e.target.value as 'compact' | 'exact',
                  })
                }
                className="w-full rounded-md border border-[#94B3DB]/24 bg-[#17243A] px-3 py-2 text-xs text-[#F1F5F9] focus:border-[#12B8A6]/55 focus:outline-none"
              >
                <option value="compact">Indian Compact Notation (₹ Lakhs / ₹ Crores)</option>
                <option value="exact">Exact INR Ledger Notation (₹1,23,456)</option>
              </select>
            </div>
          </div>

          <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] p-4 space-y-3">
            {[
              {
                key: 'piiMaskingForNonCxRoles' as const,
                title: 'Simulated PII Masking for Non-CX Roles',
                desc: 'Flags customer name and communication consent fields as restricted outside Customer Experience and Data Administrator roles.',
                checked: preferences.piiMaskingForNonCxRoles,
              },
              {
                key: 'requireNoteOnAssumptionSignOff' as const,
                title: 'Mandatory Rationale Note on Financial Sign-Off',
                desc: 'Blocks saving a financial assumption sign-off transition unless a written finance rationale (≥4 characters) is recorded.',
                checked: preferences.requireNoteOnAssumptionSignOff,
              },
              {
                key: 'autoLogExports' as const,
                title: 'Auto-Log Governance Dossier & Audit Exports',
                desc: 'Automatically appends an audit event whenever a user downloads a JSON governance dossier or CSV audit log.',
                checked: preferences.autoLogExports,
              },
            ].map((item) => (
              <div
                key={item.key}
                className="flex items-start justify-between gap-4 border-b last:border-b-0 border-[#94B3DB]/12 pb-3 last:pb-0"
              >
                <div>
                  <div className="text-xs font-medium text-[#F1F5F9]">{item.title}</div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[#8DA0BC]">{item.desc}</p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.checked}
                  aria-label={item.title}
                  onClick={() => onUpdatePreferences({ [item.key]: !item.checked })}
                  className={`shrink-0 rounded-md border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors cursor-pointer ${
                    item.checked
                      ? 'border-[#12B8A6]/45 bg-[#12B8A6]/18 text-[#5EEAD4]'
                      : 'border-[#94B3DB]/22 bg-[#17243A] text-[#8DA0BC]'
                  }`}
                >
                  {item.checked ? 'Enabled' : 'Disabled'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Section B: Governance Alert & Notification Routing */}
      <section
        aria-labelledby="alert-routing-heading"
        className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3.5"
      >
        <div>
          <h3
            id="alert-routing-heading"
            className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
          >
            <Bell className="h-4 w-4 text-[#F5B942]" aria-hidden="true" />
            <span>Governance Alert &amp; Notification Routing Rules ({alertRules.length})</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#8DA0BC]">
            Controls which governance anomalies trigger in-app notifications. No external email, Slack, or webhook delivery is connected in this prototype.
          </p>
        </div>

        <div className="divide-y divide-[#94B3DB]/12 rounded-md border border-[#94B3DB]/14 bg-[#111B2E]">
          {alertRules.map((rule) => {
            const sevColor =
              rule.severity === 'High'
                ? 'text-[#FCA5A5]'
                : rule.severity === 'Medium'
                  ? 'text-[#F5B942]'
                  : 'text-[#A599FF]';
            return (
              <div
                key={rule.id}
                className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="space-y-0.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10.5px] text-[#8DA0BC]">{rule.id}</span>
                    <span className={`font-mono text-[10.5px] font-semibold ${sevColor}`}>
                      {rule.severity}
                    </span>
                    <span className="text-[10.5px] text-[#64748B]">·</span>
                    <span className="font-mono text-[10.5px] text-[#94A3B8]">
                      Recipients: {rule.targetRoles.join(', ')}
                    </span>
                  </div>
                  <div className="text-xs font-semibold text-[#F1F5F9]">{rule.name}</div>
                  <p className="text-[11.5px] text-[#8DA0BC]">{rule.triggerCondition}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onToggleAlertRule(rule.id)}
                  aria-label={`${rule.enabled ? 'Pause' : 'Activate'} alert rule ${rule.name}`}
                  className={`shrink-0 rounded-md border px-3 py-1 font-mono text-[11px] font-medium cursor-pointer self-start sm:self-center ${
                    rule.enabled
                      ? 'border-[#12B8A6]/40 bg-[#12B8A6]/14 text-[#5EEAD4]'
                      : 'border-[#94B3DB]/20 bg-[#17243A] text-[#8DA0BC]'
                  }`}
                >
                  {rule.enabled ? 'Active' : 'Paused'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section C: Data Classification, Retention & Browser Storage Diagnostics */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <section
          aria-labelledby="retention-policy-heading"
          className="xl:col-span-7 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3"
        >
          <h3
            id="retention-policy-heading"
            className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
          >
            <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
            <span>Data Classification &amp; Retention Schedule Register</span>
          </h3>
          <div className="divide-y divide-[#94B3DB]/12 rounded-md border border-[#94B3DB]/14 bg-[#111B2E]">
            {DATA_RETENTION_POLICIES.map((pol) => (
              <div key={pol.id} className="p-3 text-xs space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-medium text-[#F1F5F9]">{pol.entityGroup}</span>
                  <span className="font-mono text-[10.5px] text-[#F5B942]">
                    {pol.classification}
                  </span>
                </div>
                <div className="font-mono text-[11px] text-[#5EEAD4]">
                  Retention: {pol.retentionPeriod}
                </div>
                <p className="text-[11px] text-[#8DA0BC]">{pol.maskingPolicy}</p>
                <div className="text-[10.5px] text-[#64748B]">Storage: {pol.storageScope}</div>
              </div>
            ))}
          </div>
        </section>

        <section
          aria-labelledby="storage-diagnostics-heading"
          className="xl:col-span-5 rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3
                id="storage-diagnostics-heading"
                className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
              >
                <HardDrive className="h-4 w-4 text-[#A599FF]" aria-hidden="true" />
                <span>Browser Storage &amp; Recovery</span>
              </h3>
              <span className="font-mono text-[11px] text-[#8DA0BC]">
                {(totalBytes / 1024).toFixed(1)} KB local
              </span>
            </div>
            <p className="text-xs text-[#94A3B8] leading-relaxed">
              Governance policies, assumption sign-offs, sensitivity snapshots, and audit logs persist in browser <code className="font-mono text-[#CBD5E1]">localStorage</code>. Resetting restores Step 10 governance defaults without affecting the immutable <code className="font-mono text-[#5EEAD4]">BRELTZ-SYNTH-2026-V1</code> baseline dataset.
            </p>

            <div className="divide-y divide-[#94B3DB]/12 rounded-md border border-[#94B3DB]/14 bg-[#111B2E]">
              {storageDiagnostics.length === 0 ? (
                <div className="p-3 text-xs text-[#8DA0BC]">No Breltz browser keys detected yet.</div>
              ) : (
                storageDiagnostics.map((item) => (
                  <div key={item.key} className="flex items-center justify-between gap-2 p-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-mono text-[11px] text-[#E2E8F0] truncate">
                        {item.key}
                      </div>
                      <div className="text-[10.5px] text-[#7E92AF]">{item.scope}</div>
                    </div>
                    <span className="font-mono text-[11px] text-[#2DD4BF] shrink-0">
                      {(item.bytes / 1024).toFixed(1)} KB
                    </span>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="border-t border-[#94B3DB]/14 pt-3 flex items-center justify-between gap-3">
            <span className="text-[11px] text-[#8DA0BC]">
              Resets Step 10 preferences, sign-offs &amp; RBAC to defaults
            </span>
            <button
              type="button"
              onClick={onResetGovernanceState}
              className="inline-flex items-center gap-1.5 rounded-md border border-[#F87171]/40 bg-[#F87171]/10 px-3 py-1.5 text-xs font-medium text-[#FCA5A5] hover:bg-[#F87171]/18 transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Reset Governance State</span>
            </button>
          </div>
        </section>
      </div>
    </div>
  );
}
