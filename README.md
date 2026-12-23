# ai-academy-starter

A worked example of an AI learning academy for Northline, a fictional telecoms company with 2,000 staff. It shows how pathways, a lesson, an assessment, a prompt library, workshop guides and measurement can fit together.

**This is a worked example built with AI assistance on synthetic data. It is not a programme I ran.** Northline, its staff, its rules and its results are invented.

[Open the live site](https://fzinoo1.github.io/ai-academy-starter/)

![The home page. Three striped wires, one for each role, run through boxes labelled beginner, working and confident.](docs/screenshot.png)

## What is in it

| Part | What it does | Content |
|---|---|---|
| [Pathways](https://fzinoo1.github.io/ai-academy-starter/pathways.html) | Three roles, three levels each, with outcomes, activities, time and a check on the job | `pathways.json` |
| [Module](https://fzinoo1.github.io/ai-academy-starter/module.html) | 15 minutes on using Microsoft Copilot safely and well, with three exercises | `module.json` |
| [Assessment](https://fzinoo1.github.io/ai-academy-starter/assessment.html) | 12 questions that give a level, explain every answer and recommend a pathway | `assessment.json` |
| [Prompt library](https://fzinoo1.github.io/ai-academy-starter/prompts.html) | 24 prompts with when to use them, what to check and what to leave out | `prompts.json` |
| [Facilitator guide](https://fzinoo1.github.io/ai-academy-starter/facilitator.html) | A 90-minute workshop for 12 to 15 people | `facilitator.md` |
| [Champions guide](https://fzinoo1.github.io/ai-academy-starter/champions.html) | One printed page for colleagues who help their team | `champions.md` |
| [Measurement](https://fzinoo1.github.io/ai-academy-starter/measurement.html) | A measurement plan and a dashboard on synthetic data | `measurement.md`, `synthetic-data.json` |

The acceptance criteria are in [SPEC.md](SPEC.md).

## Run it

You need Node.js 22 or later.

```sh
npm ci
npm start
```

Then open http://localhost:8080. The site has no build step, but it needs a server because pages load their content from separate files.

## Test it

```sh
npm run lint
npm test
npx playwright install chromium
npm run test:browser
```

- `npm test` checks scoring, search, dashboard calculations, content and contrast.
- `npm run test:browser` opens every page at phone and desktop size, runs automated accessibility checks and completes the module by keyboard.

GitHub Actions runs all of these on every push, and publishes the site only if they pass.

## Change it

- Content is in `site/content`. Tests fail if a field is missing or times do not add up.
- Scoring is in `site/js/scoring.js`, and dashboard calculations are in `site/js/metrics.js`. Neither touches the page.
- `npm run data` makes the synthetic data again from a fixed seed. The assumptions are at the top of `scripts/generate-data.js`.

## Sources

Copilot facts come from Microsoft Learn and Microsoft Support pages read on 23 December 2026. They are listed with their dates on the [Sources and limits](https://fzinoo1.github.io/ai-academy-starter/sources.html) page and in `site/content/sources.json`.

## Limits

- No learner has used it. The assessment questions and level boundaries have not been tested with real people.
- The dashboard shows what results could look like. It is not evidence that training like this works.
- Copilot answers in the module were written for the lesson. They are not recorded output.
- Accessibility checks are automated, with keyboard tests in Chromium. It has not been tested with a screen reader, on a physical phone or by disabled people.
- The facilitator guide includes a practice pack. Other practice materials named in the pathways, such as the practice workbook and marked case notes, are described but not included.
- Nothing is saved. There are no accounts, and there is no link to a learning system or to Copilot.
- Northline's rules are examples. An organisation would need its own, agreed with its data protection, security and HR teams.
- Microsoft changes Copilot often, so check the sources before relying on them.

## Licence

Code and content are under the [MIT licence](LICENSE). The typeface, Atkinson Hyperlegible Next, is under the [SIL Open Font License](site/fonts/OFL.txt).
