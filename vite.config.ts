import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv, type Plugin, type ProxyOptions } from 'vite'

/** /api/<önek>/... isteklerini hedef alan adına yönlendirir (CORS'u aşar). */
function forward(prefix: string, host: string, steamKey?: string): ProxyOptions {
  return {
    target: `https://${host}`,
    changeOrigin: true,
    secure: true,
    headers: { 'User-Agent': 'OyunRadar/2.0' },
    rewrite: (path) => {
      const rest = path.replace(new RegExp(`^/api/${prefix}`), '')
      // Steam Web API anahtarı yalnızca sunucu tarafında eklenir; tarayıcıya hiç gelmez
      if (steamKey && host === 'api.steampowered.com') return `${rest}${rest.includes('?') ? '&' : '?'}key=${encodeURIComponent(steamKey)}`
      return rest
    },
  }
}

/** Geliştirme sunucusunda proxy'nin hazır olduğunu bildiren uç nokta: uygulama "Otomatik" modda bunu yoklar */
function healthEndpoint(): Plugin {
  return {
    name: 'oyunradar-health',
    configureServer(server) {
      server.middlewares.use('/api/health', (_req, res) => {
        res.setHeader('content-type', 'application/json')
        res.end(JSON.stringify({ ok: true, platforms: ['roblox', 'steam'] }))
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const steamKey = env.STEAM_API_KEY || undefined
  return {
    // Göreli yollar: derlenen site herhangi bir alt klasörden (ör. GitHub Pages) çalışır
    base: './',
    plugins: [react(), tailwindcss(), healthEndpoint()],
    server: {
      proxy: {
        '/api/roblox/games': forward('roblox/games', 'games.roblox.com'),
        '/api/roblox/thumbnails': forward('roblox/thumbnails', 'thumbnails.roblox.com'),
        '/api/roblox/apis': forward('roblox/apis', 'apis.roblox.com'),
        '/api/steam/api': forward('steam/api', 'api.steampowered.com', steamKey),
        '/api/steam/store': forward('steam/store', 'store.steampowered.com'),
      },
    },
    build: {
      chunkSizeWarningLimit: 1000,
    },
  }
})
