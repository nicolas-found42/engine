// Shared harness for the QA suites: starts the app with Vite, drives system
// Chrome through playwright-core and exposes helpers around window.__QA.
import { createServer } from 'vite';
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export const OUT = path.join(ROOT, 'qa', 'out');
export const BASELINES = path.join(ROOT, 'qa', 'baselines');
export const VIEWPORT = { width: 1440, height: 900 };

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);

export function chromePath() {
  const found = CHROME_CANDIDATES.find((p) => fs.existsSync(p));
  if (!found) throw new Error('No Chrome/Chromium found. Set CHROME_PATH.');
  return found;
}

export function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
  return dir;
}

/** Start Vite on a free port and a browser; returns helpers + a close() function. */
export async function launch({ viewport = VIEWPORT, deviceScaleFactor = 1 } = {}) {
  const server = await createServer({
    root: ROOT,
    logLevel: 'error',
    server: { host: '127.0.0.1', port: 0, strictPort: false },
  });
  await server.listen();
  const address = server.httpServer.address();
  const baseUrl = `http://127.0.0.1:${address.port}`;

  const browser = await chromium.launch({
    executablePath: chromePath(),
    headless: true,
    args: [
      '--use-angle=metal',
      '--enable-gpu-rasterization',
      '--ignore-gpu-blocklist',
      '--enable-unsafe-swiftshader',
      '--hide-scrollbars',
      '--force-color-profile=srgb',
      '--disable-background-timer-throttling',
      '--disable-renderer-backgrounding',
    ],
  });
  const context = await browser.newContext({ viewport, deviceScaleFactor });
  const page = await context.newPage();

  const issues = { console: [], pageerrors: [], failed: [] };
  page.on('console', (msg) => {
    if (msg.type() === 'error' || msg.type() === 'warning') {
      issues.console.push(`[${msg.type()}] ${msg.text()}`);
    }
  });
  page.on('pageerror', (err) => issues.pageerrors.push(String(err.stack ?? err)));
  page.on('requestfailed', (req) => issues.failed.push(`${req.method()} ${req.url()} ${req.failure()?.errorText}`));
  page.on('response', (res) => {
    if (res.status() >= 400) issues.failed.push(`${res.status()} ${res.url()}`);
  });

  async function open(engineId, { qa = true, hideUI = true } = {}) {
    const params = new URLSearchParams();
    if (engineId) params.set('engine', engineId);
    if (qa) params.set('qa', '1');
    await page.goto(`${baseUrl}/?${params}`, { waitUntil: 'load' });
    await page.waitForFunction(() => window.__QA?.ready === true, null, { timeout: 60_000 });
    if (engineId) {
      await page.evaluate(() => {
        window.__QA.step(1.5); // settle registry/animations deterministically
      });
    }
    if (hideUI) await page.evaluate(() => window.__QA.setView({ hideUI: true }));
    return page;
  }

  async function close() {
    await browser.close();
    await server.close();
  }

  return { page, open, close, baseUrl, issues, browser };
}

export function report(title, rows) {
  const width = Math.max(...rows.map((r) => String(r[0]).length), 10);
  console.log(`\n${title}`);
  for (const [name, value, ok] of rows) {
    const mark = ok === undefined ? ' ' : ok ? '✓' : '✗';
    console.log(`  ${mark} ${String(name).padEnd(width)}  ${value}`);
  }
}

export function writeJson(file, data) {
  ensureDir(path.dirname(file));
  fs.writeFileSync(file, `${JSON.stringify(data, null, 2)}\n`);
}
