import React, { useEffect, useRef, useState } from 'react';
import { Bell, CheckCheck, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useRouter } from '../../context/RouterContext';
import { useToast } from '../../context/ToastContext';
import { useWorkspace } from '../../context/WorkspaceContext';
import type { NotificationItem } from '../../types/platform';

const CATEGORY_TEXT_CLASS: Record<NotificationItem['category'], string> = {
  Architecture: 'text-[#2DD4BF]',
  Onboarding: 'text-[#F5B942]',
  Governance: 'text-[#A599FF]',
};

export function NotificationsPopover() {
  const {
    notifications,
    unreadCount,
    markNotificationRead,
    markAllNotificationsRead,
    dismissNotification,
  } = useWorkspace();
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

  const handleMarkAllRead = () => {
    markAllNotificationsRead();
    pushToast({
      title: 'Notifications marked as read',
      variant: 'info',
    });
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={
          unreadCount > 0 ? `Notifications (${unreadCount} unread)` : 'Notifications'
        }
        className={`relative inline-flex h-9 w-9 items-center justify-center rounded-md border transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#12B8A6] cursor-pointer ${
          open
            ? 'border-[#12B8A6]/45 bg-[#1D2B42] text-[#F1F5F9]'
            : 'border-[#94B3DB]/16 bg-[#111B2E] text-[#A8B6CC] hover:bg-[#17243A] hover:text-[#F1F5F9] hover:border-[#94B3DB]/30'
        }`}
      >
        <Bell className="h-4 w-4" aria-hidden="true" />
        <AnimatePresence>
          {unreadCount > 0 && (
            <motion.span
              key={unreadCount}
              initial={{ scale: 0.7, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.7, opacity: 0 }}
              transition={{ duration: 0.16 }}
              aria-hidden="true"
              className="absolute -top-1 -right-1 flex h-4 min-w-[16px] items-center justify-center rounded bg-[#12B8A6] px-1 font-mono text-[10px] font-semibold text-[#051417] tabular-nums shadow-[0_0_12px_rgba(18,184,166,0.55)]"
            >
              {unreadCount}
            </motion.span>
          )}
        </AnimatePresence>
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.98 }}
            transition={{ duration: 0.15, ease: [0.16, 1, 0.3, 1] }}
            role="dialog"
            aria-label="Notification centre"
            className="absolute right-0 mt-2 w-80 sm:w-96 rounded-lg border border-[#94B3DB]/22 bg-[#17243A] shadow-[0_24px_54px_-14px_rgba(0,0,0,0.75)] z-40 overflow-hidden"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-[#94B3DB]/14 bg-[#131F34]">
              <div className="flex items-center gap-2">
                <span className="font-display text-sm font-semibold text-[#F1F5F9]">
                  Notifications
                </span>
                <span className="font-mono text-xs text-[#8DA0BC] tabular-nums">
                  {unreadCount} unread
                </span>
              </div>
              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#2DD4BF] hover:text-[#5EEAD4] cursor-pointer transition-colors"
                >
                  <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Mark all read</span>
                </button>
              )}
            </div>

            {notifications.length === 0 ? (
              <div className="px-6 py-10 text-center bg-[#111B2E]">
                <p className="text-sm font-medium text-[#F1F5F9]">No workspace notices</p>
                <p className="mt-1 text-xs text-[#A8B6CC]">
                  Operational alerts and data sync notices will appear here once pipelines are active.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-[#94B3DB]/10 max-h-80 overflow-y-auto">
                {notifications.map((item) => (
                  <li
                    key={item.id}
                    className={`px-4 py-3.5 transition-colors ${
                      item.read ? 'bg-[#111B2E]/65' : 'bg-[#17243A]'
                    } hover:bg-[#1D2B42]/70`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          markNotificationRead(item.id);
                          if (item.targetModuleId) {
                            navigateToModule(item.targetModuleId);
                          }
                          setOpen(false);
                        }}
                        className="text-left flex-1 min-w-0 cursor-pointer focus-visible:outline-none focus-visible:underline"
                      >
                        <div className="flex items-center gap-2 text-[11px] text-[#8DA0BC]">
                          <span className={`font-medium ${CATEGORY_TEXT_CLASS[item.category]}`}>
                            {item.category}
                          </span>
                          <span aria-hidden="true" className="text-[#4B5F7E]">
                            ·
                          </span>
                          <span>{item.timestamp}</span>
                          {!item.read && (
                            <>
                              <span aria-hidden="true" className="text-[#4B5F7E]">
                                ·
                              </span>
                              <span className="font-medium text-[#2DD4BF]">Unread</span>
                            </>
                          )}
                        </div>
                        <div className="mt-1 text-[13px] font-medium text-[#F1F5F9] leading-snug">
                          {item.title}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#A8B6CC]">
                          {item.description}
                        </p>
                      </button>

                      <button
                        type="button"
                        onClick={() => dismissNotification(item.id)}
                        aria-label={`Dismiss notification: ${item.title}`}
                        className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-[#8DA0BC] hover:bg-[#1D2B42] hover:text-[#F1F5F9] cursor-pointer transition-colors"
                      >
                        <X className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
