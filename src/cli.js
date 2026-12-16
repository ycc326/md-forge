#!/usr/bin/env node
import { createReadStream } from 'node:fs';
import { readFile, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from './index.js';

const HELP = `MD Forge — Markdown in, a thoughtful documentation site out.

Usage:
  md-forge build [INPUT] [-o DIR] [--title TITLE]
  md-forge serve [INPUT] [-o DIR] [--port PORT] [--title TITLE]

Options:
  -o, --output DIR  Output directory (default: site)
  -t, --title NAME  Site title (default: MD Forge)
  -p, --port PORT   Preview port (default: 4174)
  -h, --help        Show this help
  -v, --version     Show version

INPUT defaults to docs. For safety, build refuses to overwrite an existing
output directory. The preview server binds to 127.0.0.1.`;

function parseArguments(argv) {
  const options = { command: argv[0] || 'build', input: 'docs', output: 'site', title: 'MD Forge', port: 4174 };
  if (['-h', '--help'].includes(options.command)) options.command = 'help';
  if (['-v', '--version'].includes(options.command)) options.command = 'version';
  const args = argv.slice(1);
  let positionalConsumed = false;
  for (let index = 0; index < args.length; index += 1) {
    const argument = args[index];
    if (['-h', '--help'].includes(argument)) options.command = 'help';
    else if (['-o', '--output', '-t', '--title', '-p', '--port'].includes(argument)) {
      const value = args[++index];
      if (value === undefined) throw new Error(`${argument} requires a value`);
      if (['-o', '--output'].includes(argument)) options.output = value;
      else if (['-t', '--title'].includes(argument)) options.title = value;
      else options.port = Number(value);
    } else if (!argument.startsWith('-') && !positionalConsumed) {
      options.input = argument;
      positionalConsumed = true;
    } else throw new Error(`Unknown argument: ${argument}`);
  }
  if (!['build', 'serve', 'help', 'version'].includes(options.command)) throw new Error(`Unknown command: ${options.command}`);
  if (!Number.isInteger(options.port) || options.port < 1 || options.port > 65535) throw new Error('Port must be an integer between 1 and 65535');
  return options;
}

async function serve(options) {
  const result = await buildSite(options);
  const root = result.output;
  const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp', '.txt': 'text/plain; charset=utf-8' };
  const server = createServer(async (request, response) => {
    try {
      let pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
      if (pathname.endsWith('/')) pathname += 'index.html';
      const file = resolve(root, `.${pathname}`);
      if (!file.startsWith(`${root}${sep}`)) throw new Error('Invalid path');
      const info = await stat(file);
      if (!info.isFile()) throw new Error('Not a file');
      response.writeHead(200, { 'Content-Type': types[extname(file).toLowerCase()] || 'application/octet-stream', 'X-Content-Type-Options': 'nosniff' });
      createReadStream(file).pipe(response);
    } catch {
      response.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
      createReadStream(resolve(root, '404.html')).pipe(response);
    }
  });
  server.listen(options.port, '127.0.0.1', () => console.log(`MD Forge → http://127.0.0.1:${options.port}`));
  return server;
}

export async function main(argv = process.argv.slice(2)) {
  const options = parseArguments(argv);
  if (options.command === 'help') { console.log(HELP); return; }
  if (options.command === 'version') {
    const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
    console.log(manifest.version);
    return;
  }
  if (options.command === 'serve') return serve(options);
  const result = await buildSite(options);
  console.log(`Built ${result.pages.length} pages → ${result.output}`);
}

const isEntryPoint = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isEntryPoint) {
  main().catch((error) => { console.error(`md-forge: ${error.message}`); process.exitCode = 1; });
}
