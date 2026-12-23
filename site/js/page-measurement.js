import { h, loadJson, loadText, levelName, start, rolePicker, plural } from './dom.js';
import { LEVELS } from './scoring.js';
import { completion, weeklyActive, skillShift, timeTrials } from './metrics.js';
import { renderMarkdown } from './markdown.js';

const percent = (share) => `${Math.round(share * 100)}%`;
const minutes = (n) => `${n} min`;
const SVG = 'http://www.w3.org/2000/svg';
const svg = (tag, attrs = {}, text) => {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  if (text !== undefined) el.textContent = text;
  return el;
};

function dataTable(caption, head, rows) {
  return h('details', { class: 'data' }, h('summary', {}, 'Show as a table'),
    h('div', { class: 'scroll', tabindex: '0', role: 'group', 'aria-label': `Table: ${caption}` }, h('table', {}, h('caption', {}, `${caption} (synthetic data)`),
      h('thead', {}, h('tr', {}, head.map((c) => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, rows.map((r) => h('tr', {}, r.map((c, i) => h(i ? 'td' : 'th', i ? {} : { scope: 'row' }, String(c)))))))));
}

function figure(title, takeaway, body, table, note) {
  return h('figure', {}, h('figcaption', {}, h('h3', {}, title), h('p', {}, takeaway)), body, table,
    h('p', { class: 'small' }, h('strong', {}, 'Synthetic data. '), note));
}

function completionFigure(people, roles) {
  const rows = roles.map((r) => ({ role: r, ...completion(people, r.id) }));
  const body = h('div', { class: 'bars' }, LEVELS.map((level) => h('div', { class: 'group' }, h('h4', {}, levelName(level)),
    rows.map(({ role, enrolled, levels }) => h('div', { class: `bar ${role.wire}` },
      h('span', { class: 'name' }, role.plural),
      h('span', { class: 'track', 'aria-hidden': 'true' }, h('span', { class: 'fill', vars: { w: percent(levels[level].share) } })),
      h('span', { class: 'value' }, percent(levels[level].share), h('span', { class: 'of' }, ` ${levels[level].n} of ${enrolled}`)))))));
  return figure('Completion', 'Most people finish beginner level. Far fewer reach confident.', body,
    dataTable('People who finished each level', ['Role', 'Enrolled', ...LEVELS.map(levelName)], rows.map((r) => [r.role.plural, r.enrolled, ...LEVELS.map((l) => `${r.levels[l].n} (${percent(r.levels[l].share)})`)])),
    'Finished means a manager signed off the on-the-job check. Share of everyone enrolled.');
}

const SHAPES = { blue: 'circle', orange: 'square', green: 'triangle' };
function marker(wire, x, y) {
  const shape = SHAPES[wire];
  if (shape === 'circle') return svg('circle', { cx: x, cy: y, r: 4.5, class: `dot ${wire}` });
  if (shape === 'square') return svg('rect', { x: x - 4, y: y - 4, width: 8, height: 8, class: `dot ${wire}` });
  return svg('path', { d: `M${x} ${y - 5.5}L${x + 5} ${y + 4}H${x - 5}Z`, class: `dot ${wire}` });
}

function activeFigure(people, roles) {
  const series = roles.map((r) => ({ role: r, points: weeklyActive(people, r.id) }));
  const weeks = series[0].points.length;
  const holder = h('div', { class: 'plot' });
  const tip = h('div', { class: 'tip', hidden: true });
  const legend = h('ul', { class: 'legend' }, roles.map((r) => {
    const key = svg('svg', { width: 28, height: 14, 'aria-hidden': 'true' });
    key.append(svg('line', { x1: 0, x2: 28, y1: 7, y2: 7, class: `trace ${r.wire}` }), marker(r.wire, 14, 7));
    return h('li', {}, key, r.plural);
  }));

  function draw(width) {
    const height = 260;
    const m = { l: 44, r: 16, t: 12, b: 40 };
    const x = (week) => m.l + ((week - 1) / (weeks - 1)) * (width - m.l - m.r);
    const y = (share) => height - m.b - share * (height - m.t - m.b);
    const chart = svg('svg', { width, height, viewBox: `0 0 ${width} ${height}`, role: 'img', 'aria-label': 'Line chart of weekly active use over 12 weeks. The same figures are in the table below.' });
    for (const v of [0, 0.25, 0.5, 0.75, 1]) chart.append(svg('line', { x1: m.l, x2: width - m.r, y1: y(v), y2: y(v), class: v ? 'grid' : 'base' }), svg('text', { x: m.l - 8, y: y(v) + 5, 'text-anchor': 'end' }, percent(v)));
    for (let w = 1; w <= weeks; w += 1) if (width > 480 || w % 2 === 1) chart.append(svg('text', { x: x(w), y: height - m.b + 19, 'text-anchor': 'middle' }, w));
    chart.append(svg('text', { x: (m.l + width - m.r) / 2, y: height - 3, 'text-anchor': 'middle' }, 'Week'));
    const cross = svg('line', { y1: m.t, y2: height - m.b, class: 'cross', visibility: 'hidden' });
    chart.append(cross);
    for (const { role, points } of series) {
      chart.append(svg('path', { d: points.map((p, i) => `${i ? 'L' : 'M'}${x(p.week)} ${y(p.share)}`).join(''), class: `trace ${role.wire}` }));
      points.forEach((p) => chart.append(marker(role.wire, x(p.week), y(p.share))));
    }
    chart.addEventListener('pointermove', (event) => {
      const px = event.clientX - chart.getBoundingClientRect().left;
      const week = Math.max(1, Math.min(weeks, Math.round(((px - m.l) / (width - m.l - m.r)) * (weeks - 1)) + 1));
      cross.setAttribute('x1', x(week));
      cross.setAttribute('x2', x(week));
      cross.setAttribute('visibility', 'visible');
      tip.replaceChildren(h('strong', {}, `Week ${week}`), ...series.map((s) => h('div', {}, `${s.role.plural}: ${percent(s.points[week - 1].share)}`)));
      tip.hidden = false;
      tip.style.left = `${Math.max(0, Math.min(width - tip.offsetWidth, x(week) - tip.offsetWidth / 2))}px`;
    });
    chart.addEventListener('pointerleave', () => { tip.hidden = true; cross.setAttribute('visibility', 'hidden'); });
    holder.replaceChildren(chart, tip);
  }
  let drawn = 0;
  new ResizeObserver(([entry]) => {
    const width = Math.floor(entry.contentRect.width);
    if (width > 0 && width !== drawn) draw(drawn = width);
  }).observe(holder);

  return figure('Weekly active use', 'Use rises for about a month, then falls. That later drop is what a follow-up plan should aim at.',
    h('div', {}, legend, holder),
    dataTable('Share active each week', ['Week', ...roles.map((r) => r.plural)], series[0].points.map((p, i) => [p.week, ...series.map((s) => `${percent(s.points[i].share)} (${s.points[i].n})`)])),
    'Active means at least one deliberate use of Copilot in the week. Opening the chat pane does not count. Share of everyone enrolled.');
}

function skillFigure(people, roles) {
  const rows = roles.map((r) => ({ role: r, ...skillShift(people, r.id) }));
  const strip = (counts, total) => h('span', { class: 'strip', 'aria-hidden': 'true' }, LEVELS.map((l, i) => counts[l] > 0 &&
    h('span', { class: `seg s${i + 1}`, vars: { w: counts[l] } }, counts[l] / total >= 0.1 ? percent(counts[l] / total) : '')));
  const say = (counts, total) => h('span', { class: 'sr' }, LEVELS.map((l) => `${l} ${percent(counts[l] / total)}`).join(', '));
  const body = h('div', { class: 'shift' },
    h('ul', { class: 'legend' }, LEVELS.map((l, i) => h('li', {}, h('span', { class: `key s${i + 1}`, 'aria-hidden': 'true' }), levelName(l)))),
    rows.map((r) => h('div', { class: 'group' }, h('h4', {}, `${r.role.plural} `, h('span', { class: 'of' }, `${r.assessedTwice} of ${r.enrolled} assessed twice`)),
      ['before', 'after'].map((k) => h('div', { class: 'row' }, h('span', { class: 'name' }, levelName(k)), strip(r[k], r.assessedTwice), say(r[k], r.assessedTwice))))));
  return figure('Skill level before and after', 'More people are at working or confident level after 12 weeks.', body,
    dataTable('People at each level, before and after', ['Role', 'When', ...LEVELS.map(levelName)], rows.flatMap((r) => ['before', 'after'].map((k) => [r.role.plural, levelName(k), ...LEVELS.map((l) => `${r[k][l]} (${percent(r[k][l] / r.assessedTwice)})`)]))),
    'Only people who took the assessment both times are included. Those who did not may have learned less, so the real change could be smaller. There is no comparison group.');
}

function timeFigure(trials, role) {
  const rows = timeTrials(trials, role);
  const max = Math.ceil(Math.max(...rows.flatMap((r) => [r.with, r.without])) / 10) * 10;
  const change = (r) => (r.saved === 0 ? 'no change' : `${minutes(Math.abs(r.saved))} ${r.saved > 0 ? 'quicker' : 'slower'}`);
  const pos = (v) => `${(v / max) * 100}%`;
  const body = h('div', { class: 'times' },
    h('ul', { class: 'legend' }, h('li', {}, h('span', { class: 'end open', 'aria-hidden': 'true' }), 'Without Copilot'), h('li', {}, h('span', { class: 'end', 'aria-hidden': 'true' }), 'With Copilot, checking included')),
    rows.map((r) => h('div', { class: 'time' },
      h('h4', {}, r.task),
      h('span', { class: 'rail', 'aria-hidden': 'true' },
        h('span', { class: 'join', vars: { a: pos(Math.min(r.with, r.without)), b: pos(Math.abs(r.saved)) } }),
        h('span', { class: 'end open', vars: { a: pos(r.without) } }), h('span', { class: 'end', vars: { a: pos(r.with) } })),
      h('p', {}, h('strong', { class: r.saved < 0 ? 'slower' : '' }, change(r)), h('span', { class: 'of' }, ` ${minutes(r.without)} without, ${minutes(r.with)} with`)))),
    h('p', { class: 'small scale', 'aria-hidden': 'true' }, h('span', {}, '0'), h('span', {}, minutes(max))));
  const slower = rows.filter((r) => r.saved < 0).map((r) => r.task.toLowerCase());
  return figure('Time for each task', slower.length ? `Some tasks were quicker with Copilot. One was not: "${slower.join('", "')}" took longer once checking was counted.` : 'These tasks were quicker with Copilot, checking included.', body,
    dataTable('Median minutes for each task', ['Task', 'Volunteers', 'Without', 'With', 'Difference', 'Volunteers who were slower with Copilot'], rows.map((r) => [r.task, r.volunteers, r.without, r.with, change(r), r.slower])),
    `How it was measured: in this example, ${plural(rows[0].volunteers, 'volunteer')} for each task did one version with Copilot and one without, in mixed order. The time covers prompting, waiting, checking and correcting. Figures are medians. They are not multiplied up to a company total.`);
}

start(async (app) => {
  const [data, { roles }] = await Promise.all([loadJson('synthetic-data'), loadJson('pathways')]);
  const charts = h('div', { class: 'charts' });
  function draw(id) {
    const shown = id === 'all' ? roles : roles.filter((r) => r.id === id);
    charts.replaceChildren(completionFigure(data.people, shown), activeFigure(data.people, shown), skillFigure(data.people, shown), timeFigure(data.trials, id));
  }
  app.append(rolePicker(roles, { name: 'dash-role', legend: 'Show', value: 'all', all: 'All roles', onchange: draw }), charts);
  draw('all');
});

start(async (plan) => {
  // The plan sits under a second-level heading on this page, so its headings move down one.
  plan.innerHTML = renderMarkdown((await loadText('measurement.md')).replace(/^## /gm, '### '));
}, document.getElementById('plan'));
