import {
  SYNTHETIC_GENERATION_TIMESTAMP,
  SYNTHETIC_WINDOW_END,
} from './seed';
import type {
  AttributionClassification,
  AttributionClassificationBucket,
  DataIntegrityAuditReport,
  DataQualityReport,
  MissingFieldStat,
  SyntheticDataset,
  ValidationCheckResult,
} from './types';

function checkUniqueIds<T>(
  records: readonly T[],
  getId: (r: T) => string,
  entityLabel: string
): { duplicates: string[]; checked: number } {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const r of records) {
    const id = getId(r);
    if (seen.has(id)) {
      duplicates.push(`${entityLabel}:${id}`);
    } else {
      seen.add(id);
    }
  }
  return { duplicates, checked: records.length };
}

const ATTRIBUTION_CLASSIFICATION_ORDER: readonly AttributionClassification[] = [
  'Paid Attributed',
  'Assisted Paid',
  'Direct',
  'Organic',
  'Marketplace-Originated',
  'Corporate',
  'Missing UTM',
  'Partial UTM',
  'Unknown / Unresolved',
];

/**
 * Reusable Data Quality & Stage 2.1 Integrity Audit Engine.
 * Validates primary keys, foreign keys, temporal chronology, monetary invariants,
 * Return-vs-RTO separation, Customer Lifecycle consistency, QC reconciliation,
 * Return grain boundaries, Attribution 9-way classification, and intentional warnings.
 */
export function validateSyntheticDataset(dataset: SyntheticDataset): DataQualityReport {
  const checks: ValidationCheckResult[] = [];

  const customerMap = new Map(dataset.customers.map((c) => [c.customerId, c]));
  const productMap = new Map(dataset.products.map((p) => [p.productId, p]));
  const orderMap = new Map(dataset.orders.map((o) => [o.orderId, o]));
  const lineItemMap = new Map(dataset.orderLineItems.map((li) => [li.lineItemId, li]));
  const campaignMap = new Map(dataset.campaigns.map((c) => [c.campaignId, c]));
  const creativeMap = new Map(dataset.creatives.map((c) => [c.creativeId, c]));
  const fulfilmentByOrder = new Map(dataset.fulfilments.map((f) => [f.orderId, f]));
  const returnMap = new Map(dataset.returns.map((r) => [r.returnId, r]));
  const qcByReturn = new Map(dataset.qcInspections.map((q) => [q.returnId, q]));

  // 1. Duplicate Primary Keys across all 13 entities
  const pkResults = [
    checkUniqueIds(dataset.customers, (r) => r.customerId, 'Customer'),
    checkUniqueIds(dataset.products, (r) => r.productId, 'Product'),
    checkUniqueIds(dataset.orders, (r) => r.orderId, 'Order'),
    checkUniqueIds(dataset.orderLineItems, (r) => r.lineItemId, 'OrderLineItem'),
    checkUniqueIds(dataset.campaigns, (r) => r.campaignId, 'Campaign'),
    checkUniqueIds(dataset.creatives, (r) => r.creativeId, 'Creative'),
    checkUniqueIds(dataset.attributions, (r) => r.attributionId, 'Attribution'),
    checkUniqueIds(dataset.fulfilments, (r) => r.fulfilmentId, 'Fulfilment'),
    checkUniqueIds(dataset.returns, (r) => r.returnId, 'Return'),
    checkUniqueIds(dataset.qcInspections, (r) => r.inspectionId, 'QcInspection'),
    checkUniqueIds(dataset.reverseLogistics, (r) => r.reverseLogisticsId, 'ReverseLogistics'),
    checkUniqueIds(dataset.supportTickets, (r) => r.ticketId, 'SupportTicket'),
    checkUniqueIds(dataset.productContentVersions, (r) => r.contentVersionId, 'ProductContentVersion'),
  ];
  const pkDupes = pkResults.flatMap((r) => r.duplicates);
  const pkChecked = pkResults.reduce((acc, r) => acc + r.checked, 0);

  checks.push({
    id: 'DQ-01',
    name: 'Primary Key Uniqueness (All 13 Entities)',
    category: 'Primary Key',
    severity: 'error',
    status: pkDupes.length === 0 ? 'passed' : 'failed',
    recordsChecked: pkChecked,
    issueCount: pkDupes.length,
    summary:
      pkDupes.length === 0
        ? `All ${pkChecked.toLocaleString('en-IN')} records carry unique, non-empty primary keys.`
        : `Detected ${pkDupes.length} duplicate primary keys.`,
    sampleIds: pkDupes.slice(0, 6),
  });

  // 2. Foreign Key Referential Integrity
  const brokenFks: string[] = [];
  let fkChecked = 0;

  for (const o of dataset.orders) {
    fkChecked += 1;
    if (!customerMap.has(o.customerId)) brokenFks.push(`${o.orderId}->${o.customerId}`);
    if (o.campaignId && !campaignMap.has(o.campaignId)) {
      brokenFks.push(`${o.orderId}->${o.campaignId}`);
    }
  }
  for (const li of dataset.orderLineItems) {
    fkChecked += 1;
    if (!orderMap.has(li.orderId)) brokenFks.push(`${li.lineItemId}->${li.orderId}`);
    if (!productMap.has(li.productId)) brokenFks.push(`${li.lineItemId}->${li.productId}`);
  }
  for (const crv of dataset.creatives) {
    fkChecked += 1;
    if (!campaignMap.has(crv.campaignId)) brokenFks.push(`${crv.creativeId}->${crv.campaignId}`);
    if (!productMap.has(crv.productId)) brokenFks.push(`${crv.creativeId}->${crv.productId}`);
  }
  for (const attr of dataset.attributions) {
    fkChecked += 1;
    if (!orderMap.has(attr.orderId)) brokenFks.push(`${attr.attributionId}->${attr.orderId}`);
    if (attr.campaignId && !campaignMap.has(attr.campaignId)) {
      brokenFks.push(`${attr.attributionId}->${attr.campaignId}`);
    }
    if (attr.creativeId) {
      const crv = creativeMap.get(attr.creativeId);
      if (!crv) {
        brokenFks.push(`${attr.attributionId}->${attr.creativeId}`);
      } else if (attr.campaignId && crv.campaignId !== attr.campaignId) {
        brokenFks.push(`${attr.attributionId}:creativeCampaignMismatch`);
      }
    }
  }
  for (const ful of dataset.fulfilments) {
    fkChecked += 1;
    if (!orderMap.has(ful.orderId)) brokenFks.push(`${ful.fulfilmentId}->${ful.orderId}`);
  }
  for (const ret of dataset.returns) {
    fkChecked += 1;
    const ord = orderMap.get(ret.orderId);
    const li = lineItemMap.get(ret.lineItemId);
    if (!ord) brokenFks.push(`${ret.returnId}->${ret.orderId}`);
    if (!li) brokenFks.push(`${ret.returnId}->${ret.lineItemId}`);
    if (!customerMap.has(ret.customerId)) brokenFks.push(`${ret.returnId}->${ret.customerId}`);
    if (ord && li && li.orderId !== ord.orderId) {
      brokenFks.push(`${ret.returnId}:lineItemOrderMismatch`);
    }
    if (ord && ord.customerId !== ret.customerId) {
      brokenFks.push(`${ret.returnId}:customerOrderMismatch`);
    }
  }
  for (const qc of dataset.qcInspections) {
    fkChecked += 1;
    if (!returnMap.has(qc.returnId)) brokenFks.push(`${qc.inspectionId}->${qc.returnId}`);
  }
  for (const rl of dataset.reverseLogistics) {
    fkChecked += 1;
    if (!returnMap.has(rl.returnId)) brokenFks.push(`${rl.reverseLogisticsId}->${rl.returnId}`);
  }
  for (const tkt of dataset.supportTickets) {
    fkChecked += 1;
    if (!customerMap.has(tkt.customerId)) brokenFks.push(`${tkt.ticketId}->${tkt.customerId}`);
    if (tkt.orderId) {
      const ord = orderMap.get(tkt.orderId);
      if (!ord) brokenFks.push(`${tkt.ticketId}->${tkt.orderId}`);
      else if (ord.customerId !== tkt.customerId) {
        brokenFks.push(`${tkt.ticketId}:orderCustomerMismatch`);
      }
    }
    if (tkt.productId && !productMap.has(tkt.productId)) {
      brokenFks.push(`${tkt.ticketId}->${tkt.productId}`);
    }
  }
  for (const pcv of dataset.productContentVersions) {
    fkChecked += 1;
    if (!productMap.has(pcv.productId)) brokenFks.push(`${pcv.contentVersionId}->${pcv.productId}`);
  }

  checks.push({
    id: 'DQ-02',
    name: 'Cross-Entity Foreign Key Referential Integrity',
    category: 'Referential Integrity',
    severity: 'error',
    status: brokenFks.length === 0 ? 'passed' : 'failed',
    recordsChecked: fkChecked,
    issueCount: brokenFks.length,
    summary:
      brokenFks.length === 0
        ? `0 broken foreign keys or orphaned records across ${fkChecked.toLocaleString('en-IN')} relational links.`
        : `Found ${brokenFks.length} broken foreign-key or cross-entity mapping errors.`,
    sampleIds: brokenFks.slice(0, 6),
  });

  // 3. Temporal & Date Chronology
  const dateIssues: string[] = [];
  let dateChecked = 0;

  for (const ful of dataset.fulfilments) {
    dateChecked += 1;
    const ord = orderMap.get(ful.orderId);
    if (!ord) continue;
    if (ful.dispatchDate && ful.dispatchDate < ord.orderDate) {
      dateIssues.push(`${ful.fulfilmentId}:dispatchBeforeOrder`);
    }
    if (ful.deliveryDate && ful.dispatchDate && ful.deliveryDate < ful.dispatchDate) {
      dateIssues.push(`${ful.fulfilmentId}:deliveryBeforeDispatch`);
    }
    if (ful.rtoDate && ful.dispatchDate && ful.rtoDate < ful.dispatchDate) {
      dateIssues.push(`${ful.fulfilmentId}:rtoBeforeDispatch`);
    }
  }
  for (const ret of dataset.returns) {
    dateChecked += 1;
    const ful = fulfilmentByOrder.get(ret.orderId);
    if (!ful) continue;
    if (
      ret.returnType === 'Customer-Initiated Return' &&
      ful.deliveryDate &&
      ret.returnInitiatedDate < ful.deliveryDate
    ) {
      dateIssues.push(`${ret.returnId}:returnBeforeDelivery`);
    }
    if (
      ret.returnType === 'Courier RTO' &&
      ful.rtoDate &&
      ret.returnInitiatedDate < ful.rtoDate
    ) {
      dateIssues.push(`${ret.returnId}:rtoRecordBeforeRtoDate`);
    }
    if (ret.physicalReceiptDate && ret.physicalReceiptDate < ret.returnInitiatedDate) {
      dateIssues.push(`${ret.returnId}:receiptBeforeInitiation`);
    }
  }
  for (const qc of dataset.qcInspections) {
    dateChecked += 1;
    const ret = returnMap.get(qc.returnId);
    if (ret) {
      if (qc.inspectionDate < ret.returnInitiatedDate) {
        dateIssues.push(`${qc.inspectionId}:qcBeforeReturn`);
      }
      if (!ret.physicalReceiptDate || qc.inspectionDate < ret.physicalReceiptDate) {
        dateIssues.push(`${qc.inspectionId}:qcBeforePhysicalReceipt`);
      }
      if (qc.inspectionDate > SYNTHETIC_WINDOW_END) {
        dateIssues.push(`${qc.inspectionId}:qcAfterWindowEnd`);
      }
    }
  }
  for (const tkt of dataset.supportTickets) {
    if (tkt.orderId) {
      dateChecked += 1;
      const ord = orderMap.get(tkt.orderId);
      if (ord && tkt.ticketDate < ord.orderDate) {
        dateIssues.push(`${tkt.ticketId}:ticketBeforeOrder`);
      }
    }
  }

  checks.push({
    id: 'DQ-03',
    name: 'Temporal Chronology (Order → Fulfilment → Receipt → QC)',
    category: 'Temporal Logic',
    severity: 'error',
    status: dateIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dateChecked,
    issueCount: dateIssues.length,
    summary:
      dateIssues.length === 0
        ? 'All order, dispatch, delivery, return, physical receipt, QC inspection (bounded <= window end), and order-linked ticket dates follow valid chronology.'
        : `Detected ${dateIssues.length} out-of-sequence or future-dated chronology violations.`,
    sampleIds: dateIssues.slice(0, 6),
  });

  // 4. Quantities & Monetary Reconciliation
  const monetaryIssues: string[] = [];
  let monetaryChecked = 0;

  const lineSumsByOrder = new Map<string, { gross: number; discount: number; totalQty: number }>();
  for (const li of dataset.orderLineItems) {
    monetaryChecked += 1;
    if (li.quantity <= 0 || li.unitPrice < 0 || li.discount < 0 || li.lineRevenue < 0) {
      monetaryIssues.push(`${li.lineItemId}:negativeOrZeroValue`);
    }
    if (li.quantity * li.unitPrice - li.discount !== li.lineRevenue) {
      monetaryIssues.push(`${li.lineItemId}:lineRevenueMismatch`);
    }
    const acc = lineSumsByOrder.get(li.orderId) ?? { gross: 0, discount: 0, totalQty: 0 };
    acc.gross += li.quantity * li.unitPrice;
    acc.discount += li.discount;
    acc.totalQty += li.quantity;
    lineSumsByOrder.set(li.orderId, acc);
  }
  for (const o of dataset.orders) {
    monetaryChecked += 1;
    const sums = lineSumsByOrder.get(o.orderId);
    if (
      o.grossOrderValue <= 0 ||
      o.discount < 0 ||
      o.netOrderValue < 0 ||
      o.grossOrderValue - o.discount !== o.netOrderValue
    ) {
      monetaryIssues.push(`${o.orderId}:invalidOrderTotals`);
    }
    if (!sums || sums.gross !== o.grossOrderValue || sums.discount !== o.discount) {
      monetaryIssues.push(`${o.orderId}:lineSumMismatch`);
    }
  }
  for (const rl of dataset.reverseLogistics) {
    monetaryChecked += 1;
    if (
      rl.pickupCost < 0 ||
      rl.reverseShippingCost < 0 ||
      rl.processingCost < 0 ||
      rl.pickupCost + rl.reverseShippingCost + rl.processingCost !== rl.totalReverseCost
    ) {
      monetaryIssues.push(`${rl.reverseLogisticsId}:reverseCostMismatch`);
    }
  }
  for (const ret of dataset.returns) {
    monetaryChecked += 1;
    const li = lineItemMap.get(ret.lineItemId);
    if (ret.refundAmount < 0 || ret.returnedQuantity <= 0) {
      monetaryIssues.push(`${ret.returnId}:invalidRefundOrQty`);
    }
    if (li && (ret.refundAmount > li.lineRevenue || ret.returnedQuantity > li.quantity)) {
      monetaryIssues.push(`${ret.returnId}:exceedsLineItem`);
    }
  }

  checks.push({
    id: 'DQ-04',
    name: 'Quantities & Financial Reconciliation',
    category: 'Financial Integrity',
    severity: 'error',
    status: monetaryIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: monetaryChecked,
    issueCount: monetaryIssues.length,
    summary:
      monetaryIssues.length === 0
        ? 'All line items, order totals, refund ceilings, and reverse-logistics cost sums reconcile exactly.'
        : `Found ${monetaryIssues.length} monetary or quantity invariant violations.`,
    sampleIds: monetaryIssues.slice(0, 6),
  });

  // 5. Duplicate Return Records per Line Item
  const returnedLineSet = new Set<string>();
  const duplicateReturnLines: string[] = [];
  for (const ret of dataset.returns) {
    if (returnedLineSet.has(ret.lineItemId)) {
      duplicateReturnLines.push(`${ret.returnId}:${ret.lineItemId}`);
    } else {
      returnedLineSet.add(ret.lineItemId);
    }
  }

  checks.push({
    id: 'DQ-05',
    name: 'Duplicate Return Prevention',
    category: 'Return / RTO Separation',
    severity: 'error',
    status: duplicateReturnLines.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.returns.length,
    issueCount: duplicateReturnLines.length,
    summary:
      duplicateReturnLines.length === 0
        ? 'Zero duplicate return records against the same order line item.'
        : `Detected ${duplicateReturnLines.length} duplicate line-item return entries.`,
    sampleIds: duplicateReturnLines.slice(0, 6),
  });

  // 6. Order Lifecycle Transitions & Payment-Fulfilment Consistency
  const lifecycleIssues: string[] = [];
  for (const o of dataset.orders) {
    const ful = fulfilmentByOrder.get(o.orderId);
    if (!ful) {
      lifecycleIssues.push(`${o.orderId}:missingFulfilment`);
      continue;
    }
    if (o.orderStatus === 'Cancelled' && (ful.shipmentStatus !== 'Cancelled' || ful.deliveryDate !== null)) {
      lifecycleIssues.push(`${o.orderId}:cancelledButShipped`);
    }
    if (o.orderStatus === 'RTO' && (ful.shipmentStatus !== 'RTO' || ful.rtoStatus === 'None')) {
      lifecycleIssues.push(`${o.orderId}:rtoStatusMismatch`);
    }
    if (ful.rtoStatus !== 'None' && o.paymentMode !== 'COD') {
      lifecycleIssues.push(`${o.orderId}:prepaidCodRtoConflict`);
    }
    if (ful.shipmentStatus === 'Delivered' && (!ful.deliveryDate || ful.rtoStatus !== 'None')) {
      lifecycleIssues.push(`${o.orderId}:deliveredWithoutDateOrWithRto`);
    }
  }

  checks.push({
    id: 'DQ-06',
    name: 'Order Lifecycle & Payment–Fulfilment Combinations',
    category: 'Temporal Logic',
    severity: 'error',
    status: lifecycleIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.orders.length,
    issueCount: lifecycleIssues.length,
    summary:
      lifecycleIssues.length === 0
        ? 'Every order status aligns with fulfilment milestones and COD-only RTO rules.'
        : `Found ${lifecycleIssues.length} impossible lifecycle or payment/fulfilment transitions.`,
    sampleIds: lifecycleIssues.slice(0, 6),
  });

  // 7. Strict Customer-Initiated Return vs. Courier RTO Separation
  const separationIssues: string[] = [];
  for (const ret of dataset.returns) {
    const ful = fulfilmentByOrder.get(ret.orderId);
    const ord = orderMap.get(ret.orderId);
    if (!ful || !ord) continue;

    if (ret.returnType === 'Customer-Initiated Return') {
      if (ful.shipmentStatus !== 'Delivered' || ful.rtoStatus !== 'None' || !ful.deliveryDate) {
        separationIssues.push(`${ret.returnId}:customerReturnOnUndeliveredOrRto`);
      }
    } else if (ret.returnType === 'Courier RTO') {
      if (
        ful.shipmentStatus !== 'RTO' ||
        ful.rtoStatus === 'None' ||
        ful.deliveryDate !== null ||
        ord.paymentMode !== 'COD' ||
        ret.refundAmount !== 0
      ) {
        separationIssues.push(`${ret.returnId}:invalidCourierRtoClassification`);
      }
    }
  }

  checks.push({
    id: 'DQ-07',
    name: 'Strict Customer-Initiated Return vs. Courier RTO Separation',
    category: 'Return / RTO Separation',
    severity: 'error',
    status: separationIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.returns.length,
    issueCount: separationIssues.length,
    summary:
      separationIssues.length === 0
        ? '100% clean boundary: RTO orders never become delivered customer returns, and vice versa.'
        : `Detected ${separationIssues.length} return/RTO classification conflicts.`,
    sampleIds: separationIssues.slice(0, 6),
  });

  // 8. STAGE 2.1 — QC Inspection Completeness, Receipt & Lifecycle Reconciliation
  const qcSeenReturns = new Set<string>();
  const qcIssues: string[] = [];

  for (const qc of dataset.qcInspections) {
    if (qcSeenReturns.has(qc.returnId)) {
      qcIssues.push(`${qc.inspectionId}:duplicateQcForReturn`);
    } else {
      qcSeenReturns.add(qc.returnId);
    }
    const ret = returnMap.get(qc.returnId);
    if (!ret) {
      qcIssues.push(`${qc.inspectionId}:missingReturn`);
    } else {
      if (!ret.isPhysicallyReceived || !ret.physicalReceiptDate) {
        qcIssues.push(`${qc.inspectionId}:qcWithoutPhysicalReceipt`);
      } else if (qc.inspectionDate < ret.physicalReceiptDate) {
        qcIssues.push(`${qc.inspectionId}:qcBeforeReceipt`);
      }
      if (ret.qcLifecycleStatus !== 'QC Completed') {
        qcIssues.push(`${qc.inspectionId}:incorrectLifecycleStatus`);
      }
    }
    if (qc.recoveryValue < 0 || (qc.qcGrade === 'Non-Resellable' && qc.recoveryValue !== 0)) {
      qcIssues.push(`${qc.inspectionId}:invalidRecoveryValue`);
    }
  }

  let physicallyReceived = 0;
  let awaitingReversePickup = 0;
  let inReverseTransit = 0;
  let awaitingQc = 0;
  let qcCompleted = 0;
  let qcNotRequired = 0;
  let returnCancelledOrNotReceived = 0;
  let unexplainedMissingQc = 0;
  const sampleAwaitingQcReturnIds: string[] = [];
  const sampleInTransitReturnIds: string[] = [];
  const sampleAwaitingPickupReturnIds: string[] = [];

  for (const ret of dataset.returns) {
    const hasQc = qcByReturn.has(ret.returnId);
    if (ret.isPhysicallyReceived) physicallyReceived += 1;

    switch (ret.qcLifecycleStatus) {
      case 'QC Completed':
        qcCompleted += 1;
        if (!hasQc) {
          unexplainedMissingQc += 1;
          qcIssues.push(`${ret.returnId}:markedCompletedWithoutQcRecord`);
        }
        break;
      case 'Awaiting QC':
        awaitingQc += 1;
        if (sampleAwaitingQcReturnIds.length < 6) sampleAwaitingQcReturnIds.push(ret.returnId);
        if (hasQc) {
          qcIssues.push(`${ret.returnId}:markedAwaitingQcButHasRecord`);
        } else if (!ret.isPhysicallyReceived) {
          qcIssues.push(`${ret.returnId}:awaitingQcWithoutReceipt`);
        } else if (ret.physicalReceiptDate && ret.physicalReceiptDate < '2026-11-24') {
          // Received well before window end without QC would be an unexplained gap
          unexplainedMissingQc += 1;
          qcIssues.push(`${ret.returnId}:staleReceivedWithoutQc`);
        }
        break;
      case 'In Reverse Transit':
        inReverseTransit += 1;
        if (sampleInTransitReturnIds.length < 6) sampleInTransitReturnIds.push(ret.returnId);
        if (hasQc || ret.isPhysicallyReceived) {
          qcIssues.push(`${ret.returnId}:inTransitStateConflict`);
        }
        break;
      case 'Awaiting Reverse Pickup':
        awaitingReversePickup += 1;
        if (sampleAwaitingPickupReturnIds.length < 6) {
          sampleAwaitingPickupReturnIds.push(ret.returnId);
        }
        if (hasQc || ret.isPhysicallyReceived) {
          qcIssues.push(`${ret.returnId}:awaitingPickupStateConflict`);
        }
        break;
      case 'QC Not Required':
        qcNotRequired += 1;
        break;
      case 'Return Cancelled / Not Received':
        returnCancelledOrNotReceived += 1;
        break;
    }
  }

  const qcStateSum =
    qcCompleted +
    awaitingQc +
    inReverseTransit +
    awaitingReversePickup +
    qcNotRequired +
    returnCancelledOrNotReceived +
    unexplainedMissingQc;
  const qcIsBalanced =
    qcStateSum === dataset.returns.length &&
    qcCompleted === dataset.qcInspections.length &&
    unexplainedMissingQc === 0;

  if (!qcIsBalanced) {
    qcIssues.push(`qcReconciliationImbalance:${qcStateSum}!=${dataset.returns.length}`);
  }

  checks.push({
    id: 'DQ-08',
    name: 'QC Inspection Reference, Receipt Chronology & Completeness Reconciliation',
    category: 'QC Reconciliation',
    severity: 'error',
    status: qcIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.returns.length + dataset.qcInspections.length,
    issueCount: qcIssues.length,
    summary:
      qcIssues.length === 0
        ? `100% reconciled: ${qcCompleted.toLocaleString('en-IN')} QC completed + ${awaitingQc} awaiting QC + ${inReverseTransit} in reverse transit + ${awaitingReversePickup} awaiting pickup = ${dataset.returns.length.toLocaleString('en-IN')} returns (0 unexplained missing QC).`
        : `Found ${qcIssues.length} QC inspection reference or reconciliation discrepancies.`,
    sampleIds: qcIssues.slice(0, 6),
  });

  // 9. STAGE 2.1 — Customer Lifecycle Audit (First-Order Date & Eligible Purchase Classification)
  const ordersByCust = new Map<string, SyntheticDataset['orders']>();
  for (const o of dataset.orders) {
    const arr = ordersByCust.get(o.customerId) ?? [];
    arr.push(o);
    ordersByCust.set(o.customerId, arr);
  }

  const firstOrderDateIssues: string[] = [];
  const lifecycleClassIssues: string[] = [];
  const noEligibleCustomerIds: string[] = [];
  const sameDayCustomerIds: string[] = [];
  let firstTimeCount = 0;
  let repeatCount = 0;
  let noEligibleCount = 0;
  let preWindowCount = 0;
  let ordersBeforeFirstDateCount = 0;

  for (const cust of dataset.customers) {
    const allOrders = ordersByCust.get(cust.customerId) ?? [];
    const eligibleOrders = allOrders.filter(
      (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'RTO'
    );

    if (cust.preWindowPurchaseCount > 0) preWindowCount += 1;

    // Check earliest actual order date and orders before firstOrderDate
    if (allOrders.length > 0) {
      const earliestActual = allOrders.map((o) => o.orderDate).sort()[0];
      if (cust.firstOrderDate !== earliestActual && cust.preWindowPurchaseCount === 0) {
        firstOrderDateIssues.push(`${cust.customerId}:firstOrderDateMismatch`);
      }
      for (const o of allOrders) {
        if (o.orderDate < cust.firstOrderDate) {
          ordersBeforeFirstDateCount += 1;
          firstOrderDateIssues.push(`${cust.customerId}:${o.orderId}<firstOrderDate`);
        }
      }
    }

    const earliestEligible =
      eligibleOrders.length > 0 ? eligibleOrders.map((o) => o.orderDate).sort()[0] : null;
    if (cust.firstEligibleOrderDate !== earliestEligible) {
      firstOrderDateIssues.push(`${cust.customerId}:firstEligibleOrderDateMismatch`);
    }

    // Derive expected lifecycle status excluding Cancelled & RTO
    const totalEligible = eligibleOrders.length + cust.preWindowPurchaseCount;
    const expectedType =
      totalEligible >= 2
        ? 'Repeat'
        : totalEligible === 1
          ? 'First-Time'
          : 'No Eligible Purchase';

    if (
      cust.customerType !== expectedType ||
      cust.eligiblePurchaseCount !== eligibleOrders.length ||
      cust.totalOrderCount !== allOrders.length
    ) {
      lifecycleClassIssues.push(`${cust.customerId}:expected=${expectedType},got=${cust.customerType}`);
    }

    if (cust.customerType === 'First-Time') firstTimeCount += 1;
    else if (cust.customerType === 'Repeat') repeatCount += 1;
    else {
      noEligibleCount += 1;
      noEligibleCustomerIds.push(cust.customerId);
    }

    // Multiple eligible purchases on the same date
    const perDate = new Map<string, number>();
    for (const o of eligibleOrders) {
      perDate.set(o.orderDate, (perDate.get(o.orderDate) ?? 0) + 1);
    }
    if ([...perDate.values()].some((cnt) => cnt > 1)) {
      sameDayCustomerIds.push(cust.customerId);
    }
  }

  checks.push({
    id: 'DQ-13',
    name: 'Customer First-Order Date & Pre-First-Order Consistency',
    category: 'Customer Lifecycle',
    severity: 'error',
    status: firstOrderDateIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.customers.length + dataset.orders.length,
    issueCount: firstOrderDateIssues.length,
    summary:
      firstOrderDateIssues.length === 0
        ? `All ${dataset.customers.length.toLocaleString('en-IN')} customers match earliest actual & eligible order dates with 0 orders preceding firstOrderDate.`
        : `Found ${firstOrderDateIssues.length} first-order date inconsistencies.`,
    sampleIds: firstOrderDateIssues.slice(0, 6),
  });

  checks.push({
    id: 'DQ-14',
    name: 'Customer First-Time / Repeat Classification Consistency (Excl. Cancelled & RTO)',
    category: 'Customer Lifecycle',
    severity: 'error',
    status: lifecycleClassIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.customers.length,
    issueCount: lifecycleClassIssues.length,
    summary:
      lifecycleClassIssues.length === 0
        ? `All ${dataset.customers.length.toLocaleString('en-IN')} customer lifecycle classifications reconcile strictly to eligible purchases (${firstTimeCount} First-Time, ${repeatCount} Repeat, ${noEligibleCount} No Eligible Purchase as of ${dataset.metadata.lifecycleAsOfDate}).`
        : `Detected ${lifecycleClassIssues.length} customer lifecycle classification discrepancies.`,
    sampleIds: lifecycleClassIssues.slice(0, 6),
  });

  // 10. STAGE 2.1 — Return & Order Grain Validation (Order vs. Line-Item vs. Unit)
  const customerReturns = dataset.returns.filter(
    (r) => r.returnType === 'Customer-Initiated Return'
  );
  const courierRtos = dataset.returns.filter((r) => r.returnType === 'Courier RTO');

  const custRetLinesByOrder = new Map<string, number>();
  const custRetUnitsByOrder = new Map<string, number>();
  for (const r of customerReturns) {
    custRetLinesByOrder.set(r.orderId, (custRetLinesByOrder.get(r.orderId) ?? 0) + 1);
    custRetUnitsByOrder.set(
      r.orderId,
      (custRetUnitsByOrder.get(r.orderId) ?? 0) + r.returnedQuantity
    );
  }

  const rtoLinesByOrder = new Map<string, number>();
  for (const r of courierRtos) {
    rtoLinesByOrder.set(r.orderId, (rtoLinesByOrder.get(r.orderId) ?? 0) + 1);
  }

  const multiLineReturnedOrderIds = [...custRetLinesByOrder.entries()]
    .filter(([, count]) => count > 1)
    .map(([orderId]) => orderId);
  const multiLineRtoOrderIds = [...rtoLinesByOrder.entries()]
    .filter(([, count]) => count > 1)
    .map(([orderId]) => orderId);

  const partiallyReturnedOrdersList = dataset.orders.filter(
    (o) => o.orderStatus === 'Partially Returned'
  );

  const grainIssues: string[] = [];
  for (const o of partiallyReturnedOrdersList) {
    const orderedUnits = lineSumsByOrder.get(o.orderId)?.totalQty ?? 0;
    const returnedUnits = custRetUnitsByOrder.get(o.orderId) ?? 0;
    if (returnedUnits <= 0 || returnedUnits >= orderedUnits) {
      grainIssues.push(`${o.orderId}:invalidPartialReturnUnits(${returnedUnits}/${orderedUnits})`);
    }
  }
  const distinctCustReturnOrders = custRetLinesByOrder.size;
  const custReturnUnits = customerReturns.reduce((s, r) => s + r.returnedQuantity, 0);
  const distinctRtoOrders = rtoLinesByOrder.size;
  const rtoReturnUnits = courierRtos.reduce((s, r) => s + r.returnedQuantity, 0);

  if (
    distinctCustReturnOrders > customerReturns.length ||
    customerReturns.length > custReturnUnits ||
    distinctRtoOrders > courierRtos.length ||
    courierRtos.length > rtoReturnUnits
  ) {
    grainIssues.push('grainHierarchyViolation');
  }

  checks.push({
    id: 'DQ-15',
    name: 'Return Grain Integrity (Order vs. Line-Item vs. Unit Grain)',
    category: 'Return Grain',
    severity: 'error',
    status: grainIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.returns.length + partiallyReturnedOrdersList.length,
    issueCount: grainIssues.length,
    summary:
      grainIssues.length === 0
        ? `Grain boundaries verified: ${distinctCustReturnOrders} unique returned orders across ${customerReturns.length} returned line items (${multiLineReturnedOrderIds.length} multi-line returned orders, ${partiallyReturnedOrdersList.length} partial returns) and ${custReturnUnits} units.`
        : `Found ${grainIssues.length} return grain or partial-return invariant errors.`,
    sampleIds: grainIssues.slice(0, 6),
  });

  // 11. STAGE 2.1 — Attribution 9-Way Classification Integrity
  const attrCounts = new Map<AttributionClassification, { count: number; sampleId: string | null }>();
  for (const cls of ATTRIBUTION_CLASSIFICATION_ORDER) {
    attrCounts.set(cls, { count: 0, sampleId: null });
  }

  const attrClassIssues: string[] = [];
  let missingUtmMisclassifiedAsOrganic = 0;
  let unresolvedMisclassifiedAsOrganic = 0;

  for (const a of dataset.attributions) {
    const bucket = attrCounts.get(a.attributionClassification);
    if (!bucket) {
      attrClassIssues.push(`${a.attributionId}:unknownClassification`);
    } else {
      bucket.count += 1;
      if (!bucket.sampleId) bucket.sampleId = a.attributionId;
    }

    if (
      a.trackingCoverageStatus === 'Missing UTM' &&
      (a.attributionClassification === 'Organic' || a.attributionClassification !== 'Missing UTM')
    ) {
      missingUtmMisclassifiedAsOrganic += 1;
      attrClassIssues.push(`${a.attributionId}:missingUtmMisclassified`);
    }
    if (
      a.trackingCoverageStatus === 'Unresolved' &&
      (a.attributionClassification === 'Organic' ||
        a.attributionClassification !== 'Unknown / Unresolved')
    ) {
      unresolvedMisclassifiedAsOrganic += 1;
      attrClassIssues.push(`${a.attributionId}:unresolvedMisclassified`);
    }
  }

  const attrBuckets: AttributionClassificationBucket[] = ATTRIBUTION_CLASSIFICATION_ORDER.map(
    (cls) => {
      const entry = attrCounts.get(cls)!;
      return {
        classification: cls,
        count: entry.count,
        percentage: Number(((entry.count / dataset.attributions.length) * 100).toFixed(1)),
        sampleAttributionId: entry.sampleId,
      };
    }
  );
  const attrSum = attrBuckets.reduce((s, b) => s + b.count, 0);
  const attrSumReconciles = attrSum === dataset.attributions.length;
  if (!attrSumReconciles) {
    attrClassIssues.push(`attributionSumMismatch:${attrSum}!=${dataset.attributions.length}`);
  }

  checks.push({
    id: 'DQ-16',
    name: 'Attribution 9-Category Classification & Missing-UTM Guardrail',
    category: 'Attribution Classification',
    severity: 'error',
    status: attrClassIssues.length === 0 ? 'passed' : 'failed',
    recordsChecked: dataset.attributions.length,
    issueCount: attrClassIssues.length,
    summary:
      attrClassIssues.length === 0
        ? `All ${dataset.attributions.length.toLocaleString('en-IN')} attribution records reconcile across 9 explicit classifications with 0 Missing UTM or Unresolved records mislabelled as Organic.`
        : `Found ${attrClassIssues.length} attribution classification violations.`,
    sampleIds: attrClassIssues.slice(0, 6),
  });

  // 12. WARNING CHECK: Customers With Zero Eligible Purchases (Cancelled/RTO only)
  checks.push({
    id: 'DQ-17',
    name: 'Customers With No Eligible Purchases (Cancelled / RTO Only)',
    category: 'Customer Lifecycle',
    severity: 'warning',
    status: noEligibleCustomerIds.length > 0 ? 'warning' : 'passed',
    recordsChecked: dataset.customers.length,
    issueCount: noEligibleCustomerIds.length,
    summary: `${noEligibleCustomerIds.length} customers placed only Cancelled or COD RTO orders and are explicitly classified as "No Eligible Purchase" rather than First-Time or Repeat.`,
    sampleIds: noEligibleCustomerIds.slice(0, 6),
  });

  // 13. WARNING CHECK: Multiple Eligible Purchases Occurring on the Same Date
  checks.push({
    id: 'DQ-18',
    name: 'Same-Day Multiple Eligible Purchases Audit',
    category: 'Customer Lifecycle',
    severity: 'warning',
    status: sameDayCustomerIds.length > 0 ? 'warning' : 'passed',
    recordsChecked: dataset.customers.length,
    issueCount: sameDayCustomerIds.length,
    summary: `${sameDayCustomerIds.length} customers placed ≥2 eligible orders on the exact same calendar date (valid repeat/multi-basket behaviour surfaced for cohort awareness).`,
    sampleIds: sameDayCustomerIds.slice(0, 6),
  });

  // 14. WARNING CHECK: Missing, Unresolved & Partial UTM Attribution Coverage
  const missingUtmIds = dataset.attributions
    .filter((a) => a.attributionClassification === 'Missing UTM')
    .map((a) => a.attributionId);
  const unresolvedIds = dataset.attributions
    .filter((a) => a.attributionClassification === 'Unknown / Unresolved')
    .map((a) => a.attributionId);
  const partialUtmIds = dataset.attributions
    .filter((a) => a.attributionClassification === 'Partial UTM')
    .map((a) => a.attributionId);

  checks.push({
    id: 'DQ-09',
    name: 'Marketing Attribution & UTM Tracking Gaps',
    category: 'Data Completeness',
    severity: 'warning',
    status: missingUtmIds.length + unresolvedIds.length + partialUtmIds.length > 0 ? 'warning' : 'passed',
    recordsChecked: dataset.attributions.length,
    issueCount: missingUtmIds.length + unresolvedIds.length + partialUtmIds.length,
    summary: `${missingUtmIds.length.toLocaleString('en-IN')} Missing UTM, ${unresolvedIds.length.toLocaleString('en-IN')} Unknown / Unresolved, and ${partialUtmIds.length.toLocaleString('en-IN')} Partial UTM orders. Classified as realistic business warnings (never folded into Organic).`,
    sampleIds: [...missingUtmIds.slice(0, 2), ...unresolvedIds.slice(0, 2), ...partialUtmIds.slice(0, 2)],
  });

  // 15. WARNING CHECK: Support Tickets Without Order Reference
  const unlinkedTickets = dataset.supportTickets
    .filter((t) => t.orderId === null)
    .map((t) => t.ticketId);

  checks.push({
    id: 'DQ-10',
    name: 'Support Tickets Missing Order Reference',
    category: 'Data Completeness',
    severity: 'warning',
    status: unlinkedTickets.length > 0 ? 'warning' : 'passed',
    recordsChecked: dataset.supportTickets.length,
    issueCount: unlinkedTickets.length,
    summary: `${unlinkedTickets.length.toLocaleString('en-IN')} of ${dataset.supportTickets.length.toLocaleString('en-IN')} support tickets omit orderId (pre-purchase or unlinked WhatsApp/DM inquiries).`,
    sampleIds: unlinkedTickets.slice(0, 6),
  });

  // 16. WARNING CHECK: Product Laptop Compatibility Claim Consistency (Creatives + Content Versions)
  const claimMismatchIds: string[] = [];
  for (const crv of dataset.creatives) {
    const prod = productMap.get(crv.productId);
    if (prod && crv.advertisedLaptopClaim !== prod.officialLaptopCompatibility) {
      claimMismatchIds.push(crv.creativeId);
    }
  }
  for (const pcv of dataset.productContentVersions) {
    const prod = productMap.get(pcv.productId);
    if (prod && pcv.advertisedLaptopCompatibility !== prod.officialLaptopCompatibility) {
      claimMismatchIds.push(pcv.contentVersionId);
    }
  }

  checks.push({
    id: 'DQ-11',
    name: 'Laptop Compatibility Claim Consistency (Ads & Channel PDPs)',
    category: 'Claim Consistency',
    severity: 'warning',
    status: claimMismatchIds.length > 0 ? 'warning' : 'passed',
    recordsChecked: dataset.creatives.length + dataset.productContentVersions.length,
    issueCount: claimMismatchIds.length,
    summary:
      claimMismatchIds.length > 0
        ? `Detected ${claimMismatchIds.length} synthetic creative/listing claims contradicting official SKU laptop specs (e.g., 16-inch claim vs. 15.6-inch spec).`
        : 'All advertised laptop claims match official SKU specifications.',
    sampleIds: claimMismatchIds.slice(0, 6),
  });

  // 17. WARNING CHECK: Outdated or Incomplete Product Channel Content
  const contentGapIds = dataset.productContentVersions
    .filter(
      (pcv) =>
        pcv.claimConsistencyStatus === 'Outdated Listing' ||
        pcv.claimConsistencyStatus === 'Incomplete Content' ||
        pcv.dimensionsVisibility === 'Missing'
    )
    .map((pcv) => pcv.contentVersionId);

  checks.push({
    id: 'DQ-12',
    name: 'Channel Product Content Freshness & Dimensions Completeness',
    category: 'Claim Consistency',
    severity: 'warning',
    status: contentGapIds.length > 0 ? 'warning' : 'passed',
    recordsChecked: dataset.productContentVersions.length,
    issueCount: contentGapIds.length,
    summary:
      contentGapIds.length > 0
        ? `${contentGapIds.length} channel listings are flagged as outdated or missing explicit dimension specifications (including illustrative Myntra listings).`
        : 'All product content versions are current and complete.',
    sampleIds: contentGapIds.slice(0, 6),
  });

  // Missing-field & intentional warning summary cards
  const missingCreativeCount = dataset.attributions.filter((a) => a.creativeId === null).length;
  const missingTicketProductCount = dataset.supportTickets.filter((t) => t.productId === null).length;

  const missingFieldStats: MissingFieldStat[] = [
    {
      id: 'MF-01',
      entity: 'attributions',
      entityLabel: 'Attribution',
      field: 'source / medium (Missing UTM)',
      missingCount: missingUtmIds.length,
      totalRecords: dataset.attributions.length,
      percentage: Number(((missingUtmIds.length / dataset.attributions.length) * 100).toFixed(1)),
      classification: 'Intentional Business Warning',
      note: 'Orders with lost UTM parameters; explicitly separated from Organic and Unknown/Unresolved.',
    },
    {
      id: 'MF-02',
      entity: 'attributions',
      entityLabel: 'Attribution',
      field: 'creativeId (Unattributed / Partial / Non-Paid)',
      missingCount: missingCreativeCount,
      totalRecords: dataset.attributions.length,
      percentage: Number(((missingCreativeCount / dataset.attributions.length) * 100).toFixed(1)),
      classification: 'Intentional Business Warning',
      note: 'Includes Direct, Organic, Corporate, Missing UTM, Unknown/Unresolved, and Partial UTM orders.',
    },
    {
      id: 'MF-03',
      entity: 'supportTickets',
      entityLabel: 'Support Tickets',
      field: 'orderId',
      missingCount: unlinkedTickets.length,
      totalRecords: dataset.supportTickets.length,
      percentage: Number(((unlinkedTickets.length / dataset.supportTickets.length) * 100).toFixed(1)),
      classification: 'Intentional Business Warning',
      note: 'Pre-purchase questions and WhatsApp/Instagram DMs submitted without an order number.',
    },
    {
      id: 'MF-04',
      entity: 'supportTickets',
      entityLabel: 'Support Tickets',
      field: 'productId',
      missingCount: missingTicketProductCount,
      totalRecords: dataset.supportTickets.length,
      percentage: Number(((missingTicketProductCount / dataset.supportTickets.length) * 100).toFixed(1)),
      classification: 'Intentional Business Warning',
      note: 'General unlinked inquiries where no specific SKU was identified.',
    },
    {
      id: 'MF-05',
      entity: 'productContentVersions',
      entityLabel: 'Product Content Versions',
      field: 'Outdated / Incomplete Channel Listings',
      missingCount: contentGapIds.length,
      totalRecords: dataset.productContentVersions.length,
      percentage: Number(
        ((contentGapIds.length / dataset.productContentVersions.length) * 100).toFixed(1)
      ),
      classification: 'Content / Claim Warning',
      note: 'Listings with legacy imagery or missing dimension tables (e.g., illustrative Myntra SKUs).',
    },
    {
      id: 'MF-06',
      entity: 'creatives',
      entityLabel: 'Creatives & Channel PDPs',
      field: 'Laptop Compatibility Claim Mismatch',
      missingCount: claimMismatchIds.length,
      totalRecords: dataset.creatives.length + dataset.productContentVersions.length,
      percentage: Number(
        (
          (claimMismatchIds.length /
            (dataset.creatives.length + dataset.productContentVersions.length)) *
          100
        ).toFixed(1)
      ),
      classification: 'Content / Claim Warning',
      note: 'Synthetic examples advertising up to 16 inches against official 15.6-inch Commuter 28L spec.',
    },
  ];

  // Eligible delivered & dispatched COD totals for Return Grain Reconciliation
  const eligibleDeliveredOrders = dataset.fulfilments.filter(
    (f) => f.shipmentStatus === 'Delivered' && f.rtoStatus === 'None'
  ).length;
  const dispatchedCodOrders = dataset.orders.filter((o) => {
    const ful = fulfilmentByOrder.get(o.orderId);
    return o.paymentMode === 'COD' && ful && ful.dispatchDate !== null;
  }).length;

  const integrityAudit: DataIntegrityAuditReport = {
    datasetVersion: dataset.metadata.datasetVersion,
    lifecycleAsOfDate: dataset.metadata.lifecycleAsOfDate,
    customerLifecycle: {
      totalCustomersAudited: dataset.customers.length,
      firstTimeCustomers: firstTimeCount,
      repeatCustomers: repeatCount,
      noEligiblePurchaseCustomers: noEligibleCount,
      customersWithPreWindowHistory: preWindowCount,
      sameDayMultiPurchaseCustomers: sameDayCustomerIds.length,
      firstOrderDateDiscrepancies: firstOrderDateIssues.length,
      classificationDiscrepancies: lifecycleClassIssues.length,
      ordersBeforeFirstOrderDate: ordersBeforeFirstDateCount,
      sampleNoEligibleCustomerIds: noEligibleCustomerIds.slice(0, 6),
      sampleSameDayCustomerIds: sameDayCustomerIds.slice(0, 6),
    },
    qcReconciliation: {
      totalReturnRecords: dataset.returns.length,
      customerInitiatedReturns: customerReturns.length,
      courierRtos: courierRtos.length,
      physicallyReceived,
      awaitingReversePickup,
      inReverseTransit,
      awaitingQc,
      qcCompleted,
      qcNotRequired,
      returnCancelledOrNotReceived,
      unexplainedMissingQc,
      isBalanced: qcIsBalanced,
      sampleAwaitingQcReturnIds,
      sampleInTransitReturnIds,
      sampleAwaitingPickupReturnIds,
    },
    returnGrain: {
      eligibleDeliveredOrders,
      dispatchedCodOrders,
      customerInitiatedDistinctOrders: distinctCustReturnOrders,
      customerInitiatedLineItems: customerReturns.length,
      customerInitiatedUnits: custReturnUnits,
      customerMultiLineReturnedOrders: multiLineReturnedOrderIds.length,
      partiallyReturnedOrders: partiallyReturnedOrdersList.length,
      courierRtoDistinctOrders: distinctRtoOrders,
      courierRtoLineItems: courierRtos.length,
      courierRtoUnits: rtoReturnUnits,
      courierMultiLineRtoOrders: multiLineRtoOrderIds.length,
      grainIntegrityPassed: grainIssues.length === 0,
      sampleMultiLineReturnedOrderIds: multiLineReturnedOrderIds.slice(0, 6),
      samplePartiallyReturnedOrderIds: partiallyReturnedOrdersList
        .slice(0, 6)
        .map((o) => o.orderId),
    },
    attributionAudit: {
      totalAttributionRecords: dataset.attributions.length,
      buckets: attrBuckets,
      missingUtmMisclassifiedAsOrganic,
      unresolvedMisclassifiedAsOrganic,
      sumReconciles: attrSumReconciles,
    },
  };

  const passedChecks = checks.filter((c) => c.status === 'passed').length;
  const failedChecks = checks.filter((c) => c.status === 'failed').length;
  const warningChecks = checks.filter((c) => c.status === 'warning').length;

  const totalErrorIssues = checks
    .filter((c) => c.severity === 'error')
    .reduce((sum, c) => sum + c.issueCount, 0);
  const totalWarningIssues = checks
    .filter((c) => c.severity === 'warning')
    .reduce((sum, c) => sum + c.issueCount, 0);

  const fkCheck = checks.find((c) => c.id === 'DQ-02');
  const referentialIntegrityStatus =
    fkCheck && fkCheck.status === 'passed' ? 'Intact' : 'Broken';

  const overallStatus =
    failedChecks > 0
      ? 'Failed'
      : warningChecks > 0
        ? 'Passed with Warnings'
        : 'Passed';

  return {
    evaluatedAt: SYNTHETIC_GENERATION_TIMESTAMP,
    seedVersion: dataset.metadata.seedVersion,
    datasetVersion: dataset.metadata.datasetVersion,
    overallStatus,
    referentialIntegrityStatus,
    totalRecordsChecked: dataset.metadata.totalRecordCount,
    totalChecks: checks.length,
    passedChecks,
    failedChecks,
    warningChecks,
    totalErrorIssues,
    totalWarningIssues,
    checks,
    missingFieldStats,
    integrityAudit,
  };
}
