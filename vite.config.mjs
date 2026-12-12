import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

function serveStore(server) {
  server.middlewares.use((request, _response, next) => {
    if (/^\/store(?:\?|$)/.test(request.url)) request.url = request.url.replace('/store', '/store.html');
    next();
  });
}

export default defineConfig({
  base: './',
  plugins: [react(), { name: 'theme-store-route', configureServer: serveStore, configurePreviewServer: serveStore }],
  build: {
    rolldownOptions: {
      input: ['index.html', 'store.html'].map(file => fileURLToPath(new URL(file, import.meta.url))),
    },
  },
});
