import type { Stakeholder } from '../types/platform';

export const STAKEHOLDERS: Stakeholder[] = [
  {
    id: 'aditya-menon',
    name: 'Aditya Menon',
    initials: 'AM',
    role: 'Chief Executive Officer',
    department: 'Executive Leadership',
    email: 'aditya.menon@breltzbags.in',
    primaryModules: ['executive-overview', 'ai-insights', 'settings-governance'],
  },
  {
    id: 'sneha-kulkarni',
    name: 'Sneha Kulkarni',
    initials: 'SK',
    role: 'Head of Growth & Performance Marketing',
    department: 'Growth & Acquisition',
    email: 'sneha.kulkarni@breltzbags.in',
    primaryModules: ['marketing-profitability', 'product-content-audit', 'executive-overview'],
  },
  {
    id: 'farhan-qureshi',
    name: 'Farhan Qureshi',
    initials: 'FQ',
    role: 'Head of Operations & Supply Chain',
    department: 'Fulfilment & Reverse Logistics',
    email: 'farhan.qureshi@breltzbags.in',
    primaryModules: ['operations-reverse-logistics', 'return-intelligence', 'data-integrations'],
  },
  {
    id: 'pooja-iyer',
    name: 'Pooja Iyer',
    initials: 'PI',
    role: 'Customer Experience Lead',
    department: 'Retention & Support',
    email: 'pooja.iyer@breltzbags.in',
    primaryModules: ['customer-save-centre', 'return-intelligence', 'product-content-audit'],
  },
];

export function getStakeholderById(id: string): Stakeholder {
  return STAKEHOLDERS.find((person) => person.id === id) ?? STAKEHOLDERS[0];
}
