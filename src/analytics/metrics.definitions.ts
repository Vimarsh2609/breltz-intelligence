import type { FinancialAssumption, MetricDefinition } from './metrics.types';

/**
 * Explicit Financial Assumptions Registry.
 * Every synthetic cost assumption or scale alignment used in Stage 3 is
 * documented here and surfaced directly inside Settings & Governance and the
 * Metric Reconciliation Centre. Nothing is silently invented.
 */
export const FINANCIAL_ASSUMPTIONS_REGISTRY: readonly FinancialAssumption[] = [
  {
    id: 'FIN-ASSUMP-01',
    name: 'Marketing Spend Sample-Scale Alignment Ratio',
    costField: 'Allocated Marketing Spend (Sample-Aligned)',
    value: '0.076708×',
    unit: 'Ratio (Dataset Net Rev ÷ ₹38 Cr)',
    description:
      'Scales company-level monthly campaign budgets (~₹45–48L/mo) down to the 5,000-order synthetic cohort (₹2.915 Cr annual net order value) so Return-Adjusted ROAS and Contribution After Marketing compare like-for-like revenue and ad spend.',
    entityRelationship: 'Campaign.spend -> Order / Attribution sample cohort',
    costBasis:
      'Time-prorated campaign budget scaled by deterministic sample ratio (0.076708 = ₹2.915 Cr dataset net order value ÷ ₹38.0 Cr annual reference revenue)',
    assumptionSource:
      'Breltz × Hawky.ai Discovery Call (₹38 Cr annual revenue, ₹45–48L/mo marketing spend) vs. Stage 2.1 5,000-order sample scale',
    sourceRationale:
      'Without sample-scale alignment, ₹5.51 Cr full-company ad spend would be deducted against ₹2.91 Cr sampled orders, artificially collapsing contribution margin below −100%.',
    calculationMethod:
      'campaignWindowSpend = campaign.spend × (overlapDays / campaignDurationDays); sampleAlignedSpend = campaignWindowSpend × (fullDatasetNetOrderValue / 380,000,000). Both raw company-scale spend and sample-aligned spend are displayed side-by-side.',
    classification: 'transcript-derived',
    dataProvenance: 'Documented Synthetic Financial Assumption',
    reportingPeriod: 'Full Synthetic Window (2025-12-01 to 2026-11-26)',
    owner: 'Growth & Finance (Sneha Kulkarni / Aditya Menon)',
    confidenceClassification: 'Medium',
    lastUpdated: '2026-11-27',
    modulesAffected: ['Executive Overview', 'Marketing Profitability', 'AI Insights', 'Settings & Governance'],
    impactSummary:
      'Prevents comparing 5,000 sampled orders (₹2.91 Cr) directly against full ₹5.51 Cr annual company ad budgets. Keeps ROAS and Contribution After Marketing scale-consistent.',
  },
  {
    id: 'FIN-ASSUMP-02',
    name: 'Payment Gateway MDR & COD Fee Inclusion Rule',
    costField: 'Payment & COD Handling Costs',
    value: '100% of Non-Cancelled Orders',
    unit: 'INR per Order (Order.paymentFee)',
    description:
      'Recognises prepaid payment gateway MDR and COD collection/remittance fees strictly on non-cancelled orders while excluding notional fees on pre-dispatch cancellations.',
    entityRelationship: 'Order.paymentFee (1:1 per Order)',
    costBasis: 'Incurred only on non-Cancelled orders (Delivered, Returned, Partially Returned, RTO, In Transit)',
    assumptionSource:
      'Stage 2.1 synthetic paymentFee field (gateway MDR for Prepaid; COD collection & remittance fee for COD)',
    sourceRationale:
      'Pre-dispatch cancellations do not incur settled remittance charges; excluding them avoids overstating payment cost leakage.',
    calculationMethod:
      'SUM(order.paymentFee) WHERE order.orderStatus != "Cancelled". Pre-dispatch cancelled orders are excluded from settled payment fees.',
    classification: 'synthetic',
    dataProvenance: 'Synthetic Engine Record',
    reportingPeriod: 'All Active Windows (Order-Date Cohort)',
    owner: 'Finance & Operations (Farhan Qureshi)',
    confidenceClassification: 'High',
    lastUpdated: '2026-11-27',
    modulesAffected: ['Executive Overview', 'Settings & Governance'],
    impactSummary:
      'Excludes ₹13,588 of notional payment fees attached to pre-dispatch Cancelled orders across the full 12M window.',
  },
  {
    id: 'FIN-ASSUMP-03',
    name: 'Returned Inventory QC Grade Write-Down Schedule',
    costField: 'Returned Inventory Accounting & Grade B Write-Down',
    value: '0% Grade A · 40% Grade B · 100% Non-Resellable',
    unit: '% of Historical Unit COGS',
    description:
      'Accounts for inventory loss on physically inspected returns without double-counting retained COGS or future resale recovery value.',
    entityRelationship: 'OrderLineItem.unitCogs × ReturnRecord.returnedQuantity joined to QcInspection.qcGrade',
    costBasis:
      'Accrual inventory impairment avoiding double-counting with QcInspection.recoveryValue (which represents estimated resale value, not COGS)',
    assumptionSource: 'Standard D2C apparel/luggage inventory write-down treatment applied to Stage 2.1 QC grades',
    sourceRationale:
      'Requires human finance verification against Breltz’s actual outlet liquidation recovery and refurbishment costs; testable in the Sensitivity Analysis panel below.',
    calculationMethod:
      'COGS on Retained Units = SUM(retainedQty × lineItem.unitCogs). Returned units are excluded from Retained COGS; instead, Non-Resellable = 100% COGS write-off, Grade B = 40% COGS refurbishment/outlet impairment, Grade A = 0% write-off (restocked at cost). Pending QC / In-Transit returns carry 0% write-off until inspected and are tracked separately as Blocked Inventory Capital.',
    classification: 'estimated',
    dataProvenance: 'Documented Synthetic Financial Assumption',
    reportingPeriod: 'All Active Windows (QC-Completed Returns)',
    owner: 'Operations & Finance (Farhan Qureshi / Aditya Menon)',
    confidenceClassification: 'Medium',
    lastUpdated: '2026-11-27',
    modulesAffected: ['Executive Overview', 'Return Intelligence', 'Operations & Reverse Logistics', 'Settings & Governance'],
    impactSummary:
      'Eliminates double counting of returned COGS and QC resale recovery value. QcInspection.recoveryValue is reported separately as Memo Estimated Resale Potential.',
  },
  {
    id: 'FIN-ASSUMP-04',
    name: 'Dispatched Carrier Freight vs. Checkout Shipping Fee Separation',
    costField: 'Forward Fulfilment Carrier Expense vs. Customer Shipping Fee',
    value: 'Actual Dispatched Freight Only',
    unit: 'INR per Dispatched Shipment',
    description:
      'Charges forward fulfilment expense strictly when Fulfilment.dispatchDate is non-null and keeps customer checkout shipping fees separate as a memo line.',
    entityRelationship: 'Fulfilment.forwardShippingCost vs. Order.shippingFee',
    costBasis:
      'Carrier freight incurred strictly on dispatched shipments (Fulfilment.dispatchDate != null); never equated to Order.shippingFee',
    assumptionSource: 'Stage 2.1 Fulfilment ledger separating actual carrier cost from customer checkout shipping charge',
    sourceRationale:
      'Cancelled orders that never left the warehouse do not incur courier freight, while RTO orders do incur irreversible forward freight.',
    calculationMethod:
      'Forward Fulfilment Cost = SUM(fulfilment.forwardShippingCost) WHERE fulfilment.dispatchDate != null. Customer shipping charges (Order.shippingFee) are disclosed separately as memo checkout collections.',
    classification: 'synthetic',
    dataProvenance: 'Synthetic Engine Record',
    reportingPeriod: 'All Active Windows',
    owner: 'Operations & Supply Chain (Farhan Qureshi)',
    confidenceClassification: 'High',
    lastUpdated: '2026-11-27',
    modulesAffected: ['Executive Overview', 'Operations & Reverse Logistics', 'Settings & Governance'],
    impactSummary:
      'Prevents charging forward freight on never-dispatched Cancelled orders and distinguishes carrier spend from customer shipping fees.',
  },
  {
    id: 'FIN-ASSUMP-05',
    name: 'Creative-Level Pro-Rata Spend Allocation',
    costField: 'Creative-Level Spend Allocation',
    value: 'Pro-Rata by Attributed Orders',
    unit: 'Share of Parent Campaign Aligned Spend',
    description:
      'Allocates parent campaign spend down to individual ad creatives proportionally by attributed order volume because ad-set spend is stored at campaign grain.',
    entityRelationship: 'Campaign.spend -> Creative (1:N within Campaign)',
    costBasis:
      'Pro-rata distribution of parent campaign spend by attributed order share within the active window (fallback: equal split across campaign creatives when 0 orders)',
    assumptionSource: 'Stage 2.1 schema stores spend at Campaign grain rather than per-creative ad-set logs',
    sourceRationale:
      'Directional estimate only; real ad platforms spend unevenly across creatives regardless of attributed conversions. Must be replaced with ad-set spend ingestion in production.',
    calculationMethod:
      'creativeAlignedSpend = campaignAlignedSpend × (creativeAttributedOrders / campaignCreativeAttributedOrders). Sum of creative spends never exceeds parent campaign spend.',
    classification: 'estimated',
    dataProvenance: 'Documented Synthetic Financial Assumption',
    reportingPeriod: 'All Active Windows',
    owner: 'Growth & Performance Marketing (Sneha Kulkarni)',
    confidenceClassification: 'Low',
    lastUpdated: '2026-11-27',
    modulesAffected: ['Marketing Profitability', 'Settings & Governance'],
    impactSummary:
      'Enables directional creative-level ROAS without double counting campaign budgets or attributing one order to multiple creatives.',
  },
  {
    id: 'FIN-ASSUMP-06',
    name: 'Historical Order Line-Item Unit COGS Snapshot',
    costField: 'Historical Line-Item Unit COGS Snapshot',
    value: '100% Order-Time Snapshot',
    unit: 'INR per Unit (OrderLineItem.unitCogs)',
    description:
      'Uses the point-in-time unitCogs recorded on each OrderLineItem row rather than joining mutable product master COGS.',
    entityRelationship: 'OrderLineItem.unitCogs (snapshot at order time) vs. Product.unitCogs',
    costBasis: 'Always sourced from OrderLineItem.unitCogs rather than mutable master Product.unitCogs',
    assumptionSource: 'Stage 2.1 OrderLineItem schema audit (all 6,401 rows carry explicit unitCogs)',
    sourceRationale:
      'Guarantees historical margin calculations remain reproducible even if SKU manufacturing costs change in future catalog revisions.',
    calculationMethod:
      'SUM(retainedQuantity × orderLineItem.unitCogs) for retained goods and SUM(returnedQuantity × orderLineItem.unitCogs) for returned inventory cost basis.',
    classification: 'synthetic',
    dataProvenance: 'Synthetic Engine Record',
    reportingPeriod: 'All Active Windows',
    owner: 'Finance & Data Engineering',
    confidenceClassification: 'High',
    lastUpdated: '2026-11-27',
    modulesAffected: ['Executive Overview', 'Settings & Governance'],
    impactSummary:
      'Preserves historical COGS integrity if product master costs change in future catalog updates.',
  },
  {
    id: 'FIN-ASSUMP-07',
    name: 'Excluded Marketplace Commissions, GST & Fixed Overheads',
    costField: 'Excluded Marketplace Commissions, GST & Fixed Overheads',
    value: '0% (Explicitly Excluded from Baseline)',
    unit: '% of Marketplace Retained Revenue / Fixed INR',
    description:
      'Amazon/Myntra referral fees, GST net tax liability, and warehouse/corporate fixed overheads are absent from Stage 2.1 records and intentionally excluded from the baseline bridge rather than fabricated.',
    entityRelationship: 'Modelled Variable Contribution Margin boundary',
    costBasis:
      'Amazon/Myntra referral commissions, GST input/output credits, and warehouse/corporate fixed overheads are not present in Stage 2.1 tables',
    assumptionSource: 'Explicit schema scope boundary audit of Stage 2.1 synthetic entities',
    sourceRationale:
      'Breltz’s discovery call noted contribution margin fell from 22% to 9% including full marketplace economics. Modelled baseline excludes unmodelled commissions (testable via Illustrative Sensitivity below) so false precision is avoided.',
    calculationMethod:
      'Not fabricated into the P&L bridge. Contribution Margin is explicitly labelled "Modelled Contribution Margin (Excl. Marketplace Commissions, GST & Fixed Overheads)".',
    classification: 'illustrative',
    dataProvenance: 'Documented Synthetic Financial Assumption',
    reportingPeriod: 'All Active Windows',
    owner: 'CEO & Finance (Aditya Menon)',
    confidenceClassification: 'High',
    lastUpdated: '2026-11-27',
    modulesAffected: ['Executive Overview', 'AI Insights', 'Settings & Governance'],
    impactSummary:
      'Prevents false precision and explains why modelled unit-variable contribution exceeds full accounting EBITDA/net margin.',
  },
];

/**
 * Formal Metric Definitions Governance Catalogue.
 * Single canonical registry referenced by the Metric Reconciliation Centre,
 * Metric Impact & Dependency Explorer, and Settings & Governance.
 */
export const METRIC_DEFINITIONS: readonly MetricDefinition[] = [
  {
    id: 'M-COM-01',
    name: 'Net Realised (Retained) Revenue',
    businessDefinition:
      'Actual delivered merchandise revenue retained by Breltz after subtracting cash refunds issued on customer-initiated returns.',
    category: 'Commerce',
    formula: 'Delivered Net Order Revenue − Customer Refunds',
    numeratorDef:
      'SUM(orders.netOrderValue for eligible delivered orders) − SUM(returns.refundAmount for Customer-Initiated Returns)',
    denominatorDef: 'Absolute INR metric (paired with Delivered Net Order Revenue for retention context)',
    recordGrain: 'Order / Line-Item reconciled',
    dateLogic: 'Filtered by Order.orderDate within active reporting window',
    inclusionRules:
      'Includes eligible delivered orders (shipmentStatus = "Delivered" and rtoStatus = "None") across Website, Amazon, Myntra, and Corporate & Pop-Up.',
    exclusions:
      'Excludes Cancelled, Courier RTO, and In-Transit orders; excludes Customer Shipping Fee (tracked separately as memo).',
    sourceEntities: ['orders', 'orderLineItems', 'fulfilments', 'returns'],
    dependentModules: [
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Primary KPI, Contribution Bridge & Channel Comparison' },
      { moduleId: 'marketing-profitability', label: 'Marketing Profitability', usageNote: 'Attributed Retained Revenue & Return-Adjusted ROAS numerator' },
      { moduleId: 'product-content-audit', label: 'Product & Content Audit', usageNote: 'SKU, Product Line & Colour Retained Revenue' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'REC-07, REC-08 & Contribution Sensitivity base' },
    ],
    relatedAssumptionIds: ['FIN-ASSUMP-04'],
    dataQualityWarnings: 'None on revenue fields; 100% order-header to line-item reconciliation verified (REC-01).',
    confidence: 'High',
  },
  {
    id: 'M-COM-02',
    name: 'Average Order Value (Delivered AOV)',
    businessDefinition:
      'Mean net merchandise value per eligible delivered order, isolating completed customer purchases from undelivered cancellations and RTOs.',
    category: 'Commerce',
    formula: 'Delivered Net Order Revenue ÷ Eligible Delivered Orders',
    numeratorDef: 'SUM(orders.netOrderValue) for eligible delivered orders',
    denominatorDef:
      'COUNT(distinct eligible delivered orders where shipmentStatus = "Delivered" and rtoStatus = "None")',
    recordGrain: 'Order grain',
    dateLogic: 'Order.orderDate within active reporting window',
    inclusionRules: 'Includes Delivered, Returned, and Partially Returned orders that reached the customer.',
    exclusions: 'Excludes Cancelled, RTO, and In-Transit orders; excludes customer checkout shipping fee.',
    sourceEntities: ['orders', 'fulfilments'],
    dependentModules: [
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Commerce KPI & basket size context' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'Governed Commerce Dictionary readout' },
    ],
    relatedAssumptionIds: [],
    dataQualityWarnings: 'Returns N/A when Eligible Delivered Orders = 0 (never divides by zero).',
    confidence: 'High',
  },
  {
    id: 'M-RET-01',
    name: 'Customer-Initiated Return Rate',
    businessDefinition:
      'Percentage of eligible delivered orders for which the customer initiated at least one post-delivery return.',
    category: 'Returns & RTO',
    formula: '(Distinct Eligible Delivered Orders with ≥1 Customer-Initiated Return ÷ Eligible Delivered Orders) × 100',
    numeratorDef: 'COUNT(DISTINCT returns.orderId WHERE returnType = "Customer-Initiated Return")',
    denominatorDef:
      'COUNT(DISTINCT orders.orderId WHERE fulfilment.shipmentStatus = "Delivered" AND fulfilment.rtoStatus = "None")',
    recordGrain: 'Order grain (multi-line returned orders counted once; variant sums may overlap on multi-variant baskets)',
    dateLogic: 'Cohort-aligned to parent Order.orderDate within active reporting window',
    inclusionRules: 'Includes full and partial post-delivery customer returns linked to eligible delivered orders.',
    exclusions:
      'Strictly excludes Courier RTO, Cancelled, and In-Transit orders from both numerator and denominator.',
    sourceEntities: ['orders', 'fulfilments', 'returns'],
    dependentModules: [
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Primary KPI, Trajectory, Channel & Product Watchlist' },
      { moduleId: 'return-intelligence', label: 'Return Intelligence', usageNote: 'Order-grain KPI & First-Time vs Repeat cohort split' },
      { moduleId: 'product-content-audit', label: 'Product & Content Audit', usageNote: 'Product Line, Colour & SKU Return Rate comparison' },
      { moduleId: 'marketing-profitability', label: 'Marketing Profitability', usageNote: 'Campaign, Creative & Creator Return Rates' },
      { moduleId: 'ai-insights', label: 'AI Insights', usageNote: 'INS-01, INS-02 & INS-04 verified findings' },
    ],
    relatedAssumptionIds: [],
    dataQualityWarnings:
      'Late-window orders may still sit inside their post-delivery return window; variant order counts overlap on multi-variant baskets (disclosed in REC-11).',
    confidence: 'High',
  },
  {
    id: 'M-RET-02',
    name: 'Return Unit Rate',
    businessDefinition:
      'Percentage of delivered physical product units sent back via customer-initiated returns, capturing partial-basket returns accurately.',
    category: 'Returns & RTO',
    formula: '(Customer-Returned Units ÷ Eligible Delivered Units) × 100',
    numeratorDef: 'SUM(returns.returnedQuantity WHERE returnType = "Customer-Initiated Return")',
    denominatorDef: 'SUM(orderLineItems.quantity WHERE parent order is Eligible Delivered)',
    recordGrain: 'Unit grain (100% additive across variants, colours, and product lines)',
    dateLogic: 'Cohort-aligned to parent Order.orderDate within active reporting window',
    inclusionRules: 'Includes all returned quantities on Customer-Initiated Return records.',
    exclusions: 'Excludes Courier RTO units, Cancelled units, and In-Transit units.',
    sourceEntities: ['orderLineItems', 'fulfilments', 'returns'],
    dependentModules: [
      { moduleId: 'return-intelligence', label: 'Return Intelligence', usageNote: 'Unit-grain KPI card & Reason breakdown' },
      { moduleId: 'product-content-audit', label: 'Product & Content Audit', usageNote: 'Exact additive Variant-to-Product reconciliation' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'REC-03 & REC-10 additive verification' },
    ],
    relatedAssumptionIds: [],
    dataQualityWarnings: 'Properly reflects partial returns where returnedQuantity < ordered quantity.',
    confidence: 'High',
  },
  {
    id: 'M-RET-03',
    name: 'Return Line-Item Rate',
    businessDefinition:
      'Percentage of eligible delivered order line items that generated a customer-initiated return record.',
    category: 'Returns & RTO',
    formula: '(Customer-Returned Line Items ÷ Eligible Delivered Line Items) × 100',
    numeratorDef: 'COUNT(returns.returnId WHERE returnType = "Customer-Initiated Return")',
    denominatorDef: 'COUNT(orderLineItems.lineItemId WHERE parent order is Eligible Delivered)',
    recordGrain: 'Order Line-Item grain (100% additive across variants and product lines)',
    dateLogic: 'Cohort-aligned to parent Order.orderDate within active reporting window',
    inclusionRules: 'Includes every Customer-Initiated Return line item (1:1 unique per OrderLineItem).',
    exclusions: 'Excludes Courier RTO line items, Cancelled, and In-Transit line items.',
    sourceEntities: ['orderLineItems', 'fulfilments', 'returns'],
    dependentModules: [
      { moduleId: 'return-intelligence', label: 'Return Intelligence', usageNote: 'Line-item rate footnote & Return Reason denominator' },
      { moduleId: 'product-content-audit', label: 'Product & Content Audit', usageNote: 'Variant-to-Product exact line-item reconciliation' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'REC-10 additive reconciliation' },
    ],
    relatedAssumptionIds: [],
    dataQualityWarnings: '1:1 unique constraint verified between returnId and lineItemId (REF-02).',
    confidence: 'High',
  },
  {
    id: 'M-RET-04',
    name: 'COD RTO Rate',
    businessDefinition:
      'Percentage of dispatched Cash-on-Delivery shipments that failed delivery and returned to origin prior to customer receipt.',
    category: 'Returns & RTO',
    formula: '(Distinct COD RTO Orders ÷ Eligible Dispatched COD Orders) × 100',
    numeratorDef: 'COUNT(DISTINCT orders.orderId WHERE paymentMode = "COD" AND fulfilment.rtoStatus != "None")',
    denominatorDef: 'COUNT(DISTINCT orders.orderId WHERE paymentMode = "COD" AND fulfilment.dispatchDate != null)',
    recordGrain: 'Order grain',
    dateLogic: 'Order.orderDate within active reporting window',
    inclusionRules: 'Includes all dispatched COD orders across all fulfilment partners.',
    exclusions:
      'Strictly excludes Prepaid orders and pre-dispatch Cancelled COD orders; never merged into Customer-Initiated Return Rate.',
    sourceEntities: ['orders', 'fulfilments', 'returns'],
    dependentModules: [
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Primary KPI, Trajectory & Channel Comparison' },
      { moduleId: 'return-intelligence', label: 'Return Intelligence', usageNote: 'Separated COD RTO KPI & Return Ledger' },
      { moduleId: 'operations-reverse-logistics', label: 'Operations & Reverse Logistics', usageNote: 'Courier Partner RTO comparison & Attention Queue' },
      { moduleId: 'ai-insights', label: 'AI Insights', usageNote: 'INS-05 COD RTO & reverse logistics leakage' },
    ],
    relatedAssumptionIds: ['FIN-ASSUMP-04'],
    dataQualityWarnings: 'Returns N/A when Dispatched COD Orders = 0 (e.g., Prepaid-only filter).',
    confidence: 'High',
  },
  {
    id: 'M-MKT-01',
    name: 'Return-Adjusted ROAS',
    businessDefinition:
      'Attributed retained revenue (after customer refunds) earned per rupee of sample-aligned advertising spend. Revenue efficiency metric only — not net profit.',
    category: 'Marketing Profitability',
    formula: 'Attributed Retained Revenue (After Applicable Refunds) ÷ Sample-Aligned Advertising Spend',
    numeratorDef: 'SUM(delivered order netOrderValue − customer refunds) for orders with non-null campaignId',
    denominatorDef: 'SUM(time-prorated campaign.spend × sampleScaleFactor 0.076708)',
    recordGrain: 'Campaign / Order grain (each order attributed to at most one campaign & one creative)',
    dateLogic: 'Orders by Order.orderDate; Campaign spend prorated by exact calendar overlap with reporting window',
    inclusionRules: 'Includes Paid Attributed, Assisted Paid, and Partial UTM orders carrying a valid campaignId.',
    exclusions:
      'Excludes Direct, Organic, Corporate, Missing UTM, and Unknown/Unresolved orders from numerator; does not deduct COGS or logistics.',
    sourceEntities: ['campaigns', 'attributions', 'orders', 'fulfilments', 'returns'],
    dependentModules: [
      { moduleId: 'marketing-profitability', label: 'Marketing Profitability', usageNote: 'Portfolio KPI, Campaign & Creative ROAS tables' },
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Period-over-period marketing efficiency delta' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'REC-06 campaign spend non-duplication check' },
    ],
    relatedAssumptionIds: ['FIN-ASSUMP-01', 'FIN-ASSUMP-05'],
    dataQualityWarnings:
      'Missing UTM and Unknown/Unresolved orders reduce observable attributed revenue; always evaluate alongside Attribution Coverage %.',
    confidence: 'Medium',
  },
  {
    id: 'M-MKT-02',
    name: 'Marketing Attribution Coverage',
    businessDefinition:
      'Percentage of orders in the active window whose acquisition source was resolved without missing or broken UTM tracking.',
    category: 'Marketing Profitability',
    formula: '(Orders with Identifiable Source Classification ÷ Total Filtered Orders) × 100',
    numeratorDef: 'COUNT(attributions WHERE attributionClassification NOT IN ("Missing UTM", "Unknown / Unresolved"))',
    denominatorDef: 'COUNT(filtered orders)',
    recordGrain: 'Order grain (1:1 Attribution per Order)',
    dateLogic: 'Order.orderDate within active reporting window',
    inclusionRules:
      'Includes Paid Attributed, Assisted Paid, Partial UTM, Marketplace-Originated, Organic, Direct, and Corporate.',
    exclusions:
      'Missing UTM and Unknown/Unresolved are explicitly excluded from covered orders and never folded into Organic.',
    sourceEntities: ['attributions', 'orders'],
    dependentModules: [
      { moduleId: 'marketing-profitability', label: 'Marketing Profitability', usageNote: 'Coverage KPI, Guardrail Banner & 9-State Bar' },
      { moduleId: 'ai-insights', label: 'AI Insights', usageNote: 'INS-06 attribution coverage caveat' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'COMP-02 & Live UTM Data-Quality Monitor' },
    ],
    relatedAssumptionIds: [],
    dataQualityWarnings: 'Partial UTM orders retain campaignId but lack creativeId; surfaced separately in Marketing Profitability.',
    confidence: 'High',
  },
  {
    id: 'M-FIN-01',
    name: 'Contribution Margin Before Marketing (Modelled)',
    businessDefinition:
      'Modelled variable unit contribution retained after product COGS, payment fees, forward & reverse freight, and QC inventory write-downs prior to advertising spend.',
    category: 'Contribution Margin',
    formula:
      '((Retained Revenue − Retained COGS − Payment Costs − Forward Fulfilment − Reverse Logistics − Returned Inventory Write-Down) ÷ Retained Revenue) × 100',
    numeratorDef: 'Modelled Contribution Before Marketing (INR)',
    denominatorDef: 'Net Realised (Retained) Revenue (INR)',
    recordGrain: 'Reconciled Order + Line-Item + Fulfilment + Reverse Logistics + QC grain',
    dateLogic: 'Order cohort by Order.orderDate within active reporting window',
    inclusionRules:
      'Includes retained revenue, retained unit COGS, non-cancelled payment fees, dispatched forward freight, reverse logistics, and QC write-downs.',
    exclusions:
      'Excludes marketplace commissions, GST, fixed overheads, and marketing spend; avoids double-counting returned COGS & QC resale value.',
    sourceEntities: ['orders', 'orderLineItems', 'fulfilments', 'returns', 'reverseLogistics', 'qcInspections'],
    dependentModules: [
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Contribution Margin Bridge Waterfall' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'REC-09 & Financial Sensitivity Lab' },
    ],
    relatedAssumptionIds: ['FIN-ASSUMP-02', 'FIN-ASSUMP-03', 'FIN-ASSUMP-04', 'FIN-ASSUMP-06', 'FIN-ASSUMP-07'],
    dataQualityWarnings:
      'Uses FIN-ASSUMP-03 (Grade B 40% COGS write-down) and FIN-ASSUMP-07 (excludes commissions/GST/fixed costs).',
    confidence: 'Medium',
  },
  {
    id: 'M-FIN-02',
    name: 'Contribution Margin After Marketing (Modelled)',
    businessDefinition:
      'Modelled bottom-line variable contribution percentage after deducting sample-aligned advertising spend from Contribution Before Marketing.',
    category: 'Contribution Margin',
    formula: '((Contribution Before Marketing − Sample-Aligned Marketing Spend) ÷ Retained Revenue) × 100',
    numeratorDef: 'Modelled Contribution After Marketing (INR)',
    denominatorDef: 'Net Realised (Retained) Revenue (INR)',
    recordGrain: 'Portfolio / Channel / Period cohort',
    dateLogic: 'Orders by Order.orderDate; Campaign spend time-prorated to active window and sample-aligned via FIN-ASSUMP-01',
    inclusionRules: 'Includes all Contribution Before Marketing terms less sample-aligned paid campaign spend.',
    exclusions: 'Excludes marketplace commissions, GST, and fixed corporate/warehouse overheads.',
    sourceEntities: ['orders', 'orderLineItems', 'fulfilments', 'returns', 'reverseLogistics', 'qcInspections', 'campaigns'],
    dependentModules: [
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Primary CEO KPI & Contribution Margin Bridge' },
      { moduleId: 'ai-insights', label: 'AI Insights', usageNote: 'Margin pressure & return leakage synthesis' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'REC-09, FIN-01 & Interactive Sensitivity Analysis' },
    ],
    relatedAssumptionIds: ['FIN-ASSUMP-01', 'FIN-ASSUMP-03', 'FIN-ASSUMP-07'],
    dataQualityWarnings:
      'Relies on FIN-ASSUMP-01 sample-scale alignment (0.076708) and excludes unmodelled marketplace commissions (FIN-ASSUMP-07).',
    confidence: 'Medium',
  },
  {
    id: 'M-FIN-03',
    name: 'Return-Related Cost Leakage',
    businessDefinition:
      'Total financial drag attributable to returns and COD RTOs, combining cash refunds, lost RTO forward freight, reverse logistics, and QC inventory write-downs.',
    category: 'Contribution Margin',
    formula: 'Customer Refunds + Lost RTO Forward Freight + Total Reverse Logistics Cost + Returned Inventory Write-Down',
    numeratorDef:
      'Direct cash refunds + non-recoverable RTO forward freight + reverse pickup/shipping/processing + QC Non-Resellable/Grade-B COGS impairment',
    denominatorDef: 'Delivered Net Order Revenue (when expressed as % leakage)',
    recordGrain: 'Order + Return + Fulfilment + QC grain',
    dateLogic: 'Cohort-aligned to parent Order.orderDate',
    inclusionRules: 'Includes both Customer-Initiated Return costs and COD RTO logistics/impairment costs, itemized cleanly.',
    exclusions:
      'Does not subtract QcInspection.recoveryValue from leakage (resale recovery is a future commercial offset, tracked separately).',
    sourceEntities: ['orders', 'fulfilments', 'returns', 'reverseLogistics', 'qcInspections'],
    dependentModules: [
      { moduleId: 'executive-overview', label: 'Executive Overview', usageNote: 'Leakage KPI card & Contribution Bridge breakdown' },
      { moduleId: 'ai-insights', label: 'AI Insights', usageNote: 'INS-05 financial impact summary' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'FIN-02 zero double-counting verification' },
    ],
    relatedAssumptionIds: ['FIN-ASSUMP-03', 'FIN-ASSUMP-04'],
    dataQualityWarnings: 'Combines cash outflows and non-cash inventory impairment; itemized into 4 components in the bridge.',
    confidence: 'Medium',
  },
  {
    id: 'M-OPS-01',
    name: 'QC Resellable Recovery Rate',
    businessDefinition:
      'Share of completed warehouse QC inspections graded as Grade A (primary stock) or Grade B (outlet/refurbished resellable).',
    category: 'Operations',
    formula: '(Completed QC Inspections Graded Grade A or Grade B ÷ Total Completed QC Inspections) × 100',
    numeratorDef: 'COUNT(qcInspections WHERE qcGrade IN ("Grade A", "Grade B"))',
    denominatorDef: 'COUNT(qcInspections) for filtered returns',
    recordGrain: 'Return / QC Inspection grain',
    dateLogic: 'Cohort-aligned to parent Order.orderDate within active reporting window',
    inclusionRules: 'Includes all returns whose qcLifecycleStatus = "QC Completed" with a linked QcInspection record.',
    exclusions:
      'Strictly excludes returns Awaiting Reverse Pickup, In Reverse Transit, and Awaiting QC so uninspected returns are never treated as QC failures.',
    sourceEntities: ['returns', 'qcInspections'],
    dependentModules: [
      { moduleId: 'return-intelligence', label: 'Return Intelligence', usageNote: 'QC Resellable KPI & Lifecycle Funnel' },
      { moduleId: 'operations-reverse-logistics', label: 'Operations & Reverse Logistics', usageNote: 'QC Grade Distribution & Warehouse Queue' },
      { moduleId: 'settings-governance', label: 'Settings & Governance', usageNote: 'DEF-02 uninspected exclusion compliance check' },
    ],
    relatedAssumptionIds: ['FIN-ASSUMP-03'],
    dataQualityWarnings: 'Boundary returns received near 2026-11-26 remain in Awaiting QC and are reported separately.',
    confidence: 'High',
  },
];
