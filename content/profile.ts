export const profile = {
  name: 'Amitesh Soni',
  headline: ['I turn messy data', 'into working AI.'],
  sentence: 'I build models, agents and pipelines, then stay with the team until people rely on them.',
  location: 'Indore, India',
  email: 'soniamitesh611@gmail.com',
  phone: { label: '+91 73549 62791', href: 'tel:+917354962791' },
  github: { label: 'github.com/Rajat6110', href: 'https://github.com/Rajat6110' },
  linkedin: { label: 'linkedin.com/in/amitesh-soni', href: 'https://www.linkedin.com/in/amitesh-soni' },
  resume: '/Amitesh-Soni-Resume.pdf',

  about: {
    title: 'Step, check, step again',
    story: [
      'Training a model and walking up a mountain have one thing in common: you never see the whole landscape. You take a step, check whether it got better, and take the next one.',
      'I learned the basics by hand, one notebook at a time. Then I took them to work: two data science internships, and a freelance role where I sat with the client and built the recommender for their shop.',
      'What I care about most is whether the answer is true. My agents show their sources, my models have to beat a simple rule first, and my write-ups say what does not work yet.',
    ],
    /** `npm run photo -- me.jpg` prepares a photo and says what to write here, for example { src: '/photos/me.webp', alt: 'Amitesh at a camp' }. */
    photo: null as { src: string; alt: string } | null,
    now: {
      text: ', an agent that reads the job market before you post a role.',
      project: 'talent-market-scout',
    },
    facts: [
      { label: 'Based in', value: 'Indore, India' },
      { label: 'Degree', value: 'B.Tech, Computer Science, AI and ML, 2026' },
      { label: 'Languages', value: 'English (C1), Hindi (native)' },
    ],
  },

  contact: {
    title: ['Bring me your', 'messiest data.'],
    sentence: 'Tell me what your team is stuck on.',
  },
}
