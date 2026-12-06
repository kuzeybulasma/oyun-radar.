const full = new Intl.NumberFormat('tr-TR')
const compact = new Intl.NumberFormat('tr-TR', { notation: 'compact', maximumFractionDigits: 1 })
const dateFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' })
const hourFmt = new Intl.DateTimeFormat('tr-TR', { hour: '2-digit', minute: '2-digit' })
const dayFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short' })
const dayHourFmt = new Intl.DateTimeFormat('tr-TR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

export const fmtFull = (n: number) => full.format(Math.round(n))
export const fmtCompact = (n: number) => compact.format(n)
export const fmtDate = (iso: string) => dateFmt.format(new Date(iso))
export const fmtHour = (t: number) => hourFmt.format(t)
export const fmtDay = (t: number) => dayFmt.format(t)
export const fmtDayHour = (t: number) => dayHourFmt.format(t)
export const fmtPct = (n: number, digits = 1) => `${n > 0 ? '+' : n < 0 ? '−' : ''}%${Math.abs(n).toFixed(digits).replace('.', ',')}`
export const fmtRatio = (n: number) => `%${n.toFixed(1).replace('.', ',')}`

export function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime()
  const m = Math.round(diff / 60000)
  if (m < 60) return `${Math.max(1, m)} dk önce`
  const h = Math.round(m / 60)
  if (h < 24) return `${h} saat önce`
  const d = Math.round(h / 24)
  if (d < 30) return `${d} gün önce`
  return fmtDate(iso)
}

export function cn(...parts: (string | false | null | undefined)[]) {
  return parts.filter(Boolean).join(' ')
}
