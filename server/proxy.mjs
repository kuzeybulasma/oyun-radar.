// Üretim sunucusu: derlenmiş siteyi (dist/) sunar ve /api/roblox/* isteklerini Roblox'a iletir.
// Bağımlılık gerektirmez. Çalıştırma: npm run build && npm start   (PORT ortam değişkeni ile port seçilir)
import { createServer } from 'node:http'
import { readFile, stat } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
import { fileURLToPath } from 'node:url'

const PORT = Number(process.env.PORT ?? 8080)
const DIST = fileURLToPath(new URL('../dist/', import.meta.url))
const ALLOWED = { games: 'games.roblox.com', thumbnails: 'thumbnails.roblox.com', apis: 'apis.roblox.com' }
const CACHE_SECONDS = 30
const cache = new Map()

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
}

async function proxy(req, res, service, rest) {
  const host = ALLOWED[service]
  if (!host || req.method !== 'GET') {
    res.writeHead(404, { 'content-type': 'application/json' }).end('{"error":"bulunamadı"}')
    return
  }
  const url = `https://${host}${rest}`
  const hit = cache.get(url)
  if (hit && hit.until > Date.now()) {
    res.writeHead(hit.status, { 'content-type': hit.type, 'x-cache': 'HIT' }).end(hit.body)
    return
  }
  try {
    const upstream = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'OyunRadar/1.0' } })
    const body = Buffer.from(await upstream.arrayBuffer())
    const type = upstream.headers.get('content-type') ?? 'application/json'
    if (upstream.ok) cache.set(url, { status: upstream.status, type, body, until: Date.now() + CACHE_SECONDS * 1000 })
    res.writeHead(upstream.status, { 'content-type': type, 'cache-control': `public, max-age=${CACHE_SECONDS}` }).end(body)
  } catch {
    res.writeHead(502, { 'content-type': 'application/json' }).end('{"error":"Roblox API’sine ulaşılamadı"}')
  }
}

async function serveStatic(res, pathname) {
  const safe = normalize(decodeURIComponent(pathname)).replace(/^(\.\.[/\\])+/, '')
  let file = join(DIST, safe)
  try {
    if ((await stat(file)).isDirectory()) file = join(file, 'index.html')
  } catch {
    file = join(DIST, 'index.html')
  }
  try {
    const body = await readFile(file)
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream' }).end(body)
  } catch {
    res.writeHead(404).end('Bulunamadı')
  }
}

createServer((req, res) => {
  const { pathname, search } = new URL(req.url ?? '/', 'http://localhost')
  const m = /^\/api\/roblox\/(games|thumbnails|apis)(\/.*)$/.exec(pathname)
  if (m) return void proxy(req, res, m[1], m[2] + search)
  return void serveStatic(res, pathname)
}).listen(PORT, () => {
  console.log(`OyunRadar http://localhost:${PORT} adresinde çalışıyor`)
})
