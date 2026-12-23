import { h, list, loadJson, levelName, start, focusOn } from './dom.js';

start(async (app) => {
  const { roles } = await loadJson('pathways');
  const tabs = h('ul', { class: 'switch', 'aria-label': 'Choose a role' }, roles.map((r) =>
    h('li', {}, h('a', { href: `#${r.id}`, class: `role ${r.wire}` }, h('span', { class: 'swatch', 'aria-hidden': 'true' }), r.name))));
  const panel = h('div', {});
  app.append(tabs, panel);

  function levelBlock(role, level) {
    const id = `${role.id}-${level.id}`;
    return h('section', { class: 'stage', 'aria-labelledby': id },
      h('div', { class: 'stage-head' }, h('h3', { id }, `${levelName(level.id)}`), h('p', {}, `${level.minutes} minutes, plus the check`)),
      h('div', { class: 'stage-body' },
        h('div', {}, h('h4', {}, 'You will be able to'), list(level.outcomes)),
        h('div', {}, h('h4', {}, 'What you do'),
          h('ul', { class: 'timed' }, level.activities.map((a) => h('li', {}, h('span', {}, a.title), h('span', { class: 'mins' }, `${a.minutes} min`))))),
        h('div', { class: 'check' }, h('h4', {}, 'How it is checked on the job'),
          h('p', {}, level.check.task),
          h('dl', {}, h('dt', {}, 'Checked by'), h('dd', {}, level.check.who), h('dt', {}, 'Evidence'), h('dd', {}, level.check.evidence)))));
  }

  function show(first) {
    const [roleId, levelId] = location.hash.slice(1).split('-');
    const role = roles.find((r) => r.id === roleId) ?? roles[0];
    if (!first && roleId === 'main') return;
    tabs.querySelectorAll('a').forEach((a, i) => {
      if (roles[i] === role) a.setAttribute('aria-current', 'true');
      else a.removeAttribute('aria-current');
    });
    const heading = h('h2', {}, role.plural);
    panel.replaceChildren(heading, h('p', { class: 'summary' }, role.summary),
      h('div', { class: `stages ${role.wire}` }, role.levels.map((l) => levelBlock(role, l))));
    const level = levelId && document.getElementById(`${role.id}-${levelId}`);
    if (level) {
      focusOn(level);
      level.scrollIntoView();
    } else if (!first) focusOn(heading);
  }
  window.addEventListener('hashchange', () => show(false));
  show(true);
});
