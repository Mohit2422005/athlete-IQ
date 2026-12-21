import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, Plugin } from 'vite';
import react from '@vitejs/plugin-react';

function spaPreviewFallback(): Plugin {
  return {
    name: 'spa-preview-fallback',
    configurePreviewServer(server) {
      server.middlewares.use((req, _res, next) => {
        const url = req.url?.split('?')[0] ?? '/';
        const isFileAsset =
          url.includes('/assets/') ||
          url.includes('/mediapipe/') ||
          url.endsWith('/sw.js') ||
          url.endsWith('/manifest.webmanifest') ||
          path.extname(url) !== '';
        if (!isFileAsset && fs.existsSync(path.resolve('dist/index.html'))) {
          req.url = '/index.html';
        }
        next();
      });
    },
  };
}

export default defineConfig({
  base: process.env.VITE_BASE_PATH ?? '/',
  plugins: [react(), spaPreviewFallback()],
  build: {
    outDir: 'dist',
    sourcemap: false,
  },
});
