import { h, list, loadJson, levelName, start, focusOn, rolePicker } from './dom.js';
import { scoreAssessment, unanswered, recommendPathway } from './scoring.js';

const MEANING = {
  beginner: 'Start with the basics: which Copilot to use, what to leave out and how to check a simple answer.',
  working: 'You have the basics. The next step is regular use on your own tasks, with checks that would catch a mistake.',
  confident: 'You are ready to test prompts for others and help colleagues check their work.'
};

start(async (app) => {
  const [{ questions, skills }, { roles }] = await Promise.all([loadJson('assessment'), loadJson('pathways')]);

  function run() {
    const summary = h('div', { class: 'notice', hidden: true });
    const blocks = questions.map((q, i) => h('fieldset', { class: 'question', id: q.id },
      h('legend', {}, h('span', { class: 'number' }, `${i + 1}`), h('span', {}, q.text)),
      q.options.map((text, n) => h('label', { class: 'option' }, h('input', { type: 'radio', name: q.id, value: String(n) }), h('span', {}, text))),
      h('div', { class: 'why' })));
    const submit = h('button', { class: 'button', type: 'submit' }, 'See my level');
    const picker = rolePicker(roles, { name: 'role', legend: 'Your role' });
    const form = h('form', { novalidate: true, class: 'quiz' }, picker, blocks, summary, h('div', { class: 'actions' }, submit));
    const result = h('section', { class: 'outcome', hidden: true, 'aria-labelledby': 'level' });

    form.addEventListener('submit', (event) => {
      event.preventDefault();
      const data = new FormData(form);
      const role = data.get('role');
      const answers = Object.fromEntries(questions.filter((q) => data.has(q.id)).map((q) => [q.id, Number(data.get(q.id))]));
      const missing = unanswered(questions, answers);
      if (missing.length || !role) {
        const goTo = (el, text) => h('a', { href: `#${el.id}`, onclick(e) { e.preventDefault(); el.querySelector('input').focus(); } }, text);
        picker.id = 'your-role';
        summary.replaceChildren(h('h2', {}, 'Some answers are missing'),
          list([!role && goTo(picker, 'Choose your role'), ...missing.map((id) => goTo(document.getElementById(id), `Answer question ${questions.findIndex((q) => q.id === id) + 1}`))].filter(Boolean)));
        summary.hidden = false;
        focusOn(summary.querySelector('h2'));
        return;
      }
      summary.hidden = true;
      show(scoreAssessment(questions, answers), roles.find((r) => r.id === role));
    });

    function show(scored, role) {
      const advice = recommendPathway(role.id, scored);
      result.replaceChildren(
        h('h2', { id: 'level' }, `Your level: ${scored.level}`),
        h('p', {}, `You answered ${scored.score} of ${scored.total} correctly. ${MEANING[scored.level]}`),
        ...(scored.heldBack ? [h('p', {}, 'Your total is high enough for confident, but that level also needs at least two of the three data safety questions right.')] : []),
        h('table', { class: 'skills' }, h('caption', {}, 'Correct answers by skill'),
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Skill'), h('th', { scope: 'col' }, 'Correct'))),
          h('tbody', {}, Object.entries(skills).map(([id, name]) => h('tr', {}, h('th', { scope: 'row' }, name), h('td', {}, `${scored.bySkill[id].correct} of ${scored.bySkill[id].total}`))))),
        h('h3', {}, 'Recommended pathway'),
        h('p', {}, `${role.name}, starting at ${scored.level} level.`, advice.focus ? ` Give most attention to ${skills[advice.focus].toLowerCase()}.` : ''),
        h('div', { class: 'actions' },
          h('a', { class: 'button', href: advice.href }, `Open the ${levelName(scored.level).toLowerCase()} level`),
          h('button', { type: 'button', class: 'button quiet', onclick: () => { run(); focusOn(app.querySelector('legend')); } }, 'Start again')),
        h('p', { class: 'small' }, 'The reason for each answer is shown below. This is a starting point, not a test result, and it stays on this page.'));
      result.hidden = false;
      submit.hidden = true;
      picker.disabled = true;
      scored.marks.forEach((mark, i) => {
        const block = blocks[i];
        block.classList.add('marked');
        block.querySelectorAll('input').forEach((input, n) => {
          input.disabled = true;
          const option = input.closest('.option');
          option.classList.toggle('best', n === mark.answer);
          if (n === mark.answer) option.append(h('strong', { class: 'tag right' }, 'Best answer'));
          else if (n === mark.chosen) option.append(h('strong', { class: 'tag wrong' }, 'Your answer'));
        });
        block.querySelector('.why').replaceChildren(h('p', {}, h('strong', {}, mark.correct ? 'You chose the best answer. ' : 'You chose a different answer. '), questions[i].why));
      });
      focusOn(result.querySelector('h2'));
      result.scrollIntoView();
    }
    app.replaceChildren(result, form);
  }
  run();
});
