export type SortDirection = 'asc' | 'desc' | null;

export interface SortState {
  key: string | null;
  direction: SortDirection;
}

export function cycleSortState(current: SortState, columnKey: string): SortState {
  if (current.key !== columnKey) {
    return { key: columnKey, direction: 'asc' };
  }
  if (current.direction === 'asc') {
    return { key: columnKey, direction: 'desc' };
  }
  if (current.direction === 'desc') {
    return { key: null, direction: null };
  }
  return { key: columnKey, direction: 'asc' };
}

export function sortRows<T extends Record<string, unknown>>(
  rows: readonly T[],
  sort: SortState
): T[] {
  if (!sort.key || !sort.direction) {
    return [...rows];
  }
  const { key, direction } = sort;
  const multiplier = direction === 'asc' ? 1 : -1;

  return [...rows].sort((a, b) => {
    const valA = a[key];
    const valB = b[key];

    if (valA == null && valB == null) return 0;
    if (valA == null) return 1;
    if (valB == null) return -1;

    if (typeof valA === 'number' && typeof valB === 'number') {
      return (valA - valB) * multiplier;
    }

    return String(valA).localeCompare(String(valB), 'en-IN', { numeric: true }) * multiplier;
  });
}

export function paginateRows<T>(
  rows: readonly T[],
  page: number,
  pageSize: number
): {
  items: T[];
  currentPage: number;
  totalPages: number;
  totalItems: number;
  startIndex: number;
  endIndex: number;
} {
  const safePageSize = Math.max(1, pageSize);
  const totalItems = rows.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safePageSize));
  const currentPage = Math.min(Math.max(1, page), totalPages);
  const startOffset = (currentPage - 1) * safePageSize;
  const items = rows.slice(startOffset, startOffset + safePageSize);

  return {
    items,
    currentPage,
    totalPages,
    totalItems,
    startIndex: totalItems === 0 ? 0 : startOffset + 1,
    endIndex: totalItems === 0 ? 0 : startOffset + items.length,
  };
}
