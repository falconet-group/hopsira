import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../..', import.meta.url));
const api = process.env.API_INTERNAL_URL || 'http://127.0.0.1:3001';

export default defineConfig({
  plugins: [sveltekit()],
  envDir: root,
  envPrefix: 'PUBLIC_',
  server: {
    host: true,
    port: Number(process.env.WEB_PORT) || 3000,
    fs: { allow: [root] },
    // Same-origin API in development, as in production (server.js).
    proxy: { '/api': { target: api, changeOrigin: false } },
  },
});
