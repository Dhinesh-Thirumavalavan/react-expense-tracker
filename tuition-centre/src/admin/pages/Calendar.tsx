import { useState } from 'react'
import { ChevronLeft, ChevronRight, Plus } from 'lucide-react'
import { actions, useDB } from '../../lib/store'
import type { EventType } from '../../lib/types'
import { cx, fmtDate, fmtDay, iso, monthName, today } from '../../lib/utils'
import { Button, Card } from '../../ui/kit'
import { PageHeader } from '../common'

export const EVENT_STYLE: Record<EventType, { label: string; dot: string; bg: string; text: string }> = {
  public: { label: 'Public exam', dot: '#e11d48', bg: 'bg-rose-50', text: 'text-rose-700' },
  offline: { label: 'Offline exam', dot: '#6366f1', bg: 'bg-brand-50', text: 'text-brand-700' },
  mcq: { label: 'MCQ test', dot: '#0ea5e9', bg: 'bg-sky-50', text: 'text-sky-700' },
  holiday: { label: 'Holiday', dot: '#10b981', bg: 'bg-emerald-50', text: 'text-emerald-700' },
  other: { label: 'Other', dot: '#64748b', bg: 'bg-slate-100', text: 'text-slate-700' },
}

export function CalendarPage() {
  const db = useDB()
  const now = new Date()
  const [ym, setYm] = useState({ y: now.getFullYear(), m: now.getMonth() })
  const first = new Date(ym.y, ym.m, 1)
  const start = first.getDay()
  const daysIn = new Date(ym.y, ym.m + 1, 0).getDate()
  const cells = Array.from({ length: Math.ceil((start + daysIn) / 7) * 7 }, (_, i) => {
    const d = i - start + 1
    return d >= 1 && d <= daysIn ? iso(new Date(ym.y, ym.m, d)) : null
  })
  const shift = (k: number) => setYm(({ y, m }) => ({ y: m + k < 0 ? y - 1 : m + k > 11 ? y + 1 : y, m: (m + k + 12) % 12 }))
  const t = today()
  const monthEvents = db.events.filter((e) => e.date.startsWith(`${ym.y}-${String(ym.m + 1).padStart(2, '0')}`)).sort((a, b) => a.date.localeCompare(b.date))

  return (
    <div>
      <PageHeader title="Exam calendar" sub="Offline exams are added automatically when created" actions={<Button icon={<Plus className="size-4" />} onClick={() => actions.openSheet({ kind: 'event' })}>Add event</Button>} />
      <div className="grid gap-5 @4xl:grid-cols-[1fr_300px]">
        <Card className="p-4">
          <div className="mb-3 flex items-center justify-between">
            <button onClick={() => shift(-1)} className="rounded-lg p-1.5 hover:bg-slate-100"><ChevronLeft className="size-5" /></button>
            <p className="text-lg font-extrabold">{monthName(ym.m)} {ym.y}</p>
            <button onClick={() => shift(1)} className="rounded-lg p-1.5 hover:bg-slate-100"><ChevronRight className="size-5" /></button>
          </div>
          <div className="grid grid-cols-7 text-center text-[11px] font-bold text-slate-400">
            {['S', 'M', 'T', 'W', 'T', 'F', 'S'].map((d, i) => <div key={i} className="py-1.5">{d}</div>)}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {cells.map((d, i) => {
              const evs = d ? db.events.filter((e) => e.date === d) : []
              return (
                <button
                  key={i}
                  disabled={!d}
                  onClick={() => d && actions.openSheet({ kind: 'event', date: d })}
                  className={cx('flex min-h-14 flex-col items-stretch rounded-xl p-1 text-left transition @4xl:min-h-20', d ? 'hover:bg-slate-50' : 'opacity-0', d === t && 'bg-brand-50 ring-1 ring-brand-200')}
                >
                  {d && <span className={cx('mb-0.5 text-xs font-semibold', d === t ? 'text-brand-700' : 'text-slate-600')}>{Number(d.slice(8))}</span>}
                  <div className="flex flex-wrap gap-0.5 @4xl:flex-col">
                    {evs.map((e) => (
                      <span key={e.id}>
                        <span className="block size-1.5 rounded-full @4xl:hidden" style={{ background: EVENT_STYLE[e.type].dot }} />
                        <span className={cx('hidden truncate rounded px-1 py-0.5 text-[9px] leading-tight font-semibold @4xl:block', EVENT_STYLE[e.type].bg, EVENT_STYLE[e.type].text)}>{e.title}</span>
                      </span>
                    ))}
                  </div>
                </button>
              )
            })}
          </div>
          <div className="mt-3 flex flex-wrap gap-3">
            {Object.values(EVENT_STYLE).slice(0, 4).map((s) => (
              <span key={s.label} className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500"><span className="size-2 rounded-full" style={{ background: s.dot }} />{s.label}</span>
            ))}
          </div>
        </Card>
        <Card className="p-4">
          <p className="mb-3 font-bold">This month</p>
          {monthEvents.length === 0 && <p className="text-sm text-slate-400">No events.</p>}
          <div className="space-y-2.5">
            {monthEvents.map((e) => (
              <div key={e.id} className={cx('rounded-xl p-2.5', EVENT_STYLE[e.type].bg)}>
                <p className={cx('text-[11px] font-bold', EVENT_STYLE[e.type].text)}>{fmtDay(e.date)}, {fmtDate(e.date)} · {EVENT_STYLE[e.type].label}</p>
                <p className="text-sm font-semibold text-slate-800">{e.title}</p>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
