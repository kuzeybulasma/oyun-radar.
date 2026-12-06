import { AnimatePresence, motion } from 'framer-motion'
import { useMemo, useState } from 'react'
import { Area, AreaChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { cn, fmtCompact, fmtDay, fmtDayHour, fmtFull, fmtHour, fmtPct } from '../lib/format'
import type { HistoryPoint, RangeKey } from '../types/game'

const ranges: { key: RangeKey; label: string; hours: number; step: number; daily: boolean }[] = [
  { key: '24s', label: '24 Saat', hours: 24, step: 1, daily: false },
  { key: '7g', label: '7 Gün', hours: 24 * 7, step: 2, daily: false },
  { key: '30g', label: '30 Gün', hours: 24 * 30, step: 1, daily: true },
]

/** 30 günlük görünümde gün içi dalgalanma yerine her günün zirvesi çizilir */
function dailyPeaks(points: HistoryPoint[]): HistoryPoint[] {
  const byDay = new Map<string, HistoryPoint>()
  for (const p of points) {
    const d = new Date(p.t)
    const key = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`
    const cur = byDay.get(key)
    if (!cur || p.playing > cur.playing) byDay.set(key, { t: new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12).getTime(), playing: p.playing })
  }
  // İlk gün aralığın ortasından başladığı için eksiktir; yanıltıcı dip oluşturmaması için atlanır
  return [...byDay.values()].slice(1)
}

interface Props {
  points: HistoryPoint[]
  recorded: number
  live: boolean
  /** Platform renk çifti [birincil, ikincil] */
  accent?: [string, string]
}

export function TrendChart({ points, recorded, live, accent = ['#06B6D4', '#8B5CF6'] }: Props) {
  const [c1, c2] = accent
  const [range, setRange] = useState<RangeKey>('24s')
  const cfg = ranges.find((r) => r.key === range) ?? ranges[0]

  const data = useMemo(() => {
    const slice = points.slice(-(cfg.hours + 1))
    if (cfg.daily) return dailyPeaks(slice)
    // Uzun aralıklarda noktaları seyrelterek akıcı ve hızlı çizim
    return slice.filter((_, i) => i % cfg.step === 0 || i === slice.length - 1)
  }, [points, cfg])

  const values = data.map((d) => d.playing)
  const max = Math.max(...values)
  const min = Math.min(...values)
  const avg = values.reduce((s, v) => s + v, 0) / (values.length || 1)
  const change = data.length > 1 && data[0].playing ? ((data[data.length - 1].playing - data[0].playing) / data[0].playing) * 100 : 0
  const up = change >= 0
  const tickFmt = range === '24s' ? fmtHour : fmtDay

  return (
    <div className="flex h-full flex-col p-5 sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="text-lg font-semibold text-white">Oyuncu trendi</h3>
          <p className="mt-1 text-sm text-zinc-400">
            {cfg.daily && <span className="text-zinc-500">Günlük zirveler · </span>}
            Dönem değişimi{' '}
            <span className={cn('font-semibold', up ? 'text-emerald-300' : 'text-rose-300')}>{fmtPct(change)}</span>
            <span className="mx-2 text-zinc-600">·</span>
            Ortalama <span className="text-zinc-200">{fmtCompact(avg)}</span>
          </p>
        </div>
        <div className="inline-flex self-start rounded-2xl border border-white/10 bg-white/[0.03] p-1" role="tablist" aria-label="Zaman aralığı">
          {ranges.map((r) => (
            <button
              key={r.key}
              role="tab"
              aria-selected={range === r.key}
              onClick={() => setRange(r.key)}
              className={cn(
                'relative h-10 whitespace-nowrap rounded-xl px-4 text-sm font-medium transition-colors',
                range === r.key ? 'text-white' : 'text-zinc-400 hover:text-zinc-200',
              )}
            >
              {range === r.key && (
                <motion.span
                  layoutId="range-pill"
                  className="absolute inset-0 rounded-xl"
                  style={{ background: `linear-gradient(90deg, ${c1}cc, ${c2}cc)`, boxShadow: `0 0 20px -4px ${c1}` }}
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                />
              )}
              <span className="relative">{r.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="relative mt-4 h-[300px] sm:h-[340px]">
        <AnimatePresence mode="wait">
          <motion.div
            key={range}
            className="absolute inset-0"
            initial={{ opacity: 0, filter: 'blur(6px)' }}
            animate={{ opacity: 1, filter: 'blur(0px)' }}
            exit={{ opacity: 0, filter: 'blur(6px)' }}
            transition={{ duration: 0.3 }}
          >
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data} margin={{ top: 10, right: 6, bottom: 0, left: 0 }}>
                <defs>
                  <linearGradient id="trend-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={c1} stopOpacity={0.5} />
                    <stop offset="60%" stopColor={c2} stopOpacity={0.12} />
                    <stop offset="100%" stopColor={c2} stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="trend-stroke" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={c2} />
                    <stop offset="100%" stopColor={c1} />
                  </linearGradient>
                </defs>
                <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.06)" />
                <XAxis
                  dataKey="t"
                  type="number"
                  domain={['dataMin', 'dataMax']}
                  scale="time"
                  tickFormatter={tickFmt}
                  tick={{ fill: '#71717a', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  minTickGap={36}
                />
                <YAxis
                  tickFormatter={(v: number) => fmtCompact(v)}
                  tick={{ fill: '#71717a', fontSize: 12 }}
                  axisLine={false}
                  tickLine={false}
                  width={64}
                  domain={[(m: number) => Math.floor(m * 0.85), (m: number) => Math.ceil(m * 1.05)]}
                />
                <ReferenceLine y={max} stroke="#10B981" strokeDasharray="4 6" strokeOpacity={0.6} />
                <Tooltip
                  cursor={{ stroke: c1, strokeOpacity: 0.6, strokeWidth: 1 }}
                  content={({ active, payload }) =>
                    active && payload?.[0] ? (
                      <div className="rounded-xl border border-white/10 bg-zinc-950/95 px-3 py-2 text-xs shadow-xl backdrop-blur">
                        <p className="text-zinc-400">
                          {cfg.daily ? `${fmtDay(payload[0].payload.t as number)} · günlük zirve` : fmtDayHour(payload[0].payload.t as number)}
                        </p>
                        <p className="mt-0.5 text-sm font-semibold text-white">{fmtFull(payload[0].value as number)} oyuncu</p>
                      </div>
                    ) : null
                  }
                />
                <Area
                  type="monotone"
                  dataKey="playing"
                  stroke="url(#trend-stroke)"
                  strokeWidth={2.5}
                  fill="url(#trend-fill)"
                  animationDuration={900}
                  activeDot={{ r: 5, fill: '#fff', stroke: c1, strokeWidth: 3 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-zinc-400">
        <span className="flex items-center gap-2">
          <span className="h-0 w-5 border-t border-dashed border-emerald-400" /> Dönem zirvesi: <b className="font-semibold text-zinc-200">{fmtFull(max)}</b>
        </span>
        <span>
          Dönem dibi: <b className="font-semibold text-zinc-200">{fmtFull(min)}</b>
        </span>
        <span className="sm:ml-auto">
          {live
            ? recorded > 1
              ? `${recorded} gerçek ölçüm grafiğe işlendi; kalan saatler modelle tahmin edildi.`
              : 'Platform geçmiş veri sunmaz; sayfa açık kaldıkça ölçümler kaydedilir.'
            : 'Model tabanlı tahmini eğri; son nokta güncel oyuncu sayısı.'}
        </span>
      </div>
    </div>
  )
}
