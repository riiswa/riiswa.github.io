#!/usr/bin/env node
// Run after `astro build`:
//  1. every URL the old Hexo site served (scripts/legacy-urls.txt) exists in dist/;
//  2. every internal href/src in the built HTML points at a file in dist/.
import { readFile, readdir, stat } from 'node:fs/promises';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;

async function exists(urlPath) {
  const clean = decodeURIComponent(urlPath.split(/[?#]/)[0]);
  const target = join(dist, clean);
  try {
    const s = await stat(target);
    if (s.isDirectory()) {
      await stat(join(target, 'index.html'));
    }
    return true;
  } catch {
    return false;
  }
}

async function* htmlFiles(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) yield* htmlFiles(p);
    else if (entry.name.endsWith('.html')) yield p;
  }
}

const failures = [];

const legacy = (await readFile(new URL('./legacy-urls.txt', import.meta.url), 'utf8'))
  .split('\n')
  .map((l) => l.trim())
  .filter((l) => l && !l.startsWith('#'));
for (const url of legacy) {
  if (!(await exists(url))) failures.push(`legacy URL missing: ${url}`);
}

let links = 0;
for await (const file of htmlFiles(dist)) {
  // The old CodePen gallery and flow chart are kept as-is.
  if (file.includes('/projects/') || file.endsWith('scala-collection-flow-chart.html')) continue;
  const html = await readFile(file, 'utf8');
  const refs = [
    ...html.matchAll(/(?:href|src)="(\/(?!\/)[^"]*)"/g),
    // canonical, og:url, og:image: absolute URLs on this site
    ...html.matchAll(/(?:href|content)="https:\/\/warisradji\.com(\/[^"]*)"/g),
  ];
  for (const [, url] of refs) {
    links++;
    // Served by separate repositories (riiswa/resume, riiswa/ris) under the same domain.
    if (url.startsWith('/resume/') || url.startsWith('/ris/')) continue;
    if (!(await exists(url))) failures.push(`${file.replace(dist, '/')} → ${url}`);
  }
}

if (failures.length) {
  console.error(failures.join('\n'));
  console.error(`\n${failures.length} problem(s).`);
  process.exit(1);
}
console.log(`OK: ${legacy.length} legacy URLs present, ${links} internal links resolve.`);
