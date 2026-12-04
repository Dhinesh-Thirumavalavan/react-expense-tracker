import { useState } from 'react'
import { CalendarRange, CheckCircle2, Plus } from 'lucide-react'
import { actions, useDB } from '../../lib/store'
import { cx, daysBetween, fmtDate, today } from '../../lib/utils'
import { Badge, Button, Card, Field, Input, Segmented, SectionTitle } from '../../ui/kit'
import { PageHeader } from '../common'

export function Academics() {
  const db = useDB()
  const [tab, setTab] = useState<'subjects' | 'years'>('subjects')
  const [subId, setSubId] = useState(db.subjects[0].id)
  const [chName, setChName] = useState('')
  const [newSub, setNewSub] = useState('')
  const [yLabel, setYLabel] = useState('')
  const [yDate, setYDate] = useState('')
  const subject = db.subjects.find((s) => s.id === subId)!
  const chapters = db.chapters.filter((c) => c.subjectId === subId).sort((a, b) => a.no - b.no)

  return (
    <div>
      <PageHeader title="Subjects, chapters & academic years" sub="Structure used by the question bank, tests and student app" actions={<Segmented value={tab} onChange={setTab} options={[{ value: 'subjects', label: 'Subjects & chapters' }, { value: 'years', label: 'Academic years' }]} />} />

      {tab === 'subjects' ? (
        <div className="grid gap-5 @4xl:grid-cols-[320px_1fr]">
          <div className="space-y-2.5">
            {db.subjects.map((s) => {
              const n = db.chapters.filter((c) => c.subjectId === s.id).length
              const qn = db.questions.filter((q) => q.subjectId === s.id).length
              const st = db.students.filter((x) => x.subjectIds.includes(s.id)).length
              return (
                <button key={s.id} onClick={() => setSubId(s.id)} className={cx('flex w-full items-center gap-3 rounded-2xl border bg-white p-3.5 text-left transition', subId === s.id ? 'border-brand-300 shadow-md ring-4 ring-brand-50' : 'border-slate-200/70 shadow-soft hover:border-slate-300')}>
                  <span className="grid size-11 place-items-center rounded-xl text-sm font-extrabold" style={{ background: s.color + '18', color: s.color }}>
                    {s.short}
                  </span>
                  <div className="flex-1">
                    <p className="font-bold">{s.name}</p>
                    <p className="text-xs text-slate-500">
                      {n} chapters · {qn} questions · {st} students
                    </p>
                  </div>
                  <Badge tone="slate">{s.theoryMarks}m</Badge>
                </button>
              )
            })}
            <Card className="p-3.5">
              <p className="mb-2 text-xs font-semibold text-slate-600">Add subject</p>
              <div className="flex gap-2">
                <Input placeholder="e.g. Accountancy" value={newSub} onChange={(e) => setNewSub(e.target.value)} />
                <Button variant="soft" disabled={!newSub.trim()} onClick={() => { actions.addSubject(newSub.trim(), 90); setNewSub('') }}>
                  <Plus className="size-4" />
                </Button>
              </div>
            </Card>
          </div>

          <div className="space-y-5">
            <Card className="p-5">
              <SectionTitle title={`${subject.name} – public exam pattern`} sub={`Theory ${subject.theoryMarks} marks · 3 hours · used to build model exams`} action={<Badge tone="amber">To verify with 2024–26 papers</Badge>} />
              <div className="grid grid-cols-2 gap-2.5 @3xl:grid-cols-4">
                {subject.pattern.map((p) => (
                  <div key={p.part} className="rounded-xl bg-slate-50 p-3 ring-1 ring-slate-100">
                    <p className="text-[11px] font-bold text-slate-400 uppercase">{p.part}</p>
                    <p className="mt-0.5 text-lg font-extrabold" style={{ color: subject.color }}>
                      {p.marks} mark
                    </p>
                    <p className="text-xs text-slate-600">
                      Answer {p.answer} of {p.asked} = <b>{p.answer * p.marks}</b>
                    </p>
                  </div>
                ))}
              </div>
            </Card>
            <Card className="p-5">
              <SectionTitle title="Chapters" sub="Samacheer Kalvi +2 syllabus units" />
              <div className="divide-y divide-slate-100">
                {chapters.map((c) => {
                  const qs = db.questions.filter((q) => q.chapterId === c.id)
                  const mc = db.mcqs.filter((m) => m.chapterId === c.id).length
                  return (
                    <div key={c.id} className="flex items-center gap-3 py-2.5">
                      <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs font-bold text-slate-600">{c.no}</span>
                      <p className="flex-1 text-sm font-medium">{c.name}</p>
                      <span className="hidden text-xs text-slate-500 @2xl:inline">
                        {qs.length} Q · {qs.filter((q) => q.important).length} imp · {mc} MCQ
                      </span>
                    </div>
                  )
                })}
              </div>
              <div className="mt-3 flex gap-2">
                <Input placeholder="New chapter name" value={chName} onChange={(e) => setChName(e.target.value)} />
                <Button variant="soft" icon={<Plus className="size-4" />} disabled={!chName.trim()} onClick={() => { actions.addChapter(subId, chName.trim()); setChName('') }}>
                  Add
                </Button>
              </div>
            </Card>
          </div>
        </div>
      ) : (
        <div className="grid gap-5 @4xl:grid-cols-[1fr_340px]">
          <div className="space-y-3">
            {[...db.years].reverse().map((y) => {
              const d = daysBetween(today(), y.publicExam)
              return (
                <Card key={y.id} className={cx('flex items-center gap-4 p-4', y.active && 'ring-2 ring-brand-200')}>
                  <span className={cx('grid size-12 place-items-center rounded-2xl', y.active ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500')}>
                    <CalendarRange className="size-5" />
                  </span>
                  <div className="flex-1">
                    <p className="font-bold">Academic year {y.label}</p>
                    <p className="text-xs text-slate-500">
                      Public exam: {fmtDate(y.publicExam, true)} (tentative) {y.active && d > 0 && `· ${d} days left`}
                    </p>
                  </div>
                  {y.active ? (
                    <Badge tone="green" icon={<CheckCircle2 className="size-3" />}>Active</Badge>
                  ) : (
                    <Button size="sm" variant="secondary" onClick={() => actions.activateYear(y.id)}>
                      Set active
                    </Button>
                  )}
                </Card>
              )
            })}
          </div>
          <Card className="space-y-3 p-5">
            <p className="font-bold">New academic year</p>
            <Field label="Label">
              <Input placeholder="2027 – 28" value={yLabel} onChange={(e) => setYLabel(e.target.value)} />
            </Field>
            <Field label="Public exam start (tentative)">
              <Input type="date" value={yDate} onChange={(e) => setYDate(e.target.value)} />
            </Field>
            <Button className="w-full" disabled={!yLabel || !yDate} onClick={() => { actions.addYear(yLabel, yDate); setYLabel(''); setYDate('') }}>
              Add year
            </Button>
          </Card>
        </div>
      )}
    </div>
  )
}
