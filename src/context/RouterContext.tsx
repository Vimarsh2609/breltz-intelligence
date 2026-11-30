import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getModuleById } from '../config/navigation';
import type { ModuleBlueprint, ModuleId } from '../types/platform';
import { resolveModuleFromPath } from '../utils/navigation';

interface RouterContextValue {
  pathname: string;
  activeModule: ModuleBlueprint;
  navigateToModule: (moduleId: ModuleId) => void;
  navigateToPath: (path: string) => void;
}

const RouterContext = createContext<RouterContextValue | null>(null);

export function RouterProvider({ children }: { children: React.ReactNode }) {
  const [pathname, setPathname] = useState<string>(() => {
    if (typeof window === 'undefined') {
      return '/executive-overview';
    }
    const resolved = resolveModuleFromPath(window.location.pathname);
    if (window.location.pathname === '/' || window.location.pathname !== resolved.path) {
      window.history.replaceState(null, '', resolved.path);
    }
    return resolved.path;
  });

  useEffect(() => {
    const handlePopState = () => {
      const resolved = resolveModuleFromPath(window.location.pathname);
      setPathname(resolved.path);
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigateToPath = useCallback((path: string) => {
    const resolved = resolveModuleFromPath(path);
    if (window.location.pathname !== resolved.path) {
      window.history.pushState(null, '', resolved.path);
    }
    setPathname(resolved.path);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const navigateToModule = useCallback(
    (moduleId: ModuleId) => {
      const target = getModuleById(moduleId);
      navigateToPath(target.path);
    },
    [navigateToPath]
  );

  const activeModule = useMemo(() => resolveModuleFromPath(pathname), [pathname]);

  useEffect(() => {
    document.title = `${activeModule.label} — Breltz Intelligence`;
  }, [activeModule.label]);

  const value = useMemo<RouterContextValue>(
    () => ({
      pathname,
      activeModule,
      navigateToModule,
      navigateToPath,
    }),
    [pathname, activeModule, navigateToModule, navigateToPath]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
}

export function useRouter(): RouterContextValue {
  const ctx = useContext(RouterContext);
  if (!ctx) {
    throw new Error('useRouter must be used inside RouterProvider');
  }
  return ctx;
}
