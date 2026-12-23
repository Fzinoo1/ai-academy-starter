import { h, loadText, start } from './dom.js';
import { renderMarkdown } from './markdown.js';

start(async (app) => {
  const file = `${app.dataset.guide}.md`;
  app.innerHTML = renderMarkdown(await loadText(file));
  app.querySelector('h1').after(h('div', { class: 'actions noprint' },
    h('button', { type: 'button', class: 'button quiet', onclick: () => window.print() }, 'Print this guide')));
});
