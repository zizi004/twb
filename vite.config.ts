import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const src = fileURLToPath(new URL('./src', import.meta.url))

export default defineConfig({
  resolve: {
    alias: [
      { find: '@', replacement: src },
      ...(process.env.VITEST
        ? [{
            find: 'virtual:pwa-register/react',
            replacement: fileURLToPath(new URL('./src/test/pwa-register-mock.ts', import.meta.url)),
          }]
        : []),
    ],
  },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'offline.html'],
      manifest: {
        name: 'TWB Sound',
        short_name: 'TWB Sound',
        description: 'Find the sound. Hear the message. Grow in faith.',
        theme_color: '#100E0C',
        background_color: '#100E0C',
        display: 'standalone',
        start_url: '/',
        scope: '/',
        lang: 'en',
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // The app shell is cached. Audio files are left out on purpose.
        globPatterns: ['**/*.{js,css,html,svg,png,woff2,ico}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
      },
    }),
  ],
  // Tests stay on the built-in catalogue. A developer's .env must not call the live project.
  envDir: process.env.VITEST ? fileURLToPath(new URL('./src/test', import.meta.url)) : undefined,
  test: {
    environment: 'jsdom',
    setupFiles: './src/test/setup.ts',
    css: false,
  },
})
