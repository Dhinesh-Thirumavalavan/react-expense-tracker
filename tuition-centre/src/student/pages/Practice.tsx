import { BookOpen, ChevronRight, FileText, ListChecks, NotebookPen, Repeat, Star, Zap } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { subjectOf } from '../../lib/selectors'
import { cx, pct, today } from '../../lib/utils'
import { Ring } from '../../ui/kit'
import { TopBar } from '../StudentApp'
import { quickPracticeId } from './Tests'

export function SubjectList() {
  const db = useDB()
  const sid = useApp((s) => s.studentId)!
  const me = db.students.find((s) => s.id === sid)!
  return (
    <div>
      <TopBar title="Practice" sub="Subject → chapter → question category" />
      <div className="space-y-3 px-4 pt-4">
        {me.subjectIds.map((id) => {
          const s = subjectOf(db, id)
          const qs = db.questions.filter((q) => q.subjectId === id)
          const done = db.practice.filter((p) => p.studentId === sid && qs.some((q) => q.id === p.questionId)).length
          const chs = db.chapters.filter((c) => c.subjectId === id).length
          return (
            <button key={id} data-tour={`stu-subject-${id}`} onClick={() => actions.studentGo('subject', { sid: id })} className="flex w-full items-center gap-4 rounded-3xl bg-white p-4 text-left shadow-soft ring-1 ring-slate-200/60 active:scale-[0.99]">
              <Ring value={pct(done, qs.length)} size={58} stroke={6} color={s.color} track={s.color + '20'}>
                <span className="text-xs font-extrabold" style={{ color: s.color }}>{s.short}</span>
              </Ring>
              <div className="min-w-0 flex-1">
                <p className="font-extrabold">{s.name}</p>
                <p className="text-xs text-slate-500">{chs} chapters · {qs.length} questions</p>
                <p className="mt-1 text-[11px] font-semibold" style={{ color: s.color }}>{done} practised · {pct(done, qs.length)}%</p>
              </div>
              <ChevronRight className="size-5 text-slate-300" />
            </button>
          )
        })}
        <div className="flex items-start gap-3 rounded-2xl bg-sky-50 p-3.5 text-sky-800 ring-1 ring-sky-100">
          <NotebookPen className="mt-0.5 size-5 shrink-0" />
          <p className="text-xs leading-relaxed">Read each question on screen and <b>write the answer in your notebook</b>. Tick it as practised to track your progress. 1-mark questions are practised as MCQ tests.</p>
        </div>
      </div>
    </div>
  )
}

export function SubjectView({ sid: subId }: { sid: string }) {
  const db = useDB()
  const sid = useApp((s) => s.studentId)!
  const s = subjectOf(db, subId)
  const chapters = db.chapters.filter((c) => c.subjectId === subId).sort((a, b) => a.no - b.no)
  return (
    <div>
      <TopBar title={s.name} sub={`${chapters.length} chapters`} back={() => actions.studentGo('subjects')} right={<button onClick={() => actions.studentGo('papers', { sid: subId })} className="flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-[11px] font-bold text-slate-700 shadow-sm ring-1 ring-slate-200"><FileText className="size-3.5" /> Past papers</button>} />
      <div className="space-y-2 px-4 pt-4">
        {chapters.map((c) => {
          const qs = db.questions.filter((q) => q.chapterId === c.id)
          const done = db.practice.filter((p) => p.studentId === sid && qs.some((q) => q.id === p.questionId)).length
          const imp = qs.filter((q) => q.important).length
          const rep = qs.filter((q) => q.repeatedYears.length).length
          return (
            <button key={c.id} data-tour={`stu-chapter-${c.id}`} onClick={() => actions.studentGo('chapter', { cid: c.id })} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3.5 text-left shadow-soft ring-1 ring-slate-200/60 active:scale-[0.99]">
              <span className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold" style={{ background: s.color + '15', color: s.color }}>{c.no}</span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{c.name}</p>
                <div className="mt-1 flex items-center gap-2 text-[11px] text-slate-500">
                  <span>{qs.length} Qs</span>
                  {imp > 0 && <span className="flex items-center gap-0.5 font-semibold text-amber-600"><Star className="size-3 fill-current" />{imp}</span>}
                  {rep > 0 && <span className="flex items-center gap-0.5 font-semibold text-violet-600"><Repeat className="size-3" />{rep}</span>}
                </div>
              </div>
              {qs.length > 0 && <span className={cx('text-[11px] font-bold', done === qs.length ? 'text-emerald-600' : 'text-slate-400')}>{done}/{qs.length}</span>}
              <ChevronRight className="size-4 text-slate-300" />
            </button>
          )
        })}
      </div>
    </div>
  )
}

export function ChapterView({ cid, cat = 'all', marks = '0' }: { cid: string; cat?: string; marks?: string }) {
  const db = useDB()
  const sid = useApp((s) => s.studentId)!
  const ch = db.chapters.find((c) => c.id === cid)!
  const s = subjectOf(db, ch.subjectId)
  const m = Number(marks)
  const all = db.questions.filter((q) => q.chapterId === cid)
  const byCat = all.filter((q) => (cat === 'imp' ? q.important : cat === 'rep' ? q.repeatedYears.length > 0 : true))
  const list = byCat.filter((q) => !m || q.marks === m).sort((a, b) => a.marks - b.marks)
  const fresh = useApp((st) => st.fresh)
  const mcqs = db.mcqs.filter((x) => x.chapterId === cid)
  const set = (p: Record<string, string>) => actions.studentGo('chapter', { cid, cat, marks, ...p })
  const isDone = (qid: string) => db.practice.some((p) => p.studentId === sid && p.questionId === qid)

  return (
    <div>
      <TopBar title={ch.name} sub={`${s.name} · Chapter ${ch.no}`} back={() => actions.studentGo('subject', { sid: s.id })} />
      <div className="space-y-3 px-4 pt-4">
        <div className="grid grid-cols-3 gap-1.5 rounded-2xl bg-slate-200/60 p-1">
          {[
            { v: 'all', l: 'All', icon: <BookOpen className="size-3.5" />, n: all.length },
            { v: 'imp', l: 'Important', icon: <Star className="size-3.5" />, n: all.filter((q) => q.important).length },
            { v: 'rep', l: 'Repeated', icon: <Repeat className="size-3.5" />, n: all.filter((q) => q.repeatedYears.length).length },
          ].map((o) => (
            <button key={o.v} data-tour={`stu-cat-${o.v}`} onClick={() => set({ cat: o.v })} className={cx('flex items-center justify-center gap-1 rounded-xl py-2 text-xs font-bold transition', cat === o.v ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500')}>
              {o.icon}
              {o.l}
              <span className={cx('rounded-full px-1.5 text-[10px]', cat === o.v ? 'bg-slate-100' : 'bg-white/60')}>{o.n}</span>
            </button>
          ))}
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4">
          {[0, 2, 3, 5].map((x) => (
            <button key={x} data-tour={`stu-marks-${x}`} onClick={() => set({ marks: String(x) })} className={cx('h-8 shrink-0 rounded-full px-3.5 text-xs font-bold transition', m === x ? 'text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200')} style={m === x ? { background: s.color } : undefined}>
              {x ? `${x} marks` : 'All marks'} <span className="opacity-70">({byCat.filter((q) => !x || q.marks === x).length})</span>
            </button>
          ))}
        </div>

        {mcqs.length > 0 && (
          <button onClick={() => actions.studentGo('test', { id: quickPracticeId(cid) })} className="flex w-full items-center gap-3 rounded-2xl p-3 text-left text-white shadow-md active:scale-[0.99]" style={{ background: `linear-gradient(135deg, ${s.color}, ${s.color}bb)` }}>
            <span className="grid size-9 place-items-center rounded-xl bg-white/20"><Zap className="size-5" /></span>
            <div className="flex-1">
              <p className="text-sm font-bold">1-mark quick practice</p>
              <p className="text-[11px] opacity-90">{mcqs.length} MCQs from this chapter · auto-evaluated</p>
            </div>
            <ListChecks className="size-5 opacity-80" />
          </button>
        )}

        {list.length === 0 ? (
          <div className="rounded-2xl bg-white p-8 text-center text-sm text-slate-500 ring-1 ring-slate-200/60">No questions in this filter yet.</div>
        ) : (
          list.map((q, i) => {
            const done = isDone(q.id)
            return (
              <div key={q.id} data-tour={`stu-q-${q.id}`} className={cx('rounded-2xl bg-white p-4 shadow-soft ring-1 transition', done ? 'ring-emerald-200' : 'ring-slate-200/60', fresh.includes(q.id) && 'fresh')}>
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md px-1.5 py-0.5 text-[10px] font-extrabold text-white" style={{ background: s.color }}>{q.marks} MARK{q.marks > 1 ? 'S' : ''}</span>
                  {q.important && <span className="flex items-center gap-0.5 rounded-md bg-amber-50 px-1.5 py-0.5 text-[10px] font-bold text-amber-700"><Star className="size-2.5 fill-current" /> IMP</span>}
                  {q.repeatedYears.length > 0 && <span className="flex items-center gap-0.5 rounded-md bg-violet-50 px-1.5 py-0.5 text-[10px] font-bold text-violet-700"><Repeat className="size-2.5" /> {q.repeatedYears.length}×</span>}
                  {q.createdAt === today() && <span className="rounded-md bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700">NEW</span>}
                  <span className="ml-auto text-[11px] font-bold text-slate-300">Q{i + 1}</span>
                </div>
                <p className="mt-2.5 text-[15px] leading-relaxed font-semibold text-slate-900">{q.text}</p>
                {q.repeatedYears.length > 0 && <p className="mt-1.5 text-[11px] text-violet-600">Asked in {q.repeatedYears.join(' · ')}</p>}
                <button data-tour={`stu-done-${q.id}`} onClick={() => actions.togglePractised(sid, q.id)} className={cx('mt-3 flex w-full items-center justify-center gap-2 rounded-xl py-2 text-xs font-bold transition', done ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600 active:bg-slate-200')}>
                  <NotebookPen className="size-4" />
                  {done ? 'Practised in notebook ✓' : 'Mark as practised'}
                </button>
              </div>
            )
          })
        )}
      </div>
    </div>
  )
}
