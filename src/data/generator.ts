import {
  addDaysIso,
  DATASET_VERSION,
  DEFAULT_SYNTHETIC_SEED,
  diffDaysIso,
  hashSeedToUint32,
  SeededRandom,
  SYNTHETIC_GENERATION_TIMESTAMP,
  SYNTHETIC_REFERENCE_DATE,
  SYNTHETIC_WINDOW_END,
  SYNTHETIC_WINDOW_START,
  type WeightedOption,
} from './seed';
import type {
  AcquisitionChannel,
  Attribution,
  AttributionClassification,
  Campaign,
  CommunicationPreference,
  Creative,
  Customer,
  CustomerSegment,
  DamageCategory,
  Fulfilment,
  FulfilmentPartner,
  Order,
  OrderLineItem,
  OrderStatus,
  PaymentMode,
  Product,
  ProductContentVersion,
  QcGrade,
  QcInspection,
  QcLifecycleStatus,
  ResellableStatus,
  ReturnReasonCategory,
  ReturnRecord,
  ReverseLogistics,
  SalesChannel,
  SupportChannel,
  SupportIssueCategory,
  SupportTicket,
  SyntheticDataset,
  TicketResolutionStatus,
  TicketResolutionType,
} from './types';

const FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Rohan', 'Kabir', 'Siddharth', 'Arjun', 'Pranav',
  'Karan', 'Nikhil', 'Vikram', 'Rahul', 'Devansh', 'Harsh', 'Varun', 'Tanmay',
  'Ananya', 'Diya', 'Isha', 'Kavya', 'Meera', 'Neha', 'Priya', 'Riya',
  'Sanya', 'Shruti', 'Tanvi', 'Vidya', 'Aishwarya', 'Nandini', 'Pooja', 'Swati',
  'Raghav', 'Gaurav', 'Abhishek', 'Manish', 'Deepak', 'Suresh', 'Kunal', 'Mayank',
  'Aditi', 'Bhavna', 'Chitra', 'Divya', 'Esha', 'Gauri', 'Hema', 'Jhanvi',
  'Kriti', 'Lavanya', 'Mansi', 'Nidhi', 'Pallavi', 'Radhika', 'Sakshi', 'Trisha',
] as const;

const LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Menon', 'Kulkarni',
  'Deshmukh', 'Joshi', 'Mehta', 'Shah', 'Gupta', 'Agarwal', 'Bansal', 'Kapoor',
  'Malhotra', 'Khanna', 'Bhatia', 'Chatterjee', 'Banerjee', 'Bose', 'Das', 'Sen',
  'Rao', 'Naidu', 'Pillai', 'Krishnan', 'Subramanian', 'Sundaram', 'Tiwari', 'Mishra',
  'Pandey', 'Tripathi', 'Sinha', 'Thakur', 'Chauhan', 'Rathore', 'Gill', 'Kaur',
  'Srivastava', 'Saxena', 'Choudhary', 'Jain', 'Goel', 'Mittal', 'Khandelwal', 'Shetty',
] as const;

interface CityLocation {
  city: string;
  state: string;
  tier: 'Metro' | 'Tier2';
  weight: number;
}

const INDIAN_LOCATIONS: readonly CityLocation[] = [
  { city: 'Mumbai', state: 'Maharashtra', tier: 'Metro', weight: 14 },
  { city: 'Bengaluru', state: 'Karnataka', tier: 'Metro', weight: 15 },
  { city: 'New Delhi', state: 'Delhi', tier: 'Metro', weight: 11 },
  { city: 'Gurugram', state: 'Haryana', tier: 'Metro', weight: 6 },
  { city: 'Noida', state: 'Uttar Pradesh', tier: 'Metro', weight: 5 },
  { city: 'Pune', state: 'Maharashtra', tier: 'Metro', weight: 9 },
  { city: 'Hyderabad', state: 'Telangana', tier: 'Metro', weight: 9 },
  { city: 'Chennai', state: 'Tamil Nadu', tier: 'Metro', weight: 7 },
  { city: 'Kolkata', state: 'West Bengal', tier: 'Metro', weight: 5 },
  { city: 'Ahmedabad', state: 'Gujarat', tier: 'Tier2', weight: 4.5 },
  { city: 'Jaipur', state: 'Rajasthan', tier: 'Tier2', weight: 3.5 },
  { city: 'Kochi', state: 'Kerala', tier: 'Tier2', weight: 3 },
  { city: 'Chandigarh', state: 'Chandigarh', tier: 'Tier2', weight: 2.5 },
  { city: 'Indore', state: 'Madhya Pradesh', tier: 'Tier2', weight: 2 },
  { city: 'Lucknow', state: 'Uttar Pradesh', tier: 'Tier2', weight: 2 },
  { city: 'Surat', state: 'Gujarat', tier: 'Tier2', weight: 1.5 },
  { city: 'Coimbatore', state: 'Tamil Nadu', tier: 'Tier2', weight: 1.5 },
  { city: 'Nagpur', state: 'Maharashtra', tier: 'Tier2', weight: 1.5 },
];

function padId(prefix: string, num: number, width: number): string {
  return `${prefix}-${String(num).padStart(width, '0')}`;
}

function buildProducts(): Product[] {
  const catalog: Omit<Product, 'dataProvenance'>[] = [
    // Hero Commuter 28L line (official spec: Up to 15.6 inches)
    {
      productId: 'PROD-001',
      productName: 'Commuter 28L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CM28-BLK',
      variant: '28L Everyday Pro',
      colour: 'Black',
      listPrice: 3499,
      unitCogs: 1320,
      productVersion: 'v2.4',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-002',
      productName: 'Commuter 28L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CM28-SGE',
      variant: '28L Everyday Pro',
      colour: 'Sage Green',
      listPrice: 3599,
      unitCogs: 1360,
      productVersion: 'v2.4',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-003',
      productName: 'Commuter 28L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CM28-DRS',
      variant: '28L Everyday Pro',
      colour: 'Dusty Rose',
      listPrice: 3599,
      unitCogs: 1360,
      productVersion: 'v2.4',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    // Other Commuter backpacks
    {
      productId: 'PROD-004',
      productName: 'Commuter 22L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CM22-BLK',
      variant: '22L Compact',
      colour: 'Black',
      listPrice: 2899,
      unitCogs: 1080,
      productVersion: 'v2.1',
      officialLaptopCompatibility: 'Up to 14 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-005',
      productName: 'Commuter 22L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CM22-SGE',
      variant: '22L Compact',
      colour: 'Sage Green',
      listPrice: 2999,
      unitCogs: 1110,
      productVersion: 'v2.1',
      officialLaptopCompatibility: 'Up to 14 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-006',
      productName: 'Commuter 22L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CM22-DRS',
      variant: '22L Compact',
      colour: 'Dusty Rose',
      listPrice: 2999,
      unitCogs: 1110,
      productVersion: 'v2.1',
      officialLaptopCompatibility: 'Up to 14 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-007',
      productName: 'Commuter Slim 20L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CS20-BLK',
      variant: '20L Executive Slim',
      colour: 'Black',
      listPrice: 3199,
      unitCogs: 1180,
      productVersion: 'v1.8',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-008',
      productName: 'Commuter Slim 20L',
      category: 'Commuter Bags',
      productLine: 'Commuter',
      sku: 'BRZ-CS20-SLT',
      variant: '20L Executive Slim',
      colour: 'Slate Navy',
      listPrice: 3199,
      unitCogs: 1180,
      productVersion: 'v1.8',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    // Travel bags (Voyager 40L & companions)
    {
      productId: 'PROD-009',
      productName: 'Voyager 40L',
      category: 'Travel Bags',
      productLine: 'Voyager',
      sku: 'BRZ-VY40-BLK',
      variant: '40L Cabin Expandable',
      colour: 'Black',
      listPrice: 4999,
      unitCogs: 1920,
      productVersion: 'v3.0',
      officialLaptopCompatibility: 'Up to 17 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-010',
      productName: 'Voyager 40L',
      category: 'Travel Bags',
      productLine: 'Voyager',
      sku: 'BRZ-VY40-SGE',
      variant: '40L Cabin Expandable',
      colour: 'Sage Green',
      listPrice: 5199,
      unitCogs: 1980,
      productVersion: 'v3.0',
      officialLaptopCompatibility: 'Up to 17 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-011',
      productName: 'Voyager 32L',
      category: 'Travel Bags',
      productLine: 'Voyager',
      sku: 'BRZ-VY32-BLK',
      variant: '32L Short-Haul',
      colour: 'Black',
      listPrice: 4299,
      unitCogs: 1640,
      productVersion: 'v2.2',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-012',
      productName: 'Voyager 32L',
      category: 'Travel Bags',
      productLine: 'Voyager',
      sku: 'BRZ-VY32-OLI',
      variant: '32L Short-Haul',
      colour: 'Olive Charcoal',
      listPrice: 4299,
      unitCogs: 1640,
      productVersion: 'v2.2',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-013',
      productName: 'Weekender Duffel Pack 35L',
      category: 'Travel Bags',
      productLine: 'Voyager',
      sku: 'BRZ-WD35-BLK',
      variant: '35L Convertible Duffel',
      colour: 'Black',
      listPrice: 4499,
      unitCogs: 1710,
      productVersion: 'v1.5',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Limited Run',
    },
    {
      productId: 'PROD-014',
      productName: 'Weekender Duffel Pack 35L',
      category: 'Travel Bags',
      productLine: 'Voyager',
      sku: 'BRZ-WD35-SGE',
      variant: '35L Convertible Duffel',
      colour: 'Sage Green',
      listPrice: 4599,
      unitCogs: 1740,
      productVersion: 'v1.5',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Limited Run',
    },
    // School backpacks
    {
      productId: 'PROD-015',
      productName: 'Campus Scholar 24L',
      category: 'School Bags',
      productLine: 'Campus',
      sku: 'BRZ-CS24-BLK',
      variant: '24L High-School & College',
      colour: 'Black',
      listPrice: 2199,
      unitCogs: 790,
      productVersion: 'v2.0',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-016',
      productName: 'Campus Scholar 24L',
      category: 'School Bags',
      productLine: 'Campus',
      sku: 'BRZ-CS24-DRS',
      variant: '24L High-School & College',
      colour: 'Dusty Rose',
      listPrice: 2299,
      unitCogs: 820,
      productVersion: 'v2.0',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-017',
      productName: 'Campus Scholar 24L',
      category: 'School Bags',
      productLine: 'Campus',
      sku: 'BRZ-CS24-SGE',
      variant: '24L High-School & College',
      colour: 'Sage Green',
      listPrice: 2299,
      unitCogs: 820,
      productVersion: 'v2.0',
      officialLaptopCompatibility: 'Up to 15.6 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-018',
      productName: 'Junior Explorer 18L',
      category: 'School Bags',
      productLine: 'Campus',
      sku: 'BRZ-JE18-NVY',
      variant: '18L Ergonomic Primary',
      colour: 'Midnight Blue',
      listPrice: 1799,
      unitCogs: 640,
      productVersion: 'v1.4',
      officialLaptopCompatibility: 'None (Non-Laptop)',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-019',
      productName: 'Junior Explorer 18L',
      category: 'School Bags',
      productLine: 'Campus',
      sku: 'BRZ-JE18-DRS',
      variant: '18L Ergonomic Primary',
      colour: 'Dusty Rose',
      listPrice: 1799,
      unitCogs: 640,
      productVersion: 'v1.4',
      officialLaptopCompatibility: 'None (Non-Laptop)',
      productStatus: 'Active',
    },
    // Everyday Backpacks / Tote-Packs
    {
      productId: 'PROD-020',
      productName: 'Urban Tote-Pack 19L',
      category: 'Everyday Backpacks',
      productLine: 'Urban',
      sku: 'BRZ-UT19-DRS',
      variant: '19L Convertible Tote-Pack',
      colour: 'Dusty Rose',
      listPrice: 2699,
      unitCogs: 960,
      productVersion: 'v1.6',
      officialLaptopCompatibility: 'Up to 14 inches',
      productStatus: 'Active',
    },
    {
      productId: 'PROD-021',
      productName: 'Urban Tote-Pack 19L',
      category: 'Everyday Backpacks',
      productLine: 'Urban',
      sku: 'BRZ-UT19-BLK',
      variant: '19L Convertible Tote-Pack',
      colour: 'Black',
      listPrice: 2699,
      unitCogs: 960,
      productVersion: 'v1.6',
      officialLaptopCompatibility: 'Up to 14 inches',
      productStatus: 'Legacy Version',
    },
  ];

  return catalog.map((item) => ({ ...item, dataProvenance: 'synthetic' }));
}

function buildCampaigns(): Campaign[] {
  const base: Omit<Campaign, 'dataProvenance'>[] = [
    {
      campaignId: 'CMP-001',
      platform: 'Meta Ads',
      campaignName: 'Commuter 28L — Hero Prospecting Scale',
      objective: 'Conversions',
      campaignType: 'Performance',
      spend: 7_450_000,
      startDate: '2025-12-01',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-002',
      platform: 'Creator Partnerships',
      campaignName: 'Instagram Creators — Daily Carry & Reels',
      objective: 'Prospecting',
      campaignType: 'Influencer',
      spend: 5_200_000,
      startDate: '2025-12-15',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-003',
      platform: 'Meta Ads',
      campaignName: 'Dynamic Catalog Retargeting — Website Visitors',
      objective: 'Retargeting',
      campaignType: 'Catalog DPA',
      spend: 3_680_000,
      startDate: '2025-12-01',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-004',
      platform: 'Google Ads',
      campaignName: 'Search — Breltz Brand & Commuter Exact',
      objective: 'Conversions',
      campaignType: 'Brand Search',
      spend: 4_120_000,
      startDate: '2025-12-01',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-005',
      platform: 'Google Ads',
      campaignName: 'Performance Max — Work & Laptop Backpacks',
      objective: 'Conversions',
      campaignType: 'Performance',
      spend: 4_850_000,
      startDate: '2026-01-10',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-006',
      platform: 'Amazon Ads',
      campaignName: 'Amazon Sponsored Products — Commuter Core',
      objective: 'Marketplace Rank',
      campaignType: 'Marketplace Sponsored',
      spend: 4_960_000,
      startDate: '2025-12-01',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-007',
      platform: 'Amazon Ads',
      campaignName: 'Amazon Sponsored Brands — Voyager Travel',
      objective: 'Marketplace Rank',
      campaignType: 'Marketplace Sponsored',
      spend: 2_840_000,
      startDate: '2026-01-05',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-008',
      platform: 'Myntra PLA',
      campaignName: 'Myntra PLA — Aesthetic Colourways & Dusty Rose',
      objective: 'Marketplace Rank',
      campaignType: 'Marketplace Sponsored',
      spend: 3_150_000,
      startDate: '2025-12-01',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-009',
      platform: 'Myntra PLA',
      campaignName: 'Myntra End of Reason & Festive Visibility',
      objective: 'Conversions',
      campaignType: 'Marketplace Sponsored',
      spend: 2_420_000,
      startDate: '2026-05-20',
      endDate: '2026-11-15',
      status: 'Completed',
    },
    {
      campaignId: 'CMP-010',
      platform: 'Meta Ads',
      campaignName: 'Voyager 40L — Long Weekend & Cabin Travel',
      objective: 'Prospecting',
      campaignType: 'Performance',
      spend: 3_290_000,
      startDate: '2026-02-01',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-011',
      platform: 'Meta Ads',
      campaignName: 'Back-to-Campus 2026 — School & College Burst',
      objective: 'Conversions',
      campaignType: 'Performance',
      spend: 2_980_000,
      startDate: '2026-05-15',
      endDate: '2026-08-15',
      status: 'Completed',
    },
    {
      campaignId: 'CMP-012',
      platform: 'Google Ads',
      campaignName: 'Shopping — School & Everyday Backpacks',
      objective: 'Conversions',
      campaignType: 'Performance',
      spend: 1_940_000,
      startDate: '2026-05-01',
      endDate: '2026-09-30',
      status: 'Completed',
    },
    {
      campaignId: 'CMP-013',
      platform: 'Creator Partnerships',
      campaignName: 'Tech Commuter Creators — Laptop Sleeve Demos',
      objective: 'Awareness',
      campaignType: 'Influencer',
      spend: 2_650_000,
      startDate: '2026-03-01',
      endDate: '2026-11-26',
      status: 'Active',
    },
    {
      campaignId: 'CMP-014',
      platform: 'Meta Ads',
      campaignName: 'Festive Gifting & Diwali Travel Edit',
      objective: 'Conversions',
      campaignType: 'Performance',
      spend: 3_410_000,
      startDate: '2026-09-25',
      endDate: '2026-11-20',
      status: 'Completed',
    },
    {
      campaignId: 'CMP-015',
      platform: 'Amazon Ads',
      campaignName: 'Amazon Great Indian Festival — High-Intent Defense',
      objective: 'Conversions',
      campaignType: 'Marketplace Sponsored',
      spend: 2_190_000,
      startDate: '2026-09-20',
      endDate: '2026-11-10',
      status: 'Paused',
    },
  ];

  return base.map((c) => ({ ...c, dataProvenance: 'synthetic' }));
}

function buildCreatives(
  rng: SeededRandom,
  campaigns: readonly Campaign[],
  products: readonly Product[]
): Creative[] {
  const productById = new Map(products.map((p) => [p.productId, p]));

  // Explicitly labelled synthetic examples inspired by discovery-call issues
  const featured: Omit<Creative, 'dataProvenance'>[] = [
    {
      creativeId: 'CRV-001',
      campaignId: 'CMP-002',
      creativeName: "Riya's What's in My Bag [Synthetic Example]",
      creatorName: 'Riya Deshpande (Synthetic Creator)',
      creativeFormat: 'Reels / Short Video',
      productId: 'PROD-002',
      promotedColour: 'Sage Green',
      advertisedLaptopClaim: 'Up to 15.6 inches',
      advertisedProductClaim: 'Fits work laptop, charger pouch, lunch box, and 1L bottle effortlessly',
      contentVersion: 'cv-2026.04',
      status: 'Active',
      isDiscoveryInspiredExample: true,
    },
    {
      creativeId: 'CRV-002',
      campaignId: 'CMP-002',
      creativeName: "Ananya's Dusty Rose Reel [Synthetic Example]",
      creatorName: 'Ananya Menon (Synthetic Creator)',
      creativeFormat: 'Reels / Short Video',
      productId: 'PROD-003',
      promotedColour: 'Dusty Rose',
      advertisedLaptopClaim: 'Up to 15.6 inches',
      advertisedProductClaim: 'Pastel studio-lit Dusty Rose commuter styling for hybrid office days',
      contentVersion: 'cv-2026.05',
      status: 'Flagged for Review',
      isDiscoveryInspiredExample: true,
    },
    {
      creativeId: 'CRV-003',
      campaignId: 'CMP-001',
      creativeName: 'Commuter 28L 16-Inch Laptop Fit Ad [Synthetic Example]',
      creatorName: 'Breltz Growth Studio (Synthetic)',
      creativeFormat: 'Product Demo Video',
      productId: 'PROD-001',
      promotedColour: 'Black',
      advertisedLaptopClaim: 'Up to 16 inches',
      advertisedProductClaim: 'Fits MacBook Pro 16-inch & thick work laptops with suspended armour sleeve',
      contentVersion: 'cv-2026.03-mismatch',
      status: 'Flagged for Review',
      isDiscoveryInspiredExample: true,
    },
    {
      creativeId: 'CRV-004',
      campaignId: 'CMP-013',
      creativeName: 'Commuter 28L Tech Packout — 16-Inch Claim Cutdown [Synthetic Example]',
      creatorName: 'Siddharth Tech Desk (Synthetic Creator)',
      creativeFormat: 'UGC Story',
      productId: 'PROD-001',
      promotedColour: 'Black',
      advertisedLaptopClaim: 'Up to 16 inches',
      advertisedProductClaim: 'All-in-one developer commute bag advertised as 16-inch compatible',
      contentVersion: 'cv-2026.06-mismatch',
      status: 'Flagged for Review',
      isDiscoveryInspiredExample: true,
    },
  ];

  const formats: Creative['creativeFormat'][] = [
    'Reels / Short Video',
    'Static Carousel',
    'Product Demo Video',
    'Sponsored Listing',
    'UGC Story',
  ];

  const creators = [
    'Breltz In-House Studio',
    'Nikhil Commutes (Synthetic)',
    'Kavya Travels (Synthetic)',
    'Campus Diaries India (Synthetic)',
    'Aarav Office Setup (Synthetic)',
    'Performance Agency Batch A',
    'Marketplace Catalog Auto-Gen',
  ];

  const claimTemplates = [
    'Weather-resistant ballistic fabric with luggage pass-through strap',
    'Ergonomic S-curve shoulder straps engineered for Indian metro commutes',
    'Dedicated padded tech bay with quick-access top valet pocket',
    'Cabin-compliant 40L clamshell opening for 4-day work trips',
    'Lightweight daily carry designed for campus books and bottle pockets',
    'Water-repellent matte finish with concealed passport pocket',
  ];

  const creatives: Creative[] = featured.map((c) => ({ ...c, dataProvenance: 'synthetic' }));

  for (let i = creatives.length + 1; i <= 40; i += 1) {
    const campaign = campaigns[(i - 1) % campaigns.length];
    let productPool = products;
    if (campaign.campaignId === 'CMP-001' || campaign.campaignId === 'CMP-013') {
      productPool = products.filter((p) => p.productLine === 'Commuter');
    } else if (campaign.campaignId === 'CMP-007' || campaign.campaignId === 'CMP-010') {
      productPool = products.filter((p) => p.productLine === 'Voyager');
    } else if (campaign.campaignId === 'CMP-011' || campaign.campaignId === 'CMP-012') {
      productPool = products.filter((p) => p.category === 'School Bags' || p.productLine === 'Urban');
    } else if (campaign.campaignId === 'CMP-008') {
      productPool = products.filter((p) => p.colour === 'Dusty Rose' || p.colour === 'Sage Green');
    }

    const product = productById.get(rng.pick(productPool).productId) ?? products[0];
    const isMarketplace = campaign.platform === 'Amazon Ads' || campaign.platform === 'Myntra PLA';
    const format: Creative['creativeFormat'] = isMarketplace
      ? 'Sponsored Listing'
      : rng.pick(formats.filter((f) => f !== 'Sponsored Listing'));

    // One additional subtle mismatch on Commuter 28L Sage Green so Claim Consistency check finds 3 total creatives
    const introduceMismatch = i === 18 && product.productLine === 'Commuter';
    const advertisedLaptopClaim = introduceMismatch
      ? 'Up to 16 inches'
      : product.officialLaptopCompatibility;

    creatives.push({
      creativeId: padId('CRV', i, 3),
      campaignId: campaign.campaignId,
      creativeName: `${product.productName} ${product.colour} — ${format} #${i}`,
      creatorName: isMarketplace ? 'Marketplace Catalog Team' : rng.pick(creators),
      creativeFormat: format,
      productId: product.productId,
      promotedColour: product.colour,
      advertisedLaptopClaim,
      advertisedProductClaim: rng.pick(claimTemplates),
      contentVersion: `cv-2026.${String(rng.int(1, 10)).padStart(2, '0')}`,
      status: introduceMismatch ? 'Flagged for Review' : rng.weightedPick([
        { value: 'Active', weight: 72 },
        { value: 'Paused', weight: 18 },
        { value: 'Archived', weight: 10 },
      ]),
      isDiscoveryInspiredExample: false,
      dataProvenance: 'synthetic',
    });
  }

  return creatives;
}

function buildProductContentVersions(products: readonly Product[]): ProductContentVersion[] {
  const versions: ProductContentVersion[] = [];
  let idx = 1;

  const channels: ProductContentVersion['channel'][] = ['Website', 'Amazon', 'Myntra'];

  for (const product of products) {
    for (const channel of channels) {
      // Skip Junior Explorer on Myntra to keep listing catalog realistic (~59 versions)
      if (product.productName === 'Junior Explorer 18L' && channel === 'Myntra') {
        continue;
      }

      let advertisedLaptopCompatibility = product.officialLaptopCompatibility;
      let imageSetVersion = 'img-2026-v3';
      let dimensionsVisibility: ProductContentVersion['dimensionsVisibility'] =
        'Clear Spec Table & Diagram';
      let contentStatus: ProductContentVersion['contentStatus'] = 'Published';
      let claimConsistencyStatus: ProductContentVersion['claimConsistencyStatus'] = 'Consistent';
      let versionDate = '2026-09-18';
      let productTitle = `Breltz ${product.productName} (${product.colour}) — ${product.variant}`;

      // Illustrative Commuter 28L laptop compatibility claim mismatch on Website/Amazon landing variant
      if (product.productId === 'PROD-001' && channel === 'Amazon') {
        advertisedLaptopCompatibility = 'Up to 16 inches';
        claimConsistencyStatus = 'Claim Mismatch';
        contentStatus = 'Needs Audit';
        versionDate = '2026-04-12';
        productTitle = 'Breltz Commuter 28L Black — Fits Up to 16-Inch Laptop Backpack';
      }

      // Illustrative outdated Myntra listings (discovery-call context)
      if (
        channel === 'Myntra' &&
        (product.productId === 'PROD-001' ||
          product.productId === 'PROD-003' ||
          product.productId === 'PROD-006' ||
          product.productId === 'PROD-016')
      ) {
        imageSetVersion = 'img-2024-v1-legacy';
        dimensionsVisibility = product.productId === 'PROD-003' ? 'Missing' : 'Partially Hidden';
        contentStatus = 'Outdated';
        claimConsistencyStatus =
          product.productId === 'PROD-001' ? 'Claim Mismatch' : 'Outdated Listing';
        if (product.productId === 'PROD-001') {
          advertisedLaptopCompatibility = 'Up to 16 inches';
        }
        versionDate = '2025-02-14';
      } else if (
        (channel === 'Myntra' && product.productLine === 'Urban') ||
        (channel === 'Amazon' && product.productId === 'PROD-013')
      ) {
        dimensionsVisibility = 'Missing';
        imageSetVersion = 'img-2025-v2';
        contentStatus = 'Needs Audit';
        claimConsistencyStatus = 'Incomplete Content';
        versionDate = '2025-11-05';
      } else if (channel === 'Myntra') {
        dimensionsVisibility = 'Text Only';
        versionDate = '2026-06-22';
      }

      versions.push({
        contentVersionId: padId('PCV', idx, 3),
        productId: product.productId,
        channel,
        versionDate,
        productTitle,
        advertisedLaptopCompatibility,
        imageSetVersion,
        dimensionsVisibility,
        contentStatus,
        claimConsistencyStatus,
        dataProvenance: 'synthetic',
      });
      idx += 1;
    }
  }

  return versions;
}

/** Picks a realistic seasonally weighted order date in [SYNTHETIC_WINDOW_START, SYNTHETIC_WINDOW_END]. */
function pickSeasonalOrderDate(rng: SeededRandom): string {
  // 12 months from Dec 2025 (0) through Nov 2026 (11)
  // Elevated demand during Jun-Jul (Back-to-School) and Oct-Nov (Festive / Diwali)
  const monthWeights: WeightedOption<{ startOffset: number; days: number }>[] = [
    { value: { startOffset: 0, days: 31 }, weight: 8.5 },   // Dec 2025
    { value: { startOffset: 31, days: 31 }, weight: 7.2 },  // Jan 2026
    { value: { startOffset: 62, days: 28 }, weight: 6.8 },  // Feb 2026
    { value: { startOffset: 90, days: 31 }, weight: 7.4 },  // Mar 2026
    { value: { startOffset: 121, days: 30 }, weight: 7.6 }, // Apr 2026
    { value: { startOffset: 151, days: 31 }, weight: 8.2 }, // May 2026
    { value: { startOffset: 182, days: 30 }, weight: 10.6 },// Jun 2026 (Campus)
    { value: { startOffset: 212, days: 31 }, weight: 10.2 },// Jul 2026 (Campus)
    { value: { startOffset: 243, days: 31 }, weight: 7.9 }, // Aug 2026
    { value: { startOffset: 274, days: 30 }, weight: 8.4 }, // Sep 2026
    { value: { startOffset: 304, days: 31 }, weight: 12.4 },// Oct 2026 (Festive)
    { value: { startOffset: 335, days: 26 }, weight: 10.8 },// Nov 1-26 2026
  ];

  const bucket = rng.weightedPick(monthWeights);
  const offset = bucket.startOffset + rng.int(0, bucket.days - 1);
  return addDaysIso(SYNTHETIC_WINDOW_START, offset);
}

export function generateSyntheticDataset(seed: string = DEFAULT_SYNTHETIC_SEED): SyntheticDataset {
  const rng = new SeededRandom(seed);

  // 1. Products (21 SKUs & variants)
  const products = buildProducts();
  const productById = new Map(products.map((p) => [p.productId, p]));

  // 2. Campaigns (15) & Creatives (40)
  const campaigns = buildCampaigns();
  const creatives = buildCreatives(rng, campaigns, products);
  const creativesByCampaign = new Map<string, Creative[]>();
  for (const crv of creatives) {
    const list = creativesByCampaign.get(crv.campaignId) ?? [];
    list.push(crv);
    creativesByCampaign.set(crv.campaignId, list);
  }

  // 3. Product Content Versions
  const productContentVersions = buildProductContentVersions(products);

  // 4. Customers (2,000 fictional profiles)
  const locationWeights: WeightedOption<CityLocation>[] = INDIAN_LOCATIONS.map((loc) => ({
    value: loc,
    weight: loc.weight,
  }));

  const segmentWeights: WeightedOption<CustomerSegment>[] = [
    { value: 'Urban Commuter', weight: 38 },
    { value: 'College & Campus', weight: 22 },
    { value: 'Frequent Traveller', weight: 17 },
    { value: 'Value Shopper', weight: 15 },
    { value: 'Corporate Buyer', weight: 8 },
  ];

  const acquisitionWeights: WeightedOption<AcquisitionChannel>[] = [
    { value: 'Meta Ads', weight: 28 },
    { value: 'Amazon Marketplace', weight: 23 },
    { value: 'Google Search', weight: 14 },
    { value: 'Instagram Creator', weight: 12 },
    { value: 'Myntra Marketplace', weight: 11 },
    { value: 'Organic / Direct', weight: 7 },
    { value: 'Corporate Outreach', weight: 5 },
  ];

  const customers: Customer[] = [];
  for (let i = 1; i <= 2000; i += 1) {
    const loc = rng.weightedPick(locationWeights);
    const segment = rng.weightedPick(segmentWeights);
    const acquisitionChannel: AcquisitionChannel =
      segment === 'Corporate Buyer' && rng.chance(0.75)
        ? 'Corporate Outreach'
        : rng.weightedPick(acquisitionWeights);

    const whatsappConsent = rng.chance(0.78);
    const emailConsent = rng.chance(0.68);
    const smsConsent = rng.chance(0.54);

    let communicationPreference: CommunicationPreference = 'Opted Out';
    if (whatsappConsent && rng.chance(0.68)) {
      communicationPreference = 'WhatsApp';
    } else if (emailConsent && rng.chance(0.72)) {
      communicationPreference = 'Email';
    } else if (smsConsent) {
      communicationPreference = 'SMS';
    } else if (whatsappConsent) {
      communicationPreference = 'WhatsApp';
    } else if (emailConsent) {
      communicationPreference = 'Email';
    }

    customers.push({
      customerId: padId('CUST', i, 4),
      customerName: `${rng.pick(FIRST_NAMES)} ${rng.pick(LAST_NAMES)}`,
      customerSegment: segment,
      firstOrderDate: SYNTHETIC_WINDOW_START, // reconciled after orders are generated
      firstEligibleOrderDate: null, // reconciled after orders are generated
      acquisitionChannel,
      city: loc.city,
      state: loc.state,
      customerType: 'No Eligible Purchase', // reconciled from eligible non-Cancelled, non-RTO orders
      totalOrderCount: 0,
      eligiblePurchaseCount: 0,
      preWindowPurchaseCount: 0,
      lifecycleAsOfDate: SYNTHETIC_REFERENCE_DATE,
      emailConsent,
      whatsappConsent,
      smsConsent,
      communicationPreference,
      dataProvenance: 'synthetic',
    });
  }

  // 5. Assign 5,000 orders across 2,000 customers (every customer gets >= 1 order; repeat buyers get 2-5)
  const customerOrderAssignments: number[] = [];
  for (let i = 0; i < 2000; i += 1) {
    customerOrderAssignments.push(i);
  }
  // Pool of repeat-prone customer indices (approx 58% of customers become repeat buyers across 5,000 orders)
  const repeatCandidates = rng.shuffle(Array.from({ length: 2000 }, (_, idx) => idx)).slice(0, 1180);
  for (let i = 0; i < 3000; i += 1) {
    customerOrderAssignments.push(rng.pick(repeatCandidates));
  }
  const shuffledAssignments = rng.shuffle(customerOrderAssignments);

  // Build weighted product tables per channel (Commuter 28L stronger on Website)
  const websiteProductWeights: WeightedOption<Product>[] = products.map((p) => {
    if (p.productId === 'PROD-001') return { value: p, weight: 16 };
    if (p.productId === 'PROD-002') return { value: p, weight: 9 };
    if (p.productId === 'PROD-003') return { value: p, weight: 8 };
    if (p.productLine === 'Voyager') return { value: p, weight: 5.2 };
    if (p.productLine === 'Commuter') return { value: p, weight: 4.5 };
    return { value: p, weight: 3.1 };
  });

  const marketplaceProductWeights: WeightedOption<Product>[] = products.map((p) => {
    if (p.productLine === 'Commuter') return { value: p, weight: 7.5 };
    if (p.colour === 'Dusty Rose' || p.colour === 'Sage Green') return { value: p, weight: 6.2 };
    return { value: p, weight: 4.2 };
  });

  const channelWeights: WeightedOption<SalesChannel>[] = [
    { value: 'Website', weight: 55 },
    { value: 'Amazon', weight: 25 },
    { value: 'Myntra', weight: 12 },
    { value: 'Corporate & Pop-Up', weight: 8 },
  ];

  // Generate draft order dates & sort chronologically so ORD-00001..ORD-05000 progress cleanly in time
  const orderDates = Array.from({ length: 5000 }, () => pickSeasonalOrderDate(rng)).sort();

  const orders: Order[] = [];
  const orderLineItems: OrderLineItem[] = [];
  const attributions: Attribution[] = [];
  const fulfilments: Fulfilment[] = [];
  const returns: ReturnRecord[] = [];
  const qcInspections: QcInspection[] = [];
  const reverseLogistics: ReverseLogistics[] = [];

  const customerOrderCount = new Map<string, number>();
  const customerEarliestDate = new Map<string, string>();
  const ordersByCustomer = new Map<string, Order[]>();
  const lineItemsByOrder = new Map<string, OrderLineItem[]>();

  let lineItemSeq = 1;
  let returnSeq = 1;
  let qcSeq = 1;
  let revLogSeq = 1;

  for (let i = 0; i < 5000; i += 1) {
    const orderId = padId('ORD', i + 1, 5);
    const customer = customers[shuffledAssignments[i]];
    const orderDate = orderDates[i];

    // Pick channel with subtle alignment to customer segment
    const channel: SalesChannel =
      customer.customerSegment === 'Corporate Buyer' && rng.chance(0.7)
        ? 'Corporate & Pop-Up'
        : rng.weightedPick(channelWeights);

    // Payment mode: Website COD ~35%, Amazon ~24%, Myntra ~31%, Corporate 0%
    let paymentMode: PaymentMode = 'Prepaid';
    if (channel === 'Website' && rng.chance(0.35)) paymentMode = 'COD';
    else if (channel === 'Amazon' && rng.chance(0.24)) paymentMode = 'COD';
    else if (channel === 'Myntra' && rng.chance(0.31)) paymentMode = 'COD';

    // Line items: ~24% multi-line orders (2-3 items), Corporate can have higher qty per line
    const lineCount = rng.weightedPick([
      { value: 1, weight: 76 },
      { value: 2, weight: 19 },
      { value: 3, weight: 5 },
    ]);

    const selectedProducts: Product[] = [];
    const pool = channel === 'Website' ? websiteProductWeights : marketplaceProductWeights;
    while (selectedProducts.length < lineCount) {
      const candidate = rng.weightedPick(pool);
      if (!selectedProducts.some((p) => p.productId === candidate.productId)) {
        selectedProducts.push(candidate);
      }
    }

    let grossOrderValue = 0;
    let totalDiscount = 0;
    const currentLineItems: OrderLineItem[] = [];

    for (const prod of selectedProducts) {
      const quantity =
        channel === 'Corporate & Pop-Up'
          ? rng.int(2, 6)
          : rng.chance(0.11)
            ? 2
            : 1;
      const unitPrice = prod.listPrice;
      const lineGross = unitPrice * quantity;
      const discountPct =
        channel === 'Corporate & Pop-Up'
          ? rng.float(0.1, 0.18, 2)
          : rng.chance(0.62)
            ? rng.float(0.05, 0.15, 2)
            : 0;
      const discount = Math.round(lineGross * discountPct);
      const lineRevenue = lineGross - discount;

      const lineItem: OrderLineItem = {
        lineItemId: padId('OLI', lineItemSeq, 6),
        orderId,
        productId: prod.productId,
        quantity,
        unitPrice,
        discount,
        lineRevenue,
        unitCogs: prod.unitCogs,
        dataProvenance: 'synthetic',
      };
      lineItemSeq += 1;

      grossOrderValue += lineGross;
      totalDiscount += discount;
      orderLineItems.push(lineItem);
      currentLineItems.push(lineItem);
    }

    const netOrderValue = grossOrderValue - totalDiscount;
    const shippingFee =
      channel === 'Corporate & Pop-Up' ? 0 : netOrderValue >= 2500 ? 0 : 99;
    const paymentFee =
      paymentMode === 'COD'
        ? 45
        : Math.round(netOrderValue * 0.019);

    // Attribution generation (supporting Complete, Partial UTM, Missing UTM, Direct / Organic)
    let attrCampaignId: string | null = null;
    let attrCreativeId: string | null = null;
    let attrSource: string | null = null;
    let attrMedium: string | null = null;
    let touchpointType: Attribution['touchpointType'] = 'Direct / Unattributed';
    let attributionModel: Attribution['attributionModel'] = 'Unattributed';
    let attributionConfidence: Attribution['attributionConfidence'] = 'None';
    let trackingCoverageStatus: Attribution['trackingCoverageStatus'] = 'Direct / Organic';
    let isAssisted = false;

    if (channel === 'Corporate & Pop-Up') {
      trackingCoverageStatus = 'Direct / Organic';
      attrSource = 'corporate_sales';
      attrMedium = 'offline';
      touchpointType = 'Direct / Unattributed';
      attributionModel = 'Unattributed';
      attributionConfidence = 'Low';
    } else {
      const coverageRoll = rng.next();
      if (coverageRoll < 0.155) {
        // Deliberate Missing UTM gap (surfaces in Data Quality warnings)
        trackingCoverageStatus = 'Missing UTM';
        attrCampaignId = null;
        attrCreativeId = null;
        attrSource = null;
        attrMedium = null;
        touchpointType = 'Direct / Unattributed';
        attributionModel = 'Unattributed';
        attributionConfidence = 'None';
      } else if (coverageRoll < 0.275) {
        // Organic / Direct
        trackingCoverageStatus = 'Direct / Organic';
        attrSource = channel === 'Website' ? 'direct' : channel.toLowerCase();
        attrMedium = 'organic';
        touchpointType = 'Direct / Unattributed';
        attributionModel = 'Unattributed';
        attributionConfidence = 'Low';
      } else {
        // Paid / Creator campaign matched by channel
        const eligibleCampaigns = campaigns.filter((c) => {
          if (channel === 'Amazon') return c.platform === 'Amazon Ads';
          if (channel === 'Myntra') return c.platform === 'Myntra PLA';
          return (
            c.platform === 'Meta Ads' ||
            c.platform === 'Google Ads' ||
            c.platform === 'Creator Partnerships'
          );
        });
        const pickedCampaign = rng.pick(eligibleCampaigns);
        attrCampaignId = pickedCampaign.campaignId;
        const campCreatives = creativesByCampaign.get(pickedCampaign.campaignId) ?? [];

        const isPartialUtm = coverageRoll < 0.345;
        if (isPartialUtm) {
          trackingCoverageStatus = 'Partial UTM';
          attrCreativeId = null;
          attributionConfidence = 'Medium';
        } else {
          trackingCoverageStatus = 'Complete';
          // Bias Commuter 28L orders slightly toward discovery-inspired creatives when eligible
          const hasCommuter28 = currentLineItems.some(
            (li) => li.productId === 'PROD-001' || li.productId === 'PROD-002' || li.productId === 'PROD-003'
          );
          const matchingProdCreatives = campCreatives.filter((cr) =>
            currentLineItems.some((li) => li.productId === cr.productId)
          );
          const creativePool =
            hasCommuter28 && matchingProdCreatives.length > 0 && rng.chance(0.65)
              ? matchingProdCreatives
              : campCreatives;
          attrCreativeId = creativePool.length > 0 ? rng.pick(creativePool).creativeId : null;
          attributionConfidence = 'High';
        }

        if (pickedCampaign.platform === 'Meta Ads') {
          attrSource = 'meta';
          attrMedium = 'paid_social';
          touchpointType = rng.chance(0.22) ? 'Assisted Social View' : 'Paid Click';
        } else if (pickedCampaign.platform === 'Google Ads') {
          attrSource = 'google';
          attrMedium = 'cpc';
          touchpointType = 'Paid Click';
        } else if (pickedCampaign.platform === 'Creator Partnerships') {
          attrSource = 'instagram';
          attrMedium = 'creator';
          touchpointType = 'Creator Link';
        } else if (pickedCampaign.platform === 'Amazon Ads') {
          attrSource = 'amazon';
          attrMedium = 'sponsored_ads';
          touchpointType = 'Marketplace Ad Click';
        } else {
          attrSource = 'myntra';
          attrMedium = 'pla';
          touchpointType = 'Marketplace Ad Click';
        }

        attributionModel = rng.weightedPick([
          { value: 'Last Non-Direct Click', weight: 58 },
          { value: 'Data-Driven Proxy', weight: 24 },
          { value: 'Platform Reported', weight: 18 },
        ]);
        isAssisted = touchpointType === 'Assisted Social View' || rng.chance(0.26);
      }
    }

    // Derive explicit 9-way AttributionClassification deterministically without shifting main PRNG
    const orderHash = hashSeedToUint32(orderId);
    let attributionClassification: AttributionClassification;
    if (channel === 'Corporate & Pop-Up') {
      trackingCoverageStatus = 'Offline / Corporate';
      attributionClassification = 'Corporate';
    } else if (trackingCoverageStatus === 'Missing UTM') {
      if (orderHash % 10 === 0) {
        trackingCoverageStatus = 'Unresolved';
        attrSource = 'unknown';
        attrMedium = 'unresolved';
        attributionClassification = 'Unknown / Unresolved';
      } else {
        attributionClassification = 'Missing UTM';
      }
    } else if (trackingCoverageStatus === 'Partial UTM') {
      attributionClassification = 'Partial UTM';
    } else if (channel === 'Amazon' || channel === 'Myntra') {
      attributionClassification = 'Marketplace-Originated';
    } else if (trackingCoverageStatus === 'Direct / Organic') {
      // Split Website Direct vs Organic deterministically
      if (orderHash % 2 === 0) {
        attrSource = 'direct';
        attrMedium = 'none';
        attributionClassification = 'Direct';
      } else {
        attrSource = orderHash % 4 === 1 ? 'google_organic' : 'instagram_organic';
        attrMedium = 'organic';
        attributionClassification = 'Organic';
      }
    } else {
      // Website Complete Paid / Creator attribution
      attributionClassification = isAssisted ? 'Assisted Paid' : 'Paid Attributed';
    }

    attributions.push({
      attributionId: padId('ATTR', i + 1, 5),
      orderId,
      campaignId: attrCampaignId,
      creativeId: attrCreativeId,
      source: attrSource,
      medium: attrMedium,
      touchpointType,
      attributionModel,
      attributionConfidence,
      isAssisted,
      trackingCoverageStatus,
      attributionClassification,
      dataProvenance: 'synthetic',
    });

    // Fulfilment lifecycle
    const daysUntilWindowEnd = diffDaysIso(orderDate, SYNTHETIC_WINDOW_END);
    const partner: FulfilmentPartner =
      channel === 'Amazon'
        ? 'Amazon Easy Ship'
        : channel === 'Myntra'
          ? 'Myntra Logistics'
          : channel === 'Corporate & Pop-Up'
            ? 'Breltz Direct Dispatch'
            : rng.weightedPick([
                { value: 'Delhivery Surface', weight: 48 },
                { value: 'Blue Dart Express', weight: 30 },
                { value: 'Xpressbees', weight: 22 },
              ]);

    const forwardShippingCost =
      channel === 'Corporate & Pop-Up'
        ? rng.int(160, 280)
        : rng.int(78, 138);

    let orderStatus: OrderStatus = 'Delivered';
    let shipmentStatus: Fulfilment['shipmentStatus'] = 'Delivered';
    let dispatchDate: string | null = null;
    let deliveryDate: string | null = null;
    let deliveryAttemptCount = 0;
    let rtoStatus: Fulfilment['rtoStatus'] = 'None';
    let rtoDate: string | null = null;
    let reversePickupDate: string | null = null;
    let reverseTransitDays: number | null = null;

    const isCancelled = rng.chance(0.032);
    const isVeryRecentInTransit = !isCancelled && daysUntilWindowEnd <= 2;

    if (isCancelled) {
      orderStatus = 'Cancelled';
      shipmentStatus = 'Cancelled';
      deliveryAttemptCount = 0;
    } else if (isVeryRecentInTransit) {
      dispatchDate = addDaysIso(orderDate, Math.min(1, daysUntilWindowEnd));
      orderStatus = 'In Transit';
      shipmentStatus = 'In Transit';
      deliveryAttemptCount = 0;
    } else {
      const dispatchLag = rng.int(1, 2);
      dispatchDate = addDaysIso(orderDate, dispatchLag);

      // Strict COD RTO logic: ONLY COD orders experience COD RTO (~17.6% of shipped COD)
      const triggersRto = paymentMode === 'COD' && rng.chance(0.176);

      if (triggersRto) {
        orderStatus = 'RTO';
        shipmentStatus = 'RTO';
        deliveryDate = null;
        deliveryAttemptCount = rng.int(2, 3);
        const rtoLag = rng.int(3, 6);
        rtoDate = addDaysIso(dispatchDate, rtoLag);
        const transitDays = rng.int(7, 11);
        const rtoDelivered = diffDaysIso(rtoDate, SYNTHETIC_WINDOW_END) >= transitDays;
        rtoStatus = rtoDelivered ? 'RTO Delivered to Origin' : 'RTO Initiated';
        reverseTransitDays = rtoDelivered ? transitDays : null;

        // Generate strictly separated Courier RTO records per line item (refundAmount === 0)
        const rtoReason = rng.weightedPick<ReturnReasonCategory>([
          { value: 'Courier RTO - Customer Unavailable', weight: 46 },
          { value: 'Courier RTO - Refused at Doorstep', weight: 36 },
          { value: 'Courier RTO - Address Unreachable', weight: 18 },
        ]);

        for (const li of currentLineItems) {
          const returnId = padId('RET', returnSeq, 5);
          returnSeq += 1;

          const rtoReceivedDate = rtoDelivered ? addDaysIso(rtoDate, transitDays) : null;
          let rtoQcLifecycle: QcLifecycleStatus = rtoDelivered
            ? 'Awaiting QC'
            : 'In Reverse Transit';

          // Reverse logistics cost for RTO (pickupCost = 0 because courier never delivered; reverse freight applies)
          const reverseShippingCost = rng.int(85, 135);
          const processingCost = rng.int(20, 35);
          reverseLogistics.push({
            reverseLogisticsId: padId('RVL', revLogSeq, 5),
            returnId,
            pickupCost: 0,
            reverseShippingCost,
            processingCost,
            totalReverseCost: reverseShippingCost + processingCost,
            inventoryBlockedDays: (reverseTransitDays ?? rng.int(6, 9)) + rng.int(2, 5),
            dataProvenance: 'synthetic',
          });
          revLogSeq += 1;

          // QC Inspection once RTO reaches origin warehouse (never emit future-dated QC past SYNTHETIC_WINDOW_END)
          if (rtoDelivered && rtoReceivedDate) {
            const inspectionDate = addDaysIso(rtoReceivedDate, rng.int(1, 2));
            const qcGrade = rng.weightedPick<QcGrade>([
              { value: 'Grade A', weight: 82 },
              { value: 'Grade B', weight: 14 },
              { value: 'Non-Resellable', weight: 4 },
            ]);
            if (inspectionDate <= SYNTHETIC_WINDOW_END) {
              const { condition, resellableStatus, damageCategory, recoveryFactor } =
                deriveQcOutcome(qcGrade, true);
              qcInspections.push({
                inspectionId: padId('QCI', qcSeq, 5),
                returnId,
                inspectionDate,
                qcGrade,
                condition,
                resellableStatus,
                damageCategory,
                recoveryValue: Math.round(li.lineRevenue * recoveryFactor),
                dataProvenance: 'synthetic',
              });
              qcSeq += 1;
              rtoQcLifecycle = 'QC Completed';
            } else {
              rtoQcLifecycle = 'Awaiting QC';
            }
          }

          returns.push({
            returnId,
            orderId,
            lineItemId: li.lineItemId,
            customerId: customer.customerId,
            returnType: 'Courier RTO',
            returnInitiatedDate: rtoDate,
            physicalReceiptDate: rtoReceivedDate,
            isPhysicallyReceived: rtoDelivered,
            qcRequired: true,
            qcLifecycleStatus: rtoQcLifecycle,
            returnReasonCategory: rtoReason,
            returnReasonText:
              rtoReason === 'Courier RTO - Refused at Doorstep'
                ? 'Customer declined COD parcel at doorstep on final attempt.'
                : rtoReason === 'Courier RTO - Customer Unavailable'
                  ? 'Consignee unavailable across scheduled COD delivery attempts.'
                  : 'Incomplete delivery address / pin-code verification failed.',
            returnStatus:
              rtoQcLifecycle === 'QC Completed'
                ? 'RTO Closed at Origin'
                : rtoDelivered
                  ? 'Received at Warehouse'
                  : 'Reverse In Transit',
            refundAmount: 0,
            returnedQuantity: li.quantity,
            returnChannel: channel,
            dataProvenance: 'synthetic',
          });
        }
      } else {
        // Successfully Delivered order
        const transitForward = rng.int(2, 5);
        deliveryDate = addDaysIso(dispatchDate, transitForward);
        shipmentStatus = 'Delivered';
        deliveryAttemptCount = rng.weightedPick([
          { value: 1, weight: 84 },
          { value: 2, weight: 13 },
          { value: 3, weight: 3 },
        ]);
        rtoStatus = 'None';

        // Customer-Initiated Return probability by channel (only if delivered early enough)
        const daysAfterDelivery = diffDaysIso(deliveryDate, SYNTHETIC_WINDOW_END);
        let returnProb = 0.02; // Corporate & Pop-Up
        if (channel === 'Website') returnProb = 0.214;
        else if (channel === 'Amazon') returnProb = 0.136;
        else if (channel === 'Myntra') returnProb = 0.308;

        // Slight elevation if order was attributed to a 16-inch laptop claim creative or Dusty Rose reel
        if (attrCreativeId === 'CRV-003' || attrCreativeId === 'CRV-004') {
          returnProb = Math.min(0.42, returnProb + 0.11);
        } else if (attrCreativeId === 'CRV-002') {
          returnProb = Math.min(0.38, returnProb + 0.07);
        }

        if (daysAfterDelivery >= 2 && rng.chance(returnProb)) {
          // Support partial returns on multi-line orders and multi-quantity lines
          let returnedLines: { item: OrderLineItem; qty: number }[] = [];
          if (currentLineItems.length > 1 && rng.chance(0.55)) {
            // Partial return: subset of line items
            const chosen = rng.pick(currentLineItems);
            returnedLines = [{ item: chosen, qty: chosen.quantity > 1 && rng.chance(0.5) ? 1 : chosen.quantity }];
          } else {
            returnedLines = currentLineItems.map((item) => ({
              item,
              qty: item.quantity > 1 && rng.chance(0.35) ? rng.int(1, item.quantity - 1) : item.quantity,
            }));
          }

          const totalOrderedQty = currentLineItems.reduce((sum, li) => sum + li.quantity, 0);
          const totalReturnedQty = returnedLines.reduce((sum, entry) => sum + entry.qty, 0);
          orderStatus = totalReturnedQty < totalOrderedQty ? 'Partially Returned' : 'Returned';

          const returnDelay = rng.int(1, Math.min(12, daysAfterDelivery));
          const returnInitDate = addDaysIso(deliveryDate, returnDelay);
          const pickupDelay = rng.int(1, 2);
          reversePickupDate = addDaysIso(returnInitDate, pickupDelay);
          const revDays = rng.int(8, 10);
          reverseTransitDays = revDays;

          const receivedDate = addDaysIso(reversePickupDate, revDays);
          const isReceived = diffDaysIso(receivedDate, SYNTHETIC_WINDOW_END) >= 0;

          for (const { item: li, qty } of returnedLines) {
            const prod = productById.get(li.productId)!;
            const returnId = padId('RET', returnSeq, 5);
            returnSeq += 1;

            const reasonCategory = pickCustomerReturnReason(rng, prod, channel, attrCreativeId);
            const reasonText = buildReturnReasonText(reasonCategory, prod, channel);

            const proratedRefund = Math.round((li.lineRevenue / li.quantity) * qty);
            const isRefunded = isReceived && diffDaysIso(receivedDate, SYNTHETIC_WINDOW_END) >= 2;
            const pickupCompleted = diffDaysIso(reversePickupDate, SYNTHETIC_WINDOW_END) >= 0;

            // Reverse logistics: ₹140-180 reverse pickup aligned with discovery context
            const pickupCost = rng.int(140, 180);
            const reverseShippingCost = rng.int(45, 75);
            const processingCost = rng.int(25, 45);
            reverseLogistics.push({
              reverseLogisticsId: padId('RVL', revLogSeq, 5),
              returnId,
              pickupCost,
              reverseShippingCost,
              processingCost,
              totalReverseCost: pickupCost + reverseShippingCost + processingCost,
              inventoryBlockedDays: revDays + rng.int(2, 5),
              dataProvenance: 'synthetic',
            });
            revLogSeq += 1;

            let qcLifecycleStatus: QcLifecycleStatus = isReceived
              ? 'Awaiting QC'
              : pickupCompleted
                ? 'In Reverse Transit'
                : 'Awaiting Reverse Pickup';

            // QC Inspection after warehouse receipt (never emit future-dated QC past SYNTHETIC_WINDOW_END)
            if (isReceived) {
              const inspectionDate = addDaysIso(receivedDate, rng.int(1, 2));
              const isDefectReason =
                reasonCategory === 'Quality / Stitching Defect' ||
                reasonCategory === 'Damaged in Transit';
              const qcGrade = isDefectReason
                ? rng.weightedPick<QcGrade>([
                    { value: 'Grade A', weight: 12 },
                    { value: 'Grade B', weight: 38 },
                    { value: 'Non-Resellable', weight: 50 },
                  ])
                : rng.weightedPick<QcGrade>([
                    { value: 'Grade A', weight: 64 },
                    { value: 'Grade B', weight: 27 },
                    { value: 'Non-Resellable', weight: 9 },
                  ]);

              if (inspectionDate <= SYNTHETIC_WINDOW_END) {
                const { condition, resellableStatus, damageCategory, recoveryFactor } =
                  deriveQcOutcome(qcGrade, false);
                qcInspections.push({
                  inspectionId: padId('QCI', qcSeq, 5),
                  returnId,
                  inspectionDate,
                  qcGrade,
                  condition,
                  resellableStatus,
                  damageCategory,
                  recoveryValue: Math.round(proratedRefund * recoveryFactor),
                  dataProvenance: 'synthetic',
                });
                qcSeq += 1;
                qcLifecycleStatus = 'QC Completed';
              } else {
                qcLifecycleStatus = 'Awaiting QC';
              }
            }

            const returnStatus: ReturnRecord['returnStatus'] =
              qcLifecycleStatus === 'QC Completed' && isRefunded
                ? 'Refund Completed'
                : isReceived
                  ? 'Received at Warehouse'
                  : pickupCompleted
                    ? 'Reverse In Transit'
                    : 'Initiated';

            returns.push({
              returnId,
              orderId,
              lineItemId: li.lineItemId,
              customerId: customer.customerId,
              returnType: 'Customer-Initiated Return',
              returnInitiatedDate: returnInitDate,
              physicalReceiptDate: isReceived ? receivedDate : null,
              isPhysicallyReceived: isReceived,
              qcRequired: true,
              qcLifecycleStatus,
              returnReasonCategory: reasonCategory,
              returnReasonText: reasonText,
              returnStatus,
              refundAmount: proratedRefund,
              returnedQuantity: qty,
              returnChannel: channel,
              dataProvenance: 'synthetic',
            });
          }
        }
      }
    }

    fulfilments.push({
      fulfilmentId: padId('FUL', i + 1, 5),
      orderId,
      fulfilmentPartner: partner,
      dispatchDate,
      deliveryDate,
      shipmentStatus,
      deliveryAttemptCount,
      rtoStatus,
      rtoDate,
      reversePickupDate,
      reverseTransitDays,
      forwardShippingCost,
      dataProvenance: 'synthetic',
    });

    const orderRecord: Order = {
      orderId,
      customerId: customer.customerId,
      orderDate,
      channel,
      paymentMode,
      orderStatus,
      grossOrderValue,
      discount: totalDiscount,
      netOrderValue,
      shippingFee,
      paymentFee,
      city: customer.city,
      state: customer.state,
      campaignId: attrCampaignId,
      lineItemCount: currentLineItems.length,
      dataProvenance: 'synthetic',
    };

    orders.push(orderRecord);
    lineItemsByOrder.set(orderId, currentLineItems);

    const prevCount = customerOrderCount.get(customer.customerId) ?? 0;
    customerOrderCount.set(customer.customerId, prevCount + 1);
    const earliest = customerEarliestDate.get(customer.customerId);
    if (!earliest || orderDate < earliest) {
      customerEarliestDate.set(customer.customerId, orderDate);
    }
    const custOrders = ordersByCustomer.get(customer.customerId) ?? [];
    custOrders.push(orderRecord);
    ordersByCustomer.set(customer.customerId, custOrders);
  }

  // Reconcile customer firstOrderDate, eligiblePurchaseCount, and customerType as of SYNTHETIC_REFERENCE_DATE.
  // Cancelled and undelivered RTO orders are strictly excluded from eligible purchase counts.
  for (const cust of customers) {
    const allCustOrders = ordersByCustomer.get(cust.customerId) ?? [];
    const eligibleOrders = allCustOrders.filter(
      (o) => o.orderStatus !== 'Cancelled' && o.orderStatus !== 'RTO'
    );
    const eligibleDates = eligibleOrders.map((o) => o.orderDate).sort();

    cust.totalOrderCount = allCustOrders.length;
    cust.eligiblePurchaseCount = eligibleOrders.length;
    cust.preWindowPurchaseCount = 0;
    cust.lifecycleAsOfDate = SYNTHETIC_REFERENCE_DATE;
    cust.firstOrderDate = customerEarliestDate.get(cust.customerId) ?? SYNTHETIC_WINDOW_START;
    cust.firstEligibleOrderDate = eligibleDates.length > 0 ? eligibleDates[0] : null;
    cust.customerType =
      eligibleOrders.length >= 2
        ? 'Repeat'
        : eligibleOrders.length === 1
          ? 'First-Time'
          : 'No Eligible Purchase';
  }

  // 6. Generate 1,000 Customer Support Tickets (with ~14% intentionally missing orderId)
  const supportTickets: SupportTicket[] = [];
  const supportChannels: WeightedOption<SupportChannel>[] = [
    { value: 'WhatsApp', weight: 42 },
    { value: 'Email', weight: 22 },
    { value: 'Instagram DM', weight: 14 },
    { value: 'Marketplace Portal', weight: 13 },
    { value: 'Phone', weight: 9 },
  ];

  const issueWeights: WeightedOption<SupportIssueCategory>[] = [
    { value: 'Laptop Fit', weight: 21 },
    { value: 'Colour Mismatch', weight: 16 },
    { value: 'Product Dimensions', weight: 15 },
    { value: 'Delivery', weight: 15 },
    { value: 'Refund Status', weight: 13 },
    { value: 'Product Appearance', weight: 11 },
    { value: 'Product Quality', weight: 9 },
  ];

  for (let i = 1; i <= 1000; i += 1) {
    const customer = rng.pick(customers);
    const custOrders = ordersByCustomer.get(customer.customerId) ?? [];
    const issueCategory = rng.weightedPick(issueWeights);
    const channel = rng.weightedPick(supportChannels);

    // ~14% intentionally omit orderId (pre-purchase questions or unlinked WhatsApp/IG threads)
    const missingOrderRef = custOrders.length === 0 || rng.chance(0.14);

    let linkedOrderId: string | null = null;
    let linkedProductId: string | null = null;
    let ticketDate = pickSeasonalOrderDate(rng);

    if (!missingOrderRef) {
      const order = rng.pick(custOrders);
      linkedOrderId = order.orderId;
      const orderItems = lineItemsByOrder.get(order.orderId) ?? [];
      linkedProductId = orderItems.length > 0 ? rng.pick(orderItems).productId : null;
      const maxLag = Math.max(0, Math.min(18, diffDaysIso(order.orderDate, SYNTHETIC_WINDOW_END)));
      ticketDate = addDaysIso(order.orderDate, rng.int(0, maxLag));
    } else {
      // Pre-purchase or unlinked ticket: may reference a product (65%) or remain product-unlinked (35%)
      linkedProductId = rng.chance(0.65) ? rng.pick(products).productId : null;
      if (ticketDate < customer.firstOrderDate) {
        // Pre-purchase inquiry before first order is completely valid when orderId is null
      }
    }

    const returnIntentDetected =
      issueCategory === 'Laptop Fit' ||
      issueCategory === 'Colour Mismatch' ||
      issueCategory === 'Product Quality'
        ? rng.chance(0.74)
        : issueCategory === 'Product Dimensions' || issueCategory === 'Product Appearance'
          ? rng.chance(0.58)
          : rng.chance(0.24);

    const resolutionStatus = rng.weightedPick<TicketResolutionStatus>([
      { value: 'Resolved', weight: 76 },
      { value: 'Pending Customer', weight: 10 },
      { value: 'Open', weight: 9 },
      { value: 'Escalated', weight: 5 },
    ]);

    const resolutionType: TicketResolutionType =
      resolutionStatus === 'Open' || resolutionStatus === 'Pending Customer'
        ? 'Awaiting Resolution'
        : issueCategory === 'Delivery'
          ? 'Courier Escalation'
          : issueCategory === 'Refund Status'
            ? 'Refund Processed'
            : missingOrderRef
              ? 'Sizing Guidance Provided'
              : returnIntentDetected
                ? rng.chance(0.36)
                  ? 'Exchange / Save Completed'
                  : 'Return Approved'
                : 'Sizing Guidance Provided';

    const linkedProduct = linkedProductId ? productById.get(linkedProductId) : null;

    supportTickets.push({
      ticketId: padId('TKT', i, 4),
      customerId: customer.customerId,
      orderId: linkedOrderId,
      productId: linkedProductId,
      ticketDate,
      channel,
      issueCategory,
      issueDescription: buildTicketDescription(issueCategory, linkedProduct, missingOrderRef),
      resolutionStatus,
      resolutionType,
      returnIntentDetected,
      dataProvenance: 'synthetic',
    });
  }

  // Sort tickets chronologically by ticketDate then ticketId
  supportTickets.sort((a, b) =>
    a.ticketDate === b.ticketDate
      ? a.ticketId.localeCompare(b.ticketId)
      : a.ticketDate.localeCompare(b.ticketDate)
  );

  const totalRecordCount =
    customers.length +
    orders.length +
    orderLineItems.length +
    products.length +
    campaigns.length +
    creatives.length +
    attributions.length +
    fulfilments.length +
    returns.length +
    qcInspections.length +
    reverseLogistics.length +
    supportTickets.length +
    productContentVersions.length;

  return {
    metadata: {
      datasetName: 'Breltz Intelligence Unified Synthetic Core',
      datasetVersion: DATASET_VERSION,
      seedVersion: seed,
      prngAlgorithm: 'Mulberry32 (FNV-1a 32-bit seed hash)',
      generatedAt: SYNTHETIC_GENERATION_TIMESTAMP,
      lifecycleAsOfDate: SYNTHETIC_REFERENCE_DATE,
      windowStart: SYNTHETIC_WINDOW_START,
      windowEnd: SYNTHETIC_WINDOW_END,
      provenanceBanner: 'SYNTHETIC PROTOTYPE DATA — NOT LIVE BRELTZ OPERATIONAL DATA',
      status: 'Validated · Synthetic Prototype',
      entityCount: 13,
      totalRecordCount,
    },
    customers,
    orders,
    orderLineItems,
    products,
    campaigns,
    creatives,
    attributions,
    fulfilments,
    returns,
    qcInspections,
    reverseLogistics,
    supportTickets,
    productContentVersions,
  };
}

function deriveQcOutcome(
  grade: QcGrade,
  isRto: boolean
): {
  condition: string;
  resellableStatus: ResellableStatus;
  damageCategory: DamageCategory;
  recoveryFactor: number;
} {
  if (grade === 'Grade A') {
    return {
      condition: isRto
        ? 'Unopened courier parcel returned intact with original tags'
        : 'Unused item with original tags, zippers, and inner sleeve intact',
      resellableStatus: 'Resellable - Primary Stock',
      damageCategory: 'None (Mint Condition)',
      recoveryFactor: 0.92,
    };
  }
  if (grade === 'Grade B') {
    return {
      condition: isRto
        ? 'Outer carton crushed during reverse transit; backpack requires repacking'
        : 'Light surface scuffing or missing dust bag; suitable for outlet/refurbished stock',
      resellableStatus: 'Resellable - Refurbished / Outlet',
      damageCategory: isRto ? 'Packaging Damaged Only' : 'Minor Scuff / Dust',
      recoveryFactor: 0.58,
    };
  }
  return {
    condition: isRto
      ? 'Severe transit moisture damage rendering fabric non-resellable'
      : 'Visible strap stitching tear or fabric stain failing primary and outlet QC',
    resellableStatus: 'Non-Resellable - Write-off',
    damageCategory: isRto ? 'Transit Water Damage' : 'Zipper / Strap Defect',
    recoveryFactor: 0,
  };
}

function pickCustomerReturnReason(
  rng: SeededRandom,
  product: Product,
  channel: SalesChannel,
  creativeId: string | null
): ReturnReasonCategory {
  if ((creativeId === 'CRV-003' || creativeId === 'CRV-004') && rng.chance(0.58)) {
    return 'Laptop Fit Issue';
  }
  if (product.colour === 'Dusty Rose' && rng.chance(0.38)) {
    return 'Colour Mismatch';
  }
  if (channel === 'Myntra' && rng.chance(0.34)) {
    return rng.chance(0.55) ? 'Size & Dimensions' : 'Product Appearance';
  }

  return rng.weightedPick([
    { value: 'Laptop Fit Issue', weight: product.officialLaptopCompatibility.startsWith('Up to') ? 24 : 5 },
    { value: 'Size & Dimensions', weight: 21 },
    { value: 'Colour Mismatch', weight: 16 },
    { value: 'Product Appearance', weight: 13 },
    { value: 'Changed Mind / No Longer Needed', weight: 12 },
    { value: 'Quality / Stitching Defect', weight: 9 },
    { value: 'Damaged in Transit', weight: 5 },
  ]);
}

function buildReturnReasonText(
  category: ReturnReasonCategory,
  product: Product,
  channel: SalesChannel
): string {
  switch (category) {
    case 'Laptop Fit Issue':
      return `Customer reported tight laptop sleeve fit on ${product.productName} (16-inch laptop did not zip comfortably).`;
    case 'Colour Mismatch':
      return `${product.colour} finish looked darker in daylight compared with ${channel} photos / social reel.`;
    case 'Size & Dimensions':
      return `Overall bag height and compartment depth felt different from expectations on ${channel} listing.`;
    case 'Product Appearance':
      return `Matte material texture and silhouette differed from imagery shown on ${channel}.`;
    case 'Quality / Stitching Defect':
      return `Customer flagged loose shoulder-strap seam or stiff main compartment zipper on ${product.sku}.`;
    case 'Damaged in Transit':
      return 'Outer parcel arrived torn with scuff mark on front pocket panel.';
    default:
      return 'Customer decided not to keep the backpack after trying it on at home.';
  }
}

function buildTicketDescription(
  category: SupportIssueCategory,
  product: Product | null | undefined,
  missingOrder: boolean
): string {
  const prodLabel = product ? `${product.productName} (${product.colour})` : 'Breltz commuter backpack';
  if (missingOrder) {
    switch (category) {
      case 'Laptop Fit':
        return `Pre-purchase inquiry (no order ID): Will a 16-inch MacBook Pro fit inside the ${prodLabel}?`;
      case 'Product Dimensions':
        return `Pre-purchase message (no order ID): Requesting exact external dimensions and cabin compliance for ${prodLabel}.`;
      case 'Colour Mismatch':
        return `Instagram inquiry (no order ID): Asking for natural daylight photos of ${prodLabel} before ordering.`;
      default:
        return `Customer reached out without an order number regarding ${category.toLowerCase()} for ${prodLabel}.`;
    }
  }

  switch (category) {
    case 'Laptop Fit':
      return `Customer reports 16-inch work laptop does not close cleanly in the ${prodLabel} sleeve.`;
    case 'Product Dimensions':
      return `Customer says ${prodLabel} feels bulkier / taller than expected and asked about exchanging for 22L.`;
    case 'Colour Mismatch':
      return `Customer noted ${prodLabel} shade appears muted compared to social media reel lighting.`;
    case 'Product Appearance':
      return `Customer asked about fabric finish and interior pocket layout differences on ${prodLabel}.`;
    case 'Product Quality':
      return `Customer shared photo of minor zipper pull snag / thread pull on ${prodLabel}.`;
    case 'Delivery':
      return `Customer requested delivery ETA update and courier contact details for ${prodLabel} shipment.`;
    case 'Refund Status':
      return `Customer checking refund credit timeline after reverse pickup completion for ${prodLabel}.`;
  }
}
