import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  base: process.env.VITE_BASE ?? '/bible-study/',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['icons/icon.svg'],
      manifest: {
        name: 'Formação Bíblica',
        short_name: 'Formação Bíblica',
        description: 'Leitura e estudo da Bíblia, também sem internet.',
        lang: 'pt-BR',
        display: 'standalone',
        start_url: '.',
        scope: '.',
        background_color: '#FBF7EF',
        theme_color: '#92400E',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,woff,woff2,png,svg,bin}'],
        maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
        navigateFallback: 'index.html',
        runtimeCaching: [
          {
            // Hash da Bíblia: sempre tenta a rede (detecta atualização), usa o cache sem internet.
            urlPattern: ({ url }) => url.pathname.endsWith('/data/ara.bin.sha256'),
            handler: 'NetworkFirst',
            options: { cacheName: 'bible-hash', networkTimeoutSeconds: 4 },
          },
          {
            // Pacote da Bíblia quando não estiver no precache (ex.: build de teste).
            urlPattern: ({ url }) => url.pathname.endsWith('/data/ara.bin'),
            handler: 'CacheFirst',
            options: { cacheName: 'bible-data' },
          },
        ],
      },
    }),
  ],
});
