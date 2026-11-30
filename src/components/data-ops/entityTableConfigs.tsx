import React from 'react';
import type { DataTableColumn } from '../ui/DataTable';
import type { FilterDimensionConfig } from '../ui/FilterBar';
import type { EntityKey } from '../../data';

export interface EntityExplorerConfig {
  primaryKey: string;
  searchPlaceholder: string;
  searchFields: string[];
  filters: FilterDimensionConfig[];
  columns: DataTableColumn<Record<string, unknown>>[];
}

export function formatInr(value: unknown): string {
  if (typeof value !== 'number' || Number.isNaN(value)) return '—';
  return `₹${value.toLocaleString('en-IN')}`;
}

function StatusTag({
  text,
  tone = 'neutral',
}: {
  text: string;
  tone?: 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';
}) {
  const styles: Record<typeof tone, string> = {
    teal: 'border-[#12B8A6]/30 bg-[#12B8A6]/12 text-[#2DD4BF]',
    indigo: 'border-[#7C6CF2]/30 bg-[#7C6CF2]/14 text-[#A599FF]',
    amber: 'border-[#F5B942]/30 bg-[#F5B942]/12 text-[#F5B942]',
    crimson: 'border-[#F87171]/30 bg-[#F87171]/12 text-[#FCA5A5]',
    neutral: 'border-[#94B3DB]/20 bg-[#1D2B42]/70 text-[#CBD5E1]',
  };
  return (
    <span
      className={`inline-flex items-center rounded border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${styles[tone]}`}
    >
      {text}
    </span>
  );
}

function MonoId({ value }: { value: unknown }) {
  if (value === null || value === undefined || value === '') {
    return <span className="font-mono text-[11px] italic text-[#F5B942]/90">null</span>;
  }
  return <span className="font-mono text-xs text-[#2DD4BF]">{String(value)}</span>;
}

export const ENTITY_TABLE_CONFIGS: Record<EntityKey, EntityExplorerConfig> = {
  customers: {
    primaryKey: 'customerId',
    searchPlaceholder: 'Search customer ID, name, city, or state…',
    searchFields: ['customerId', 'customerName', 'city', 'state', 'acquisitionChannel'],
    filters: [
      {
        id: 'customerType',
        label: 'Type',
        options: [
          { value: 'all', label: 'All Types' },
          { value: 'First-Time', label: 'First-Time' },
          { value: 'Repeat', label: 'Repeat' },
          { value: 'No Eligible Purchase', label: 'No Eligible Purchase' },
        ],
      },
      {
        id: 'customerSegment',
        label: 'Segment',
        options: [
          { value: 'all', label: 'All Segments' },
          { value: 'Urban Commuter', label: 'Urban Commuter' },
          { value: 'College & Campus', label: 'College & Campus' },
          { value: 'Frequent Traveller', label: 'Frequent Traveller' },
          { value: 'Corporate Buyer', label: 'Corporate Buyer' },
          { value: 'Value Shopper', label: 'Value Shopper' },
        ],
      },
    ],
    columns: [
      { key: 'customerId', label: 'Customer ID', render: (v) => <MonoId value={v} /> },
      { key: 'customerName', label: 'Customer Name' },
      { key: 'customerSegment', label: 'Segment' },
      {
        key: 'customerType',
        label: 'Lifecycle',
        render: (v) => (
          <StatusTag
            text={String(v)}
            tone={
              v === 'Repeat'
                ? 'teal'
                : v === 'No Eligible Purchase'
                  ? 'amber'
                  : 'neutral'
            }
          />
        ),
      },
      { key: 'eligiblePurchaseCount', label: 'Eligible', align: 'right' },
      { key: 'city', label: 'City' },
      { key: 'acquisitionChannel', label: 'Acquisition Channel' },
      { key: 'firstOrderDate', label: 'First Order', align: 'right' },
    ],
  },

  orders: {
    primaryKey: 'orderId',
    searchPlaceholder: 'Search order ID, customer ID, city, or campaign…',
    searchFields: ['orderId', 'customerId', 'city', 'state', 'campaignId'],
    filters: [
      {
        id: 'channel',
        label: 'Channel',
        options: [
          { value: 'all', label: 'All Channels' },
          { value: 'Website', label: 'Website' },
          { value: 'Amazon', label: 'Amazon' },
          { value: 'Myntra', label: 'Myntra' },
          { value: 'Corporate & Pop-Up', label: 'Corporate & Pop-Up' },
        ],
      },
      {
        id: 'paymentMode',
        label: 'Payment',
        options: [
          { value: 'all', label: 'All Modes' },
          { value: 'Prepaid', label: 'Prepaid' },
          { value: 'COD', label: 'COD' },
        ],
      },
      {
        id: 'orderStatus',
        label: 'Status',
        options: [
          { value: 'all', label: 'All Statuses' },
          { value: 'Delivered', label: 'Delivered' },
          { value: 'Partially Returned', label: 'Partially Returned' },
          { value: 'Returned', label: 'Returned' },
          { value: 'RTO', label: 'RTO' },
          { value: 'In Transit', label: 'In Transit' },
          { value: 'Cancelled', label: 'Cancelled' },
        ],
      },
    ],
    columns: [
      { key: 'orderId', label: 'Order ID', render: (v) => <MonoId value={v} /> },
      { key: 'orderDate', label: 'Order Date' },
      { key: 'customerId', label: 'Customer', render: (v) => <MonoId value={v} /> },
      { key: 'channel', label: 'Channel' },
      {
        key: 'paymentMode',
        label: 'Payment',
        render: (v) => <StatusTag text={String(v)} tone={v === 'COD' ? 'amber' : 'indigo'} />,
      },
      {
        key: 'orderStatus',
        label: 'Status',
        render: (v) => {
          const s = String(v);
          const tone =
            s === 'Delivered'
              ? 'teal'
              : s === 'RTO'
                ? 'crimson'
                : s === 'Returned' || s === 'Partially Returned'
                  ? 'amber'
                  : 'neutral';
          return <StatusTag text={s} tone={tone} />;
        },
      },
      { key: 'lineItemCount', label: 'Items', align: 'right' },
      { key: 'netOrderValue', label: 'Net Value', align: 'right', render: formatInr },
    ],
  },

  orderLineItems: {
    primaryKey: 'lineItemId',
    searchPlaceholder: 'Search line item ID, order ID, or product ID…',
    searchFields: ['lineItemId', 'orderId', 'productId'],
    filters: [],
    columns: [
      { key: 'lineItemId', label: 'Line Item ID', render: (v) => <MonoId value={v} /> },
      { key: 'orderId', label: 'Order ID', render: (v) => <MonoId value={v} /> },
      { key: 'productId', label: 'Product ID', render: (v) => <MonoId value={v} /> },
      { key: 'quantity', label: 'Qty', align: 'right' },
      { key: 'unitPrice', label: 'Unit Price', align: 'right', render: formatInr },
      { key: 'discount', label: 'Discount', align: 'right', render: formatInr },
      { key: 'lineRevenue', label: 'Line Revenue', align: 'right', render: formatInr },
      { key: 'unitCogs', label: 'Unit COGS', align: 'right', render: formatInr },
    ],
  },

  products: {
    primaryKey: 'productId',
    searchPlaceholder: 'Search SKU, product name, colour, or laptop spec…',
    searchFields: ['productId', 'sku', 'productName', 'colour', 'officialLaptopCompatibility'],
    filters: [
      {
        id: 'category',
        label: 'Category',
        options: [
          { value: 'all', label: 'All Categories' },
          { value: 'Commuter Bags', label: 'Commuter Bags' },
          { value: 'Travel Bags', label: 'Travel Bags' },
          { value: 'School Bags', label: 'School Bags' },
          { value: 'Everyday Backpacks', label: 'Everyday Backpacks' },
        ],
      },
      {
        id: 'colour',
        label: 'Colour',
        options: [
          { value: 'all', label: 'All Colours' },
          { value: 'Black', label: 'Black' },
          { value: 'Sage Green', label: 'Sage Green' },
          { value: 'Dusty Rose', label: 'Dusty Rose' },
        ],
      },
    ],
    columns: [
      { key: 'productId', label: 'Product ID', render: (v) => <MonoId value={v} /> },
      { key: 'sku', label: 'SKU', render: (v) => <span className="font-mono text-xs text-[#E2E8F0]">{String(v)}</span> },
      { key: 'productName', label: 'Product Name' },
      { key: 'colour', label: 'Colour' },
      { key: 'category', label: 'Category' },
      { key: 'officialLaptopCompatibility', label: 'Official Laptop Spec' },
      { key: 'listPrice', label: 'List Price', align: 'right', render: formatInr },
      { key: 'productStatus', label: 'Status', render: (v) => <StatusTag text={String(v)} tone={v === 'Active' ? 'teal' : 'neutral'} /> },
    ],
  },

  campaigns: {
    primaryKey: 'campaignId',
    searchPlaceholder: 'Search campaign ID, name, or platform…',
    searchFields: ['campaignId', 'campaignName', 'platform', 'objective'],
    filters: [
      {
        id: 'platform',
        label: 'Platform',
        options: [
          { value: 'all', label: 'All Platforms' },
          { value: 'Meta Ads', label: 'Meta Ads' },
          { value: 'Google Ads', label: 'Google Ads' },
          { value: 'Amazon Ads', label: 'Amazon Ads' },
          { value: 'Myntra PLA', label: 'Myntra PLA' },
          { value: 'Creator Partnerships', label: 'Creator Partnerships' },
        ],
      },
    ],
    columns: [
      { key: 'campaignId', label: 'Campaign ID', render: (v) => <MonoId value={v} /> },
      { key: 'platform', label: 'Platform' },
      { key: 'campaignName', label: 'Campaign Name' },
      { key: 'campaignType', label: 'Type' },
      { key: 'objective', label: 'Objective' },
      { key: 'spend', label: 'Synthetic Spend', align: 'right', render: formatInr },
      { key: 'startDate', label: 'Start', align: 'right' },
      { key: 'endDate', label: 'End', align: 'right' },
    ],
  },

  creatives: {
    primaryKey: 'creativeId',
    searchPlaceholder: 'Search creative name, creator, colour, or laptop claim…',
    searchFields: ['creativeId', 'campaignId', 'creativeName', 'creatorName', 'promotedColour', 'advertisedLaptopClaim'],
    filters: [
      {
        id: 'status',
        label: 'Status',
        options: [
          { value: 'all', label: 'All Statuses' },
          { value: 'Active', label: 'Active' },
          { value: 'Flagged for Review', label: 'Flagged for Review' },
          { value: 'Paused', label: 'Paused' },
          { value: 'Archived', label: 'Archived' },
        ],
      },
    ],
    columns: [
      { key: 'creativeId', label: 'Creative ID', render: (v) => <MonoId value={v} /> },
      { key: 'creativeName', label: 'Creative Name' },
      { key: 'creatorName', label: 'Creator / Source' },
      { key: 'promotedColour', label: 'Colour' },
      {
        key: 'advertisedLaptopClaim',
        label: 'Advertised Laptop Claim',
        render: (v) => (
          <StatusTag
            text={String(v)}
            tone={String(v).includes('16 inches') ? 'amber' : 'neutral'}
          />
        ),
      },
      {
        key: 'status',
        label: 'Status',
        render: (v) => (
          <StatusTag
            text={String(v)}
            tone={v === 'Flagged for Review' ? 'amber' : v === 'Active' ? 'teal' : 'neutral'}
          />
        ),
      },
    ],
  },

  attributions: {
    primaryKey: 'attributionId',
    searchPlaceholder: 'Search attribution ID, order ID, campaign, or source…',
    searchFields: [
      'attributionId',
      'orderId',
      'campaignId',
      'creativeId',
      'source',
      'medium',
      'attributionClassification',
    ],
    filters: [
      {
        id: 'attributionClassification',
        label: 'Classification',
        options: [
          { value: 'all', label: 'All Classifications' },
          { value: 'Paid Attributed', label: 'Paid Attributed' },
          { value: 'Assisted Paid', label: 'Assisted Paid' },
          { value: 'Direct', label: 'Direct' },
          { value: 'Organic', label: 'Organic' },
          { value: 'Marketplace-Originated', label: 'Marketplace-Originated' },
          { value: 'Corporate', label: 'Corporate' },
          { value: 'Missing UTM', label: 'Missing UTM' },
          { value: 'Partial UTM', label: 'Partial UTM' },
          { value: 'Unknown / Unresolved', label: 'Unknown / Unresolved' },
        ],
      },
      {
        id: 'trackingCoverageStatus',
        label: 'Coverage',
        options: [
          { value: 'all', label: 'All Coverage' },
          { value: 'Complete', label: 'Complete' },
          { value: 'Partial UTM', label: 'Partial UTM' },
          { value: 'Missing UTM', label: 'Missing UTM' },
          { value: 'Direct / Organic', label: 'Direct / Organic' },
          { value: 'Offline / Corporate', label: 'Offline / Corporate' },
          { value: 'Unresolved', label: 'Unresolved' },
        ],
      },
      {
        id: 'attributionConfidence',
        label: 'Confidence',
        options: [
          { value: 'all', label: 'All Tiers' },
          { value: 'High', label: 'High' },
          { value: 'Medium', label: 'Medium' },
          { value: 'Low', label: 'Low' },
          { value: 'None', label: 'None' },
        ],
      },
    ],
    columns: [
      { key: 'attributionId', label: 'Attribution ID', render: (v) => <MonoId value={v} /> },
      { key: 'orderId', label: 'Order ID', render: (v) => <MonoId value={v} /> },
      {
        key: 'attributionClassification',
        label: 'Classification',
        render: (v) => {
          const s = String(v);
          const tone =
            s === 'Paid Attributed' || s === 'Assisted Paid'
              ? 'teal'
              : s === 'Missing UTM' || s === 'Partial UTM' || s === 'Unknown / Unresolved'
                ? 'amber'
                : s === 'Corporate'
                  ? 'neutral'
                  : 'indigo';
          return <StatusTag text={s} tone={tone} />;
        },
      },
      { key: 'campaignId', label: 'Campaign', render: (v) => <MonoId value={v} /> },
      { key: 'source', label: 'Source', render: (v) => (v ? String(v) : <span className="font-mono text-[11px] italic text-[#F5B942]/90">null</span>) },
      {
        key: 'trackingCoverageStatus',
        label: 'Tracking Coverage',
        render: (v) => {
          const s = String(v);
          const tone =
            s === 'Complete'
              ? 'teal'
              : s === 'Missing UTM' || s === 'Unresolved'
                ? 'amber'
                : s === 'Partial UTM'
                  ? 'indigo'
                  : 'neutral';
          return <StatusTag text={s} tone={tone} />;
        },
      },
      { key: 'attributionConfidence', label: 'Confidence' },
    ],
  },

  fulfilments: {
    primaryKey: 'fulfilmentId',
    searchPlaceholder: 'Search fulfilment ID, order ID, or carrier…',
    searchFields: ['fulfilmentId', 'orderId', 'fulfilmentPartner', 'shipmentStatus'],
    filters: [
      {
        id: 'shipmentStatus',
        label: 'Shipment',
        options: [
          { value: 'all', label: 'All Shipments' },
          { value: 'Delivered', label: 'Delivered' },
          { value: 'RTO', label: 'RTO' },
          { value: 'In Transit', label: 'In Transit' },
          { value: 'Cancelled', label: 'Cancelled' },
        ],
      },
      {
        id: 'rtoStatus',
        label: 'RTO Status',
        options: [
          { value: 'all', label: 'All RTO States' },
          { value: 'None', label: 'None' },
          { value: 'RTO Initiated', label: 'RTO Initiated' },
          { value: 'RTO Delivered to Origin', label: 'RTO Delivered to Origin' },
        ],
      },
    ],
    columns: [
      { key: 'fulfilmentId', label: 'Fulfilment ID', render: (v) => <MonoId value={v} /> },
      { key: 'orderId', label: 'Order ID', render: (v) => <MonoId value={v} /> },
      { key: 'fulfilmentPartner', label: 'Partner' },
      {
        key: 'shipmentStatus',
        label: 'Status',
        render: (v) => (
          <StatusTag
            text={String(v)}
            tone={v === 'Delivered' ? 'teal' : v === 'RTO' ? 'crimson' : 'neutral'}
          />
        ),
      },
      { key: 'dispatchDate', label: 'Dispatch', render: (v) => String(v ?? '—') },
      { key: 'deliveryDate', label: 'Delivery', render: (v) => String(v ?? '—') },
      {
        key: 'rtoStatus',
        label: 'RTO Status',
        render: (v) => <StatusTag text={String(v)} tone={v === 'None' ? 'neutral' : 'crimson'} />,
      },
      { key: 'reverseTransitDays', label: 'Rev. Days', align: 'right', render: (v) => (v == null ? '—' : `${v}d`) },
    ],
  },

  returns: {
    primaryKey: 'returnId',
    searchPlaceholder: 'Search return ID, order ID, customer, or reason…',
    searchFields: ['returnId', 'orderId', 'lineItemId', 'customerId', 'returnReasonCategory', 'returnReasonText'],
    filters: [
      {
        id: 'returnType',
        label: 'Return Type',
        options: [
          { value: 'all', label: 'All Types' },
          { value: 'Customer-Initiated Return', label: 'Customer-Initiated Return' },
          { value: 'Courier RTO', label: 'Courier RTO' },
        ],
      },
      {
        id: 'qcLifecycleStatus',
        label: 'QC State',
        options: [
          { value: 'all', label: 'All QC States' },
          { value: 'QC Completed', label: 'QC Completed' },
          { value: 'Awaiting QC', label: 'Awaiting QC' },
          { value: 'In Reverse Transit', label: 'In Reverse Transit' },
          { value: 'Awaiting Reverse Pickup', label: 'Awaiting Reverse Pickup' },
        ],
      },
      {
        id: 'returnChannel',
        label: 'Channel',
        options: [
          { value: 'all', label: 'All Channels' },
          { value: 'Website', label: 'Website' },
          { value: 'Amazon', label: 'Amazon' },
          { value: 'Myntra', label: 'Myntra' },
          { value: 'Corporate & Pop-Up', label: 'Corporate & Pop-Up' },
        ],
      },
    ],
    columns: [
      { key: 'returnId', label: 'Return ID', render: (v) => <MonoId value={v} /> },
      { key: 'orderId', label: 'Order ID', render: (v) => <MonoId value={v} /> },
      {
        key: 'returnType',
        label: 'Classification',
        render: (v) => (
          <StatusTag
            text={String(v)}
            tone={v === 'Courier RTO' ? 'crimson' : 'amber'}
          />
        ),
      },
      { key: 'returnInitiatedDate', label: 'Initiated' },
      {
        key: 'qcLifecycleStatus',
        label: 'QC Lifecycle',
        render: (v) => {
          const s = String(v);
          const tone =
            s === 'QC Completed'
              ? 'teal'
              : s === 'Awaiting QC'
                ? 'amber'
                : s === 'In Reverse Transit'
                  ? 'indigo'
                  : 'neutral';
          return <StatusTag text={s} tone={tone} />;
        },
      },
      { key: 'returnReasonCategory', label: 'Reason Category' },
      { key: 'returnChannel', label: 'Channel' },
      { key: 'refundAmount', label: 'Refund', align: 'right', render: formatInr },
    ],
  },

  qcInspections: {
    primaryKey: 'inspectionId',
    searchPlaceholder: 'Search inspection ID, return ID, or damage category…',
    searchFields: ['inspectionId', 'returnId', 'qcGrade', 'damageCategory', 'resellableStatus'],
    filters: [
      {
        id: 'qcGrade',
        label: 'QC Grade',
        options: [
          { value: 'all', label: 'All Grades' },
          { value: 'Grade A', label: 'Grade A' },
          { value: 'Grade B', label: 'Grade B' },
          { value: 'Non-Resellable', label: 'Non-Resellable' },
        ],
      },
    ],
    columns: [
      { key: 'inspectionId', label: 'Inspection ID', render: (v) => <MonoId value={v} /> },
      { key: 'returnId', label: 'Return ID', render: (v) => <MonoId value={v} /> },
      { key: 'inspectionDate', label: 'Inspection Date' },
      {
        key: 'qcGrade',
        label: 'Grade',
        render: (v) => (
          <StatusTag
            text={String(v)}
            tone={v === 'Grade A' ? 'teal' : v === 'Grade B' ? 'amber' : 'crimson'}
          />
        ),
      },
      { key: 'resellableStatus', label: 'Disposition' },
      { key: 'damageCategory', label: 'Damage Category' },
      { key: 'recoveryValue', label: 'Recovery Value', align: 'right', render: formatInr },
    ],
  },

  reverseLogistics: {
    primaryKey: 'reverseLogisticsId',
    searchPlaceholder: 'Search reverse logistics ID or return ID…',
    searchFields: ['reverseLogisticsId', 'returnId'],
    filters: [],
    columns: [
      { key: 'reverseLogisticsId', label: 'Rev. Log ID', render: (v) => <MonoId value={v} /> },
      { key: 'returnId', label: 'Return ID', render: (v) => <MonoId value={v} /> },
      { key: 'pickupCost', label: 'Pickup Cost', align: 'right', render: formatInr },
      { key: 'reverseShippingCost', label: 'Reverse Freight', align: 'right', render: formatInr },
      { key: 'processingCost', label: 'Processing', align: 'right', render: formatInr },
      { key: 'totalReverseCost', label: 'Total Cost', align: 'right', render: formatInr },
      { key: 'inventoryBlockedDays', label: 'Blocked Days', align: 'right', render: (v) => `${v}d` },
    ],
  },

  supportTickets: {
    primaryKey: 'ticketId',
    searchPlaceholder: 'Search ticket ID, customer, order ID, or issue…',
    searchFields: ['ticketId', 'customerId', 'orderId', 'productId', 'issueCategory', 'issueDescription'],
    filters: [
      {
        id: 'issueCategory',
        label: 'Issue',
        options: [
          { value: 'all', label: 'All Issues' },
          { value: 'Laptop Fit', label: 'Laptop Fit' },
          { value: 'Product Dimensions', label: 'Product Dimensions' },
          { value: 'Colour Mismatch', label: 'Colour Mismatch' },
          { value: 'Product Appearance', label: 'Product Appearance' },
          { value: 'Product Quality', label: 'Product Quality' },
          { value: 'Delivery', label: 'Delivery' },
          { value: 'Refund Status', label: 'Refund Status' },
        ],
      },
      {
        id: '__missingOrderId',
        label: 'Order Link',
        options: [
          { value: 'all', label: 'All Tickets' },
          { value: 'linked', label: 'Has Order ID' },
          { value: 'missing', label: 'Missing Order ID (Warning)' },
        ],
      },
    ],
    columns: [
      { key: 'ticketId', label: 'Ticket ID', render: (v) => <MonoId value={v} /> },
      { key: 'ticketDate', label: 'Date' },
      { key: 'customerId', label: 'Customer', render: (v) => <MonoId value={v} /> },
      { key: 'orderId', label: 'Order ID', render: (v) => <MonoId value={v} /> },
      { key: 'channel', label: 'Channel' },
      { key: 'issueCategory', label: 'Category' },
      {
        key: 'returnIntentDetected',
        label: 'Return Intent',
        render: (v) => <StatusTag text={v ? 'Detected' : 'No'} tone={v ? 'amber' : 'neutral'} />,
      },
      { key: 'resolutionStatus', label: 'Status' },
    ],
  },

  productContentVersions: {
    primaryKey: 'contentVersionId',
    searchPlaceholder: 'Search version ID, product ID, title, or claim…',
    searchFields: ['contentVersionId', 'productId', 'channel', 'productTitle', 'advertisedLaptopCompatibility'],
    filters: [
      {
        id: 'channel',
        label: 'Channel',
        options: [
          { value: 'all', label: 'All Channels' },
          { value: 'Website', label: 'Website' },
          { value: 'Amazon', label: 'Amazon' },
          { value: 'Myntra', label: 'Myntra' },
        ],
      },
      {
        id: 'claimConsistencyStatus',
        label: 'Claim Audit',
        options: [
          { value: 'all', label: 'All Statuses' },
          { value: 'Consistent', label: 'Consistent' },
          { value: 'Claim Mismatch', label: 'Claim Mismatch' },
          { value: 'Outdated Listing', label: 'Outdated Listing' },
          { value: 'Incomplete Content', label: 'Incomplete Content' },
        ],
      },
    ],
    columns: [
      { key: 'contentVersionId', label: 'Version ID', render: (v) => <MonoId value={v} /> },
      { key: 'productId', label: 'Product ID', render: (v) => <MonoId value={v} /> },
      { key: 'channel', label: 'Channel' },
      { key: 'advertisedLaptopCompatibility', label: 'Advertised Laptop Claim' },
      { key: 'dimensionsVisibility', label: 'Dimensions Visibility' },
      { key: 'versionDate', label: 'Updated' },
      {
        key: 'claimConsistencyStatus',
        label: 'Consistency',
        render: (v) => {
          const s = String(v);
          const tone =
            s === 'Consistent' ? 'teal' : s === 'Claim Mismatch' ? 'crimson' : 'amber';
          return <StatusTag text={s} tone={tone} />;
        },
      },
    ],
  },
};
