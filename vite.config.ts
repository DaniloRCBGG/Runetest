import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';
import basicSsl from '@vitejs/plugin-basic-ssl';
import { VitePWA } from 'vite-plugin-pwa';

// No GitHub Pages o app fica em /<nome-do-repo>/; o workflow define BASE_PATH.
const base = process.env.BASE_PATH ?? '/';

export default defineConfig(({ mode }) => ({
  base,
  plugins: [
    react(),
    // HTTPS com certificado autoassinado: a câmera só abre em contexto seguro,
    // e no celular a página é aberta pelo IP da rede.
    mode !== 'test' && basicSsl({ name: 'leitor-patrimonio' }),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'Consultor de Patrimônios',
        short_name: 'Patrimônios',
        description: 'Leitura de etiquetas e consulta de bens patrimoniais pelo celular (demonstração).',
        lang: 'pt-BR',
        start_url: '.',
        scope: '.',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#fcf8f6',
        theme_color: '#5d2d2c',
        icons: [
          { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'pwa-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        // o worker de decodificação (ZXing) passa de 400 kB
        maximumFileSizeToCacheInBytes: 4 * 1024 * 1024,
        navigateFallback: 'index.html',
      },
    }),
  ],
  // Lightning CSS: CSS moderno (oklch, color-mix, aninhamento) com alternativas
  // geradas para navegadores de celular um pouco mais antigos.
  css: {
    transformer: 'lightningcss',
    lightningcss: {
      targets: { chrome: 100 << 16, safari: (15 << 16) | (4 << 8), firefox: 100 << 16, ios_saf: (15 << 16) | (4 << 8) },
    },
  },
  // o pacote 3D (three.js) é grande, mas só carrega quando um holograma aparece
  build: { cssMinify: 'lightningcss', chunkSizeWarningLimit: 1000 },
  server: { host: true },
  preview: { host: true },
  worker: { format: 'es' },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
}));
