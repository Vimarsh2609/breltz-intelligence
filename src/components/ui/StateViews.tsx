import React from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { Button, type ButtonVariant } from './Button';

interface EmptyStateProps {
  title: string;
  description: string;
  icon?: React.ReactNode;
  actionLabel?: string;
  actionVariant?: ButtonVariant;
  onAction?: () => void;
  secondaryActionLabel?: string;
  onSecondaryAction?: () => void;
  compact?: boolean;
}

export function EmptyState({
  title,
  description,
  icon,
  actionLabel,
  actionVariant,
  onAction,
  secondaryActionLabel,
  onSecondaryAction,
  compact = false,
}: EmptyStateProps) {
  const resolvedVariant: ButtonVariant = actionVariant ?? (compact ? 'secondary' : 'primary');

  return (
    <div
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-7 px-4' : 'py-11 px-6'
      }`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#1D2B42] text-[#2DD4BF] border border-[#94B3DB]/18 shadow-[0_0_24px_-8px_rgba(18,184,166,0.4)] mb-3">
        {icon ?? <Inbox className="h-4 w-4" aria-hidden="true" />}
      </div>
      <h4 className="font-display text-sm font-semibold text-[#F1F5F9]">{title}</h4>
      <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[#A8B6CC]">{description}</p>
      {(actionLabel || secondaryActionLabel) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {actionLabel && onAction && (
            <Button variant={resolvedVariant} size="sm" onClick={onAction}>
              {actionLabel}
            </Button>
          )}
          {secondaryActionLabel && onSecondaryAction && (
            <Button variant="secondary" size="sm" onClick={onSecondaryAction}>
              {secondaryActionLabel}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

interface LoadingStateProps {
  rows?: number;
  label?: string;
}

export function LoadingState({ rows = 4, label = 'Loading module data' }: LoadingStateProps) {
  return (
    <div role="status" aria-live="polite" aria-label={label} className="space-y-3 py-4">
      <div className="h-3 w-44 rounded skeleton-shimmer" />
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, index) => (
          <div
            key={index}
            className="h-9 w-full rounded border border-[#94B3DB]/10 skeleton-shimmer"
          />
        ))}
      </div>
      <span className="sr-only">{label}</span>
    </div>
  );
}

interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  compact?: boolean;
}

export function ErrorState({
  title = 'Unable to load module view',
  description = 'The workspace encountered a transient issue while preparing this view. Retry to reload.',
  onRetry,
  compact = false,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className={`flex flex-col items-center justify-center text-center ${
        compact ? 'py-7 px-4' : 'py-11 px-6'
      }`}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[#2A1620] text-[#F87171] border border-[#F87171]/30 mb-3">
        <AlertCircle className="h-4 w-4" aria-hidden="true" />
      </div>
      <h4 className="font-display text-sm font-semibold text-[#F1F5F9]">{title}</h4>
      <p className="mt-1 max-w-md text-[13px] leading-relaxed text-[#A8B6CC]">{description}</p>
      {onRetry && (
        <div className="mt-4">
          <Button
            variant="secondary"
            size="sm"
            onClick={onRetry}
            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          >
            Retry
          </Button>
        </div>
      )}
    </div>
  );
}
