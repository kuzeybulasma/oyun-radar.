import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type ProxyOptions } from 'vite'

/** /api/roblox/<servis>/... isteklerini ilgili roblox.com alt alan adına yönlendirir (CORS'u aşar). */
function robloxProxy(service: 'games' | 'thumbnails' | 'apis'): ProxyOptions {
  return {
    target: `https://${service}.roblox.com`,
    changeOrigin: true,
    secure: true,
    rewrite: (path) => path.replace(new RegExp(`^/api/roblox/${service}`), ''),
    headers: { 'User-Agent': 'OyunRadar/1.0' },
  }
}

export default defineConfig({
  // Göreli yollar: derlenen site herhangi bir alt klasörden de çalışır
  base: './',
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api/roblox/games': robloxProxy('games'),
      '/api/roblox/thumbnails': robloxProxy('thumbnails'),
      '/api/roblox/apis': robloxProxy('apis'),
    },
  },
  build: {
    chunkSizeWarningLimit: 900,
  },
})
