import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// The app and the static docs pages ship from one Pages site. Discover every
// generated HTML file so each one becomes a Rollup input.
function htmlInputs() {
  const inputs = { app: path.resolve('index.html') };
  const walk = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      if (entry.name.startsWith('.') || entry.name === 'assets') continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) walk(full);
      else if (entry.name.endsWith('.html')) {
        inputs[path.relative(process.cwd(), full).replace(/\.html$/, '').replace(/[\\/]/g, '-')] = full;
      }
    }
  };
  if (fs.existsSync('docs')) walk(path.resolve('docs'));
  return inputs;
}

export default defineConfig({
  build: { rollupOptions: { input: htmlInputs() } },
});
