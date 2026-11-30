import React from 'react';
import { ArrowLeft, ArrowUpRight, Calendar, Clock, Database, Link2 } from 'lucide-react';
import type {
  AnalyticsDateWindow,
  AnnotatedRelatedRecordLink,
  RecordWindowContext,
} from '../../analytics';
import {
  getEntityDictionaryEntry,
  type EntityKey,
  type RelatedRecordLink,
} from '../../data';
import { Button } from '../ui/Button';
import { Drawer } from '../ui/Drawer';

export interface InspectedRecord {
  entityKey: EntityKey;
  recordId: string;
  record: Record<string, unknown>;
}

type DrawerRelatedLink = RelatedRecordLink | AnnotatedRelatedRecordLink;

function isAnnotatedLink(link: DrawerRelatedLink): link is AnnotatedRelatedRecordLink {
  return 'windowStatus' in link;
}

interface RecordDetailDrawerProps {
  inspected: InspectedRecord | null;
  historyDepth: number;
  relatedLinks: DrawerRelatedLink[];
  activeDateWindow?: AnalyticsDateWindow;
  inspectedWindowContext?: RecordWindowContext | null;
  onClose: () => void;
  onNavigateBack: () => void;
  onSelectRelated: (entityKey: EntityKey, recordId: string) => void;
}

function formatFieldValue(key: string, value: unknown): React.ReactNode {
  if (value === null || value === undefined) {
    return (
      <span className="font-mono text-xs italic text-[#F5B942]">
        null (intentional / unlinked)
      </span>
    );
  }
  if (typeof value === 'boolean') {
    return (
      <span
        className={`font-mono text-xs ${value ? 'text-[#2DD4BF]' : 'text-[#8DA0BC]'}`}
      >
        {value ? 'true' : 'false'}
      </span>
    );
  }
  if (
    typeof value === 'number' &&
    /(Price|Value|Revenue|Discount|Spend|Cost|Fee|Refund|Cogs|discount|spend)/i.test(key)
  ) {
    return (
      <span className="font-mono text-xs text-[#F1F5F9] tabular-nums">
        ₹{value.toLocaleString('en-IN')}
      </span>
    );
  }
  if (typeof value === 'number') {
    return (
      <span className="font-mono text-xs text-[#F1F5F9] tabular-nums">
        {value.toLocaleString('en-IN')}
      </span>
    );
  }
  return <span className="text-xs text-[#E2E8F0] break-words">{String(value)}</span>;
}

export function RecordDetailDrawer({
  inspected,
  historyDepth,
  relatedLinks,
  activeDateWindow,
  inspectedWindowContext,
  onClose,
  onNavigateBack,
  onSelectRelated,
}: RecordDetailDrawerProps) {
  const dictEntry = inspected ? getEntityDictionaryEntry(inspected.entityKey) : null;
  const outsideWindowLinkCount = relatedLinks.filter(
    (l) => isAnnotatedLink(l) && l.windowStatus === 'outside-window'
  ).length;

  return (
    <Drawer
      open={Boolean(inspected)}
      onClose={onClose}
      widthClass="max-w-xl"
      title={
        inspected && dictEntry
          ? `${dictEntry.singularLabel} · ${inspected.recordId}`
          : 'Record Detail'
      }
      subtitle={
        dictEntry
          ? `${dictEntry.label} (${dictEntry.domainGroup}) · Synthetic prototype record`
          : undefined
      }
      footer={
        <>
          {historyDepth > 0 && (
            <Button
              variant="secondary"
              size="sm"
              onClick={onNavigateBack}
              leftIcon={<ArrowLeft className="h-3.5 w-3.5" />}
            >
              Previous Record
            </Button>
          )}
          <Button variant="primary" size="sm" onClick={onClose}>
            Done
          </Button>
        </>
      }
    >
      {inspected && dictEntry && (
        <div className="space-y-6">
          {/* Provenance Strip */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3 rounded-md border border-[#12B8A6]/25 bg-[#12B8A6]/10 px-3.5 py-2.5">
              <div className="flex items-center gap-2 text-xs text-[#5EEAD4]">
                <Database className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="font-medium">Synthetic Prototype Record</span>
              </div>
              <span className="font-mono text-[11px] text-[#A8B6CC]">
                PK: {dictEntry.primaryKey}
              </span>
            </div>

            {activeDateWindow && inspectedWindowContext && (
              <div
                className={`flex items-start gap-2 rounded-md border px-3.5 py-2 text-[11.5px] leading-snug ${
                  inspectedWindowContext.status === 'outside-window'
                    ? 'border-[#F5B942]/35 bg-[#F5B942]/10 text-[#FDE68A]'
                    : inspectedWindowContext.status === 'in-window'
                      ? 'border-[#12B8A6]/24 bg-[#111B2E] text-[#CBD5E1]'
                      : 'border-[#94B3DB]/18 bg-[#111B2E] text-[#A8B6CC]'
                }`}
              >
                {inspectedWindowContext.status === 'outside-window' ? (
                  <Clock className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#F5B942]" aria-hidden="true" />
                ) : (
                  <Calendar className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#2DD4BF]" aria-hidden="true" />
                )}
                <div className="space-y-0.5">
                  <div className="font-mono text-[10.5px] uppercase tracking-wider">
                    {inspectedWindowContext.status === 'outside-window'
                      ? 'Outside Active Reporting Window (Historical Context Only)'
                      : inspectedWindowContext.status === 'in-window'
                        ? `Included in Active Reporting Window (${activeDateWindow.startDate} → ${activeDateWindow.endDate})`
                        : `Reference Entity · Active Window ${activeDateWindow.startDate} → ${activeDateWindow.endDate}`}
                  </div>
                  <p className="text-[11px] opacity-90">{inspectedWindowContext.windowNote}</p>
                </div>
              </div>
            )}
          </div>

          {/* All Record Fields */}
          <div>
            <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#8DA0BC]">
              Structured Record Payload
            </h3>
            <dl className="mt-2.5 divide-y divide-[#94B3DB]/12 rounded-md border border-[#94B3DB]/16 bg-[#17243A] overflow-hidden">
              {Object.entries(inspected.record).map(([field, val]) => (
                <div
                  key={field}
                  className="grid grid-cols-1 gap-1 px-3.5 py-2.5 sm:grid-cols-12 sm:items-start sm:gap-3"
                >
                  <dt className="font-mono text-[11.5px] text-[#8DA0BC] sm:col-span-5">
                    {field}
                  </dt>
                  <dd className="sm:col-span-7">{formatFieldValue(field, val)}</dd>
                </div>
              ))}
            </dl>
          </div>

          {/* Relational Links */}
          <div className="pt-4 border-t border-[#94B3DB]/12">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-semibold uppercase tracking-wider text-[#8DA0BC] flex items-center gap-1.5">
                <Link2 className="h-3.5 w-3.5 text-[#7C6CF2]" aria-hidden="true" />
                <span>Linked Relational Records ({relatedLinks.length})</span>
              </h3>
              <span className="text-[11px] text-[#71829C]">Click any link to traverse</span>
            </div>

            {activeDateWindow && outsideWindowLinkCount > 0 && (
              <p className="mt-2 rounded border border-[#F5B942]/24 bg-[#F5B942]/8 px-3 py-1.5 text-[11px] text-[#FDE68A]">
                {outsideWindowLinkCount} linked{' '}
                {outsideWindowLinkCount === 1 ? 'record falls' : 'records fall'} outside the active
                reporting window ({activeDateWindow.startDate} → {activeDateWindow.endDate}) and{' '}
                {outsideWindowLinkCount === 1 ? 'is' : 'are'} shown for relational context only
                (excluded from active metrics).
              </p>
            )}

            {relatedLinks.length === 0 ? (
              <p className="mt-2.5 text-xs text-[#8DA0BC]">
                No direct child or parent navigation links indexed for this record.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2">
                {relatedLinks.map((link) => {
                  const annotated = isAnnotatedLink(link) ? link : null;
                  const isOutside = annotated?.windowStatus === 'outside-window';
                  return (
                    <li key={`${link.entityKey}-${link.recordId}-${link.relationshipLabel}`}>
                      <button
                        type="button"
                        onClick={() => onSelectRelated(link.entityKey, link.recordId)}
                        className={`group flex w-full items-center justify-between gap-3 rounded-md border px-3.5 py-2.5 text-left transition-colors cursor-pointer ${
                          isOutside
                            ? 'border-[#F5B942]/24 bg-[#17243A]/65 hover:border-[#F5B942]/45 hover:bg-[#1D2B42]'
                            : 'border-[#94B3DB]/14 bg-[#17243A] hover:border-[#12B8A6]/40 hover:bg-[#1D2B42]'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[11px] font-medium text-[#A599FF]">
                              {link.relationshipLabel}
                            </span>
                            <span aria-hidden="true" className="text-[#4B5F7E]">
                              ·
                            </span>
                            <span className="font-mono text-xs text-[#2DD4BF]">
                              {link.recordId}
                            </span>
                            {annotated && (
                              <span
                                className={`rounded border px-1.5 py-0.5 font-mono text-[9.5px] ${
                                  annotated.windowStatus === 'in-window'
                                    ? 'border-[#12B8A6]/30 bg-[#12B8A6]/10 text-[#2DD4BF]'
                                    : annotated.windowStatus === 'outside-window'
                                      ? 'border-[#F5B942]/35 bg-[#F5B942]/12 text-[#F5B942]'
                                      : 'border-[#94B3DB]/20 bg-[#0D1627] text-[#8DA0BC]'
                                }`}
                              >
                                {annotated.windowStatus === 'in-window'
                                  ? 'In Window'
                                  : annotated.windowStatus === 'outside-window'
                                    ? 'Outside Window · Historical'
                                    : 'Reference'}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 text-xs text-[#A8B6CC] truncate">
                            {link.summary}
                          </div>
                        </div>
                        <ArrowUpRight
                          className="h-3.5 w-3.5 shrink-0 text-[#71829C] group-hover:text-[#2DD4BF] transition-colors"
                          aria-hidden="true"
                        />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </Drawer>
  );
}
