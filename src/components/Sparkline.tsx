import { useId } from 'react'
import { Area, AreaChart, ResponsiveContainer, YAxis } from 'recharts'
import type { HistoryPoint } from '../types/game'

/** Kartlardaki küçük 24 saatlik eğri */
export function Sparkline({ points, positive }: { points: HistoryPoint[]; positive: boolean }) {
  const id = useId().replace(/:/g, '')
  const color = positive ? '#10B981' : '#F43F5E'
  return (
    <ResponsiveContainer width="100%" height="100%">
      <AreaChart data={points} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
        <defs>
          <linearGradient id={`sp-${id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.35} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        <YAxis hide domain={['dataMin', 'dataMax']} />
        <Area
          type="monotone"
          dataKey="playing"
          stroke={color}
          strokeWidth={1.75}
          fill={`url(#sp-${id})`}
          isAnimationActive={false}
          dot={false}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
