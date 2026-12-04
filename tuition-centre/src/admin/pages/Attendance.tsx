import { useMemo, useState } from 'react'
import { Check, ChevronLeft, ChevronRight, X } from 'lucide-react'
import { actions, useDB } from '../../lib/store'
import { studentAttendance } from '../../lib/selectors'
import { addDays, cx, fmtDate, fmtDay, pct, today } from '../../lib/utils'
import { Avatar, Badge, Button, Card, SectionTitle } from '../../ui/kit'
import { PageHeader } from '../common'

export function Attendance() {
  const db = useDB()
  const [date, setDate] = useState(today())
  const rec = db.attendance.find((a) => a.date === date)
  const [present, setPresent] = useState<Set<string>>(() => new Set(rec?.present ?? db.students.map((s) => s.id)))
  const [dirty, setDirty] = useState(false)

  const go = (d: string) => {
    setDate(d)
    const r = db.attendance.find((a) => a.date === d)
    setPresent(new Set(r?.present ?? db.students.map((s) => s.id)))
    setDirty(false)
  }
  const toggle = (id: string) => {
    setPresent((p) => {
      const n = new Set(p)
      if (n.has(id)) n.delete(id)
      else n.add(id)
      return n
    })
    setDirty(true)
  }
  const ranking = useMemo(() => db.students.map((s) => ({ s, a: studentAttendance(db, s.id) })).sort((a, b) => a.a.pct - b.a.pct), [db])

  return (
    <div>
      <PageHeader title="Attendance" sub="Tap a student to toggle present / absent" />
      <div className="grid gap-5 @4xl:grid-cols-[1fr_320px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <button onClick={() => go(addDays(date, -1))} className="rounded-lg p-1.5 hover:bg-slate-100"><ChevronLeft className="size-5" /></button>
            <div className="text-center">
              <p className="font-bold">{fmtDay(date)}, {fmtDate(date, true)}</p>
              <p className="text-xs text-slate-500">{rec?.marked ? 'Marked' : 'Not marked yet'} · {present.size}/{db.students.length} present</p>
            </div>
            <button onClick={() => go(addDays(date, 1))} disabled={date >= today()} className="rounded-lg p-1.5 hover:bg-slate-100 disabled:opacity-30"><ChevronRight className="size-5" /></button>
          </div>
          <div className="grid gap-2 p-3 @2xl:grid-cols-2">
            {db.students.map((s) => {
              const on = present.has(s.id)
              return (
                <button key={s.id} onClick={() => toggle(s.id)} className={cx('flex items-center gap-3 rounded-xl border p-2.5 text-left transition', on ? 'border-emerald-200 bg-emerald-50/50' : 'border-rose-200 bg-rose-50/60')}>
                  <Avatar name={s.name} size={34} />
                  <span className="min-w-0 flex-1 truncate text-sm font-semibold">{s.name}</span>
                  <span className={cx('grid size-7 place-items-center rounded-full text-white', on ? 'bg-emerald-500' : 'bg-rose-500')}>{on ? <Check className="size-4" /> : <X className="size-4" />}</span>
                </button>
              )
            })}
          </div>
          <div className="flex gap-2 border-t border-slate-100 bg-slate-50/60 p-3">
            <Button variant="secondary" onClick={() => { setPresent(new Set(db.students.map((s) => s.id))); setDirty(true) }}>All present</Button>
            <Button className="flex-1" disabled={!dirty && !!rec?.marked} onClick={() => { actions.setAttendance(date, [...present]); setDirty(false) }}>Save attendance</Button>
          </div>
        </Card>
        <Card className="p-5">
          <SectionTitle title="Last 30 days" sub="Lowest attendance first" />
          <div className="space-y-2.5">
            {ranking.map(({ s, a }) => (
              <div key={s.id} className="flex items-center gap-2.5">
                <Avatar name={s.name} size={28} />
                <span className="min-w-0 flex-1 truncate text-sm">{s.name}</span>
                <Badge tone={a.pct >= 85 ? 'green' : a.pct >= 70 ? 'amber' : 'rose'}>{a.total ? `${a.pct}%` : '—'}</Badge>
              </div>
            ))}
          </div>
          <p className="mt-4 text-[11px] text-slate-400">Overall: {pct(db.attendance.reduce((x, d) => x + d.present.length, 0), db.attendance.length * db.students.length)}% average presence</p>
        </Card>
      </div>
    </div>
  )
}
