import React from 'react';
import { ArrowLeft, Compass, X } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { Button } from '../ui/Button';
import { Modal } from '../ui/Modal';
import { ToastViewport } from '../ui/ToastViewport';
import { GlobalSearchModal } from './GlobalSearchModal';
import { Sidebar } from './Sidebar';
import { TopBar } from './TopBar';

interface AppShellProps {
  children: React.ReactNode;
}

const SHORTCUTS = [
  { keys: '⌘K / Ctrl+K', action: 'Open global workspace search' },
  { keys: 'Esc', action: 'Close active modal, drawer, or popover' },
  { keys: '↑ / ↓', action: 'Move through global search results' },
  { keys: 'Enter', action: 'Navigate to highlighted search result' },
];

export function AppShell({ children }: AppShellProps) {
  const {
    shortcutsModalOpen,
    setShortcutsModalOpen,
    investigationHandoff,
    clearInvestigationHandoff,
    dateRange,
  } = useWorkspace();
  const { activeModule, navigateToModule } = useRouter();

  const showHandoffBanner =
    Boolean(investigationHandoff) &&
    investigationHandoff?.sourceModule !== activeModule.id;

  return (
    <div className="relative min-h-screen flex bg-[#0B1220] text-[#F1F5F9]">
      {/* Restrained ambient light backdrop behind the main workspace (pure radial gradients, zero blur filter overhead) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 overflow-hidden z-0"
      >
        <div
          className="ambient-layer absolute -top-36 left-[20%] h-[460px] w-[620px] rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(18, 184, 166, 0.085) 0%, rgba(18, 184, 166, 0.025) 42%, rgba(18, 184, 166, 0) 72%)',
          }}
        />
        <div
          className="ambient-layer absolute top-8 right-[2%] h-[420px] w-[520px] rounded-full"
          style={{
            animationDelay: '-7s',
            background:
              'radial-gradient(ellipse at center, rgba(124, 108, 242, 0.08) 0%, rgba(124, 108, 242, 0.02) 45%, rgba(124, 108, 242, 0) 72%)',
          }}
        />
      </div>

      <div className="relative z-10 flex min-h-screen w-full">
        <Sidebar />

        <div className="flex-1 min-w-0 flex flex-col">
          <TopBar />

          <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 py-6 sm:px-6 lg:px-8 lg:py-7">
            {showHandoffBanner && investigationHandoff && (
              <div
                role="region"
                aria-label="Cross-module investigation context"
                className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#12B8A6]/30 bg-[#111B2E] px-4 py-2.5 text-xs shadow-[0_6px_20px_-10px_rgba(18,184,166,0.28)]"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="inline-flex items-center gap-1.5 font-mono text-[11px] uppercase tracking-wider text-[#2DD4BF]">
                    <Compass className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Investigation Handoff
                  </span>
                  <span className="text-[#526582]" aria-hidden="true">·</span>
                  <span className="font-medium text-[#F1F5F9]">{investigationHandoff.label}</span>
                  <span className="font-mono text-[11px] text-[#8DA0BC]">
                    Window: {dateRange.startDate} → {dateRange.endDate}
                  </span>
                  {investigationHandoff.channel && (
                    <span className="rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1]">
                      Channel: {investigationHandoff.channel}
                    </span>
                  )}
                  {investigationHandoff.productName && (
                    <span className="rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1]">
                      Product: {investigationHandoff.productName}
                    </span>
                  )}
                  {investigationHandoff.colour && (
                    <span className="rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1]">
                      Colour: {investigationHandoff.colour}
                    </span>
                  )}
                  {investigationHandoff.reason && (
                    <span className="rounded border border-[#94B3DB]/20 bg-[#17243A] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1]">
                      Reason: {investigationHandoff.reason}
                    </span>
                  )}
                  {investigationHandoff.returnId && (
                    <span className="rounded border border-[#12B8A6]/30 bg-[#12B8A6]/10 px-2 py-0.5 font-mono text-[11px] text-[#2DD4BF]">
                      Ref: {investigationHandoff.returnId}
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => navigateToModule(investigationHandoff.sourceModule)}
                    className="inline-flex items-center gap-1 rounded border border-[#94B3DB]/22 bg-[#17243A] px-2.5 py-1 text-[11px] font-medium text-[#CBD5E1] hover:border-[#12B8A6]/40 hover:text-[#2DD4BF] transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                    Back to {investigationHandoff.sourceLabel}
                  </button>
                  <button
                    type="button"
                    onClick={clearInvestigationHandoff}
                    aria-label="Dismiss investigation handoff banner"
                    className="inline-flex h-6 w-6 items-center justify-center rounded text-[#8DA0BC] hover:bg-[#1D2B42] hover:text-[#F1F5F9] cursor-pointer"
                  >
                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            )}
            {children}
          </main>
        </div>
      </div>

      <GlobalSearchModal />

      <Modal
        open={shortcutsModalOpen}
        onClose={() => setShortcutsModalOpen(false)}
        title="Keyboard Shortcuts"
        description="Navigation and command controls supported across Breltz Intelligence."
        maxWidthClass="max-w-md"
        footer={
          <Button variant="secondary" size="sm" onClick={() => setShortcutsModalOpen(false)}>
            Close
          </Button>
        }
      >
        <ul className="divide-y divide-[#94B3DB]/12">
          {SHORTCUTS.map((item) => (
            <li key={item.keys} className="flex items-center justify-between gap-4 py-2.5">
              <span className="text-xs text-[#CBD5E1]">{item.action}</span>
              <kbd className="rounded border border-[#94B3DB]/20 bg-[#111B2E] px-2 py-0.5 font-mono text-[11px] text-[#2DD4BF] whitespace-nowrap">
                {item.keys}
              </kbd>
            </li>
          ))}
        </ul>
      </Modal>

      <ToastViewport />
    </div>
  );
}
