import type { Layer } from './types'

/**
 * From the ground up. Notebooks and lines are counted from the repos: empty notebooks and
 * checkpoints are left out, and the notebooks that appear in two repos are counted once.
 */
export const layers: Layer[] = [
  {
    id: 'python',
    name: 'Python',
    topics: 'Data structures, functions, classes, decorators, iterators and generators',
    notebooks: 21,
    lines: 2588,
    repo: 'https://github.com/Rajat6110/Python-amitesh',
  },
  {
    id: 'arrays',
    name: 'NumPy and pandas',
    topics: 'Arrays, indexing, joins, grouping and reshaping real tables',
    notebooks: 8,
    lines: 873,
    repo: 'https://github.com/Rajat6110/PYTHON-LIB',
  },
  {
    id: 'statistics',
    name: 'Statistics',
    topics: 'Averages, spread and skew, covariance, correlation and probability distributions',
    notebooks: 6,
    lines: 208,
    repo: 'https://github.com/Rajat6110/Statistical-Learning-',
  },
  {
    id: 'ml',
    name: 'Machine learning',
    topics: 'Feature engineering, regression, regularisation, trees, SVMs, naive Bayes, voting and tuning',
    notebooks: 38,
    lines: 2432,
    repo: 'https://github.com/Rajat6110/ML-Amitesh',
  },
  {
    id: 'days',
    name: '100 days of ML',
    topics: 'A new dataset each day, from the Titanic and house prices to earthquakes and food delivery',
    notebooks: 9,
    lines: 534,
    repo: 'https://github.com/Rajat6110/Machine-Learning-100-days',
  },
]

export const learnings = {
  title: 'My learnings',
  claim: 'Every line here was typed by hand, by me, without AI.',
  sentence: 'The products above are built with AI tools. This is the ground they stand on. Read it from the bottom up: Python came first.',
}
