import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const MODEL_NAME = 'gemini-4-hydrogen';

function getConfiguredApiKey(): string | null {
  const raw = process.env.GEMINI_API_KEY?.trim();
  if (!raw || raw === 'MY_GEMINI_API_KEY' || raw.length < 10) {
    return null;
  }
  return raw;
}

function createGeminiClient(apiKey: string) {
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface SynthesizeRequestBody {
  scope?: 'executive-brief' | 'root-cause' | 'recommendation';
  reportingWindow?: string;
  focusTitle?: string;
  evidenceSummary?: string;
  facts?: string[];
  hypotheses?: string[];
  limitations?: string[];
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '256kb' }));

  // Layer 2/3 status endpoint: discloses whether server-side Gemini is available without exposing any key.
  app.get('/api/ai/status', (_req, res) => {
    const configured = Boolean(getConfiguredApiKey());
    res.json({
      available: configured,
      mode: configured ? 'hybrid-gemini-server' : 'deterministic-only',
      model: configured ? MODEL_NAME : null,
      message: configured
        ? 'Server-side Gemini synthesis is available on demand; deterministic Layer 1 analytics remains the sole source of governed metrics.'
        : 'Live Gemini API service is not configured on the server. Deterministic analytics and evidence-grounded fallback insights are active.',
    });
  });

  // Layer 2/3 evidence-grounded synthesis endpoint.
  // Never fabricates metrics, never overwrites AnalyticsBundle, and returns 503 cleanly when unavailable.
  app.post('/api/ai/synthesize', async (req, res) => {
    const apiKey = getConfiguredApiKey();
    if (!apiKey) {
      res.status(503).json({
        ok: false,
        available: false,
        mode: 'deterministic-fallback',
        error:
          'Server-side Gemini synthesis is unavailable because no active GEMINI_API_KEY is configured in the server environment. Displaying deterministic evidence-grounded synthesis instead.',
      });
      return;
    }

    const body = (req.body ?? {}) as SynthesizeRequestBody;
    const ALLOWED_SCOPES = new Set(['executive-brief', 'root-cause', 'recommendation']);
    const scope =
      typeof body.scope === 'string' && ALLOWED_SCOPES.has(body.scope)
        ? body.scope
        : 'executive-brief';
    const reportingWindow = String(body.reportingWindow ?? '').slice(0, 80);
    const focusTitle = String(body.focusTitle ?? 'Executive Decision Brief').slice(0, 180);
    const evidenceSummary = String(body.evidenceSummary ?? '').slice(0, 2500);
    const facts = Array.isArray(body.facts)
      ? body.facts.slice(0, 12).map((f) => String(f).slice(0, 320))
      : [];
    const hypotheses = Array.isArray(body.hypotheses)
      ? body.hypotheses.slice(0, 8).map((h) => String(h).slice(0, 320))
      : [];
    const limitations = Array.isArray(body.limitations)
      ? body.limitations.slice(0, 8).map((l) => String(l).slice(0, 280))
      : [];

    if (!evidenceSummary && facts.length === 0) {
      res.status(400).json({
        ok: false,
        available: true,
        mode: 'deterministic-fallback',
        error: 'Structured deterministic evidence is required before running AI synthesis.',
      });
      return;
    }

    try {
      const ai = createGeminiClient(apiKey);
      const prompt = [
        `Scope: ${scope}`,
        `Reporting Window: ${reportingWindow}`,
        `Focus: ${focusTitle}`,
        `Deterministic Evidence Summary: ${evidenceSummary}`,
        facts.length > 0 ? `Observed Facts:\n- ${facts.join('\n- ')}` : '',
        hypotheses.length > 0 ? `Explicit Unverified Hypotheses:\n- ${hypotheses.join('\n- ')}` : '',
        limitations.length > 0 ? `Known Data Limitations:\n- ${limitations.join('\n- ')}` : '',
      ]
        .filter(Boolean)
        .join('\n\n');

      const GEMINI_TIMEOUT_MS = 15000;
      const response = await Promise.race([
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: prompt,
          config: {
            systemInstruction:
              'You are a strict executive decision intelligence analyst for Breltz Bags. ' +
              'Use ONLY the deterministic evidence supplied in the prompt. ' +
              'NEVER invent numbers, record IDs, or financial savings. ' +
              'NEVER convert correlation into causation or label an unverified hypothesis as proven fact. ' +
              'NEVER treat Missing UTM or Unresolved attribution as Organic. ' +
              'Keep every field concise, concrete, and executive-ready (2-3 sentences max per narrative field).',
            responseMimeType: 'application/json',
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                executiveSummary: {
                  type: Type.STRING,
                  description: 'Concise 2-3 sentence synthesis grounded strictly in the provided evidence.',
                },
                keyRiskHighlight: {
                  type: Type.STRING,
                  description: 'Most material operational or margin risk evident in the provided numbers.',
                },
                hypothesisCaution: {
                  type: Type.STRING,
                  description: 'Explicit reminder distinguishing observed correlation from unproven causation.',
                },
                recommendedManagementDecision: {
                  type: Type.STRING,
                  description: 'Single concrete human-approved decision or validation experiment to run next.',
                },
              },
              required: [
                'executiveSummary',
                'keyRiskHighlight',
                'hypothesisCaution',
                'recommendedManagementDecision',
              ],
            },
          },
        }),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error('GEMINI_REQUEST_TIMEOUT')), GEMINI_TIMEOUT_MS)
        ),
      ]);

      const rawText = (response.text ?? '').trim();
      const parsed = JSON.parse(rawText) as Partial<{
        executiveSummary: string;
        keyRiskHighlight: string;
        hypothesisCaution: string;
        recommendedManagementDecision: string;
      }>;

      if (
        typeof parsed.executiveSummary !== 'string' ||
        typeof parsed.keyRiskHighlight !== 'string' ||
        typeof parsed.hypothesisCaution !== 'string' ||
        typeof parsed.recommendedManagementDecision !== 'string'
      ) {
        throw new Error('GEMINI_INVALID_SCHEMA');
      }

      res.json({
        ok: true,
        available: true,
        mode: 'gemini-server',
        model: MODEL_NAME,
        generatedAt: new Date().toISOString(),
        label: 'AI-Generated Synthesis (Gemini · Strictly Grounded in Deterministic Evidence)',
        synthesis: parsed,
      });
    } catch (error) {
      const isTimeout = error instanceof Error && error.message === 'GEMINI_REQUEST_TIMEOUT';
      console.error('[Breltz AI Synthesize] Falling back to deterministic synthesis:', error);
      res.status(503).json({
        ok: false,
        available: false,
        mode: 'deterministic-fallback',
        error: isTimeout
          ? 'Gemini synthesis timed out after 15 seconds. Deterministic evidence-grounded synthesis remains active.'
          : 'Live Gemini synthesis could not complete. Deterministic evidence-grounded synthesis remains active.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR !== 'true',
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Breltz Intelligence server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Breltz Intelligence server:', err);
  process.exit(1);
});
