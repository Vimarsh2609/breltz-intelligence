export type ModuleId =
  | 'executive-overview'
  | 'return-intelligence'
  | 'marketing-profitability'
  | 'product-content-audit'
  | 'customer-save-centre'
  | 'ai-insights'
  | 'operations-reverse-logistics'
  | 'data-integrations'
  | 'settings-governance';

export type NavGroup = 'intelligence' | 'operations' | 'platform';

export type AsyncViewState = 'empty' | 'loading' | 'error' | 'ready';

export type SemanticTone = 'teal' | 'indigo' | 'amber' | 'crimson' | 'neutral';

export type MetricIconName =
  | 'Percent'
  | 'RotateCcw'
  | 'IndianRupee'
  | 'ShieldAlert'
  | 'TrendingUp'
  | 'Target'
  | 'Layers'
  | 'Clock'
  | 'Sparkles'
  | 'Truck'
  | 'CheckCircle2'
  | 'Database'
  | 'Users';

export interface Stakeholder {
  id: string;
  name: string;
  initials: string;
  role: string;
  department: string;
  email: string;
  primaryModules: ModuleId[];
}

export interface KpiBlueprint {
  id: string;
  label: string;
  unitHint: string;
  sourceDependency: string;
  description: string;
  tone?: SemanticTone;
  iconName?: MetricIconName;
  comparisonHint?: string;
}

export interface ChartSeriesLegend {
  id: string;
  label: string;
  tone: 'teal' | 'indigo' | 'amber';
  description: string;
}

export interface ChartBlueprint {
  id: string;
  title: string;
  subtitle: string;
  visualType: string;
  sourceDependency: string;
  span?: 'full' | 'wide' | 'narrow';
  plannedSeries?: ChartSeriesLegend[];
}

export interface TableColumnBlueprint {
  key: string;
  label: string;
  align?: 'left' | 'right';
  formatHint: string;
}

export interface ModuleBlueprint {
  id: ModuleId;
  path: string;
  label: string;
  shortLabel: string;
  group: NavGroup;
  sectionLabel: string;
  iconName:
    | 'LayoutDashboard'
    | 'RotateCcw'
    | 'TrendingUp'
    | 'PackageCheck'
    | 'HeartHandshake'
    | 'Sparkles'
    | 'Truck'
    | 'Database'
    | 'Settings2';
  purpose: string;
  stakeholderIds: string[];
  requiredSources: string[];
  filterDimensions: {
    id: string;
    label: string;
    options: { value: string; label: string }[];
  }[];
  kpis: KpiBlueprint[];
  charts: ChartBlueprint[];
  tableTitle: string;
  tableDescription: string;
  tableColumns: TableColumnBlueprint[];
  plannedCapabilities: string[];
}

export type DateRangePresetId =
  | 'last-7d'
  | 'last-30d'
  | 'last-90d'
  | 'full-12m'
  | 'qtd'
  | 'ytd'
  | 'custom';

export interface DateRangeSelection {
  presetId: DateRangePresetId;
  label: string;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
}

export interface NotificationItem {
  id: string;
  title: string;
  description: string;
  category: 'Governance' | 'Architecture' | 'Onboarding';
  timestamp: string;
  read: boolean;
  targetModuleId?: ModuleId;
}

export type ToastVariant = 'info' | 'success' | 'warning' | 'error';

export interface ToastMessage {
  id: string;
  title: string;
  description?: string;
  variant: ToastVariant;
}
