import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, ArrowUpDown, ChevronLeft, ChevronRight, Table2 } from 'lucide-react';
import { motion } from 'motion/react';
import type { AsyncViewState } from '../../types/platform';
import { cycleSortState, paginateRows, sortRows, type SortState } from '../../utils/table';
import { EmptyState, ErrorState } from './StateViews';

export interface DataTableColumn<T> {
  key: keyof T & string;
  label: string;
  align?: 'left' | 'right';
  sortable?: boolean;
  formatHint?: string;
  render?: (value: T[keyof T], row: T) => React.ReactNode;
}

interface DataTableProps<T extends Record<string, unknown>> {
  title: string;
  description?: string;
  columns: DataTableColumn<T>[];
  rows: readonly T[];
  rowKey?: (row: T, index: number) => string;
  state?: AsyncViewState;
  pageSize?: number;
  headerActions?: React.ReactNode;
  emptyTitle?: string;
  emptyDescription?: string;
  emptyActionLabel?: string;
  onEmptyAction?: () => void;
  emptySecondaryActionLabel?: string;
  onEmptySecondaryAction?: () => void;
  onRetry?: () => void;
  onRowClick?: (row: T) => void;
}

export function DataTable<T extends Record<string, unknown>>({
  title,
  description,
  columns,
  rows,
  rowKey,
  state = 'empty',
  pageSize = 10,
  headerActions,
  emptyTitle = 'No records ingested yet',
  emptyDescription = 'Schema columns are configured and ready. Records will populate here once connected data sources begin syncing.',
  emptyActionLabel,
  onEmptyAction,
  emptySecondaryActionLabel,
  onEmptySecondaryAction,
  onRetry,
  onRowClick,
}: DataTableProps<T>) {
  const [sort, setSort] = useState<SortState>({ key: null, direction: null });
  const [page, setPage] = useState(1);

  const sortedRows = useMemo(() => sortRows(rows, sort), [rows, sort]);
  const paged = useMemo(
    () => paginateRows(sortedRows, page, pageSize),
    [sortedRows, page, pageSize]
  );

  const handleSort = (columnKey: string) => {
    setSort((prev) => cycleSortState(prev, columnKey));
    setPage(1);
  };

  const effectiveState: AsyncViewState =
    state === 'ready' && rows.length === 0 ? 'empty' : state;

  return (
    <motion.section
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, delay: 0.04, ease: [0.16, 1, 0.3, 1] }}
      className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] overflow-hidden"
    >
      <div className="flex flex-col gap-2 px-5 py-4 border-b border-[#94B3DB]/14 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="font-display text-[15px] font-semibold text-[#F1F5F9]">{title}</h3>
            <span aria-hidden="true" className="text-[#4B5F7E] text-xs">
              ·
            </span>
            <span className="font-mono text-xs text-[#8DA0BC] tabular-nums">
              {effectiveState === 'ready'
                ? `${paged.totalItems} ${paged.totalItems === 1 ? 'record' : 'records'}`
                : `${columns.length} schema columns`}
            </span>
          </div>
          {description && <p className="mt-0.5 text-xs text-[#A8B6CC]">{description}</p>}
        </div>
        {headerActions && <div className="flex items-center gap-2 shrink-0">{headerActions}</div>}
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="border-b border-[#94B3DB]/14 bg-[#111B2E]">
              {columns.map((col) => {
                const isSorted = sort.key === col.key ? sort.direction : null;
                const alignRight = col.align === 'right';
                return (
                  <th
                    key={col.key}
                    scope="col"
                    className={`h-10 px-4 text-xs font-medium text-[#A8B6CC] whitespace-nowrap ${
                      alignRight ? 'text-right' : 'text-left'
                    }`}
                  >
                    {col.sortable !== false ? (
                      <button
                        type="button"
                        onClick={() => handleSort(col.key)}
                        className={`inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:underline cursor-pointer ${
                          isSorted ? 'text-[#F1F5F9]' : 'text-[#A8B6CC]'
                        } ${alignRight ? 'flex-row-reverse' : ''}`}
                        aria-label={`Sort by ${col.label}`}
                      >
                        <span>{col.label}</span>
                        {isSorted === 'asc' && (
                          <ArrowUp className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                        )}
                        {isSorted === 'desc' && (
                          <ArrowDown className="h-3.5 w-3.5 text-[#2DD4BF]" aria-hidden="true" />
                        )}
                        {!isSorted && (
                          <ArrowUpDown className="h-3 w-3 text-[#637694]" aria-hidden="true" />
                        )}
                      </button>
                    ) : (
                      <span>{col.label}</span>
                    )}
                  </th>
                );
              })}
            </tr>
          </thead>

          <tbody className="divide-y divide-[#94B3DB]/10 text-[13px]">
            {effectiveState === 'loading' &&
              Array.from({ length: 4 }).map((_, rowIdx) => (
                <tr key={`skeleton-${rowIdx}`} className="h-11 bg-[#142034]">
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-2.5">
                      <div
                        className={`h-3.5 rounded skeleton-shimmer ${
                          col.align === 'right' ? 'ml-auto w-16' : 'w-28'
                        }`}
                      />
                    </td>
                  ))}
                </tr>
              ))}

            {effectiveState === 'ready' &&
              paged.items.map((row, idx) => {
                const key = rowKey ? rowKey(row, idx) : String(idx);
                return (
                  <tr
                    key={key}
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    className={`h-11 transition-colors duration-100 ${
                      onRowClick
                        ? 'hover:bg-[#1D2B42]/70 cursor-pointer'
                        : 'hover:bg-[#1D2B42]/45'
                    }`}
                  >
                    {columns.map((col) => {
                      const raw = row[col.key];
                      const alignRight = col.align === 'right';
                      return (
                        <td
                          key={col.key}
                          className={`px-4 py-2.5 text-[#E2E8F0] whitespace-nowrap ${
                            alignRight ? 'text-right font-mono tabular-nums text-xs' : 'text-left'
                          }`}
                        >
                          {col.render ? col.render(raw, row) : String(raw ?? '—')}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
          </tbody>
        </table>
      </div>

      {effectiveState === 'empty' && (
        <div className="border-t border-[#94B3DB]/10 bg-[#131F33]">
          <EmptyState
            icon={<Table2 className="h-4 w-4 text-[#2DD4BF]" aria-hidden="true" />}
            title={emptyTitle}
            description={emptyDescription}
            actionLabel={emptyActionLabel}
            actionVariant="secondary"
            onAction={onEmptyAction}
            secondaryActionLabel={emptySecondaryActionLabel}
            onSecondaryAction={onEmptySecondaryAction}
          />
        </div>
      )}

      {effectiveState === 'error' && (
        <div className="border-t border-[#94B3DB]/10 bg-[#131F33]">
          <ErrorState
            title={`Unable to load ${title}`}
            description="Records could not be fetched from the backing store. Retry to re-establish the query."
            onRetry={onRetry}
          />
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3 border-t border-[#94B3DB]/14 bg-[#111B2E] text-xs text-[#8DA0BC]">
        <span className="tabular-nums">
          {effectiveState === 'ready'
            ? `Showing ${paged.startIndex}–${paged.endIndex} of ${paged.totalItems} records`
            : '0 records · Schema ready for Phase 2 ingestion'}
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={effectiveState !== 'ready' || paged.currentPage <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            aria-label="Previous page"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#94B3DB]/18 bg-[#17243A] text-[#A8B6CC] hover:bg-[#1D2B42] hover:text-[#F1F5F9] disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span className="px-2 font-mono text-[11px] text-[#A8B6CC] tabular-nums">
            Page {paged.currentPage} / {paged.totalPages}
          </span>
          <button
            type="button"
            disabled={effectiveState !== 'ready' || paged.currentPage >= paged.totalPages}
            onClick={() => setPage((p) => Math.min(paged.totalPages, p + 1))}
            aria-label="Next page"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#94B3DB]/18 bg-[#17243A] text-[#A8B6CC] hover:bg-[#1D2B42] hover:text-[#F1F5F9] disabled:opacity-35 disabled:pointer-events-none cursor-pointer transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </motion.section>
  );
}
