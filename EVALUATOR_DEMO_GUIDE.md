# BRELTZ INTELLIGENCE — Evaluator Demo Guide (5–7 Minutes)

This walkthrough guides evaluators through the highest-signal business flows in **Breltz Intelligence**, demonstrating how a unified Returns Intelligence & Growth Optimisation platform turns Breltz's fragmented operations into coordinated, evidence-backed decisions.

> **Before starting**: Confirm the top-right date selector is set to **Last 90 Days** (`2026-08-29 → 2026-11-26`, 1,470 synthetic orders from deterministic seed `BRELTZ-SYNTH-2026-V1`, `v2.1.0`). Notice the provenance bar at the top of every module—it clearly distinguishes synthetic baseline records, modelled financial assumptions, and live filters.

---

## Stop 1 — Executive Overview (`/executive-overview`) · *~60 seconds*
**Stakeholder**: Aditya Menon (CEO)

1. **Check the 6 headline KPI cards**:
   - **Retained Revenue**: `₹66.40 L` (Delivered Net `₹75.70 L` minus Refunds `₹9.30 L`).
   - **Customer-Initiated Return Rate**: `18.5%` (`241 / 1,306` eligible delivered orders) — strictly separated from **COD RTO Rate**: `15.0%` (`58 / 386` dispatched COD orders).
   - **Modelled Contribution Margin**: `30.8%` (`₹20.48 L`, before marketing `51.9%`), explicitly noting `FIN-ASSUMP-07` exclusions (marketplace commissions, GST, fixed overheads).
   - **Return & RTO Cost Leakage**: `₹10.85 L` (`14.3%` of Delivered Net Revenue).
   - **Return-Adjusted ROAS**: `2.18×` (`86.1%` attribution coverage).
2. **Inspect the Modelled Contribution Margin Bridge**: Hover over any waterfall step to inspect the exact rupee deduction from Delivered Net Revenue down to Contribution After Marketing, plus the memo-only QC recovery and Blocked COGS (`₹1.01 L` pre-QC) line.
3. **Note the Reconciliation status in the header**: `16/19 Checks Passed · 0 Failed` (the 3 Warnings reflect deliberate discovery-grounded synthetic data gaps: Missing UTMs, unlinked Freshdesk tickets, and unconfirmed financial assumptions).

---

## Stop 2 — Return Intelligence & Product/Content Audit (`/return-intelligence`, `/product-content-audit`) · *~60 seconds*
**Stakeholder**: Aditya / Cross-Functional Leadership

1. Open **Return Intelligence** from the sidebar. Notice how Customer-Initiated Returns and Courier COD RTO remain strictly isolated across every tab (Command Centre, Reason Explorer, Product/Channel Breakdown, Return Ledger, Action Prioritisation).
2. Look at the **Commuter 28L** spotlight: `19.6%` order-level customer return rate (`76 / 388` distinct delivered orders; `80 / 406` line items with 18 multi-variant orders explicitly reconciled), with **Laptop Fit** driving `27.5%` of its return lines.
3. Click into **Product & Content Audit** (`/product-content-audit`) to see the cross-channel consistency matrix: **2 flagged ad creatives** and **3 outdated channel listings** (including Myntra) advertise **"Up to 16 inches"** against Commuter 28L's official **"Up to 15.6 inches"** laptop sleeve specification.

---

## Stop 3 — Marketing Profitability (`/marketing-profitability`) · *~60 seconds*
**Stakeholder**: Sneha Kulkarni (Head of Growth & Marketing)

1. Open **Marketing Profitability**. Compare **Gross ROAS** vs. **Return-Adjusted ROAS (`2.18×`)** across Meta Ads (`1.72×`, `21.5%` return rate), Amazon Ads (`2.86×`, `16.3%`), Google Ads (`2.54×`, `23.2%`), Creator Partnerships (`1.84×`, `30.9%`), and Myntra PLA (`2.28×`, `30.2%`).
2. Highlight **Attribution Transparency**: `189` Missing UTM orders and `16` Unresolved orders are tracked explicitly and **never silently merged into Organic**.
3. Open **Creative & Claim Audit** to trace high-return creatives directly to the 16-inch laptop claim mismatch and colourway return concentration (distinguishing verified spec mismatches from statistical patterns that still require hypothesis testing).

---

## Stop 4 — Customer Save Centre (`/customer-save-centre`) · *~60 seconds*
**Stakeholder**: Pooja Nair (Head of Customer Experience)

1. Open **Customer Save Centre** (`264` active cases in 90D).
2. Point out **Data-Quality Integrity**: `37` unlinked Freshdesk tickets (`12.6%`) are preserved with `orderId = null` rather than being dropped or fabricated with guessed order links.
3. Click any high-risk case to open the **Intervention Workspace**: inspect the explainable 5-factor risk breakdown, draft a simulated WhatsApp/email sizing or exchange response, and switch to **Save Outcomes**—noting the explicit disclaimer that prototype outcome tracking is **observational/non-causal** until live A/B holdout testing runs in production.

---

## Stop 5 — Operations & Reverse Logistics (`/operations-reverse-logistics`) · *~60 seconds*
**Stakeholder**: Farhan Sheikh (Operations & Supply Chain Lead)

1. Open **Operations & Reverse Logistics**. Notice the dual-scope Blocked COGS label in the header: `Blocked COGS: ₹1.09 L (₹1.01 L pre-QC)` — reconciling total operational blocked stock with the pre-QC uninspected memo on Executive Overview.
2. Inspect **QC Grade A Share (`66.5%`, `179 / 269` completed inspections)**: uninspected returns are excluded from the denominator (`DEF-02`), and Grade A items are **never auto-restocked** without physical verification.
3. Switch between **Reverse Logistics Tracker**, **QC Inspection & Grading**, and **Inventory Recovery** to see courier-level COD RTO rates, reverse transit ageing buckets, and locked working capital recovery opportunities.

---

## Stop 6 — AI Insights & Recommendations (`/ai-insights`) · *~60 seconds*
**Stakeholder**: Executive & Cross-Functional Team

1. Open **AI Insights & Recommendations**. Notice the **two-layer architecture**:
   - **Layer 1 (Deterministic Analytics Engine)**: Computes all 10 executive brief topics, 6-tier evidence classifications (`Observed Fact`, `Verified Cross-Source Discrepancy`, `Statistical Pattern`, `Hypothesis Requiring Validation`, `Modelled Estimate`, `External Benchmark / Discovery Fact`), and ranked recommendations directly from `AnalyticsBundle`.
   - **Layer 2 (Optional Server-Side Gemini Synthesis)**: Runs only on demand via `/api/ai/synthesize`, grounded strictly in Layer 1 JSON payloads, with graceful deterministic fallback whenever `GEMINI_API_KEY` is unconfigured.
2. Open **Scenario Simulator** to test lever assumptions (e.g., fixing 16-inch creative claims, reducing reverse transit days, improving Grade A putaway) and **Decision Tracker** to assign an owner, move status (`Proposed → Approved → In Progress`), and verify persistence across browser refresh.

---

## Stop 7 — Data & Integrations + Enterprise Settings & Governance (`/data-integrations`, `/settings-governance`) · *~90 seconds*
**Stakeholder**: Data Administrator & CEO

1. Open **Data & Integrations** (`/data-integrations`):
   - Review all **9 source connectors** (Shopify, Meta, Google, Amazon, Myntra, Unicommerce, Shiprocket, Freshdesk, Spreadsheets) explicitly marked **Simulated**—zero false claims of live OAuth connections.
   - Open **Import Studio**: click **Load Sample CSV**, review auto-mapping across the 14 canonical entities, validate valid vs. rejected rows, and promote to the **isolated Staging Overlay**—confirming the immutable `BRELTZ-SYNTH-2026-V1` baseline (`28,108` records) stays completely untouched.
   - Inspect **Lineage & Audit** to trace any of the 8 core governed metrics across 8 hops from Source System → Canonical Entity → Analytics Metric → Dashboard → AI Recommendation.
2. Open **Settings & Governance** (`/settings-governance`):
   - View the **Governance Health Index (`77/100`)**, **19 Automated Integrity Checks (`16 Passed, 3 Warnings, 0 Failed`)**, and **7 Financial Assumptions (`FIN-ASSUMP-01`–`07`)** with the live **Contribution Margin Sensitivity Lab**.
   - Open **RBAC & Policies**: switch active role or toggle a permission (e.g., `Operations → Approve Imports`) and verify it **synchronizes directly** with Step 9 Data & Integrations while blocking privilege escalation and admin self-lockout (`Policy Denied` audit log).
   - Export the **Governance Dossier JSON** or **Audit Trail CSV** (formula-injection hardened) to close the loop.
