import { useContext } from 'react'
import { Bell, BookOpen, CalendarDays, ChevronRight, ClipboardPen, Flame, ListChecks, Megaphone, Pin, Sparkles } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { activeYear, bestAttempt, subjectOf, upcomingEvents } from '../../lib/selectors'
import { cx, daysBetween, fmtDate, fmtDay, fmtRelative, pct, today } from '../../lib/utils'
import { Avatar, Ring } from '../../ui/kit'
import { FramedCtx } from '../StudentApp'

export function Home() {
  const db = useDB()
  const framed = useContext(FramedCtx)
  const sid = useApp((s) => s.studentId)!
  const me = db.students.find((s) => s.id === sid)
  if (!me) return null
  const year = activeYear(db)
  const days = daysBetween(today(), year.publicExam)
  const mine = (sub: string) => me.subjectIds.includes(sub)
  const myQs = db.questions.filter((q) => mine(q.subjectId))
  const practised = db.practice.filter((p) => p.studentId === sid && myQs.some((q) => q.id === p.questionId))
  const pendingTests = db.tests.filter((t) => t.published && mine(t.subjectId) && !bestAttempt(db, sid, t.id))
  const anns = db.announcements.filter((a) => a.audience === 'all' || mine(a.audience)).sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at.localeCompare(a.at))
  const events = upcomingEvents(db, 3, me.subjectIds)
  const streakDays = new Set(db.practice.filter((p) => p.studentId === sid).map((p) => p.at.slice(0, 10))).size
  const hour = new Date().getHours()

  return (
    <div>
      <div className={cx('relative overflow-hidden rounded-b-[32px] bg-gradient-to-br from-brand-600 via-brand-600 to-violet-600 px-5 pb-6 text-white', framed ? 'pt-14' : 'pt-[max(20px,env(safe-area-inset-top))]')}>
        <div className="absolute -top-16 -right-16 size-56 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex items-center gap-3">
          <Avatar name={me.name} size={42} className="bg-white! text-brand-700!" />
          <div className="min-w-0 flex-1">
            <p className="text-xs text-brand-100">Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'} 👋</p>
            <p className="truncate text-lg font-extrabold">{me.name.split(' ')[0]}</p>
          </div>
          <button data-tour="stu-bell" onClick={() => actions.studentGo('announcements')} className="relative grid size-10 place-items-center rounded-full bg-white/15 ring-1 ring-white/20">
            <Bell className="size-5" />
            {anns.length > 0 && <span className="absolute top-2 right-2.5 size-2 rounded-full bg-amber-400 ring-2 ring-brand-600" />}
          </button>
        </div>
        <div className="relative mt-5 flex items-center gap-4 rounded-3xl bg-white/12 p-4 ring-1 ring-white/20 backdrop-blur">
          <Ring value={pct(practised.length, myQs.length)} size={70} stroke={7} color="#fde68a" track="rgba(255,255,255,.2)">
            <span className="text-sm font-extrabold">{pct(practised.length, myQs.length)}%</span>
          </Ring>
          <div className="flex-1">
            <p className="text-[11px] font-semibold tracking-wide text-brand-100 uppercase">Public exam in</p>
            <p className="text-3xl leading-none font-extrabold">{Math.max(0, days)} <span className="text-base font-bold">days</span></p>
            <p className="mt-1 text-xs text-brand-100">{practised.length}/{myQs.length} questions practised</p>
          </div>
        </div>
      </div>

      <div className="space-y-5 px-4 pt-5">
        <div className="grid grid-cols-3 gap-2.5">
          {[
            { icon: <BookOpen className="size-5" />, label: 'Practise', sub: `${me.subjectIds.length} subjects`, go: () => actions.studentGo('subjects'), c: '#6366f1', tour: 'stu-qa-practice' },
            { icon: <ListChecks className="size-5" />, label: 'MCQ tests', sub: `${pendingTests.length} pending`, go: () => actions.studentGo('tests'), c: '#0ea5e9', tour: 'stu-qa-tests' },
            { icon: <Flame className="size-5" />, label: 'Streak', sub: `${streakDays} days`, go: () => actions.studentGo('results'), c: '#f59e0b', tour: 'stu-qa-streak' },
          ].map((q) => (
            <button key={q.label} data-tour={q.tour} onClick={q.go} className="rounded-2xl bg-white p-3 text-left shadow-soft ring-1 ring-slate-200/60 active:scale-[0.98]">
              <span className="grid size-9 place-items-center rounded-xl" style={{ background: q.c + '18', color: q.c }}>{q.icon}</span>
              <p className="mt-2 text-sm font-bold">{q.label}</p>
              <p className="text-[11px] text-slate-500">{q.sub}</p>
            </button>
          ))}
        </div>

        <section>
          <div className="mb-2.5 flex items-center justify-between">
            <h3 className="font-extrabold">My subjects</h3>
            <button onClick={() => actions.studentGo('subjects')} className="text-xs font-bold text-brand-600">See all</button>
          </div>
          <div className="no-scrollbar -mx-4 flex gap-2.5 overflow-x-auto px-4 pb-1">
            {me.subjectIds.map((id) => {
              const s = subjectOf(db, id)
              const qs = db.questions.filter((q) => q.subjectId === id)
              const done = db.practice.filter((p) => p.studentId === sid && qs.some((q) => q.id === p.questionId)).length
              return (
                <button key={id} data-tour={`stu-home-sub-${id}`} onClick={() => actions.studentGo('subject', { sid: id })} className="w-36 shrink-0 rounded-2xl p-3.5 text-left text-white shadow-md active:scale-[0.98]" style={{ background: `linear-gradient(135deg, ${s.color}, ${s.color}cc)` }}>
                  <p className="text-[11px] font-bold opacity-80">{s.short}</p>
                  <p className="truncate font-extrabold">{s.name}</p>
                  <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/25">
                    <div className="h-full rounded-full bg-white" style={{ width: `${pct(done, qs.length)}%` }} />
                  </div>
                  <p className="mt-1 text-[10px] font-semibold opacity-90">{done}/{qs.length} practised</p>
                </button>
              )
            })}
          </div>
        </section>

        {pendingTests[0] && (
          <button onClick={() => actions.studentGo('tests')} className="flex w-full items-center gap-3 rounded-2xl bg-slate-900 p-4 text-left text-white shadow-lg active:scale-[0.99]">
            <span className="grid size-11 place-items-center rounded-xl bg-white/10"><Sparkles className="size-5 text-amber-300" /></span>
            <div className="min-w-0 flex-1">
              <p className="text-[11px] font-semibold text-slate-400">New MCQ test</p>
              <p className="truncate font-bold">{pendingTests[0].title}</p>
              <p className="text-[11px] text-slate-400">{pendingTests[0].mcqIds.length} questions · {pendingTests[0].durationMin} min</p>
            </div>
            <ChevronRight className="size-5 text-slate-500" />
          </button>
        )}

        <section>
          <h3 className="mb-2.5 font-extrabold">Coming up</h3>
          <div className="space-y-2">
            {events.map((e) => (
              <div key={e.id} className="flex items-center gap-3 rounded-2xl bg-white p-3 shadow-soft ring-1 ring-slate-200/60">
                <div className="w-11 shrink-0 rounded-xl bg-slate-50 py-1 text-center">
                  <p className="text-[9px] font-bold text-slate-400 uppercase">{fmtDay(e.date)}</p>
                  <p className="text-sm font-extrabold">{fmtDate(e.date).split(' ')[0]}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold">{e.title}</p>
                  <p className="text-[11px] text-slate-500">{fmtDate(e.date, true)} · in {daysBetween(today(), e.date)} days</p>
                </div>
                {e.type === 'offline' ? <ClipboardPen className="size-4 text-brand-500" /> : <CalendarDays className="size-4 text-slate-400" />}
              </div>
            ))}
          </div>
        </section>

        {anns[0] && (
          <section>
            <div className="mb-2.5 flex items-center justify-between">
              <h3 className="font-extrabold">Announcements</h3>
              <button onClick={() => actions.studentGo('announcements')} className="text-xs font-bold text-brand-600">All</button>
            </div>
            <div className="rounded-2xl bg-amber-50 p-4 ring-1 ring-amber-100">
              <p className="flex items-center gap-1.5 text-[11px] font-bold text-amber-700">{anns[0].pinned ? <Pin className="size-3" /> : <Megaphone className="size-3" />} {anns[0].by} · {fmtRelative(anns[0].at)}</p>
              <p className="mt-1 font-bold">{anns[0].title}</p>
              <p className="mt-0.5 text-sm text-slate-600">{anns[0].body}</p>
            </div>
          </section>
        )}
      </div>
    </div>
  )
}
