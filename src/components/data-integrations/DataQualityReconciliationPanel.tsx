import React, { useMemo, useState } from 'react';
import { ArrowUpRight, CheckCircle2, Database, FileWarning, ShieldCheck } from 'lucide-react';
import type {
  DataQualityCategory,
  DataQualityRuleResult,
  DataQualitySeverity,
  IntegrationHealthBreakdown,
} from '../../analytics';
import { getSyntheticDataRepository, type EntityKey } from '../../data';
import { DataIntegrityAuditSection } from '../data-ops/DataIntegrityAuditSection';
import { Button } from '../ui/Button';

interface DataQualityReconciliationPanelProps {
  rules: DataQualityRuleResult[];
  health: IntegrationHealthBreakdown;
  reportingWindow: { startDate: string; endDate: string; label: string };
  onInspectRecord: (entityKey: EntityKey, recordId: string) => void;
  onRecordOverride: (ruleId: string, note: string) => void;
  onNavigateSettingsGovernance: (contextLabel: string) => void;
  onOpenLegacyExplorer: () => void;
}

const CATEGORIES: DataQualityCategory[] = [
  'Completeness',
  'Uniqueness',
  'Referential Integrity',
  'Validity',
  'Consistency',
];

function getSeverityStyle(severity: DataQualitySeverity): string {
  switch (severity) {
    case 'Critical':
      return 'text-[#FCA5A5]';
    case 'Warning':
      return 'text-[#F5B942]';
    case 'Intentional Synthetic Scenario':
      return 'text-[#A599FF]';
    case 'Passed':
      return 'text-[#2DD4BF]';
  }
}

export function DataQualityReconciliationPanel({
  rules,
  health,
  reportingWindow,
  onInspectRecord,
  onRecordOverride,
  onNavigateSettingsGovernance,
  onOpenLegacyExplorer,
}: DataQualityReconciliationPanelProps) {
  const repo = useMemo(() => getSyntheticDataRepository(), []);
  const qualityReport = useMemo(() => repo.getDataQualityReport(), [repo]);
  const [selectedCategory, setSelectedCategory] = useState<DataQualityCategory | 'all'>('all');
  const [overrideDrafts, setOverrideDrafts] = useState<Record<string, string>>({});
  const [activeOverrideRuleId, setActiveOverrideRuleId] = useState<string | null>(null);
  const [showDeepIntegrityAudit, setShowDeepIntegrityAudit] = useState(false);

  const filteredRules = useMemo(
    () =>
      selectedCategory === 'all'
        ? rules
        : rules.filter((r) => r.category === selectedCategory),
    [rules, selectedCategory]
  );

  const categoryCounts = useMemo(() => {
    const map: Record<DataQualityCategory, { total: number; flagged: number }> = {
      Completeness: { total: 0, flagged: 0 },
      Uniqueness: { total: 0, flagged: 0 },
      'Referential Integrity': { total: 0, flagged: 0 },
      Validity: { total: 0, flagged: 0 },
      Consistency: { total: 0, flagged: 0 },
    };
    for (const r of rules) {
      map[r.category].total += 1;
      if (r.affectedRecords > 0) map[r.category].flagged += 1;
    }
    return map;
  }, [rules]);

  return (
    <div className="space-y-5">
      {/* Header & Link to Settings & Governance */}
      <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] px-4 py-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="text-xs font-semibold text-[#F1F5F9]">
            Enterprise Data-Quality & Reconciliation Monitor ({rules.length} Governed Rules · Window:{' '}
            <span className="font-mono text-[#5EEAD4]">
              {reportingWindow.startDate} → {reportingWindow.endDate}
            </span>
            )
          </div>
          <p className="mt-0.5 text-[11.5px] text-[#A8B6CC]">
            Intentional discovery-call missing-data scenarios (Freshdesk Missing Order IDs &
            Shopify Missing UTMs) are explicitly documented and separated from broken pipeline
            failures.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Database className="h-3.5 w-3.5" />}
            onClick={onOpenLegacyExplorer}
          >
            Inspect Baseline Tables
          </Button>
          <Button
            variant="primary"
            size="sm"
            rightIcon={<ArrowUpRight className="h-3.5 w-3.5" />}
            onClick={() =>
              onNavigateSettingsGovernance(
                'Metric Definitions & Financial Reconciliation Rules (from Data Quality)'
              )
            }
          >
            Settings & Governance
          </Button>
        </div>
      </div>

      {/* 5 Quality Category Score Cards (Click to Filter) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
        {health.components.map((comp) => {
          const isSelected = selectedCategory === comp.category;
          const counts = categoryCounts[comp.category];
          return (
            <button
              key={comp.category}
              type="button"
              onClick={() =>
                setSelectedCategory((prev) => (prev === comp.category ? 'all' : comp.category))
              }
              aria-pressed={isSelected}
              className={`rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#2DD4BF]/65 bg-[#17243A]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] hover:border-[#94B3DB]/35'
              }`}
            >
              <div className="flex items-center justify-between gap-2 text-xs font-medium text-[#E2E8F0]">
                <span className="truncate">{comp.category}</span>
                <span className="font-mono text-[10.5px] text-[#8DA0BC]">
                  {counts.total} {counts.total === 1 ? 'rule' : 'rules'}
                </span>
              </div>
              <div className="mt-1.5 font-mono text-xl font-semibold text-[#2DD4BF] tabular-nums">
                {comp.score.toFixed(1)}%
              </div>
              <div className="mt-1 text-[11px] text-[#8DA0BC]">
                {counts.flagged > 0
                  ? `${counts.flagged} ${counts.flagged === 1 ? 'rule' : 'rules'} with records flagged`
                  : 'Zero anomalies detected'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Category Filter Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`rounded border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
              selectedCategory === 'all'
                ? 'border-[#2DD4BF]/60 bg-[#17243A] text-[#2DD4BF]'
                : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
            }`}
          >
            All Categories ({rules.length})
          </button>
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`rounded border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                selectedCategory === cat
                  ? 'border-[#2DD4BF]/60 bg-[#17243A] text-[#2DD4BF]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:text-[#F1F5F9]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setShowDeepIntegrityAudit((prev) => !prev)}
          className="text-xs font-medium text-[#5EEAD4] hover:underline cursor-pointer"
        >
          {showDeepIntegrityAudit
            ? 'Hide Stage 2.1 Reconciliation Ledger'
            : 'Show Stage 2.1 Customer / QC / Return Grain Reconciliation'}
        </button>
      </div>

      {/* 15 Data-Quality Indicators Table */}
      <div className="overflow-x-auto rounded-lg border border-[#94B3DB]/16 bg-[#111B2E]">
        <table className="w-full min-w-[1040px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#94B3DB]/14 bg-[#17243A]/70 text-[11px] font-medium text-[#8DA0BC]">
              <th className="px-3.5 py-2.5">Rule ID & Name</th>
              <th className="px-3.5 py-2.5">Category & Entity</th>
              <th className="px-3.5 py-2.5 text-right">Affected / Denom</th>
              <th className="px-3.5 py-2.5 text-right">Rate</th>
              <th className="px-3.5 py-2.5">Severity</th>
              <th className="px-3.5 py-2.5">Example Records</th>
              <th className="px-3.5 py-2.5">Recommended Resolution & Governance</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#94B3DB]/10">
            {filteredRules.map((rule) => (
              <tr key={rule.ruleId} className="hover:bg-[#17243A]/45 transition-colors">
                <td className="px-3.5 py-3 align-top">
                  <div className="font-mono text-[11px] text-[#5EEAD4]">{rule.ruleId}</div>
                  <div className="mt-0.5 font-medium text-[#F1F5F9]">{rule.ruleName}</div>
                </td>
                <td className="px-3.5 py-3 align-top">
                  <div className="text-[#CBD5E1]">{rule.category}</div>
                  <div className="mt-0.5 text-[11px] text-[#8DA0BC]">{rule.entityLabel}</div>
                </td>
                <td className="px-3.5 py-3 align-top text-right font-mono tabular-nums whitespace-nowrap">
                  <span
                    className={
                      rule.affectedRecords > 0
                        ? rule.isIntentionalSyntheticScenario
                          ? 'text-[#A599FF] font-semibold'
                          : 'text-[#F5B942] font-semibold'
                        : 'text-[#2DD4BF]'
                    }
                  >
                    {rule.affectedRecords.toLocaleString('en-IN')}
                  </span>
                  <span className="text-[#7E92AF]"> / {rule.denominator.toLocaleString('en-IN')}</span>
                </td>
                <td className="px-3.5 py-3 align-top text-right font-mono tabular-nums text-[#CBD5E1]">
                  {rule.percentage.toFixed(2)}%
                </td>
                <td className="px-3.5 py-3 align-top">
                  <div className={`font-mono text-[11px] font-semibold ${getSeverityStyle(rule.severity)}`}>
                    {rule.severity}
                  </div>
                  {rule.isIntentionalSyntheticScenario && (
                    <div className="mt-0.5 text-[10.5px] text-[#8DA0BC] max-w-[165px] leading-snug">
                      Preserved deliberately (not a system failure)
                    </div>
                  )}
                </td>
                <td className="px-3.5 py-3 align-top">
                  {rule.exampleRecordIds.length === 0 ? (
                    <span className="text-[11px] text-[#7E92AF]">None</span>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {rule.exampleRecordIds.map((recId) => (
                        <button
                          key={recId}
                          type="button"
                          onClick={() => onInspectRecord(rule.entityKey, recId)}
                          className="font-mono text-[11px] text-[#2DD4BF] underline underline-offset-2 hover:text-[#5EEAD4] cursor-pointer"
                        >
                          {recId}
                        </button>
                      ))}
                    </div>
                  )}
                </td>
                <td className="px-3.5 py-3 align-top max-w-[320px] space-y-1.5">
                  <div className="text-[#CBD5E1] leading-snug">{rule.recommendedResolution}</div>
                  {rule.intentionalScenarioExplanation && (
                    <div className="text-[11px] text-[#A599FF] leading-snug">
                      Context: {rule.intentionalScenarioExplanation}
                    </div>
                  )}
                  <div className="flex flex-wrap items-center gap-3 pt-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() =>
                        onNavigateSettingsGovernance(
                          `Governance Rule ${rule.governanceMetricRef} (${rule.ruleName})`
                        )
                      }
                      className="font-mono text-[#5EEAD4] hover:underline cursor-pointer"
                    >
                      Ref: {rule.governanceMetricRef} →
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setActiveOverrideRuleId((prev) =>
                          prev === rule.ruleId ? null : rule.ruleId
                        )
                      }
                      className="text-[#8DA0BC] hover:text-[#F1F5F9] cursor-pointer"
                    >
                      {rule.overrideNote ? 'Edit Override Note' : 'Log Review / Override'}
                    </button>
                  </div>
                  {rule.overrideNote && (
                    <div className="rounded border border-[#2DD4BF]/25 bg-[#0D1627] px-2.5 py-1.5 text-[11px] text-[#5EEAD4]">
                      Governance Note: {rule.overrideNote}
                    </div>
                  )}
                  {activeOverrideRuleId === rule.ruleId && (
                    <div className="flex items-center gap-1.5 pt-1">
                      <input
                        type="text"
                        aria-label={`Governance override note for ${rule.ruleId}`}
                        value={overrideDrafts[rule.ruleId] ?? rule.overrideNote ?? ''}
                        onChange={(e) =>
                          setOverrideDrafts((prev) => ({ ...prev, [rule.ruleId]: e.target.value }))
                        }
                        placeholder="Add documented review / override rationale..."
                        className="flex-1 h-7 rounded border border-[#94B3DB]/25 bg-[#0D1627] px-2 text-[11px] text-[#F1F5F9]"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const note = (overrideDrafts[rule.ruleId] ?? '').trim();
                          if (note) {
                            onRecordOverride(rule.ruleId, note);
                            setActiveOverrideRuleId(null);
                          }
                        }}
                        className="rounded border border-[#2DD4BF]/45 bg-[#12B8A6]/15 px-2 py-1 text-[11px] font-medium text-[#5EEAD4] cursor-pointer"
                      >
                        Save
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Collapsible Deep Reconciliation Section from Stage 2.1 */}
      {showDeepIntegrityAudit && (
        <div className="border-t border-[#94B3DB]/16 pt-4">
          <DataIntegrityAuditSection
            audit={qualityReport.integrityAudit}
            onInspectRecord={onInspectRecord}
            onJumpToEntity={() => onOpenLegacyExplorer()}
          />
        </div>
      )}
    </div>
  );
}
