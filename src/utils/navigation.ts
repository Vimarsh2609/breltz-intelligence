import { DEFAULT_MODULE_ID, MODULE_BLUEPRINTS } from '../config/navigation';
import { STAKEHOLDERS } from '../config/stakeholders';
import type { ModuleBlueprint, ModuleId, Stakeholder } from '../types/platform';

export function normalizePathname(pathname: string): string {
  const trimmed = pathname.trim().replace(/\/+$/, '');
  return trimmed === '' ? '/' : trimmed.toLowerCase();
}

export function resolveModuleFromPath(pathname: string): ModuleBlueprint {
  const normalized = normalizePathname(pathname);
  if (normalized === '/') {
    return (
      MODULE_BLUEPRINTS.find((item) => item.id === DEFAULT_MODULE_ID) ?? MODULE_BLUEPRINTS[0]
    );
  }
  const matched = MODULE_BLUEPRINTS.find((item) => item.path.toLowerCase() === normalized);
  if (matched) {
    return matched;
  }
  return (
    MODULE_BLUEPRINTS.find((item) => item.id === DEFAULT_MODULE_ID) ?? MODULE_BLUEPRINTS[0]
  );
}

export interface SearchResultItem {
  id: string;
  kind: 'module' | 'metric-slot' | 'stakeholder';
  title: string;
  subtitle: string;
  targetModuleId: ModuleId;
  stakeholderId?: string;
  matchScore: number;
}

export function searchWorkspace(query: string): SearchResultItem[] {
  const cleaned = query.trim().toLowerCase();
  const results: SearchResultItem[] = [];

  if (!cleaned) {
    return MODULE_BLUEPRINTS.map((mod, idx) => ({
      id: `module-${mod.id}`,
      kind: 'module',
      title: mod.label,
      subtitle: `${mod.sectionLabel} · ${mod.purpose}`,
      targetModuleId: mod.id,
      matchScore: 100 - idx,
    }));
  }

  for (const mod of MODULE_BLUEPRINTS) {
    const titleLower = mod.label.toLowerCase();
    const purposeLower = mod.purpose.toLowerCase();
    const sectionLower = mod.sectionLabel.toLowerCase();

    let score = 0;
    if (titleLower.startsWith(cleaned)) {
      score = 120;
    } else if (titleLower.includes(cleaned)) {
      score = 95;
    } else if (sectionLower.includes(cleaned) || purposeLower.includes(cleaned)) {
      score = 70;
    } else if (
      mod.plannedCapabilities.some((cap) => cap.toLowerCase().includes(cleaned)) ||
      mod.requiredSources.some((src) => src.toLowerCase().includes(cleaned))
    ) {
      score = 55;
    }

    if (score > 0) {
      results.push({
        id: `module-${mod.id}`,
        kind: 'module',
        title: mod.label,
        subtitle: `${mod.sectionLabel} · ${mod.purpose}`,
        targetModuleId: mod.id,
        matchScore: score,
      });
    }

    for (const kpi of mod.kpis) {
      const kpiMatch =
        kpi.label.toLowerCase().includes(cleaned) ||
        kpi.description.toLowerCase().includes(cleaned);
      if (kpiMatch) {
        results.push({
          id: `kpi-${mod.id}-${kpi.id}`,
          kind: 'metric-slot',
          title: kpi.label,
          subtitle: `Planned metric in ${mod.label} · ${kpi.unitHint}`,
          targetModuleId: mod.id,
          matchScore: kpi.label.toLowerCase().includes(cleaned) ? 85 : 50,
        });
      }
    }
  }

  if (cleaned) {
    for (const person of STAKEHOLDERS) {
      const matchesPerson =
        person.name.toLowerCase().includes(cleaned) ||
        person.role.toLowerCase().includes(cleaned) ||
        person.department.toLowerCase().includes(cleaned);
      if (matchesPerson) {
        results.push(buildStakeholderResult(person));
      }
    }
  }

  return results
    .sort((a, b) => b.matchScore - a.matchScore || a.title.localeCompare(b.title))
    .slice(0, 12);
}

function buildStakeholderResult(person: Stakeholder): SearchResultItem {
  return {
    id: `stakeholder-${person.id}`,
    kind: 'stakeholder',
    title: person.name,
    subtitle: `${person.role} · Switch workspace profile`,
    targetModuleId: person.primaryModules[0] ?? DEFAULT_MODULE_ID,
    stakeholderId: person.id,
    matchScore: 90,
  };
}
