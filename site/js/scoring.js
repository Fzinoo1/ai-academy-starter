// Scoring for the skills assessment. No page code here, so it can be tested alone.

export const LEVELS = ['beginner', 'working', 'confident'];
const WORKING_FROM = 6;
const CONFIDENT_FROM = 10;
const SAFETY_NEEDED = 2;

// Order used to choose a focus when skills tie. Data safety comes first.
const FOCUS_ORDER = ['safety', 'checking', 'judgement', 'prompting'];

/** Level for a score out of 12, given how many of the three data safety questions were right. */
export function levelFor(score, safetyCorrect) {
  if (score < WORKING_FROM) return 'beginner';
  if (score < CONFIDENT_FROM || safetyCorrect < SAFETY_NEEDED) return 'working';
  return 'confident';
}

/** Ids of questions with no answer yet. `answers` maps question id to option index. */
export function unanswered(questions, answers) {
  return questions.filter((q) => answers[q.id] === undefined).map((q) => q.id);
}

export function scoreAssessment(questions, answers) {
  const missing = unanswered(questions, answers);
  if (missing.length) throw new Error(`Not answered: ${missing.join(', ')}`);

  const bySkill = {};
  const marks = questions.map((q) => {
    const chosen = answers[q.id];
    if (!Number.isInteger(chosen) || chosen < 0 || chosen >= q.options.length) {
      throw new RangeError(`${q.id} has no option ${chosen}`);
    }
    const correct = chosen === q.answer;
    bySkill[q.skill] ??= { correct: 0, total: 0 };
    bySkill[q.skill].total += 1;
    if (correct) bySkill[q.skill].correct += 1;
    return { id: q.id, chosen, answer: q.answer, correct };
  });

  const score = marks.filter((m) => m.correct).length;
  const level = levelFor(score, bySkill.safety?.correct ?? 0);
  return { score, total: questions.length, level, heldBack: score >= CONFIDENT_FROM && level !== 'confident', bySkill, marks };
}

export function recommendPathway(role, result) {
  let focus = null;
  let lowest = 1;
  for (const skill of FOCUS_ORDER) {
    const s = result.bySkill[skill];
    if (s && s.correct / s.total < lowest) {
      lowest = s.correct / s.total;
      focus = skill;
    }
  }
  return { role, level: result.level, focus, href: `pathways.html#${role}-${result.level}` };
}
