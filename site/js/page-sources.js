import { h, loadJson, start } from './dom.js';

const day = (iso) => (/^\d{4}-/.test(iso) ? new Date(`${iso}T12:00:00Z`).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : iso);

start(async (app) => {
  const { sources, checked } = await loadJson('sources');
  app.append(h('p', {}, `Pages were read on ${day(checked)}. Each entry shows the date Microsoft last updated the page.`),
    h('ul', { class: 'sources' }, sources.map((s) => h('li', {},
      h('h3', {}, h('a', { href: s.url }, s.title)),
      h('p', { class: 'small' }, `${s.publisher}, updated ${day(s.updated)}`),
      h('p', {}, s.usedFor)))));
});
