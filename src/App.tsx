import { AnimatePresence, motion } from 'framer-motion'
import { AlertTriangle, Crown, Gem, LayoutGrid, Plus, Radar, RefreshCw, Undo2, Wifi, WifiOff } from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { AddGameModal } from './components/AddGameModal'
import { CatalogBrowser } from './components/CatalogBrowser'
import { DetailModal } from './components/DetailModal'
import { HiddenGems } from './components/HiddenGems'
import { OverviewBento } from './components/OverviewBento'
import { SearchBar } from './components/SearchBar'
import { StudioGameModal } from './components/StudioGameModal'
import { StudioShowcase } from './components/StudioShowcase'
import { Watchlist } from './components/Watchlist'
import { PlatformIcon } from './components/ui/PlatformBadge'
import { useDashboard, withStats, type GameWithStats } from './hooks/useDashboard'
import { useStudio } from './hooks/useStudio'
import { cn, fmtFull, fmtHour } from './lib/format'
import { PLATFORM, hashToId, idToHash } from './lib/platform'
import { KEYS, readStore, writeStore } from './lib/storage'
import { loadGames, type DataMode } from './services/multiPlatformApi'
import type { StudioGame, ViewTab } from './types/game'

const TABS: { key: ViewTab; label: string; icon: ReactNode }[] = [
  { key: 'tumu', label: 'Tümü', icon: <LayoutGrid className="size-4" /> },
  { key: 'roblox', label: 'Roblox', icon: <PlatformIcon platform="roblox" className="size-4" /> },
  { key: 'steam', label: 'Steam', icon: <PlatformIcon platform="steam" className="size-4" /> },
  { key: 'studyo', label: 'Benim Stüdyom', icon: <Crown className="size-4" /> },
  { key: 'cevherler', label: 'Hidden Gems', icon: <Gem className="size-4" /> },
]

const TAB_GLOW: Record<ViewTab, string> = {
  tumu: 'from-violet-600/90 to-sky-500/80',
  roblox: 'from-rose-500/90 to-violet-600/90',
  steam: 'from-sky-400/90 to-blue-700/90',
  studyo: 'from-amber-500/90 to-violet-600/80',
  cevherler: 'from-fuchsia-600/90 to-violet-600/90',
}

const pageTransition = {
  initial: { opacity: 0, y: 16, filter: 'blur(6px)' },
  animate: { opacity: 1, y: 0, filter: 'blur(0px)' },
  exit: { opacity: 0, y: -12, filter: 'blur(6px)' },
  transition: { duration: 0.35, ease: [0.16, 1, 0.3, 1] as const },
}

export default function App() {
  const studio = useStudio()
  const dash = useDashboard(studio.games)
  const [tab, setTabState] = useState<ViewTab>(() => readStore<ViewTab>(KEYS.tab, 'tumu'))
  const [routeId, setRouteId] = useState<string | null>(() => hashToId(window.location.hash))
  const [addOpen, setAddOpen] = useState(false)
  const [studioModal, setStudioModal] = useState<{ open: boolean; game: StudioGame | null }>({ open: false, game: null })
  const [extra, setExtra] = useState<GameWithStats | null>(null)
  const [extraState, setExtraState] = useState<'idle' | 'loading' | 'missing'>('idle')
  const [toast, setToast] = useState<{ game: StudioGame; index: number } | null>(null)
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const tabsRef = useRef<HTMLDivElement>(null)

  const setTab = useCallback((t: ViewTab) => {
    setTabState(t)
    writeStore(KEYS.tab, t)
    const top = (tabsRef.current?.offsetTop ?? 0) - 64
    if (window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' })
  }, [])

  /* ---------- Detay modalı: adres çubuğundaki #oyun-... ile açılır ---------- */
  useEffect(() => {
    const onHash = () => setRouteId(hashToId(window.location.hash))
    window.addEventListener('hashchange', onHash)
    return () => window.removeEventListener('hashchange', onHash)
  }, [])

  const openGame = useCallback((id: string) => {
    window.location.hash = idToHash(id)
  }, [])
  const closeGame = useCallback(() => {
    history.replaceState(null, '', window.location.pathname + window.location.search)
    setRouteId(null)
  }, [])

  const known = useMemo(() => {
    if (!routeId) return undefined
    return [...dash.games, ...dash.gems, ...dash.studio].find((g) => g.id === routeId)
  }, [routeId, dash.games, dash.gems, dash.studio])

  useEffect(() => {
    if (!routeId || known) return
    if (routeId.startsWith('studio:')) {
      setExtraState('missing')
      return
    }
    let cancelled = false
    setExtraState('loading')
    void loadGames([routeId], dash.mode).then((res) => {
      if (cancelled) return
      const g = res.data[0]
      setExtra(g ? withStats(g) : null)
      setExtraState(g ? 'idle' : 'missing')
    })
    return () => {
      cancelled = true
    }
  }, [routeId, known, dash.mode])

  const detail = known ?? (extra?.id === routeId ? extra : null)
  const detailStudio = detail?.source === 'studio' ? studio.games.find((s) => `studio:${s.id}` === detail.id) : undefined

  /* ---------- Stüdyo işlemleri ---------- */
  const deleteStudio = useCallback(
    (g: StudioGame) => {
      const index = studio.games.findIndex((s) => s.id === g.id)
      studio.remove(g.id)
      if (routeId === `studio:${g.id}`) closeGame()
      setToast({ game: g, index })
      if (toastTimer.current) clearTimeout(toastTimer.current)
      toastTimer.current = setTimeout(() => setToast(null), 6000)
    },
    [studio, routeId, closeGame],
  )

  const scope = tab === 'roblox' || tab === 'steam' ? tab : 'tumu'
  const scopedGames = useMemo(() => (scope === 'tumu' ? dash.games : dash.games.filter((g) => g.platform === scope)), [dash.games, scope])

  const studioSection = (expanded: boolean) => (
    <StudioShowcase
      games={dash.studio}
      raw={studio.games}
      expanded={expanded}
      onAdd={() => setStudioModal({ open: true, game: null })}
      onEdit={(g) => setStudioModal({ open: true, game: g })}
      onDelete={deleteStudio}
      onOpen={(g) => openGame(g.id)}
    />
  )

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-[#09090B] text-zinc-100">
      <Backdrop tab={tab} />

      <header className="sticky top-0 z-30 border-b border-white/5 bg-[#09090B]/75 backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:px-6">
          <button onClick={() => setTab('tumu')} className="flex shrink-0 items-center gap-2.5" aria-label="Ana panel">
            <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-rose-500 via-violet-600 to-sky-500 shadow-[0_0_24px_-4px_rgba(139,92,246,0.9)]">
              <Radar className="size-5 text-white" />
            </span>
            <span className="hidden text-lg font-semibold tracking-tight text-white min-[420px]:block">
              Oyun<span className="text-sky-300">Radar</span>
            </span>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <ModeToggle mode={dash.mode} onChange={dash.setMode} />
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.96 }}
              onClick={() => setAddOpen(true)}
              className="flex h-11 items-center gap-2 rounded-xl bg-violet-600 px-3 font-medium text-white shadow-[0_0_24px_-6px_rgba(139,92,246,1)] hover:bg-violet-500 sm:px-4"
              aria-label="Oyun takip et"
            >
              <Plus className="size-4" />
              <span className="hidden sm:inline">Oyun Takip Et</span>
            </motion.button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto max-w-7xl px-4 pb-24 sm:px-6">
        <StatusBar
          mode={dash.mode}
          live={dash.live}
          proxy={dash.proxy}
          error={dash.error}
          updatedAt={dash.updatedAt}
          catalogCounts={dash.catalog.counts}
          onRetry={() => void dash.refresh(true)}
        />

        {/* Üst kontrol merkezi */}
        <section className="pt-8 sm:pt-12">
          <motion.p initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-rose-400/25 bg-rose-500/10 px-3 py-1 text-rose-200">
              <PlatformIcon platform="roblox" className="size-3" /> Roblox
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-sky-200">
              <PlatformIcon platform="steam" className="size-3" /> Steam
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/25 bg-amber-500/10 px-3 py-1 text-amber-200">
              <Crown className="size-3" /> Geliştirici vitrini
            </span>
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
            className="mt-4 max-w-3xl text-balance text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[1.05] tracking-tight text-white"
          >
            Roblox ve Steam’de kim yükseliyor? Kendi oyunların nerede duruyor?
          </motion.h1>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }} className="mt-6 max-w-3xl">
            <SearchBar
              mode={dash.mode}
              watchIds={dash.watchIds}
              platform={tab === 'roblox' || tab === 'steam' ? tab : undefined}
              onOpen={(s) => openGame(s.id)}
              onFollow={dash.follow}
            />
          </motion.div>
        </section>

        {/* Paylaşılan yerleşimli sekmeler */}
        <div ref={tabsRef} className="sticky top-16 z-20 -mx-4 mt-8 border-b border-white/5 bg-[#09090B]/80 px-4 py-3 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border sm:px-2 sm:py-2">
          <nav className="overflow-x-auto" aria-label="Görünüm">
            <div className="flex min-w-max gap-1" role="tablist">
              {TABS.map((t) => (
                <button
                  key={t.key}
                  role="tab"
                  aria-selected={tab === t.key}
                  onClick={() => setTab(t.key)}
                  className={cn('relative flex h-11 items-center gap-2 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors', tab === t.key ? 'text-white' : 'text-zinc-400 hover:text-zinc-100')}
                >
                  {tab === t.key && (
                    <motion.span
                      layoutId="main-tab"
                      className={cn('absolute inset-0 rounded-xl bg-gradient-to-r shadow-[0_0_28px_-8px_rgba(139,92,246,1)]', TAB_GLOW[t.key])}
                      transition={{ type: 'spring', stiffness: 380, damping: 32 }}
                    />
                  )}
                  <span className="relative">{t.icon}</span>
                  <span className="relative">{t.label}</span>
                </button>
              ))}
            </div>
          </nav>
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={tab} {...pageTransition} className="mt-8 space-y-14">
            {tab === 'tumu' && (
              <>
                {studioSection(false)}
                <section aria-label="Özet">
                  <OverviewBento games={dash.games} loading={dash.loading} scope="tumu" onOpen={(g) => openGame(g.id)} />
                </section>
                <Watchlist games={dash.games} loading={dash.loading} scope="tumu" onOpen={(g) => openGame(g.id)} onRemove={dash.unfollow} onAdd={() => setAddOpen(true)} />
                <HiddenGems gems={dash.gems} loading={dash.gemsLoading} watchIds={dash.watchIds} onOpen={(g) => openGame(g.id)} onFollow={dash.follow} limit={3} onSeeAll={() => setTab('cevherler')} />
              </>
            )}

            {(tab === 'roblox' || tab === 'steam') && (
              <>
                <PlatformIntro platform={tab} count={scopedGames.length} />
                <OverviewBento games={scopedGames} loading={dash.loading} scope={tab} onOpen={(g) => openGame(g.id)} />
                <Watchlist games={scopedGames} loading={dash.loading} scope={tab} onOpen={(g) => openGame(g.id)} onRemove={dash.unfollow} onAdd={() => setAddOpen(true)} />
                <CatalogBrowser platform={tab} status={dash.catalog} version={dash.catalogVersion} watchIds={dash.watchIds} onOpen={openGame} onFollow={dash.follow} />
              </>
            )}

            {tab === 'studyo' && studioSection(true)}

            {tab === 'cevherler' && <HiddenGems gems={dash.gems} loading={dash.gemsLoading} watchIds={dash.watchIds} onOpen={(g) => openGame(g.id)} onFollow={dash.follow} />}
          </motion.div>
        </AnimatePresence>

        <footer className="mt-20 border-t border-white/5 pt-6 text-xs leading-relaxed text-zinc-500">
          Katalog verisi, Roblox ve Steam’den indirilmiş bir anlık görüntüdür; katalog yoksa gösterilen sayılar örnek değerlerdir. Canlı modda veriler herkese
          açık Roblox ve Steam API’lerinden proxy üzerinden çekilir. Stüdyo oyunların yalnızca bu tarayıcıda saklanır. OyunRadar; Roblox Corporation ya da Valve Corporation ile bağlantılı değildir.
        </footer>
      </main>

      <AddGameModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        mode={dash.mode}
        watchIds={dash.watchIds}
        onFollow={dash.follow}
        defaultPlatform={tab === 'steam' ? 'steam' : 'roblox'}
      />

      <DetailModal
        open={routeId !== null}
        game={detail}
        loading={extraState === 'loading' || (dash.loading && !detail)}
        notFound={extraState === 'missing'}
        followed={routeId !== null && dash.watchIds.includes(routeId)}
        onClose={closeGame}
        onFollow={() => routeId && dash.follow(routeId)}
        onUnfollow={() => routeId && dash.unfollow(routeId)}
        onEditStudio={detailStudio ? () => setStudioModal({ open: true, game: detailStudio }) : undefined}
      />

      <StudioGameModal
        open={studioModal.open}
        initial={studioModal.game}
        onClose={() => setStudioModal({ open: false, game: null })}
        onSave={(draft) => {
          studio.upsert(draft)
          setStudioModal({ open: false, game: null })
        }}
      />

      <AnimatePresence>
        {(toast || studio.saveFailed) && (
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 24 }}
            className="fixed inset-x-4 bottom-4 z-[60] mx-auto flex max-w-md items-center gap-3 rounded-2xl border border-white/10 bg-zinc-900/95 px-4 py-3 text-sm shadow-2xl backdrop-blur-xl"
            role="status"
          >
            {studio.saveFailed ? (
              <span className="text-amber-200">Tarayıcı depolaması kapalı ya da dolu; değişiklikler yalnızca bu oturumda kalacak.</span>
            ) : (
              toast && (
                <>
                  <span className="min-w-0 flex-1 truncate text-zinc-200">
                    <b className="text-white">{toast.game.name}</b> vitrinden silindi.
                  </span>
                  <button
                    onClick={() => {
                      studio.restore(toast.game, toast.index)
                      setToast(null)
                    }}
                    className="flex h-10 shrink-0 items-center gap-1.5 rounded-lg px-3 font-medium text-amber-200 hover:bg-amber-400/10"
                  >
                    <Undo2 className="size-4" /> Geri al
                  </button>
                </>
              )
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function PlatformIntro({ platform, count }: { platform: 'roblox' | 'steam'; count: number }) {
  const p = PLATFORM[platform]
  return (
    <div className="flex items-center gap-4">
      <span className={cn('grid size-12 place-items-center rounded-2xl bg-gradient-to-br text-white', p.gradient)} style={{ boxShadow: `0 0 30px -8px ${p.primary}` }}>
        <PlatformIcon platform={platform} className="size-6" />
      </span>
      <div>
        <h2 className="text-2xl font-semibold tracking-tight text-white">{p.label} paneli</h2>
        <p className="text-sm text-zinc-400">
          {count} oyun izleniyor · {platform === 'steam' ? 'anlık oyuncu, olumlu inceleme ve fiyat' : 'anlık oyuncu, ziyaret, beğeni ve sunucu'} verileri
        </p>
      </div>
    </div>
  )
}

function ModeToggle({ mode, onChange }: { mode: DataMode; onChange: (m: DataMode) => void }) {
  const opts: { key: DataMode; label: string; short: string; title: string }[] = [
    { key: 'oto', label: 'Otomatik', short: 'Oto', title: 'Proxy varsa canlı, yoksa kayıtlı veri' },
    { key: 'ornek', label: 'Kayıtlı', short: 'Kayıtlı', title: 'Canlı istek yapmadan katalog ya da örnek veri' },
    { key: 'canli', label: 'Canlı', short: 'Canlı', title: 'Her zaman canlı API (başarısızsa uyarı)' },
  ]
  return (
    <div className="inline-flex rounded-xl border border-white/10 bg-white/[0.03] p-1" role="radiogroup" aria-label="Veri kaynağı">
      {opts.map((o) => (
        <button
          key={o.key}
          role="radio"
          aria-checked={mode === o.key}
          title={o.title}
          onClick={() => onChange(o.key)}
          className={cn('relative h-9 whitespace-nowrap rounded-lg px-2.5 text-sm transition-colors sm:px-3', mode === o.key ? 'text-white' : 'text-zinc-400 hover:text-zinc-200')}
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
  live,
  proxy,
  error,
  updatedAt,
  catalogCounts,
  onRetry,
}: {
  mode: DataMode
  live: boolean
  proxy: boolean | null
  error?: string
  updatedAt: number
  catalogCounts: Record<'roblox' | 'steam', number>
  onRetry: () => void
}) {
  const failed = mode === 'canli' && Boolean(error)
  const hasCatalog = catalogCounts.roblox + catalogCounts.steam > 0
  const offlineLabel = hasCatalog
    ? `Katalog verisi (${fmtFull(catalogCounts.roblox)} Roblox · ${fmtFull(catalogCounts.steam)} Steam oyunu)`
    : 'Örnek veri'
  return (
    <AnimatePresence initial={false} mode="wait">
      {failed ? (
        <motion.div key="fail" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
          <div className="mt-4 flex flex-wrap items-center gap-3 rounded-2xl border border-amber-400/20 bg-amber-400/5 px-4 py-3 text-sm text-amber-200">
            <AlertTriangle className="size-4 shrink-0" />
            <span className="min-w-0 flex-1">
              Canlı API’ye ulaşılamadı ({error}). Proxy çalışmıyor olabilir; bu platformlar için örnek veri gösteriliyor.
            </span>
            <button onClick={onRetry} className="flex h-9 items-center gap-1.5 rounded-lg px-3 hover:bg-amber-400/10">
              <RefreshCw className="size-3.5" /> Yeniden dene
            </button>
          </div>
        </motion.div>
      ) : (
        <motion.p key="ok" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-4 flex flex-wrap items-center gap-2 text-xs text-zinc-500">
          {live ? <Wifi className="size-3.5 text-emerald-400" /> : <WifiOff className="size-3.5" />}
          {live ? 'Canlı veri' : offlineLabel} · son güncelleme {fmtHour(updatedAt)}
          {mode === 'oto' && proxy === false && <span className="text-zinc-600">· proxy bulunamadı, kayıtlı veriyle çalışılıyor</span>}
        </motion.p>
      )}
    </AnimatePresence>
  )
}

/** Derin uzay arka planı: sekmeye göre renk değiştiren süzülen bulutlar */
function Backdrop({ tab }: { tab: ViewTab }) {
  const colors: Record<ViewTab, [string, string]> = {
    tumu: ['bg-violet-600/25', 'bg-sky-500/20'],
    roblox: ['bg-rose-600/25', 'bg-violet-600/20'],
    steam: ['bg-sky-500/25', 'bg-blue-700/25'],
    studyo: ['bg-amber-500/20', 'bg-violet-600/20'],
    cevherler: ['bg-fuchsia-600/25', 'bg-violet-600/20'],
  }
  const [a, b] = colors[tab]
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden">
      <div
        className="absolute inset-0 opacity-[0.35]"
        style={{
          backgroundImage: 'linear-gradient(rgba(255,255,255,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.035) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(ellipse 80% 60% at 50% 0%, #000 30%, transparent 75%)',
        }}
      />
      <div className={cn('blob absolute -left-40 -top-40 size-[520px] rounded-full blur-[120px] transition-colors duration-1000', a)} />
      <div className={cn('blob blob-2 absolute -right-32 top-20 size-[460px] rounded-full blur-[120px] transition-colors duration-1000', b)} />
      <div className="blob blob-3 absolute bottom-[-200px] left-1/3 size-[520px] rounded-full bg-emerald-500/10 blur-[140px]" />
    </div>
  )
}
