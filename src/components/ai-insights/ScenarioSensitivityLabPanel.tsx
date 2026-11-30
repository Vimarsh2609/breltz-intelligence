import React from 'react';
import { AlertTriangle, ArrowUpRight, RotateCcw, SlidersHorizontal } from 'lucide-react';
import {
  DEFAULT_SCENARIO_INPUTS,
  formatInrCompact,
  type ModuleHandoffTarget,
  type ScenarioInputMap,
  type ScenarioLabView,
} from '../../analytics';

interface ScenarioSensitivityLabPanelProps {
  lab: ScenarioLabView;
  inputs: ScenarioInputMap;
  onChangeInput: <K extends keyof ScenarioInputMap>(key: K, value: number) => void;
  onResetInputs: () => void;
  onNavigateHandoff: (handoff: ModuleHandoffTarget) => void;
}

export function ScenarioSensitivityLabPanel({
  lab,
  inputs,
  onChangeInput,
  onResetInputs,
  onNavigateHandoff,
}: ScenarioSensitivityLabPanelProps) {
  const projectedContribution =
    lab.baselineContributionAfterMarketing + lab.combinedIllustrativeContributionDelta;

  return (
    <div className="space-y-5">
      {/* Mandatory Illustrative Synthetic Scenario Disclaimer */}
      <div className="rounded-lg border border-[#F5B942]/35 bg-[#111B2E] p-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-start gap-2.5 text-xs">
          <AlertTriangle className="h-4 w-4 text-[#F5B942] shrink-0 mt-0.5" aria-hidden="true" />
          <div className="space-y-1">
            <div className="font-mono text-[11px] font-semibold uppercase tracking-wider text-[#F5B942]">
              Illustrative Synthetic Scenarios Only — Not Realised Cash Savings
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">{lab.isIllustrativeDisclaimer}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={onResetInputs}
          className="inline-flex items-center gap-1.5 rounded border border-[#94B3DB]/25 bg-[#17243A] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] hover:border-[#2DD4BF]/60 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <RotateCcw className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
          <span>Reset Default Sliders</span>
        </button>
      </div>

      {/* Baseline vs Illustrative Delta Summary (Strictly Separating P&L vs Balance Sheet Liquidity) */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
            Baseline Contribution (Unmutated)
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#F1F5F9] tabular-nums">
            {formatInrCompact(lab.baselineContributionAfterMarketing)}
          </div>
          <div className="mt-1 text-[11px] text-[#8DA0BC] tabular-nums">
            Margin: {lab.baselineContributionPct !== null ? `${lab.baselineContributionPct.toFixed(1)}%` : 'N/A'} · Window {lab.reportingWindow}
          </div>
        </div>

        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
            Illustrative P&L Contribution Lift (A–D, F–G)
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#2DD4BF] tabular-nums">
            +{formatInrCompact(lab.combinedIllustrativeContributionDelta)}
          </div>
          <div className="mt-1 text-[11px] text-[#8DA0BC]">
            Kept-unit COGS deducted · Non-additive overlap caution applies
          </div>
        </div>

        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
            Simulated Contribution Reference
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#A599FF] tabular-nums">
            {formatInrCompact(projectedContribution)}
          </div>
          <div className="mt-1 text-[11px] text-[#8DA0BC]">
            Modelled directional envelope (AnalyticsBundle unmodified)
          </div>
        </div>

        <div className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4">
          <div className="font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
            Working Capital Liquidity Release (Scenario E)
          </div>
          <div className="mt-1 font-display text-2xl font-semibold text-[#F5B942] tabular-nums">
            {formatInrCompact(lab.combinedWorkingCapitalLiquidityRelease)}
          </div>
          <div className="mt-1 text-[11px] text-[#8DA0BC] tabular-nums">
            Balance-sheet memo only (of {formatInrCompact(lab.baselineBlockedInventoryCogs)} blocked) · ₹0 P&L double-count
          </div>
        </div>
      </div>

      {/* Overlap Warning */}
      <div className="rounded-lg border border-[#94B3DB]/16 bg-[#111B2E] px-4 py-2.5 text-xs text-[#CBD5E1]">
        <span className="font-mono text-[#F5B942]">Double-Counting & Overlap Guardrail: </span>
        {lab.overlapWarningNote}
      </div>

      {/* 7 Interactive Scenario Cards (A–G) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {lab.scenarios.map((sc) => {
          const controlKey = sc.control.key as keyof ScenarioInputMap;
          const currentVal = inputs[controlKey];
          const defaultVal = DEFAULT_SCENARIO_INPUTS[controlKey];
          const isModified = currentVal !== defaultVal;

          return (
            <article
              key={sc.id}
              className="rounded-lg border border-[#94B3DB]/16 bg-[#17243A] p-4 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
                  <div className="flex flex-wrap items-center gap-x-2">
                    <span className="text-[#2DD4BF] font-semibold">Scenario {sc.code}</span>
                    <span className="text-[#4B5F7E]">·</span>
                    <span className="text-[#93C5FD]">{sc.evidenceClassification}</span>
                    <span className="text-[#4B5F7E]">·</span>
                    <span className="text-[#8DA0BC]">Confidence: {sc.confidence}</span>
                  </div>
                  <span className="text-[#F5B942]">Illustrative Synthetic Scenario</span>
                </div>

                <h3 className="font-display text-[14.5px] font-semibold text-[#F1F5F9]">
                  {sc.title}
                </h3>

                {/* Slider Control */}
                <div className="rounded border border-[#94B3DB]/16 bg-[#111B2E] p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <label
                      htmlFor={`slider-${sc.id}`}
                      className="inline-flex items-center gap-1.5 font-medium text-[#E2E8F0]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5 text-[#A599FF]" aria-hidden="true" />
                      <span>{sc.control.label}</span>
                    </label>
                    <span className="font-mono text-sm font-semibold text-[#2DD4BF] tabular-nums shrink-0">
                      {currentVal}
                      {sc.control.unit}
                      {isModified && (
                        <span className="ml-1.5 text-[10px] text-[#8DA0BC]">
                          (default {defaultVal}
                          {sc.control.unit})
                        </span>
                      )}
                    </span>
                  </div>
                  <input
                    id={`slider-${sc.id}`}
                    type="range"
                    min={sc.control.min}
                    max={sc.control.max}
                    step={sc.control.step}
                    value={currentVal}
                    onChange={(e) => onChangeInput(controlKey, Number(e.target.value))}
                    className="w-full accent-[#2DD4BF] cursor-pointer"
                  />
                  <div className="flex items-center justify-between font-mono text-[10px] text-[#7E92AF] tabular-nums">
                    <span>
                      {sc.control.min}
                      {sc.control.unit}
                    </span>
                    <span className="text-[#8DA0BC] font-sans text-[11px]">
                      {sc.control.helperText}
                    </span>
                    <span>
                      {sc.control.max}
                      {sc.control.unit}
                    </span>
                  </div>
                </div>

                {/* Baseline -> Projected Metrics */}
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 text-xs">
                  <div className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-2.5">
                    <div className="text-[10px] text-[#8DA0BC]">{sc.baselineMetricLabel}</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#E2E8F0] tabular-nums">
                      {sc.baselineMetricValue}
                    </div>
                  </div>
                  <div className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-2.5">
                    <div className="text-[10px] text-[#8DA0BC]">Illustrative Projection</div>
                    <div className="mt-0.5 font-mono text-sm font-semibold text-[#2DD4BF] tabular-nums">
                      {sc.projectedMetricValue}
                    </div>
                  </div>
                  <div className="rounded border border-[#94B3DB]/12 bg-[#111B2E] p-2.5">
                    <div className="text-[10px] text-[#8DA0BC]">
                      {sc.code === 'E' ? 'Working Capital Memo' : 'Illustrative P&L Delta'}
                    </div>
                    <div
                      className={`mt-0.5 font-mono text-sm font-semibold tabular-nums ${
                        sc.code === 'E' ? 'text-[#F5B942]' : 'text-[#A599FF]'
                      }`}
                    >
                      {sc.code === 'E'
                        ? formatInrCompact(sc.modelledWorkingCapitalReleaseRupees)
                        : `+${formatInrCompact(sc.modelledContributionImpactRupees)}`}
                    </div>
                  </div>
                </div>

                {/* Guardrail, Limitations & Validation */}
                <div className="space-y-1.5 text-[11.5px] leading-relaxed">
                  <div className="text-[#CBD5E1]">
                    <span className="font-mono text-[#2DD4BF]">Delta: </span>
                    {sc.expectedMetricChangeLabel} · {sc.modelledFinancialImpactSummary}
                  </div>
                  <div className="text-[#8DA0BC]">
                    <span className="font-mono text-[#F5B942]">Zero Double-Counting: </span>
                    {sc.doubleCountingGuardrail}
                  </div>
                  <div className="text-[#8DA0BC]">
                    <span className="font-mono text-[#A599FF]">Validation Required: </span>
                    {sc.requiredValidation} · {sc.limitations}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#94B3DB]/12 pt-3">
                <div className="font-mono text-[10.5px] text-[#7E92AF]">
                  Governed Assumptions: {sc.governedAssumptionIds.join(' · ')}
                </div>
                <button
                  type="button"
                  onClick={() => onNavigateHandoff(sc.linkedModule)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-[#CBD5E1] hover:text-[#2DD4BF] whitespace-nowrap cursor-pointer"
                >
                  <span>{sc.linkedModule.label}</span>
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
