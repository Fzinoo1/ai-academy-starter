import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { completion, weeklyActive, skillShift, timeTrials, median } from '../site/js/metrics.js';
import { generate } from '../scripts/generate-data.js';

const data = JSON.parse(await readFile(new URL('../site/content/synthetic-data.json', import.meta.url)));
const sample = [
  { role: 'adviser', completed: 2, before: 'beginner', after: 'working', weeks: '110' },
  { role: 'adviser', completed: 0, before: 'working', after: null, weeks: '010' },
  { role: 'manager', completed: 3, before: 'working', after: 'confident', weeks: '111' }
];

test('median handles odd, even and empty lists', () => {
  assert.equal(median([3, 1, 2]), 2);
  assert.equal(median([4, 1, 2, 3]), 2.5);
  assert.equal(median([]), null);
});
test('completion counts everyone who reached each level, out of all enrolled', () => {
  assert.deepEqual(completion(sample, 'adviser'), { enrolled: 2, levels: { beginner: { n: 1, share: 0.5 }, working: { n: 1, share: 0.5 }, confident: { n: 0, share: 0 } } });
  assert.equal(completion(sample, 'all').enrolled, 3);
});
test('weekly active is a share of everyone enrolled', () => {
  assert.deepEqual(weeklyActive(sample, 'adviser').map((w) => [w.week, w.n, w.share]), [[1, 1, 0.5], [2, 2, 1], [3, 0, 0]]);
});
test('skill shift uses only people assessed twice', () => {
  const shift = skillShift(sample, 'adviser');
  assert.equal(shift.assessedTwice, 1);
  assert.equal(shift.enrolled, 2);
  assert.deepEqual(shift.before, { beginner: 1, working: 0, confident: 0 });
  assert.deepEqual(shift.after, { beginner: 0, working: 1, confident: 0 });
});
test('time trials report the median for each task', () => {
  const rows = [{ role: 'analyst', task: 'T', without: 10, with: 12 }, { role: 'analyst', task: 'T', without: 20, with: 14 }, { role: 'analyst', task: 'T', without: 30, with: 16 }];
  assert.deepEqual(timeTrials(rows, 'analyst'), [{ role: 'analyst', task: 'T', volunteers: 3, without: 20, with: 14, saved: 6, slower: 1 }]);
});
test('the data file is what the generator makes', () => {
  assert.deepEqual(generate(), data);
});
test('the data file is labelled synthetic and has the planned shape', () => {
  assert.equal(data.synthetic, true);
  assert.match(data.notice, /synthetic/i);
  assert.equal(data.people.length, 300);
  assert.ok(data.people.every((p) => p.weeks.length === 12 && /^[01]+$/.test(p.weeks) && p.completed >= 0 && p.completed <= 3));
});
test('the data includes a task that Copilot makes slower', () => {
  assert.ok(timeTrials(data.trials, 'all').some((t) => t.saved < 0));
});
test('every reported group has at least ten people', () => {
  for (const role of ['adviser', 'analyst', 'manager']) assert.ok(skillShift(data.people, role).assessedTwice >= 10);
  assert.ok(timeTrials(data.trials, 'all').every((t) => t.volunteers >= 10));
});
