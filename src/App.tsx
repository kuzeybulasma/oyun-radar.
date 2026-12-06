import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Plus, Radar, RefreshCw, Wifi, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { AddGameModal } from './components/AddGameModal'
import { GameDetail } from './components/GameDetail'
import { OverviewBento } from './components/OverviewBento'
import { SearchBar } from './components/SearchBar'
import { DetailSkeleton } from './components/ui/Skeleton'
import { Watchlist } from './components/Watchlist'
import { useDashboard, withStats, type GameWithStats } from './hooks/useDashboard'
import { cn, fmtHour } from './lib/format'
import { loadGames, type DataMode } from './services/gameApi'

/** Adres çubuğundaki #oyun-<universeId> ile detay görünümü açılır */
function readRoute(): number | null {
  const m = /^#oyun-(\d+)$/.exec(window.location.hash)
  return m ? Number(m[1]) : null
}

const pageTransition = {
  initial: { opacity: 0, y: 16, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -12, filter: 'blur(6px)' },
  transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const },
}

export default function App() {
  const dash = useDashboard()
  const [route, setRoute] = useState<number | null>(readRoute)
  const [modalOpen, setModalOpen] = useState(false)
  const [extra, setExtra] = useState<GameWithStats | null>(null)
  const [extraLoading, setExtraLoading] = useState(false)

  useEffect(() => {
    const onHash = () => {
      setRoute(readRoute())
      window.scrollTo({ top: 0, behavior: 'smooth' })
    }
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const open = useCallback((universeId: number) => {
    window.location.hash = `oyun-${universeId}`
  }, [])
  const back = useCallback(() => {
    history.pushState(null, '', window.location.pathname + window.location.search)
    setRoute(null)
  }, [])

  // İzleme listesinde olmayan bir oyun açıldıysa ayrıca yüklenir
  const inList = route !== null ? dash.games.find((g) => g.universeId === route) : undefined
  useEffect(() => {
    if (route === null || inList) return
    let cancelled = false
    setExtraLoading(true)
    loadGames([route], dash.mode).then((res) => {
      if (cancelled) return
      setExtra(res.data[0] ? withStats(res.data[0]) : null)
      setExtraLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [route, inList, dash.mode])

  const detail = inList ?? (extra?.universeId === route ? extra : null)
  const followed = route !== null && dash.watchIds.includes(route)

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#09090B] text-zinc-100">
      <Backdrop />

      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#09090B]/70 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button onClick={back} className="flex items-center gap-2.5" aria-label="Ana panel">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-violet-500 to-cyan-500 shadow-[0_0_24px_-4px_rgba(139,92,246,0.9)]">
              <Radar className="size-5 text-white" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-white">
              Oyun<span className="text-cyan-300">Radar</span>
            </span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <ModeToggle mode={dash.mode} onChange={dash.setMode} />
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setModalOpen(true)}
              className="flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-3 font-medium text-white shadow-[0_0_24px_-6px_rgba(139,92,246,1)] hover:bg-violet-500 sm:px-4"
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Oyun Takip Et</span>
            </motion.button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 pb-20 sm:px-6">
        <StatusBar mode={dash.mode} usedMode={dash.usedMode} error={dash.error} updatedAt={dash.updatedAt} onRetry={() => void dash.refresh(true)} />

        <AnimatePresence mode="wait">
          {route === null ? (
            <motion.div key="panel" {...pageTransition}>
              <section className="pt-10 sm:pt-14">
                <motion.p
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/5 px-3 py-1 text-xs text-emerald-300"
                >
                  <span className="size-1.5 rounded-full bg-emerald-400" /> Roblox oyunları için canlı takip
                </motion.p>
                <motion.h1
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.05 }}
                  className="mt-4 max-w-3xl text-balance text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[1.05] tracking-tight text-white"
                >
                  Hangi oyun yükseliyor, hangisi soluyor? Hepsi tek ekranda.
                </motion.h1>
                <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-6 max-w-3xl">
                  <SearchBar
                    mode={dash.mode}
                    watchIds={dash.watchIds}
                    onOpen={(s) => open(s.universeId)}
                    onFollow={dash.follow}
                  />
                </motion.div>
              </section>

              <section className="mt-10" aria-label="Özet">
                <OverviewBento games={dash.games} loading={dash.loading} onOpen={(g) => open(g.universeId)} />
              </section>

              <Watchlist
                games={dash.games}
                loading={dash.loading}
                onOpen={(g) => open(g.universeId)}
                onRemove={dash.unfollow}
                onAdd={() => setModalOpen(true)}
              />
            </motion.div>
          ) : (
            <motion.div key={`oyun-${route}`} {...pageTransition} className="pt-6">
              {detail ? (
                <GameDetail
                  game={detail}
                  followed={followed}
                  onBack={back}
                  onFollow={() => dash.follow(detail.universeId)}
                  onUnfollow={() => dash.unfollow(detail.universeId)}
                />
              ) : extraLoading || dash.loading ? (
                <DetailSkeleton />
              ) : (
                <div className="rounded-3xl border border-dashed border-white/15 px-6 py-16 text-center">
                  <p className="text-lg font-medium text-white">Bu oyun bulunamadı</p>
                  <p className="mt-2 text-sm text-zinc-400">
                    {dash.mode === 'ornek'
                      ? 'Örnek veri setinde bu ID yok. Canlı API moduna geçip yeniden deneyebilirsin.'
                      : 'Roblox bu ID için oyun döndürmedi. Universe ID ya da Place ID’yi kontrol et.'}
                  </p>
                  <button onClick={back} className="mt-6 h-11 rounded-xl border border-white/15 px-5 text-sm text-white hover:bg-white/5">
                    Panele dön
                  </button>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        <footer className="mt-20 border-t border-white/5 pt-6 text-xs leading-relaxed text-zinc-500">
          Örnek veri modundaki sayılar gerçekçi büyüklüklerde hazırlanmış örnek değerlerdir. Canlı modda veriler herkese açık Roblox
          API’lerinden proxy üzerinden çekilir. OyunRadar, Roblox Corporation ile bağlantılı değildir.
        </footer>
      </main>

      <AddGameModal open={modalOpen} onClose={() => setModalOpen(false)} mode={dash.mode} watchIds={dash.watchIds} onFollow={dash.follow} />
    </div>
  )
}

function ModeToggle({ mode, onChange }: { mode: DataMode; onChange: (m: DataMode) => void }) {
  const opts: { key: DataMode; label: string; short: string }[] = [
    { key: 'ornek', label: 'Örnek veri', short: 'Örnek' },
    { key: 'canli', label: 'Canlı API', short: 'Canlı' },
  ]
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1" role="radiogroup" aria-label="Veri kaynağı">
      {opts.map((o) => (
        <button
          key={o.key}
          role="radio"
          aria-checked={mode === o.key}
          onClick={() => onChange(o.key)}
          className={cn('relative h-9 whitespace-nowrap rounded-lg px-3 text-sm transition-colors', mode === o.key ? 'text-white' : 'text-zinc-400 hover:text-zinc-200')}
        >
          {mode === o.key && <motion.span layoutId="mode-pill" className="absolute inset-0 rounded-lg bg-white/10" />}
          <span className="relative hidden sm:inline">{o.label}</span>
          <span className="relative sm:hidden">{o.short}</span>
        </button>
      ))}
    </div>
  )
}

function StatusBar({
  mode,
  usedMode,
  error,
  updatedAt,
  onRetry,
}: {
  mode: DataMode
  usedMode: DataMode
  error?: string
  updatedAt: number
  onRetry: () => void
}) {
  const fellBack = mode === 'canli' && usedMode === 'ornek'
  return (
    <AnimatePresence initial={false}>
      {fellBack ? (
        <motion.div
          key="fallback"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          exit={{ opacity: 0, height: 0 }}
          className="overflow-hidden"
        >
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-200">
            <AlertTriangle className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">
              Canlı API’ye ulaşılamadı{error ? ` (${error})` : ''}. Proxy çalışmıyor olabilir; şimdilik örnek veri gösteriliyor.
            </span>
            <button onClick={onRetry} className="flex h-9 items-center gap-1.5 rounded-lg px-3 hover:bg-amber-400/10">
              <RefreshCw className="size-3.5" /> Yeniden dene
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.p key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 flex items-center gap-2 text-xs text-zinc-500">
          {usedMode === 'canli' ? <Wifi className="size-3.5 text-emerald-400" /> : <WifiOff className="size-3.5" />}
          {usedMode === 'canli' ? 'Canlı Roblox verisi' : 'Örnek veri'} · son güncelleme {fmtHour(updatedAt)}
        </motion.p>
      )}
    </AnimatePresence>
  )
}

/** Derin uzay arka planı: ızgara, yavaş süzülen renk bulutları */
function Backdrop() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage:
            'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, #000 30%, transparent 75%)',
        }}
      />
      <div className="blob absolute -left-40 -top-40 size-[520px] rounded-full bg-violet-600/25 blur-[120px]" />
      <div className="blob blob-2 absolute -right-32 top-20 size-[460px] rounded-full bg-cyan-500/20 blur-[120px]" />
      <div className="blob blob-3 absolute bottom-[-200px] left-1/3 size-[520px] rounded-full bg-emerald-500/10 blur-[140px]" />
    </div>
  )
}
