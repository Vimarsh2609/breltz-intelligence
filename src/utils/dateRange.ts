import type { DateRangePresetId, DateRangeSelection } from '../types/platform';

export interface DateRangePresetOption {
  id: Exclude<DateRangePresetId, 'custom'>;
  label: string;
  shortLabel: string;
}

export const SYNTHETIC_WINDOW_START = '2025-12-01';
export const SYNTHETIC_WINDOW_END = '2026-11-26';
export const SYNTHETIC_WINDOW_END_DATE = new Date(2026, 10, 26);

export const DATE_RANGE_PRESETS: DateRangePresetOption[] = [
  { id: 'last-7d', label: 'Last 7 Days', shortLabel: '7D' },
  { id: 'last-30d', label: 'Last 30 Days', shortLabel: '30D' },
  { id: 'last-90d', label: 'Last 90 Days', shortLabel: '90D' },
  { id: 'full-12m', label: 'Full Dataset (12M)', shortLabel: '12M' },
  { id: 'qtd', label: 'Quarter to Date (QTD)', shortLabel: 'QTD' },
  { id: 'ytd', label: 'Year to Date (YTD)', shortLabel: 'YTD' },
];

export function toIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(iso: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) {
    return null;
  }
  const [yearStr, monthStr, dayStr] = iso.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  const candidate = new Date(year, month - 1, day);
  if (
    Number.isNaN(candidate.getTime()) ||
    candidate.getFullYear() !== year ||
    candidate.getMonth() !== month - 1 ||
    candidate.getDate() !== day
  ) {
    return null;
  }
  return candidate;
}

export function buildPresetDateRange(
  presetId: Exclude<DateRangePresetId, 'custom'>,
  referenceDate: Date = new Date()
): DateRangeSelection {
  if (presetId === 'full-12m') {
    return {
      presetId: 'full-12m',
      label: 'Full Dataset (12M)',
      startDate: SYNTHETIC_WINDOW_START,
      endDate: SYNTHETIC_WINDOW_END,
    };
  }

  const end = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate()
  );
  const start = new Date(end);

  switch (presetId) {
    case 'last-7d':
      start.setDate(end.getDate() - 6);
      break;
    case 'last-30d':
      start.setDate(end.getDate() - 29);
      break;
    case 'last-90d':
      start.setDate(end.getDate() - 89);
      break;
    case 'qtd': {
      const quarterStartMonth = Math.floor(end.getMonth() / 3) * 3;
      start.setMonth(quarterStartMonth, 1);
      break;
    }
    case 'ytd':
      start.setMonth(0, 1);
      break;
  }

  const option = DATE_RANGE_PRESETS.find((item) => item.id === presetId);
  return {
    presetId,
    label: option?.label ?? 'Last 90 Days',
    startDate: toIsoDate(start),
    endDate: toIsoDate(end),
  };
}

export function validateCustomDateRange(
  startDate: string,
  endDate: string
):
  | { valid: true; selection: DateRangeSelection; coverageWarning?: string }
  | { valid: false; error: string } {
  const parsedStart = parseIsoDate(startDate);
  const parsedEnd = parseIsoDate(endDate);

  if (!parsedStart || !parsedEnd) {
    return {
      valid: false,
      error: 'Enter valid start and end dates in YYYY-MM-DD format.',
    };
  }

  if (parsedStart.getTime() > parsedEnd.getTime()) {
    return {
      valid: false,
      error: 'Start date must be on or before the end date.',
    };
  }

  if (endDate < SYNTHETIC_WINDOW_START || startDate > SYNTHETIC_WINDOW_END) {
    return {
      valid: false,
      error: `No synthetic records exist in this window. Available coverage is ${SYNTHETIC_WINDOW_START} to ${SYNTHETIC_WINDOW_END}.`,
    };
  }

  const partialWarning =
    startDate < SYNTHETIC_WINDOW_START || endDate > SYNTHETIC_WINDOW_END
      ? `Partial dataset overlap: records only exist from ${SYNTHETIC_WINDOW_START} to ${SYNTHETIC_WINDOW_END}.`
      : undefined;

  return {
    valid: true,
    selection: {
      presetId: 'custom',
      label: 'Custom Range',
      startDate,
      endDate,
    },
    ...(partialWarning ? { coverageWarning: partialWarning } : {}),
  };
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function formatDisplayDate(iso: string): string {
  const parsed = parseIsoDate(iso);
  if (!parsed) {
    return iso;
  }
  const day = String(parsed.getDate()).padStart(2, '0');
  const month = MONTHS[parsed.getMonth()];
  const year = parsed.getFullYear();
  return `${day} ${month} ${year}`;
}

export function formatDateRangeSummary(range: DateRangeSelection): string {
  return `${formatDisplayDate(range.startDate)} – ${formatDisplayDate(range.endDate)}`;
}
