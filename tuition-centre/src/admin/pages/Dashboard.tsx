import { useMemo } from 'react'
import { CalendarCheck, ChevronRight, ClipboardPen, IndianRupee, Library, ListChecks, Megaphone, Plus, Target, TrendingUp, UserPlus, Users } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { activeYear, examStats, studentOf, upcomingEvents } from '../../lib/selectors'
import { avg, daysBetween, fmtDate, fmtDay, fmtRelative, inr, pct, today } from '../../lib/utils'
import { Avatar, Badge, Bar, Card, SectionTitle, Stat, SubjectPill } from '../../ui/kit'
import { Columns } from '../../ui/charts'

export function Dashboard() {
  const db = useDB()
  const admin = useApp((s) => s.db.admins.find((a) => a.id === s.adminId))
  const t = today()
  const year = activeYear(db)

  const stats = useMemo(() => {
    const lastAtt = [...db.attendance].filter((a) => a.marked).sort((a, b) => b.date.localeCompare(a.date))[0]
    const month = t.slice(0, 7)
    const monthFees = db.fees.filter((f) => f.month === month)
    const pending = db.fees.filter((f) => !f.paidOn)
    const published = db.exams.filter((e) => e.status === 'published')
    const subjectPerf = db.subjects.map((s) => {
      const ex = published.filter((e) => e.subjectId === s.id)
      return { label: s.short, value: Math.round(avg(ex.map((e) => examStats(db, e.id).avgPct))), color: s.color, sub: s.name }
    })
    return {
      lastAtt,
      attPct: lastAtt ? pct(lastAtt.present.length, db.students.length) : 0,
      collected: monthFees.filter((f) => f.paidOn).reduce((a, f) => a + f.amount, 0),
      monthTotal: monthFees.reduce((a, f) => a + f.amount, 0),
      pendingAmt: pending.reduce((a, f) => a + f.amount, 0),
      pendingCount: new Set(pending.map((f) => f.studentId)).size,
      subjectPerf,
      overall: Math.round(avg(subjectPerf.filter((s) => s.value).map((s) => s.value))),
    }
  }, [db, t])

  const recent = [...db.attempts].sort((a, b) => b.at.localeCompare(a.at)).slice(0, 5)
  const marksPending = db.exams.filter((e) => e.status === 'marks-entry')
  const days = daysBetween(t, year.publicExam)
  const hour = new Date().getHours()

  return (
    <div className="space-y-5">
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-brand-600 via-brand-600 to-violet-600 p-5 text-white @4xl:p-7">
        <div className="absolute -top-16 -right-10 size-64 rounded-full bg-white/10 blur-2xl" />
        <div className="relative flex flex-col gap-4 @3xl:flex-row @3xl:items-center @3xl:justify-between">
          <div>
            <p className="text-sm text-brand-100">Good {hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'},</p>
            <h2 className="text-2xl font-extrabold tracking-tight @4xl:text-3xl">{admin?.name} 👋</h2>
            <p className="mt-1 text-sm text-brand-100">
              Academic year {year.label} · <b className="text-white">{days > 0 ? `${days} days` : 'Exams underway'}</b> to public exams (tentative)
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <QuickAction icon={<UserPlus className="size-4" />} label="Add student" tour="qa-student" onClick={() => actions.openSheet({ kind: 'student' })} />
            <QuickAction icon={<Library className="size-4" />} label="Add question" onClick={() => actions.openSheet({ kind: 'question' })} />
            <QuickAction icon={<ClipboardPen className="size-4" />} label="Create exam" onClick={() => actions.openSheet({ kind: 'exam' })} />
            <QuickAction icon={<Megaphone className="size-4" />} label="Announce" onClick={() => actions.openSheet({ kind: 'announcement' })} />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4 @4xl:gap-4" data-tour="dash-stats">
        <Stat label="Active students" value={db.students.length} sub={`${db.subjects.length} subjects offered`} icon={<Users className="size-4" />} tone="#6366f1" />
        <Stat label="Attendance (last class)" value={`${stats.attPct}%`} sub={stats.lastAtt ? `${fmtDay(stats.lastAtt.date)}, ${fmtDate(stats.lastAtt.date)}` : '—'} icon={<CalendarCheck className="size-4" />} tone="#10b981" />
        <Stat label="Fees collected (month)" value={inr(stats.collected)} sub={`${inr(stats.pendingAmt)} pending · ${stats.pendingCount} students`} icon={<IndianRupee className="size-4" />} tone="#f59e0b" />
        <Stat label="Avg. offline exam score" value={`${stats.overall}%`} sub="Across published exams" icon={<Target className="size-4" />} tone="#ec4899" />
      </div>

      {marksPending.length > 0 && (
        <Card className="flex flex-col gap-3 border-amber-200 bg-amber-50/60 p-4 @2xl:flex-row @2xl:items-center">
          <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <ClipboardPen className="size-5" />
          </span>
          <div className="flex-1">
            <p className="font-bold text-slate-900">Marks entry pending</p>
            <p className="text-sm text-slate-600">{marksPending.map((e) => e.title).join(', ')} — written at the centre, waiting for marks.</p>
          </div>
          <button onClick={() => actions.adminGo('exams', { id: marksPending[0].id })} className="flex items-center gap-1 self-start rounded-xl bg-amber-500 px-4 py-2 text-sm font-bold text-white hover:bg-amber-600 @2xl:self-center">
            Enter marks <ChevronRight className="size-4" />
          </button>
        </Card>
      )}

      <div className="grid gap-5 @4xl:grid-cols-3">
        <Card className="p-5 @4xl:col-span-2">
          <SectionTitle title="Subject performance" sub="Average % in published offline exams" action={<Badge tone="green" icon={<TrendingUp className="size-3" />}>Live</Badge>} />
          <Columns data={stats.subjectPerf} max={100} suffix="%" height={170} />
        </Card>
        <Card className="p-5">
          <SectionTitle title="Upcoming" action={<button onClick={() => actions.adminGo('calendar')} className="text-xs font-semibold text-brand-600">Calendar</button>} />
          <div className="space-y-3">
            {upcomingEvents(db, 5).map((e) => (
              <div key={e.id} className="flex items-center gap-3">
                <div className="w-11 shrink-0 rounded-xl bg-slate-50 py-1 text-center ring-1 ring-slate-100">
                  <p className="text-[10px] font-semibold text-slate-400 uppercase">{fmtDay(e.date)}</p>
                  <p className="text-sm font-extrabold">{fmtDate(e.date).split(' ')[0]}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{e.title}</p>
                  <p className="text-xs text-slate-500">{fmtDate(e.date, true)}</p>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="grid gap-5 @4xl:grid-cols-2">
        <Card className="p-5">
          <SectionTitle title="Recent MCQ attempts" sub="Auto-evaluated in the student app" action={<button onClick={() => actions.adminGo('mcq')} className="text-xs font-semibold text-brand-600">All tests</button>} />
          <div className="divide-y divide-slate-100">
            {recent.map((a) => {
              const s = studentOf(db, a.studentId)
              const test = db.tests.find((x) => x.id === a.testId) ?? { title: 'Chapter quick practice' }
              const p = pct(a.score, a.total)
              return (
                <div key={a.id} className="flex items-center gap-3 py-2.5">
                  <Avatar name={s?.name ?? '?'} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{s?.name}</p>
                    <p className="truncate text-xs text-slate-500">{test?.title} · {fmtRelative(a.at)}</p>
                  </div>
                  <Badge tone={p >= 75 ? 'green' : p >= 50 ? 'amber' : 'rose'}>
                    {a.score}/{a.total}
                  </Badge>
                </div>
              )
            })}
          </div>
        </Card>
        <Card className="p-5">
          <SectionTitle title="Content overview" sub="Question bank & tests" action={<button onClick={() => actions.adminGo('questions')} className="text-xs font-semibold text-brand-600">Open bank</button>} />
          <div className="space-y-3.5">
            {db.subjects.map((s) => {
              const qs = db.questions.filter((q) => q.subjectId === s.id)
              const imp = qs.filter((q) => q.important).length
              return (
                <div key={s.id}>
                  <div className="mb-1 flex items-center justify-between text-sm">
                    <SubjectPill name={s.name} color={s.color} />
                    <span className="text-xs text-slate-500">
                      <b className="text-slate-800">{qs.length}</b> questions · {imp} important · {db.mcqs.filter((m) => m.subjectId === s.id).length} MCQs
                    </span>
                  </div>
                  <Bar value={(qs.length / 15) * 100} color={s.color} />
                </div>
              )
            })}
          </div>
          <div className="mt-4 flex gap-2">
            <button onClick={() => actions.openSheet({ kind: 'question' })} className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200">
              <Plus className="size-3.5" /> Question
            </button>
            <button onClick={() => actions.adminGo('mcq')} className="flex items-center gap-1 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200">
              <ListChecks className="size-3.5" /> MCQ tests
            </button>
          </div>
        </Card>
      </div>
      <p className="text-center text-[11px] text-slate-400">All names, questions and marks shown are sample data for demonstration.</p>
    </div>
  )
}

function QuickAction({ icon, label, onClick, tour }: { icon: React.ReactNode; label: string; onClick: () => void; tour?: string }) {
  return (
    <button data-tour={tour} onClick={onClick} className="flex items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white ring-1 ring-white/20 backdrop-blur transition hover:bg-white/25">
      {icon}
      {label}
    </button>
  )
}
