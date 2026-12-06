import { motion } from 'framer-motion'
import { ImagePlus, Link2, Trash2, Upload } from 'lucide-react'
import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import type { StudioDraft } from '../hooks/useStudio'
import { cn } from '../lib/format'
import { mapGenre } from '../services/multiPlatformApi'
import type { StudioGame, StudioStatus } from '../types/game'
import { Modal } from './ui/Modal'
import { GameCover } from './ui/GameCover'

const GENRES = ['Macera', 'Aksiyon', 'Parkur', 'Simülasyon', 'Rol Yapma', 'Korku', 'Hayatta Kalma', 'Nişancı', 'Evcil Hayvan', 'Moda', 'Gizem', 'Sandbox', 'Parti', 'Diğer']
export const STATUS_LABEL: Record<StudioStatus, string> = { yayinda: 'Yayında', beta: 'Beta', gelistirme: 'Geliştiriliyor' }

interface Props {
  open: boolean
  initial?: StudioGame | null
  onClose: () => void
  onSave: (draft: StudioDraft) => void
}

interface FormState {
  name: string
  genre: string
  status: StudioStatus
  placeId: string
  universeId: string
  thumb?: string
  thumbUrl: string
  playing: string
  visits: string
  likeRatio: string
  maxPlayers: string
  description: string
}

const empty: FormState = {
  name: '',
  genre: 'Macera',
  status: 'gelistirme',
  placeId: '',
  universeId: '',
  thumbUrl: '',
  playing: '0',
  visits: '0',
  likeRatio: '90',
  maxPlayers: '12',
  description: '',
}

function fromGame(g: StudioGame): FormState {
  return {
    name: g.name,
    genre: g.genre,
    status: g.status,
    placeId: g.placeId ? String(g.placeId) : '',
    universeId: g.universeId ? String(g.universeId) : '',
    thumb: g.thumb,
    thumbUrl: g.thumb?.startsWith('http') ? g.thumb : '',
    playing: String(g.playing),
    visits: String(g.visits),
    likeRatio: String(g.likeRatio),
    maxPlayers: String(g.maxPlayers),
    description: g.description,
  }
}

/** Seçilen görseli 256×256 kare olarak kırpıp küçültür; localStorage'a sığacak boyutta data: URI döndürür. */
function resizeImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('Dosya okunamadı'))
    reader.onload = () => {
      const img = new Image()
      img.onerror = () => reject(new Error('Görsel açılamadı'))
      img.onload = () => {
        const size = 256
        const canvas = document.createElement('canvas')
        canvas.width = size
        canvas.height = size
        const ctx = canvas.getContext('2d')
        if (!ctx) return reject(new Error('Görsel işlenemedi'))
        const s = Math.min(img.width, img.height)
        ctx.drawImage(img, (img.width - s) / 2, (img.height - s) / 2, s, s, 0, 0, size, size)
        const webp = canvas.toDataURL('image/webp', 0.85)
        resolve(webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.85))
      }
      img.src = String(reader.result)
    }
    reader.readAsDataURL(file)
  })
}

export function StudioGameModal({ open, initial, onClose, onSave }: Props) {
  const [form, setForm] = useState<FormState>(empty)
  const [errors, setErrors] = useState<Partial<Record<keyof FormState, string>>>({})
  const [imgError, setImgError] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)
  const ids = useId()

  useEffect(() => {
    if (open) {
      setForm(initial ? fromGame(initial) : empty)
      setErrors({})
      setImgError('')
    }
  }, [open, initial])

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }))

  async function onFile(file?: File) {
    if (!file) return
    if (!file.type.startsWith('image/')) return setImgError('Lütfen bir görsel dosyası seç (PNG, JPG, WebP).')
    if (file.size > 8 * 1024 * 1024) return setImgError('Görsel 8 MB’tan küçük olmalı.')
    try {
      const data = await resizeImage(file)
      setForm((f) => ({ ...f, thumb: data, thumbUrl: '' }))
      setImgError('')
    } catch (e) {
      setImgError((e as Error).message)
    }
  }

  function validate() {
    const e: Partial<Record<keyof FormState, string>> = {}
    if (!form.name.trim()) e.name = 'Oyun adı gerekli.'
    if (form.placeId && !/^\d{1,20}$/.test(form.placeId)) e.placeId = 'Place ID yalnızca rakam içermeli.'
    if (form.universeId && !/^\d{1,20}$/.test(form.universeId)) e.universeId = 'Universe ID yalnızca rakam içermeli.'
    const like = Number(form.likeRatio)
    if (!(like >= 0 && like <= 100)) e.likeRatio = '0 ile 100 arasında olmalı.'
    for (const k of ['playing', 'visits', 'maxPlayers'] as const) {
      if (!/^\d+$/.test(form[k])) e[k] = 'Sıfır ya da pozitif tam sayı gir.'
    }
    if (Number(form.maxPlayers) < 1) e.maxPlayers = 'En az 1 olmalı.'
    if (form.thumbUrl && !/^https:\/\/\S+$/i.test(form.thumbUrl)) e.thumbUrl = 'https:// ile başlayan bir adres gir.'
    setErrors(e)
    return Object.keys(e).length === 0
  }

  function submit() {
    if (!validate()) return
    onSave({
      id: initial?.id,
      updated: initial ? new Date().toISOString() : undefined,
      name: form.name.trim(),
      genre: form.genre,
      status: form.status,
      placeId: form.placeId ? Number(form.placeId) : undefined,
      universeId: form.universeId ? Number(form.universeId) : undefined,
      thumb: form.thumbUrl ? form.thumbUrl.trim() : form.thumb,
      playing: Number(form.playing),
      visits: Number(form.visits),
      likeRatio: Math.round(Number(form.likeRatio) * 10) / 10,
      maxPlayers: Number(form.maxPlayers),
      description: form.description.trim(),
    })
  }

  const previewThumb = form.thumbUrl || form.thumb

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      glow="rgba(245,158,11,0.6)"
      title={initial ? 'Stüdyo oyununu düzenle' : 'Stüdyo oyunumu ekle'}
      subtitle="Bilgiler yalnızca bu tarayıcıda saklanır."
      footer={
        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <button onClick={onClose} className="h-11 rounded-xl border border-white/10 px-5 text-sm text-zinc-200 hover:bg-white/5">
            Vazgeç
          </button>
          <motion.button
            whileTap={{ scale: 0.96 }}
            onClick={submit}
            className="h-11 rounded-xl bg-gradient-to-r from-amber-500 to-violet-600 px-6 text-sm font-semibold text-white shadow-[0_0_26px_-6px_rgba(245,158,11,0.9)] hover:brightness-110"
          >
            {initial ? 'Değişiklikleri kaydet' : 'Vitrine ekle'}
          </motion.button>
        </div>
      }
    >
      <form
        className="grid items-start gap-5 p-5 sm:grid-cols-[180px_minmax(0,1fr)] sm:p-6"
        onSubmit={(e) => {
          e.preventDefault()
          submit()
        }}
        noValidate
      >
        {/* Küçük resim */}
        <div className="flex flex-col items-center gap-3 sm:items-stretch">
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              void onFile(e.dataTransfer.files[0])
            }}
            className="group relative size-40 overflow-hidden rounded-3xl border border-dashed border-amber-400/40 bg-amber-400/5 transition hover:border-amber-300 sm:aspect-square sm:size-auto sm:w-full"
            aria-label="Küçük resim yükle"
          >
            {previewThumb ? (
              <GameCover cover={mapGenre(form.genre).cover} name={form.name || 'Oyun'} iconUrl={previewThumb} className="size-full rounded-none ring-0" />
            ) : (
              <span className="flex size-full flex-col items-center justify-center gap-2 text-center text-xs text-amber-200/80">
                <ImagePlus className="size-7" />
                Görsel sürükle
                <br />
                ya da seç
              </span>
            )}
            {previewThumb && (
              <span className="absolute inset-0 grid place-items-center bg-black/60 text-xs text-white opacity-0 transition group-hover:opacity-100">
                <Upload className="size-5" />
              </span>
            )}
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => void onFile(e.target.files?.[0])} />
          {previewThumb && (
            <button
              type="button"
              onClick={() => setForm((f) => ({ ...f, thumb: undefined, thumbUrl: '' }))}
              className="flex h-9 items-center justify-center gap-1.5 rounded-lg text-xs text-zinc-400 hover:bg-white/5 hover:text-rose-300"
            >
              <Trash2 className="size-3.5" /> Görseli kaldır
            </button>
          )}
          {imgError && <p className="text-xs text-rose-300">{imgError}</p>}
        </div>

        <div className="grid gap-4">
          <Field label="Oyun adı" required error={errors.name} htmlFor={`${ids}-name`}>
            <input id={`${ids}-name`} value={form.name} onChange={(e) => set('name', e.target.value)} placeholder="Örn. Neon Parkur" className={inputCls(errors.name)} maxLength={60} />
          </Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tür" htmlFor={`${ids}-genre`}>
              <select id={`${ids}-genre`} value={form.genre} onChange={(e) => set('genre', e.target.value)} className={inputCls()}>
                {GENRES.map((g) => (
                  <option key={g}>{g}</option>
                ))}
              </select>
            </Field>
            <Field label="Durum" htmlFor={`${ids}-status`}>
              <select id={`${ids}-status`} value={form.status} onChange={(e) => set('status', e.target.value as StudioStatus)} className={inputCls()}>
                {(Object.keys(STATUS_LABEL) as StudioStatus[]).map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Place ID" error={errors.placeId} htmlFor={`${ids}-place`} hint="Oyun sayfası adresindeki sayı">
              <input id={`${ids}-place`} inputMode="numeric" value={form.placeId} onChange={(e) => set('placeId', e.target.value.trim())} placeholder="Örn. 1234567890" className={inputCls(errors.placeId)} />
            </Field>
            <Field label="Universe ID" error={errors.universeId} htmlFor={`${ids}-universe`} hint="İsteğe bağlı">
              <input id={`${ids}-universe`} inputMode="numeric" value={form.universeId} onChange={(e) => set('universeId', e.target.value.trim())} placeholder="Örn. 987654321" className={inputCls(errors.universeId)} />
            </Field>
          </div>

          <Field label="Küçük resim adresi" error={errors.thumbUrl} htmlFor={`${ids}-thumb`} hint="Dosya yüklemek yerine bağlantı da verebilirsin">
            <div className="relative">
              <Link2 className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-zinc-500" />
              <input id={`${ids}-thumb`} value={form.thumbUrl} onChange={(e) => set('thumbUrl', e.target.value)} placeholder="https://…" className={cn(inputCls(errors.thumbUrl), 'pl-10')} />
            </div>
          </Field>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Field label="Anlık oyuncu" error={errors.playing} htmlFor={`${ids}-playing`}>
              <input id={`${ids}-playing`} inputMode="numeric" value={form.playing} onChange={(e) => set('playing', e.target.value.replace(/\D/g, ''))} className={inputCls(errors.playing)} />
            </Field>
            <Field label="Toplam ziyaret" error={errors.visits} htmlFor={`${ids}-visits`}>
              <input id={`${ids}-visits`} inputMode="numeric" value={form.visits} onChange={(e) => set('visits', e.target.value.replace(/\D/g, ''))} className={inputCls(errors.visits)} />
            </Field>
            <Field label="Beğeni (%)" error={errors.likeRatio} htmlFor={`${ids}-like`}>
              <input id={`${ids}-like`} inputMode="decimal" value={form.likeRatio} onChange={(e) => set('likeRatio', e.target.value.replace(',', '.'))} className={inputCls(errors.likeRatio)} />
            </Field>
            <Field label="Kapasite" error={errors.maxPlayers} htmlFor={`${ids}-max`}>
              <input id={`${ids}-max`} inputMode="numeric" value={form.maxPlayers} onChange={(e) => set('maxPlayers', e.target.value.replace(/\D/g, ''))} className={inputCls(errors.maxPlayers)} />
            </Field>
          </div>

          <Field label="Kısa açıklama" htmlFor={`${ids}-desc`}>
            <textarea id={`${ids}-desc`} rows={3} maxLength={280} value={form.description} onChange={(e) => set('description', e.target.value)} placeholder="Oyununu bir iki cümleyle anlat." className={cn(inputCls(), 'h-auto resize-none py-3')} />
          </Field>

          <p className="rounded-xl border border-amber-400/15 bg-amber-400/5 px-3 py-2 text-xs leading-relaxed text-amber-100/80">
            Place ya da Universe ID girersen, canlı veri bağlıyken oyuncu, ziyaret ve beğeni sayıları Roblox’tan otomatik güncellenir.
            Elle girdiğin sayılar yedek olarak kalır.
          </p>
          <button type="submit" className="hidden" />
        </div>
      </form>
    </Modal>
  )
}

function inputCls(error?: string) {
  return cn(
    'h-11 w-full rounded-xl border bg-white/[0.04] px-3.5 text-base text-white placeholder:text-zinc-500 transition focus:outline-none focus-visible:outline-none',
    error ? 'border-rose-400/60 focus:border-rose-400' : 'border-white/10 focus:border-amber-400/70 focus:shadow-[0_0_0_4px_rgba(245,158,11,0.15)]',
  )
}

function Field({ label, children, error, hint, required, htmlFor }: { label: string; children: ReactNode; error?: string; hint?: string; required?: boolean; htmlFor: string }) {
  return (
    <div className="min-w-0">
      <label htmlFor={htmlFor} className="mb-1.5 flex items-baseline justify-between gap-2 text-sm text-zinc-300">
        <span className="whitespace-nowrap">
          {label}
          {required && <span className="text-amber-300">&nbsp;*</span>}
        </span>
        {hint && <span className="truncate text-[11px] text-zinc-500">{hint}</span>}
      </label>
      {children}
      {error && <p className="mt-1 text-xs text-rose-300">{error}</p>}
    </div>
  )
}
