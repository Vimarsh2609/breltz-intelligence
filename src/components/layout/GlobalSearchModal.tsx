import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, BarChart2, Layers, Search, User, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { searchWorkspace, type SearchResultItem } from '../../utils/navigation';

export function GlobalSearchModal() {
  const { globalSearchOpen, setGlobalSearchOpen, setActiveStakeholderId } = useWorkspace();
  const { navigateToModule } = useRouter();
  const { pushToast } = useToast();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const results = useMemo(() => searchWorkspace(query), [query]);

  useEffect(() => {
    if (globalSearchOpen) {
      setQuery('');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [globalSearchOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!globalSearchOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setGlobalSearchOpen(false);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (event.key === 'Enter' && results[activeIndex]) {
        event.preventDefault();
        handleSelect(results[activeIndex]);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  });

  const handleSelect = (item: SearchResultItem) => {
    if (item.kind === 'stakeholder' && item.stakeholderId) {
      setActiveStakeholderId(item.stakeholderId);
      navigateToModule(item.targetModuleId);
      pushToast({
        title: `Switched stakeholder view to ${item.title}`,
        variant: 'success',
      });
    } else {
      navigateToModule(item.targetModuleId);
    }
    setGlobalSearchOpen(false);
  };

  return (
    <AnimatePresence>
      {globalSearchOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4"
          role="dialog"
          aria-modal="true"
          aria-label="Global workspace search"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.15 }}
            className="fixed inset-0 bg-[#050A14]/78"
            onClick={() => setGlobalSearchOpen(false)}
            aria-hidden="true"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: -8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.98, y: -6 }}
            transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-xl rounded-lg border border-[#94B3DB]/24 bg-[#111B2E] shadow-[0_28px_72px_-16px_rgba(0,0,0,0.85)] overflow-hidden"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-[#12B8A6]/55 via-[#7C6CF2]/35 to-transparent"
            />
            <div className="flex items-center gap-3 px-4 h-12 border-b border-[#94B3DB]/14 bg-[#17243A]/70">
              <Search className="h-4 w-4 text-[#2DD4BF] shrink-0" aria-hidden="true" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search modules, planned metrics, or stakeholders…"
                aria-label="Search modules, planned metrics, or stakeholders"
                className="flex-1 bg-transparent text-sm text-[#F1F5F9] placeholder:text-[#7E92AF] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search query"
                  className="text-xs text-[#8DA0BC] hover:text-[#F1F5F9] cursor-pointer"
                >
                  Clear
                </button>
              )}
              <button
                type="button"
                onClick={() => setGlobalSearchOpen(false)}
                aria-label="Close global search"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md text-[#8DA0BC] hover:bg-[#1D2B42] hover:text-[#F1F5F9] cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="max-h-[380px] overflow-y-auto py-2">
              {results.length === 0 ? (
                <div className="px-6 py-10 text-center">
                  <p className="text-sm font-medium text-[#F1F5F9]">No matching modules or schemas</p>
                  <p className="mt-1 text-xs text-[#A8B6CC]">
                    Try searching for a module name (e.g. Return Intelligence, Logistics), metric (ROAS,
                    RTO), or stakeholder.
                  </p>
                </div>
              ) : (
                <ul role="listbox" aria-label="Search results" className="px-2 space-y-0.5">
                  {results.map((item, idx) => {
                    const isActive = idx === activeIndex;
                    return (
                      <li key={item.id} role="option" aria-selected={isActive}>
                        <button
                          type="button"
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={() => handleSelect(item)}
                          className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left transition-colors cursor-pointer border ${
                            isActive
                              ? 'bg-[#17243A] border-[#12B8A6]/30 text-[#F1F5F9]'
                              : 'border-transparent text-[#CBD5E1] hover:bg-[#17243A]/60'
                          }`}
                        >
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center rounded border ${
                              item.kind === 'module'
                                ? 'bg-[#12B8A6]/12 border-[#12B8A6]/25 text-[#2DD4BF]'
                                : item.kind === 'metric-slot'
                                  ? 'bg-[#7C6CF2]/14 border-[#7C6CF2]/28 text-[#A599FF]'
                                  : 'bg-[#F5B942]/12 border-[#F5B942]/28 text-[#F5B942]'
                            }`}
                          >
                            {item.kind === 'module' && (
                              <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {item.kind === 'metric-slot' && (
                              <BarChart2 className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                            {item.kind === 'stakeholder' && (
                              <User className="h-3.5 w-3.5" aria-hidden="true" />
                            )}
                          </span>

                          <span className="min-w-0 flex-1">
                            <span className="block text-[13px] font-medium text-[#F1F5F9] truncate">
                              {item.title}
                            </span>
                            <span className="block text-xs text-[#8DA0BC] truncate">
                              {item.subtitle}
                            </span>
                          </span>

                          <ArrowRight
                            className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                              isActive ? 'text-[#2DD4BF] opacity-100' : 'text-[#4B5F7E] opacity-0'
                            }`}
                            aria-hidden="true"
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>

            <div className="flex items-center justify-between px-4 py-2.5 border-t border-[#94B3DB]/14 bg-[#0D1627] text-[11px] text-[#8DA0BC]">
              <div className="flex items-center gap-3">
                <span>
                  <kbd className="font-mono text-[#E2E8F0]">↑↓</kbd> Navigate
                </span>
                <span>
                  <kbd className="font-mono text-[#E2E8F0]">Enter</kbd> Open
                </span>
                <span>
                  <kbd className="font-mono text-[#E2E8F0]">Esc</kbd> Close
                </span>
              </div>
              <span className="font-mono text-[10px] text-[#7E92AF]">
                {results.length} {results.length === 1 ? 'result' : 'results'}
              </span>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
