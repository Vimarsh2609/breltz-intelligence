import React from 'react';
import { ChevronRight, Menu, Search } from 'lucide-react';
import { useRouter } from '../../context/RouterContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import { DateRangePicker } from './DateRangePicker';
import { NotificationsPopover } from './NotificationsPopover';
import { ProfileMenu } from './ProfileMenu';

export function TopBar() {
  const { activeModule, navigateToModule } = useRouter();
  const { setMobileNavOpen, setGlobalSearchOpen } = useWorkspace();

  return (
    <header className="sticky top-0 z-30 h-[60px] shrink-0 border-b border-[#94B3DB]/12 bg-[#0B1220]/96">
      <div className="flex h-full items-center justify-between gap-2 sm:gap-4 px-3 sm:px-6 lg:px-8">
        {/* Left: Mobile drawer button + Breadcrumb & Current Page Title */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-[#94B3DB]/16 bg-[#17243A] text-[#A8B6CC] hover:bg-[#1D2B42] hover:text-[#F1F5F9] lg:hidden cursor-pointer transition-colors"
          >
            <Menu className="h-4 w-4" aria-hidden="true" />
          </button>

          <nav aria-label="Breadcrumb" className="min-w-0">
            <ol className="flex items-center gap-1.5 text-xs text-[#8DA0BC] min-w-0">
              <li className="hidden md:inline-flex items-center shrink-0">
                <button
                  type="button"
                  onClick={() => navigateToModule('executive-overview')}
                  className="hover:text-[#F1F5F9] transition-colors cursor-pointer whitespace-nowrap"
                >
                  {activeModule.sectionLabel}
                </button>
              </li>
              <li className="hidden md:inline-flex items-center shrink-0" aria-hidden="true">
                <ChevronRight className="h-3.5 w-3.5 text-[#4B5F7E]" />
              </li>
              <li className="min-w-0">
                <span
                  aria-current="page"
                  className="font-display text-sm font-semibold text-[#F1F5F9] whitespace-nowrap truncate block"
                >
                  <span className="sm:hidden">{activeModule.shortLabel}</span>
                  <span className="hidden sm:inline">{activeModule.label}</span>
                </span>
              </li>
            </ol>
          </nav>
        </div>

        {/* Right: Global Search, Date Range Selector, Notifications, Profile Menu */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setGlobalSearchOpen(true)}
            aria-label="Open global search"
            className="inline-flex h-9 items-center gap-2 rounded-md border border-[#94B3DB]/16 bg-[#111B2E] px-2.5 text-xs text-[#A8B6CC] hover:bg-[#17243A] hover:border-[#12B8A6]/35 hover:text-[#F1F5F9] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6] transition-all duration-150 cursor-pointer"
          >
            <Search className="h-3.5 w-3.5 text-[#8DA0BC] shrink-0" aria-hidden="true" />
            <span className="hidden xl:inline whitespace-nowrap pr-1.5">Search…</span>
            <kbd className="hidden xl:inline-block rounded border border-[#94B3DB]/18 bg-[#17243A] px-1.5 py-0.5 font-mono text-[10px] text-[#A8B6CC]">
              ⌘K
            </kbd>
          </button>

          <DateRangePicker />
          <NotificationsPopover />
          <ProfileMenu />
        </div>
      </div>
    </header>
  );
}
