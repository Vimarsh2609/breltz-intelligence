import React, { useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, CheckCircle2, Clock, Scale, ShieldAlert } from 'lucide-react';
import type {
  CustomerSaveCentreView,
  OutcomeCohortBreakdownRow,
  OutcomeStateRow,
  ResolutionTimeByInterventionRow,
} from '../../analytics';
import { HorizontalComparisonChart } from '../charts/AnalyticsCharts';
import { ChartContainer } from '../ui/ChartContainer';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { KpiCard } from '../ui/KpiCard';

interface SaveOutcomesLearningPanelProps {
  view: CustomerSaveCentreView;
  onSelectCaseInWorkspace: (caseId: string) => void;
}

interface OutcomeStateTableRow extends Record<string, unknown> {
  state: OutcomeStateRow['state'];
  caseCount: number;
  shareFormatted: string;
  evidentialLabel: OutcomeStateRow['evidentialLabel'];
  description: string;
  firstSampleCaseId: string | null;
}

interface CohortTableRow extends Record<string, unknown> {
  key: string;
  label: string;
  totalCases: number;
  interventionsAccepted: number;
  issuesResolved: number;
  observedRetained: number;
  returnedAfterIntervention: number;
  unresolvedOrUnknown: number;
  acceptanceRateVal: number;
  acceptanceRateFormatted: string;
  resolutionRateVal: number;
  resolutionRateFormatted: string;
  observedReturnRateVal: number;
  observedReturnRateFormatted: string;
}

interface ResolutionTimeTableRow extends Record<string, unknown> {
  templateId: string;
  templateName: string;
  caseCount: number;
  avgFirstResponseFormatted: string;
  avgResolutionFormatted: string;
  acceptanceRateVal: number;
  acceptanceRateFormatted: string;
}

function mapCohortRows(rows: OutcomeCohortBreakdownRow[]): CohortTableRow[] {
  return rows.map((r) => ({
    key: r.key,
    label: r.label,
    totalCases: r.totalCases,
    interventionsAccepted: r.interventionsAccepted,
    issuesResolved: r.issuesResolved,
    observedRetained: r.observedRetained,
    returnedAfterIntervention: r.returnedAfterIntervention,
    unresolvedOrUnknown: r.unresolvedOrUnknown,
    acceptanceRateVal: r.acceptanceRate.value ?? -1,
    acceptanceRateFormatted: r.acceptanceRate.formatted,
    resolutionRateVal: r.resolutionRate.value ?? -1,
    resolutionRateFormatted: r.resolutionRate.formatted,
    observedReturnRateVal: r.observedReturnRate.value ?? -1,
    observedReturnRateFormatted: r.observedReturnRate.formatted,
  }));
}

export function SaveOutcomesLearningPanel({
  view,
  onSelectCaseInWorkspace,
}: SaveOutcomesLearningPanelProps) {
  const [cohortDimension, setCohortDimension] = useState<'issue' | 'product' | 'channel'>('issue');
  const { outcomes } = view;

  const outcomeStateRows = useMemo<OutcomeStateTableRow[]>(
    () =>
      outcomes.byOutcomeState.map((r) => ({
        state: r.state,
        caseCount: r.caseCount,
        shareFormatted: r.sharePct !== null ? `${r.sharePct.toFixed(1)}%` : 'N/A',
        evidentialLabel: r.evidentialLabel,
        description: r.description,
        firstSampleCaseId: r.sampleCaseIds[0] ?? null,
      })),
    [outcomes.byOutcomeState]
  );

  const outcomeStateColumns = useMemo<DataTableColumn<OutcomeStateTableRow>[]>(
    () => [
      {
        key: 'state',
        label: '10-State Outcome Classification',
        render: (v) => <span className="font-medium text-[#F1F5F9]">{String(v)}</span>,
      },
      {
        key: 'caseCount',
        label: 'Cases',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono tabular-nums">
            <span className="font-semibold text-[#F1F5F9]">{row.caseCount}</span>{' '}
            <span className="text-[11px] text-[#8DA0BC]">({row.shareFormatted})</span>
          </span>
        ),
      },
      {
        key: 'evidentialLabel',
        label: 'Evidential Classification',
        render: (v) => (
          <span
            className={`font-mono text-xs ${
              v === 'Observed Outcome'
                ? 'text-[#2DD4BF]'
                : v === 'Intervention-Associated Retention'
                  ? 'text-[#A5B4FC]'
                  : 'text-[#F5B942]'
            }`}
          >
            {String(v)}
          </span>
        ),
      },
      {
        key: 'description',
        label: 'Governance Definition',
        render: (v) => (
          <div className="max-w-lg whitespace-normal text-xs text-[#A8B6CC]">{String(v)}</div>
        ),
      },
    ],
    []
  );

  const cohortRows = useMemo<CohortTableRow[]>(() => {
    if (cohortDimension === 'issue') return mapCohortRows(outcomes.byIssueCategory);
    if (cohortDimension === 'product') return mapCohortRows(outcomes.byProduct);
    return mapCohortRows(outcomes.byChannel);
  }, [cohortDimension, outcomes]);

  const cohortColumns = useMemo<DataTableColumn<CohortTableRow>[]>(
    () => [
      {
        key: 'label',
        label:
          cohortDimension === 'issue'
            ? 'Issue Category'
            : cohortDimension === 'product'
              ? 'Product Line'
              : 'Sales Channel',
        render: (v) => <span className="font-medium text-[#F1F5F9]">{String(v)}</span>,
      },
      {
        key: 'totalCases',
        label: 'Cases',
        align: 'right',
        render: (v) => <span className="font-mono tabular-nums">{Number(v)}</span>,
      },
      {
        key: 'acceptanceRateVal',
        label: 'Acceptance Rate',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-[#2DD4BF]">{row.acceptanceRateFormatted}</span>
        ),
      },
      {
        key: 'resolutionRateVal',
        label: 'Resolution Rate',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-[#A5B4FC]">{row.resolutionRateFormatted}</span>
        ),
      },
      {
        key: 'observedRetained',
        label: 'Observed Retained',
        align: 'right',
        render: (v) => <span className="font-mono text-[#5EEAD4]">{Number(v)}</span>,
      },
      {
        key: 'returnedAfterIntervention',
        label: 'Returned',
        align: 'right',
        render: (v) => (
          <span className={Number(v) > 0 ? 'font-mono text-[#FCA5A5]' : 'font-mono text-[#7E92AF]'}>
            {Number(v)}
          </span>
        ),
      },
      {
        key: 'unresolvedOrUnknown',
        label: 'Unresolved / Unknown',
        align: 'right',
        render: (v) => <span className="font-mono text-[#F5B942]">{Number(v)}</span>,
      },
      {
        key: 'observedReturnRateVal',
        label: 'Observed Return Rate',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-[#E2E8F0]">{row.observedReturnRateFormatted}</span>
        ),
      },
    ],
    [cohortDimension]
  );

  const resolutionTimeRows = useMemo<ResolutionTimeTableRow[]>(
    () =>
      outcomes.resolutionTimeByTemplate.map((r: ResolutionTimeByInterventionRow) => ({
        templateId: r.templateId,
        templateName: r.templateName,
        caseCount: r.caseCount,
        avgFirstResponseFormatted:
          r.avgFirstResponseHoursEst !== null
            ? `${r.avgFirstResponseHoursEst.toFixed(1)}h (est)`
            : 'N/A',
        avgResolutionFormatted:
          r.avgResolutionHoursEst !== null
            ? `${r.avgResolutionHoursEst.toFixed(1)}h (est)`
            : 'N/A',
        acceptanceRateVal: r.acceptanceRate.value ?? -1,
        acceptanceRateFormatted: r.acceptanceRate.formatted,
      })),
    [outcomes.resolutionTimeByTemplate]
  );

  const resolutionTimeColumns = useMemo<DataTableColumn<ResolutionTimeTableRow>[]>(
    () => [
      {
        key: 'templateName',
        label: 'Intervention Template',
        render: (_v, row) => (
          <div>
            <div className="font-medium text-[#F1F5F9]">{row.templateName}</div>
            <div className="font-mono text-[10.5px] text-[#7E92AF]">{row.templateId}</div>
          </div>
        ),
      },
      {
        key: 'caseCount',
        label: 'Cases Assigned',
        align: 'right',
        render: (v) => <span className="font-mono font-semibold text-[#F1F5F9]">{Number(v)}</span>,
      },
      {
        key: 'avgFirstResponseFormatted',
        label: 'Est. First Response',
        align: 'right',
        render: (v) => <span className="font-mono text-[#CBD5E1]">{String(v)}</span>,
      },
      {
        key: 'avgResolutionFormatted',
        label: 'Est. Resolution Time',
        align: 'right',
        render: (v) => <span className="font-mono text-[#A5B4FC]">{String(v)}</span>,
      },
      {
        key: 'acceptanceRateVal',
        label: 'Acceptance Rate',
        align: 'right',
        render: (_v, row) => (
          <span className="font-mono text-[#2DD4BF]">{row.acceptanceRateFormatted}</span>
        ),
      },
    ],
    []
  );

  const nonZeroOutcomeStates = outcomes.byOutcomeState.filter((r) => r.caseCount > 0);

  return (
    <div className="space-y-6">
      {/* Non-Causality & Selection-Bias Governance Disclosure */}
      <div className="rounded-lg border border-[#F5B942]/35 bg-[#111B2E] p-4 flex items-start gap-3">
        <Scale className="h-5 w-5 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
        <div className="space-y-1 text-xs">
          <div className="font-semibold text-[#F1F5F9]">
            Methodological Guardrail: Observed Association Only — Selection Bias Disclosed
          </div>
          <p className="text-[#CBD5E1] leading-relaxed">{outcomes.selectionBiasDisclosure}</p>
        </div>
      </div>

      {/* 4 Headline Outcome Rate KPIs */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          state="ready"
          label="Intervention Acceptance Rate"
          value={outcomes.interventionAcceptanceRate.formatted}
          unitHint="Observed"
          comparisonHint={`${outcomes.interventionAcceptanceRate.numerator} / ${outcomes.interventionAcceptanceRate.denominator} attempted cases`}
          footnote="Excludes cases where no outreach was attempted"
          tone="teal"
          iconName="CheckCircle2"
        />
        <KpiCard
          state="ready"
          label="Issue-Resolution Rate"
          value={outcomes.issueResolutionRate.formatted}
          unitHint="Case Grain"
          comparisonHint={`${outcomes.issueResolutionRate.numerator} / ${outcomes.issueResolutionRate.denominator} support cases`}
          footnote="Resolved or Retained cases over all window cases"
          tone="indigo"
          iconName="Target"
        />
        <KpiCard
          state="ready"
          label="Return Rate: Intervention Cases"
          value={outcomes.interventionCohortReturnRate.formatted}
          unitHint="Delivered · Cust Return"
          comparisonHint={`${outcomes.interventionCohortReturnRate.numerator} / ${outcomes.interventionCohortReturnRate.denominator} delivered intervention orders`}
          footnote="COD RTO excluded; observed outcome, not causal lift"
          tone="amber"
          iconName="RotateCcw"
        />
        <KpiCard
          state="ready"
          label="Return Rate: Non-Intervention Cohort"
          value={outcomes.nonInterventionCohortReturnRate.formatted}
          unitHint="Comparison · Biased"
          comparisonHint={`${outcomes.nonInterventionCohortReturnRate.numerator} / ${outcomes.nonInterventionCohortReturnRate.denominator} delivered orders without intervention`}
          footnote="Selection bias present — non-randomized baseline cohort"
          tone="neutral"
          iconName="ShieldAlert"
        />
      </div>

      {/* Outcome State Distribution Chart + 10-State Ledger */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="xl:col-span-5">
          <ChartContainer
            state={nonZeroOutcomeStates.length > 0 ? 'ready' : 'empty'}
            title="Active Outcome State Distribution"
            subtitle="Separates attempted contact, customer responses, accepted assistance, observed retention, returns, and unresolved/unknown states."
            metaLabel={`${nonZeroOutcomeStates.length} populated / 10 states`}
          >
            <HorizontalComparisonChart
              items={nonZeroOutcomeStates.map((r) => ({
                id: r.state,
                label: r.state,
                sublabel: r.evidentialLabel,
                value: r.caseCount,
                formattedValue: `${r.caseCount}`,
                secondaryValue: r.sharePct !== null ? `${r.sharePct.toFixed(1)}%` : 'N/A',
                tone:
                  r.state === 'Customer Retained' || r.state === 'Issue Resolved'
                    ? 'teal'
                    : r.state === 'Customer Returned Product' ||
                        r.state === 'Customer Requested Return'
                      ? 'crimson'
                      : r.state === 'Case Unresolved' || r.state === 'Outcome Unknown'
                        ? 'amber'
                        : 'indigo',
              }))}
            />
          </ChartContainer>
        </div>

        <div className="xl:col-span-7">
          <DataTable
            state="ready"
            title="10-State Save Outcomes Ledger"
            description="Every tracked outcome state with evidential classification. Click any populated row to inspect a sample case in the Intervention Workspace."
            columns={outcomeStateColumns}
            rows={outcomeStateRows}
            rowKey={(row) => row.state}
            pageSize={10}
            onRowClick={(row) => {
              if (row.firstSampleCaseId) {
                onSelectCaseInWorkspace(row.firstSampleCaseId);
              }
            }}
          />
        </div>
      </div>

      {/* Outcome Breakdown by Issue Category / Product / Channel */}
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-[#CBD5E1]">
            <BarChart3 className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            <span className="font-semibold text-[#F1F5F9]">Outcome Cohort Breakdown:</span>
          </div>
          <div className="flex items-center gap-2" role="group" aria-label="Outcome breakdown slice">
            {(
              [
                { id: 'issue', label: 'By Issue Category' },
                { id: 'product', label: 'By Product Line' },
                { id: 'channel', label: 'By Sales Channel' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setCohortDimension(opt.id)}
                className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  cohortDimension === opt.id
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
            cohortDimension === 'issue'
              ? 'Intervention Outcomes by Customer Issue Category'
              : cohortDimension === 'product'
                ? 'Intervention Outcomes by Product Line'
                : 'Intervention Outcomes by Sales Channel'
          }
          description="Acceptance rate, issue-resolution rate, observed retention, and post-intervention customer return rate (COD RTO excluded)."
          columns={cohortColumns}
          rows={cohortRows}
          rowKey={(row) => row.key}
          pageSize={10}
        />
      </div>

      {/* Resolution Time by Intervention Template */}
      <DataTable
        state="ready"
        title="Estimated Response & Resolution Time by Intervention Template (A–G)"
        description="Estimated operational turnaround derived deterministically from ticket status and template complexity (labelled Est. because exact resolution timestamps are not in v2.1.0 schema)."
        columns={resolutionTimeColumns}
        rows={resolutionTimeRows}
        rowKey={(row) => row.templateId}
        pageSize={10}
        headerActions={
          <span className="inline-flex items-center gap-1.5 font-mono text-[11px] text-[#8DA0BC]">
            <Clock className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
            Estimated Turnaround
          </span>
        }
      />

      {/* No Fabricated ROI / Savings Disclosure */}
      <div className="rounded-md border border-[#94B3DB]/14 bg-[#111B2E] px-4 py-3 flex items-start gap-2.5 text-xs text-[#A8B6CC]">
        <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
        <span>
          <strong className="text-[#F1F5F9]">Financial Discipline:</strong> No fabricated CLV,
          &ldquo;rupees saved&rdquo;, or intervention ROI figure is displayed because avoided-return
          incrementality has not been measured via a randomized holdout experiment.
        </span>
      </div>
    </div>
  );
}
