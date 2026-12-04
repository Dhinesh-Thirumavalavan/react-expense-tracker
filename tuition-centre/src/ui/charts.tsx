import { useState } from 'react'
import { cx } from '../lib/utils'

/** Vertical bar chart. Values are rendered as-is; `max` sets the scale. */
export function Columns({ data, max, height = 160, suffix = '', highlight }: { data: { label: string; value: number; color?: string; sub?: string }[]; max?: number; height?: number; suffix?: string; highlight?: number }) {
  const m = max ?? Math.max(1, ...data.map((d) => d.value))
  const [hover, setHover] = useState<number | null>(null)
  return (
    <div className="relative">
      <div className="pointer-events-none absolute inset-x-0 top-0 flex flex-col justify-between" style={{ height }}>
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="border-t border-dashed border-slate-100" />
        ))}
      </div>
      <div className="relative flex items-end gap-2" style={{ height }}>
        {data.map((d, i) => (
          <div key={d.label + i} className="group relative flex h-full flex-1 flex-col justify-end" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            {(hover === i || highlight === i) && (
              <div className="absolute -top-1 left-1/2 z-10 -translate-x-1/2 -translate-y-full rounded-lg bg-slate-900 px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-white">
                {d.value}
                {suffix}
                {d.sub && <span className="ml-1 font-normal text-slate-300">{d.sub}</span>}
              </div>
            )}
            <div
              className={cx('mx-auto w-full max-w-10 rounded-t-lg transition-all duration-700', hover !== null && hover !== i && 'opacity-50')}
              style={{ height: `${(d.value / m) * 100}%`, minHeight: d.value ? 4 : 0, background: d.color ?? '#6366f1' }}
            />
          </div>
        ))}
      </div>
      <div className="mt-2 flex gap-2">
        {data.map((d, i) => (
          <div key={d.label + i} className="flex-1 truncate text-center text-[10px] font-medium text-slate-500">
            {d.label}
          </div>
        ))}
      </div>
    </div>
  )
}

/** Smooth line/area chart over 0..max */
export function Trend({ points, max = 100, height = 120, color = '#6366f1', labels }: { points: number[]; max?: number; height?: number; color?: string; labels?: string[] }) {
  const w = 300
  const h = height
  const pad = 8
  if (points.length === 0) return <div className="grid place-items-center text-xs text-slate-400" style={{ height }}>No data yet</div>
  const xs = points.map((_, i) => (points.length === 1 ? w / 2 : pad + (i * (w - pad * 2)) / (points.length - 1)))
  const ys = points.map((p) => h - pad - (p / max) * (h - pad * 2))
  let d = `M ${xs[0]} ${ys[0]}`
  for (let i = 1; i < points.length; i++) {
    const cx1 = (xs[i - 1] + xs[i]) / 2
    d += ` C ${cx1} ${ys[i - 1]}, ${cx1} ${ys[i]}, ${xs[i]} ${ys[i]}`
  }
  const id = `g${color.replace('#', '')}`
  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} className="block w-full overflow-visible" style={{ height }} preserveAspectRatio="none">
        <defs>
          <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity={0.25} />
            <stop offset="100%" stopColor={color} stopOpacity={0} />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={0} x2={w} y1={h * f} y2={h * f} stroke="#f1f5f9" strokeDasharray="4 4" vectorEffect="non-scaling-stroke" />
        ))}
        {points.length > 1 && <path d={`${d} L ${xs[xs.length - 1]} ${h} L ${xs[0]} ${h} Z`} fill={`url(#${id})`} />}
        <path d={d} fill="none" stroke={color} strokeWidth={2.5} vectorEffect="non-scaling-stroke" strokeLinecap="round" />
      </svg>
      <div className="relative" style={{ height: 0 }}>
        {xs.map((x, i) => (
          <span key={i} className="absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white shadow" style={{ left: `${(x / w) * 100}%`, top: -(h - ys[i]), background: color }} />
        ))}
      </div>
      {labels && (
        <div className="mt-2 flex justify-between text-[10px] font-medium text-slate-400">
          {labels.map((l, i) => (
            <span key={i}>{l}</span>
          ))}
        </div>
      )}
    </div>
  )
}

export function Donut({ parts, size = 120, stroke = 16, children }: { parts: { value: number; color: string }[]; size?: number; stroke?: number; children?: React.ReactNode }) {
  const total = parts.reduce((a, p) => a + p.value, 0) || 1
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  let off = 0
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#f1f5f9" strokeWidth={stroke} />
        {parts.map((p, i) => {
          const len = (p.value / total) * c
          const el = <circle key={i} cx={size / 2} cy={size / 2} r={r} fill="none" stroke={p.color} strokeWidth={stroke} strokeDasharray={`${Math.max(0, len - 2)} ${c}`} strokeDashoffset={-off} />
          off += len
          return el
        })}
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}
