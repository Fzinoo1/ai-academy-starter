/** Builds an element. Text is always added as text, never as HTML. */
export function h(tag, props = {}, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'vars') for (const [name, v] of Object.entries(value)) el.style.setProperty(`--${name}`, v);
    else if (['checked', 'value', 'disabled', 'hidden'].includes(key)) el[key] = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat().filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

export const list = (items, props = {}) => h('ul', props, items.map((i) => h('li', {}, i)));
export const levelName = (id) => id[0].toUpperCase() + id.slice(1);
export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

async function get(name) {
  const response = await fetch(`content/${name}`);
  if (!response.ok) throw new Error(`${name}: ${response.status}`);
  return response;
}
export const loadJson = async (name) => (await get(`${name}.json`)).json();
export const loadText = async (name) => (await get(name)).text();

/** Runs a page, and says so on the page if its content cannot be loaded. */
export async function start(render, target = document.getElementById('app')) {
  try {
    await render(target);
  } catch (error) {
    console.error(error);
    target.replaceChildren(h('p', { class: 'notice', role: 'alert' }, 'This content did not load. Check your connection and reload the page. If you opened the file directly, run npm start and use the address it gives you.'));
  }
}

export function sourceLink(sources, id) {
  const source = sources.find((s) => s.id === id);
  return source ? h('p', { class: 'cite' }, 'Source: ', h('a', { href: source.url }, `${source.title} (${source.publisher})`)) : null;
}

export function focusOn(el) {
  el.setAttribute('tabindex', '-1');
  el.focus();
}

/** Filter by role, as a group of radio buttons. */
export function rolePicker(roles, { name, legend, value, all = null, onchange }) {
  const options = all ? [{ id: 'all', plural: all }, ...roles] : roles;
  return h('fieldset', { class: 'roles' }, h('legend', {}, legend),
    options.map((r) => h('label', { class: `role ${r.wire ?? 'any'}` },
      h('input', { type: 'radio', name, value: r.id, checked: r.id === value, onchange: () => onchange?.(r.id) }),
      h('span', { class: 'swatch', 'aria-hidden': 'true' }), all ? r.plural : r.name)));
}
