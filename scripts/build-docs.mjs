// Build the static docs site from the Markdown sources in docs/.
// Every page shares the garage-inspired shell and relative URLs, so the same
// files work at /docs/ locally and at /engine/docs/ on GitHub Pages.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DOCS = path.join(ROOT, 'docs');
const NAV = [
  ['index.html', 'DOCS'],
  ['quick-start-app.html', 'QUICK START · APP'],
  ['quick-start-embed.html', 'QUICK START · EMBED'],
  ['learn.html', 'LEARN'],
  ['guides/add-an-engine.html', 'GUIDE · ADD AN ENGINE'],
  ['guides/run-the-qa-suite.html', 'GUIDE · RUN QA'],
  ['guides/verify-a-model-visually.html', 'GUIDE · VISUAL REVIEW'],
  ['guides/deploy-to-pages.html', 'GUIDE · DEPLOY'],
  ['reference/index.html', 'REFERENCE'],
  ['../index.html', 'APP'],
];

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith('.') || entry.name === 'assets') continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else if (entry.name.endsWith('.md') && entry.name !== 'GLOSSARY.md') out.push(full);
  }
  return out;
}

function rel(fromFile, target) {
  let r = path.relative(path.dirname(fromFile), path.join(DOCS, target)).split(path.sep).join('/');
  if (!r.startsWith('.')) r = `./${r}`;
  return r;
}

function inline(text, page) {
  const tokens = [];
  let s = String(text).replace(/`([^`]+)`/g, (_, code) => {
    tokens.push(`<code>${esc(code)}</code>`);
    return `\u0000${tokens.length - 1}\u0000`;
  });
  s = esc(s);
  s = s.replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, url) => {
    const href = url.startsWith('http') || url.startsWith('#') ? url : rel(page.file, url);
    return `<a href="${href}">${label}</a>`;
  });
  s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  return s.replace(/\u0000(\d+)\u0000/g, (_, i) => tokens[Number(i)]);
}

function render(md, page) {
  const lines = md.split(/\r?\n/);
  const html = [];
  let para = [];
  let list = null;
  const flushPara = () => {
    if (para.length) {
      html.push(`<p>${inline(para.join(' '), page)}</p>`);
      para = [];
    }
  };
  const flushList = () => {
    if (list) {
      html.push(`<${list.tag}>${list.items.map((i) => `<li>${inline(i, page)}</li>`).join('')}</${list.tag}>`);
      list = null;
    }
  };
  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    if (line.startsWith('```')) {
      flushPara(); flushList();
      const info = line.slice(3).trim().split(/\s+/);
      const lang = info[0] || 'text';
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith('```')) body.push(lines[i++]);
      const pre = `<pre><code class="language-${esc(lang)}">${esc(body.join('\n'))}</code></pre>`;
      html.push(info.includes('fold') ? `<details class="fold"><summary>Show code</summary>${pre}</details>` : pre);
      continue;
    }
    if (line.startsWith(':::aside')) {
      flushPara(); flushList();
      const body = [];
      i += 1;
      while (i < lines.length && !lines[i].startsWith(':::')) body.push(lines[i++]);
      html.push(`<details class="aside"><summary>Detail — safe to skip on first read</summary>${render(body.join('\n'), page)}</details>`);
      continue;
    }
    const heading = /^(#{1,3})\s+(.+)$/.exec(line);
    if (heading) {
      flushPara(); flushList();
      const level = heading[1].length;
      const text = heading[2];
      const id = slug(text);
      page.anchors.add(id);
      html.push(`<h${level} id="${id}">${inline(text, page)}</h${level}>`);
      continue;
    }
    const bullet = /^-\s+(.+)$/.exec(line);
    const numbered = /^\d+\.\s+(.+)$/.exec(line);
    if (bullet || numbered) {
      flushPara();
      const tag = bullet ? 'ul' : 'ol';
      if (!list || list.tag !== tag) { flushList(); list = { tag, items: [] }; }
      list.items.push((bullet || numbered)[1]);
      continue;
    }
    if (/^<\/?[a-zA-Z][^>]*>/.test(line.trim())) {
      flushPara(); flushList();
      html.push(line);
      continue;
    }
    if (!line.trim()) { flushPara(); flushList(); continue; }
    para.push(line.trim());
  }
  flushPara(); flushList();
  return html.join('\n');
}

function shell(page, content) {
  const nav = NAV.map(([target, label]) => {
    const active = rel(page.file, target) === rel(page.file, page.target);
    return `<a class="nav-item${active ? ' active' : ''}" href="${rel(page.file, target)}">${label}</a>`;
  }).join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(page.title)} · Test Cell 07 Docs</title>
<link rel="stylesheet" href="${rel(page.file, 'assets/docs.css')}">
<script type="module" src="${rel(page.file, 'assets/docs.js')}"></script>
</head>
<body class="garage">
<div class="stripe" aria-hidden="true"></div>
<header class="docs-topbar">
  <div class="docs-brand"><span class="bolt">✳</span><span>PRECISION DYNAMICS <b>/ DOCS</b></span></div>
  <nav class="docs-nav" aria-label="Documentation">${nav}</nav>
</header>
<main class="workbench">
  <div class="page-meta"><span>${esc(page.section)}</span><span>${esc(page.title)}</span></div>
  <article class="doc-panel">${content}</article>
  <footer class="doc-footer">TEST CELL 07 · PROCEDURAL ENGINE CATALOGUE · <a href="${rel(page.file, 'GLOSSARY.md')}">GLOSSARY</a></footer>
</main>
</body>
</html>
`;
}

const pages = [];
const urlSet = new Set();
for (const source of walk(DOCS)) {
  const md = fs.readFileSync(source, 'utf8');
  const title = /^#\s+(.+)$/m.exec(md)?.[1] ?? path.basename(source, '.md');
  const target = path.relative(DOCS, source).replace(/\.md$/, '.html').split(path.sep).join('/');
  const file = path.join(DOCS, target);
  const page = { source, file, target, title, section: target.split('/')[0].toUpperCase(), anchors: new Set() };
  const body = render(md, page);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, shell(page, body));
  pages.push(page);
  urlSet.add(target);
  for (const anchor of page.anchors) urlSet.add(`${target}#${anchor}`);
}

// Aliases for URLs that moved; each stays live forever.
const redirectsPath = path.join(DOCS, 'redirects.json');
const redirects = fs.existsSync(redirectsPath) ? JSON.parse(fs.readFileSync(redirectsPath, 'utf8')) : {};
for (const [from, to] of Object.entries(redirects)) {
  if (!urlSet.has(to)) throw new Error(`redirect target not published: ${from} -> ${to}`);
  const file = path.join(DOCS, from);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `<!doctype html><meta charset="utf-8"><title>Redirect · Test Cell 07 Docs</title><meta http-equiv="refresh" content="0; url=${rel(file, to)}"><link rel="stylesheet" href="${rel(file, 'assets/docs.css')}"><body class="garage"><main class="workbench"><article class="doc-panel"><h1>Moved</h1><p>This page moved to <a href="${rel(file, to)}">${esc(to)}</a>.</p></article></main></body>`);
  urlSet.add(from);
}

fs.writeFileSync(path.join(DOCS, 'urls.txt'), [...urlSet].sort().join('\n') + '\n');
console.log(`built ${pages.length} pages, ${urlSet.size} published URLs`);
