import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { filterPrompts } from '../site/js/search.js';

const { prompts } = JSON.parse(await readFile(new URL('../site/content/prompts.json', import.meta.url)));

test('no search and no role returns everything', () => {
  assert.equal(filterPrompts(prompts, {}).length, 24);
  assert.equal(filterPrompts(prompts, { query: '   ', role: 'all' }).length, 24);
});
test('role filter returns that role only', () => {
  const found = filterPrompts(prompts, { role: 'analyst' });
  assert.equal(found.length, 8);
  assert.ok(found.every((p) => p.role === 'analyst'));
});
test('search ignores case and accents', () => {
  const upper = filterPrompts(prompts, { query: 'FORMULA' });
  assert.ok(upper.length > 0);
  assert.deepEqual(upper, filterPrompts(prompts, { query: 'fórmula' }));
});
test('every word must match, in any field', () => {
  assert.deepEqual(filterPrompts(prompts, { query: 'complaint refund' }).map((p) => p.id), ['adv-complaint']);
});
test('search and role work together', () => {
  assert.equal(filterPrompts(prompts, { query: 'complaint refund', role: 'manager' }).length, 0);
});
test('symbols are treated as plain text', () => {
  assert.doesNotThrow(() => filterPrompts(prompts, { query: '[(*' }));
});
