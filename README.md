# BRELTZ INTELLIGENCE

**Unified Returns Intelligence & Growth Optimisation Platform** — an enterprise SaaS prototype designed for **Breltz** (₹38 Cr urban carry & travel accessories D2C brand selling across Website, Amazon, Myntra, and Corporate/Pop-Up).

Breltz Intelligence connects commerce orders, customer-initiated returns, courier COD RTOs, paid marketing attribution, PDP/creative specification audits, customer support save workflows, reverse logistics & QC inventory recovery, AI insights/recommendations, data integration staging, and enterprise governance inside a single deterministic analytical workspace.

---

## Core Architecture & Design Principles

- **Single Deterministic Analytics Engine**: Every module reads from one shared `AnalyticsBundle` and `FilteredAnalyticsSlice` computed over an immutable relational synthetic dataset (`BRELTZ-SYNTH-2026-V1`, `v2.1.0`, **13 tables**, **28,108 records**, covering `2025-12-01` → `2026-11-26`).
- **Strict Analytical Invariants**:
  - **Customer-Initiated Returns ≠ Courier COD RTO** (distinct numerators, denominators, refund treatment, and cost streams).
  - **Attribution Transparency**: `Missing UTM` and `Unresolved` orders are never silently folded into `Organic`.
  - **Unlinked Support Preservation**: Freshdesk tickets missing an `orderId` retain `orderId = null` rather than fabricating order joins.
  - **QC Grade A Discipline**: Uninspected returns are excluded from QC grade denominators (`DEF-02`), and Grade A stock is never auto-restocked without physical warehouse verification.
- **19 Automated Cross-Module Reconciliation Checks**: Continuously executed across all reporting windows (`16 Passed, 3 Intentional Synthetic Warnings, 0 Failed`).
- **Two-Layer AI Architecture**:
  - **Layer 1 (Deterministic)**: Generates all governed metrics, 10-topic executive brief, 6-tier evidence classifications, scenario simulations, and ranked recommendations.
  - **Layer 2 (Optional Server-Side Gemini)**: On-demand narrative synthesis via `POST /api/ai/synthesize` grounded strictly in Layer 1 payloads, with graceful deterministic fallback when `GEMINI_API_KEY` is unconfigured.

---

## Application Modules (9 Routes)

| Route | Module | Primary Stakeholder | Key Capabilities |
| --- | --- | --- | --- |
| `/executive-overview` | **Executive Overview** | CEO (Aditya) | Retained Revenue (`₹66.40 L` in 90D), Customer Return vs. COD RTO trajectory, Contribution Margin Bridge (`30.8%`), Return Cost Leakage (`₹10.85 L`), Reconciliation status |
| `/return-intelligence` | **Return Intelligence** | CEO & Ops | Order/unit/line-item grain reconciliation, Reason Explorer, multi-variant overlap reconciliation, Return Ledger, 5-factor Action Prioritisation |
| `/marketing-profitability` | **Marketing Profitability** | Growth & Marketing (Sneha) | Gross vs. Return-Adjusted ROAS (`2.18×`), `86.1%` attribution coverage, campaign/creative/creator return audit, spend sensitivity |
| `/product-content-audit` | **Product & Content Audit** | Growth & Product | Cross-channel PDP & creative spec matrix exposing Commuter 28L's **16-inch claim vs. 15.6-inch official spec** mismatch and outdated Myntra listings |
| `/customer-save-centre` | **Customer Save Centre** | Customer Experience (Pooja) | 264 active cases (90D), 5-factor explainable risk scoring, 37 unlinked tickets preserved, simulated intervention drafts, non-causal Save Outcomes tracking |
| `/ai-insights` | **AI Insights & Recommendations** | Cross-Functional Leadership | 10-topic brief, 6-tier provenance badges, interactive Scenario Simulator, persistent Decision Tracker, optional server-side Gemini synthesis |
| `/operations-reverse-logistics` | **Operations & Reverse Logistics** | Operations (Farhan) | Reverse lifecycle tracker, courier COD RTO comparison, QC Grade A yield (`66.5%`), dual-scope Blocked COGS (`₹1.09 L` total / `₹1.01 L` pre-QC), inventory recovery |
| `/data-integrations` | **Data & Integrations** | Data Administrator | 9 simulated source connectors, hardened CSV/XLSX import studio (14 canonical entities), isolated Staging Overlay, data-quality rules, 8-hop metric lineage |
| `/settings-governance` | **Settings & Governance** | CEO & Data Admin | Governance Health Index (`77/100`), 19 reconciliation checks, 7 sign-off-tracked Financial Assumptions (`FIN-ASSUMP-01`–`07`) + Sensitivity Lab, synchronized Step 9 ↔ Step 10 RBAC, formula-safe CSV/JSON exports |

---

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, Motion, SheetJS (`xlsx`)
- **Backend**: Express 4 (`server.ts`) on Node.js 22+, `@google/genai` (optional server-side synthesis)
- **Testing**: Node built-in test runner (`node:test`) executed via `tsx --test` — **13 test suites, 131 tests**

---

## Quick Start

```bash
# Install dependencies
npm install

# Run development server (http://localhost:3000)
npm run dev

# Run full canonical test suite (13 suites, 131 tests)
npm test

# Type-check (strict TypeScript)
npm run lint

# Build production bundle
npm run build

# Start production server (serves dist/ + /api/ai/*)
NODE_ENV=production npm start
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for environment variables (`GEMINI_API_KEY`, `PORT`, `NODE_ENV`, `APP_URL`) and cloud deployment steps.

---

## Submission Documentation

- [SUBMISSION_ONE_PAGER.md](./SUBMISSION_ONE_PAGER.md) — Executive one-page assignment response grounded in Breltz discovery-call facts
- [EVALUATOR_DEMO_GUIDE.md](./EVALUATOR_DEMO_GUIDE.md) — 5–7 minute guided walkthrough across all 7 evaluator stops
- [QA_FINAL_REPORT.md](./QA_FINAL_REPORT.md) — Complete Step 11 QA, defect remediation (`DEF-11-01`–`DEF-11-09`), security, responsiveness, and test verification report
- [DEPLOYMENT.md](./DEPLOYMENT.md) — Build, runtime, environment configuration, and deployment guide

---

## Known Prototype Boundaries

- **Synthetic Data**: Analytical metrics run on deterministic synthetic dataset `BRELTZ-SYNTH-2026-V1` calibrated to Breltz's discovery call, not live production credentials.
- **Simulated Connectors & RBAC**: External integrations (Shopify, Meta, Google, Amazon, Myntra, Unicommerce, Shiprocket, Freshdesk) and RBAC role switching are simulated in-browser.
- **Local Browser Persistence**: Workflow edits (Save Centre, Operations, AI Decisions, Staging Overlay, Enterprise Governance) persist in `localStorage` per browser profile.
- **Modelled Margin Assumptions**: Contribution margin relies on `FIN-ASSUMP-01`–`07` (excluding marketplace commissions, GST, and fixed overheads per `FIN-ASSUMP-07`) until Finance sign-off and live ERP ingestion.
