const HTML_ESCAPES = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => HTML_ESCAPES[character]);
}

export function slugify(value) {
  return value.toLowerCase().trim()
    .replace(/<[^>]*>/g, '')
    .replace(/[^\p{Letter}\p{Number}]+/gu, '-')
    .replace(/^-+|-+$/g, '') || 'section';
}

export function safeHref(value) {
  const href = value.trim().replaceAll('&amp;', '&');
  if (/^(?:https?:|mailto:|#|\/|\.\.?\/)/i.test(href)) return href;
  if (/^[a-z][a-z\d+.-]*:/i.test(href)) return '#';
  return href;
}

function linkHref(href) {
  return escapeHtml(safeHref(href).replace(/\.(?:md|markdown)(?=($|[?#]))/i, '.html'));
}

export function renderInline(source) {
  const pattern = /(`+)([\s\S]+?)\1|!\[([^\]]*)\]\((\S+?)(?:\s+["']([^"']*)["'])?\)|\[([^\]]+)\]\((\S+?)(?:\s+["']([^"']*)["'])?\)|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|~~([\s\S]+?)~~|\*([^*\n]+)\*|_([^_\n]+)_/g;
  let result = '';
  let cursor = 0;
  const renderText = (value) => escapeHtml(value).replace(/ {2,}\n/g, '<br>\n').split('<br>\n').map((part) => part.replace(/\n/g, ' ')).join('<br>\n');
  for (const match of source.matchAll(pattern)) {
    result += renderText(source.slice(cursor, match.index));
    const [token, ticks, code, alt, imageUrl, imageTitle, text, url, title, strong, strongAlt, deleted, emphasis, emphasisAlt] = match;
    if (ticks) {
      result += `<code>${escapeHtml(code.trim())}</code>`;
    } else if (alt !== undefined) {
      const titleAttribute = imageTitle ? ` title="${escapeHtml(imageTitle)}"` : '';
      result += `<img src="${linkHref(imageUrl)}" alt="${escapeHtml(alt)}"${titleAttribute} loading="lazy">`;
    } else if (text !== undefined) {
      const titleAttribute = title ? ` title="${escapeHtml(title)}"` : '';
      result += `<a href="${linkHref(url)}"${titleAttribute}>${renderInline(text)}</a>`;
    } else if (strong !== undefined || strongAlt !== undefined) {
      result += `<strong>${renderInline(strong ?? strongAlt)}</strong>`;
    } else if (deleted !== undefined) {
      result += `<del>${renderInline(deleted)}</del>`;
    } else {
      result += `<em>${renderInline(emphasis ?? emphasisAlt)}</em>`;
    }
    cursor = match.index + token.length;
  }
  result += renderText(source.slice(cursor));
  return result;
}

function isTableDivider(line) {
  if (!line?.includes('|')) return false;
  const cells = line.trim().replace(/^\||\|$/g, '').split('|');
  return cells.every((cell) => /^\s*:?-{3,}:?\s*$/.test(cell));
}

function tableCells(line) {
  // Pipes inside inline code do not divide cells.
  const cells = [];
  let cell = '';
  let codeDelimiter = 0;
  for (let index = 0; index < line.length; index += 1) {
    if (line[index] === '`') {
      let end = index;
      while (line[end] === '`') end += 1;
      const length = end - index;
      codeDelimiter = codeDelimiter === length ? 0 : codeDelimiter || length;
      cell += line.slice(index, end);
      index = end - 1;
    } else if (line[index] === '|' && !codeDelimiter) {
      cells.push(cell.trim());
      cell = '';
    } else {
      cell += line[index];
    }
  }
  cells.push(cell.trim());
  if (cells[0] === '') cells.shift();
  if (cells.at(-1) === '') cells.pop();
  return cells;
}

function renderTable(lines, start) {
  const headers = tableCells(lines[start]);
  const divider = tableCells(lines[start + 1]);
  if (headers.length !== divider.length) return null;
  const alignment = divider.map((cell) => cell.startsWith(':') && cell.endsWith(':') ? 'center' : cell.endsWith(':') ? 'right' : cell.startsWith(':') ? 'left' : null);
  let end = start + 2;
  const rows = [];
  while (end < lines.length && lines[end].includes('|') && lines[end].trim()) {
    const cells = tableCells(lines[end]);
    if (cells.length !== headers.length) break;
    rows.push(cells);
    end += 1;
  }
  const attribute = (index) => alignment[index] ? ` style="text-align:${alignment[index]}"` : '';
  const head = headers.map((cell, index) => `<th${attribute(index)}>${renderInline(cell)}</th>`).join('');
  const body = rows.map((row) => `<tr>${row.map((cell, index) => `<td${attribute(index)}>${renderInline(cell)}</td>`).join('')}</tr>`).join('\n');
  return { html: `<div class="table-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`, end };
}

/** Convert a safe, practical subset of Markdown. Raw HTML is displayed as text. */
export function markdownToHtml(source) {
  const lines = source.replaceAll('\r\n', '\n').split('\n');
  const output = [];
  const headings = [];
  const slugs = new Map();
  let index = 0;
  let paragraph = [];

  const flushParagraph = () => {
    if (paragraph.length) output.push(`<p>${renderInline(paragraph.join('\n'))}</p>`);
    paragraph = [];
  };

  while (index < lines.length) {
    const line = lines[index];
    const fence = line.match(/^\s{0,3}(`{3,}|~{3,})\s*([^\s`]*)/);
    if (fence) {
      flushParagraph();
      const code = [];
      const marker = fence[1][0];
      const length = fence[1].length;
      index += 1;
      while (index < lines.length && !new RegExp(`^\\s{0,3}${marker}{${length},}\\s*$`).test(lines[index])) {
        code.push(lines[index]);
        index += 1;
      }
      if (index < lines.length) index += 1;
      const language = fence[2].replace(/[^\w+-]/g, '');
      output.push(`<pre${language ? ` data-language="${escapeHtml(language)}"` : ''}><code${language ? ` class="language-${escapeHtml(language)}"` : ''}>${escapeHtml(code.join('\n'))}</code><button class="copy-code" type="button" aria-label="复制代码">复制</button></pre>`);
      continue;
    }
    const heading = line.match(/^\s{0,3}(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (heading) {
      flushParagraph();
      const depth = heading[1].length;
      const text = heading[2];
      const base = slugify(text);
      const count = (slugs.get(base) || 0) + 1;
      slugs.set(base, count);
      const id = count === 1 ? base : `${base}-${count}`;
      headings.push({ depth, text, id });
      output.push(`<h${depth} id="${id}">${renderInline(text)}<a class="heading-anchor" href="#${id}" aria-label="链接到此节">#</a></h${depth}>`);
      index += 1;
      continue;
    }
    if (isTableDivider(lines[index + 1])) {
      const table = renderTable(lines, index);
      if (table) {
        flushParagraph();
        output.push(table.html);
        index = table.end;
        continue;
      }
    }
    if (/^\s*(?:([-+*])\s+|(\d+)[.)]\s+)/.test(line)) {
      flushParagraph();
      const ordered = /^\s*\d+[.)]\s+/.test(line);
      const items = [];
      const itemPattern = ordered ? /^\s*\d+[.)]\s+/ : /^\s*[-+*]\s+/;
      while (index < lines.length && itemPattern.test(lines[index])) {
        const item = [lines[index].replace(itemPattern, '')];
        index += 1;
        while (index < lines.length && /^\s{2,}\S/.test(lines[index]) && !itemPattern.test(lines[index])) {
          item.push(lines[index].trim());
          index += 1;
        }
        items.push(`<li>${renderInline(item.join('\n'))}</li>`);
      }
      output.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    if (/^\s*>/.test(line)) {
      flushParagraph();
      const quote = [];
      while (index < lines.length && /^\s*>/.test(lines[index])) {
        quote.push(lines[index].replace(/^\s*>\s?/, ''));
        index += 1;
      }
      const rendered = markdownToHtml(quote.join('\n'));
      output.push(`<blockquote>${rendered.html}</blockquote>`);
      continue;
    }
    if (/^\s{0,3}((\*\s*){3,}|(-\s*){3,}|(_\s*){3,})$/.test(line)) {
      flushParagraph();
      output.push('<hr>');
    } else if (!line.trim()) {
      flushParagraph();
    } else {
      paragraph.push(line);
    }
    index += 1;
  }
  flushParagraph();
  return { html: output.join('\n'), headings };
}

export function parseFrontMatter(source) {
  if (!source.startsWith('---\n') && !source.startsWith('---\r\n')) return { data: {}, body: source };
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?/);
  if (!match) return { data: {}, body: source };
  const data = {};
  for (const [lineNumber, line] of match[1].split(/\r?\n/).entries()) {
    if (!line.trim() || line.trimStart().startsWith('#')) continue;
    const pair = line.match(/^([\w-]+):\s*(.*)$/);
    if (!pair) throw new Error(`Invalid front matter on line ${lineNumber + 2}: expected "key: value"`);
    let value = pair[2];
    if (value.startsWith('"') || value.startsWith("'")) {
      try {
        value = value.startsWith('"') ? JSON.parse(value) : value.slice(1, -1).replaceAll("''", "'");
      } catch {
        throw new Error(`Invalid quoted value for front matter key "${pair[1]}"`);
      }
    }
    data[pair[1]] = value;
  }
  return { data, body: source.slice(match[0].length) };
}
