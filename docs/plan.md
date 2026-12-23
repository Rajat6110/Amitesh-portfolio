# Plan

Approved. The site is built in the six steps of the brief, and work stops for a review after steps 1, 3 and 5.

| Step | What | State |
|---|---|---|
| 1 | Plan and content check | Done, approved |
| 2 | Content files, layout, header, switch, every section, without animation | Done |
| 3 | Every screen size, keyboard and screen reader support | Done, waiting for review |
| 4 | The mountain as a live 3D scene, with the still pictures as the fallback | Next |
| 5 | Intro, trail, scroll scenes and the switch from night to day | After 4 |
| 6 | Speed, titles and social images, sitemap, last tests, README | After 5 |

What changed since the plan was approved:

- The `reference/` folder never arrived, so the mountain was rebuilt from the approved images (`three/terrain`, `scripts/terrain`).
- The filter "Deployed with customers" from the design became "Live now", because no project listed here runs at a paying customer.
- Skills and Certifications are two sections, as in the approved header.

## 1. What the site has to do

A hiring manager or founder should understand Amitesh in 60 seconds: six roles he can work as, proof in
real projects, and an easy way to get in touch. One 3D mountain runs through everything: before dawn for
Professional, daylight for Personal.

## 2. The first screen

Six roles, equal weight: AI Engineer, AI/ML Engineer, ML Engineer, Data Scientist, Forward Deployed
Engineer, Data Analyst.

| Time | What happens |
|---|---|
| 0.0s | A few data points blink on. Skip button is there from the first frame |
| 1.5s | Thousands stream in and settle into a wireframe mountain |
| 3.0s | One bright point runs down the surface. The trail it leaves passes six camps, and each camp lights up with a role |
| 5.0s | The sun rises, rock fills in, "Amitesh Soni" appears above the six roles |
| 6.0s | The six role labels travel down and become the "Show my work as" buttons on the home screen. No cut |

- No role is preselected, so all six read as equal. (`design/02` shows AI Engineer selected and has five buttons.)
- Returning visitors and reduced motion go straight to the home screen, with all six roles visible.
- Choosing a role reorders projects and skills, changes the summary line and updates the URL: `/?role=fde`.

## 3. Page order, Professional

Home, About, Projects, **My learnings**, Experience, Skills and certifications, Contact.

### Projects

Featured by default. The three featured change with the chosen role.

| Project | What it is | Number we can show | Source |
|---|---|---|---|
| Talent Market Scout | LangGraph agent that turns a hiring request into a market brief. The LLM judges, Python does the numbers | 81 tests; every figure traces to a posting | README, live app, video |
| Aftermath | Shows which files a code change can break before it ships | 97.3% of failing test files were predicted (73 of 75, held-out run on its own backend) | ROADMAP, live app |
| UrbanFlow | Traffic speed forecasts for 207 Los Angeles sensors, with SHAP explanations | 28% lower error than the persistence baseline 60 minutes ahead; better at 202 of 207 sensors | README |

The rest, in the filterable list:

| Project | Number we can show | Note |
|---|---|---|
| OneHealth Sentinel | None. Its benchmark is synthetic | Say "decision support, simulated data" |
| PhishSafe AI | 96% accuracy (resume) | The repo does not record this result |
| Wafer / Sensor Fault Detection | 92% accuracy (resume) | No public repo found, so no code link yet |
| TravelMind | 33 destinations | Live app |
| Tatkal Saathi | None | User always logs in, solves CAPTCHA and pays |
| Customer support agent | Unsafe auto-replies 2 of 8, down from 4 of 8, on human-checked rows | Do not quote 85.5% alone: accuracy on human-checked rows is 55% |
| Kestrel warranty triage | 16 of 22 frauds caught within a 40-claim limit | Label it as a case-study submission, not client work |
| Grounded or Not | 21 tests, no dependencies | Live app |
| Stub, event booking | 276 tests (165 + 105 + 6) | Live app, video |
| Meridian, ReadNext, SkillSense AI | None | |
| Spotify dashboard | 2.8K+ songs, 565+ hours, 16K plays (resume) | Needs a screenshot or link |

NotThereYet (travel diary) and AfterTheBook (reading journal) are linked from Personal, next to treks and books.

Left out: empty repos (`new`, `earthquake-prediction`), the `xgboost` fork, `Green-vison-project` (a zip of a course
template), `Amitesh-PowerBI-Dashboards` (README only), `apna-llm`, `Nurturer-Demo` (a shop prototype with no
recommender in it), and the private repos `redline` and `tdd1`, which were not opened.

### My learnings

A 3D core sample cut from the same mountain. Each repo is a layer, from the ground up. Scrolling
separates the layers; selecting one shows its topics and links to the code.

| Layer | Repo | Notebooks | Lines of code |
|---|---|---|---|
| 5 | Machine-Learning-100-days | 9 | 534 |
| 4 | ML-Amitesh | 38 | 2,432 |
| 3 | Statistical-Learning- | 6 | 208 |
| 2 | PYTHON-LIB (NumPy, Pandas) | 8 | 873 |
| 1 | Python-amitesh | 21 | 2,588 |
| | **Total** | **82** | **6,635** |

Counted from the repos: checkpoints and empty notebooks removed, and 13 notebooks that appear twice counted once.

Proposed line: "Every line here is typed by hand, without AI. The products above are built with AI tools; this is
the ground they stand on."

## 4. Page order, Personal

Home, Books and writing, Treks and hobbies. Built in full so the design can be judged, with sample entries
marked `sample: true` in `/content`. A section that still holds only samples is hidden from the public build.

## 5. File structure

```
app/            layout, / , /personal, /projects/[slug], not-found, sitemap, social images
components/     header, switch, ui, sections/professional, sections/personal, diagrams
three/          canvas, terrain (height function, points, wireframe, solid), trail, core sample, camera
motion/         shared easings, scroll scenes, intro timeline
content/        profile, roles, projects, learnings, experience, skills, certifications,
                books, articles, treks, hobbies (all typed)
lib/            role ordering, seen-intro flag, WebGL check
public/         resume, fonts, still images for no-WebGL
tests/          content checks, role ordering, switch, keyboard, 375 px
```

The site is a static build, so it can replace the current one at the address already printed on the resume.

## 6. Risks

1. **The mountain.** `reference/terrain.js` was not attached. Without it the height function has to be rebuilt by
   matching the skyline in the approved images: close, but not the identical mountain.
2. **Speed against spectacle.** 90+ on mobile Lighthouse with a live 3D scene is tight. Text renders first, 3D loads
   after, phones get a lighter mesh.
3. **Smoothness.** This container has no graphics card, so frame rate has to be checked on real devices.
4. **Sleeping demos.** Four live demos are on a free plan and can take about a minute to wake. Buttons will say so.
5. **Scroll.** Pinned scenes use sticky positioning, so the visitor always controls scrolling.

## 7. Missing or conflicting

| Item | Needed for |
|---|---|
| `reference/` folder: `terrain.js`, `professional.html`, `personal.html`, `fonts/` | The exact mountain and colors. Archivo itself is open source and available |
| Photo of Amitesh | About |
| CGPA: resume says 8/10, current site says 8.56/10 | Experience |
| Certificate links, for 4 certificates | "Verify" links |
| Sensor / Wafer Fault repo or demo link | Projects |
| What he is working on now (PixelKriti ended Nov 2026 on the resume) | About |
| Books, articles, treks, hobbies | Personal, to be added later |
