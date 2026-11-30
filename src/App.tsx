/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { motion, MotionConfig } from 'motion/react';
import { AppShell } from './components/layout/AppShell';
import { RouterProvider, useRouter } from './context/RouterContext';
import { ToastProvider } from './context/ToastContext';
import { WorkspaceProvider } from './context/WorkspaceContext';
import {
  AiInsightsPage,
  CustomerSaveCentrePage,
  DataIntegrationsPage,
  ExecutiveOverviewPage,
  MarketingProfitabilityPage,
  OperationsReverseLogisticsPage,
  ProductContentAuditPage,
  ReturnIntelligencePage,
  SettingsGovernancePage,
} from './pages';
import type { ModuleId } from './types/platform';

const MODULE_PAGE_MAP: Record<ModuleId, React.ComponentType> = {
  'executive-overview': ExecutiveOverviewPage,
  'return-intelligence': ReturnIntelligencePage,
  'marketing-profitability': MarketingProfitabilityPage,
  'product-content-audit': ProductContentAuditPage,
  'customer-save-centre': CustomerSaveCentrePage,
  'ai-insights': AiInsightsPage,
  'operations-reverse-logistics': OperationsReverseLogisticsPage,
  'data-integrations': DataIntegrationsPage,
  'settings-governance': SettingsGovernancePage,
};

function ActiveModuleRoute() {
  const { activeModule } = useRouter();
  const PageComponent = MODULE_PAGE_MAP[activeModule.id];
  return (
    <motion.div
      key={activeModule.id}
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
    >
      <PageComponent />
    </motion.div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <WorkspaceProvider>
          <RouterProvider>
            <AppShell>
              <ActiveModuleRoute />
            </AppShell>
          </RouterProvider>
        </WorkspaceProvider>
      </ToastProvider>
    </MotionConfig>
  );
}
