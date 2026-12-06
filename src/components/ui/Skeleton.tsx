import { cn } from '../../lib/format'

/** Üzerinden ışık geçen iskelet blok */
export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('shimmer rounded-xl bg-white/[0.06]', className)} aria-hidden />
}

export function GameCardSkeleton() {
  return (
    <div className="rounded-3xl border border-white/10 bg-white/[0.03] p-5" aria-hidden>
      <div className="flex items-center gap-4">
        <Skeleton className="size-16 rounded-2xl" />
        <div className="flex-1 space-y-2">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-3 w-1/2" />
        </div>
      </div>
      <div className="mt-6 grid grid-cols-2 gap-4">
        <Skeleton className="h-12" />
        <Skeleton className="h-12" />
      </div>
      <Skeleton className="mt-5 h-2 w-full" />
      <Skeleton className="mt-4 h-14 w-full" />
    </div>
  )
}

export function DetailSkeleton() {
  return (
    <div className="space-y-5" aria-busy aria-label="Yükleniyor">
      <div className="flex items-center gap-5">
        <Skeleton className="size-24 rounded-3xl" />
        <div className="flex-1 space-y-3">
          <Skeleton className="h-8 w-1/2" />
          <Skeleton className="h-4 w-1/3" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-28 rounded-3xl" />
        ))}
      </div>
      <Skeleton className="h-[360px] rounded-3xl" />
    </div>
  )
}
