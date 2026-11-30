import { DATA_DICTIONARY, getEntityDictionaryEntry } from './dictionary';
import { generateSyntheticDataset } from './generator';
import {
  DISCOVERY_CALL_REFERENCE_FACTS,
  FUTURE_METRIC_CONTRACTS,
  SYNTHETIC_ASSUMPTIONS,
  UNVERIFIED_HYPOTHESES,
} from './referenceFacts';
import { DEFAULT_SYNTHETIC_SEED } from './seed';
import type {
  DataQualityReport,
  DatasetMetadata,
  EntityDictionaryEntry,
  EntityKey,
  EntityRecordMap,
  SyntheticDataset,
} from './types';
import { validateSyntheticDataset } from './validator';

export interface EntitySummary {
  key: EntityKey;
  label: string;
  singularLabel: string;
  primaryKey: string;
  domainGroup: EntityDictionaryEntry['domainGroup'];
  recordCount: number;
  description: string;
}

export interface RelatedRecordLink {
  relationshipLabel: string;
  entityKey: EntityKey;
  entityLabel: string;
  recordId: string;
  summary: string;
}

export class SyntheticDataRepository {
  private readonly dataset: SyntheticDataset;
  private readonly qualityReport: DataQualityReport;

  // Fast lookup indices for O(1) relational navigation
  private readonly indexByEntity: Map<EntityKey, Map<string, Record<string, unknown>>>;
  private readonly ordersByCustomer: Map<string, EntityRecordMap['orders'][]>;
  private readonly lineItemsByOrder: Map<string, EntityRecordMap['orderLineItems'][]>;
  private readonly attributionByOrder: Map<string, EntityRecordMap['attributions']>;
  private readonly fulfilmentByOrder: Map<string, EntityRecordMap['fulfilments']>;
  private readonly returnsByOrder: Map<string, EntityRecordMap['returns'][]>;
  private readonly qcByReturn: Map<string, EntityRecordMap['qcInspections']>;
  private readonly reverseLogisticsByReturn: Map<string, EntityRecordMap['reverseLogistics']>;
  private readonly ticketsByOrder: Map<string, EntityRecordMap['supportTickets'][]>;
  private readonly ticketsByCustomer: Map<string, EntityRecordMap['supportTickets'][]>;
  private readonly creativesByCampaign: Map<string, EntityRecordMap['creatives'][]>;
  private readonly contentByProduct: Map<string, EntityRecordMap['productContentVersions'][]>;

  constructor(seed: string = DEFAULT_SYNTHETIC_SEED) {
    this.dataset = generateSyntheticDataset(seed);
    this.qualityReport = validateSyntheticDataset(this.dataset);
    if (this.qualityReport.overallStatus === 'Failed') {
      this.dataset.metadata.status = 'Validation Failed';
    }

    this.indexByEntity = new Map();
    for (const entry of DATA_DICTIONARY) {
      const records = this.dataset[entry.key] as unknown as Record<string, unknown>[];
      const map = new Map<string, Record<string, unknown>>();
      for (const rec of records) {
        map.set(String(rec[entry.primaryKey]), rec);
      }
      this.indexByEntity.set(entry.key, map);
    }

    this.ordersByCustomer = new Map();
    for (const o of this.dataset.orders) {
      const arr = this.ordersByCustomer.get(o.customerId) ?? [];
      arr.push(o);
      this.ordersByCustomer.set(o.customerId, arr);
    }

    this.lineItemsByOrder = new Map();
    for (const li of this.dataset.orderLineItems) {
      const arr = this.lineItemsByOrder.get(li.orderId) ?? [];
      arr.push(li);
      this.lineItemsByOrder.set(li.orderId, arr);
    }

    this.attributionByOrder = new Map(this.dataset.attributions.map((a) => [a.orderId, a]));
    this.fulfilmentByOrder = new Map(this.dataset.fulfilments.map((f) => [f.orderId, f]));

    this.returnsByOrder = new Map();
    for (const r of this.dataset.returns) {
      const arr = this.returnsByOrder.get(r.orderId) ?? [];
      arr.push(r);
      this.returnsByOrder.set(r.orderId, arr);
    }

    this.qcByReturn = new Map(this.dataset.qcInspections.map((q) => [q.returnId, q]));
    this.reverseLogisticsByReturn = new Map(
      this.dataset.reverseLogistics.map((rl) => [rl.returnId, rl])
    );

    this.ticketsByOrder = new Map();
    this.ticketsByCustomer = new Map();
    for (const t of this.dataset.supportTickets) {
      if (t.orderId) {
        const ordArr = this.ticketsByOrder.get(t.orderId) ?? [];
        ordArr.push(t);
        this.ticketsByOrder.set(t.orderId, ordArr);
      }
      const custArr = this.ticketsByCustomer.get(t.customerId) ?? [];
      custArr.push(t);
      this.ticketsByCustomer.set(t.customerId, custArr);
    }

    this.creativesByCampaign = new Map();
    for (const c of this.dataset.creatives) {
      const arr = this.creativesByCampaign.get(c.campaignId) ?? [];
      arr.push(c);
      this.creativesByCampaign.set(c.campaignId, arr);
    }

    this.contentByProduct = new Map();
    for (const pcv of this.dataset.productContentVersions) {
      const arr = this.contentByProduct.get(pcv.productId) ?? [];
      arr.push(pcv);
      this.contentByProduct.set(pcv.productId, arr);
    }
  }

  getDataset(): SyntheticDataset {
    return this.dataset;
  }

  getMetadata(): DatasetMetadata {
    return this.dataset.metadata;
  }

  getDataQualityReport(): DataQualityReport {
    return this.qualityReport;
  }

  revalidate(): DataQualityReport {
    return validateSyntheticDataset(this.dataset);
  }

  getDataDictionary(): readonly EntityDictionaryEntry[] {
    return DATA_DICTIONARY;
  }

  getReferenceFacts() {
    return DISCOVERY_CALL_REFERENCE_FACTS;
  }

  getSyntheticAssumptions() {
    return SYNTHETIC_ASSUMPTIONS;
  }

  getFutureMetricContracts() {
    return FUTURE_METRIC_CONTRACTS;
  }

  getUnverifiedHypotheses() {
    return UNVERIFIED_HYPOTHESES;
  }

  getEntitySummaries(): EntitySummary[] {
    return DATA_DICTIONARY.map((entry) => ({
      key: entry.key,
      label: entry.label,
      singularLabel: entry.singularLabel,
      primaryKey: entry.primaryKey,
      domainGroup: entry.domainGroup,
      recordCount: this.dataset[entry.key].length,
      description: entry.description,
    }));
  }

  getEntityRecords<K extends EntityKey>(entityKey: K): readonly EntityRecordMap[K][] {
    return this.dataset[entityKey] as unknown as readonly EntityRecordMap[K][];
  }

  getRecordById<K extends EntityKey>(
    entityKey: K,
    id: string
  ): EntityRecordMap[K] | undefined {
    return this.indexByEntity.get(entityKey)?.get(id) as EntityRecordMap[K] | undefined;
  }

  /**
   * Returns navigable parent and child records linked to the inspected entity record
   * for the Data Operations Centre Record Detail Drawer.
   */
  getRelatedRecords(entityKey: EntityKey, recordId: string): RelatedRecordLink[] {
    const links: RelatedRecordLink[] = [];
    const rec = this.getRecordById(entityKey, recordId);
    if (!rec) return links;

    const pushLink = (
      relationshipLabel: string,
      targetEntity: EntityKey,
      targetId: string | null | undefined,
      summary: string
    ) => {
      if (!targetId) return;
      const entry = getEntityDictionaryEntry(targetEntity);
      links.push({
        relationshipLabel,
        entityKey: targetEntity,
        entityLabel: entry.singularLabel,
        recordId: targetId,
        summary,
      });
    };

    switch (entityKey) {
      case 'customers': {
        const orders = this.ordersByCustomer.get(recordId) ?? [];
        for (const o of orders.slice(0, 6)) {
          pushLink('Placed Order', 'orders', o.orderId, `${o.orderDate} · ${o.channel} · ${o.orderStatus}`);
        }
        const tickets = this.ticketsByCustomer.get(recordId) ?? [];
        for (const t of tickets.slice(0, 4)) {
          pushLink('Support Ticket', 'supportTickets', t.ticketId, `${t.issueCategory} (${t.resolutionStatus})`);
        }
        break;
      }

      case 'orders': {
        const o = rec as EntityRecordMap['orders'];
        const cust = this.getRecordById('customers', o.customerId);
        pushLink('Customer', 'customers', o.customerId, cust ? `${cust.customerName} (${cust.city})` : o.customerId);
        if (o.campaignId) {
          const cmp = this.getRecordById('campaigns', o.campaignId);
          pushLink('Attributed Campaign', 'campaigns', o.campaignId, cmp ? cmp.campaignName : o.campaignId);
        }
        const ful = this.fulfilmentByOrder.get(o.orderId);
        if (ful) {
          pushLink('Fulfilment', 'fulfilments', ful.fulfilmentId, `${ful.fulfilmentPartner} · ${ful.shipmentStatus}`);
        }
        const attr = this.attributionByOrder.get(o.orderId);
        if (attr) {
          pushLink('Attribution', 'attributions', attr.attributionId, `${attr.trackingCoverageStatus} · ${attr.touchpointType}`);
        }
        for (const li of this.lineItemsByOrder.get(o.orderId) ?? []) {
          const prod = this.getRecordById('products', li.productId);
          pushLink(
            'Line Item',
            'orderLineItems',
            li.lineItemId,
            `${prod ? `${prod.productName} (${prod.colour})` : li.productId} × ${li.quantity}`
          );
        }
        for (const ret of this.returnsByOrder.get(o.orderId) ?? []) {
          pushLink('Return / RTO', 'returns', ret.returnId, `${ret.returnType} · ${ret.returnReasonCategory}`);
        }
        for (const tkt of this.ticketsByOrder.get(o.orderId) ?? []) {
          pushLink('Support Ticket', 'supportTickets', tkt.ticketId, `${tkt.issueCategory} · ${tkt.resolutionStatus}`);
        }
        break;
      }

      case 'orderLineItems': {
        const li = rec as EntityRecordMap['orderLineItems'];
        const ord = this.getRecordById('orders', li.orderId);
        const prod = this.getRecordById('products', li.productId);
        pushLink('Parent Order', 'orders', li.orderId, ord ? `${ord.orderDate} · ${ord.channel}` : li.orderId);
        pushLink('Product SKU', 'products', li.productId, prod ? `${prod.productName} (${prod.sku})` : li.productId);
        break;
      }

      case 'products': {
        const p = rec as EntityRecordMap['products'];
        for (const pcv of this.contentByProduct.get(p.productId) ?? []) {
          pushLink(
            'Channel Content',
            'productContentVersions',
            pcv.contentVersionId,
            `${pcv.channel} · ${pcv.claimConsistencyStatus}`
          );
        }
        break;
      }

      case 'campaigns': {
        const crvs = this.creativesByCampaign.get(recordId) ?? [];
        for (const c of crvs.slice(0, 8)) {
          pushLink('Campaign Creative', 'creatives', c.creativeId, `${c.creativeName} (${c.status})`);
        }
        break;
      }

      case 'creatives': {
        const c = rec as EntityRecordMap['creatives'];
        const cmp = this.getRecordById('campaigns', c.campaignId);
        const prod = this.getRecordById('products', c.productId);
        pushLink('Parent Campaign', 'campaigns', c.campaignId, cmp ? cmp.campaignName : c.campaignId);
        pushLink('Featured Product', 'products', c.productId, prod ? `${prod.productName} (${prod.officialLaptopCompatibility})` : c.productId);
        break;
      }

      case 'attributions': {
        const a = rec as EntityRecordMap['attributions'];
        const ord = this.getRecordById('orders', a.orderId);
        pushLink('Order', 'orders', a.orderId, ord ? `${ord.orderDate} · ${ord.channel}` : a.orderId);
        if (a.campaignId) {
          const cmp = this.getRecordById('campaigns', a.campaignId);
          pushLink('Campaign', 'campaigns', a.campaignId, cmp ? cmp.campaignName : a.campaignId);
        }
        if (a.creativeId) {
          const crv = this.getRecordById('creatives', a.creativeId);
          pushLink('Creative', 'creatives', a.creativeId, crv ? crv.creativeName : a.creativeId);
        }
        break;
      }

      case 'fulfilments': {
        const f = rec as EntityRecordMap['fulfilments'];
        const ord = this.getRecordById('orders', f.orderId);
        pushLink('Order', 'orders', f.orderId, ord ? `${ord.orderDate} · ${ord.paymentMode} · ${ord.orderStatus}` : f.orderId);
        for (const ret of this.returnsByOrder.get(f.orderId) ?? []) {
          pushLink('Return / RTO', 'returns', ret.returnId, `${ret.returnType} · ${ret.returnStatus}`);
        }
        break;
      }

      case 'returns': {
        const r = rec as EntityRecordMap['returns'];
        const ord = this.getRecordById('orders', r.orderId);
        const cust = this.getRecordById('customers', r.customerId);
        const li = this.getRecordById('orderLineItems', r.lineItemId);
        const prod = li ? this.getRecordById('products', li.productId) : undefined;
        pushLink('Order', 'orders', r.orderId, ord ? `${ord.orderDate} · ${ord.channel} · ${ord.paymentMode}` : r.orderId);
        pushLink('Customer', 'customers', r.customerId, cust ? `${cust.customerName} (${cust.customerType} · ${cust.city})` : r.customerId);
        if (li) {
          pushLink('Product SKU', 'products', li.productId, prod ? `${prod.productName} · ${prod.colour} (${prod.sku})` : li.productId);
        }
        pushLink('Order Line Item', 'orderLineItems', r.lineItemId, li ? `Qty ${li.quantity} · ₹${li.lineRevenue.toLocaleString('en-IN')}` : r.lineItemId);
        const qc = this.qcByReturn.get(r.returnId);
        if (qc) {
          pushLink('QC Inspection', 'qcInspections', qc.inspectionId, `${qc.qcGrade} · ${qc.resellableStatus}`);
        }
        const rl = this.reverseLogisticsByReturn.get(r.returnId);
        if (rl) {
          pushLink('Reverse Logistics', 'reverseLogistics', rl.reverseLogisticsId, `Total ₹${rl.totalReverseCost} · ${rl.inventoryBlockedDays}d blocked`);
        }
        break;
      }

      case 'qcInspections': {
        const qc = rec as EntityRecordMap['qcInspections'];
        const ret = this.getRecordById('returns', qc.returnId);
        pushLink('Return / RTO', 'returns', qc.returnId, ret ? `${ret.returnType} · ${ret.returnReasonCategory}` : qc.returnId);
        if (ret) {
          pushLink('Order', 'orders', ret.orderId, `Order ${ret.orderId}`);
        }
        break;
      }

      case 'reverseLogistics': {
        const rl = rec as EntityRecordMap['reverseLogistics'];
        const ret = this.getRecordById('returns', rl.returnId);
        pushLink('Return / RTO', 'returns', rl.returnId, ret ? `${ret.returnType} · ${ret.returnStatus}` : rl.returnId);
        break;
      }

      case 'supportTickets': {
        const t = rec as EntityRecordMap['supportTickets'];
        const cust = this.getRecordById('customers', t.customerId);
        pushLink('Customer', 'customers', t.customerId, cust ? `${cust.customerName} (${cust.city})` : t.customerId);
        if (t.orderId) {
          const ord = this.getRecordById('orders', t.orderId);
          pushLink('Order', 'orders', t.orderId, ord ? `${ord.orderDate} · ${ord.channel} · ${ord.orderStatus}` : t.orderId);
        }
        if (t.productId) {
          const prod = this.getRecordById('products', t.productId);
          pushLink('Product SKU', 'products', t.productId, prod ? `${prod.productName} (${prod.colour})` : t.productId);
        }
        break;
      }

      case 'productContentVersions': {
        const pcv = rec as EntityRecordMap['productContentVersions'];
        const prod = this.getRecordById('products', pcv.productId);
        pushLink(
          'Master Product SKU',
          'products',
          pcv.productId,
          prod ? `${prod.productName} · Official: ${prod.officialLaptopCompatibility}` : pcv.productId
        );
        break;
      }
    }

    return links;
  }
}

let singletonRepository: SyntheticDataRepository | null = null;

export function getSyntheticDataRepository(): SyntheticDataRepository {
  if (!singletonRepository) {
    singletonRepository = new SyntheticDataRepository(DEFAULT_SYNTHETIC_SEED);
  }
  return singletonRepository;
}

export function createSyntheticDataRepository(seed?: string): SyntheticDataRepository {
  return new SyntheticDataRepository(seed);
}
