import React from 'react';
import {
  CheckCircle2,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Users,
  XCircle,
} from 'lucide-react';
import {
  ALL_GOVERNANCE_ROLES,
  ENTERPRISE_PERMISSIONS,
  ROLE_TO_STAKEHOLDER_DIRECTORY,
  type ApprovalWorkflowPolicy,
  type EnterprisePermissionKey,
  type EnterpriseRolePermissionMatrix,
  type GovernanceRole,
} from '../../analytics';

interface RbacPoliciesTabProps {
  activeRole: GovernanceRole;
  rbacMatrix: EnterpriseRolePermissionMatrix;
  approvalPolicies: ApprovalWorkflowPolicy[];
  canModifyRbac: boolean;
  onChangeActiveRole: (role: GovernanceRole) => void;
  onTogglePermission: (role: GovernanceRole, key: EnterprisePermissionKey) => void;
  onToggleApprovalPolicy: (policyId: string) => void;
}

export function RbacPoliciesTab({
  activeRole,
  rbacMatrix,
  approvalPolicies,
  canModifyRbac,
  onChangeActiveRole,
  onTogglePermission,
  onToggleApprovalPolicy,
}: RbacPoliciesTabProps) {
  return (
    <div className="space-y-6">
      {/* Explicit Simulated RBAC Boundary Notice */}
      <div
        role="note"
        className="flex items-start gap-3 rounded-lg border border-[#F5B942]/30 bg-[#F5B942]/8 px-4 py-3 text-xs text-[#FDE68A]"
      >
        <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#F5B942]" aria-hidden="true" />
        <div className="space-y-0.5">
          <div className="font-semibold text-[#FEF3C7]">
            Simulated Enterprise RBAC &amp; Approval Guardrails (No Live SSO / Identity Provider)
          </div>
          <p className="leading-relaxed text-[#E2E8F0]">
            This unified 5-role × 13-permission matrix mirrors Step 9 Data &amp; Integrations permissions and enforces in-browser governance checks across financial sign-offs, DQ thresholds, and policy edits. No external SSO, OAuth IdP, or server-side IAM backend is connected.
          </p>
        </div>
      </div>

      {/* Stakeholder-to-Role Directory */}
      <section
        aria-labelledby="role-directory-heading"
        className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3
              id="role-directory-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
            >
              <Users className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>Breltz Stakeholder-to-Role Directory</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Click any role card below to switch your active simulated governance persona and test RBAC enforcement live.
            </p>
          </div>
          <span className="font-mono text-xs text-[#5EEAD4]">Active Role: {activeRole}</span>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-5">
          {ROLE_TO_STAKEHOLDER_DIRECTORY.map((entry) => {
            const isSelected = activeRole === entry.role;
            const allowedCount = ENTERPRISE_PERMISSIONS.filter(
              (p) => rbacMatrix[entry.role]?.[p.key]
            ).length;
            return (
              <button
                key={entry.role}
                type="button"
                onClick={() => onChangeActiveRole(entry.role)}
                aria-pressed={isSelected}
                className={`flex flex-col justify-between rounded-md border p-3.5 text-left transition-colors cursor-pointer ${
                  isSelected
                    ? 'border-[#12B8A6]/50 bg-[#12B8A6]/12'
                    : 'border-[#94B3DB]/16 bg-[#111B2E] hover:border-[#94B3DB]/35'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`font-mono text-[10.5px] font-semibold ${
                        isSelected ? 'text-[#5EEAD4]' : 'text-[#A599FF]'
                      }`}
                    >
                      {entry.role}
                    </span>
                    <span className="font-mono text-[10px] text-[#8DA0BC]">
                      {allowedCount}/{ENTERPRISE_PERMISSIONS.length}
                    </span>
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-[#F1F5F9]">
                    {entry.stakeholderName}
                  </div>
                  <div className="text-[10.5px] text-[#8DA0BC]">{entry.title}</div>
                </div>
                <p className="mt-2.5 text-[11px] leading-snug text-[#94A3B8]">
                  {entry.primaryScope}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Unified 5-Role × 13-Permission RBAC Matrix */}
      <section
        aria-labelledby="rbac-matrix-heading"
        className="rounded-lg border border-[#94B3DB]/18 bg-[#17243A] p-5 space-y-4"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="rbac-matrix-heading"
              className="font-display text-sm font-semibold text-[#F1F5F9] flex items-center gap-2"
            >
              <ShieldCheck className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />
              <span>Unified Enterprise Permission Matrix (Step 9 + Step 10 Controls)</span>
            </h3>
            <p className="mt-0.5 text-xs text-[#8DA0BC]">
              Click any cell to toggle a permission. Only <strong className="text-[#E2E8F0]">Data Administrator</strong> can edit permissions; attempts by other roles are blocked and logged as Policy Denied events.
            </p>
          </div>
          {!canModifyRbac && (
            <span className="inline-flex items-center gap-1.5 rounded border border-[#F5B942]/30 bg-[#F5B942]/10 px-2.5 py-1 text-[11px] text-[#FDE68A]">
              <Lock className="h-3 w-3" aria-hidden="true" />
              <span>Matrix locked for {activeRole}</span>
            </span>
          )}
        </div>

        <div className="overflow-x-auto rounded-md border border-[#94B3DB]/16">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#111B2E] text-[11px] uppercase tracking-[0.04em] text-[#8DA0BC]">
              <tr>
                <th className="px-3.5 py-2.5">Permission &amp; Scope</th>
                <th className="px-2.5 py-2.5">Domain</th>
                {ALL_GOVERNANCE_ROLES.map((role) => (
                  <th
                    key={role}
                    className={`px-2.5 py-2.5 text-center ${
                      role === activeRole ? 'text-[#5EEAD4]' : ''
                    }`}
                  >
                    {role}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#94B3DB]/12 bg-[#131E32]">
              {ENTERPRISE_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="hover:bg-[#17243A]/70">
                  <td className="px-3.5 py-2.5">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-[#F1F5F9]">{perm.label}</span>
                      <span
                        className={`font-mono text-[9.5px] uppercase tracking-[0.04em] ${
                          perm.sensitivity === 'Restricted'
                            ? 'text-[#FCA5A5]'
                            : perm.sensitivity === 'Elevated'
                              ? 'text-[#F5B942]'
                              : 'text-[#7E92AF]'
                        }`}
                      >
                        {perm.sensitivity}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8DA0BC]">{perm.description}</div>
                  </td>
                  <td className="px-2.5 py-2.5 whitespace-nowrap font-mono text-[10.5px] text-[#A599FF]">
                    {perm.domain}
                  </td>
                  {ALL_GOVERNANCE_ROLES.map((role) => {
                    const allowed = Boolean(rbacMatrix[role]?.[perm.key]);
                    const isSelfLock =
                      role === 'Data Administrator' && perm.key === 'modify_rbac_policies';
                    return (
                      <td key={role} className="px-2.5 py-2.5 text-center">
                        <button
                          type="button"
                          onClick={() => onTogglePermission(role, perm.key)}
                          aria-label={`Toggle ${perm.label} for ${role} (currently ${allowed ? 'Allowed' : 'Restricted'})`}
                          className={`inline-flex items-center gap-1 rounded border px-2 py-1 font-mono text-[10.5px] transition-colors cursor-pointer ${
                            allowed
                              ? 'border-[#12B8A6]/35 bg-[#12B8A6]/12 text-[#2DD4BF] hover:bg-[#12B8A6]/22'
                              : 'border-[#94B3DB]/18 bg-[#111B2E] text-[#7E92AF] hover:border-[#94B3DB]/35 hover:text-[#CBD5E1]'
                          }`}
                        >
                          {allowed ? (
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          ) : (
                            <XCircle className="h-3 w-3" aria-hidden="true" />
                          )}
                          <span>{isSelfLock ? 'Locked' : allowed ? 'Allow' : 'Deny'}</span>
                        </button>
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Approval Workflow Guardrails */}
      <section
        aria-labelledby="approval-workflows-heading"
        className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-5 space-y-3.5"
      >
        <div>
          <h3
            id="approval-workflows-heading"
            className="font-display text-sm font-semibold text-[#F1F5F9]"
          >
            Approval Workflow &amp; Segregation-of-Duties Policies ({approvalPolicies.length})
          </h3>
          <p className="mt-0.5 text-xs text-[#8DA0BC]">
            Defines required approver roles, dual-control guidance, and target SLA windows for high-impact platform transitions.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {approvalPolicies.map((pol) => (
            <div
              key={pol.id}
              className="rounded-md border border-[#94B3DB]/16 bg-[#111B2E] p-4 flex flex-col justify-between gap-3"
            >
              <div className="space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono text-[10.5px] text-[#A599FF]">
                    {pol.id} · SLA {pol.slaHours}h
                  </span>
                  <span className="font-mono text-[10px] text-[#7E92AF]">
                    {pol.enforcementMode}
                  </span>
                </div>
                <div className="text-xs font-semibold text-[#F1F5F9]">{pol.name}</div>
                <p className="text-[11.5px] text-[#94A3B8]">{pol.scope}</p>
                <div className="pt-1 text-[11px] text-[#CBD5E1]">
                  Approvers:{' '}
                  <span className="font-mono text-[#5EEAD4]">
                    {pol.requiredApproverRoles.join(', ')}
                  </span>
                  {pol.dualControlRecommended && (
                    <span className="ml-2 text-[#F5B942]">· Dual-control recommended</span>
                  )}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#94B3DB]/12 pt-2.5">
                <span
                  className={`font-mono text-[11px] ${
                    pol.enabled ? 'text-[#2DD4BF]' : 'text-[#8DA0BC]'
                  }`}
                >
                  {pol.enabled ? 'Guard Active' : 'Guard Paused'}
                </span>
                <button
                  type="button"
                  onClick={() => onToggleApprovalPolicy(pol.id)}
                  aria-label={`${pol.enabled ? 'Pause' : 'Enable'} approval policy ${pol.name}`}
                  className="rounded border border-[#94B3DB]/25 bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-[#E2E8F0] hover:border-[#12B8A6]/45 hover:text-[#5EEAD4] cursor-pointer"
                >
                  {pol.enabled ? 'Pause Guard' : 'Enable Guard'}
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
