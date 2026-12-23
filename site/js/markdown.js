// A small Markdown reader for the guides: headings, paragraphs, lists, tables,
// bold and links. Everything is escaped first, so content cannot add HTML.

const escapeHtml = (s) => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function inline(text) {
  return escapeHtml(text)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (whole, label, url) =>
      /^(https:\/\/|[a-z0-9-]+\.html)/i.test(url) ? `<a href="${url}">${label}</a>` : whole);
}

const cells = (row) => row.replace(/^\||\|$/g, '').split('|').map((c) => c.trim());

function table(rows) {
  const head = cells(rows[0]);
  const th = head.map((c) => `<th role="columnheader" scope="col">${inline(c)}</th>`).join('');
  const body = rows.slice(2).map((row) =>
    `<tr role="row">${cells(row).map((c, i) => `<td role="cell" data-label="${escapeHtml(head[i])}"><span>${inline(c)}</span></td>`).join('')}</tr>`).join('');
  return `<table role="table" class="stack"><thead role="rowgroup"><tr role="row">${th}</tr></thead><tbody role="rowgroup">${body}</tbody></table>`;
}

function block(text) {
  const lines = text.split('\n');
  const heading = /^(#{1,3}) (.+)$/.exec(lines[0]);
  if (heading) {
    const level = heading[1].length;
    const html = `<h${level} id="${slug(heading[2])}">${inline(heading[2])}</h${level}>`;
    const rest = lines.slice(1).join('\n');
    return rest ? html + block(rest) : html;
  }
  if (lines[0].startsWith('|')) return table(lines);
  if (lines.every((l) => l.startsWith('- '))) return `<ul>${lines.map((l) => `<li>${inline(l.slice(2))}</li>`).join('')}</ul>`;
  if (lines.every((l) => /^\d+\. /.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\d+\. /, ''))}</li>`).join('')}</ol>`;
  return `<p>${inline(lines.join(' '))}</p>`;
}

export function renderMarkdown(source) {
  return source.trim().split(/\n\s*\n/).map(block).join('');
}
