import { readFileSync, existsSync, statSync } from 'node:fs';
import { readdirSync } from 'node:fs';
import { join, relative } from 'node:path';

const SITE = new URL('../site/', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
}

function resolveLink(href, fromFile) {
  if (/^(https?:|mailto:|#|tel:)/.test(href)) return null;
  let p = href.split('#')[0].split('?')[0];
  if (!p) return null;
  if (p.startsWith('/')) {
    return join(SITE, p);
  }
  return join(fromFile, '..', p);
}

const problems = [];
const files = walk(SITE).filter((f) => !f.endsWith('404.html') && !f.includes('__probe'));
const width = (str) => [...str].reduce((n, ch) => n + (ch.codePointAt(0) > 0x2e80 ? 2 : 1), 0);
let checked = 0;

for (const file of files) {
  const html = readFileSync(file, 'utf8');
  const rel = relative(SITE, file).replace(/\\/g, '/');

  const h1s = html.match(/<h1[ >]/g) || [];
  if (h1s.length !== 1) problems.push(`${rel}: h1 count = ${h1s.length}`);

  const title = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || '';
  if (width(title) < 20 || width(title) > 70) problems.push(`${rel}: title width ${width(title)}`);

  const desc = (html.match(/<meta name="description" content="([^"]*)"/) || [])[1] || '';
  if (width(desc) < 70 || width(desc) > 180) problems.push(`${rel}: description width ${width(desc)}`);

  const canonical = (html.match(/<link rel="canonical" href="([^"]*)"/) || [])[1] || '';
  if (!canonical.endsWith('/')) problems.push(`${rel}: canonical missing trailing slash (${canonical})`);

  const alternates = [...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]*)"/g)];
  if (alternates.length !== 3) problems.push(`${rel}: hreflang count ${alternates.length}`);
  for (const [, , href] of alternates) {
    if (!href.endsWith('/')) problems.push(`${rel}: hreflang missing trailing slash ${href}`);
  }

  for (const match of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
    try {
      JSON.parse(match[1]);
    } catch (error) {
      problems.push(`${rel}: invalid JSON-LD (${error.message})`);
    }
  }

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const href = match[1];
    const target = resolveLink(href, file);
    if (!target) continue;
    checked += 1;
    if (!existsSync(target)) {
      problems.push(`${rel}: broken link ${href}`);
    }
  }
}

console.log(`checked ${files.length} pages, ${checked} internal links`);
if (problems.length) {
  console.log(`\n${problems.length} problem(s):`);
  problems.slice(0, 40).forEach((p) => console.log(' - ' + p));
  process.exitCode = 1;
} else {
  console.log('no problems found');
}
