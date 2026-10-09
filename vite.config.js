import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Optional same-origin proxy: set VITE_API_URL=/api to route API calls through the dev server
    // (useful on ports the backend's CORS list doesn't include). Origin is stripped so Spring sees a same-origin call.
    proxy: {
      '/api': {
        target: process.env.VITE_PROXY_TARGET || 'http://localhost:8080',
        changeOrigin: true,
        configure: (proxy) => proxy.on('proxyReq', (req) => req.removeHeader('origin')),
      },
    },
  },
  build: { chunkSizeWarningLimit: 700 },
  // Pre-bundle deps used only by lazy routes so the dev server never reloads mid-session ("Outdated Optimize Dep")
  optimizeDeps: { include: ['recharts', 'react-leaflet', 'leaflet', 'axios', 'lucide-react', 'react-router-dom'] },
})
