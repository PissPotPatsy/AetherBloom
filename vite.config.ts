import { defineConfig } from 'vite';

export default defineConfig({
  // Relative paths, so the same build runs as the artifact and from a sub-path (GitHub Pages).
  base: './',
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: true,
  },
  build: {
    target: 'es2020',
  },
});
