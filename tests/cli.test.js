import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtemp, mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { test } from 'node:test';

const cli = resolve('src/cli.js');

test('CLI shows help and version without writing files', () => {
  const help = spawnSync(process.execPath, [cli, '--help'], { encoding: 'utf8' });
  assert.equal(help.status, 0);
  assert.match(help.stdout, /Usage:/);
  const version = spawnSync(process.execPath, [cli, '--version'], { encoding: 'utf8' });
  assert.equal(version.status, 0);
  assert.match(version.stdout, /^1\.0\.0/);
});

test('CLI builds a fixture and reports actionable errors', async (t) => {
  const directory = await mkdtemp(join(tmpdir(), 'md-forge-cli-'));
  t.after(async () => {
    const { rm } = await import('node:fs/promises');
    await rm(directory, { recursive: true, force: true });
  });
  await mkdir(join(directory, 'content'));
  await writeFile(join(directory, 'content', 'index.md'), '# Hello');
  const built = spawnSync(process.execPath, [cli, 'build', 'content', '-o', 'public'], { cwd: directory, encoding: 'utf8' });
  assert.equal(built.status, 0, built.stderr);
  assert.match(built.stdout, /Built 1 pages/);
  const missing = spawnSync(process.execPath, [cli, 'build', 'missing'], { cwd: directory, encoding: 'utf8' });
  assert.equal(missing.status, 1);
  assert.match(missing.stderr, /Input directory does not exist/);
});
