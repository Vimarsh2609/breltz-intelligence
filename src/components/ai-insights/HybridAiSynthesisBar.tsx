import React, { useEffect, useState } from 'react';
import { RefreshCw, ShieldCheck, Sparkles, AlertTriangle } from 'lucide-react';
import type {
  ExecutiveIntelligenceBriefView,
  RecommendationItem,
  StructuredAiSynthesis,
} from '../../analytics';

interface AiStatusResponse {
  available: boolean;
  mode: 'hybrid-gemini-server' | 'deterministic-only';
  model: string | null;
  message: string;
}

interface HybridAiSynthesisBarProps {
  brief: ExecutiveIntelligenceBriefView;
  recommendations: RecommendationItem[];
  deterministicFallback: StructuredAiSynthesis;
}

export function HybridAiSynthesisBar({
  brief,
  recommendations,
  deterministicFallback,
}: HybridAiSynthesisBarProps) {
  const [status, setStatus] = useState<AiStatusResponse | null>(null);
  const [liveSynthesis, setLiveSynthesis] = useState<StructuredAiSynthesis | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [statusNotice, setStatusNotice] = useState<string | null>(null);
  const [expanded, setExpanded] = useState(true);

  // Reset live synthesis when reporting window changes so synthesis never goes stale
  useEffect(() => {
    setLiveSynthesis(null);
    setStatusNotice(null);
  }, [brief.reportingWindow]);

  useEffect(() => {
    let active = true;
    const staticFallbackStatus: AiStatusResponse = {
      available: false,
      mode: 'deterministic-only',
      model: null,
      message:
        'Static deployment mode active (no live AI backend connected). Deterministic Layer 1 analytics and evidence-grounded fallback synthesis are active.',
    };

    fetch('/api/ai/status', { headers: { Accept: 'application/json' } })
      .then(async (res) => {
        const contentType = res.headers.get('content-type') ?? '';
        if (!res.ok || !contentType.includes('application/json')) {
          return staticFallbackStatus;
        }
        const parsed = (await res.json()) as Partial<AiStatusResponse> | null;
        if (!parsed || typeof parsed.available !== 'boolean') {
          return staticFallbackStatus;
        }
        return parsed as AiStatusResponse;
      })
      .then((data) => {
        if (active) {
          setStatus(data);
        }
      })
      .catch(() => {
        if (active) {
          setStatus(staticFallbackStatus);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  const handleRunSynthesis = async () => {
    if (status && !status.available) {
      setLiveSynthesis(null);
      setStatusNotice(
        status.message ||
          'Live Gemini synthesis is unavailable in static deployment mode. Displaying deterministic evidence-grounded fallback synthesis.'
      );
      return;
    }

    setIsGenerating(true);
    setStatusNotice(null);
    try {
      const payload = {
        scope: 'executive-brief' as const,
        reportingWindow: brief.reportingWindow,
        focusTitle: `Breltz Executive Brief (${brief.reportingWindow})`,
        evidenceSummary: deterministicFallback.executiveSummary,
        facts: brief.findings.slice(0, 8).map(
          (f) => `${f.id} [${f.evidenceClassification}]: ${f.title} (${f.metricName}: ${f.metricValue})`
        ),
        hypotheses: [
          'Commuter 28L 16-inch creative copy and laptop-fit returns show strong co-occurrence (Unverified Hypothesis requiring creative holdout test).',
          'Dusty Rose & Sage Green colour returns may reflect lighting/photo expectations; manufacturing quality is NOT proven without dye-lot evidence.',
          'Proactive customer support save workflows require a randomized holdout before claiming causal return prevention.',
        ],
        limitations: [
          'Missing UTM and Unresolved attribution are strictly separated from Organic traffic.',
          'COD RTO is strictly excluded from Customer-Initiated Return rates.',
          'All numbers derive from synthetic dataset v2.1.0 (seed BRELTZ-SYNTH-2026-V1).',
        ],
      };

      const res = await fetch('/api/ai/synthesize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(payload),
      });
      const contentType = res.headers.get('content-type') ?? '';
      if (!contentType.includes('application/json')) {
        setLiveSynthesis(null);
        setStatus({
          available: false,
          mode: 'deterministic-only',
          model: null,
          message:
            'Static deployment mode active (no live AI backend connected). Deterministic Layer 1 analytics and evidence-grounded fallback synthesis are active.',
        });
        setStatusNotice(
          'Live Gemini synthesis is unavailable in static deployment mode. Displaying deterministic evidence-grounded fallback synthesis.'
        );
        return;
      }

      const data = await res.json();

      if (!res.ok || !data.ok || !data.synthesis) {
        setLiveSynthesis(null);
        setStatusNotice(
          data?.error ??
            'Live Gemini synthesis is unavailable. Displaying deterministic evidence-grounded fallback synthesis.'
        );
        return;
      }

      setLiveSynthesis({
        mode: 'gemini-server',
        model: data.model ?? 'gemini-4-hydrogen',
        label:
          data.label ??
          'AI-Generated Synthesis (Gemini · Strictly Grounded in Deterministic Evidence)',
        generatedAt: data.generatedAt ?? brief.reportingWindow,
        executiveSummary: data.synthesis.executiveSummary,
        keyRiskHighlight: data.synthesis.keyRiskHighlight,
        hypothesisCaution: data.synthesis.hypothesisCaution,
        recommendedManagementDecision: data.synthesis.recommendedManagementDecision,
      });
      setStatusNotice(null);
      setExpanded(true);
    } catch {
      setLiveSynthesis(null);
      setStatusNotice(
        'Live AI synthesis backend is not reachable. Deterministic evidence-grounded fallback synthesis remains active.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const activeSynthesis = liveSynthesis ?? deterministicFallback;
  const isAiOutput = activeSynthesis.mode === 'gemini-server';

  return (
    <section className="rounded-lg border border-[#94B3DB]/18 bg-[#111B2E] p-4 space-y-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px]">
            <span className={isAiOutput ? 'text-[#A599FF] font-semibold' : 'text-[#2DD4BF] font-semibold'}>
              {isAiOutput ? 'AI-Generated Synthesis (Server Gemini)' : 'Deterministic Fallback Synthesis'}
            </span>
            <span className="text-[#4B5F7E]">·</span>
            <span className="text-[#CBD5E1]">4-Layer Hybrid Intelligence</span>
            <span className="text-[#4B5F7E]">·</span>
            <span className="text-[#8DA0BC]">
              {status === null
                ? 'Checking server capability'
                : status.available
                  ? `Server Gemini Ready (${status.model})`
                  : 'Live AI Unavailable · Deterministic Layer Active'}
            </span>
            <span className="text-[#4B5F7E]">·</span>
            <span className="text-[#8DA0BC]">Human-Approved Governance Only</span>
          </div>
          <p className="mt-1 text-xs text-[#8DA0BC]">
            Layer 1 deterministic analytics (AnalyticsBundle & Steps 4–7) is the sole source of truth.
            Optional server-side synthesis never alters metrics, never invents records, and never executes autonomous external actions.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleRunSynthesis}
            disabled={isGenerating || brief.isEmptyWindow}
            className="inline-flex items-center gap-1.5 rounded border border-[#7C6CF2]/45 bg-[#17243A] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] hover:border-[#A599FF] hover:bg-[#1D2B42] disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {isGenerating ? (
              <RefreshCw className="h-3.5 w-3.5 animate-spin text-[#A599FF]" aria-hidden="true" />
            ) : (
              <Sparkles className="h-3.5 w-3.5 text-[#A599FF]" aria-hidden="true" />
            )}
            <span>
              {isGenerating
                ? 'Synthesising Evidence…'
                : isAiOutput
                  ? 'Refresh Gemini Synthesis'
                  : 'Run On-Demand Gemini Synthesis'}
            </span>
          </button>

          {isAiOutput && (
            <button
              type="button"
              onClick={() => setLiveSynthesis(null)}
              className="rounded border border-[#94B3DB]/20 bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#A8B6CC] hover:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Revert to Deterministic
            </button>
          )}

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="rounded border border-[#94B3DB]/20 bg-[#0B1220] px-2.5 py-1.5 text-xs text-[#A8B6CC] hover:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {expanded ? 'Hide Brief' : 'Show Brief'}
          </button>
        </div>
      </div>

      {statusNotice && (
        <div className="rounded border border-[#F5B942]/30 bg-[#17243A] px-3 py-2 flex items-start gap-2 text-xs text-[#F5B942]">
          <AlertTriangle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
          <span>{statusNotice}</span>
        </div>
      )}

      {expanded && (
        <div className="grid grid-cols-1 gap-3 border-t border-[#94B3DB]/14 pt-3 lg:grid-cols-2 text-xs">
          <div className="rounded border border-[#94B3DB]/14 bg-[#17243A] p-3 space-y-1.5">
            <div className="flex items-center justify-between gap-2 font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
              <span>Executive Narrative Synthesis</span>
              <span className={isAiOutput ? 'text-[#A599FF]' : 'text-[#2DD4BF]'}>
                {isAiOutput ? `Gemini · ${activeSynthesis.model}` : 'Deterministic Fallback'}
              </span>
            </div>
            <p className="text-[#CBD5E1] leading-relaxed">{activeSynthesis.executiveSummary}</p>
            <p className="text-[#94A3B8] leading-relaxed">{activeSynthesis.keyRiskHighlight}</p>
          </div>

          <div className="rounded border border-[#94B3DB]/14 bg-[#17243A] p-3 space-y-1.5">
            <div className="flex items-center gap-1.5 font-mono text-[10.5px] uppercase tracking-wider text-[#8DA0BC]">
              <ShieldCheck className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
              <span>Epistemic Guardrail & Priority Decision</span>
            </div>
            <p className="text-[#F5B942] leading-relaxed">{activeSynthesis.hypothesisCaution}</p>
            <p className="text-[#E2E8F0] leading-relaxed">
              <span className="text-[#8DA0BC]">Next Human Decision: </span>
              {activeSynthesis.recommendedManagementDecision}
            </p>
            <div className="pt-1 font-mono text-[10.5px] text-[#7E92AF]">
              Grounded in {brief.findings.length} executive findings · {recommendations.length}{' '}
              scored recommendations · Window {brief.reportingWindow}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
