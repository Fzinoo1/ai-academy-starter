import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const read = (path) => readFile(new URL(path, root), 'utf8');
const json = async (name) => JSON.parse(await read(`site/content/${name}.json`));
const [pathways, module_, assessment, library, sources] = await Promise.all(['pathways', 'module', 'assessment', 'prompts', 'sources'].map(json));

const sum = (list) => list.reduce((a, b) => a + b, 0);
const filled = (value, where) => assert.ok(typeof value === 'string' && value.trim().length > 2, `${where} is empty`);
const filledList = (list, where, min = 1) => {
  assert.ok(Array.isArray(list) && list.length >= min, `${where} needs at least ${min}`);
  list.forEach((v, i) => filled(v, `${where}[${i}]`));
};

test('pathways: three roles with three complete levels each', () => {
  assert.deepEqual(pathways.roles.map((r) => r.id), ['adviser', 'analyst', 'manager']);
  for (const role of pathways.roles) {
    ['name', 'plural', 'wire', 'summary'].forEach((k) => filled(role[k], `${role.id}.${k}`));
    assert.deepEqual(role.levels.map((l) => l.id), ['beginner', 'working', 'confident']);
    for (const level of role.levels) {
      const where = `${role.id}.${level.id}`;
      filledList(level.outcomes, `${where}.outcomes`, 3);
      assert.ok(level.activities.length >= 2, where);
      level.activities.forEach((a) => filled(a.title, where));
      ['task', 'who', 'evidence'].forEach((k) => filled(level.check[k], `${where}.check.${k}`));
    }
  }
});

test('pathways: level time equals the sum of its activities', () => {
  for (const role of pathways.roles) for (const level of role.levels) {
    assert.equal(level.minutes, sum(level.activities.map((a) => a.minutes)), `${role.id}.${level.id}`);
  }
});

test('module: section times add up to 15 minutes', () => {
  assert.equal(module_.minutes, 15);
  assert.equal(sum(module_.sections.map((s) => s.minutes)), 15);
});

test('module: has lessons, a prompt to improve, mistakes to find and data to sort', () => {
  const types = module_.sections.map((s) => s.type);
  for (const type of ['lesson', 'prompt', 'spot', 'sort']) assert.ok(types.includes(type), type);
});

test('module: each prompt step keeps the previous words and marks what is new', () => {
  const { steps } = module_.sections.find((s) => s.type === 'prompt');
  const text = (step) => step.parts.map((p) => p.text).join(' ');
  assert.ok(!steps[0].parts.some((p) => p.added));
  steps.slice(1).forEach((step, i) => {
    assert.equal(step.parts.filter((p) => p.added).length, 1, step.label);
    if (i > 0) assert.equal(step.parts[0].text, text(steps[i]), step.label);
  });
  steps.forEach((s) => { filled(s.answer, s.label); filled(s.lesson, s.label); });
});

test('module: the message in the last step keeps to the length it was asked for', () => {
  const { steps } = module_.sections.find((s) => s.type === 'prompt');
  assert.ok(steps.at(-1).answer.split(/\s+/).length < 40);
});

test('module: exercises have right and wrong items, all explained', () => {
  const spot = module_.sections.find((s) => s.type === 'spot').sentences;
  const sort = module_.sections.find((s) => s.type === 'sort').items;
  for (const [list, key] of [[spot, 'wrong'], [sort, 'paste']]) {
    assert.ok(list.some((i) => i[key]) && list.some((i) => !i[key]));
    list.forEach((i) => filled(i.why, i.text));
  }
});

test('sources: every reference in the module is listed, with an https Microsoft address', () => {
  const ids = new Set(sources.sources.map((s) => s.id));
  const used = module_.sections.flatMap((s) => [s.source, ...(s.blocks ?? []).map((b) => b.source)]).filter(Boolean);
  assert.ok(used.length >= 5);
  used.forEach((id) => assert.ok(ids.has(id), id));
  for (const s of sources.sources) {
    assert.match(s.url, /^https:\/\/(learn|support)\.microsoft\.com\//);
    filled(s.usedFor, s.id);
  }
});

test('assessment: 12 questions, three for each of four skills', () => {
  assert.equal(assessment.questions.length, 12);
  assert.equal(Object.keys(assessment.skills).length, 4);
  for (const skill of Object.keys(assessment.skills)) assert.equal(assessment.questions.filter((q) => q.skill === skill).length, 3, skill);
});

test('assessment: four different options, one valid answer and an explanation', () => {
  for (const q of assessment.questions) {
    filledList(q.options, q.id, 4);
    assert.equal(new Set(q.options).size, 4, q.id);
    assert.ok(Number.isInteger(q.answer) && q.answer >= 0 && q.answer < 4, q.id);
    filled(q.why, q.id);
  }
});

test('assessment: position and length do not give the answer away', () => {
  for (let i = 0; i < 4; i += 1) assert.equal(assessment.questions.filter((q) => q.answer === i).length, 3);
  const longest = assessment.questions.filter((q) => q.options.every((o) => o.length <= q.options[q.answer].length));
  assert.ok(longest.length <= 4, `Longest option is correct in ${longest.map((q) => q.id)}`);
});

test('prompt library: 24 complete prompts, eight for each role', () => {
  assert.equal(library.prompts.length, 24);
  assert.equal(new Set(library.prompts.map((p) => p.id)).size, 24);
  for (const role of pathways.roles) assert.equal(library.prompts.filter((p) => p.role === role.id).length, 8, role.id);
  for (const p of library.prompts) {
    ['title', 'task', 'prompt', 'when'].forEach((k) => filled(p[k], `${p.id}.${k}`));
    filledList(p.check, `${p.id}.check`, 2);
    filledList(p.leaveOut, `${p.id}.leaveOut`, 2);
  }
});

test('facilitator guide: timetable runs for 90 minutes with no gaps', async () => {
  const rows = [...(await read('site/content/facilitator.md')).matchAll(/^\| (\d):(\d\d) \| (\d+) \| (.+?) \|/gm)];
  assert.ok(rows.length >= 5);
  let clock = 0;
  for (const [, h, m, minutes] of rows) {
    assert.equal(Number(h) * 60 + Number(m), clock);
    clock += Number(minutes);
  }
  assert.equal(clock, 90);
});

test('facilitator guide: section headings match the timetable', async () => {
  const guide = await read('site/content/facilitator.md');
  const rows = [...guide.matchAll(/^\| \d:\d\d \| (\d+) \| (.+?) \|/gm)];
  for (const [, minutes, name] of rows) assert.ok(guide.includes(`### ${name} (${minutes} minutes)`), name);
  assert.match(guide, /12 to 15 people/);
});

test('champions guide is short enough for one page', async () => {
  assert.ok((await read('site/content/champions.md')).split(/\s+/).length < 420);
});

const pages = (await readdir(new URL('site/', root))).filter((f) => f.endsWith('.html'));
const written = [
  'README.md', 'SPEC.md',
  ...(await readdir(new URL('site/content/', root))).filter((f) => f !== 'synthetic-data.json').map((f) => `site/content/${f}`),
  ...(await readdir(new URL('site/js/', root))).map((f) => `site/js/${f}`),
  ...pages.map((f) => `site/${f}`)
];
const texts = await Promise.all(written.map(async (path) => [path, await read(path)]));

test('writing: no em dashes', () => {
  for (const [path, text] of texts) assert.ok(!/\u2014|&mdash;/.test(text), path);
});

test('writing: no common American spellings', () => {
  const american = /\b(\w+iz(?:e|es|ed|ing|ation)|behavior|favorite|labeled|canceled|program(?:s)?|customiz\w+|analyz\w+|judgment|center|catalog)\b/gi;
  const allowed = /^(size|sizes|sized|sizing|resize|prize|seized?)$/i;
  for (const [path, text] of texts) {
    if (!/\.(md|json)$/.test(path)) continue;
    const found = [...text.matchAll(american)].map((m) => m[0]).filter((w) => !allowed.test(w));
    assert.deepEqual(found, [], path);
  }
});

test('writing: no marketing words', () => {
  const words = /\b(unlock|unleash|empower\w*|supercharge\w*|seamless\w*|game.chang\w+|cutting.edge|revolution\w*|transformative|leverag\w+|elevate|effortless\w*|best.in.class|world.class|next.level|delve|robust)\b/gi;
  for (const [path, text] of texts) assert.deepEqual([...text.matchAll(words)].map((m) => m[0]), [], path);
});
