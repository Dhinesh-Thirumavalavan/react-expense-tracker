import { useState } from 'react'
import { CalendarCheck, Download, FileText, IndianRupee, LogOut, Megaphone, Phone, Pin, School } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { studentAttendance, studentFeesDue, subjectOf } from '../../lib/selectors'
import { cx, fmtMonth, fmtRelative, inr } from '../../lib/utils'
import { Avatar } from '../../ui/kit'
import { TopBar } from '../StudentApp'
import { PaperPreview } from '../../admin/pages/Papers'
import type { Paper } from '../../lib/types'

export function Profile() {
  const db = useDB()
  const sid = useApp((s) => s.studentId)!
  const me = db.students.find((s) => s.id === sid)!
  const att = studentAttendance(db, sid)
  const due = studentFeesDue(db, sid)
  return (
    <div>
      <TopBar title="Profile" />
      <div className="space-y-4 px-4 pt-4">
        <div className="flex flex-col items-center rounded-3xl bg-white p-5 text-center shadow-soft ring-1 ring-slate-200/60">
          <Avatar name={me.name} size={72} />
          <p className="mt-3 text-lg font-extrabold">{me.name}</p>
          <p className="text-xs text-slate-500">{me.rollNo} · {me.group}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {me.subjectIds.map((id) => { const s = subjectOf(db, id); return <span key={id} className="rounded-full px-2.5 py-1 text-[11px] font-bold" style={{ background: s.color + '15', color: s.color }}>{s.name}</span> })}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-slate-200/60">
            <CalendarCheck className="size-5 text-emerald-500" />
            <p className="mt-2 text-2xl font-extrabold">{att.total ? `${att.pct}%` : '—'}</p>
            <p className="text-[11px] text-slate-500">Attendance · {att.present}/{att.total} days</p>
          </div>
          <div className={cx('rounded-2xl p-4 shadow-soft ring-1', due.length ? 'bg-rose-50 ring-rose-100' : 'bg-white ring-slate-200/60')}>
            <IndianRupee className={cx('size-5', due.length ? 'text-rose-500' : 'text-emerald-500')} />
            <p className="mt-2 text-2xl font-extrabold">{due.length ? inr(due.reduce((a, f) => a + f.amount, 0)) : 'Paid'}</p>
            <p className="text-[11px] text-slate-500">{due.length ? `Due · ${due.map((d) => fmtMonth(d.month)).join(', ')}` : 'No pending fees'}</p>
          </div>
        </div>
        <div className="divide-y divide-slate-100 rounded-2xl bg-white shadow-soft ring-1 ring-slate-200/60">
          <p className="flex items-center gap-3 px-4 py-3 text-sm"><Phone className="size-4 text-slate-400" /> +91 {me.phone || '—'}</p>
          <p className="flex items-center gap-3 px-4 py-3 text-sm"><School className="size-4 text-slate-400" /> {me.school || '—'}</p>
          <button onClick={() => actions.studentGo('announcements')} className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm"><Megaphone className="size-4 text-slate-400" /> Announcements</button>
        </div>
        <button onClick={actions.studentLogout} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-white py-3.5 text-sm font-bold text-rose-600 shadow-soft ring-1 ring-slate-200/60"><LogOut className="size-4" /> Sign out</button>
      </div>
    </div>
  )
}

export function AnnouncementsView() {
  const db = useDB()
  const sid = useApp((s) => s.studentId)!
  const me = db.students.find((s) => s.id === sid)!
  const list = db.announcements.filter((a) => a.audience === 'all' || me.subjectIds.includes(a.audience)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at.localeCompare(a.at))
  return (
    <div>
      <TopBar title="Announcements" back={() => actions.studentGo('home')} />
      <div className="space-y-2.5 px-4 pt-4">
        {list.map((a) => {
          const s = a.audience !== 'all' ? subjectOf(db, a.audience) : null
          return (
            <div key={a.id} className={cx('rounded-2xl bg-white p-4 shadow-soft ring-1', a.pinned ? 'ring-amber-200' : 'ring-slate-200/60')}>
              <div className="flex items-center gap-1.5 text-[11px] font-bold">
                {a.pinned && <span className="flex items-center gap-0.5 text-amber-600"><Pin className="size-3" /> Pinned ·</span>}
                <span style={{ color: s?.color ?? '#4f46e5' }}>{s ? s.name : 'All students'}</span>
                <span className="ml-auto font-medium text-slate-400">{fmtRelative(a.at)}</span>
              </div>
              <p className="mt-1.5 font-extrabold">{a.title}</p>
              <p className="mt-1 text-sm text-slate-600">{a.body}</p>
              <p className="mt-2 text-[11px] text-slate-400">— {a.by}</p>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function PapersView({ sid: subId }: { sid: string }) {
  const db = useDB()
  const s = subjectOf(db, subId)
  const [view, setView] = useState<Paper | null>(null)
  const list = db.papers.filter((p) => p.subjectId === subId).sort((a, b) => b.year - a.year || a.session.localeCompare(b.session))
  return (
    <div>
      <TopBar title="Previous papers" sub={`${s.name} · public exams`} back={() => actions.studentGo('subject', { sid: subId })} />
      <div className="space-y-2 px-4 pt-4">
        {list.map((p) => (
          <button key={p.id} onClick={() => setView(p)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-soft ring-1 ring-slate-200/60">
            <span className="grid h-12 w-10 place-items-center rounded-lg bg-rose-50 text-rose-500 ring-1 ring-rose-100"><FileText className="size-5" /></span>
            <div className="flex-1">
              <p className="font-bold">{p.session} {p.year}</p>
              <p className="text-[11px] text-slate-500">{(p.sizeKb / 1024).toFixed(1)} MB · PDF</p>
            </div>
            <Download className="size-4 text-slate-400" />
          </button>
        ))}
      </div>
      <PaperPreview paper={view} onClose={() => setView(null)} />
    </div>
  )
}
