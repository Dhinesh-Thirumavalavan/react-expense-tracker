import { useEffect, useMemo, useState } from 'react'
import { ArrowLeft, CalendarDays, CheckCheck, ClipboardPen, Pencil, Plus, Send, UserX } from 'lucide-react'
import { actions, getState, useApp, useDB } from '../../lib/store'
import { examStats, subjectOf } from '../../lib/selectors'
import { cx, fmtDate, fmtDay, pct, today } from '../../lib/utils'
import type { ExamStatus } from '../../lib/types'
import { Avatar, Badge, Button, Card, Segmented, SubjectPill } from '../../ui/kit'
import { PageHeader } from '../common'

const statusMeta: Record<ExamStatus, { label: string; tone: 'sky' | 'amber' | 'green' }> = {
  scheduled: { label: 'Scheduled', tone: 'sky' },
  'marks-entry': { label: 'Marks entry', tone: 'amber' },
  published: { label: 'Results published', tone: 'green' },
}

export function Exams() {
  const id = useApp((s) => s.adminNav.params.id)
  return id ? <MarksEntry examId={id} /> : <ExamList />
}

function ExamList() {
  const db = useDB()
  const fresh = useApp((s) => s.fresh)
  const [f, setF] = useState<'all' | ExamStatus>('all')
  const list = db.exams.filter((e) => f === 'all' || e.status === f).sort((a, b) => b.date.localeCompare(a.date))
  return (
    <div>
      <PageHeader
        title="Offline exams"
        sub="Create the exam → students write it at the centre → enter marks → publish results"
        actions={
          <Button data-tour="create-exam" icon={<Plus className="size-4" />} onClick={() => actions.openSheet({ kind: 'exam' })}>
            Create exam
          </Button>
        }
      />
      <div className="mb-4 grid grid-cols-3 gap-2 @3xl:w-fit">
        {(['scheduled', 'marks-entry', 'published'] as ExamStatus[]).map((s, i) => (
          <div key={s} className="flex items-center gap-2 rounded-xl bg-white px-3 py-2 ring-1 ring-slate-200">
            <span className={cx('grid size-6 place-items-center rounded-full text-[11px] font-bold text-white', ['bg-sky-500', 'bg-amber-500', 'bg-emerald-500'][i])}>{i + 1}</span>
            <span className="text-[11px] leading-tight font-semibold text-slate-600">{statusMeta[s].label}</span>
          </div>
        ))}
      </div>
      <Segmented className="mb-4" value={f} onChange={setF} options={[{ value: 'all', label: 'All' }, { value: 'scheduled', label: 'Scheduled' }, { value: 'marks-entry', label: 'Marks entry' }, { value: 'published', label: 'Published' }]} />
      <div className="space-y-2.5">
        {list.map((e) => {
          const s = subjectOf(db, e.subjectId)
          const st = e.status === 'published' ? examStats(db, e.id) : null
          const m = statusMeta[e.status]
          return (
            <Card key={e.id} data-tour={`exam-${e.id}`} className={cx('flex cursor-pointer flex-col gap-3 p-4 transition hover:shadow-md @3xl:flex-row @3xl:items-center', fresh.includes(e.id) && 'fresh')} onClick={() => actions.adminGo('exams', { id: e.id })}>
              <div className="flex flex-1 items-center gap-3">
                <div className="w-12 shrink-0 rounded-xl bg-slate-50 py-1.5 text-center ring-1 ring-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">{fmtDay(e.date)}</p>
                  <p className="text-base leading-none font-extrabold">{fmtDate(e.date).split(' ')[0]}</p>
                  <p className="text-[10px] text-slate-500">{fmtDate(e.date).split(' ')[1]}</p>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-bold">{e.title}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-1.5">
                    <SubjectPill name={s.name} color={s.color} />
                    <span className="text-[11px] text-slate-500">Max {e.maxMarks} · {e.syllabus}</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-3">
                {st && <span className="text-xs text-slate-500">Avg <b className="text-slate-900">{Math.round(st.avg)}/{e.maxMarks}</b> · Pass {st.passPct}%</span>}
                <Badge tone={m.tone}>{m.label}</Badge>
                {e.status !== 'published' && (
                  <Button size="sm" variant={e.status === 'marks-entry' ? 'primary' : 'secondary'} data-tour={`enter-marks-${e.id}`}>
                    {e.status === 'marks-entry' ? 'Enter marks' : 'Open'}
                  </Button>
                )}
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}

/** Demo hook: other modules (guided demo) can push marks into the open form */
export const marksBus = { fill: null as null | ((v: Record<string, string>) => void) }

function MarksEntry({ examId }: { examId: string }) {
  const db = useDB()
  const exam = db.exams.find((e) => e.id === examId)
  const students = useMemo(() => (exam ? db.students.filter((s) => s.subjectIds.includes(exam.subjectId)) : []), [db.students, exam])
  const [vals, setVals] = useState<Record<string, string>>(() => {
    const o: Record<string, string> = {}
    for (const m of getState().db.marks.filter((x) => x.examId === examId)) o[m.studentId] = m.marks === null ? 'AB' : String(m.marks)
    return o
  })
  useEffect(() => {
    marksBus.fill = (v) => setVals((p) => ({ ...p, ...v }))
    return () => {
      marksBus.fill = null
    }
  }, [])
  if (!exam) return null
  const s = subjectOf(db, exam.subjectId)
  const entered = students.filter((st) => vals[st.id] !== undefined && vals[st.id] !== '').length
  const invalid = students.some((st) => {
    const v = vals[st.id]
    if (!v || v === 'AB') return false
    const n = Number(v)
    return Number.isNaN(n) || n < 0 || n > exam.maxMarks
  })
  const nums = students.map((st) => Number(vals[st.id])).filter((n, i) => vals[students[i].id] && vals[students[i].id] !== 'AB' && !Number.isNaN(n))
  const avgv = nums.length ? nums.reduce((a, b) => a + b, 0) / nums.length : 0

  const save = (publish: boolean) => {
    actions.saveMarks(
      exam.id,
      students.filter((st) => vals[st.id]).map((st) => ({ studentId: st.id, marks: vals[st.id] === 'AB' ? null : Number(vals[st.id]) })),
      publish,
    )
    if (publish) actions.adminGo('results', { exam: exam.id })
  }

  return (
    <div>
      <button onClick={() => actions.adminGo('exams')} className="mb-3 flex items-center gap-1 text-sm font-semibold text-slate-500 hover:text-slate-800">
        <ArrowLeft className="size-4" /> All exams
      </button>
      <PageHeader
        title={exam.title}
        sub={`${fmtDay(exam.date)}, ${fmtDate(exam.date, true)} · Max ${exam.maxMarks} marks · ${exam.syllabus}`}
        actions={<Button variant="secondary" size="sm" icon={<Pencil className="size-3.5" />} onClick={() => actions.openSheet({ kind: 'exam', id: exam.id })}>Edit exam</Button>}
      />
      {exam.status === 'scheduled' && exam.date > today() && (
        <Card className="mb-4 flex items-center gap-3 border-sky-200 bg-sky-50/60 p-4">
          <CalendarDays className="size-5 text-sky-600" />
          <p className="text-sm text-slate-700">This exam is scheduled for <b>{fmtDate(exam.date, true)}</b>. You can enter marks after students write it at the centre.</p>
        </Card>
      )}
      <div className="grid gap-5 @4xl:grid-cols-[1fr_280px]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-slate-100 px-4 py-3">
            <p className="text-sm font-bold">Marks entry <span className="font-medium text-slate-400">· {students.length} students</span></p>
            <SubjectPill name={s.name} color={s.color} />
          </div>
          <div className="divide-y divide-slate-100">
            {students.map((st) => {
              const v = vals[st.id] ?? ''
              const bad = v !== '' && v !== 'AB' && (Number.isNaN(Number(v)) || Number(v) < 0 || Number(v) > exam.maxMarks)
              const p = v && v !== 'AB' && !bad ? pct(Number(v), exam.maxMarks) : null
              return (
                <div key={st.id} data-tour={`marks-row-${st.id}`} className="flex items-center gap-3 px-4 py-2.5">
                  <Avatar name={st.name} size={34} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{st.name}</p>
                    <p className="text-[11px] text-slate-500">{st.rollNo}</p>
                  </div>
                  {p !== null && <span className={cx('hidden w-12 text-right text-xs font-bold @2xl:block', p >= 75 ? 'text-emerald-600' : p >= 35 ? 'text-amber-600' : 'text-rose-600')}>{p}%</span>}
                  <button
                    title="Mark absent"
                    onClick={() => setVals((o) => ({ ...o, [st.id]: v === 'AB' ? '' : 'AB' }))}
                    className={cx('rounded-lg p-2 transition', v === 'AB' ? 'bg-rose-100 text-rose-600' : 'text-slate-300 hover:bg-slate-100 hover:text-slate-500')}
                  >
                    <UserX className="size-4" />
                  </button>
                  <div className="relative">
                    <input
                      inputMode="numeric"
                      value={v}
                      disabled={v === 'AB'}
                      placeholder="—"
                      onChange={(e) => setVals((o) => ({ ...o, [st.id]: e.target.value.replace(/[^0-9.]/g, '') }))}
                      className={cx('h-10 w-20 rounded-xl border pr-9 pl-3 text-right text-sm font-bold outline-none transition focus:ring-4', bad ? 'border-rose-300 bg-rose-50 focus:ring-rose-100' : 'border-slate-200 focus:border-brand-400 focus:ring-brand-100', v === 'AB' && 'bg-rose-50 text-rose-500')}
                    />
                    <span className="pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-[10px] font-semibold text-slate-400">/{exam.maxMarks}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </Card>
        <div className="space-y-3 @4xl:sticky @4xl:top-0 @4xl:self-start">
          <Card className="p-4">
            <p className="text-xs font-semibold text-slate-500">Progress</p>
            <p className="mt-1 text-2xl font-extrabold">{entered}<span className="text-base text-slate-400">/{students.length}</span></p>
            <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100">
              <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${pct(entered, students.length)}%` }} />
            </div>
            <p className="mt-3 text-xs text-slate-500">Class average so far: <b className="text-slate-800">{avgv ? `${avgv.toFixed(1)} / ${exam.maxMarks}` : '—'}</b></p>
            {invalid && <p className="mt-2 text-xs font-semibold text-rose-600">Some marks exceed {exam.maxMarks}. Please correct them.</p>}
          </Card>
          <Button className="w-full" variant="secondary" icon={<CheckCheck className="size-4" />} disabled={invalid || entered === 0} onClick={() => save(false)}>Save draft</Button>
          <Button data-tour="publish-results" className="w-full" size="lg" icon={<Send className="size-4" />} disabled={invalid || entered === 0} onClick={() => save(true)}>
            Publish results
          </Button>
          <p className="flex items-start gap-1.5 text-[11px] text-slate-400"><ClipboardPen className="mt-0.5 size-3.5 shrink-0" /> Students see marks, rank and class average in their app once published.</p>
        </div>
      </div>
    </div>
  )
}
