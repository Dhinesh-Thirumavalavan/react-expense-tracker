import { useContext, useEffect, useMemo, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, CircleCheck, CircleX, Clock, ListChecks, RotateCcw, Trophy, X } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { bestAttempt, subjectOf } from '../../lib/selectors'
import type { DB, McqTest } from '../../lib/types'
import { cx, fmtRelative, pct } from '../../lib/utils'
import { Ring } from '../../ui/kit'
import { FramedCtx, TopBar } from '../StudentApp'

export const quickPracticeId = (cid: string) => `quick:${cid}`

/** Resolves real tests and on-the-fly chapter quick practice */
export function resolveTest(db: DB, id: string): McqTest | undefined {
  if (id.startsWith('quick:')) {
    const cid = id.slice(6)
    const ch = db.chapters.find((c) => c.id === cid)
    if (!ch) return undefined
    const ids = db.mcqs.filter((m) => m.chapterId === cid).map((m) => m.id)
    return { id, title: `Quick practice · ${ch.name}`, subjectId: ch.subjectId, mcqIds: ids, durationMin: Math.max(2, ids.length), published: true, createdAt: '' }
  }
  return db.tests.find((t) => t.id === id)
}

export function TestList() {
  const db = useDB()
  const sid = useApp((s) => s.studentId)!
  const me = db.students.find((s) => s.id === sid)!
  const [tab, setTab] = useState<'pending' | 'done'>('pending')
  const tests = db.tests.filter((t) => t.published && me.subjectIds.includes(t.subjectId))
  const pending = tests.filter((t) => !bestAttempt(db, sid, t.id))
  const done = tests.filter((t) => bestAttempt(db, sid, t.id))
  const list = tab === 'pending' ? pending : done
  return (
    <div>
      <TopBar title="MCQ tests" sub="Answer in the app · instant results" />
      <div className="space-y-3 px-4 pt-4">
        <div className="grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/60 p-1">
          {(['pending', 'done'] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} className={cx('rounded-xl py-2 text-xs font-bold transition', tab === t ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>
              {t === 'pending' ? `To do (${pending.length})` : `Completed (${done.length})`}
            </button>
          ))}
        </div>
        {list.length === 0 && <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200/60">{tab === 'pending' ? 'All caught up! 🎉' : 'No completed tests yet.'}</div>}
        {list.map((t) => {
          const s = subjectOf(db, t.subjectId)
          const a = bestAttempt(db, sid, t.id)
          return (
            <div key={t.id} data-tour={`stu-test-${t.id}`} className="rounded-3xl bg-white p-4 shadow-soft ring-1 ring-slate-200/60">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-2xl" style={{ background: s.color + '15', color: s.color }}><ListChecks className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[11px] font-bold" style={{ color: s.color }}>{s.name}</p>
                  <p className="font-extrabold leading-snug">{t.title}</p>
                  <p className="mt-1 flex items-center gap-2 text-[11px] text-slate-500"><span>{t.mcqIds.length} questions</span><span className="flex items-center gap-0.5"><Clock className="size-3" />{t.durationMin} min</span></p>
                </div>
                {a && (
                  <Ring value={pct(a.score, a.total)} size={46} stroke={5} color={pct(a.score, a.total) >= 75 ? '#10b981' : '#f59e0b'} track="#f1f5f9">
                    <span className="text-[11px] font-extrabold">{a.score}/{a.total}</span>
                  </Ring>
                )}
              </div>
              <div className="mt-3 flex gap-2">
                {a && <button onClick={() => actions.studentGo('result', { id: a.id })} className="flex-1 rounded-xl bg-slate-100 py-2.5 text-xs font-bold text-slate-700">View result</button>}
                <button data-tour={`stu-start-${t.id}`} onClick={() => actions.studentGo('test', { id: t.id })} className={cx('flex-1 rounded-xl py-2.5 text-xs font-bold text-white', a ? 'bg-slate-900' : 'bg-brand-600 shadow-md shadow-brand-600/30')}>
                  {a ? 'Retake' : 'Start test'}
                </button>
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}

export function TakeTest({ testId, autoplay }: { testId: string; autoplay?: boolean }) {
  const db = useDB()
  const framed = useContext(FramedCtx)
  const sid = useApp((s) => s.studentId)!
  const test = useMemo(() => resolveTest(db, testId), [db, testId])
  const mcqs = useMemo(() => (test ? test.mcqIds.map((id) => db.mcqs.find((m) => m.id === id)!).filter(Boolean) : []), [db.mcqs, test])
  const [idx, setIdx] = useState(0)
  const [answers, setAnswers] = useState<(number | null)[]>(() => mcqs.map(() => null))
  const [confirm, setConfirm] = useState(false)
  const [left, setLeft] = useState((test?.durationMin ?? 10) * 60)
  const started = useRef(Date.now())
  const submitted = useRef(false)

  const submit = (ans = answers) => {
    if (!test || submitted.current) return
    submitted.current = true
    const score = ans.filter((a, i) => a === mcqs[i].answer).length
    const id = actions.submitAttempt({ testId: test.id, studentId: sid, answers: ans, score, total: mcqs.length, timeSec: Math.round((Date.now() - started.current) / 1000) })
    actions.studentGo('result', { id })
  }

  useEffect(() => {
    const t = window.setInterval(() => setLeft((l) => Math.max(0, l - 1)), 1000)
    return () => window.clearInterval(t)
  }, [])
  useEffect(() => {
    if (left === 0) submit()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [left])

  // Guided demo: answer automatically (one deliberate mistake for realism)
  useEffect(() => {
    if (!autoplay || !mcqs.length) return
    const timers: number[] = []
    const plan = mcqs.map((m, i) => (i === 3 ? (m.answer + 1) % 4 : m.answer))
    const ans = [...answers]
    plan.forEach((choice, i) => {
      timers.push(window.setTimeout(() => { setIdx(i); }, i * 1100))
      timers.push(window.setTimeout(() => { ans[i] = choice; setAnswers([...ans]) }, i * 1100 + 550))
    })
    timers.push(window.setTimeout(() => setConfirm(true), plan.length * 1100 + 200))
    timers.push(window.setTimeout(() => submit(ans), plan.length * 1100 + 1400))
    return () => timers.forEach((t) => window.clearTimeout(t))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoplay, mcqs.length])

  if (!test || !mcqs.length) return null
  const s = subjectOf(db, test.subjectId)
  const q = mcqs[idx]
  const answered = answers.filter((a) => a !== null).length
  const mm = String(Math.floor(left / 60)).padStart(2, '0')
  const ss = String(left % 60).padStart(2, '0')

  return (
    <div className="flex h-full flex-col bg-slate-50">
      <div className={cx('px-4 pb-3', framed ? 'pt-12' : 'pt-4')}>
        <div className="flex items-center gap-3">
          <button onClick={() => actions.studentGo('tests')} className="grid size-9 place-items-center rounded-full bg-white shadow-sm ring-1 ring-slate-200"><X className="size-4" /></button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-extrabold">{test.title}</p>
            <p className="text-[11px] font-semibold" style={{ color: s.color }}>{s.name}</p>
          </div>
          <span className={cx('flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-extrabold tabular-nums', left < 60 ? 'bg-rose-100 text-rose-700' : 'bg-slate-900 text-white')}><Clock className="size-3.5" />{mm}:{ss}</span>
        </div>
        <div className="mt-3 flex gap-1">
          {mcqs.map((_, i) => (
            <button key={i} onClick={() => setIdx(i)} className={cx('h-1.5 flex-1 rounded-full transition-all', i === idx ? 'bg-brand-600' : answers[i] !== null ? 'bg-brand-300' : 'bg-slate-200')} />
          ))}
        </div>
      </div>

      <div className="no-scrollbar flex-1 overflow-y-auto px-4 pb-4">
        <div key={idx} className="animate-fade-up rounded-3xl bg-white p-5 shadow-soft ring-1 ring-slate-200/60">
          <p className="text-[11px] font-bold tracking-wide text-slate-400 uppercase">Question {idx + 1} of {mcqs.length}</p>
          <p className="mt-2 text-[17px] leading-snug font-bold text-slate-900">{q.text}</p>
          <div className="mt-5 space-y-2.5">
            {q.options.map((o, k) => {
              const on = answers[idx] === k
              return (
                <button key={k} data-tour={`stu-opt-${k}`} onClick={() => setAnswers((a) => a.map((x, i) => (i === idx ? k : x)))} className={cx('flex w-full items-center gap-3 rounded-2xl border-2 p-3.5 text-left text-sm font-semibold transition-all active:scale-[0.99]', on ? 'border-brand-500 bg-brand-50 text-brand-900' : 'border-slate-100 bg-slate-50 text-slate-700')}>
                  <span className={cx('grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold transition', on ? 'bg-brand-600 text-white' : 'bg-white text-slate-500 ring-1 ring-slate-200')}>{on ? <Check className="size-4" /> : 'ABCD'[k]}</span>
                  {o}
                </button>
              )
            })}
          </div>
        </div>
      </div>

      <div className={cx('flex gap-2 border-t border-slate-200/70 bg-white px-4 pt-3', framed ? 'pb-8' : 'pb-4')}>
        <button disabled={idx === 0} onClick={() => setIdx(idx - 1)} className="grid h-12 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-700 disabled:opacity-40"><ArrowLeft className="size-5" /></button>
        {idx < mcqs.length - 1 ? (
          <button onClick={() => setIdx(idx + 1)} className="flex h-12 flex-1 items-center justify-center gap-2 rounded-2xl bg-slate-900 text-sm font-bold text-white">Next <ArrowRight className="size-4" /></button>
        ) : (
          <button data-tour="stu-submit" onClick={() => setConfirm(true)} className="h-12 flex-1 rounded-2xl bg-brand-600 text-sm font-bold text-white shadow-md shadow-brand-600/30">Submit test</button>
        )}
      </div>

      {confirm && (
        <div className="absolute inset-0 z-40 flex items-end bg-slate-950/40 p-3">
          <div className="w-full animate-sheet rounded-3xl bg-white p-5 text-center">
            <p className="text-lg font-extrabold">Submit your answers?</p>
            <p className="mt-1 text-sm text-slate-500">You answered <b>{answered}</b> of {mcqs.length}. Results are shown instantly.</p>
            <div className={cx('mt-4 flex gap-2', framed && 'mb-5')}>
              <button onClick={() => setConfirm(false)} className="h-12 flex-1 rounded-2xl bg-slate-100 text-sm font-bold">Review</button>
              <button data-tour="stu-confirm-submit" onClick={() => submit()} className="h-12 flex-1 rounded-2xl bg-brand-600 text-sm font-bold text-white">Submit</button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export function AttemptResult({ id }: { id: string }) {
  const db = useDB()
  const a = db.attempts.find((x) => x.id === id)
  const test = a ? resolveTest(db, a.testId) : undefined
  if (!a || !test) return null
  const s = subjectOf(db, test.subjectId)
  const p = pct(a.score, a.total)
  const wrong = a.answers.filter((x, i) => x !== null && x !== db.mcqs.find((m) => m.id === test.mcqIds[i])?.answer).length
  const skipped = a.answers.filter((x) => x === null).length
  return (
    <div>
      <TopBar title="Test result" sub={test.title} back={() => actions.studentGo('tests')} />
      <div className="space-y-4 px-4 pt-4">
        <div data-tour="stu-score" className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-slate-900 to-slate-800 p-6 text-center text-white">
          <div className="absolute -top-10 left-1/2 size-48 -translate-x-1/2 rounded-full blur-3xl" style={{ background: s.color + '66' }} />
          <div className="relative">
            <Ring value={p} size={124} stroke={10} color={p >= 75 ? '#34d399' : p >= 50 ? '#fbbf24' : '#fb7185'} track="rgba(255,255,255,.12)">
              <div>
                <p className="text-3xl font-extrabold">{a.score}<span className="text-lg text-slate-400">/{a.total}</span></p>
                <p className="text-[11px] font-semibold text-slate-400">{p}%</p>
              </div>
            </Ring>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-lg font-extrabold">{p >= 75 && <Trophy className="size-5 text-amber-300" />}{p >= 90 ? 'Outstanding!' : p >= 75 ? 'Great work!' : p >= 50 ? 'Good effort — keep going' : 'Revise this chapter again'}</p>
            <p className="text-xs text-slate-400">Submitted {fmtRelative(a.at)} · {Math.floor(a.timeSec / 60)}m {a.timeSec % 60}s</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {[
            { l: 'Correct', v: a.score, c: 'text-emerald-600 bg-emerald-50' },
            { l: 'Wrong', v: wrong, c: 'text-rose-600 bg-rose-50' },
            { l: 'Skipped', v: skipped, c: 'text-slate-600 bg-slate-100' },
          ].map((x) => (
            <div key={x.l} className={cx('rounded-2xl p-3 text-center', x.c)}>
              <p className="text-xl font-extrabold">{x.v}</p>
              <p className="text-[11px] font-bold">{x.l}</p>
            </div>
          ))}
        </div>
        <h3 className="pt-1 font-extrabold">Review</h3>
        {test.mcqIds.map((mid, i) => {
          const m = db.mcqs.find((x) => x.id === mid)
          if (!m) return null
          const ans = a.answers[i]
          const ok = ans === m.answer
          return (
            <div key={mid} className="rounded-2xl bg-white p-4 shadow-soft ring-1 ring-slate-200/60">
              <div className="flex items-start gap-2">
                {ok ? <CircleCheck className="mt-0.5 size-5 shrink-0 text-emerald-500" /> : <CircleX className="mt-0.5 size-5 shrink-0 text-rose-500" />}
                <p className="text-sm font-bold">{i + 1}. {m.text}</p>
              </div>
              <div className="mt-2 space-y-1 pl-7 text-xs">
                {!ok && ans !== null && <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-rose-700">Your answer: {m.options[ans]}</p>}
                <p className="rounded-lg bg-emerald-50 px-2.5 py-1.5 font-semibold text-emerald-700">Correct: {m.options[m.answer]}</p>
              </div>
            </div>
          )
        })}
        <button onClick={() => actions.studentGo('test', { id: test.id })} className="flex w-full items-center justify-center gap-2 rounded-2xl bg-slate-900 py-3.5 text-sm font-bold text-white"><RotateCcw className="size-4" /> Retake test</button>
      </div>
    </div>
  )
}
