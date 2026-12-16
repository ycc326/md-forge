import assert from 'node:assert/strict';
import { mkdtemp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { buildSite } from '../src/index.js';

async function fixture(t) {
  const directory = await mkdtemp(join(tmpdir(), 'md-forge-test-'));
  const input = join(directory, 'docs');
  await mkdir(join(input, 'guide'), { recursive: true });
  await writeFile(join(input, 'README.md'), '# Home\n\n[Guide](guide/README.md)');
  await writeFile(join(input, 'guide', 'README.md'), '---\ntitle: Guide\n---\n# Guide\n\n## First step\n\nA searchable phrase.');
  await writeFile(join(input, 'image.svg'), '<svg xmlns="http://www.w3.org/2000/svg"></svg>');
  t.after(async () => {
    const { rm } = await import('node:fs/promises');
    await rm(directory, { recursive: true, force: true });
  });
  return { directory, input };
}

test('builds linked HTML pages, copies assets and writes a search index', async (t) => {
  const { directory, input } = await fixture(t);
  const output = join(directory, 'public');
  const result = await buildSite({ input, output, title: 'Test Docs' });
  assert.equal(result.pages.length, 2);
  const home = await readFile(join(output, 'index.html'), 'utf8');
  assert.match(home, /href="guide\/index\.html"/);
  assert.match(home, /<h1>Home<\/h1>/);
  const guide = await readFile(join(output, 'guide', 'index.html'), 'utf8');
  assert.match(guide, /href="\.\.\/assets\/style\.css"/);
  assert.match(guide, /Guide · Test Docs/);
  const search = JSON.parse(await readFile(join(output, 'search-index.json'), 'utf8'));
  assert.equal(search.length, 2);
  assert.ok(await readdir(join(output, 'assets')));
  assert.ok(await readFile(join(output, 'image.svg')));
});

test('never overwrites an existing output directory', async (t) => {
  const { directory, input } = await fixture(t);
  const output = join(directory, 'public');
  await mkdir(output);
  await writeFile(join(output, 'keep.txt'), 'untouched');
  await assert.rejects(buildSite({ input, output }), /already exists/);
  assert.equal(await readFile(join(output, 'keep.txt'), 'utf8'), 'untouched');
});

test('rejects nested input and output directories', async (t) => {
  const { input } = await fixture(t);
  await assert.rejects(buildSite({ input, output: join(input, 'site') }), /must not contain/);
  await assert.rejects(buildSite({ input: join(input, 'docs'), output: input }), /must not contain/);
});
