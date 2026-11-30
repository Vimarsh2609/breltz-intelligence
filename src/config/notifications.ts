import type { NotificationItem } from '../types/platform';

export const INITIAL_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-foundation-ready',
    title: 'Application foundation provisioned',
    description:
      'All nine intelligence and operational workspaces are routed and ready for Phase 2 data binding.',
    category: 'Architecture',
    timestamp: 'Workspace Setup',
    read: false,
    targetModuleId: 'executive-overview',
  },
  {
    id: 'notif-data-sources-pending',
    title: 'Data connectors awaiting configuration',
    description:
      'Connect storefront orders, reverse logistics feeds, and ad spend ledgers to populate analytics modules.',
    category: 'Onboarding',
    timestamp: 'Action Pending',
    read: false,
    targetModuleId: 'data-integrations',
  },
  {
    id: 'notif-stakeholder-profiles',
    title: 'Executive stakeholder views configured',
    description:
      'Role contexts for Aditya Menon, Sneha Kulkarni, Farhan Qureshi, and Pooja Iyer are available in the profile switcher.',
    category: 'Governance',
    timestamp: 'Role Directory',
    read: true,
    targetModuleId: 'settings-governance',
  },
];
