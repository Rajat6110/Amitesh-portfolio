import type { Camp } from './types'

/** From the first camp to the latest. */
export const camps: Camp[] = [
  {
    id: 'svvv',
    role: 'B.Tech, AI and ML',
    place: 'SVVV, Indore',
    dates: 'Jan 2022 to Aug 2026',
    points: [
      'Computer Science and Engineering with AI and ML, a programme run with Microsoft',
      'CGPA 8 out of 10',
      'Elite certificates in Java and databases from IIT Kharagpur along the way',
    ],
  },
  {
    id: 'dhee',
    role: 'Data Science Intern',
    place: 'Dhee Coding Lab, incubation',
    dates: 'Sep 2025 to Jan 2026',
    points: [
      'Built NumPy and pandas feature pipelines for three real projects, up to 200,000 rows, and cut preprocessing time by 25%',
      'Compared logistic regression with XGBoost, up to 82% accuracy, and wrote up the findings for other teams',
      'Tested a pre-trained transformer for text classification in Azure: F1 score of 0.78',
    ],
    used: ['NumPy', 'pandas', 'XGBoost', 'Transformers', 'Azure ML Studio'],
  },
  {
    id: 'sciobyte',
    role: 'Data Science Intern',
    place: 'SCIOBYTE',
    dates: 'Jan to Aug 2026',
    points: [
      'Built analysis dashboards that cut manual work by 40% for a team of five data scientists',
      'Trained an XGBoost classifier to 85% accuracy and cut the time per experiment by 30%',
      'Added image augmentation with OpenCV on Azure: 20% more training data and 5% better recall',
    ],
    used: ['Python', 'pandas', 'scikit-learn', 'XGBoost', 'OpenCV', 'Azure ML Studio'],
  },
  {
    id: 'pixelkriti',
    role: 'Forward Deployed Engineer',
    place: 'PixelKriti, freelance, AI and ML',
    dates: 'Aug to Nov 2026',
    points: [
      'Built the recommendation system for Nurturer, an online shop, to personalise what each visitor sees',
      'Ran the client side from first brainstorm to delivery, and turned business needs into AI work',
      'Built quick prototypes so the client could react to something real',
    ],
  },
]

export const experience = {
  title: 'The climb so far',
  sentence: 'Each camp is a role.',
  /** Only on wide screens, where one camp is open at a time. */
  hint: 'Choose one to see what I did there.',
  /** Shown instead when the trail climbs with the scrolling. */
  climbing: 'The trail draws itself as you scroll, and a camp opens when you reach it.',
  next: 'Next: your team?',
}
