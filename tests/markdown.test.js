import assert from 'node:assert/strict';
import { test } from 'node:test';
import { escapeHtml, markdownToHtml, parseFrontMatter, renderInline, safeHref, slugify } from '../src/markdown.js';

test('renders headings, unique slugs and inline formatting', () => {
  const { html, headings } = markdownToHtml('# Hello **world**\n\n## A *small* step\n## A *small* step');
  assert.match(html, /<h1 id="hello-world">Hello <strong>world<\/strong>/);
  assert.equal(headings[1].id, 'a-small-step');
  assert.equal(headings[2].id, 'a-small-step-2');
  assert.match(html, /<em>small<\/em>/);
  assert.equal(slugify('你好，Markdown！'), '你好-markdown');
});

test('escapes raw HTML and dangerous link schemes', () => {
  const { html } = markdownToHtml('<script>alert(1)</script>\n\n[bad](javascript:alert(1)) ![x](data:text/html,x)');
  assert.doesNotMatch(html, /<script>/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /<a href="#">bad<\/a>/);
  assert.match(html, /<img src="#"/);
  assert.equal(safeHref('HTTPS://example.com'), 'HTTPS://example.com');
  assert.equal(escapeHtml('"&'), '&quot;&amp;');
});

test('supports fenced code without evaluating its contents', () => {
  const { html } = markdownToHtml('```js\nif (a < b) {\n  alert("hi");\n}\n```');
  assert.match(html, /data-language="js"/);
  assert.match(html, /if \(a &lt; b\)/);
  assert.match(html, /class="copy-code"/);
  assert.doesNotMatch(html, /<script/);
});

test('renders lists, blockquotes, tables and horizontal rules', () => {
  const { html } = markdownToHtml('- one\n- **two**\n\n1. first\n2. second\n\n> quote\n>\n> - item\n\n| A | B |\n| :---: | ---: |\n| `x|y` | 2 |\n\n---');
  assert.match(html, /<ul><li>one<\/li><li><strong>two<\/strong><\/li><\/ul>/);
  assert.match(html, /<ol><li>first<\/li><li>second<\/li><\/ol>/);
  assert.match(html, /<blockquote><p>quote<\/p>/);
  assert.match(html, /<th style="text-align:center">A<\/th>/);
  assert.match(html, /<code>x\|y<\/code>/);
  assert.match(html, /<hr>/);
});

test('parses front matter and reports invalid input', () => {
  const parsed = parseFrontMatter('---\ntitle: Hello\ndescription: "A \\"quote\\""\n---\n# Body');
  assert.deepEqual(parsed.data, { title: 'Hello', description: 'A "quote"' });
  assert.equal(parsed.body, '# Body');
  assert.deepEqual(parseFrontMatter('# Plain'), { data: {}, body: '# Plain' });
  assert.throws(() => parseFrontMatter('---\nnot valid\n---\n'), /line 2/);
});

test('renders relative Markdown links and line breaks', () => {
  assert.equal(renderInline('[next](guide.md#part)'), '<a href="guide.html#part">next</a>');
  assert.equal(renderInline('one  \ntwo'), 'one<br>\ntwo');
  assert.equal(renderInline('`<tag>`'), '<code>&lt;tag&gt;</code>');
});
