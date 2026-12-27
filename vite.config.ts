import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/** Tells the offline keeper (public/sw.js) what is in this build: every file, and a fingerprint of what is in it. */
function keeper(): Plugin {
  let out = '';
  return {
    name: 'keeper',
    apply: 'build',
    configResolved(c) {
      out = resolve(c.root, c.build.outDir);
    },
    writeBundle() {
      const files: Record<string, string> = {};
      for (const f of (readdirSync(out, { recursive: true }) as string[]).map((f) => f.replace(/\\/g, '/')).sort()) {
        if (f === 'sw.js' || f.endsWith('.txt') || statSync(join(out, f)).isDirectory()) continue;
        files[f] = createHash('sha256').update(readFileSync(join(out, f))).digest('hex').slice(0, 12);
      }
      const sw = readFileSync(join(out, 'sw.js'), 'utf8');
      const filled = sw.replace('const FILES = {};', () => `const FILES = ${JSON.stringify(files)};`);
      if (filled === sw) throw new Error('keeper: no place for the list in sw.js');
      writeFileSync(join(out, 'sw.js'), filled);
    },
  };
}

export default defineConfig({
  // Relative paths, so the same build runs as the artifact and from a sub-path (GitHub Pages).
  base: './',
  plugins: [keeper()],
  // Only this machine is served. To open it on a phone on the same wifi: npm run dev -- --host
  server: { port: 3000 },
  build: {
    target: 'es2020',
  },
});
