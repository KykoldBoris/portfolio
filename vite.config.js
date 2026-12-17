import { defineConfig } from 'vite';

export default defineConfig({
  // Сайт живёт в корне https://mykola-apps.pages.dev/ (Cloudflare Pages), поэтому base = '/'
  base: '/',
  server: { host: '127.0.0.1', port: 5180 },
});
