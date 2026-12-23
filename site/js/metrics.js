// Turns the data file into the figures on the dashboard. No page code here.

import { LEVELS } from './scoring.js';

const forRole = (rows, role) => (role === 'all' ? rows : rows.filter((r) => r.role === role));

export function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** People who finished each level, out of everyone enrolled. */
export function completion(people, role) {
  const group = forRole(people, role);
  const levels = {};
  LEVELS.forEach((level, i) => {
    const n = group.filter((p) => p.completed > i).length;
    levels[level] = { n, share: group.length ? n / group.length : 0 };
  });
  return { enrolled: group.length, levels };
}

/** People active in each week, out of everyone enrolled. */
export function weeklyActive(people, role) {
  const group = forRole(people, role);
  const weeks = group[0]?.weeks.length ?? 0;
  return Array.from({ length: weeks }, (_, i) => {
    const n = group.filter((p) => p.weeks[i] === '1').length;
    return { week: i + 1, n, share: n / group.length };
  });
}

/** Levels before and after, for people who took the assessment both times. */
export function skillShift(people, role) {
  const group = forRole(people, role);
  const both = group.filter((p) => p.before && p.after);
  const count = (key) => Object.fromEntries(LEVELS.map((l) => [l, both.filter((p) => p[key] === l).length]));
  return { enrolled: group.length, assessedTwice: both.length, before: count('before'), after: count('after') };
}

/** Median minutes for each trial task. `slower` counts volunteers who took longer with Copilot. */
export function timeTrials(trials, role) {
  const rows = forRole(trials, role);
  return [...new Set(rows.map((r) => r.task))].map((task) => {
    const set = rows.filter((r) => r.task === task);
    const without = median(set.map((r) => r.without));
    const withCopilot = median(set.map((r) => r.with));
    return { role: set[0].role, task, volunteers: set.length, without, with: withCopilot, saved: without - withCopilot, slower: set.filter((r) => r.with > r.without).length };
  });
}
