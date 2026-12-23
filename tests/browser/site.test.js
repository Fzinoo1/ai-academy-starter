// Checks in a real browser. Run with: npm run test:browser
import test, { before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';
import { serve } from '../../scripts/serve.js';

const axePath = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const read = async (name) => JSON.parse(await readFile(new URL(`../../site/content/${name}.json`, import.meta.url)));
const PAGES = ['index', 'pathways', 'module', 'assessment', 'prompts', 'facilitator', 'champions', 'measurement', 'sources'];
const PHONE = { width: 360, height: 740 };
const DESKTOP = { width: 1280, height: 860 };

let site;
let browser;
before(async () => { site = await serve(); browser = await chromium.launch(); });
after(async () => { await browser.close(); await site.close(); });

async function open(t, path, viewport = DESKTOP, options = {}) {
  const context = await browser.newContext({ viewport, bypassCSP: true, reducedMotion: 'reduce', ...options });
  t.after(() => context.close());
  const page = await context.newPage();
  page.problems = [];
  page.on('console', (m) => { if (m.type() === 'error') page.problems.push(m.text()); });
  page.on('pageerror', (e) => page.problems.push(e.message));
  page.on('request', (r) => { if (!r.url().startsWith(site.url)) page.problems.push(`Outside request: ${r.url()}`); });
  await page.goto(site.url + path, { waitUntil: 'networkidle' });
  return page;
}

async function accessible(page, where) {
  const stray = await page.evaluate(() => /^(null|false)$|undefined|NaN|\[object/m.exec(document.body.innerText)?.[0]);
  assert.equal(stray, undefined, `${where} shows a stray value`);
  await page.addScriptTag({ path: axePath });
  const { violations } = await page.evaluate(() => window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
  assert.deepEqual(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(' | ')}`), [], where);
}
async function noSidewaysScroll(page, where) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  assert.ok(extra <= 0, `${where} is ${extra}px too wide`);
}
/** Presses Tab until the wanted element has focus. */
async function tabTo(page, locator) {
  for (let i = 0; i < 80; i += 1) {
    if (await locator.evaluate((el) => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  assert.fail(`Could not reach ${locator} by keyboard`);
}

for (const [size, viewport] of [['phone', PHONE], ['desktop', DESKTOP]]) {
  for (const name of PAGES) {
    test(`${name} on ${size}: loads cleanly, fits the screen and passes axe`, async (t) => {
      const page = await open(t, `${name}.html`, viewport);
      assert.equal(await page.locator('h1').count(), 1);
      assert.deepEqual(page.problems, []);
      await noSidewaysScroll(page, name);
      await accessible(page, name);
    });
  }
}

test('home: nine links lead to nine levels, and wires use the role colours', async (t) => {
  const page = await open(t, 'index.html');
  const links = await page.locator('.terminals a').evaluateAll((els) => els.map((a) => a.getAttribute('href')));
  assert.equal(links.length, 9);
  const wires = await page.locator('.line').evaluateAll((els) => els.map((el) => getComputedStyle(el, '::before').backgroundImage));
  assert.equal(new Set(wires).size, 3);
  for (const href of links) {
    await page.goto(site.url + href);
    await page.locator(`[id="${href.split('#')[1]}"]`).waitFor();
  }
});

test('module: can be finished by keyboard alone', async (t) => {
  const page = await open(t, 'module.html');
  const press = async (name, role = 'link') => { await tabTo(page, page.locator('.part').getByRole(role, { name })); await page.keyboard.press('Enter'); };

  await press('Next: Improve a weak prompt');
  await page.waitForFunction(() => document.activeElement.textContent === 'Improve a weak prompt');
  for (const name of ['Add a goal', 'Add context', 'Add a source', 'Set expectations']) {
    await press(name, 'button');
    assert.equal(await page.locator('.bench mark').count(), 1);
  }
  await accessible(page, 'last prompt step');

  await press('Next: Spot the mistakes');
  const { sections } = await read('module');
  const { sentences } = sections.find((s) => s.type === 'spot');
  for (const [i, s] of sentences.entries()) if (s.wrong) { await tabTo(page, page.locator(`#spot-${i}`)); await page.keyboard.press('Space'); }
  await press('Check my choices', 'button');
  assert.match(await page.locator('.result').textContent(), /You found 3 of 3 mistakes\./);
  await accessible(page, 'mistakes marked');

  await press('Next: Decide what to leave out');
  await press('Check my choices', 'button');
  assert.match(await page.locator('.result').textContent(), /8 lines left/);
  const { items } = sections.find((s) => s.type === 'sort');
  for (const [i, item] of items.entries()) {
    await tabTo(page, page.locator(`input[name="sort-${i}"]`).first());
    await page.keyboard.press('Space');
    if (!item.paste) await page.keyboard.press('ArrowRight');
  }
  await press('Check my choices', 'button');
  assert.match(await page.locator('.result').textContent(), /8 of 8/);
  await accessible(page, 'items sorted');

  await press('Next: Three habits to keep');
  await page.getByRole('link', { name: 'Take the skills assessment' }).waitFor();
  assert.deepEqual(page.problems, []);
});

test('module: exercises fit a phone after feedback is shown', async (t) => {
  const page = await open(t, 'module.html#check', PHONE);
  await page.getByRole('button', { name: 'Check my choices' }).click();
  await noSidewaysScroll(page, 'spot');
  await accessible(page, 'spot on phone');
  await page.goto(`${site.url}module.html#paste`);
  for (const input of await page.locator('input[value="leave"]').all()) await input.check();
  await page.getByRole('button', { name: 'Check my choices' }).click();
  await noSidewaysScroll(page, 'sort');
  await accessible(page, 'sort on phone');
});

test('assessment: missing answers are listed, and a full run gives a level and pathway', async (t) => {
  const page = await open(t, 'assessment.html', PHONE);
  const { questions } = await read('assessment');
  await page.getByRole('button', { name: 'See my level' }).click();
  assert.equal(await page.locator('.notice li').count(), 13);
  await accessible(page, 'missing answers');

  await page.getByRole('radio', { name: 'Finance analyst' }).check();
  // Everything right except the three questions on checking answers.
  for (const q of questions) await page.locator(`#${q.id} input`).nth(q.skill === 'checking' ? (q.answer + 1) % 4 : q.answer).check();
  await page.getByRole('button', { name: 'See my level' }).click();
  assert.equal(await page.locator('#level').textContent(), 'Your level: working');
  assert.equal(await page.evaluate(() => document.activeElement.id), 'level');
  assert.equal(await page.locator('.question .why p').count(), 12);
  assert.match(await page.locator('.outcome').textContent(), /9 of 12.*Finance analyst, starting at working level.*checking answers/s);
  await noSidewaysScroll(page, 'result');
  await accessible(page, 'result');

  await page.getByRole('link', { name: 'Open the working level' }).click();
  await page.locator('#analyst-working').waitFor();
});

test('assessment: a high score with weak data safety explains why it is held back', async (t) => {
  const page = await open(t, 'assessment.html');
  const { questions } = await read('assessment');
  await page.getByRole('radio', { name: 'Customer service adviser' }).check();
  for (const q of questions) await page.locator(`#${q.id} input`).nth(['q1', 'q5'].includes(q.id) ? (q.answer + 1) % 4 : q.answer).check();
  await page.getByRole('button', { name: 'See my level' }).click();
  assert.equal(await page.locator('#level').textContent(), 'Your level: working');
  assert.match(await page.locator('.outcome').textContent(), /at least two of the three data safety questions/);
  await accessible(page, 'held back');
});

test('assessment: start again clears the answers', async (t) => {
  const page = await open(t, 'assessment.html');
  const { questions } = await read('assessment');
  await page.getByRole('radio', { name: 'People manager' }).check();
  for (const q of questions) await page.locator(`#${q.id} input`).nth(q.answer).check();
  await page.getByRole('button', { name: 'See my level' }).click();
  assert.equal(await page.locator('#level').textContent(), 'Your level: confident');
  await page.getByRole('button', { name: 'Start again' }).click();
  assert.equal(await page.locator('input:checked').count(), 0);
  assert.equal(await page.locator('.outcome').isVisible(), false);
});

test('prompt library: search, filter, empty result, open and copy', async (t) => {
  const page = await open(t, 'prompts.html', DESKTOP, { permissions: ['clipboard-read', 'clipboard-write'] });
  assert.equal(await page.locator('.count').textContent(), '24 prompts shown');
  await page.getByLabel('Search prompts').fill('formula');
  await page.getByRole('radio', { name: 'Finance analysts' }).check();
  const shown = await page.locator('.prompt').count();
  assert.ok(shown > 0 && shown < 8);
  await page.getByLabel('Search prompts').fill('zzz');
  assert.match(await page.locator('.count').textContent(), /No prompts match/);
  await page.getByLabel('Search prompts').fill('');
  await page.locator('.prompt summary').first().press('Enter');
  await page.getByRole('button', { name: /Copy prompt/ }).first().press('Enter');
  await page.getByText('Copied. Replace the words in brackets.').waitFor();
  assert.match(await page.evaluate(() => navigator.clipboard.readText()), /Excel formula/);
  await accessible(page, 'open prompt');
});

test('dashboard: labelled synthetic, filters by role, and every chart has a table', async (t) => {
  const page = await open(t, 'measurement.html', PHONE);
  assert.ok(await page.locator('.synthetic').isVisible());
  assert.equal(await page.locator('figure').count(), 4);
  assert.equal(await page.locator('figure > .small', { hasText: 'Synthetic data.' }).count(), 4);
  for (const summary of await page.locator('.data summary').all()) await summary.click();
  assert.equal(await page.locator('figure table').count(), 4);
  await noSidewaysScroll(page, 'open tables');
  await accessible(page, 'open tables');
  await page.getByRole('radio', { name: 'People managers' }).check();
  assert.equal(await page.locator('.bar').count(), 3);
  await page.locator('.plot svg').waitFor();
  assert.equal(await page.locator('.plot path.trace').count(), 1);
});

test('menu: opens on a phone, closes with Escape and returns focus', async (t) => {
  const page = await open(t, 'index.html', PHONE);
  const button = page.getByRole('button', { name: 'Menu' });
  assert.equal(await page.locator('#nav').isVisible(), false);
  const [mark, menu] = [await page.locator('.mark').boundingBox(), await button.boundingBox()];
  assert.ok(menu.y < mark.y + mark.height, 'The menu button has dropped to a second line');
  await button.press('Enter');
  assert.ok(await page.locator('#nav').isVisible());
  await accessible(page, 'open menu');
  await page.keyboard.press('Escape');
  assert.equal(await page.locator('#nav').isVisible(), false);
  assert.ok(await button.evaluate((el) => el === document.activeElement));
});

test('skip link goes to the main content without breaking the page', async (t) => {
  for (const name of ['module', 'pathways']) {
    const page = await open(t, `${name}.html`);
    await page.keyboard.press('Tab');
    await page.keyboard.press('Enter');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'main');
    assert.deepEqual(page.problems, []);
  }
});

test('reduced motion: the wires do not animate, and they do otherwise', async (t) => {
  const animation = (page) => page.locator('.line').first().evaluate((el) => getComputedStyle(el, '::before').animationName);
  assert.equal(await animation(await open(t, 'index.html')), 'none');
  assert.equal(await animation(await open(t, 'index.html', DESKTOP, { reducedMotion: 'no-preference' })), 'pull');
});

test('champions guide prints on one side of A4', async (t) => {
  const page = await open(t, 'champions.html');
  const pdf = await page.pdf({ format: 'A4', margin: { top: '15mm', bottom: '15mm', left: '15mm', right: '15mm' } });
  assert.equal(pdf.toString('latin1').match(/\/Type\s*\/Page\b(?!s)/g).length, 1);
});

test('security policy does not block any part of the site', async (t) => {
  for (const name of PAGES) {
    const page = await open(t, `${name}.html`, DESKTOP, { bypassCSP: false });
    assert.deepEqual(page.problems, [], name);
  }
});

test('a page whose content fails to load says so', async (t) => {
  const page = await open(t, 'sources.html');
  await page.route('**/prompts.json', (route) => route.abort());
  await page.goto(`${site.url}prompts.html`);
  await page.getByRole('alert').waitFor();
});
