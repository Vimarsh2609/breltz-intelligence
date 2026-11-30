import type {
  FutureMetricContract,
  ReferenceFact,
  SyntheticAssumption,
  UnverifiedHypothesis,
} from './types';

/**
 * A. DISCOVERY-CALL REFERENCE FACTS
 * Strictly separated from synthetic operational transaction records.
 * Captured from the Breltz × Hawky.ai discovery call context.
 */
export const DISCOVERY_CALL_REFERENCE_FACTS: readonly ReferenceFact[] = [
  {
    id: 'FACT-01',
    category: 'Revenue & Channel Mix',
    metric: 'Annual Revenue (Last Financial Year)',
    reportedValue: '~₹38 crore',
    contextNote: 'Approximate topline across all Breltz sales channels reported during discovery.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-02',
    category: 'Revenue & Channel Mix',
    metric: 'Website Revenue Contribution',
    reportedValue: '~55% of revenue',
    contextNote: 'Primary direct-to-consumer storefront share.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-03',
    category: 'Revenue & Channel Mix',
    metric: 'Amazon Revenue Contribution',
    reportedValue: '~25% of revenue',
    contextNote: 'Largest marketplace channel by reported revenue share.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-04',
    category: 'Revenue & Channel Mix',
    metric: 'Myntra Revenue Contribution',
    reportedValue: '~12% of revenue',
    contextNote: 'Fashion-led marketplace channel with elevated return rates.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-05',
    category: 'Revenue & Channel Mix',
    metric: 'Corporate Gifting & Pop-Ups',
    reportedValue: '~8% of revenue',
    contextNote: 'Non-marketplace B2B gifting and offline pop-up events.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-06',
    category: 'Marketing & Payments',
    metric: 'Monthly Marketing Spend',
    reportedValue: '~₹45–48 lakh / month',
    contextNote: 'Paid performance, marketplace, and creator acquisition budget.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-07',
    category: 'Marketing & Payments',
    metric: 'Website COD Share',
    reportedValue: '~35% of website orders',
    contextNote: 'Cash-on-delivery orders carry distinct RTO exposure.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-08',
    category: 'Returns & RTO',
    metric: 'Website Customer-Initiated Returns',
    reportedValue: '~21–22%',
    contextNote: 'Customer-initiated returns on delivered website orders (distinct from RTO).',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-09',
    category: 'Returns & RTO',
    metric: 'Amazon Customer-Initiated Returns',
    reportedValue: '~13–14%',
    contextNote: 'Reported customer-initiated return rate on Amazon.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-10',
    category: 'Returns & RTO',
    metric: 'Myntra Customer-Initiated Returns',
    reportedValue: '~31%',
    contextNote: 'Highest channel-level customer return rate noted during discovery.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-11',
    category: 'Returns & RTO',
    metric: 'COD RTO Rate',
    reportedValue: '~17–18% of COD orders',
    contextNote: 'Return-to-Origin on Cash-on-Delivery shipments before successful delivery.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-12',
    category: 'Product & Content',
    metric: 'Hero Product Revenue Concentration',
    reportedValue: 'Commuter 28L (~30% of website revenue)',
    contextNote: 'Core commuter backpack driving a disproportionate share of D2C demand.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-13',
    category: 'Product & Content',
    metric: 'Official Commuter 28L Laptop Spec',
    reportedValue: 'Up to 15.6 inches',
    contextNote: 'Verified engineering specification for the padded laptop compartment.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-14',
    category: 'Product & Content',
    metric: 'Inconsistent Advertising Claim',
    reportedValue: 'Up to 16 inches (inconsistent ad claim)',
    contextNote: 'Identified discrepancy between an ad creative claim and the 15.6-inch official spec.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-15',
    category: 'Product & Content',
    metric: 'Myntra Listing Content Freshness',
    reportedValue: 'Potentially outdated listings noted',
    contextNote: 'Flagged during discovery as a possible contributor to expectation mismatch.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-16',
    category: 'Reverse Logistics',
    metric: 'Reverse Pickup Cost',
    reportedValue: '~₹140–180 per return',
    contextNote: 'Direct courier reverse-pickup cost per returned unit.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
  {
    id: 'FACT-17',
    category: 'Reverse Logistics',
    metric: 'Reverse Transit Time',
    reportedValue: '~8–10 days',
    contextNote: 'Typical reverse-logistics transit duration before warehouse QC receipt.',
    source: 'Breltz × Hawky.ai Discovery Call',
  },
];

/**
 * B. SYNTHETIC PROTOTYPE ASSUMPTIONS
 * Design choices made solely for the deterministic prototype dataset.
 */
export const SYNTHETIC_ASSUMPTIONS: readonly SyntheticAssumption[] = [
  {
    id: 'ASSUMP-01',
    area: 'Dataset Scale',
    assumption: '2,000 customers, 5,000 orders, 21 SKUs/variants, 15 campaigns, 40 creatives, and 1,000 support tickets.',
    rationale: 'Sized for fast client-side determinism and interactive inspection while preserving statistically realistic relational density.',
  },
  {
    id: 'ASSUMP-02',
    area: 'Time Horizon & Seasonality',
    assumption: '361-day synthetic calendar window (2025-12-01 to 2026-11-26) with back-to-school (Jun–Jul) and festive (Oct–Nov) demand lifts.',
    rationale: 'Provides realistic temporal continuity across order, fulfilment, return, QC, and ticket lifecycles.',
  },
  {
    id: 'ASSUMP-03',
    area: 'Unit Economics Fields',
    assumption: 'Synthetic unit COGS (34%–44% of list price), forward shipping costs (₹75–₹145), and payment/COD handling fees.',
    rationale: 'Populates schema fields needed by Stage 3 contribution-margin models without claiming actual Breltz P&L figures.',
  },
  {
    id: 'ASSUMP-04',
    area: 'Tracking & Attribution Gaps',
    assumption: '~15%–18% of orders intentionally carry missing or partial UTM attribution; direct/organic and corporate orders carry no ad creative ID.',
    rationale: 'Mirrors real D2C attribution blind spots so analytics modules must handle unattributed orders cleanly.',
  },
  {
    id: 'ASSUMP-05',
    area: 'Unlinked Support Tickets',
    assumption: '~14% of support tickets intentionally omit orderId (pre-purchase inquiries or WhatsApp/Instagram messages without order numbers).',
    rationale: 'Tests non-breaking Data Quality Warnings without compromising relational foreign-key integrity.',
  },
  {
    id: 'ASSUMP-06',
    area: 'QC & Reverse Logistics Cost Structure',
    assumption: 'Customer-initiated reverse pickups range ₹140–₹180 plus reverse shipping & warehouse processing; QC splits into Grade A, Grade B, and Non-Resellable.',
    rationale: 'Supports future recovery-value and inventory-blocked-days modelling without double counting costs.',
  },
];

/**
 * C. FUTURE DERIVED METRIC CONTRACTS (STAGE 3+)
 * Prepared data definitions; not calculated as final business results in Stage 2.
 */
export const FUTURE_METRIC_CONTRACTS: readonly FutureMetricContract[] = [
  {
    id: 'METRIC-01',
    metricName: 'Customer-Initiated Return Rate',
    formulaDefinition: 'Delivered orders with ≥1 customer-initiated return ÷ Eligible delivered orders',
    numeratorSource: 'returns (where returnType = "Customer-Initiated Return") joined to orders',
    denominatorSource: 'fulfilments (where shipmentStatus = "Delivered" and rtoStatus = "None")',
    guardrails: 'Strictly excludes Courier RTO and pre-dispatch Cancelled orders from both numerator and denominator.',
    stageStatus: 'Schema Prepared · Calculation Deferred to Stage 3',
  },
  {
    id: 'METRIC-02',
    metricName: 'COD RTO Rate',
    formulaDefinition: 'RTO orders ÷ Dispatched COD orders',
    numeratorSource: 'fulfilments (where rtoStatus != "None")',
    denominatorSource: 'orders (where paymentMode = "COD") joined to dispatched fulfilments',
    guardrails: 'Denominator must explicitly state Dispatched COD Orders; never blend into Customer-Initiated Return Rate.',
    stageStatus: 'Schema Prepared · Calculation Deferred to Stage 3',
  },
  {
    id: 'METRIC-03',
    metricName: 'Return-Adjusted ROAS',
    formulaDefinition: '(Attributed Net Order Revenue − Associated Refunds) ÷ Campaign Ad Spend',
    numeratorSource: 'attributions (covered & attributed) + orders.netOrderValue − returns.refundAmount',
    denominatorSource: 'campaigns.spend',
    guardrails: 'Must disclose attribution coverage %, exclude unattributed orders from numerator or display coverage sensitivity.',
    stageStatus: 'Schema Prepared · Calculation Deferred to Stage 3',
  },
  {
    id: 'METRIC-04',
    metricName: 'Net Contribution Margin',
    formulaDefinition: '(Net Realised Revenue − Refunds − Net COGS − Forward Fulfilment − Payment Fees − Ad Spend − Reverse Logistics + QC Recovery) ÷ Net Realised Revenue',
    numeratorSource: 'orders, orderLineItems, fulfilments, returns, reverseLogistics, qcInspections, campaigns',
    denominatorSource: 'orders.netOrderValue − returns.refundAmount (realised revenue)',
    guardrails: 'Avoid double counting returned COGS vs. QC recovery value; keep RTO freight separate from customer reverse pickup.',
    stageStatus: 'Schema Prepared · Calculation Deferred to Stage 3',
  },
];

/**
 * D. UNVERIFIED HYPOTHESES
 * Diagnostic hypotheses surfaced in discovery that require analytical verification in later stages.
 */
export const UNVERIFIED_HYPOTHESES: readonly UnverifiedHypothesis[] = [
  {
    id: 'HYP-01',
    hypothesis: 'The inconsistent "up to 16 inches" laptop claim in Commuter 28L ads is a primary driver of avoidable fit-related returns.',
    relatedModules: ['Return Intelligence', 'Marketing Profitability', 'Product & Content Audit'],
    validationRequired: 'Compare laptop-fit return rates on orders attributed to 16-inch creatives vs. 15.6-inch creatives.',
  },
  {
    id: 'HYP-02',
    hypothesis: 'Outdated Myntra product listings and missing dimension diagrams contribute materially to Myntra’s elevated return rate.',
    relatedModules: ['Product & Content Audit', 'Return Intelligence'],
    validationRequired: 'Isolate size/appearance return reasons on outdated Myntra SKUs against updated website listings.',
  },
  {
    id: 'HYP-03',
    hypothesis: 'Creator reels showcasing Dusty Rose in studio lighting create colour-expectation gaps upon natural-light delivery.',
    relatedModules: ['Marketing Profitability', 'Customer Save Centre'],
    validationRequired: 'Audit colour-mismatch returns and support tickets linked to creator creatives vs. standard catalog ads.',
  },
  {
    id: 'HYP-04',
    hypothesis: 'Proactive pre-return WhatsApp sizing/exchange interventions can recover a meaningful share of avoidable fit and colour returns.',
    relatedModules: ['Customer Save Centre', 'Operations & Reverse Logistics'],
    validationRequired: 'Evaluate return-intent support tickets by resolution type and downstream refund avoidance.',
  },
];
