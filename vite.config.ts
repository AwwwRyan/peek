import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // One service worker of our own (src/sw.ts): push notifications now; phase g adds the manifest and offline caching.
    VitePWA({
      strategies: 'injectManifest',
      srcDir: 'src',
      filename: 'sw.ts',
      injectRegister: false, // registered in src/lib/push.ts
      manifest: false,
      injectManifest: { injectionPoint: undefined, rollupFormat: 'iife' }, // classic worker at /sw.js
      devOptions: { enabled: true, type: 'module' },
    }),
  ],
})
