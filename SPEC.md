# Spec: ai-academy-starter

A worked example of an AI learning academy for Northline, a fictional telecoms company with 2,000 staff. It is a static website with content kept apart from code. All people, results and policies in it are invented.

## Who it is for

- Learners: customer service advisers, finance analysts and people managers.
- People who run learning: facilitators, champions and whoever reports on progress.

## Acceptance criteria

### Pathways
- P1. There are three roles, each with beginner, working and confident levels.
- P2. Each level lists outcomes, activities, time needed and a check done on the job, including who checks and what evidence they use.
- P3. The time shown for a level equals the sum of its activities.

### Module: Using Microsoft Copilot safely and well
- M1. Section times add up to 15 minutes.
- M2. A weak prompt is improved one step at a time, and the added words are marked at each step.
- M3. The learner picks out mistakes in a Copilot answer by comparing it with a source, then sees an explanation for every sentence.
- M4. The learner decides what to paste and what to leave out of a case note, then sees a reason for every item.
- M5. Every Copilot fact names a source listed on the Sources page.

### Skills assessment
- A1. There are 12 questions, three for each of four skills, with one best answer each.
- A2. The result gives a level, explains every answer and recommends a pathway for the learner's role.
- A3. Scoring lives in `site/js/scoring.js`, does not touch the page, and is tested at each level boundary.
- A4. A learner who scores high but is weak on data safety is not placed at confident level.

### Prompt library
- L1. There are 24 prompts, eight for each role.
- L2. Each has when to use it, what to check and what not to include.
- L3. Prompts can be searched by word and filtered by role, and the number of results is announced to screen readers.

### Guides
- G1. The facilitator guide covers a 90-minute workshop for 12 to 15 people, and its timetable adds up to 90 minutes. It includes the practice pack the workshop needs, with answers.
- G2. The champions guide prints on one side of A4.

### Measurement
- D1. The plan says what is measured, how, how often and what the measure cannot show.
- D2. The dashboard shows completion, weekly active use, skill level before and after, and time saved with the method.
- D3. The dashboard and every chart on it are labelled as synthetic data.
- D4. Figures are calculated from the data file by tested code, not typed in by hand.
- D5. Every chart has a table with the same figures.

### Quality
- Q1. Plain HTML, CSS and JavaScript, with no framework and no third-party requests at run time.
- Q2. Content is JSON or Markdown in `site/content`, and tests fail if it is incomplete.
- Q3. Every page works at 360 px wide without sideways scrolling.
- Q4. Every task can be done by keyboard, with a visible focus marker.
- Q5. Text and controls meet WCAG 2.2 AA contrast. Automated accessibility checks report no violations.
- Q6. Animation is off when the visitor asks for reduced motion.
- Q7. British English, no em dashes and no marketing language. Tests check for common slips.
- Q8. CI runs lint and tests on every push. The site is only published if they pass.

## Out of scope

Accounts, saved progress, a learning management system connection, real usage data and a live link to Copilot.

## Design

The look comes from telephone cable. Engineers tell wires apart by a standard colour code, and the first three pairs are white with blue, orange and green. Each role takes one of those pairs. The pathways are drawn as wires running through terminals, one terminal for each level. Everything else stays plain: slate ink, cool grey ground, one typeface chosen for legibility (Atkinson Hyperlegible Next) and yellow for focus and the current step. Colour never carries meaning without a text label.
