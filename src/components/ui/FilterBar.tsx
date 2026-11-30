import React from 'react';
import { RotateCcw, Search, SlidersHorizontal } from 'lucide-react';

export interface FilterDimensionConfig {
  id: string;
  label: string;
  options: { value: string; label: string }[];
}

interface FilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  dimensions: FilterDimensionConfig[];
  values: Record<string, string>;
  onFilterChange: (dimensionId: string, value: string) => void;
  onReset: () => void;
  rightSlot?: React.ReactNode;
}

export function FilterBar({
  searchQuery,
  onSearchChange,
  searchPlaceholder = 'Filter records or schema fields…',
  dimensions,
  values,
  onFilterChange,
  onReset,
  rightSlot,
}: FilterBarProps) {
  const activeFilterCount =
    (searchQuery.trim() ? 1 : 0) +
    dimensions.filter((dim) => {
      const current = values[dim.id];
      return current && current !== 'all';
    }).length;

  return (
    <div
      role="region"
      aria-label="Module filters"
      className="flex flex-col gap-3 rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] px-4 py-3 lg:flex-row lg:items-center lg:justify-between"
    >
      <div className="flex flex-1 flex-wrap items-center gap-2 min-w-0">
        <div className="relative flex-1 min-w-0 w-full sm:min-w-[170px] sm:max-w-[240px]">
          <Search
            className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-[#7E92AF]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="h-8 w-full rounded-md border border-[#94B3DB]/16 bg-[#0B1220] pl-8 pr-2.5 text-xs text-[#F1F5F9] placeholder:text-[#71829C] hover:border-[#94B3DB]/28 focus:border-[#12B8A6] focus:bg-[#0D1627] focus:outline-none focus:ring-2 focus:ring-[#12B8A6]/20 transition-colors"
          />
        </div>

        <div className="hidden sm:flex items-center" aria-hidden="true">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#637694] mr-0.5" />
        </div>

        {dimensions.map((dim) => (
          <label key={dim.id} className="inline-flex max-w-full min-w-0 items-center gap-1 text-xs text-[#A8B6CC]">
            <span className="sr-only">{dim.label}</span>
            <select
              aria-label={dim.label}
              value={values[dim.id] ?? 'all'}
              onChange={(e) => onFilterChange(dim.id, e.target.value)}
              className="h-8 max-w-full min-w-0 truncate rounded-md border border-[#94B3DB]/16 bg-[#17243A] px-2 pr-6 text-xs font-medium text-[#E2E8F0] hover:border-[#94B3DB]/30 hover:bg-[#1D2B42] focus:border-[#12B8A6] focus:outline-none focus:ring-2 focus:ring-[#12B8A6]/20 transition-colors cursor-pointer"
            >
              {dim.options.map((opt) => (
                <option key={opt.value} value={opt.value} className="bg-[#111B2E] text-[#F1F5F9]">
                  {dim.label}: {opt.label}
                </option>
              ))}
            </select>
          </label>
        ))}

        {activeFilterCount > 0 && (
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 h-8 px-2.5 text-xs font-medium text-[#2DD4BF] hover:text-[#5EEAD4] rounded-md hover:bg-[#12B8A6]/10 transition-colors cursor-pointer whitespace-nowrap"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Reset ({activeFilterCount})</span>
          </button>
        )}
      </div>

      {rightSlot && <div className="flex items-center gap-2 shrink-0">{rightSlot}</div>}
    </div>
  );
}
