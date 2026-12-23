import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { levelFor, scoreAssessment, unanswered, recommendPathway } from '../site/js/scoring.js';

const { questions, skills } = JSON.parse(await readFile(new URL('../site/content/assessment.json', import.meta.url)));

/** Answers every question, getting only the listed ones wrong. */
function answersWithWrong(wrongIds) {
  return Object.fromEntries(questions.map((q) => [q.id, wrongIds.includes(q.id) ? (q.answer + 1) % q.options.length : q.answer]));
}
const idsFor = (skill) => questions.filter((q) => q.skill === skill).map((q) => q.id);

test('level boundaries are 0 to 5, 6 to 9 and 10 to 12', () => {
  assert.equal(levelFor(0, 3), 'beginner');
  assert.equal(levelFor(5, 3), 'beginner');
  assert.equal(levelFor(6, 3), 'working');
  assert.equal(levelFor(9, 3), 'working');
  assert.equal(levelFor(10, 3), 'confident');
  assert.equal(levelFor(12, 3), 'confident');
});

test('a high score with weak data safety is held at working', () => {
  assert.equal(levelFor(10, 1), 'working');
  assert.equal(levelFor(10, 2), 'confident');
  const result = scoreAssessment(questions, answersWithWrong(idsFor('safety').slice(0, 2)));
  assert.equal(result.score, 10);
  assert.equal(result.level, 'working');
  assert.equal(result.heldBack, true);
});

test('weak data safety does not lift or flag a lower score', () => {
  const result = scoreAssessment(questions, answersWithWrong([...idsFor('safety'), ...idsFor('prompting'), 'q3']));
  assert.equal(result.score, 5);
  assert.equal(result.level, 'beginner');
  assert.equal(result.heldBack, false);
});

test('all correct gives 12, three for each skill', () => {
  const result = scoreAssessment(questions, answersWithWrong([]));
  assert.equal(result.score, 12);
  assert.deepEqual(result.bySkill, {
    safety: { correct: 3, total: 3 }, prompting: { correct: 3, total: 3 },
    checking: { correct: 3, total: 3 }, judgement: { correct: 3, total: 3 }
  });
});

test('each answer comes back marked', () => {
  const result = scoreAssessment(questions, answersWithWrong(['q4']));
  assert.equal(result.marks.length, 12);
  assert.deepEqual(result.marks.filter((m) => !m.correct).map((m) => m.id), ['q4']);
});

test('option 0 counts as an answer', () => {
  assert.deepEqual(unanswered(questions, Object.fromEntries(questions.map((q) => [q.id, 0]))), []);
});

test('unanswered questions are listed and stop scoring', () => {
  const answers = answersWithWrong([]);
  delete answers.q7;
  assert.deepEqual(unanswered(questions, answers), ['q7']);
  assert.throws(() => scoreAssessment(questions, answers), /q7/);
});

test('an answer that is not an option is refused', () => {
  assert.throws(() => scoreAssessment(questions, { ...answersWithWrong([]), q2: 9 }), RangeError);
});

test('the recommendation names the role, level and weakest skill', () => {
  const result = scoreAssessment(questions, answersWithWrong(idsFor('checking')));
  assert.deepEqual(recommendPathway('analyst', result), { role: 'analyst', level: 'working', focus: 'checking', href: 'pathways.html#analyst-working' });
});

test('data safety comes first when skills tie', () => {
  const wrong = Object.keys(skills).map((s) => idsFor(s)[0]);
  assert.equal(recommendPathway('adviser', scoreAssessment(questions, answersWithWrong(wrong))).focus, 'safety');
});

test('there is no focus skill when everything is correct', () => {
  assert.equal(recommendPathway('manager', scoreAssessment(questions, answersWithWrong([]))).focus, null);
});
