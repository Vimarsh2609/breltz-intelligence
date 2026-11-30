import type {
  Attribution,
  Campaign,
  Creative,
  Customer,
  Fulfilment,
  Order,
  OrderLineItem,
  Product,
  ProductContentVersion,
  QcInspection,
  ReturnRecord,
  ReverseLogistics,
  SupportTicket,
  SyntheticDataset,
} from '../data';
import { SYNTHETIC_WINDOW_END, SYNTHETIC_WINDOW_START } from '../data';
import { parseIsoDate, toIsoDate } from '../utils/dateRange';
import type { AnalyticsDateWindow, AnalyticsFilterState } from './metrics.types';

/**
 * Pre-indexed relational view of a SyntheticDataset so every analytics query
 * operates in O(1) lookup time without repeated scans during React renders.
 */
export interface IndexedDataset {
  dataset: SyntheticDataset;
  sampleScaleFactor: number;
  fullDatasetNetOrderValue: number;
  customerById: Map<string, Customer>;
  productById: Map<string, Product>;
  orderById: Map<string, Order>;
  campaignById: Map<string, Campaign>;
  creativeById: Map<string, Creative>;
  fulfilmentByOrderId: Map<string, Fulfilment>;
  attributionByOrderId: Map<string, Attribution>;
  lineItemsByOrderId: Map<string, OrderLineItem[]>;
  lineItemById: Map<string, OrderLineItem>;
  returnsByOrderId: Map<string, ReturnRecord[]>;
  returnByLineItemId: Map<string, ReturnRecord>;
  qcByReturnId: Map<string, QcInspection>;
  reverseLogisticsByReturnId: Map<string, ReverseLogistics>;
  creativesByCampaignId: Map<string, Creative[]>;
  creativesByProductId: Map<string, Creative[]>;
  contentByProductId: Map<string, ProductContentVersion[]>;
  ticketsByCustomerId: Map<string, SupportTicket[]>;
  ordersByCustomerId: Map<string, Order[]>;
}

/** Discovery-call annual revenue reference used exclusively for explicit sample-scale spend alignment (FIN-ASSUMP-01). */
export const ANNUAL_REFERENCE_REVENUE_INR = 380_000_000;

export function buildIndexedDataset(dataset: SyntheticDataset): IndexedDataset {
  const customerById = new Map(dataset.customers.map((c) => [c.customerId, c]));
  const productById = new Map(dataset.products.map((p) => [p.productId, p]));
  const orderById = new Map(dataset.orders.map((o) => [o.orderId, o]));
  const campaignById = new Map(dataset.campaigns.map((c) => [c.campaignId, c]));
  const creativeById = new Map(dataset.creatives.map((c) => [c.creativeId, c]));
  const fulfilmentByOrderId = new Map(dataset.fulfilments.map((f) => [f.orderId, f]));
  const attributionByOrderId = new Map(dataset.attributions.map((a) => [a.orderId, a]));
  const lineItemById = new Map(dataset.orderLineItems.map((li) => [li.lineItemId, li]));
  const returnByLineItemId = new Map(dataset.returns.map((r) => [r.lineItemId, r]));
  const qcByReturnId = new Map(dataset.qcInspections.map((q) => [q.returnId, q]));
  const reverseLogisticsByReturnId = new Map(
    dataset.reverseLogistics.map((rl) => [rl.returnId, rl])
  );

  const lineItemsByOrderId = new Map<string, OrderLineItem[]>();
  for (const li of dataset.orderLineItems) {
    const arr = lineItemsByOrderId.get(li.orderId) ?? [];
    arr.push(li);
    lineItemsByOrderId.set(li.orderId, arr);
  }

  const returnsByOrderId = new Map<string, ReturnRecord[]>();
  for (const r of dataset.returns) {
    const arr = returnsByOrderId.get(r.orderId) ?? [];
    arr.push(r);
    returnsByOrderId.set(r.orderId, arr);
  }

  const creativesByCampaignId = new Map<string, Creative[]>();
  const creativesByProductId = new Map<string, Creative[]>();
  for (const crv of dataset.creatives) {
    const cArr = creativesByCampaignId.get(crv.campaignId) ?? [];
    cArr.push(crv);
    creativesByCampaignId.set(crv.campaignId, cArr);

    const pArr = creativesByProductId.get(crv.productId) ?? [];
    pArr.push(crv);
    creativesByProductId.set(crv.productId, pArr);
  }

  const contentByProductId = new Map<string, ProductContentVersion[]>();
  for (const pcv of dataset.productContentVersions) {
    const arr = contentByProductId.get(pcv.productId) ?? [];
    arr.push(pcv);
    contentByProductId.set(pcv.productId, arr);
  }

  const ticketsByCustomerId = new Map<string, SupportTicket[]>();
  for (const t of dataset.supportTickets) {
    const arr = ticketsByCustomerId.get(t.customerId) ?? [];
    arr.push(t);
    ticketsByCustomerId.set(t.customerId, arr);
  }

  const ordersByCustomerId = new Map<string, Order[]>();
  for (const o of dataset.orders) {
    const arr = ordersByCustomerId.get(o.customerId) ?? [];
    arr.push(o);
    ordersByCustomerId.set(o.customerId, arr);
  }

  const fullDatasetNetOrderValue = dataset.orders.reduce((sum, o) => sum + o.netOrderValue, 0);
  const sampleScaleFactor =
    fullDatasetNetOrderValue > 0 ? fullDatasetNetOrderValue / ANNUAL_REFERENCE_REVENUE_INR : 1;

  return {
    dataset,
    sampleScaleFactor,
    fullDatasetNetOrderValue,
    customerById,
    productById,
    orderById,
    campaignById,
    creativeById,
    fulfilmentByOrderId,
    attributionByOrderId,
    lineItemsByOrderId,
    lineItemById,
    returnsByOrderId,
    returnByLineItemId,
    qcByReturnId,
    reverseLogisticsByReturnId,
    creativesByCampaignId,
    creativesByProductId,
    contentByProductId,
    ticketsByCustomerId,
    ordersByCustomerId,
  };
}

export interface FilteredAnalyticsSlice {
  orders: Order[];
  orderIds: Set<string>;
  lineItems: OrderLineItem[];
  returns: ReturnRecord[];
  tickets: SupportTicket[];
  /** True when a line-item/product or return-level filter restricts line items inside multi-line orders. */
  hasLineLevelFilter: boolean;
}

function isActiveFilter(value: string | undefined): value is string {
  return Boolean(value && value !== 'all');
}

/**
 * Applies all 16 supported analytics dimensions consistently so Commerce,
 * Returns, Marketing, Products, Operations, and Contribution Margin operate on
 * the exact same filtered population.
 */
export function filterDatasetSlice(
  indexed: IndexedDataset,
  filters: AnalyticsFilterState
): FilteredAnalyticsSlice {
  const { dateWindow } = filters;
  const hasProductFilter =
    isActiveFilter(filters.productId) ||
    isActiveFilter(filters.productLine) ||
    isActiveFilter(filters.productVariant) ||
    isActiveFilter(filters.colour) ||
    isActiveFilter(filters.category);
  const hasReturnFilter =
    isActiveFilter(filters.returnType) ||
    isActiveFilter(filters.returnReason) ||
    isActiveFilter(filters.qcGrade);

  const lineMatchesProduct = (li: OrderLineItem): boolean => {
    const p = indexed.productById.get(li.productId);
    if (!p) return false;
    if (isActiveFilter(filters.productId) && p.productId !== filters.productId) return false;
    if (isActiveFilter(filters.productLine) && p.productLine !== filters.productLine) return false;
    if (isActiveFilter(filters.productVariant) && p.variant !== filters.productVariant) return false;
    if (isActiveFilter(filters.colour) && p.colour !== filters.colour) return false;
    if (isActiveFilter(filters.category) && p.category !== filters.category) return false;
    return true;
  };

  const returnMatchesFilter = (ret: ReturnRecord): boolean => {
    if (isActiveFilter(filters.returnType) && ret.returnType !== filters.returnType) return false;
    if (isActiveFilter(filters.returnReason) && ret.returnReasonCategory !== filters.returnReason) {
      return false;
    }
    if (isActiveFilter(filters.qcGrade)) {
      const qc = indexed.qcByReturnId.get(ret.returnId);
      if (!qc || qc.qcGrade !== filters.qcGrade) return false;
    }
    return true;
  };

  const matchedOrders: Order[] = [];
  const matchedOrderIds = new Set<string>();
  const matchedLineItems: OrderLineItem[] = [];
  const matchedReturns: ReturnRecord[] = [];

  for (const order of indexed.dataset.orders) {
    // 1. Date window filter (inclusive ISO YYYY-MM-DD comparison)
    if (order.orderDate < dateWindow.startDate || order.orderDate > dateWindow.endDate) continue;

    // 2. Order-level dimension filters
    if (isActiveFilter(filters.channel) && order.channel !== filters.channel) continue;
    if (isActiveFilter(filters.paymentMode) && order.paymentMode !== filters.paymentMode) continue;
    if (isActiveFilter(filters.city) && order.city !== filters.city) continue;
    if (isActiveFilter(filters.state) && order.state !== filters.state) continue;

    // 3. Customer-level dimension filter
    if (isActiveFilter(filters.customerType)) {
      const cust = indexed.customerById.get(order.customerId);
      if (!cust || cust.customerType !== filters.customerType) continue;
    }

    // 4. Attribution / Platform / Campaign / Creative / Creator filters
    const attr = indexed.attributionByOrderId.get(order.orderId);
    const resolvedCampId = attr?.campaignId ?? order.campaignId;
    if (isActiveFilter(filters.platform)) {
      const camp = resolvedCampId ? indexed.campaignById.get(resolvedCampId) : undefined;
      if (!camp || camp.platform !== filters.platform) continue;
    }
    if (isActiveFilter(filters.campaignId)) {
      if (attr?.campaignId !== filters.campaignId && order.campaignId !== filters.campaignId) {
        continue;
      }
    }
    if (isActiveFilter(filters.creativeId)) {
      if (attr?.creativeId !== filters.creativeId) continue;
    }
    if (isActiveFilter(filters.creatorName)) {
      const crv = attr?.creativeId ? indexed.creativeById.get(attr.creativeId) : undefined;
      if (!crv || crv.creatorName !== filters.creatorName) continue;
    }
    if (isActiveFilter(filters.attributionClassification)) {
      if (attr?.attributionClassification !== filters.attributionClassification) continue;
    }

    // 5. Product / Line-item filtering
    const orderLines = indexed.lineItemsByOrderId.get(order.orderId) ?? [];
    const qualifyingLines = hasProductFilter
      ? orderLines.filter(lineMatchesProduct)
      : orderLines;

    if (hasProductFilter && qualifyingLines.length === 0) continue;

    // 6. Return-level filtering (enforce inclusive [startDate, endDate] on returnInitiatedDate)
    const orderReturns = indexed.returnsByOrderId.get(order.orderId) ?? [];
    const qualifyingLineIds = new Set(qualifyingLines.map((l) => l.lineItemId));
    const returnsForLines = orderReturns.filter(
      (r) =>
        qualifyingLineIds.has(r.lineItemId) &&
        r.returnInitiatedDate >= dateWindow.startDate &&
        r.returnInitiatedDate <= dateWindow.endDate
    );
    const qualifyingReturns = hasReturnFilter
      ? returnsForLines.filter(returnMatchesFilter)
      : returnsForLines;

    if (hasReturnFilter && qualifyingReturns.length === 0) continue;

    matchedOrders.push(order);
    matchedOrderIds.add(order.orderId);
    for (const li of qualifyingLines) matchedLineItems.push(li);
    for (const ret of qualifyingReturns) matchedReturns.push(ret);
  }

  // Filter support tickets within date window + matching customer/order/product/channel dimensions
  const matchedTickets = indexed.dataset.supportTickets.filter((t) => {
    if (t.ticketDate < dateWindow.startDate || t.ticketDate > dateWindow.endDate) return false;
    if (t.orderId) {
      const linkedOrder = indexed.orderById.get(t.orderId);
      if (linkedOrder) {
        if (isActiveFilter(filters.channel) && linkedOrder.channel !== filters.channel) return false;
        if (isActiveFilter(filters.city) && linkedOrder.city !== filters.city) return false;
        if (isActiveFilter(filters.state) && linkedOrder.state !== filters.state) return false;
      }
    } else if (
      isActiveFilter(filters.channel) ||
      isActiveFilter(filters.city) ||
      isActiveFilter(filters.state)
    ) {
      // Unlinked tickets carry no order-channel or order-geography; exclude when order-level channel/geo filter is active
      return false;
    }
    if (isActiveFilter(filters.customerType)) {
      const cust = indexed.customerById.get(t.customerId);
      if (!cust || cust.customerType !== filters.customerType) return false;
    }
    if (hasProductFilter) {
      if (!t.productId) return false;
      const prod = indexed.productById.get(t.productId);
      if (!prod) return false;
      if (isActiveFilter(filters.productId) && prod.productId !== filters.productId) return false;
      if (isActiveFilter(filters.productLine) && prod.productLine !== filters.productLine) return false;
      if (isActiveFilter(filters.colour) && prod.colour !== filters.colour) return false;
      if (isActiveFilter(filters.category) && prod.category !== filters.category) return false;
    }
    return true;
  });

  return {
    orders: matchedOrders,
    orderIds: matchedOrderIds,
    lineItems: matchedLineItems,
    returns: matchedReturns,
    tickets: matchedTickets,
    hasLineLevelFilter: hasProductFilter || hasReturnFilter,
  };
}

/**
 * Counts inclusive calendar days between two YYYY-MM-DD ISO dates.
 */
export function countInclusiveDays(startIso: string, endIso: string): number {
  const s = parseIsoDate(startIso);
  const e = parseIsoDate(endIso);
  if (!s || !e || s.getTime() > e.getTime()) return 0;
  return Math.round((e.getTime() - s.getTime()) / 86_400_000) + 1;
}

/**
 * Computes the exact calendar overlap fraction of a campaign's active window
 * against the selected reporting window so campaign spend is never over-counted
 * or duplicated.
 */
export function computeCampaignWindowOverlapRatio(
  campaignStart: string,
  campaignEnd: string,
  windowStart: string,
  windowEnd: string
): number {
  const totalDays = countInclusiveDays(campaignStart, campaignEnd);
  if (totalDays <= 0) return 0;
  const overlapStart = campaignStart > windowStart ? campaignStart : windowStart;
  const overlapEnd = campaignEnd < windowEnd ? campaignEnd : windowEnd;
  const overlapDays = countInclusiveDays(overlapStart, overlapEnd);
  if (overlapDays <= 0) return 0;
  return Math.min(1, overlapDays / totalDays);
}

/**
 * Computes an aligned, equal-length prior comparison window.
 * Explicitly marks comparison unavailable if the current window extends beyond
 * the dataset bounds or if the full equal-length prior window precedes the
 * dataset start date (never compares incomplete windows as if complete).
 */
export function computeComparablePriorWindow(
  current: AnalyticsDateWindow,
  datasetStart: string = SYNTHETIC_WINDOW_START,
  datasetEnd: string = SYNTHETIC_WINDOW_END
): {
  comparableWindowAvailable: boolean;
  previousWindow: AnalyticsDateWindow | null;
  incompletenessNote: string | null;
} {
  const curStart = parseIsoDate(current.startDate);
  const curEnd = parseIsoDate(current.endDate);
  if (!curStart || !curEnd || curStart.getTime() > curEnd.getTime()) {
    return {
      comparableWindowAvailable: false,
      previousWindow: null,
      incompletenessNote: 'Invalid date window.',
    };
  }

  if (current.endDate > datasetEnd) {
    return {
      comparableWindowAvailable: false,
      previousWindow: null,
      incompletenessNote: `Selected window ends after synthetic dataset boundary (${datasetEnd}); incomplete period comparison disabled.`,
    };
  }

  const lengthDays = countInclusiveDays(current.startDate, current.endDate);
  const prevEndDate = new Date(curStart);
  prevEndDate.setDate(prevEndDate.getDate() - 1);
  const prevStartDate = new Date(prevEndDate);
  prevStartDate.setDate(prevStartDate.getDate() - (lengthDays - 1));

  const prevStartIso = toIsoDate(prevStartDate);
  const prevEndIso = toIsoDate(prevEndDate);

  if (prevStartIso < datasetStart) {
    return {
      comparableWindowAvailable: false,
      previousWindow: { startDate: prevStartIso, endDate: prevEndIso },
      incompletenessNote: `Prior equal-length ${lengthDays}-day period (${prevStartIso} → ${prevEndIso}) extends before dataset start (${datasetStart}); incomplete comparison omitted.`,
    };
  }

  return {
    comparableWindowAvailable: true,
    previousWindow: {
      startDate: prevStartIso,
      endDate: prevEndIso,
      label: `Prior ${lengthDays}d (${prevStartIso} → ${prevEndIso})`,
    },
    incompletenessNote: null,
  };
}
