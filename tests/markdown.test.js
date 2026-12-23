import test from 'node:test';
import assert from 'node:assert/strict';
import { renderMarkdown } from '../site/js/markdown.js';

test('headings get ids', () => {
  assert.equal(renderMarkdown('## Before the day'), '<h2 id="before-the-day">Before the day</h2>');
});
test('HTML in content is escaped', () => {
  const html = renderMarkdown('Hello <img src=x onerror=alert(1)>');
  assert.ok(!html.includes('<img'));
  assert.ok(html.includes('&lt;img'));
});
test('lists, numbered lists and bold', () => {
  assert.equal(renderMarkdown('- one\n- **two**'), '<ul><li>one</li><li><strong>two</strong></li></ul>');
  assert.equal(renderMarkdown('1. one\n2. two'), '<ol><li>one</li><li>two</li></ol>');
});
test('tables keep their roles and carry labels for small screens', () => {
  const html = renderMarkdown('| Start | Minutes |\n|---|---|\n| 0:00 | 10 |');
  assert.match(html, /<th role="columnheader" scope="col">Start<\/th>/);
  assert.match(html, /<td role="cell" data-label="Minutes"><span>10<\/span><\/td>/);
});
test('links allow https and relative addresses only', () => {
  assert.match(renderMarkdown('[a](https://example.org)'), /<a href="https:\/\/example.org">a<\/a>/);
  assert.ok(!renderMarkdown('[a](javascript:alert(1))').includes('<a '));
});
