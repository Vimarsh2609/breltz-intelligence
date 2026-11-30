import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, Compass, X } from 'lucide-react';
import {
  buildSeedDecisions,
  computeAiInsightsWorkspaceView,
  createDecisionFromRecommendation,
  DEFAULT_SCENARIO_INPUTS,
  getAnalyticsRepository,
  recordMeasuredOutcome,
  transitionDecisionStatus,
  type AnalyticsFilterState,
  type DecisionRecord,
  type DecisionStatus,
  type EvidenceRecordRef,
  type ModuleHandoffTarget,
  type RecommendationItem,
  type RecommendationWorkflowDecision,
  type RecommendationWorkflowMutation,
  type ScenarioInputMap,
} from '../analytics';
import {
  AnalyticsDrilldownOverlay,
  ModuleProvenanceBar,
  useAnalyticsDrilldown,
} from '../components/analytics/AnalyticsDrilldown';
import { AiEvidenceDrawer } from '../components/ai-insights/AiEvidenceDrawer';
import { DecisionImpactTrackerPanel } from '../components/ai-insights/DecisionImpactTrackerPanel';
import { ExecutiveIntelligenceBriefPanel } from '../components/ai-insights/ExecutiveIntelligenceBriefPanel';
import { HybridAiSynthesisBar } from '../components/ai-insights/HybridAiSynthesisBar';
import { OpportunityExplorerPanel } from '../components/ai-insights/OpportunityExplorerPanel';
import { RecommendationCentrePanel } from '../components/ai-insights/RecommendationCentrePanel';
import { RootCauseInvestigationPanel } from '../components/ai-insights/RootCauseInvestigationPanel';
import { ScenarioSensitivityLabPanel } from '../components/ai-insights/ScenarioSensitivityLabPanel';
import { FilterBar, type FilterDimensionConfig } from '../components/ui/FilterBar';
import { PageHeader } from '../components/ui/PageHeader';
import { useRouter } from '../context/RouterContext';
import { useWorkspace } from '../context/WorkspaceContext';
import type { SalesChannel } from '../data';
import type { ModuleId } from '../types/platform';

type AiTabId =
  | 'executive-brief'
  | 'root-cause'
  | 'recommendations'
  | 'opportunities'
  | 'scenario-lab'
  | 'decision-tracker';

const WORKSPACE_TABS: { id: AiTabId; label: string }[] = [
  { id: 'executive-brief', label: 'Executive Brief' },
  { id: 'root-cause', label: 'Root Cause Investigation' },
  { id: 'recommendations', label: 'Recommendation Centre' },
  { id: 'opportunities', label: 'Opportunity Explorer' },
  { id: 'scenario-lab', label: 'Scenario & Sensitivity Lab' },
  { id: 'decision-tracker', label: 'Decision & Impact Tracker' },
];

const CONNECTED_MODULES: { moduleId: ModuleId; label: string; note: string }[] = [
  {
    moduleId: 'executive-overview',
    label: 'Executive Overview',
    note: 'Contribution margin bridge & headline leakage',
  },
  {
    moduleId: 'return-intelligence',
    label: 'Return Intelligence',
    note: 'Customer return drivers isolated from COD RTO',
  },
  {
    moduleId: 'marketing-profitability',
    label: 'Marketing Profitability',
    note: 'Return-adjusted ROAS, UTM coverage & creatives',
  },
  {
    moduleId: 'product-content-audit',
    label: 'Product & Content Audit',
    note: 'Commuter 28L laptop specs & Myntra listing status',
  },
  {
    moduleId: 'customer-save-centre',
    label: 'Customer Save Centre',
    note: 'Pre-return friction queue & unlinked support tickets',
  },
  {
    moduleId: 'operations-reverse-logistics',
    label: 'Operations & Reverse Logistics',
    note: 'Reverse transit ageing, dock QC & blocked COGS',
  },
  {
    moduleId: 'settings-governance',
    label: 'Settings & Governance',
    note: 'FIN-ASSUMP registry & reconciliation rules',
  },
];

export function AiInsightsPage() {
  const {
    dateRange,
    investigationHandoff,
    setInvestigationHandoff,
    clearInvestigationHandoff,
  } = useWorkspace();
  const { navigateToModule } = useRouter();
  const analyticsRepo = useMemo(() => getAnalyticsRepository(), []);
  const filterOptions = useMemo(() => analyticsRepo.getFilterOptions(), [analyticsRepo]);
  const indexed = useMemo(() => analyticsRepo.getIndexedDataset(), [analyticsRepo]);
  const drilldown = useAnalyticsDrilldown();

  const [activeTab, setActiveTab] = useState<AiTabId>('executive-brief');
  const [searchQuery, setSearchQuery] = useState('');
  const [channelFilter, setChannelFilter] = useState<string>('all');
  const [highlightedRecId, setHighlightedRecId] = useState<string | null>(null);
  const [handoffBannerLabel, setHandoffBannerLabel] = useState<string | null>(null);
  const [selectedEvidenceRecord, setSelectedEvidenceRecord] = useState<EvidenceRecordRef | null>(
    null
  );

  // Local prototype interactive state (never mutates AnalyticsBundle or synthetic dataset)
  const [workflowMutations, setWorkflowMutations] = useState<
    Record<string, RecommendationWorkflowMutation>
  >({});
  const [scenarioInputs, setScenarioInputs] = useState<ScenarioInputMap>(DEFAULT_SCENARIO_INPUTS);
  const [decisions, setDecisions] = useState<DecisionRecord[] | null>(null);

  // Consume incoming cross-module handoffs while preserving global dateRange
  useEffect(() => {
    if (!investigationHandoff || investigationHandoff.targetModule !== 'ai-insights') {
      return;
    }
    if (
      investigationHandoff.channel &&
      filterOptions.channels.includes(investigationHandoff.channel as SalesChannel)
    ) {
      setChannelFilter(investigationHandoff.channel);
    }
    if (investigationHandoff.productName) {
      setSearchQuery(investigationHandoff.productName);
    }
    setHandoffBannerLabel(
      `Investigating from ${investigationHandoff.sourceLabel}: ${investigationHandoff.label}`
    );
    clearInvestigationHandoff();
  }, [investigationHandoff, filterOptions.channels, clearInvestigationHandoff]);

  const filters = useMemo<AnalyticsFilterState>(
    () => ({
      dateWindow: {
        startDate: dateRange.startDate,
        endDate: dateRange.endDate,
        label: dateRange.label,
      },
      channel: channelFilter as SalesChannel | 'all',
    }),
    [dateRange, channelFilter]
  );

  const bundle = useMemo(() => analyticsRepo.getAnalyticsBundle(filters), [analyticsRepo, filters]);
  const slice = useMemo(() => analyticsRepo.getFilteredSlice(filters), [analyticsRepo, filters]);

  const workspaceView = useMemo(
    () =>
      computeAiInsightsWorkspaceView({
        bundle,
        slice,
        indexed,
        workflowMutations,
        scenarioInputs,
        decisions: decisions ?? undefined,
      }),
    [bundle, slice, indexed, workflowMutations, scenarioInputs, decisions]
  );

  // Lazily hydrate mutable local decisions once from deterministic seed recommendations
  const activeDecisions = useMemo(
    () => decisions ?? workspaceView.decisionTracker.decisions,
    [decisions, workspaceView.decisionTracker.decisions]
  );

  const filterDimensions = useMemo<FilterDimensionConfig[]>(
    () => [
      {
        id: 'channel',
        label: 'Channel',
        options: [
          { value: 'all', label: 'All Channels' },
          ...filterOptions.channels.map((ch) => ({ value: ch, label: ch })),
        ],
      },
    ],
    [filterOptions.channels]
  );

  const handleNavigateHandoff = useCallback(
    (handoff: ModuleHandoffTarget) => {
      if (handoff.targetModule === 'ai-insights') {
        setActiveTab('recommendations');
        return;
      }
      setInvestigationHandoff({
        sourceModule: 'ai-insights',
        sourceLabel: 'AI Insights & Recommendations',
        targetModule: handoff.targetModule,
        label: handoff.context.label,
        channel: handoff.context.channel,
        platform: handoff.context.platform,
        campaignId: handoff.context.campaignId,
        creativeId: handoff.context.creativeId,
        productName: handoff.context.productName,
        colour: handoff.context.colour,
        reason: handoff.context.reason,
        returnId: handoff.context.returnId,
        ticketId: handoff.context.ticketId,
        createdAt: new Date().toISOString(),
      });
      navigateToModule(handoff.targetModule);
    },
    [setInvestigationHandoff, navigateToModule]
  );

  const handleUpdateWorkflow = useCallback(
    (
      recId: string,
      patch: {
        workflowStatus?: RecommendationWorkflowDecision;
        assignedOwner?: string;
        managementNote?: string;
        actionCompleted?: boolean;
      }
    ) => {
      setWorkflowMutations((prev) => {
        const existing = prev[recId];
        return {
          ...prev,
          [recId]: {
            workflowStatus: patch.workflowStatus ?? existing?.workflowStatus ?? 'Pending Review',
            assignedOwner: patch.assignedOwner ?? existing?.assignedOwner,
            managementNote:
              patch.managementNote !== undefined
                ? patch.managementNote
                : existing?.managementNote,
            actionCreated: existing?.actionCreated ?? false,
            actionCompleted:
              patch.actionCompleted !== undefined
                ? patch.actionCompleted
                : existing?.actionCompleted ?? false,
            updatedAt: '2026-11-26',
          },
        };
      });
    },
    []
  );

  const handleCreateDecisionAction = useCallback(
    (rec: RecommendationItem) => {
      setDecisions((prev) => {
        const baseList = prev ?? buildSeedDecisions(workspaceView.recommendations);
        if (baseList.some((d) => d.recommendationId === rec.id)) {
          return baseList;
        }
        const nextRec = createDecisionFromRecommendation(rec, baseList.length, {
          initialStatus: rec.workflowStatus === 'Accepted' ? 'Approved' : 'Proposed',
        });
        return [nextRec, ...baseList];
      });
      setWorkflowMutations((prev) => {
        const existing = prev[rec.id];
        return {
          ...prev,
          [rec.id]: {
            workflowStatus: existing?.workflowStatus === 'Pending Review' ? 'Accepted' : existing?.workflowStatus ?? 'Accepted',
            assignedOwner: existing?.assignedOwner ?? rec.assignedOwner,
            managementNote: existing?.managementNote ?? rec.managementNote,
            actionCreated: true,
            actionCompleted: existing?.actionCompleted ?? false,
            updatedAt: '2026-11-26',
          },
        };
      });
    },
    [workspaceView.recommendations]
  );

  const handleTransitionDecisionStatus = useCallback(
    (decisionId: string, nextStatus: DecisionStatus) => {
      setDecisions((prev) => {
        const list = prev ?? activeDecisions;
        return list.map((d) =>
          d.decisionId === decisionId ? transitionDecisionStatus(d, nextStatus) : d
        );
      });
    },
    [activeDecisions]
  );

  const handleRecordMeasuredOutcome = useCallback(
    (
      decisionId: string,
      params: {
        actualMeasuredOutcome: string;
        measuredOutcomeEvidenceNote: string;
        outcomeDirection: 'positive' | 'neutral-or-negative';
      }
    ) => {
      setDecisions((prev) => {
        const list = prev ?? activeDecisions;
        return list.map((d) =>
          d.decisionId === decisionId ? recordMeasuredOutcome(d, params) : d
        );
      });
    },
    [activeDecisions]
  );

  const handleChangeScenarioInput = useCallback(
    <K extends keyof ScenarioInputMap>(key: K, value: number) => {
      setScenarioInputs((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleJumpToRecommendation = useCallback((recId: string) => {
    setHighlightedRecId(recId);
    setActiveTab('recommendations');
  }, []);

  return (
    <div className="space-y-5">
      <PageHeader
        title="AI Insights & Recommendations Engine"
        description="Hybrid decision-intelligence workspace uniting Executive Overview, Return Intelligence, Marketing Profitability, Product & Content Audit, Customer Save Centre, Operations & Reverse Logistics, and Settings & Governance."
        metaItems={[
          '4-Layer Hybrid Decision Engine',
          `${workspaceView.executiveBrief.findings.length} Executive Findings`,
          `${workspaceView.recommendations.length} Scored Recommendations`,
          `${workspaceView.scenarioLab.scenarios.length} Sensitivity Scenarios`,
        ]}
      />

      <ModuleProvenanceBar
        datasetVersion={bundle.datasetVersion}
        seed={bundle.seedVersion}
        startDate={dateRange.startDate}
        endDate={dateRange.endDate}
        matchedOrders={bundle.commerce.totalOrders}
        comparison={bundle.comparisons}
      />

      {handoffBannerLabel && (
        <div className="rounded-lg border border-[#2DD4BF]/35 bg-[#111B2E] px-4 py-2.5 flex items-center justify-between gap-3 text-xs text-[#E2E8F0]">
          <div className="flex items-center gap-2 min-w-0">
            <Compass className="h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
            <span className="truncate">{handoffBannerLabel}</span>
          </div>
          <button
            type="button"
            onClick={() => setHandoffBannerLabel(null)}
            aria-label="Dismiss handoff banner"
            className="text-[#8DA0BC] hover:text-[#F1F5F9] cursor-pointer shrink-0"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {/* Hybrid Layer 1-4 AI Synthesis & Epistemic Governance Bar */}
      <HybridAiSynthesisBar
        brief={workspaceView.executiveBrief}
        recommendations={workspaceView.recommendations}
        deterministicFallback={workspaceView.deterministicFallbackSynthesis}
      />

      {/* Global Search & Channel Filter */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder="Search findings, recommendations, SKUs, owners, or categories…"
        dimensions={filterDimensions}
        values={{ channel: channelFilter }}
        onFilterChange={(id, val) => {
          if (id === 'channel') setChannelFilter(val);
        }}
        onReset={() => {
          setSearchQuery('');
          setChannelFilter('all');
          setHighlightedRecId(null);
        }}
      />

      {/* 6 Integrated Workspace Tabs (Single-Line, Zero Overflow) */}
      <div
        role="tablist"
        aria-label="AI Insights & Recommendations workspaces"
        className="flex flex-wrap items-center gap-1.5 border-b border-[#94B3DB]/16 pb-2.5"
      >
        {WORKSPACE_TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={`rounded border px-2.5 py-1.5 text-[11.5px] font-medium whitespace-nowrap shrink-0 cursor-pointer transition-colors ${
                active
                  ? 'border-[#2DD4BF]/65 bg-[#17243A] text-[#2DD4BF]'
                  : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:border-[#94B3DB]/35 hover:text-[#F1F5F9]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Active Workspace Tab Content */}
      <div>
        {activeTab === 'executive-brief' && (
          <ExecutiveIntelligenceBriefPanel
            brief={workspaceView.executiveBrief}
            searchQuery={searchQuery}
            onInspectRecord={setSelectedEvidenceRecord}
            onNavigateHandoff={handleNavigateHandoff}
            onJumpToRecommendation={handleJumpToRecommendation}
            onJumpToTracker={() => setActiveTab('decision-tracker')}
          />
        )}

        {activeTab === 'root-cause' && (
          <RootCauseInvestigationPanel
            cases={workspaceView.rootCauses}
            onInspectRecord={setSelectedEvidenceRecord}
            onNavigateHandoff={handleNavigateHandoff}
          />
        )}

        {activeTab === 'recommendations' && (
          <RecommendationCentrePanel
            recommendations={workspaceView.recommendations}
            highlightedRecId={highlightedRecId}
            searchQuery={searchQuery}
            onUpdateWorkflow={handleUpdateWorkflow}
            onCreateDecisionAction={handleCreateDecisionAction}
            onInspectRecord={setSelectedEvidenceRecord}
            onNavigateHandoff={handleNavigateHandoff}
          />
        )}

        {activeTab === 'opportunities' && (
          <OpportunityExplorerPanel
            opportunities={workspaceView.opportunities}
            onInspectRecord={setSelectedEvidenceRecord}
            onNavigateHandoff={handleNavigateHandoff}
          />
        )}

        {activeTab === 'scenario-lab' && (
          <ScenarioSensitivityLabPanel
            lab={workspaceView.scenarioLab}
            inputs={scenarioInputs}
            onChangeInput={handleChangeScenarioInput}
            onResetInputs={() => setScenarioInputs(DEFAULT_SCENARIO_INPUTS)}
            onNavigateHandoff={handleNavigateHandoff}
          />
        )}

        {activeTab === 'decision-tracker' && (
          <DecisionImpactTrackerPanel
            tracker={workspaceView.decisionTracker}
            onTransitionStatus={handleTransitionDecisionStatus}
            onRecordOutcome={handleRecordMeasuredOutcome}
            onNavigateHandoff={handleNavigateHandoff}
          />
        )}
      </div>

      {/* Connected Modules Directory — Preserves Global Date Window on Handoff */}
      <section className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono text-[11px] uppercase tracking-wider text-[#8DA0BC]">
            Connected Breltz Intelligence Workspaces (Date Window Preserved: {dateRange.startDate} →{' '}
            {dateRange.endDate})
          </div>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7">
          {CONNECTED_MODULES.map((mod) => (
            <button
              key={mod.moduleId}
              type="button"
              onClick={() =>
                handleNavigateHandoff({
                  targetModule: mod.moduleId,
                  label: mod.label,
                  description: mod.note,
                  context: { label: `Cross-Module Handoff: ${mod.label}` },
                })
              }
              className="rounded border border-[#94B3DB]/16 bg-[#17243A] p-2.5 text-left hover:border-[#2DD4BF]/50 hover:bg-[#1D2B42] transition-colors cursor-pointer flex flex-col justify-between gap-1.5"
            >
              <div className="flex items-center justify-between gap-1 text-xs font-medium text-[#F1F5F9]">
                <span className="truncate">{mod.label}</span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#2DD4BF] shrink-0" aria-hidden="true" />
              </div>
              <div className="text-[10.5px] text-[#8DA0BC] leading-snug">{mod.note}</div>
            </button>
          ))}
        </div>
      </section>

      {/* Slide-Over Evidence Record Inspector Drawer */}
      <AiEvidenceDrawer
        recordRef={selectedEvidenceRecord}
        indexed={indexed}
        reportingWindow={workspaceView.reportingWindow}
        onClose={() => setSelectedEvidenceRecord(null)}
        onSelectRecord={setSelectedEvidenceRecord}
        onNavigateHandoff={handleNavigateHandoff}
      />

      <AnalyticsDrilldownOverlay drilldown={drilldown} />
    </div>
  );
}
