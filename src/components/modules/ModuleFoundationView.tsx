import React, { useEffect, useMemo, useState } from 'react';
import { FileCode2, RefreshCw, Sliders } from 'lucide-react';
import { getStakeholderById } from '../../config/stakeholders';
import { useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { AsyncViewState, ModuleBlueprint } from '../../types/platform';
import { formatDateRangeSummary } from '../../utils/dateRange';
import { Button } from '../ui/Button';
import { ChartContainer } from '../ui/ChartContainer';
import { DataTable, type DataTableColumn } from '../ui/DataTable';
import { Drawer } from '../ui/Drawer';
import { FilterBar } from '../ui/FilterBar';
import { KpiCard } from '../ui/KpiCard';
import { Modal } from '../ui/Modal';
import { PageHeader } from '../ui/PageHeader';

interface ModuleFoundationViewProps {
  module: ModuleBlueprint;
}

interface ModuleViewPreferences {
  pageSize: number;
  granularity: 'daily' | 'weekly' | 'monthly';
  includeRtoInDefault: boolean;
}

export function ModuleFoundationView({ module }: ModuleFoundationViewProps) {
  const { navigateToModule } = useRouter();
  const { dateRange, activeStakeholder } = useWorkspace();
  const { pushToast } = useToast();

  const [viewState, setViewState] = useState<AsyncViewState>('empty');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterValues, setFilterValues] = useState<Record<string, string>>({});
  const [specDrawerOpen, setSpecDrawerOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);

  const [preferences, setPreferences] = useState<ModuleViewPreferences>({
    pageSize: 10,
    granularity: 'weekly',
    includeRtoInDefault: true,
  });
  const [draftPreferences, setDraftPreferences] = useState<ModuleViewPreferences>(preferences);

  // Reset local filters and transient states when switching modules
  useEffect(() => {
    setSearchQuery('');
    setFilterValues({});
    setViewState('empty');
    setSpecDrawerOpen(false);
    setConfigModalOpen(false);
  }, [module.id]);

  const moduleStakeholders = useMemo(
    () => module.stakeholderIds.map((id) => getStakeholderById(id)),
    [module.stakeholderIds]
  );

  const tableColumns = useMemo<DataTableColumn<Record<string, unknown>>[]>(
    () =>
      module.tableColumns.map((col) => ({
        key: col.key,
        label: col.label,
        align: col.align ?? 'left',
        formatHint: col.formatHint,
      })),
    [module.tableColumns]
  );

  const handleRefresh = () => {
    setViewState('loading');
    window.setTimeout(() => {
      setViewState('empty');
      pushToast({
        title: `${module.label} refreshed`,
        description: `Reporting window ${formatDateRangeSummary(dateRange)} · awaiting connected data sources.`,
        variant: 'info',
      });
    }, 520);
  };

  const handleOpenConfig = () => {
    setDraftPreferences(preferences);
    setConfigModalOpen(true);
  };

  const handleSaveConfig = (event: React.FormEvent) => {
    event.preventDefault();
    setPreferences(draftPreferences);
    setConfigModalOpen(false);
    pushToast({
      title: 'Module preferences saved',
      description: `${module.label} set to ${draftPreferences.granularity} granularity, ${draftPreferences.pageSize} rows per page.`,
      variant: 'success',
    });
  };

  const handleFilterChange = (dimensionId: string, value: string) => {
    setFilterValues((prev) => ({ ...prev, [dimensionId]: value }));
  };

  const handleResetFilters = () => {
    setSearchQuery('');
    setFilterValues({});
    pushToast({
      title: 'Filters cleared',
      variant: 'info',
    });
  };

  const isPrimaryForCurrentStakeholder = activeStakeholder.primaryModules.includes(module.id);

  return (
    <div className="space-y-6">
      {/* Reusable Page Header with ambient executive wash */}
      <PageHeader
        title={module.label}
        description={module.purpose}
        metaItems={[
          `Window: ${formatDateRangeSummary(dateRange)}`,
          `Primary Owners: ${moduleStakeholders.map((s) => s.name).join(', ')}`,
          isPrimaryForCurrentStakeholder
            ? `Priority view for ${activeStakeholder.name}`
            : `Viewing as ${activeStakeholder.name}`,
        ]}
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={handleRefresh}
              leftIcon={
                <RefreshCw
                  className={`h-3.5 w-3.5 ${viewState === 'loading' ? 'animate-spin' : ''}`}
                />
              }
            >
              Refresh View
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setSpecDrawerOpen(true)}
              leftIcon={<FileCode2 className="h-3.5 w-3.5" />}
            >
              Module Specification
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleOpenConfig}
              leftIcon={<Sliders className="h-3.5 w-3.5" />}
            >
              Configure View
            </Button>
          </>
        }
      />

      {/* Reusable Filter Bar */}
      <FilterBar
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        searchPlaceholder={`Filter ${module.shortLabel.toLowerCase()} records…`}
        dimensions={module.filterDimensions}
        values={filterValues}
        onFilterChange={handleFilterChange}
        onReset={handleResetFilters}
        rightSlot={
          <span className="font-mono text-[11px] text-[#8DA0BC] whitespace-nowrap">
            Granularity: {preferences.granularity}
          </span>
        }
      />

      {/* Reusable KPI Card Strip (Layered dark surfaces, zero invented business values) */}
      <section aria-label={`${module.label} key performance indicators`}>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {module.kpis.map((kpi) => (
            <KpiCard
              key={kpi.id}
              label={kpi.label}
              unitHint={kpi.unitHint}
              comparisonHint={kpi.comparisonHint}
              footnote={`Source: ${kpi.sourceDependency}`}
              tone={kpi.tone}
              iconName={kpi.iconName}
              state={viewState}
              onRetry={handleRefresh}
            />
          ))}
        </div>
      </section>

      {/* Reusable Chart Containers (Dark plotting surfaces + planned Teal/Indigo/Amber series legends) */}
      <section aria-label={`${module.label} analytical visualisations`}>
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
          {module.charts.map((chart) => {
            const colSpanClass =
              chart.span === 'full'
                ? 'xl:col-span-12'
                : chart.span === 'wide'
                  ? 'xl:col-span-7'
                  : 'xl:col-span-5';

            return (
              <div key={chart.id} className={colSpanClass}>
                <ChartContainer
                  title={chart.title}
                  subtitle={chart.subtitle}
                  metaLabel={chart.visualType}
                  sourceDependency={chart.sourceDependency}
                  plannedSeries={chart.plannedSeries}
                  state={viewState}
                  onRetry={handleRefresh}
                  emptyActionLabel={
                    module.id === 'data-integrations'
                      ? 'Inspect Schema Spec'
                      : 'View Data Dependencies'
                  }
                  onEmptyAction={() => {
                    if (module.id === 'data-integrations') {
                      setSpecDrawerOpen(true);
                    } else {
                      navigateToModule('data-integrations');
                    }
                  }}
                />
              </div>
            );
          })}
        </div>
      </section>

      {/* Reusable Data Table Shell */}
      <DataTable
        title={module.tableTitle}
        description={module.tableDescription}
        columns={tableColumns}
        rows={[]}
        state={viewState}
        pageSize={preferences.pageSize}
        emptyTitle="No records ingested yet"
        emptyDescription={`Column definitions for ${module.tableTitle.toLowerCase()} are established and ready. Records will appear here once Breltz operational datasets are connected.`}
        emptyActionLabel={
          module.id === 'data-integrations'
            ? 'Review Module Specification'
            : 'Go to Data & Integrations'
        }
        onEmptyAction={() => {
          if (module.id === 'data-integrations') {
            setSpecDrawerOpen(true);
          } else {
            navigateToModule('data-integrations');
          }
        }}
        emptySecondaryActionLabel="Inspect Schema Contract"
        onEmptySecondaryAction={() => setSpecDrawerOpen(true)}
        onRetry={handleRefresh}
      />

      {/* Reusable Specification Drawer */}
      <Drawer
        open={specDrawerOpen}
        onClose={() => setSpecDrawerOpen(false)}
        title={`${module.label} Specification`}
        subtitle="Architectural blueprint and data dependencies for subsequent development stages."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setSpecDrawerOpen(false)}>
              Close
            </Button>
            {module.id !== 'data-integrations' && (
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  setSpecDrawerOpen(false);
                  navigateToModule('data-integrations');
                }}
              >
                Open Data &amp; Integrations
              </Button>
            )}
          </>
        }
      >
        <div className="space-y-6">
          <div>
            <h3 className="font-display text-xs font-semibold text-[#F1F5F9]">Module Purpose</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[#A8B6CC]">{module.purpose}</p>
          </div>

          <div className="pt-4 border-t border-[#94B3DB]/12">
            <h3 className="font-display text-xs font-semibold text-[#F1F5F9]">
              Assigned Stakeholders
            </h3>
            <ul className="mt-2.5 space-y-2.5">
              {moduleStakeholders.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center justify-between gap-3 text-xs"
                >
                  <div>
                    <div className="font-medium text-[#F1F5F9]">{person.name}</div>
                    <div className="text-[#A8B6CC]">{person.role}</div>
                  </div>
                  <span className="font-mono text-[11px] text-[#8DA0BC] text-right">
                    {person.department}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[#94B3DB]/12">
            <h3 className="font-display text-xs font-semibold text-[#F1F5F9]">
              Required Data Sources
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-[#A8B6CC] list-disc pl-4 marker:text-[#12B8A6]">
              {module.requiredSources.map((source) => (
                <li key={source}>{source}</li>
              ))}
            </ul>
          </div>

          <div className="pt-4 border-t border-[#94B3DB]/12">
            <h3 className="font-display text-xs font-semibold text-[#F1F5F9]">
              Table Schema Contract ({module.tableColumns.length} fields)
            </h3>
            <div className="mt-2.5 divide-y divide-[#94B3DB]/12 border border-[#94B3DB]/16 rounded-md overflow-hidden">
              {module.tableColumns.map((col) => (
                <div
                  key={col.key}
                  className="flex items-center justify-between gap-2 px-3 py-2 text-xs bg-[#17243A]"
                >
                  <span className="font-medium text-[#E2E8F0]">{col.label}</span>
                  <span className="font-mono text-[11px] text-[#8DA0BC]">
                    {col.key} · {col.formatHint}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-4 border-t border-[#94B3DB]/12">
            <h3 className="font-display text-xs font-semibold text-[#F1F5F9]">
              Planned Capabilities
            </h3>
            <ul className="mt-2 space-y-1.5 text-[13px] text-[#A8B6CC] list-disc pl-4 marker:text-[#7C6CF2]">
              {module.plannedCapabilities.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </div>
        </div>
      </Drawer>

      {/* Reusable Configuration Modal */}
      <Modal
        open={configModalOpen}
        onClose={() => setConfigModalOpen(false)}
        title={`Configure ${module.label}`}
        description="Adjust local workspace display defaults for this module. Analytical rules remain governed in Settings & Governance."
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setConfigModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" form="module-config-form" variant="primary" size="sm">
              Save Preferences
            </Button>
          </>
        }
      >
        <form id="module-config-form" onSubmit={handleSaveConfig} className="space-y-4">
          <label className="block">
            <span className="block text-xs font-medium text-[#E2E8F0] mb-1.5">
              Default Time-Series Granularity
            </span>
            <select
              value={draftPreferences.granularity}
              onChange={(e) =>
                setDraftPreferences((prev) => ({
                  ...prev,
                  granularity: e.target.value as ModuleViewPreferences['granularity'],
                }))
              }
              className="h-9 w-full rounded-md border border-[#94B3DB]/18 bg-[#111B2E] px-3 text-xs text-[#F1F5F9] focus:border-[#12B8A6] focus:outline-none focus:ring-2 focus:ring-[#12B8A6]/20"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-medium text-[#E2E8F0] mb-1.5">
              Table Rows Per Page
            </span>
            <select
              value={draftPreferences.pageSize}
              onChange={(e) =>
                setDraftPreferences((prev) => ({
                  ...prev,
                  pageSize: Number(e.target.value),
                }))
              }
              className="h-9 w-full rounded-md border border-[#94B3DB]/18 bg-[#111B2E] px-3 text-xs text-[#F1F5F9] focus:border-[#12B8A6] focus:outline-none focus:ring-2 focus:ring-[#12B8A6]/20"
            >
              <option value={10}>10 rows</option>
              <option value={25}>25 rows</option>
              <option value={50}>50 rows</option>
            </select>
          </label>

          <label className="flex items-start gap-2.5 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={draftPreferences.includeRtoInDefault}
              onChange={(e) =>
                setDraftPreferences((prev) => ({
                  ...prev,
                  includeRtoInDefault: e.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-[#94B3DB]/30 bg-[#111B2E] accent-[#12B8A6] focus:ring-[#12B8A6]"
            />
            <span className="text-xs leading-relaxed text-[#A8B6CC]">
              Include courier Return-to-Origin (RTO) shipments alongside customer-initiated returns in
              default views.
            </span>
          </label>
        </form>
      </Modal>
    </div>
  );
}
