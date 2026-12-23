import { h, list, loadJson, start, rolePicker, plural } from './dom.js';
import { filterPrompts } from './search.js';

start(async (app) => {
  const [{ prompts }, { roles }] = await Promise.all([loadJson('prompts'), loadJson('pathways')]);
  const asked = new URLSearchParams(location.search).get('role');
  const state = { query: '', role: roles.some((r) => r.id === asked) ? asked : 'all' };

  const count = h('p', { class: 'count', role: 'status' });
  const results = h('div', { class: 'prompts' });

  async function copy(prompt, status) {
    try {
      await navigator.clipboard.writeText(prompt.prompt);
      status.textContent = 'Copied. Replace the words in brackets.';
    } catch {
      status.textContent = 'Copying is blocked here. Select the text and copy it.';
    }
  }

  const items = new Map(prompts.map((p) => {
    const role = roles.find((r) => r.id === p.role);
    const status = h('span', { role: 'status', class: 'small' });
    return [p.id, h('details', { class: `prompt ${role.wire}` },
      h('summary', {}, h('span', { class: 'swatch', 'aria-hidden': 'true' }), h('span', { class: 'title' }, p.title), h('span', { class: 'meta' }, `${role.name}, ${p.task.toLowerCase()}`)),
      h('div', { class: 'inside' },
        h('p', {}, h('strong', {}, 'When to use it: '), p.when),
        h('pre', { class: 'sheet' }, p.prompt),
        h('div', { class: 'actions' }, h('button', { type: 'button', class: 'button quiet', 'aria-label': `Copy prompt: ${p.title}`, onclick: () => copy(p, status) }, 'Copy prompt'), status),
        h('div', { class: 'pair' },
          h('div', {}, h('h3', {}, 'Check in the output'), list(p.check)),
          h('div', {}, h('h3', {}, 'Do not include'), list(p.leaveOut)))))];
  }));

  const search = h('input', { type: 'search', id: 'search', autocomplete: 'off', oninput() { state.query = search.value; draw(); } });
  function draw() {
    const found = filterPrompts(prompts, state);
    count.textContent = found.length ? `${plural(found.length, 'prompt')} shown` : 'No prompts match. Try one word, or choose all roles.';
    results.replaceChildren(...found.map((p) => items.get(p.id)));
  }
  app.append(
    h('div', { class: 'filters' },
      h('div', { class: 'search' }, h('label', { for: 'search' }, 'Search prompts'), search),
      rolePicker(roles, { name: 'role', legend: 'Role', value: state.role, all: 'All roles', onchange(id) { state.role = id; draw(); } })),
    h('h2', { class: 'sr' }, 'Prompts'), count, results);
  draw();
});
