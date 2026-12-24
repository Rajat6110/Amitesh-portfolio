import type { Project } from './types'

const sleepy = 'Runs on a free server, so the first load can take about a minute.'

export const projects: Project[] = [
  {
    slug: 'talent-market-scout',
    name: 'Talent Market Scout',
    line: 'Turns a hiring request into a job market brief you can check',
    category: 'Agents',
    year: '2026',
    problem: 'Teams post a role before they know what the market pays or how hard it will be to fill.',
    built: 'An agent that asks when a request is vague, reads real job ads and writes a short market brief.',
    result: 'Every figure traces back to real job ads',
    study: {
      problem: [
        '“Data Analyst, Bangalore” sounds clear, but it hides questions. How many jobs are open? What do they pay? Which skills do employers ask for? How hard will the role be to fill?',
        'A language model can answer all of that in seconds. The trouble is that it will also make numbers up, and nobody can tell which ones.',
      ],
      approach: [
        {
          title: 'The model judges, code counts',
          text: 'The model decides whether the request is clear, which titles to search and which skills an ad names. Python computes every count, median and percentile.',
        },
        {
          title: 'It asks before it guesses',
          text: 'When a request is vague, the run pauses with one to three questions and continues from the same point. It asks twice at most.',
        },
        {
          title: 'It looks again when results are thin',
          text: 'If too few ads come back, it widens the search, up to two times, then reads the skills in batches of 100 ads.',
        },
        {
          title: 'A check on every sentence',
          text: 'Each insight has to cite a computed fact. If a number in the text is not in that fact, the sentence is rejected. After one retry, code writes it instead.',
        },
      ],
      result: [
        'A live run makes 8 to 12 model calls and ends in a brief. Each insight carries a confidence tag and the ids of the job ads behind it.',
        '81 tests run in about 12 seconds without keys or a network. If a model provider fails, the agent retries and then falls back to another model.',
      ],
      change: [
        'The outlook only sees demand. I would add a source for how many candidates there are.',
        'Runs live in memory, so a restart loses a paused run. I would store them in Postgres.',
        'Exchange rates are fixed in the code. They should be looked up.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one hiring request from the question to the finished brief.',
      nodes: [
        { id: 'request', title: 'Hiring request', note: 'role and city', at: [10, 1] },
        { id: 'clear', title: 'Clear enough?', note: 'the model decides', at: [37, 1] },
        { id: 'search', title: 'Job search', note: 'live ads, by tool call', at: [56, 0] },
        { id: 'skills', title: 'Skill reader', note: '100 ads at a time', at: [88, 0] },
        { id: 'numbers', title: 'Numbers', note: 'computed in Python', at: [88, 1] },
        { id: 'brief', title: 'Market brief', note: 'each figure traced', at: [88, 2] },
        { id: 'ask', title: 'Ask the user', note: 'one to three questions', at: [50, 2] },
      ],
      path: ['request', 'clear', 'search', 'skills', 'numbers', 'brief'],
      side: [['clear', 'ask']],
    },
    links: {
      live: 'https://talent-market-scout-1he9.onrender.com',
      code: 'https://github.com/Rajat6110/Talent-market-scout-agent',
      video: 'https://www.loom.com/share/7b29b68910074ba7ba348e5107d53f68',
    },
    liveNote: sleepy,
    stack: ['Python', 'LangGraph', 'LangChain', 'FastAPI', 'Pydantic', 'Adzuna API'],
    skills: ['langgraph', 'agents', 'tools', 'grounding', 'approval', 'python', 'fastapi', 'docker', 'tests', 'demos', 'reports'],
    shots: [
      { name: 'scout-brief', alt: 'Market brief for a software engineer in Texas: outlook Competitive, 101 open roles, typical pay 146 thousand dollars', caption: 'The finished brief, shown here on demo data' },
      { name: 'scout-questions', alt: 'The agent asks what kind of engineer is needed and whether to search all of Texas', caption: 'A vague request gets questions, not a guess' },
      { name: 'scout-findings', alt: 'List of skills with the share of job ads that name each one, above a finding with its confidence tag', caption: 'Each finding shows how sure it is and which ads it came from' },
    ],
  },
  {
    slug: 'aftermath',
    name: 'Aftermath',
    line: 'Shows what a code change can break before it ships',
    category: 'Agents',
    year: '2026',
    problem: 'A small change can break a file nobody thought of, and you find out after the release.',
    built: 'A map of how the code fits together. It walks back from a change to everything that depends on it.',
    result: 'Picked 73 of the 75 test files that failed',
    study: {
      problem: [
        'A reviewer sees the lines that changed. They do not see the test, the route or the screen three files away that depends on them.',
        'Asking an AI to guess is risky here. A confident wrong answer about what is safe to ship is worse than no answer.',
      ],
      approach: [
        {
          title: 'A map first, AI second',
          text: 'Python is read with its own syntax tree and TypeScript with tree-sitter. Imports, calls, subclasses and tests become links, and each link keeps the line that proves it.',
        },
        {
          title: 'Walk backwards from the change',
          text: 'Changed lines are matched to functions, then the map is followed backwards. Changes to comments and formatting never count.',
        },
        {
          title: 'Five agents that can only read',
          text: 'They look at the repository, the dependencies, the impact, the tests and the review, in that order. Every file and line they cite is checked in code. Findings that do not match are dropped.',
        },
        {
          title: 'Nothing runs without a yes',
          text: 'Generated tests run only after you approve them, in a container with no network, on the code before and after the change.',
        },
      ],
      result: [
        'I broke 40 random functions in its own backend, one at a time, and ran the real tests. Aftermath had recommended 73 of the 75 test files that failed, which is 97.3%.',
        'On nine changes labelled by hand it found every affected file, with a precision of 0.97.',
      ],
      change: [
        'Those numbers come from my own code. I would measure it on projects I did not write.',
        'It misses links that are not calls, such as a function stored in a dictionary.',
        'On a free model an AI investigation takes almost four minutes, and only half of the tests it writes pass on unchanged code. Both miss the targets I set.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one commit to the tests worth running before it ships.',
      nodes: [
        { id: 'change', title: 'A change', note: 'commit or pull request', at: [11, 1] },
        { id: 'graph', title: 'Code map', note: 'imports, calls, tests', at: [39, 1] },
        { id: 'cone', title: 'Blast radius', note: 'what depends on it', at: [56, 0] },
        { id: 'risk', title: 'Risk score', note: 'six factors, all shown', at: [88, 0] },
        { id: 'tests', title: 'Tests to run', note: 'most likely to fail', at: [88, 1] },
        { id: 'agents', title: 'Five AI agents', note: 'read only', at: [50, 2] },
        { id: 'evidence', title: 'Evidence check', note: 'no match, no finding', at: [88, 2] },
      ],
      path: ['change', 'graph', 'cone', 'risk', 'tests'],
      side: [['graph', 'agents'], ['agents', 'evidence'], ['evidence', 'tests']],
    },
    links: {
      live: 'https://aftermath-web-wu84.onrender.com',
      code: 'https://github.com/Rajat6110/aftermath-ai',
    },
    liveNote: 'Asks you to sign in. It runs on a free server, so the first load can take about a minute.',
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'Redis', 'Next.js', 'tree-sitter', 'WebGL', 'Docker'],
    skills: ['agents', 'tools', 'grounding', 'evals', 'approval', 'python', 'sql', 'fastapi', 'docker', 'ci', 'tests', 'redis', 'react', 'demos'],
  },
  {
    slug: 'urbanflow',
    name: 'UrbanFlow',
    line: 'Forecasts traffic speed for 207 road sensors and says why',
    category: 'Machine learning',
    year: '2026',
    problem: 'Traffic teams see a jam once it has formed. They need to know an hour earlier, and why.',
    built: 'A pipeline, an API and a dashboard that forecast speed 15, 30 and 60 minutes ahead and explain each forecast.',
    result: '28% less error than the simple rule, an hour ahead',
    study: {
      problem: [
        'Four months of speed readings, every five minutes, from 207 road sensors in Los Angeles. The question was how far ahead speed can be predicted, and whether a complex model beats a simple rule at all.',
        'The data is messier than it looks. A broken sensor reports 0 mph, which reads exactly like a jam. That is 8.11% of all readings.',
      ],
      approach: [
        {
          title: 'Zero means missing',
          text: 'Every 0 is handled as a gap, so a broken sensor is never learned as a traffic jam.',
        },
        {
          title: 'Never look ahead',
          text: 'All 30 features use the past only. A test overwrites the future with 999 and checks that no feature changes.',
        },
        {
          title: 'Beat the simple rule first',
          text: 'Every model is scored on the same rows as the simplest forecast: speed stays as it is now. Training and test data are split by time, with an hour between them.',
        },
        {
          title: 'Explain each forecast',
          text: 'The dashboard shows what pushed a forecast up or down, using SHAP values.',
        },
      ],
      result: [
        'One hour ahead, the average error is 3.83 mph against 5.33 mph for the simple rule. At 15 minutes it is 2.91 against 3.47.',
        'It beats the rule at 202 of the 207 sensors. A random forest came within 0.1 mph of it.',
      ],
      change: [
        'The simple rule still spots severe jams better, 75% against 65% at 15 minutes. I would train a model that pays more for missing a jam.',
        'The data is from 2012. I would connect a live feed.',
        'I would try a graph model that knows which sensors sit on the same road.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one sensor reading until it becomes a forecast with a reason.',
      nodes: [
        { id: 'reading', title: 'Speed reading', note: 'every five minutes', at: [10, 1] },
        { id: 'clean', title: 'Clean-up', note: '0 mph means missing', at: [38, 1] },
        { id: 'features', title: 'Features', note: '30, from the past only', at: [56, 0] },
        { id: 'model', title: 'XGBoost', note: '15, 30 and 60 minutes', at: [88, 0] },
        { id: 'forecast', title: 'Forecast', note: 'with the reasons', at: [88, 1] },
        { id: 'odd', title: 'Odd readings', note: 'traffic or a fault?', at: [50, 2] },
        { id: 'rule', title: 'Simple rule', note: 'the score to beat', at: [88, 2] },
      ],
      path: ['reading', 'clean', 'features', 'model', 'forecast'],
      side: [['clean', 'odd'], ['rule', 'forecast']],
    },
    links: { code: 'https://github.com/Rajat6110/urbanflow' },
    stack: ['Python', 'XGBoost', 'SHAP', 'pandas', 'FastAPI', 'React', 'Leaflet', 'Docker'],
    skills: ['xgboost', 'sklearn', 'forecasting', 'explain', 'anomaly', 'python', 'pandas', 'eda', 'maps', 'fastapi', 'docker', 'ci', 'tests', 'react'],
    shots: [
      { name: 'urbanflow-map', alt: 'Map of Los Angeles with sensors coloured by how often they are congested', caption: 'Where congestion keeps coming back' },
      { name: 'urbanflow-forecast', alt: 'Forecast for one sensor at 17:00 with the predicted speed, the chance of each congestion level and the reasons behind it', caption: 'One forecast, with the reasons behind it' },
      { name: 'urbanflow-models', alt: 'Table and charts comparing six models on the same test period', caption: 'Every model scored on the same rows' },
    ],
  },
  {
    slug: 'onehealth-sentinel',
    name: 'OneHealth Sentinel',
    line: 'Early warning for outbreaks, with a person in charge',
    category: 'Agents',
    year: '2026',
    note: 'Decision support, on simulated data',
    problem: 'Early signs of an outbreak sit in sewage, clinics, animals and weather. Nobody sees them side by side.',
    built: 'A team of agents that investigates a signal, weighs rival causes and re-checks every source it cites.',
    result: 'Stops for a human review every time',
    study: {
      problem: [
        'Wastewater, clinic, animal, weather and genome data live in different systems. One odd number means little. Several together can mean an outbreak, or only a change in how cases are reported.',
        'A wrong answer is costly both ways, so the system has to say what it does not know.',
      ],
      approach: [
        {
          title: 'Specialists, then a judge',
          text: 'A coordinator sends the signal to the agents that know that kind of data. An epidemiology agent then weighs competing causes instead of settling on the first one.',
        },
        {
          title: 'Evidence counts once',
          text: 'Two sources that depend on each other are not counted twice when the causes are scored.',
        },
        {
          title: 'Where to look next',
          text: 'An optimiser proposes where to take the next samples.',
        },
        {
          title: 'Check, then stop',
          text: 'A verification agent re-checks every piece of evidence that is cited. Then the case waits for a person. The system never declares an outbreak by itself.',
        },
      ],
      result: [
        'The whole path works end to end on simulated scenarios: detection, investigation, sampling plan and review. Simulated data is always labelled as such.',
        'I do not quote an accuracy figure, because the benchmark is simulated too.',
      ],
      change: [
        'Test it on past outbreaks where the outcome is known.',
        'Run the live CDC connector against the real service. So far it has only met test data.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one unusual reading until a person decides what it means.',
      nodes: [
        { id: 'signal', title: 'Signal', note: 'an unusual reading', at: [10, 1] },
        { id: 'lead', title: 'Coordinator', note: 'picks specialists', at: [35, 1] },
        { id: 'team', title: 'Specialists', note: 'clinic, animal, genome', at: [54, 0] },
        { id: 'epi', title: 'Epidemiology', note: 'weighs rival causes', at: [88, 0] },
        { id: 'verify', title: 'Verification', note: 're-checks sources', at: [88, 1] },
        { id: 'human', title: 'Human review', note: 'the final say', at: [88, 2] },
        { id: 'sampling', title: 'Sampling plan', note: 'where to test next', at: [61, 1] },
      ],
      path: ['signal', 'lead', 'team', 'epi', 'verify', 'human'],
      side: [['epi', 'sampling'], ['sampling', 'verify']],
    },
    links: {
      live: 'https://onehealth-sentinel.onrender.com',
      code: 'https://github.com/Rajat6110/onehealth',
    },
    liveNote: 'The demo asks you to sign in. It runs on a free server, so the first load can take about a minute.',
    stack: ['Python', 'LangGraph', 'FastAPI', 'PostGIS', 'OR-Tools', 'Next.js', 'MapLibre', 'Redis'],
    skills: ['langgraph', 'agents', 'grounding', 'approval', 'xgboost', 'sklearn', 'anomaly', 'python', 'pandas', 'sql', 'maps', 'fastapi', 'docker', 'ci', 'tests', 'redis', 'react', 'demos'],
  },
  {
    slug: 'phishsafe-ai',
    name: 'PhishSafe AI',
    line: 'Flags phishing sites from 30 signs in the link and the page',
    category: 'Machine learning',
    year: '2025',
    problem: 'A phishing page can look exactly like the real one. The signs are in the address and the code behind it.',
    built: 'A training pipeline and a small web app that compare models, tune the best one and serve it.',
    result: '96% accuracy',
    study: {
      problem: [
        'People judge a site by how it looks, and that is the part an attacker copies. The useful signs are elsewhere: the length of the address, redirects, the age of the domain, a missing certificate.',
        'The dataset describes 11,055 sites with 30 such signs each.',
      ],
      approach: [
        {
          title: 'A pipeline, not a notebook',
          text: 'Data comes from MongoDB, is checked, cleaned and passed to training. Each step is separate and writes its own log.',
        },
        {
          title: 'Let the models compete',
          text: 'XGBoost, logistic regression and naive Bayes train on the same data. The best one is tuned with a grid search and five-fold cross-validation.',
        },
        {
          title: 'Serve it',
          text: 'A Flask app takes a file of sites and returns the same file with a verdict for each one.',
        },
      ],
      result: ['96% accuracy, with high precision and F1 score.'],
      change: [
        'The classes are balanced before the data is split, so copies of a site can land on both sides. I would split first and measure again.',
        'I would record every training run, so a score can be traced to its data and settings.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one web page until it is marked safe or phishing.',
      nodes: [
        { id: 'site', title: 'Web page', note: '30 signs per site', at: [10, 1] },
        { id: 'check', title: 'Data check', note: 'names and columns', at: [36, 1] },
        { id: 'clean', title: 'Clean-up', note: 'gaps and balance', at: [55, 0] },
        { id: 'model', title: 'Best model', note: 'tuned by grid search', at: [87, 0] },
        { id: 'verdict', title: 'Verdict', note: 'safe or phishing', at: [87, 1] },
        { id: 'others', title: 'Other models', note: 'compared, then dropped', at: [52, 2] },
      ],
      path: ['site', 'check', 'clean', 'model', 'verdict'],
      side: [['check', 'others']],
    },
    links: { code: 'https://github.com/Rajat6110/phishsafe-ai' },
    stack: ['Python', 'XGBoost', 'scikit-learn', 'Flask', 'MongoDB', 'AWS S3', 'Power BI'],
    skills: ['xgboost', 'sklearn', 'imbalance', 'python', 'pandas', 'powerbi', 'docker', 'aws'],
  },
  {
    slug: 'wafer-fault-detection',
    name: 'Wafer Fault Detection',
    line: 'Finds faulty chips from sensor readings on the line',
    category: 'Machine learning',
    year: '2025',
    problem: 'A faulty wafer that slips through wastes every step that comes after it.',
    built: 'A classifier with a live prediction app, and reports for the production floor.',
    result: '92% accuracy',
    study: {
      problem: [
        'Chips are made on thin slices of silicon called wafers. Sensors record each one as it moves through production. The question is which wafers are faulty, early enough to pull them out.',
      ],
      approach: [
        {
          title: 'Good or faulty',
          text: 'A scikit-learn model learns from past sensor readings and sorts each wafer into good or faulty.',
        },
        {
          title: 'Two ways to use it',
          text: 'A Streamlit app gives a prediction on the spot. Power BI reports show the patterns in the data.',
        },
      ],
      result: ['92% accuracy, used for monitoring and quality control.'],
      change: [],
    },
    diagram: {
      caption: 'The lit path follows one wafer from its sensor readings to a decision.',
      nodes: [
        { id: 'sensors', title: 'Sensor readings', note: 'from the line', at: [11, 1] },
        { id: 'prepare', title: 'Preparation', note: 'clean and scale', at: [38, 1] },
        { id: 'model', title: 'Classifier', note: 'scikit-learn', at: [58, 0] },
        { id: 'app', title: 'Prediction app', note: 'built in Streamlit', at: [87, 0] },
        { id: 'decision', title: 'Good or faulty', note: 'for the floor team', at: [87, 1] },
        { id: 'report', title: 'Power BI report', note: 'patterns over time', at: [54, 2] },
      ],
      path: ['sensors', 'prepare', 'model', 'app', 'decision'],
      side: [['prepare', 'report']],
    },
    links: {},
    stack: ['Python', 'scikit-learn', 'Streamlit', 'Power BI'],
    skills: ['sklearn', 'python', 'eda', 'powerbi', 'streamlit'],
  },
  {
    slug: 'kestrel-claims',
    name: 'Kestrel Claim Triage',
    line: 'Picks the 40 warranty claims a month worth checking',
    category: 'Analytics',
    year: '2026',
    note: 'Case study, not client work',
    problem: 'About 3% of claims are fraud, the desk can check 40 a month, and a wrong hold costs goodwill.',
    built: 'A service that ranks claims by the money a check would save, with a plain reason for each one.',
    result: '16 of 22 frauds caught within the 40 claim limit',
    study: {
      problem: [
        'An appliance brand pays warranty claims through repair partners. After it stopped inspecting claims under ₹2,000, the share of fraud nearly tripled.',
        'The target was 97% accuracy. Paying every claim without looking scores the same, because only 3% are fraud.',
      ],
      approach: [
        {
          title: 'Count money, not accuracy',
          text: 'A claim is worth checking when the fraud it may stop is larger than the ₹380 of goodwill that a wrong hold costs.',
        },
        {
          title: 'Test on the future',
          text: 'The model learns from claims up to May and is scored on June. Partner history only uses outcomes that were known at that moment.',
        },
        {
          title: 'Do not punish new partners',
          text: '52 of the 60 newer partners had no fraud at all. Flagging all of them would lose money.',
        },
        {
          title: 'A reason with every claim',
          text: 'The person who checks it sees why the claim was held, in plain words.',
        },
      ],
      result: [
        'On 720 claims from June, checking the top 40 stops 16 of 22 frauds. After goodwill costs that saves ₹12,759 in the month.',
        'A tighter queue of 25 claims stops 11 frauds and saves ₹11,265. That leaves 15 checks for new patterns.',
      ],
      change: [
        'It misses the first claims of a brand new partner, because there is no history yet. With the tighter queue, that was 4 of the 11 frauds it missed.',
        'Only two months of data follow the rule change. I would recalibrate every week.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one claim until it is paid or held for a check.',
      nodes: [
        { id: 'claim', title: 'New claim', note: 'before it is paid', at: [10, 1] },
        { id: 'history', title: 'Partner history', note: 'known outcomes only', at: [37, 1] },
        { id: 'score', title: 'Fraud score', note: 'two models, one answer', at: [57, 0] },
        { id: 'money', title: 'Money at stake', note: 'saved minus goodwill', at: [88, 0] },
        { id: 'queue', title: 'Check queue', note: '40 claims a month', at: [88, 1] },
        { id: 'pay', title: 'Pay the claim', note: 'when a check costs more', at: [50, 2] },
        { id: 'reason', title: 'Reason card', note: 'why it was held', at: [88, 2] },
      ],
      path: ['claim', 'history', 'score', 'money', 'queue'],
      side: [['history', 'pay'], ['queue', 'reason']],
    },
    links: { code: 'https://github.com/Rajat6110/Kestrel-Home-Warranty-Claim-Review' },
    stack: ['Python', 'NumPy', 'FastAPI'],
    skills: ['explain', 'imbalance', 'python', 'kpi', 'fastapi', 'tests', 'reports'],
    shots: [
      { name: 'kestrel-curve', alt: 'Line chart of net monthly savings against the number of claims checked. Two versions of the model peak at about 12,500 and 15,000 rupees with 30 claims. Flagging all new partners never passes about 3,000.', caption: 'Savings against the number of claims checked. The upright line is the limit of 40' },
    ],
  },
  {
    slug: 'support-agent',
    name: 'Customer Support Agent',
    line: 'Answers routine messages and hands over the risky ones',
    category: 'Agents',
    year: '2026',
    problem: 'Most support messages are routine. The few that are not must never get an automatic reply.',
    built: 'A pipeline that sorts each message, finds similar past answers, drafts a reply and knows when to hand over.',
    result: 'Halved the wrong automatic replies, from 4 of 8 to 2 of 8',
    study: {
      problem: [
        'The source is 2.8 million public messages between companies and their customers. I kept one airline: 36,121 pairs of question and answer.',
        'Accuracy hides the real risk. A wrong label costs a minute. A wrong automatic reply to a serious complaint costs a customer.',
      ],
      approach: [
        {
          title: 'Find before you write',
          text: 'Replies are built from similar past answers, so nothing is made up. All 200 test drafts passed the check for invented details.',
        },
        {
          title: 'Hand over on purpose',
          text: 'Compensation disputes, discrimination, photos and messages that are not in English go to a person.',
        },
        {
          title: 'Question my own score',
          text: 'The report has a section on what is misleading about its headline number.',
        },
      ],
      result: [
        'On the 40 cases checked by hand, it sent a wrong automatic reply in 2 of 8 risky cases. The first version did so in 4 of 8.',
        'Accuracy on those 40 cases is 55%. On the full set of 200 it is 85.5%, but rules suggested most of those labels, so I trust the lower number.',
      ],
      change: [
        'Check all 200 labels by hand, with two people.',
        'Weigh a wrong reply against a needless handover in real staff cost.',
        'Compare it with a language model. This version does not call one.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one customer message to a safe automatic reply.',
      nodes: [
        { id: 'message', title: 'Message', note: 'from a customer', at: [10, 1] },
        { id: 'intent', title: 'Intent', note: 'what do they want?', at: [36, 1] },
        { id: 'past', title: 'Past answers', note: 'the three closest', at: [56, 0] },
        { id: 'draft', title: 'Draft reply', note: 'nothing invented', at: [87, 0] },
        { id: 'send', title: 'Send or not', note: 'only when it is safe', at: [87, 1] },
        { id: 'person', title: 'Hand to a person', note: 'sensitive or unsure', at: [51, 2] },
      ],
      path: ['message', 'intent', 'past', 'draft', 'send'],
      side: [['intent', 'person'], ['send', 'person']],
    },
    links: { code: 'https://github.com/Rajat6110/Customer-support-ai-agent' },
    stack: ['Python', 'scikit-learn', 'TF-IDF search', 'pandas'],
    skills: ['grounding', 'evals', 'text', 'sklearn', 'python', 'pandas', 'tests', 'reports'],
    shots: [
      { name: 'support-matrix', alt: 'Grid that compares the intent the agent chose with the correct one. Most counts sit on the diagonal.', caption: 'Where it confuses one intent with another' },
    ],
  },
  {
    slug: 'travelmind',
    name: 'TravelMind',
    line: 'Plans trips across India and replans when a road closes',
    category: 'Agents',
    year: '2026',
    problem: 'A trip plan falls apart when a road closes or a flight is cancelled, and you start again.',
    built: 'A planning agent that balances dates, budget, season and altitude, and rebuilds the trip when something breaks.',
    result: 'Live, with 33 places, 8 of them treks, and 105 connections',
    study: {
      problem: [
        'Planning a trip in India means checking things that depend on each other. The road to Leh is open for a few months a year. If you fly in, you rest for two days first. Some sights close one day a week.',
        'Change one of them and the rest of the plan has to move.',
      ],
      approach: [
        {
          title: 'Routes and days together',
          text: 'The dates decide which roads are open, and the route decides how many days are left. The planner goes back and forth until both agree.',
        },
        {
          title: 'Rules from the mountains',
          text: 'Passes have seasons, storms close hill airports, and nobody gets a hard hike on their first day at altitude.',
        },
        {
          title: 'Replan, and say what changed',
          text: 'Report a closed road and the agent compares the routes that still work, moves the days and shows the difference.',
        },
        {
          title: 'Advice that was tried out',
          text: 'Each suggestion is tested by planning the trip again, so the saving it shows is measured.',
        },
      ],
      result: [
        'It is live. The plan shows every leg, the cost, the weather risk and a log of how each decision was made.',
        'The tests run offline and give the same answer every time.',
      ],
      change: ['Prices and climate figures are estimates. I would connect live fares.'],
    },
    diagram: {
      caption: 'The lit path follows one trip idea until it is a plan you can use.',
      nodes: [
        { id: 'brief', title: 'Your trip', note: 'dates, budget, group', at: [10, 1] },
        { id: 'research', title: 'Research', note: 'places and weather', at: [37, 1] },
        { id: 'route', title: 'Routes and days', note: 'solved together', at: [57, 0] },
        { id: 'checks', title: 'Checks', note: 'cost, season, altitude', at: [88, 0] },
        { id: 'plan', title: 'The plan', note: 'with the reasons', at: [88, 1] },
        { id: 'break', title: 'Something breaks', note: 'a road closes', at: [88, 2] },
        { id: 'replan', title: 'Replan', note: 'compare what is left', at: [54, 2] },
      ],
      path: ['brief', 'research', 'route', 'checks', 'plan'],
      side: [['plan', 'break'], ['break', 'replan'], ['replan', 'route']],
    },
    links: {
      live: 'https://travel-mind-agent.vercel.app',
      code: 'https://github.com/Rajat6110/travel-mind-agent',
    },
    stack: ['JavaScript', 'React', 'Node.js', 'Open-Meteo API', 'Vercel'],
    skills: ['agents', 'tests', 'react', 'demos'],
    shots: [
      { name: 'travelmind-planner', alt: 'Trip plan from Delhi to Manali, Leh and back, with photos, warnings and the agent’s reasoning', caption: 'The plan, with the agent’s reasoning beside it' },
      { name: 'travelmind-replan', alt: 'The same trip rebuilt after a landslide closed the road, with the new route and what changed', caption: 'The Manali to Leh road closes, and the trip is rebuilt' },
    ],
  },
  {
    slug: 'tatkal-saathi',
    name: 'Tatkal Saathi',
    line: 'Fills train booking forms for you, and stops there',
    category: 'Products',
    year: '2026',
    note: 'Unofficial, not connected to IRCTC',
    problem: 'Last-minute train tickets open at a fixed time, and typing passenger details costs you the first minutes.',
    built: 'A Chrome extension that fills saved trips and passengers, then lists every field it could not fill.',
    result: 'You still log in, solve the CAPTCHA and pay yourself',
    study: {
      problem: [
        'Tatkal tickets open at 10:00 for AC classes and at 11:00 for the rest. Names, ages, berths and ID numbers go in by hand while the seats disappear.',
        'IRCTC restricts automated booking. So the tool had to save the typing without booking anything by itself.',
      ],
      approach: [
        {
          title: 'Fill, never book',
          text: 'It does not log in, solve CAPTCHAs, enter codes, press Book or pay.',
        },
        {
          title: 'Say what is missing',
          text: 'Every field it could not fill is listed, for example a berth that is not offered in that class.',
        },
        {
          title: 'Keep details with the owner',
          text: 'Passengers are stored in your own Chrome profile. There is no server and no tracking.',
        },
      ],
      result: ['It is tested in a real browser against a stand-in for the booking page, so a change can be checked without touching the live site.'],
      change: [
        'Details are stored without encryption. I would lock them behind a passphrase.',
        'When IRCTC changes a page, the list of fields has to be updated by hand.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one trip from the saved details to the last step, which stays yours.',
      nodes: [
        { id: 'saved', title: 'Saved trip', note: 'typed once', at: [10, 1] },
        { id: 'clock', title: 'Countdown', note: '10:00 or 11:00', at: [35, 1] },
        { id: 'fill', title: 'Form filler', note: 'field by field', at: [56, 0] },
        { id: 'list', title: 'To check', note: 'what it could not fill', at: [87, 0] },
        { id: 'you', title: 'You', note: 'CAPTCHA, code, payment', at: [87, 1] },
        { id: 'train', title: 'Find my train', note: 'marked in the results', at: [51, 2] },
      ],
      path: ['saved', 'clock', 'fill', 'list', 'you'],
      side: [['clock', 'train']],
    },
    links: { code: 'https://github.com/Rajat6110/tatkal-saathi' },
    stack: ['JavaScript', 'Chrome extension', 'Playwright'],
    skills: ['tests'],
    shots: [
      { name: 'tatkal-setup', alt: 'Setup page with example passengers and a saved trip', caption: 'Passengers and trips are typed once. These are examples' },
      { name: 'tatkal-panel', alt: 'Small panel with a countdown, a Fill passenger details button and a list of fields to check by hand', caption: 'The panel during booking' },
    ],
  },
  {
    slug: 'grounded-or-not',
    name: 'Grounded or Not',
    line: 'Checks an AI answer against its source, claim by claim',
    category: 'Agents',
    year: '2026',
    problem: 'An AI answer can read well and still say something its source never did.',
    built: 'A checker that splits an answer into claims and shows the sentence each one was judged against.',
    result: 'A reason for every verdict, with no model and no API key',
    study: {
      problem: [
        'A support bot says you have 60 days to return an item. The policy says 30. Both sentences look fine until you put them side by side.',
      ],
      approach: [
        {
          title: 'Split, then match',
          text: 'The answer is cut into claims. Each claim is compared with the closest sentence in the document.',
        },
        {
          title: 'Watch numbers and “not”',
          text: 'The checker compares numbers and negation as well as words, so 60 days against 30 days is caught.',
        },
        {
          title: 'Verdicts you can argue with',
          text: 'Supported, partly supported, not mentioned or contradicted. Each one shows its reason.',
        },
      ],
      result: ['It is live, and it runs on the Python standard library alone, with 21 tests. Its known mistakes are kept as tests that are expected to fail, so they stay visible.'],
      change: [
        'It cannot see who does what. “We pay for the return” passes even when the customer pays, because the words match. I would let a small language model judge the closest sentences and keep the number check as a guard.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one sentence of an AI answer to its verdict.',
      nodes: [
        { id: 'answer', title: 'AI answer', note: 'as it was written', at: [10, 1] },
        { id: 'claims', title: 'Claims', note: 'one fact each', at: [34, 1] },
        { id: 'closest', title: 'Closest sentence', note: 'in the document', at: [55, 0] },
        { id: 'compare', title: 'Compare', note: 'words, numbers, “not”', at: [87, 0] },
        { id: 'verdict', title: 'Verdict', note: 'with its reason', at: [87, 1] },
        { id: 'source', title: 'Your document', note: 'the only truth here', at: [55, 2] },
      ],
      path: ['answer', 'claims', 'closest', 'compare', 'verdict'],
      side: [['source', 'closest']],
    },
    links: {
      live: 'https://grounded-or-not-ztq7.onrender.com',
      code: 'https://github.com/Rajat6110/grounded-or-not',
    },
    liveNote: sleepy,
    stack: ['Python', 'Standard library only'],
    skills: ['grounding', 'evals', 'text', 'python', 'tests', 'demos'],
    shots: [
      { name: 'grounded', alt: 'A refund policy on the left with one line marked red, and an AI answer on the right that contradicts it', caption: 'The answer says gift cards can be refunded. The policy says they cannot' },
    ],
  },
  {
    slug: 'stub',
    name: 'Stub',
    line: 'Event ticket booking, with every feature tested first',
    category: 'Products',
    year: '2026',
    problem: 'Two people press Book for the last seat in the same second. Only one of them can have it.',
    built: 'A complete booking app with search, tickets, cancellation and an admin side, and every rule on the server.',
    result: '276 tests, covering 99% of the backend',
    study: {
      problem: [
        'Booking looks simple until people do it at the same time. The last seat must not be sold twice, and one booking must not be cancelled twice.',
      ],
      approach: [
        {
          title: 'The test comes first',
          text: 'Each feature began as a failing test. The commit history shows it turn from red to green.',
        },
        {
          title: 'Let the database decide',
          text: 'Seats are taken in a single update that only works if enough are left. If it changes nothing, the booking is refused.',
        },
        {
          title: 'Rules live on the server',
          text: 'The screen hides what you cannot do, and the server refuses it anyway.',
        },
      ],
      result: ['165 backend, 105 frontend and 6 end-to-end tests pass. They cover 99% of the backend and 96% of the frontend.'],
      change: [
        'Login tokens sit in the browser’s local storage. I would move them to a secure cookie.',
        'Every ticket is general admission. A seat map and payments would come next.',
      ],
    },
    diagram: {
      caption: 'The lit path follows one press of the Book button.',
      nodes: [
        { id: 'fan', title: 'Book button', note: 'two people press it', at: [11, 1] },
        { id: 'api', title: 'Server', note: 'checks every rule', at: [37, 1] },
        { id: 'seats', title: 'Seat update', note: 'only if seats are left', at: [57, 0] },
        { id: 'booking', title: 'Booking', note: 'saved once', at: [87, 0] },
        { id: 'ticket', title: 'Ticket', note: 'for one of them', at: [87, 1] },
        { id: 'sorry', title: 'Not enough seats', note: 'for the other one', at: [52, 2] },
      ],
      path: ['fan', 'api', 'seats', 'booking', 'ticket'],
      side: [['api', 'sorry']],
    },
    links: {
      live: 'https://stub-event-booking-bsdm.onrender.com',
      code: 'https://github.com/Rajat6110/event-booking-tdd-system',
      video: 'https://www.loom.com/share/569f6f5c8e514a83b6b512d20e41866c',
    },
    liveNote: sleepy,
    stack: ['Python', 'FastAPI', 'SQLAlchemy', 'React', 'Vite', 'Playwright'],
    skills: ['python', 'sql', 'fastapi', 'docker', 'ci', 'tests', 'react', 'demos'],
    shots: [
      { name: 'stub-discover', alt: 'Home page of Stub with a concert, its date and a Book button', caption: 'Find an event' },
      { name: 'stub-event', alt: 'Event page with the number of tickets and a total that updates', caption: 'Choose the tickets, and the total follows' },
      { name: 'stub-booked', alt: 'The same page after booking, with a confirmation', caption: 'Booked, with the booking number beside the event' },
    ],
  },
  {
    slug: 'meridian',
    name: 'Meridian',
    line: 'A career assistant that is not allowed to make things up',
    category: 'Agents',
    year: '2026',
    note: 'First phase built',
    problem: 'Ask an AI to improve a resume and it will happily add a skill you do not have.',
    built: 'The base of a career agent. It turns a resume into single facts, and each fact keeps its source.',
    result: 'No fact is trusted until you confirm it',
    study: {
      problem: ['An AI that rewrites a resume can add things that are not true. You find out in the interview.'],
      approach: [
        {
          title: 'Facts first',
          text: 'A resume is read into single facts. Each one is marked as read from the file or typed by you, and it stays unconfirmed until you check it.',
        },
        {
          title: 'The right shape or nothing',
          text: 'Every model answer has to match a schema. If it does not, the model gets another try, and then the run fails openly.',
        },
        {
          title: 'It works without AI too',
          text: 'With no model connected, a rule-based reader takes over, and the screen says so.',
        },
      ],
      result: [
        'The first phase works: accounts, resume upload, the fact profile, preferences and an activity log, with 36 tests.',
        'Job matching and resume tailoring are designed but not built. The app says so where they will appear.',
      ],
      change: ['Next is the tailoring step together with its checker, so a sentence with no fact behind it never reaches the page.'],
    },
    diagram: {
      caption: 'The lit path works today. The dashed boxes are designed but not built yet.',
      nodes: [
        { id: 'resume', title: 'Resume', note: 'PDF or Word', at: [10, 1] },
        { id: 'reader', title: 'Reader', note: 'a model or rules', at: [34, 1] },
        { id: 'facts', title: 'Single facts', note: 'each with its source', at: [54, 0] },
        { id: 'review', title: 'Your review', note: 'confirm or correct', at: [87, 0] },
        { id: 'profile', title: 'Your profile', note: 'the only source', at: [87, 1] },
        { id: 'match', title: 'Job matching', note: 'planned', at: [87, 2] },
        { id: 'tailor', title: 'Tailored resume', note: 'planned', at: [56, 2] },
      ],
      path: ['resume', 'reader', 'facts', 'review', 'profile'],
      side: [['profile', 'match'], ['match', 'tailor']],
    },
    links: { code: 'https://github.com/Rajat6110/Meridian-AI' },
    stack: ['Python', 'FastAPI', 'PostgreSQL', 'Next.js'],
    skills: ['agents', 'grounding', 'approval', 'python', 'sql', 'fastapi', 'docker', 'tests', 'react'],
  },
  {
    slug: 'readnext',
    name: 'ReadNext',
    line: 'Suggests the next chapter, the next book, or a first one',
    category: 'Machine learning',
    year: '2026',
    note: 'Case study',
    problem: 'Someone halfway through three books and someone who has never opened one need different suggestions.',
    built: 'Three simple recommenders behind one function that picks the right one for each reader.',
    result: 'Works across 1 million reads by 149,803 readers',
    study: {
      problem: ['The data comes from a reading platform: 9,575 books, 50,000 chapters and 1 million reads. The right suggestion depends on where the reader is.'],
      approach: [
        { title: 'Still reading', text: 'Find the next unread chapter in every book the reader has open.' },
        { title: 'Ready for a new book', text: 'Compare books by author and tags, and suggest the closest ones.' },
        { title: 'Brand new here', text: 'With no history to learn from, suggest what most people read.' },
      ],
      result: ['One function covers all three cases, and the awkward one between them: a reader who has just finished a book.'],
      change: [
        'Learn from readers with similar taste, not only from tags.',
        'Measure it. I would hide the last read of each person and check how often the suggestion was right.',
      ],
    },
    diagram: {
      caption: 'The lit path follows a reader who is in the middle of a book.',
      nodes: [
        { id: 'reader', title: 'A reader', note: 'opens the app', at: [10, 1] },
        { id: 'where', title: 'Where are they?', note: 'reading, done or new', at: [37, 1] },
        { id: 'chapter', title: 'Next chapter', note: 'in each open book', at: [57, 0] },
        { id: 'suggest', title: 'Suggestion', note: 'one short list', at: [88, 1] },
        { id: 'similar', title: 'Similar books', note: 'by author and tags', at: [62, 1] },
        { id: 'popular', title: 'Popular books', note: 'for new readers', at: [57, 2] },
      ],
      path: ['reader', 'where', 'chapter', 'suggest'],
      side: [['where', 'similar'], ['similar', 'suggest'], ['where', 'popular'], ['popular', 'suggest']],
    },
    links: {
      code: 'https://github.com/Rajat6110/ReadNext',
      video: 'https://www.loom.com/share/a92f7a9bd7cb4e8b8f1fba6257079eb5',
    },
    stack: ['Python', 'pandas', 'scikit-learn', 'Jupyter'],
    skills: ['recommend', 'sklearn', 'text', 'python', 'pandas', 'eda'],
  },
  {
    slug: 'skillsense',
    name: 'SkillSense',
    line: 'Sorts resumes into 25 job categories',
    category: 'Machine learning',
    year: '2025',
    problem: 'Someone has to sort every resume by job type before anyone reads it.',
    built: 'A text classifier with a small app: paste a resume, get a job category.',
    result: '25 job categories from plain text',
    study: {
      problem: ['Resumes arrive as free text, each in its own words. Before anyone reads one, it has to land in the right pile.'],
      approach: [
        { title: 'Words into numbers', text: 'The text is cleaned and turned into 5,000 word weights with TF-IDF.' },
        { title: 'A simple model', text: 'Logistic regression learns which words belong to which of the 25 job categories.' },
        { title: 'Something to click', text: 'A Streamlit app takes a pasted resume and shows the category.' },
      ],
      result: ['It scored 99.5% on the test set. That is too good to be true: only 166 of the 962 resumes in the dataset are unique, so copies sit in both training and test.'],
      change: ['Remove the copies, split again and report that score instead.'],
    },
    diagram: {
      caption: 'The lit path follows one resume from pasted text to a job category.',
      nodes: [
        { id: 'text', title: 'Resume text', note: 'pasted in', at: [10, 1] },
        { id: 'clean', title: 'Clean-up', note: 'links and signs out', at: [36, 1] },
        { id: 'weights', title: 'Word weights', note: '5,000 words, TF-IDF', at: [56, 0] },
        { id: 'model', title: 'Classifier', note: 'logistic regression', at: [87, 0] },
        { id: 'category', title: 'Job category', note: 'one of 25', at: [87, 1] },
      ],
      path: ['text', 'clean', 'weights', 'model', 'category'],
      side: [],
    },
    links: { code: 'https://github.com/Rajat6110/SkillSense-AI' },
    stack: ['Python', 'scikit-learn', 'Streamlit'],
    skills: ['text', 'sklearn', 'python', 'pandas', 'streamlit'],
  },
  {
    slug: 'spotify-dashboard',
    name: 'Spotify Listening Dashboard',
    line: 'Turns a Spotify data export into something you can read',
    category: 'Analytics',
    year: '2025',
    problem: 'Spotify will send you all your listening data. It arrives as raw files that nobody can read.',
    built: 'An interactive Power BI dashboard with clean data, key figures and trends.',
    result: '16,000 plays and 565 hours in one view',
    study: {
      problem: ['Anyone can ask Spotify for their listening history. What comes back is a set of raw files with one row for every play.'],
      approach: [
        { title: 'Clean it first', text: 'The export is cleaned and shaped, so each play has a song, an artist and a time.' },
        { title: 'A few figures that matter', text: 'Key figures and trends show what was played, when and how much.' },
      ],
      result: ['More than 2,800 songs, 565 hours and 16,000 plays in one interactive dashboard.'],
      change: [],
    },
    diagram: {
      caption: 'The lit path follows one play from the raw export to the dashboard.',
      nodes: [
        { id: 'export', title: 'Spotify export', note: 'raw files', at: [11, 1] },
        { id: 'clean', title: 'Clean-up', note: 'one row per play', at: [38, 1] },
        { id: 'model', title: 'Data model', note: 'songs, artists, time', at: [57, 0] },
        { id: 'figures', title: 'Key figures', note: 'hours, plays, songs', at: [87, 0] },
        { id: 'view', title: 'Dashboard', note: 'in Power BI', at: [87, 1] },
      ],
      path: ['export', 'clean', 'model', 'figures', 'view'],
      side: [],
    },
    links: {},
    stack: ['Power BI', 'Data cleaning'],
    skills: ['powerbi', 'kpi'],
  },
]
