// Documentation checks: examples, coverage, cross-links, links, redirects.
// Runs on the Markdown sources; all failures are reported before exit.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(ROOT, 'docs');
const failures = [];
const notes = [];

const walk = (dir, out = []) => {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'assets') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.md') && entry.name !== 'GLOSSARY.md') out.push(full);
  }
  return out;
};
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sources = walk(DOCS);
const read = (f) => fs.readFileSync(f, 'utf8');
const relDoc = (f) => path.relative(DOCS, f).split(path.sep).join('/');
const htmlFor = (md) => relDoc(md).replace(/\.md$/, '.html');

const anchors = new Map();
const pages = new Set();
for (const file of sources) {
  const page = htmlFor(file);
  pages.add(page);
  anchors.set(page, new Set([...read(file).matchAll(/^#{1,3}\s+(.+)$/gm)].map((m) => slug(m[1]))));
}

// ---- 1. Examples -------------------------------------------------------
const temp = path.join(ROOT, '.docs-example.mjs');
let examples = 0;
for (const file of sources) {
  const lines = read(file).split(/\r?\n/);
  for (let i = 0; i < lines.length; i += 1) {
    if (!lines[i].startsWith('```')) continue;
    const flags = lines[i].slice(3).trim().split(/\s+/);
    if (flags[0] !== 'js') continue;
    const body = [];
    i += 1;
    while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++]);
    if (!body.join('').trim()) continue;
    examples += 1;
    fs.writeFileSync(temp, body.join('\n') + '\n');
    try {
      if (flags.includes('run')) execFileSync(process.execPath, [temp], { cwd: ROOT, stdio: 'pipe' });
      else execFileSync(process.execPath, ['--check', temp], { cwd: ROOT, stdio: 'pipe' });
    } catch (err) {
      failures.push(`example ${relDoc(file)}:${i + 1} failed: ${String(err.stderr || err).split('\n')[0]}`);
    }
  }
}
if (fs.existsSync(temp)) fs.unlinkSync(temp);
notes.push(`checked ${examples} JavaScript examples`);

// ---- 2. Coverage -------------------------------------------------------
const sourceExports = new Set();
const exportFiles = [
  'src/kit/geometry.js', 'src/kit/materials.js', 'src/kit/parts.js',
  'src/engines/index.js', 'qa/lib.mjs',
];
for (const file of exportFiles) {
  const text = read(path.join(ROOT, file));
  for (const m of text.matchAll(/^export\s+(?:async\s+)?(?:function|class|const)\s+([A-Za-z_$][\w$]*)/gm)) sourceExports.add(m[1]);
  for (const m of text.matchAll(/^export\s*\{([^}]+)\}/gm)) {
    for (const name of m[1].split(',')) {
      const n = name.trim().split(/\s+as\s+/).pop();
      if (n) sourceExports.add(n);
    }
  }
}
// Public contract entries with no `export` keyword in their defining file.
for (const name of ['meta', 'create', 'update', 'mechanismCheck', 'measureFiringOrder', 'eventIndex', 'exhaustOutlets', 'dispose']) sourceExports.add(name);
const qaBlock = /window\.__QA\s*=\s*\{([\s\S]*?)\n\};/.exec(read(path.join(ROOT, 'src/main.js')))?.[1] ?? '';
for (const m of qaBlock.matchAll(/^\s{2}(?:get\s+)?([A-Za-z_$][\w$]*)/gm)) sourceExports.add(m[1]);
const pkg = JSON.parse(read(path.join(ROOT, 'package.json')));
for (const script of Object.keys(pkg.scripts)) sourceExports.add(`npm run ${script}`);
sourceExports.add('deploy.yml');
sourceExports.add('window.__QA');
sourceExports.add('ready');

const entries = new Map();
for (const file of sources.filter((f) => f.includes(`${path.sep}reference${path.sep}`))) {
  const text = read(file);
  for (const m of text.matchAll(/^##\s+(.+)$/gm)) {
    const name = m[1].trim().replace(/`/g, '').replace(/\(\)$/, '');
    if (entries.has(name)) failures.push(`duplicate entry: ${name}`);
    entries.set(name, { file, index: m.index, text });
  }
}
for (const name of [...sourceExports].sort()) {
  if (!entries.has(name)) failures.push(`missing reference entry for export: ${name}`);
}
for (const name of [...entries.keys()].sort()) {
  if (!sourceExports.has(name)) failures.push(`entry names no public export: ${name}`);
}
notes.push(`${sourceExports.size} exports, ${entries.size} reference entries`);

// Every entry links to Learn.
for (const [name, entry] of entries) {
  const section = entry.text.slice(entry.index, entry.text.indexOf('\n## ', entry.index + 1) === -1 ? undefined : entry.text.indexOf('\n## ', entry.index + 1));
  if (!/learn\.html#/.test(section)) failures.push(`entry ${name} has no Learn link`);
}

// ---- 3. Cross-links ----------------------------------------------------
const learnGuides = sources.filter((f) => /(^|\/)(learn\.md|guides\/|quick-start-)/.test(relDoc(f)));
const stripFences = (text) => text.replace(/```[\s\S]*?```/g, '').replace(/:::aside[\s\S]*?:::/g, '');
const names = [...sourceExports].sort((a, b) => b.length - a.length);
for (const file of learnGuides) {
  let text = stripFences(read(file));
  for (const name of names) {
    const linked = new RegExp(`\\[\\\`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\(\\))?\\\`\\]\\([^)]+\\)`, 'g');
    text = text.replace(linked, '');
  }
  for (const name of names) {
    const bare = new RegExp(`\\\`${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(\\(\\))?\\\``, 'g');
    if (bare.test(text)) failures.push(`unlinked export mention in ${relDoc(file)}: ${name}`);
  }
}
notes.push(`checked export links in ${learnGuides.length} Learn/Guide pages`);

// ---- 4. Links ----------------------------------------------------------
let links = 0;
for (const file of sources) {
  const text = stripFences(read(file));
  for (const m of text.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
    const url = m[1];
    if (/^https?:/.test(url)) continue;
    links += 1;
    const [pagePart, anchor] = url.split('#');
    if (!pagePart) {
      if (anchor && !anchors.get(htmlFor(file))?.has(anchor)) failures.push(`bad local anchor ${url} in ${relDoc(file)}`);
      continue;
    }
    if (pagePart.endsWith('.md')) {
      if (!fs.existsSync(path.join(DOCS, pagePart))) failures.push(`missing file ${url} in ${relDoc(file)}`);
      continue;
    }
    const target = pagePart.startsWith('reference/') || pagePart.startsWith('guides/') || pagePart.endsWith('.html')
      ? pagePart
      : `${pagePart}.html`;
    if (!pages.has(target) && !fs.existsSync(path.join(DOCS, target))) {
      failures.push(`missing page ${url} in ${relDoc(file)}`);
      continue;
    }
    if (anchor && !anchors.get(target)?.has(anchor)) failures.push(`missing anchor ${url} in ${relDoc(file)}`);
  }
}
notes.push(`checked ${links} internal links`);

// ---- 5. Redirects ------------------------------------------------------
const published = new Set(fs.readFileSync(path.join(DOCS, 'urls.txt'), 'utf8').trim().split('\n').filter(Boolean));
const redirects = JSON.parse(read(path.join(DOCS, 'redirects.json')));
for (const [from, to] of Object.entries(redirects)) {
  if (!published.has(to)) failures.push(`redirect target not published: ${from} -> ${to}`);
  if (!fs.existsSync(path.join(DOCS, from))) failures.push(`redirect page not built: ${from}`);
}
for (const url of published) {
  const [pagePart, anchor] = url.split('#');
  if (!pages.has(pagePart) && !fs.existsSync(path.join(DOCS, pagePart))) failures.push(`published URL has no page: ${pagePart}`);
  if (anchor && !anchors.get(pagePart)?.has(anchor)) failures.push(`published anchor has no heading: ${url}`);
}
notes.push(`checked ${published.size} published URLs and ${Object.keys(redirects).length} redirects`);

for (const note of notes) console.log(`  · ${note}`);
if (failures.length) {
  console.log(`\nFAILED (${failures.length}):`);
  for (const f of failures) console.log(`  - ${f}`);
  process.exit(1);
}
console.log('\nPASS');
