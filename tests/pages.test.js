import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, readdir, access } from 'node:fs/promises';

const site = new URL('../site/', import.meta.url);
const pages = (await readdir(site)).filter((f) => f.endsWith('.html'));
const html = Object.fromEntries(await Promise.all(pages.map(async (f) => [f, await readFile(new URL(f, site), 'utf8')])));
const css = await readFile(new URL('css/style.css', site), 'utf8');

test('all the planned pages exist', () => {
  for (const f of ['index', 'pathways', 'module', 'assessment', 'prompts', 'facilitator', 'champions', 'measurement', 'sources']) assert.ok(html[`${f}.html`], f);
});

test('every page says that Northline is fictional and has language, title, skip link and main', () => {
  for (const [f, text] of Object.entries(html)) {
    assert.match(text, /<html lang="en-GB">/, f);
    assert.match(text, /<title>[^<]+<\/title>/, f);
    assert.match(text, /Northline is a fictional company/, f);
    assert.match(text, /<a class="skip" href="#main">/, f);
    assert.match(text, /<main id="main"/, f);
  }
});

test('the menu is the same on every page and marks the current one', () => {
  const nav = (text) => /<nav[\s\S]*?<\/nav>/.exec(text)[0].replace(' aria-current="page"', '');
  for (const [f, text] of Object.entries(html)) {
    assert.equal(nav(text), nav(html['index.html']), f);
    if (nav(text).includes(`href="${f}"`)) assert.match(text, new RegExp(`href="${f}" aria-current="page"`), f);
  }
});

test('local links and files exist', async () => {
  for (const [f, text] of Object.entries(html)) {
    for (const [, target] of text.matchAll(/(?:href|src)="([^"#:]+)(?:#[^"]*)?"/g)) {
      await assert.doesNotReject(access(new URL(target, site)), `${f} links to ${target}`);
    }
  }
});

test('nothing is loaded from another website', () => {
  for (const [f, text] of Object.entries(html)) {
    assert.ok(!/<(script|link|img)[^>]+(?:src|href)="(?:https?:)?\/\//.test(text), f);
    assert.match(text, /Content-Security-Policy" content="default-src 'self'"/, f);
  }
  assert.ok(!/url\(["']?(?:https?:)?\/\//.test(css));
});

test('the dashboard page is labelled synthetic in the page itself, not only by script', () => {
  assert.match(html['measurement.html'], /synthetic data/i);
});

test('animation only runs when the visitor has not asked for reduced motion', () => {
  const start = css.indexOf('@media (prefers-reduced-motion: no-preference)');
  assert.ok(start > 0);
  assert.ok(!/(?:^|[\s;{])(?:animation|transition|scroll-behavior)\s*:/.test(css.slice(0, start)), 'motion declared outside the media query');
});

const token = (name) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`, 'i').exec(css)?.[1];
function contrast(a, b) {
  const lum = (hex) => {
    const [r, g, bl] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

test('text colours meet 4.5 to 1 and control edges meet 3 to 1', () => {
  const text = [['ink', 'ground'], ['ink', 'panel'], ['ink', 'yellow'], ['ink-soft', 'ground'], ['ink-soft', 'panel'], ['panel', 'cabinet'], ['yellow', 'cabinet'], ['bad', 'panel'], ['link', 'ground'], ['link', 'panel'], ['ink', 'step-1'], ['ink', 'step-2'], ['panel', 'step-3']];
  const edges = [['edge', 'ground'], ['edge', 'panel'], ['blue', 'panel'], ['orange', 'panel'], ['green', 'panel'], ['yellow', 'ink']];
  for (const [pairs, min] of [[text, 4.5], [edges, 3]]) for (const [a, b] of pairs) {
    assert.ok(token(a) && token(b), `${a} or ${b} is missing`);
    assert.ok(contrast(token(a), token(b)) >= min, `${a} on ${b} is ${contrast(token(a), token(b)).toFixed(2)}`);
  }
});
