import React, { useEffect, useRef, useState } from 'react';
import { Check, ChevronDown, Keyboard, Settings2 } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { STAKEHOLDERS } from '../../config/stakeholders';
import { useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import { useWorkspace } from '../../context/WorkspaceContext';

export function ProfileMenu() {
  const { activeStakeholder, setActiveStakeholderId, setShortcutsModalOpen } = useWorkspace();
  const { navigateToModule } = useRouter();
  const { pushToast } = useToast();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  const handleSwitchStakeholder = (stakeholderId: string, name: string, role: string) => {
    setActiveStakeholderId(stakeholderId);
    setOpen(false);
    pushToast({
      title: `Switched view to ${name}`,
      description: role,
      variant: 'success',
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={`User profile menu: ${activeStakeholder.name}`}
        className={`inline-flex h-9 items-center gap-2 rounded-md border px-1.5 sm:pl-1.5 sm:pr-2.5 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6] cursor-pointer ${
          open
            ? 'border-[#12B8A6]/45 bg-[#1D2B42]'
            : 'border-[#94B3DB]/16 bg-[#111B2E] hover:bg-[#17243A] hover:border-[#94B3DB]/30'
        }`}
      >
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded bg-gradient-to-br from-[#12B8A6]/30 to-[#7C6CF2]/30 border border-[#12B8A6]/35 font-display text-[11px] font-semibold text-[#F1F5F9]">
          {activeStakeholder.initials}
        </span>
        <span className="hidden md:flex flex-col leading-none">
          <span className="text-xs font-medium text-[#F1F5F9] whitespace-nowrap">
            {activeStakeholder.name}
          </span>
          <span className="mt-0.5 text-[10px] text-[#8DA0BC] whitespace-nowrap max-w-[130px] truncate">
            {activeStakeholder.role}
          </span>
        </span>
        <ChevronDown
          className={`hidden sm:block h-3.5 w-3.5 text-[#8DA0BC] transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          }`}
          aria-hidden="true"
        />
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            role="menu"
            aria-label="Stakeholder profile and workspace controls"
            className="absolute right-0 mt-2 w-72 rounded-lg border border-[#94B3DB]/22 bg-[#17243A] shadow-[0_24px_54px_-14px_rgba(0,0,0,0.75)] z-40 overflow-hidden"
          >
            <div className="px-4 py-3 border-b border-[#94B3DB]/14 bg-[#131F34]">
              <div className="text-xs font-semibold text-[#F1F5F9]">{activeStakeholder.name}</div>
              <div className="mt-0.5 text-[11px] text-[#A8B6CC]">{activeStakeholder.role}</div>
              <div className="mt-0.5 font-mono text-[11px] text-[#7E92AF]">
                {activeStakeholder.email}
              </div>
            </div>

            <div className="p-2 border-b border-[#94B3DB]/14">
              <div className="px-2.5 py-1.5 text-[11px] font-medium text-[#7E92AF]">
                Switch Stakeholder View
              </div>
              <div className="space-y-0.5">
                {STAKEHOLDERS.map((person) => {
                  const isSelected = person.id === activeStakeholder.id;
                  return (
                    <button
                      key={person.id}
                      type="button"
                      role="menuitemradio"
                      aria-checked={isSelected}
                      onClick={() => handleSwitchStakeholder(person.id, person.name, person.role)}
                      className={`flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#12B8A6]/14 text-[#F1F5F9] border border-[#12B8A6]/25'
                          : 'hover:bg-[#1D2B42] text-[#CBD5E1] border border-transparent'
                      }`}
                    >
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded font-display text-[10px] font-semibold ${
                          isSelected
                            ? 'bg-[#12B8A6] text-[#051417]'
                            : 'bg-[#1D2B42] text-[#A8B6CC] border border-[#94B3DB]/16'
                        }`}
                      >
                        {person.initials}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-xs font-medium truncate">{person.name}</span>
                        <span className="block text-[11px] text-[#8DA0BC] truncate">
                          {person.role}
                        </span>
                      </span>
                      {isSelected && (
                        <Check className="h-3.5 w-3.5 text-[#2DD4BF] shrink-0" aria-hidden="true" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-1.5 space-y-0.5 bg-[#111B2E]">
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  navigateToModule('settings-governance');
                  setOpen(false);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#CBD5E1] hover:bg-[#1D2B42] hover:text-[#F1F5F9] cursor-pointer transition-colors"
              >
                <Settings2 className="h-3.5 w-3.5 text-[#8DA0BC]" aria-hidden="true" />
                <span>Workspace Governance &amp; Roles</span>
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  setShortcutsModalOpen(true);
                }}
                className="flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-xs text-[#CBD5E1] hover:bg-[#1D2B42] hover:text-[#F1F5F9] cursor-pointer transition-colors"
              >
                <Keyboard className="h-3.5 w-3.5 text-[#8DA0BC]" aria-hidden="true" />
                <span>Keyboard Shortcuts</span>
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
