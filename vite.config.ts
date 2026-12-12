import { fileURLToPath, URL } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { loadEnv, type Plugin } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'
import { defineConfig } from 'vitest/config'

const devOrigins = new Set([
  'https://twbsound.netlify.app',
  'http://localhost:5173',
  'http://127.0.0.1:5173',
])

function socialSessionDev(): Plugin {
  return {
    name: 'twb-social-session',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0]
        if (path !== '/.netlify/functions/social-session') {
          next()
          return
        }
        const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined
        if (origin && devOrigins.has(origin)) {
          res.setHeader('access-control-allow-origin', origin)
          res.setHeader('access-control-allow-headers', 'authorization, content-type')
          res.setHeader('access-control-allow-methods', 'POST, OPTIONS')
        }
        if (req.method === 'OPTIONS') {
          res.statusCode = 204
          res.end()
          return
        }
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ message: 'Use POST.' }))
          return
        }
        void (async () => {
          const { exchangeSocialAccessToken } = await import('./netlify/functions/social-session.ts')
          const env = loadEnv(server.config.mode, server.config.root, '')
          const authorization = typeof req.headers.authorization === 'string' ? req.headers.authorization : undefined
          const result = await exchangeSocialAccessToken(authorization, {
            supabaseUrl: env.VITE_SUPABASE_URL,
            serviceRoleKey: env.SUPABASE_SERVICE_ROLE_KEY,
            auth0Domain: env.VITE_AUTH0_DOMAIN,
          })
          res.statusCode = result.statusCode
          res.setHeader('content-type', 'application/json')
          res.setHeader('cache-control', 'no-store')
          res.end(result.body)
        })().catch(() => {
          if (res.writableEnded) return
          res.statusCode = 500
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ message: 'This Google account could not be signed in.' }))
        })
      })
    },
  }
}

function recognizeHumDev(): Plugin {
  return {
    name: 'twb-recognize-hum',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = req.url?.split('?')[0]
        if (path !== '/.netlify/functions/recognize-hum') {
          next()
          return
        }
        const origin = typeof req.headers.origin === 'string' ? req.headers.origin : undefined
        if (origin && devOrigins.has(origin)) {
          res.setHeader('access-control-allow-origin', origin)
          res.setHeader('access-control-allow-headers', 'content-type')
          res.setHeader('access-control-allow-methods', 'POST, OPTIONS')
        }
        if (req.method === 'OPTIONS') {
          res.statusCode = 204
          res.end()
          return
        }
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ message: 'Use POST.' }))
          return
        }
        const chunks: Buffer[] = []
        req.on('data', (chunk: Buffer) => {
          chunks.push(chunk)
        })
        req.on('end', () => {
          void (async () => {
            const { recognizeHumming } = await import('./netlify/functions/recognize-hum.ts')
            const env = loadEnv(server.config.mode, server.config.root, '')
            const audio = Buffer.concat(chunks)
            const result = await recognizeHumming(audio, {
              host: env.ACRCLOUD_HOST,
              accessKey: env.ACRCLOUD_ACCESS_KEY,
              accessSecret: env.ACRCLOUD_ACCESS_SECRET,
            })
            res.statusCode = result.statusCode
            res.setHeader('content-type', 'application/json')
            res.setHeader('cache-control', 'no-store')
            res.end(result.body)
          })().catch(() => {
            if (res.writableEnded) return
            res.statusCode = 502
            res.setHeader('content-type', 'application/json')
            res.end(JSON.stringify({ message: 'The wider recognition service did not return a name.' }))
          })
        })
      })
    },
  }
}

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
    ...(process.env.VITEST ? [] : [socialSessionDev(), recognizeHumDev()]),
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
        globPatterns: ['**/*.{js,css,html,svg,png,jpg,woff2,ico}'],
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//, /^\/\.netlify\/functions\//],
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
