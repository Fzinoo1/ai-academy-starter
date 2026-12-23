// Makes the synthetic data behind the dashboard. The seed is fixed, so the
// same file comes out every time. Run with: npm run data
import { writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const SEED = 20260914;
const WEEKS = 12;
const LEVELS = ['beginner', 'working', 'confident'];

// Every number here was chosen for the example. None comes from a real programme.
const ROLES = {
  adviser: { people: 160, finish: [0.74, 0.58, 0.3], start: 0.62, settle: 0.52, before: [0.66, 0.3], improve: 0.6, retake: 0.78 },
  analyst: { people: 60, finish: [0.85, 0.7, 0.42], start: 0.7, settle: 0.66, before: [0.5, 0.42], improve: 0.62, retake: 0.85 },
  manager: { people: 80, finish: [0.62, 0.48, 0.25], start: 0.55, settle: 0.38, before: [0.6, 0.34], improve: 0.48, retake: 0.65 }
};
const TASKS = [
  { role: 'adviser', task: 'Write up a customer contact', without: 9, ratio: 0.68 },
  { role: 'adviser', task: 'Reword a complaint reply', without: 16, ratio: 0.72 },
  { role: 'analyst', task: 'Draft variance commentary', without: 42, ratio: 0.74 },
  { role: 'analyst', task: 'Match two transaction lists', without: 30, ratio: 1.2 },
  { role: 'manager', task: 'Turn meeting notes into actions', without: 18, ratio: 0.6 },
  { role: 'manager', task: 'Prepare feedback for a one-to-one', without: 25, ratio: 0.96 }
];
const VOLUNTEERS = 12;

function mulberry32(seed) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function generate() {
  const random = mulberry32(SEED);
  const spread = (size) => 1 + (random() + random() - 1) * size;
  const people = [];

  for (const [role, r] of Object.entries(ROLES)) {
    for (let i = 0; i < r.people; i += 1) {
      let completed = 0;
      while (completed < 3 && random() < r.finish[completed]) completed += 1;

      // People who complete more tend to use it more. Use rises, then settles.
      const keen = 0.75 + completed * 0.17;
      let weeks = '';
      for (let w = 0; w < WEEKS; w += 1) {
        const base = w < 4 ? r.start + w * 0.05 : r.settle + (r.start + 0.15 - r.settle) * Math.exp(-(w - 3) / 3);
        weeks += random() < Math.min(0.97, base * keen) ? '1' : '0';
      }

      const roll = random();
      const start = roll < r.before[0] ? 0 : roll < r.before[0] + r.before[1] ? 1 : 2;
      const change = random() < r.improve * (0.55 + completed * 0.28) ? 1 : random() < 0.04 ? -1 : 0;
      const end = Math.max(0, Math.min(2, start + change));
      people.push({ role, completed, before: LEVELS[start], after: random() < r.retake ? LEVELS[end] : null, weeks });
    }
  }

  const trials = [];
  for (const t of TASKS) {
    for (let i = 0; i < VOLUNTEERS; i += 1) {
      const without = Math.max(2, Math.round(t.without * spread(0.35)));
      trials.push({ role: t.role, task: t.task, without, with: Math.max(2, Math.round(without * t.ratio * spread(0.3))) });
    }
  }

  return {
    synthetic: true,
    notice: 'Synthetic data. Made by scripts/generate-data.js for a fictional company. It does not describe real people or results.',
    seed: SEED,
    people,
    trials
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const data = generate();
  const rows = (list) => list.map((r) => `    ${JSON.stringify(r)}`).join(',\n');
  const { people, trials, ...head } = data;
  const text = `${JSON.stringify(head, null, 2).slice(0, -2)},\n  "people": [\n${rows(people)}\n  ],\n  "trials": [\n${rows(trials)}\n  ]\n}\n`;
  await writeFile(new URL('../site/content/synthetic-data.json', import.meta.url), text);
  console.log(`Wrote ${people.length} people and ${trials.length} trial results`);
}
