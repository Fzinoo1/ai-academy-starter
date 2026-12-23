import { h, list, loadJson, start, focusOn, sourceLink, plural } from './dom.js';

start(async (app) => {
  const [module_, { sources }] = await Promise.all([loadJson('module'), loadJson('sources')]);
  const { sections } = module_;
  const done = new Set();
  const cite = (id) => (id ? sourceLink(sources, id) : null);

  const steps = h('ol', { class: 'steps' }, sections.map((s) =>
    h('li', {}, h('a', { href: `#${s.id}` }, h('span', { class: 'step-title' }, s.title), h('span', { class: 'mins' }, `${s.minutes} min`)))));
  const progress = h('nav', { 'aria-label': 'Parts of the module' }, steps);
  const panel = h('section', { class: 'part' });
  app.append(progress, panel);

  const verdict = (right, text) => h('strong', { class: right ? 'tag right' : 'tag wrong' }, text);

  const types = {
    lesson: (s) => s.blocks.map((b) => [b.h && h('h3', {}, b.h), b.p && h('p', {}, b.p), b.list && list(b.list), cite(b.source)]),

    prompt(s) {
      let at = 0;
      const box = h('div', { class: 'bench', 'aria-live': 'polite' });
      const back = h('button', { type: 'button', class: 'button quiet', onclick: () => draw(at - 1) }, 'Previous version');
      const next = h('button', { type: 'button', class: 'button', onclick: () => draw(at + 1) });
      function draw(i) {
        at = i;
        const step = s.steps[i];
        box.replaceChildren(
          h('h3', {}, `Version ${i + 1} of ${s.steps.length}: ${step.label.toLowerCase()}`),
          h('div', { class: 'pair' },
            h('div', { class: 'sheet' }, h('h4', {}, 'Prompt'), h('p', {}, step.parts.flatMap((p) => [
              p.added ? h('mark', {}, h('span', { class: 'sr' }, 'Added: '), p.text) : p.text, ' ']))),
            h('div', { class: 'sheet' }, h('h4', {}, 'Example answer'), h('p', {}, step.answer))),
          h('p', { class: 'lesson' }, step.lesson));
        back.setAttribute('aria-disabled', String(i === 0));
        const last = i === s.steps.length - 1;
        next.setAttribute('aria-disabled', String(last));
        next.textContent = last ? 'Prompt complete' : s.steps[i + 1].label;
      }
      for (const b of [back, next]) b.addEventListener('click', (e) => { if (b.getAttribute('aria-disabled') === 'true') e.stopImmediatePropagation(); }, { capture: true });
      draw(0);
      return [h('p', {}, s.intro), cite(s.source), box, h('div', { class: 'actions' }, back, next), h('p', { class: 'small' }, s.note)];
    },

    spot(s) {
      const result = h('p', { class: 'result', role: 'status' });
      const rows = s.sentences.map((item, i) => {
        const input = h('input', { type: 'checkbox', id: `spot-${i}` });
        const why = h('div', { class: 'why', id: `spot-why-${i}` });
        return { item, input, why, el: h('li', {}, h('label', { for: `spot-${i}` }, input, h('span', {}, item.text)), why) };
      });
      const total = rows.filter((r) => r.item.wrong).length;
      const check = h('button', { type: 'button', class: 'button', onclick() {
        rows.forEach(({ item, input, why }) => {
          const right = input.checked === item.wrong;
          why.replaceChildren(h('p', {}, verdict(!item.wrong, item.wrong ? 'Mistake' : 'Correct sentence'), ' ', right ? '' : item.wrong ? 'You missed this one. ' : 'You marked this, but it is fine. ', item.why));
          input.setAttribute('aria-describedby', why.id);
        });
        const found = rows.filter((r) => r.item.wrong && r.input.checked).length;
        const extra = rows.filter((r) => !r.item.wrong && r.input.checked).length;
        result.textContent = `You found ${found} of ${plural(total, 'mistake')}${extra ? `, and marked ${plural(extra, 'correct sentence')} as wrong` : ''}. The reasons are under each sentence.`;
      } }, 'Check my choices');
      return [h('p', {}, s.intro),
        h('div', { class: 'pair' },
          h('div', { class: 'sheet source' }, h('h3', {}, s.sourceTitle), list(s.sourceLines)),
          h('fieldset', { class: 'sheet choices' }, h('legend', {}, `${s.answerTitle}: select what you would not send`), h('ul', {}, rows.map((r) => r.el)))),
        h('div', { class: 'actions' }, check), result];
    },

    sort(s) {
      const result = h('p', { class: 'result', role: 'status' });
      const rows = s.items.map((item, i) => {
        const why = h('div', { class: 'why' });
        const option = (value, text) => h('label', {}, h('input', { type: 'radio', name: `sort-${i}`, value }), text);
        return { item, why, el: h('fieldset', { class: 'case' }, h('legend', {}, item.text), h('div', { class: 'either' }, option('paste', 'Paste in'), option('leave', 'Leave out')), why) };
      });
      const check = h('button', { type: 'button', class: 'button', onclick() {
        const picks = rows.map((r) => r.el.querySelector('input:checked')?.value);
        const gap = picks.findIndex((p) => !p);
        if (gap >= 0) {
          result.textContent = `Choose an answer for every line first. ${plural(picks.filter((p) => !p).length, 'line')} left.`;
          rows[gap].el.querySelector('input').focus();
          return;
        }
        let right = 0;
        rows.forEach(({ item, why }, i) => {
          const ok = (picks[i] === 'paste') === item.paste;
          if (ok) right += 1;
          why.replaceChildren(h('p', {}, verdict(ok, ok ? 'Agreed' : 'Think again'), ` ${item.paste ? 'Paste in.' : 'Leave out.'} ${item.why}`));
        });
        result.textContent = `You agreed with Northline's rule on ${right} of ${rows.length} lines. The reasons are under each line.`;
      } }, 'Check my choices');
      return [h('p', {}, s.intro), h('div', { class: 'cases' }, rows.map((r) => r.el)), h('div', { class: 'actions' }, check), result,
        h('div', { class: 'rule' }, h('p', {}, s.rule), cite(s.source))];
    }
  };

  // Each part is built once, so answers stay in place when moving between parts.
  const built = new Map();
  function build(s, i) {
    if (!built.has(s.id)) {
      const next = sections[i + 1];
      built.set(s.id, [
        h('h2', {}, s.title), ...types[s.type](s).flat(),
        h('div', { class: 'onward' }, next
          ? h('a', { class: 'button', href: `#${next.id}` }, `Next: ${next.title}`)
          : [h('p', {}, 'That is the end of the module.'), h('a', { class: 'button', href: 'assessment.html' }, 'Take the skills assessment'), ' ', h('a', { href: 'prompts.html' }, 'Browse the prompt library')])
      ].flat().filter(Boolean));
    }
    return built.get(s.id);
  }

  let current = null;
  function show(first) {
    const id = location.hash.slice(1);
    if (id === 'main') return;
    const i = Math.max(0, sections.findIndex((s) => s.id === id));
    if (current !== null && i > current) done.add(current);
    current = i;
    steps.querySelectorAll('a').forEach((a, n) => {
      if (n === i) a.setAttribute('aria-current', 'step');
      else a.removeAttribute('aria-current');
      a.classList.toggle('done', done.has(n));
    });
    panel.replaceChildren(...build(sections[i], i));
    if (!first) {
      focusOn(panel.querySelector('h2'));
      progress.scrollIntoView();
    }
  }
  window.addEventListener('hashchange', () => show(false));
  show(true);
});
