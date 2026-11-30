import React from 'react';
import {
  Database,
  HeartHandshake,
  LayoutDashboard,
  PackageCheck,
  PanelLeftClose,
  PanelLeftOpen,
  RotateCcw,
  Settings2,
  Sparkles,
  TrendingUp,
  Truck,
  X,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { MODULE_BLUEPRINTS, NAV_GROUPS } from '../../config/navigation';
import { useRouter } from '../../context/RouterContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { ModuleBlueprint } from '../../types/platform';
import { BrandMark } from '../ui/BrandMark';

const ICON_MAP: Record<ModuleBlueprint['iconName'], React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  RotateCcw,
  TrendingUp,
  PackageCheck,
  HeartHandshake,
  Sparkles,
  Truck,
  Database,
  Settings2,
};

function SidebarContent({
  collapsed,
  onNavigate,
  onCloseMobile,
  layoutScope,
}: {
  collapsed: boolean;
  onNavigate: (moduleId: ModuleBlueprint['id']) => void;
  onCloseMobile?: () => void;
  layoutScope: string;
}) {
  const { activeModule } = useRouter();
  const { toggleSidebarCollapsed } = useWorkspace();

  return (
    <div className="flex h-full flex-col bg-[#080E1A] text-[#A8B6CC] select-none">
      {/* Brand Header */}
      <div
        className={`flex h-[60px] shrink-0 items-center border-b border-[#94B3DB]/12 ${
          collapsed ? 'justify-center px-3' : 'justify-between px-4'
        }`}
      >
        <a
          href="/executive-overview"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('executive-overview');
          }}
          className="min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6] rounded-md"
          title="Breltz Intelligence — Executive Overview"
        >
          <BrandMark collapsed={collapsed} />
        </a>

        {onCloseMobile && (
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label="Close navigation menu"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-[#8DA0BC] hover:bg-[#17243A] hover:text-[#F1F5F9] lg:hidden cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Navigation Groups */}
      <nav
        aria-label="Primary module navigation"
        className="flex-1 overflow-y-auto px-2.5 py-4 space-y-5"
      >
        {NAV_GROUPS.map((group, groupIndex) => {
          const items = MODULE_BLUEPRINTS.filter((mod) => mod.group === group.id);
          return (
            <div
              key={group.id}
              className={groupIndex > 0 ? 'pt-3.5 border-t border-[#94B3DB]/10' : ''}
            >
              {!collapsed && (
                <div className="px-2.5 pb-2 text-[11px] font-medium tracking-[0.04em] text-[#7E92AF]">
                  {group.label}
                </div>
              )}

              <ul className="space-y-1">
                {items.map((item) => {
                  const Icon = ICON_MAP[item.iconName];
                  const isActive = activeModule.id === item.id;
                  return (
                    <li key={item.id} className="relative">
                      <a
                        href={item.path}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(item.id);
                        }}
                        aria-current={isActive ? 'page' : undefined}
                        title={collapsed ? item.label : undefined}
                        className={`group relative flex items-center rounded-md text-[13px] font-medium transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6] ${
                          collapsed ? 'justify-center h-10 px-0' : 'gap-2.5 px-2.5 py-2'
                        } ${
                          isActive
                            ? 'text-[#F1F5F9]'
                            : 'text-[#A8B6CC] hover:text-[#F1F5F9] hover:bg-[#17243A]/65'
                        }`}
                      >
                        {isActive && (
                          <motion.span
                            layoutId={`sidebar-active-surface-${layoutScope}`}
                            transition={{
                              type: 'spring',
                              stiffness: 420,
                              damping: 36,
                              mass: 0.7,
                            }}
                            aria-hidden="true"
                            className="absolute inset-0 rounded-md bg-gradient-to-r from-[#12B8A6]/16 via-[#12B8A6]/10 to-[#7C6CF2]/8 border border-[#12B8A6]/34 shadow-[0_0_22px_-6px_rgba(18,184,166,0.48)]"
                          />
                        )}

                        <Icon
                          className={`relative z-10 h-4 w-4 shrink-0 transition-colors duration-150 ${
                            isActive
                              ? 'text-[#2DD4BF]'
                              : 'text-[#7E92AF] group-hover:text-[#CBD5E1]'
                          }`}
                          aria-hidden="true"
                        />
                        {!collapsed && (
                          <span className="relative z-10 truncate">{item.label}</span>
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Footer Collapse Toggle (Desktop) */}
      <div className="shrink-0 border-t border-[#94B3DB]/12 p-2.5">
        {!onCloseMobile && (
          <button
            type="button"
            onClick={toggleSidebarCollapsed}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-expanded={!collapsed}
            className={`flex w-full items-center rounded-md text-xs font-medium text-[#8DA0BC] hover:bg-[#17243A] hover:text-[#F1F5F9] transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6] cursor-pointer ${
              collapsed ? 'justify-center h-9 px-0' : 'justify-between px-2.5 h-9'
            }`}
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <>
                <span className="flex items-center gap-2 whitespace-nowrap">
                  <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
                  <span>Collapse sidebar</span>
                </span>
                <span className="font-mono text-[10px] text-[#637694]">Breltz</span>
              </>
            )}
          </button>
        )}
      </div>
    </div>
  );
}

export function Sidebar() {
  const { navigateToModule } = useRouter();
  const { sidebarCollapsed, mobileNavOpen, setMobileNavOpen } = useWorkspace();

  const handleNavigate = (moduleId: ModuleBlueprint['id']) => {
    navigateToModule(moduleId);
    setMobileNavOpen(false);
  };

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside
        aria-label="Workspace sidebar"
        className={`hidden lg:block shrink-0 border-r border-[#94B3DB]/12 transition-[width] duration-200 ease-out ${
          sidebarCollapsed ? 'w-[72px]' : 'w-[276px]'
        }`}
      >
        <div className="sticky top-0 h-screen">
          <SidebarContent
            collapsed={sidebarCollapsed}
            onNavigate={handleNavigate}
            layoutScope="desktop"
          />
        </div>
      </aside>

      {/* Tablet / Mobile slide-over drawer */}
      <AnimatePresence>
        {mobileNavOpen && (
          <div
            className="fixed inset-0 z-50 flex lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Navigation menu"
          >
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.16 }}
              className="fixed inset-0 bg-[#050A14]/78"
              onClick={() => setMobileNavOpen(false)}
              aria-hidden="true"
            />
            <motion.div
              initial={{ x: -24, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -24, opacity: 0 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="relative z-10 w-[280px] max-w-[85vw] h-full border-r border-[#94B3DB]/16 shadow-2xl"
            >
              <SidebarContent
                collapsed={false}
                onNavigate={handleNavigate}
                onCloseMobile={() => setMobileNavOpen(false)}
                layoutScope="mobile"
              />
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </>
  );
}
