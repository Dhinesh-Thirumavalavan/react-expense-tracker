import { useState } from 'react'
import { Award, Hourglass, Medal, NotebookPen, Sparkles, TrendingUp } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { chapterAccuracy, chapterOf, examStats, subjectOf } from '../../lib/selectors'
import { avg, cx, fmtDate, fmtRelative, pct } from '../../lib/utils'
import { Trend } from '../../ui/charts'
import { TopBar } from '../StudentApp'
import { resolveTest } from './Tests'

export function MyResults() {
  const db = useDB()
  const sid = useApp((s) => s.studentId)!
  const me = db.students.find((s) => s.id === sid)!
  const [tab, setTab] = useState<'exams' | 'mcq' | 'progress'>('exams')

  const exams = db.exams.filter((e) => me.subjectIds.includes(e.subjectId) && e.status === 'published').sort((a, b) => b.date.localeCompare(a.date))
  const awaiting = db.exams.filter((e) => me.subjectIds.includes(e.subjectId) && e.status === 'marks-entry')
  const mine = exams.map((e) => ({ e, m: db.marks.find((m) => m.examId === e.id && m.studentId === sid), st: examStats(db, e.id) })).filter((x) => x.m)
  const scored = mine.filter((x) => x.m!.marks !== null)
  const overall = Math.round(avg(scored.map((x) => pct(x.m!.marks!, x.e.maxMarks))))
  const chrono = [...scored].reverse()
  const attempts = db.attempts.filter((a) => a.studentId === sid).sort((a, b) => b.at.localeCompare(a.at))
  const mcqAvg = Math.round(avg(attempts.map((a) => pct(a.score, a.total))))
  const fresh = useApp((s) => s.fresh)

  return (
    <div>
      <TopBar title="My results" sub="Offline exams, MCQ tests & practice progress" />
      <div className="space-y-4 px-4 pt-4">
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-gradient-to-br from-brand-600 to-violet-600 p-3 text-white">
            <p className="text-[10px] font-bold opacity-80">EXAM AVG</p>
            <p className="text-2xl font-extrabold">{scored.length ? `${overall}%` : '—'}</p>
          </div>
          <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/60">
            <p className="text-[10px] font-bold text-slate-400">MCQ AVG</p>
            <p className="text-2xl font-extrabold">{attempts.length ? `${mcqAvg}%` : '—'}</p>
          </div>
          <div className="rounded-2xl bg-white p-3 ring-1 ring-slate-200/60">
            <p className="text-[10px] font-bold text-slate-400">TESTS</p>
            <p className="text-2xl font-extrabold">{mine.length + attempts.length}</p>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/60 p-1">
          {(['exams', 'mcq', 'progress'] as const).map((t) => (
            <button key={t} data-tour={`stu-res-${t}`} onClick={() => setTab(t)} className={cx('rounded-xl py-2 text-xs font-bold capitalize transition', tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>
              {t === 'mcq' ? 'MCQ' : t === 'exams' ? 'Exams' : 'Progress'}
            </button>
          ))}
        </div>

        {tab === 'exams' && (
          <>
            {chrono.length > 1 && (
              <div className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-slate-200/60">
                <p className="mb-2 flex items-center gap-1.5 text-sm font-extrabold"><TrendingUp className="size-4 text-brand-600" /> Score trend</p>
                <Trend points={chrono.map((x) => pct(x.m!.marks!, x.e.maxMarks))} labels={chrono.map((x) => subjectOf(db, x.e.subjectId).short)} height={110} />
              </div>
            )}
            {awaiting.map((e) => (
              <div key={e.id} className="flex items-center gap-3 rounded-2xl bg-amber-50 p-3.5 ring-1 ring-amber-100">
                <Hourglass className="size-5 text-amber-600" />
                <div className="flex-1">
                  <p className="text-sm font-bold">{e.title}</p>
                  <p className="text-[11px] text-amber-700">Written on {fmtDate(e.date)} · results awaited</p>
                </div>
              </div>
            ))}
            {mine.map(({ e, m, st }) => {
              const s = subjectOf(db, e.subjectId)
              const absent = m!.marks === null
              const p = absent ? 0 : pct(m!.marks!, e.maxMarks)
              const rank = absent ? 0 : st.rankOf(sid)
              return (
                <div key={e.id} data-tour={`stu-result-${e.id}`} className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-slate-200/60">
                  <div className="flex items-start gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-[11px] font-bold" style={{ color: s.color }}>{s.name} · {fmtDate(e.date)}</p>
                      <p className="font-extrabold">{e.title}</p>
                    </div>
                    {absent ? (
                      <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-600">Absent</span>
                    ) : (
                      <div className="text-right">
                        <p className="text-2xl leading-none font-extrabold">{m!.marks}<span className="text-sm text-slate-400">/{e.maxMarks}</span></p>
                        <p className={cx('text-xs font-bold', p >= 75 ? 'text-emerald-600' : p >= 35 ? 'text-amber-600' : 'text-rose-600')}>{p}%</p>
                      </div>
                    )}
                  </div>
                  {!absent && (
                    <>
                      <div className="relative mt-3 h-2.5 rounded-full bg-slate-100">
                        <div className="absolute inset-y-0 left-0 rounded-full" style={{ width: `${p}%`, background: s.color }} />
                        <div className="absolute -top-1 h-4.5 w-0.5 rounded bg-slate-900" style={{ left: `${st.avgPct}%` }} title="Class average" />
                      </div>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                        <span>Class avg <b className="text-slate-800">{st.avgPct}%</b> · Highest {st.high}</span>
                        <span className={cx('flex items-center gap-1 rounded-full px-2 py-0.5 font-bold', rank <= 3 ? 'bg-amber-50 text-amber-700' : 'bg-slate-100 text-slate-600')}>{rank <= 3 ? <Medal className="size-3" /> : <Award className="size-3" />}Rank {rank}/{st.present.length}</span>
                      </div>
                    </>
                  )}
                </div>
              )
            })}
            {mine.length === 0 && awaiting.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200/60">No exam results yet.</div>}
          </>
        )}

        {tab === 'mcq' && (
          <div className="space-y-2">
            {attempts.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200/60">Take an MCQ test to see results here.</div>}
            {attempts.map((a) => {
              const t = resolveTest(db, a.testId)
              const s = t ? subjectOf(db, t.subjectId) : null
              const p = pct(a.score, a.total)
              return (
                <button key={a.id} onClick={() => actions.studentGo('result', { id: a.id })} className={cx('flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-soft ring-1 ring-slate-200/60', fresh.includes(a.id) && 'fresh')}>
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl text-sm font-extrabold" style={{ background: (s?.color ?? '#64748b') + '15', color: s?.color }}>{p}%</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold">{t?.title ?? 'Test'}</p>
                    <p className="text-[11px] text-slate-500">{a.score}/{a.total} correct · {fmtRelative(a.at)}</p>
                  </div>
                </button>
              )
            })}
          </div>
        )}

        {tab === 'progress' && (
          <>
            <div className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-slate-200/60">
              <p className="mb-3 flex items-center gap-1.5 text-sm font-extrabold"><NotebookPen className="size-4 text-brand-600" /> Practice progress</p>
              <div className="space-y-3">
                {me.subjectIds.map((id) => {
                  const s = subjectOf(db, id)
                  const qs = db.questions.filter((q) => q.subjectId === id)
                  const done = db.practice.filter((p) => p.studentId === sid && qs.some((q) => q.id === p.questionId)).length
                  return (
                    <div key={id}>
                      <div className="mb-1 flex justify-between text-xs"><span className="font-bold">{s.name}</span><span className="text-slate-500">{done}/{qs.length}</span></div>
                      <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full transition-all duration-700" style={{ width: `${pct(done, qs.length)}%`, background: s.color }} /></div>
                    </div>
                  )
                })}
              </div>
            </div>
            <div className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-slate-200/60">
              <p className="mb-3 flex items-center gap-1.5 text-sm font-extrabold"><Sparkles className="size-4 text-amber-500" /> Focus chapters (from your MCQs)</p>
              {chapterAccuracy(db, undefined, sid).slice(0, 4).map((w) => {
                const c = chapterOf(db, w.chapterId)!
                const s = subjectOf(db, c.subjectId)
                return (
                  <button key={w.chapterId} onClick={() => actions.studentGo('chapter', { cid: c.id })} className="flex w-full items-center gap-3 border-b border-slate-100 py-2.5 text-left last:border-0">
                    <span className="size-2 rounded-full" style={{ background: s.color }} />
                    <span className="min-w-0 flex-1 truncate text-sm font-semibold">{c.name}</span>
                    <span className={cx('text-xs font-extrabold', w.pct < 60 ? 'text-rose-600' : 'text-amber-600')}>{w.pct}%</span>
                  </button>
                )
              })}
              {chapterAccuracy(db, undefined, sid).length === 0 && <p className="text-sm text-slate-400">Take MCQ tests to discover weak chapters.</p>}
            </div>
          </>
        )}
      </div>
    </div>
  )
}
