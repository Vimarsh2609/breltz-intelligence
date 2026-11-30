# BRELTZ INTELLIGENCE — Executive Submission One-Pager

**Client**: Breltz (Urban Carry & Travel Accessories D2C Brand — ₹38 Cr annual scale across Website, Amazon, Myntra, and Corporate/Pop-Up)
**Deliverable**: Breltz Intelligence — Unified Returns Intelligence & Growth Optimisation Prototype (Steps 1–10 Hardened)

---

### 1. Business Problem & Root-Cause Context (Grounded in Discovery Call)
Breltz is scaling rapidly across four channels (Shopify website, Amazon, Myntra, and corporate/pop-up) but faces eroding contribution margins from elevated **customer-initiated returns** and **COD Return-to-Origin (RTO)**—compounded by fragmented tooling across 9 disconnected systems (Shopify, Meta Ads, Google Ads, Amazon Seller Central, Myntra, Unicommerce, Shiprocket, Freshdesk, and operational QC spreadsheets). Discovery revealed four interlocking leaks:
- **Expectation vs. Spec Mismatch**: Ad creatives and outdated Myntra listings advertised Commuter 28L as fitting **"16-inch"** laptops against its official **"15.6-inch"** specification, while colour perception issues drove avoidable returns.
- **Blind Marketing Spend**: Gross ROAS looked healthy, masking return-heavy creatives and missing UTM attribution.
- **Locked Working Capital & Reverse Logistics Drag**: Reverse pickup costs **₹140–₹180/order**, reverse transit averages **8–10 days**, and **~75–80%** of returned Commuter units inspect as resellable **QC Grade A** (with ~4–5% transit damage), yet stock stays blocked in slow reverse cycles.
- **Unconnected Customer Support**: Freshdesk tickets frequently lack Order IDs and live outside return analytics, preventing proactive saves before refund initiation.

### 2. Strategic Options Evaluated & Trade-Offs
| Option | Strengths | Key Trade-Off / Risk |
| --- | --- | --- |
| **A. Point Fixes in Existing Tools** (Shopify apps + spreadsheets) | Lowest upfront engineering cost | Perpetuates siloed definitions; cannot reconcile Return-Adjusted ROAS, QC recovery, or cross-channel spec drift |
| **B. Heavy Enterprise ERP / Warehouse Migration First** | Single transactional backbone long-term | 9–18 month implementation, high disruption, delays immediate margin recovery on Commuter 28L & ad spend |
| **C. Unified Returns Intelligence & Decision Control Layer (Chosen)** | Fast time-to-value; sits cleanly above existing stack; enforces one governed metric layer across CEO, Growth, Ops, CX & Data Admin | Requires disciplined ingestion contracts and finance sign-off on modelled assumptions before full automation |

### 3. Chosen Solution & Architectural Design
We designed and built **Breltz Intelligence** (Option C): a modular, dark-navy enterprise SaaS decision workspace powered by a single deterministic analytics backbone (**`AnalyticsBundle` + `FilteredAnalyticsSlice`**) over an immutable relational baseline (**`BRELTZ-SYNTH-2026-V1`, v2.1.0, 13 tables, 28,108 records**). Every module consumes the exact same governed formulas—strictly separating **Customer-Initiated Returns** from **Courier COD RTO**, preserving **Missing UTM / Unresolved** orders outside Organic, keeping unlinked Freshdesk tickets with `orderId = null`, and enforcing **19 automated cross-module reconciliation checks** (`16 Passed, 3 Intentional Synthetic Warnings, 0 Failed`).

### 4. Prototype Capabilities Across All 9 Workspaces
1. **Executive Overview (CEO)**: Retained Revenue (`₹66.40 L` in 90D), Customer Return Rate (`18.5%`) vs. COD RTO (`15.0%`), Modelled Contribution Margin Bridge (`30.8%` / `₹20.48 L`), and Return Cost Leakage (`₹10.85 L`).
2. **Return Intelligence**: Order/unit/line-item grain reconciliation, Reason Explorer, multi-variant overlap accounting, Return Ledger, and explainable 5-factor Action Prioritisation.
3. **Marketing Profitability**: Gross vs. **Return-Adjusted ROAS (`2.18×`)**, `86.1%` attribution coverage tracking, creative/creator return audit, and spend sensitivity modelling.
4. **Product & Content Audit**: Cross-channel PDP & creative consistency matrix exposing the **16-inch vs. 15.6-inch** Commuter 28L mismatch and outdated Myntra listings.
5. **Customer Save Centre (CX)**: 264 active cases (90D), transparent 5-factor risk scoring, unlinked ticket preservation (`37` tickets), simulated outreach drafts, and non-causal Save Outcomes tracking.
6. **Operations & Reverse Logistics**: End-to-end reverse lifecycle tracker, courier RTO comparison, QC Grade A recovery (`66.5%` of completed QC; never auto-restocked), and dual-scope Blocked COGS visibility (`₹1.09 L` total / `₹1.01 L` pre-QC).
7. **AI Insights & Recommendations**: Two-layer architecture—**Layer 1** deterministic 10-topic brief + 6-tier evidence classification + Scenario Simulator + Decision Tracker; **Layer 2** optional server-side Gemini synthesis (`/api/ai/synthesize`) with graceful deterministic fallback.
8. **Data & Integrations**: 9 explicitly simulated connectors, real CSV/XLSX parser (hardened against prototype pollution & oversized files), auto-mapping across 14 canonical entities, isolated Staging Overlay, and 8-hop metric lineage.
9. **Enterprise Settings & Governance**: Governance Health Index (`77/100`), 19 integrity checks, 7 sign-off-tracked Financial Assumptions (`FIN-ASSUMP-01`–`07`) with live Contribution Sensitivity Lab, synchronized Step 9 ↔ Step 10 RBAC with anti-lockout guardrails, and formula-safe CSV/JSON audit exports.

### 5. Success Measures (KPIs for Live Rollout)
- **Commercial**: Reduce Commuter 28L customer return rate (`19.6%` synthetic baseline) and Laptop Fit share (`27.5%`); lift Return-Adjusted ROAS (`2.18×`) and Modelled Contribution Margin (`30.8%`).
- **Operational**: Cut reverse transit cycle from 8–10 days toward ≤6 days; accelerate QC Grade A putaway to unlock Blocked Inventory COGS (`₹1.09 L` in 90D); reduce COD RTO (`15.0%`) on high-risk pincodes/couriers.
- **Data Governance**: Raise paid UTM attribution coverage above `95%` (from `86.1%`) and Freshdesk Order ID linkage above `95%` (from `87.4%`).

### 6. Verification, Quality & Honest Prototype Boundaries
- **Verified Quality**: **131 / 131 automated tests passing** across 13 suites (`npm test`), **0 TypeScript errors** (`tsc --noEmit`), clean Vite production build (`npm run build`), verified production Express startup (`NODE_ENV=production node server.ts`), and full browser QA across desktop (`1440×900`, `1280×800`) and mobile (`390×844`).
- **Explicit Boundaries (No Over-Claiming)**: All figures reflect the deterministic synthetic dataset `BRELTZ-SYNTH-2026-V1` calibrated to discovery facts; external connectors and RBAC are **simulated client-side**; workflow mutations persist in browser `localStorage`; Contribution Margin excludes marketplace commissions, GST, and fixed overheads (`FIN-ASSUMP-07`) until live ERP data and CFO sign-off are connected; Save Centre outcome tracking is observational until live holdout experiments run.
