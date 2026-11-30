import React from 'react';
import { ArrowUpRight, KeyRound, Link2 } from 'lucide-react';
import type { EntityDictionaryEntry, EntityKey, EntitySummary } from '../../data';

interface DataDictionaryPanelProps {
  dictionary: readonly EntityDictionaryEntry[];
  summaries: readonly EntitySummary[];
  onExploreEntity: (entityKey: EntityKey) => void;
}

export function DataDictionaryPanel({
  dictionary,
  summaries,
  onExploreEntity,
}: DataDictionaryPanelProps) {
  const countByEntity = new Map(summaries.map((s) => [s.key, s.recordCount]));

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-[#94B3DB]/14 bg-[#111B2E] px-5 py-4">
        <h2 className="font-display text-[15px] font-semibold text-[#F1F5F9]">
          Normalized Relational Data Dictionary ({dictionary.length} Entities)
        </h2>
        <p className="mt-1 text-xs text-[#A8B6CC]">
          Single source of truth schema shared across all nine BRELTZ INTELLIGENCE modules via{' '}
          <span className="font-mono text-[#5EEAD4]">getSyntheticDataRepository()</span>.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
        {dictionary.map((entry) => {
          const count = countByEntity.get(entry.key) ?? 0;
          return (
            <article
              key={entry.key}
              className="rounded-lg border border-[#94B3DB]/14 bg-[#17243A] overflow-hidden flex flex-col justify-between"
            >
              <div>
                <div className="flex items-start justify-between gap-3 px-4 py-3.5 border-b border-[#94B3DB]/12 bg-[#111B2E]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-display text-sm font-semibold text-[#F1F5F9]">
                        {entry.label}
                      </h3>
                      <span className="font-mono text-[11px] text-[#2DD4BF] tabular-nums">
                        {count.toLocaleString('en-IN')} rows
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-[#A8B6CC]">{entry.description}</p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onExploreEntity(entry.key)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-md border border-[#94B3DB]/18 bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-[#E2E8F0] hover:border-[#12B8A6]/40 hover:text-[#5EEAD4] cursor-pointer transition-colors"
                  >
                    <span>Explore</span>
                    <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                  </button>
                </div>

                <div className="px-4 py-3 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px]">
                    <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
                      <KeyRound className="h-3 w-3 text-[#2DD4BF]" aria-hidden="true" />
                      <span className="text-[#8DA0BC]">PK:</span>
                      <span className="font-mono text-[#5EEAD4]">{entry.primaryKey}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 text-[#CBD5E1]">
                      <Link2 className="h-3 w-3 text-[#7C6CF2]" aria-hidden="true" />
                      <span className="text-[#8DA0BC]">FKs:</span>
                      <span className="font-mono text-[#A599FF]">
                        {entry.foreignKeys.length > 0 ? entry.foreignKeys.join(', ') : 'None (Root)'}
                      </span>
                    </span>
                  </div>

                  <div className="divide-y divide-[#94B3DB]/10 rounded border border-[#94B3DB]/12 bg-[#111B2E]/70">
                    {entry.fields.map((field) => (
                      <div
                        key={field.name}
                        className="flex items-start justify-between gap-3 px-3 py-1.5 text-[11.5px]"
                      >
                        <div className="min-w-0">
                          <span className="font-mono text-[#E2E8F0]">{field.name}</span>
                          {field.nullable && (
                            <span className="ml-1.5 font-mono text-[10px] text-[#F5B942]">
                              nullable
                            </span>
                          )}
                          <div className="text-[11px] text-[#8DA0BC]">{field.description}</div>
                        </div>
                        <span className="font-mono text-[10.5px] text-[#71829C] shrink-0">
                          {field.type}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}
