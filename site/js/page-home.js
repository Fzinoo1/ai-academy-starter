import { h, loadJson, levelName, start } from './dom.js';

start(async (target) => {
  const { roles } = await loadJson('pathways');
  target.replaceChildren(...roles.map((role) =>
    h('section', { class: `line ${role.wire}` },
      h('h2', {}, role.plural),
      h('ol', { class: 'terminals' }, role.levels.map((level) =>
        h('li', {}, h('a', { href: `pathways.html#${role.id}-${level.id}` },
          h('strong', {}, levelName(level.id)), ' ', h('span', {}, `${level.minutes} min`), h('span', { class: 'sr' }, ` for ${role.plural.toLowerCase()}`))))))));
}, document.getElementById('wires'));
