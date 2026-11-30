import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { INITIAL_NOTIFICATIONS } from '../config/notifications';
import { getStakeholderById, STAKEHOLDERS } from '../config/stakeholders';
import type { DateRangeSelection, ModuleId, NotificationItem, Stakeholder } from '../types/platform';
import { buildPresetDateRange, SYNTHETIC_WINDOW_END_DATE } from '../utils/dateRange';

export interface InvestigationHandoff {
  sourceModule: ModuleId;
  sourceLabel: string;
  targetModule: ModuleId;
  label: string;
  channel?: string;
  platform?: string;
  campaignId?: string;
  creativeId?: string;
  creatorName?: string;
  productName?: string;
  colour?: string;
  reason?: string;
  returnId?: string;
  ticketId?: string;
  createdAt: string;
}

interface WorkspaceContextValue {
  sidebarCollapsed: boolean;
  toggleSidebarCollapsed: () => void;
  setSidebarCollapsed: (value: boolean) => void;
  mobileNavOpen: boolean;
  setMobileNavOpen: (open: boolean) => void;
  globalSearchOpen: boolean;
  setGlobalSearchOpen: (open: boolean) => void;
  shortcutsModalOpen: boolean;
  setShortcutsModalOpen: (open: boolean) => void;
  activeStakeholder: Stakeholder;
  setActiveStakeholderId: (id: string) => void;
  dateRange: DateRangeSelection;
  setDateRange: (range: DateRangeSelection) => void;
  notifications: NotificationItem[];
  unreadCount: number;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  dismissNotification: (id: string) => void;
  investigationHandoff: InvestigationHandoff | null;
  setInvestigationHandoff: (handoff: InvestigationHandoff | null) => void;
  clearInvestigationHandoff: () => void;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const SIDEBAR_STORAGE_KEY = 'breltz.sidebarCollapsed';
const STAKEHOLDER_STORAGE_KEY = 'breltz.activeStakeholderId';

export function WorkspaceProvider({ children }: { children: React.ReactNode }) {
  const [sidebarCollapsed, setSidebarCollapsedState] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [globalSearchOpen, setGlobalSearchOpen] = useState(false);
  const [shortcutsModalOpen, setShortcutsModalOpen] = useState(false);

  const [activeStakeholderId, setActiveStakeholderIdState] = useState<string>(() => {
    try {
      const saved = window.localStorage.getItem(STAKEHOLDER_STORAGE_KEY);
      if (saved && STAKEHOLDERS.some((person) => person.id === saved)) {
        return saved;
      }
    } catch {
      // Ignore storage access errors
    }
    return STAKEHOLDERS[0].id;
  });

  const [dateRange, setDateRange] = useState<DateRangeSelection>(() =>
    buildPresetDateRange('last-90d', SYNTHETIC_WINDOW_END_DATE)
  );

  const [notifications, setNotifications] = useState<NotificationItem[]>(INITIAL_NOTIFICATIONS);
  const [investigationHandoff, setInvestigationHandoff] = useState<InvestigationHandoff | null>(
    null
  );

  const clearInvestigationHandoff = useCallback(() => {
    setInvestigationHandoff(null);
  }, []);

  const setSidebarCollapsed = useCallback((value: boolean) => {
    setSidebarCollapsedState(value);
    try {
      window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(value));
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const toggleSidebarCollapsed = useCallback(() => {
    setSidebarCollapsedState((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next));
      } catch {
        // Ignore storage write errors
      }
      return next;
    });
  }, []);

  const setActiveStakeholderId = useCallback((id: string) => {
    setActiveStakeholderIdState(id);
    try {
      window.localStorage.setItem(STAKEHOLDER_STORAGE_KEY, id);
    } catch {
      // Ignore storage write errors
    }
  }, []);

  const markNotificationRead = useCallback((id: string) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, read: true } : item))
    );
  }, []);

  const markAllNotificationsRead = useCallback(() => {
    setNotifications((prev) => prev.map((item) => ({ ...item, read: true })));
  }, []);

  const dismissNotification = useCallback((id: string) => {
    setNotifications((prev) => prev.filter((item) => item.id !== id));
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setGlobalSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const activeStakeholder = useMemo(
    () => getStakeholderById(activeStakeholderId),
    [activeStakeholderId]
  );

  const unreadCount = useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  );

  const value = useMemo<WorkspaceContextValue>(
    () => ({
      sidebarCollapsed,
      toggleSidebarCollapsed,
      setSidebarCollapsed,
      mobileNavOpen,
      setMobileNavOpen,
      globalSearchOpen,
      setGlobalSearchOpen,
      shortcutsModalOpen,
      setShortcutsModalOpen,
      activeStakeholder,
      setActiveStakeholderId,
      dateRange,
      setDateRange,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      investigationHandoff,
      setInvestigationHandoff,
      clearInvestigationHandoff,
    }),
    [
      sidebarCollapsed,
      toggleSidebarCollapsed,
      setSidebarCollapsed,
      mobileNavOpen,
      globalSearchOpen,
      shortcutsModalOpen,
      activeStakeholder,
      setActiveStakeholderId,
      dateRange,
      notifications,
      unreadCount,
      markNotificationRead,
      markAllNotificationsRead,
      dismissNotification,
      investigationHandoff,
      clearInvestigationHandoff,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) {
    throw new Error('useWorkspace must be used inside WorkspaceProvider');
  }
  return ctx;
}
