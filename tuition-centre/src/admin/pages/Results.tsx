import { useMemo, useState } from 'react'
import { Award, Medal, Target, TrendingDown, Users } from 'lucide-react'
import { useApp, useDB } from '../../lib/store'
import { chapterAccuracy, chapterOf, examStats, studentOf, subjectOf, testStats } from '../../lib/selectors'
import { cx, fmtDate, pct } from '../../lib/utils'
import { Avatar, Badge, Bar, Card, Select, SectionTitle, Segmented, Stat } from '../../ui/kit'
import { Columns, Trend } from '../../ui/charts'
import { PageHeader } from '../common'

export function Results() {
  const db = useDB()
  const param = useApp((s) => s.adminNav.params.exam)
  const published = useMemo(() => db.exams.filter((e) => e.status === 'published').sort((a, b) => b.date.localeCompare(a.date)), [db.exams])
  const [examId, setExamId] = useState(param ?? published[0]?.id)
  const [tab, setTab] = useState<'offline' | 'mcq'>('offline')
  const st = examId ? examStats(db, examId) : null

  const bands = st
    ? [
        { label: '<35%', min: 0, max: 35, color: '#f43f5e' },
        { label: '35–50', min: 35, max: 50, color: '#f59e0b' },
        { label: '50–75', min: 50, max: 75, color: '#0ea5e9' },
        { label: '75–90', min: 75, max: 90, color: '#6366f1' },
        { label: '90+', min: 90, max: 101, color: '#10b981' },
      ].map((b) => ({ label: b.label, color: b.color, value: st.present.filter((p) => { const v = pct(p.marks, st.exam.maxMarks); return v >= b.min && v < b.max }).length }))
    : []

  const subj = st ? subjectOf(db, st.exam.subjectId) : null
  const trend = subj
    ? published.filter((e) => e.subjectId === subj.id).sort((a, b) => a.date.localeCompare(b.date)).map((e) => ({ e, v: examStats(db, e.id).avgPct }))
    : []
  const weak = chapterAccuracy(db).slice(0, 6)

  return (
    <div>
      <PageHeader title="Results & analytics" sub="Offline exam results and MCQ performance" actions={<Segmented value={tab} onChange={setTab} options={[{ value: 'offline', label: 'Offline exams' }, { value: 'mcq', label: 'MCQ tests' }]} />} />
      {tab === 'offline' ? (
        st && subj ? (
          <div className="space-y-5">
            <Select value={examId} onChange={(e) => setExamId(e.target.value)} className="@3xl:w-96">
              {published.map((e) => (
                <option key={e.id} value={e.id}>{e.title} · {fmtDate(e.date)}</option>
              ))}
            </Select>
            <div className="grid grid-cols-2 gap-3 @4xl:grid-cols-4">
              <Stat label="Class average" value={`${st.avg.toFixed(1)}`} sub={`out of ${st.exam.maxMarks} · ${st.avgPct}%`} icon={<Target className="size-4" />} tone={subj.color} />
              <Stat label="Highest" value={st.high} sub={studentOf(db, st.sorted[0]?.studentId)?.name} icon={<Award className="size-4" />} tone="#10b981" />
              <Stat label="Pass rate (≥35%)" value={`${st.passPct}%`} sub={`${st.present.length} wrote · ${st.absent} absent`} icon={<Users className="size-4" />} tone="#0ea5e9" />
              <Stat label="Lowest" value={st.low} sub="Needs attention" icon={<TrendingDown className="size-4" />} tone="#f43f5e" />
            </div>
            <div className="grid gap-5 @4xl:grid-cols-2">
              <Card className="p-5">
                <SectionTitle title="Score distribution" sub="Number of students per band" />
                <Columns data={bands} height={150} />
              </Card>
              <Card className="p-5">
                <SectionTitle title={`${subj.name} – class average trend`} sub="Across published offline exams" />
                <Trend points={trend.map((t) => t.v)} color={subj.color} labels={trend.map((t) => fmtDate(t.e.date))} height={150} />
              </Card>
            </div>
            <Card className="overflow-hidden">
              <div className="border-b border-slate-100 px-5 py-3.5">
                <p className="font-bold">Rank list</p>
              </div>
              <div className="divide-y divide-slate-100">
                {st.sorted.map((p, i) => {
                  const s = studentOf(db, p.studentId)
                  const v = pct(p.marks, st.exam.maxMarks)
                  return (
                    <div key={p.studentId} className="flex items-center gap-3 px-5 py-2.5">
                      <span className={cx('grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold', i === 0 ? 'bg-amber-100 text-amber-700' : i === 1 ? 'bg-slate-200 text-slate-700' : i === 2 ? 'bg-orange-100 text-orange-700' : 'text-slate-400')}>
                        {i < 3 ? <Medal className="size-4" /> : i + 1}
                      </span>
                      <Avatar name={s?.name ?? '?'} size={32} />
                      <p className="min-w-0 flex-1 truncate text-sm font-semibold">{s?.name}</p>
                      <div className="hidden w-40 @2xl:block"><Bar value={v} color={v >= 75 ? '#10b981' : v >= 35 ? subj.color : '#f43f5e'} /></div>
                      <span className="w-16 text-right text-sm font-extrabold">{p.marks}<span className="text-xs font-medium text-slate-400">/{st.exam.maxMarks}</span></span>
                    </div>
                  )
                })}
                {st.entries.filter((e) => e.marks === null).map((e) => (
                  <div key={e.studentId} className="flex items-center gap-3 px-5 py-2.5 opacity-60">
                    <span className="size-7" />
                    <Avatar name={studentOf(db, e.studentId)?.name ?? '?'} size={32} />
                    <p className="flex-1 text-sm font-semibold">{studentOf(db, e.studentId)?.name}</p>
                    <Badge tone="rose">Absent</Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        ) : (
          <Card className="p-8 text-center text-sm text-slate-500">No published results yet.</Card>
        )
      ) : (
        <div className="grid gap-5 @4xl:grid-cols-[1fr_360px]">
          <Card className="p-5">
            <SectionTitle title="Test performance" sub="Average score and participation" />
            <div className="space-y-4">
              {db.tests.filter((t) => t.published).map((t) => {
                const s = subjectOf(db, t.subjectId)
                const ts = testStats(db, t.id)
                const eligible = db.students.filter((x) => x.subjectIds.includes(t.subjectId)).length
                return (
                  <div key={t.id}>
                    <div className="mb-1.5 flex items-center justify-between gap-3 text-sm">
                      <p className="truncate font-semibold">{t.title}</p>
                      <span className="shrink-0 text-xs text-slate-500">{ts.attempts}/{eligible} attempted · <b className="text-slate-900">{ts.avgPct}%</b></span>
                    </div>
                    <Bar value={ts.avgPct} color={s.color} className="h-2" />
                  </div>
                )
              })}
            </div>
          </Card>
          <Card className="p-5">
            <SectionTitle title="Weakest chapters" sub="Lowest MCQ accuracy – plan revision here" />
            <div className="space-y-3">
              {weak.map((w) => {
                const c = chapterOf(db, w.chapterId)!
                const s = subjectOf(db, c.subjectId)
                return (
                  <div key={w.chapterId} className="flex items-center gap-3">
                    <span className="grid size-9 shrink-0 place-items-center rounded-xl text-xs font-extrabold" style={{ background: s.color + '15', color: s.color }}>{s.short}</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{c.name}</p>
                      <Bar value={w.pct} color={w.pct < 60 ? '#f43f5e' : '#f59e0b'} className="mt-1" />
                    </div>
                    <span className="text-sm font-extrabold">{w.pct}%</span>
                  </div>
                )
              })}
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
