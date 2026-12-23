import type { Role } from './types'

/** The order here is the order of the buttons on the home screen. */
export const roles: Role[] = [
  {
    id: 'ai',
    title: 'AI Engineer',
    summary: 'I build agents that show where every answer came from, and leave the arithmetic to code.',
    featured: ['talent-market-scout', 'aftermath', 'onehealth-sentinel'],
    categories: ['Agents', 'Products', 'Machine learning', 'Analytics'],
    skills: ['agents', 'ops', 'ml', 'delivery', 'data'],
  },
  {
    id: 'aiml',
    title: 'AI/ML Engineer',
    summary: 'I take a problem all the way through: the data, the model, and the app or agent people use.',
    featured: ['talent-market-scout', 'urbanflow', 'phishsafe-ai'],
    categories: ['Agents', 'Machine learning', 'Analytics', 'Products'],
    skills: ['ml', 'agents', 'ops', 'data', 'delivery'],
  },
  {
    id: 'ml',
    title: 'ML Engineer',
    summary: 'I train models that have to beat a simple rule first, on data that cannot see the future.',
    featured: ['urbanflow', 'phishsafe-ai', 'wafer-fault-detection'],
    categories: ['Machine learning', 'Analytics', 'Agents', 'Products'],
    skills: ['ml', 'ops', 'data', 'agents', 'delivery'],
  },
  {
    id: 'ds',
    title: 'Data Scientist',
    summary: 'I ask what the data can really support, test it against a baseline, and say how sure I am.',
    featured: ['urbanflow', 'kestrel-claims', 'support-agent'],
    categories: ['Machine learning', 'Analytics', 'Agents', 'Products'],
    skills: ['data', 'ml', 'agents', 'delivery', 'ops'],
  },
  {
    id: 'fde',
    title: 'Forward Deployed Engineer',
    summary: 'I sit with the customer, find the real problem, and keep building until it works in their hands.',
    featured: ['kestrel-claims', 'talent-market-scout', 'travelmind'],
    categories: ['Products', 'Agents', 'Analytics', 'Machine learning'],
    skills: ['delivery', 'agents', 'ops', 'data', 'ml'],
  },
  {
    id: 'da',
    title: 'Data Analyst',
    summary: 'I turn raw tables into dashboards that answer the question, so the team can decide sooner.',
    featured: ['kestrel-claims', 'spotify-dashboard', 'urbanflow'],
    categories: ['Analytics', 'Machine learning', 'Agents', 'Products'],
    skills: ['data', 'delivery', 'ml', 'ops', 'agents'],
  },
]

/** Shown before anyone picks a role. */
export const defaultFeatured: [string, string, string] = ['talent-market-scout', 'aftermath', 'urbanflow']
