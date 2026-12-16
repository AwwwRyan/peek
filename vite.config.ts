import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // One service worker of our own (src/sw.ts): offline app shell + push notifications.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false, // registered in src/main.tsx / src/lib/push.ts
      manifest: {
        name: 'Peek',
        short_name: 'Peek',
        description: 'Two cameras, one moment. Share what you’re up to with your close friends.',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        background_color: '#FFFBEF',
        theme_color: '#FFE14D',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      // Precache the app shell; woff2 only (every browser we support reads it, so the .woff copies are never fetched).
      injectManifest: { rollupFormat: 'iife', globPatterns: ['**/*.{js,css,html,woff2,svg,png,webmanifest}'] }, // classic worker at /sw.js
      devOptions: { enabled: true, type: 'module' },
    }),
  ],
  build: {
    // The Firestore SDK alone is ~505 kB and can't be split; everything of ours is far below this.
    chunkSizeWarningLimit: 550,
    rolldownOptions: {
      output: {
        // Libraries change rarely: own files, so a deploy of app code doesn't re-download them.
        codeSplitting: {
          groups: [
            { name: 'firestore', test: /node_modules[\\/]@firebase[\\/]firestore/, priority: 20 },
            // Not messaging/installations: push is loaded lazily (src/lib/push.ts), so it stays in its own chunk.
            { name: 'firebase', test: (id: string) => /node_modules[\\/](@?firebase|idb)/.test(id) && !/messaging|installations/.test(id), priority: 10 },
            { name: 'react', test: /node_modules[\\/](react|react-dom|react-router|scheduler|framer-motion|motion)/, priority: 10 },
          ],
        },
      },
    },
  },
})
