# BRELTZ INTELLIGENCE — Deployment & Operations Guide

## 1. Runtime Architecture

Breltz Intelligence is a full-stack TypeScript web application built on **React 19 + Vite 8 + Tailwind CSS v4** (client SPA) served by an **Express 4** server (`server.ts`) on **Node.js 22+**.

- **Development mode (`npm run dev`)**: Runs `tsx server.ts`, mounting Vite middleware in-process on `http://0.0.0.0:3000` alongside the server-side AI synthesis routes (`/api/ai/status` and `/api/ai/synthesize`).
- **Production build (`npm run build`)**: Compiles the React SPA into static assets in `dist/` (`dist/index.html`, `dist/assets/index-*.js`, `dist/assets/index-*.css`).
- **Production runtime (`npm start`)**: Runs `node server.ts` with `NODE_ENV=production`, serving pre-built static assets from `dist/`, SPA fallback routing for all 9 application paths, and server-side Gemini proxy routes without exposing any API key to the browser.

> **Verified Runtime Baseline**: Tested on Node.js `v22.23.5` (native TypeScript execution supported by `node server.ts`). Verified production build output: `dist/index.html` (`1.5 KB`), `dist/assets/index-*.js` (`4.0 MB`), `dist/assets/index-*.css` (`96 KB`).

---

## 2. Environment Variables

Configure environment variables via `.env` (local) or your hosting provider's secret manager (AI Studio Secrets / Cloud Run). Never commit real secrets to source control. See `.env.example`:

| Variable | Required? | Default | Purpose |
| --- | --- | --- | --- |
| `GEMINI_API_KEY` | Optional | *(unset)* | Server-side API key for optional Gemini narrative synthesis (`POST /api/ai/synthesize`). If omitted, the application runs cleanly in **deterministic-only mode** with evidence-grounded fallback synthesis (`GET /api/ai/status` returns `{"available":false,"mode":"deterministic-only"}`). |
| `PORT` | Optional | `3000` | HTTP port bound by `server.ts` (`0.0.0.0:${PORT}`). |
| `NODE_ENV` | Optional | `development` | Set to `production` when running `npm start` so Express serves static assets from `dist/` instead of mounting Vite dev middleware. |
| `APP_URL` | Optional | *(unset)* | Canonical public origin URL where the application is hosted (metadata/reference only). |

---

## 3. Local Development & Verification Commands

```bash
# 1. Install dependencies
npm install

# 2. Run the full 13-suite automated test suite (131 tests)
npm test

# 3. TypeScript type-check (strict, zero errors)
npm run lint

# 4. Run local development server on http://localhost:3000
npm run dev
```

---

## 4. Production Build & Start Procedure

```bash
# 1. Build optimized production frontend into dist/
npm run build

# 2. Start production Express server serving dist/ + /api/ai/*
NODE_ENV=production PORT=3000 npm start
```

### Health & Smoke Checks

After starting the server, verify:

1. **API status endpoint**:
   ```bash
   curl -s http://localhost:3000/api/ai/status
   ```
   - With `GEMINI_API_KEY` configured: HTTP `200`, `{"available":true,"mode":"hybrid-gemini-server",...}`
   - Without `GEMINI_API_KEY`: HTTP `200`, `{"available":false,"mode":"deterministic-only",...}`

2. **SPA route resolution**:
   ```bash
   curl -I http://localhost:3000/executive-overview
   ```
   - Returns HTTP `200` (`text/html`) for all 9 module routes (`/executive-overview`, `/return-intelligence`, `/marketing-profitability`, `/product-content-audit`, `/customer-save-centre`, `/ai-insights`, `/operations-reverse-logistics`, `/data-integrations`, `/settings-governance`).

---

## 5. Free Static Deployment (Netlify Drop — Zero Billing Required)

Breltz Intelligence runs **100% client-side** on any static host using its deterministic synthetic dataset (`BRELTZ-SYNTH-2026-V1`, `v2.1.0`), `localStorage` workflow persistence, and Layer 1 deterministic AI insights/fallback synthesis—**no Node.js backend, no API keys, and no paid Google Cloud billing required**.

### Generated Static Deployment Bundle (`dist/`)
Running `npm run build` outputs a self-contained static site into `dist/`:
- `dist/index.html` — Application entry point
- `dist/assets/` — Compiled JS and CSS bundles
- `dist/_redirects` — Netlify SPA fallback rule (`/* /index.html 200`) ensuring direct URL access and browser refresh work on all 9 routes
- `dist/_headers` — Static security headers (`X-Content-Type-Options`, `Referrer-Policy`, `X-Frame-Options`)

*(Repository root also includes `netlify.toml` if you prefer Git-connected Netlify or Netlify CLI deployment.)*

### Step-by-Step Instructions for Netlify Drop
1. Build the static bundle locally (if not already built):
   ```bash
   npm install && npm run build
   ```
2. Open **[https://app.netlify.com/drop](https://app.netlify.com/drop)** in your browser (free Netlify account; no credit card required).
3. Drag and drop the entire **`dist/`** folder directly onto the Netlify Drop zone.
4. Wait ~10–20 seconds for Netlify to publish and generate your free public HTTPS link (e.g., `https://<site-name>.netlify.app`).
5. Optional: Click **Site configuration → Change site name** to give it a clean URL (e.g., `breltz-intelligence.netlify.app`).
6. Verify direct navigation and browser refresh on `/executive-overview`, `/return-intelligence`, `/ai-insights`, and `/settings-governance`. In static mode, **AI Insights & Recommendations** automatically detects that no backend is attached and runs cleanly in **Deterministic Fallback Synthesis** mode with zero errors.

---

## 6. Optional Full-Stack / Cloud Deployment (With Server-Side Gemini)

### Option A — Publish via Google AI Studio
1. Ensure `npm run lint`, `npm test`, and `npm run build` pass cleanly.
2. In AI Studio **Settings → Secrets**, optionally configure `GEMINI_API_KEY` if you want on-demand Gemini narrative synthesis enabled in the shared preview. (Leaving it unset is fully supported and activates deterministic fallback mode.)
3. Click **Share / Deploy** in the AI Studio workspace to publish the built container to the shared preview URL.
   - Workspace Development Preview URL: `https://ais-dev-yhew66jucmzchsloegu2wp-906655059391.asia-east1.run.app`
   - Workspace Shared Preview URL (requires explicit publish action in AI Studio UI): `https://ais-pre-yhew66jucmzchsloegu2wp-906655059391.asia-east1.run.app`

### Option B — Standalone Cloud Run / Container Deployment
- **Runtime**: Node.js `22+`
- **Build command**: `npm ci && npm run build`
- **Start command**: `NODE_ENV=production npm start`
- **Container port**: `3000` (or bind to Cloud Run's injected `$PORT`, already honored by `server.ts`)
- **Secrets**: Mount `GEMINI_API_KEY` via Cloud Run Secret Manager (optional).

---

## 6. Prototype Boundaries & Production Transition Notes

Before deploying Breltz Intelligence as a live multi-user production platform for Breltz's team, note these intentional prototype boundaries:

1. **Deterministic Synthetic Baseline**: All 9 modules compute over the deterministic synthetic dataset `BRELTZ-SYNTH-2026-V1` (`v2.1.0`, 13 tables, 28,108 records, `2025-12-01` → `2026-11-26`). Live production connectors (Shopify, Meta Ads, Google Ads, Amazon Seller Central, Myntra, Unicommerce, Shiprocket, Freshdesk) are **simulated** in this prototype.
2. **Browser-Local State Persistence**: Interactive workflow mutations (Customer Save Centre notes, Operations status/QC overrides, AI Insights decision tracker, Data Integrations staging overlay, Enterprise Governance RBAC/sign-off/thresholds/audit trail) persist in browser `localStorage` per browser profile—not a shared multi-user database.
3. **Simulated In-Browser RBAC**: Role switching and permission enforcement operate client-side for demonstration and governance workflow testing. Production deployment requires SSO / OAuth authentication and server-side RBAC middleware backed by an identity provider.
4. **Financial Assumptions**: Contribution margin and marketing spend alignment rely on documented synthetic financial assumptions (`FIN-ASSUMP-01` through `FIN-ASSUMP-07`) that require CFO / Finance sign-off and live ERP/marketplace commission fee ingestion before board-level financial reporting.
