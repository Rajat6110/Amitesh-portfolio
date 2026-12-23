import type { SkillGroupId } from './types'

export interface SkillGroup {
  id: SkillGroupId
  name: string
  /** Shown on the map and in the list, with the projects that used them. */
  skills: { id: string; name: string }[]
  /** Used in work, study or certificates, but not in a project on this site. */
  also: string[]
}

/** The height of the map comes from `skills` in projects.ts: more projects, higher ground. */
export const skillGroups: SkillGroup[] = [
  {
    id: 'agents',
    name: 'LLMs and agents',
    skills: [
      { id: 'agents', name: 'Agents' },
      { id: 'grounding', name: 'Grounding checks' },
      { id: 'evals', name: 'Evals' },
      { id: 'langgraph', name: 'LangGraph' },
      { id: 'tools', name: 'Tool calling' },
    ],
    also: ['RAG', 'Prompt engineering', 'Vector databases', 'Transformers', 'LangFlow', 'Azure AI Foundry'],
  },
  {
    id: 'ml',
    name: 'Machine learning',
    skills: [
      { id: 'sklearn', name: 'scikit-learn' },
      { id: 'text', name: 'Text models' },
      { id: 'xgboost', name: 'XGBoost' },
      { id: 'anomaly', name: 'Anomaly detection' },
      { id: 'explain', name: 'Explainability' },
      { id: 'imbalance', name: 'Imbalanced data' },
      { id: 'forecasting', name: 'Forecasting' },
      { id: 'recommend', name: 'Recommenders' },
    ],
    also: ['PyTorch', 'TensorFlow and Keras', 'OpenCV', 'Neural networks', 'Clustering'],
  },
  {
    id: 'data',
    name: 'Data and analytics',
    skills: [
      { id: 'python', name: 'Python' },
      { id: 'pandas', name: 'pandas' },
      { id: 'sql', name: 'SQL' },
      { id: 'powerbi', name: 'Power BI' },
      { id: 'eda', name: 'Exploration' },
      { id: 'maps', name: 'Maps' },
      { id: 'kpi', name: 'KPI design' },
    ],
    also: ['Excel', 'A/B testing', 'Hypothesis testing', 'Probability', 'Seaborn', 'Plotly', 'Java'],
  },
  {
    id: 'ops',
    name: 'MLOps and cloud',
    skills: [
      { id: 'tests', name: 'Automated tests' },
      { id: 'fastapi', name: 'FastAPI' },
      { id: 'docker', name: 'Docker' },
      { id: 'ci', name: 'CI' },
      { id: 'redis', name: 'Redis' },
      { id: 'aws', name: 'AWS' },
    ],
    also: ['Azure ML Studio', 'MLflow', 'Git and GitHub'],
  },
  {
    id: 'delivery',
    name: 'Customer delivery',
    skills: [
      { id: 'react', name: 'Web apps' },
      { id: 'demos', name: 'Live demos' },
      { id: 'approval', name: 'Human approval' },
      { id: 'reports', name: 'Written reports' },
      { id: 'streamlit', name: 'Prototypes' },
    ],
    also: ['Client workshops', 'Rapid prototyping', 'Jira'],
  },
]
