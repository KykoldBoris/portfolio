import { defineConfig } from 'vite';

export default defineConfig({
  // Сайт живёт в корне https://kykoldboris.github.io/ (репозиторий KykoldBoris.github.io), поэтому base = '/'
  base: '/',
  server: { host: '127.0.0.1', port: 5180 },
});
