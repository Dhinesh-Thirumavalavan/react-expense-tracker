import { useEffect, useState } from 'react'
import { CalendarCheck, IndianRupee, Phone, Repeat, School, Star, Upload } from 'lucide-react'
import { actions, useApp, useDB, type AdminSheet } from '../lib/store'
import { studentAttendance, studentFeesDue, studentOverall, subjectOf } from '../lib/selectors'
import type { EventType, Marks } from '../lib/types'
import { cx, fmtDate, inr, today } from '../lib/utils'
import { Avatar, Badge, Button, Checkbox, Chip, Field, Input, Select, Sheet, SubjectPill, Textarea } from '../ui/kit'
import { EVENT_STYLE } from './pages/Calendar'

/** Types text progressively — used when the guided demo pre-fills a form */
export function useTypewriter(target: string | undefined, initial = '', speed = 28) {
  const [v, setV] = useState(initial)
  useEffect(() => {
    if (!target) return
    let i = 0
    const t = window.setInterval(() => {
      i++
      setV(target.slice(0, i))
      if (i >= target.length) window.clearInterval(t)
    }, speed)
    return () => window.clearInterval(t)
  }, [target, speed])
  return [v, setV] as const
}

export function AdminSheets() {
  const sheet = useApp((s) => s.adminSheet)
  const close = () => actions.openSheet(null)
  if (!sheet) return null
  const key = JSON.stringify(sheet)
  switch (sheet.kind) {
    case 'student':
      return <StudentForm key={key} sheet={sheet} onClose={close} />
    case 'question':
      return <QuestionForm key={key} sheet={sheet} onClose={close} />
    case 'mcq':
      return <McqForm key={key} id={sheet.id} onClose={close} />
    case 'test':
      return <TestForm key={key} id={sheet.id} onClose={close} />
    case 'exam':
      return <ExamForm key={key} id={sheet.id} onClose={close} />
    case 'announcement':
      return <AnnouncementForm key={key} onClose={close} />
    case 'event':
      return <EventForm key={key} date={sheet.date} onClose={close} />
    case 'paper':
      return <PaperForm key={key} onClose={close} />
    case 'studentDetail':
      return <StudentDetail key={key} id={sheet.id} onClose={close} />
  }
}

function StudentForm({ sheet, onClose }: { sheet: Extract<AdminSheet, { kind: 'student' }>; onClose: () => void }) {
  const db = useDB()
  const existing = sheet.id ? db.students.find((s) => s.id === sheet.id) : undefined
  const pre = sheet.prefill
  const [name, setName] = useTypewriter(pre?.name, existing?.name ?? '')
  const [f, setF] = useState({
    phone: existing?.phone ?? pre?.phone ?? '',
    school: existing?.school ?? pre?.school ?? '',
    group: existing?.group ?? pre?.group ?? 'Bio-Maths',
    subjectIds: existing?.subjectIds ?? pre?.subjectIds ?? [],
    yearId: existing?.yearId ?? db.years.find((y) => y.active)!.id,
    monthlyFee: existing?.monthlyFee ?? pre?.monthlyFee ?? 0,
  })
  const fee = f.monthlyFee || f.subjectIds.length * 750
  const valid = name.trim().length > 1 && f.subjectIds.length > 0
  const save = () => {
    actions.saveStudent({ id: existing?.id, name: name.trim(), ...f, monthlyFee: fee })
    onClose()
    actions.adminGo('students')
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title={existing ? 'Edit student' : 'Add student'}
      sub={existing ? existing.rollNo : 'A student login is created automatically'}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button data-tour="student-save" className="flex-1" disabled={!valid} onClick={save}>{existing ? 'Save changes' : 'Add student'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Full name">
          <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Kavya R" />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Mobile number">
            <Input value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} placeholder="98xxx xxxxx" />
          </Field>
          <Field label="Group">
            <Select value={f.group} onChange={(e) => setF({ ...f, group: e.target.value })}>
              <option>Bio-Maths</option>
              <option>Computer Science</option>
              <option>Pure Science</option>
              <option>Commerce</option>
            </Select>
          </Field>
        </div>
        <Field label="School">
          <Input value={f.school} onChange={(e) => setF({ ...f, school: e.target.value })} placeholder="School name" />
        </Field>
        <Field label="Enrolled subjects" hint="Students only see the subjects they are enrolled in">
          <div className="flex flex-wrap gap-2">
            {db.subjects.map((s) => {
              const on = f.subjectIds.includes(s.id)
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setF({ ...f, subjectIds: on ? f.subjectIds.filter((x) => x !== s.id) : [...f.subjectIds, s.id], monthlyFee: 0 })}
                  className={cx('flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold transition', on ? 'border-transparent text-white shadow-sm' : 'border-slate-200 bg-white text-slate-600')}
                  style={on ? { background: s.color } : undefined}
                >
                  {s.name}
                </button>
              )
            })}
          </div>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Academic year">
            <Select value={f.yearId} onChange={(e) => setF({ ...f, yearId: e.target.value })}>
              {db.years.map((y) => <option key={y.id} value={y.id}>{y.label}</option>)}
            </Select>
          </Field>
          <Field label="Monthly fee (₹)">
            <Input type="number" value={fee} onChange={(e) => setF({ ...f, monthlyFee: Number(e.target.value) })} />
          </Field>
        </div>
      </div>
    </Sheet>
  )
}

function QuestionForm({ sheet, onClose }: { sheet: Extract<AdminSheet, { kind: 'question' }>; onClose: () => void }) {
  const db = useDB()
  const ex = sheet.id ? db.questions.find((q) => q.id === sheet.id) : undefined
  const pre = sheet.prefill
  const [text, setText] = useTypewriter(pre?.text, ex?.text ?? '', 14)
  const [f, setF] = useState({
    subjectId: ex?.subjectId ?? pre?.subjectId ?? db.subjects[0].id,
    chapterId: ex?.chapterId ?? pre?.chapterId ?? '',
    marks: (ex?.marks ?? pre?.marks ?? 2) as Marks,
    important: ex?.important ?? pre?.important ?? false,
    repeatedYears: ex?.repeatedYears ?? pre?.repeatedYears ?? [],
  })
  const chapters = db.chapters.filter((c) => c.subjectId === f.subjectId)
  const chapterId = f.chapterId || chapters[0]?.id
  const years = ['Mar 2024', 'Jun 2024', 'Mar 2025', 'Jun 2025', 'Mar 2026', 'Jun 2026']
  const save = () => {
    actions.saveQuestion({ id: ex?.id, ...f, chapterId, text: text.trim() })
    onClose()
  }
  return (
    <Sheet
      open
      onClose={onClose}
      title={ex ? 'Edit question' : 'Add question'}
      sub="Students see the question only — they write answers in their notebooks"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button data-tour="question-save" className="flex-1" disabled={text.trim().length < 5} onClick={save}>{ex ? 'Save' : 'Add to bank'}</Button>
        </>
      }
    >
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject">
            <Select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value, chapterId: '' })}>
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Marks">
            <div className="flex gap-1.5">
              {([2, 3, 5] as Marks[]).map((m) => (
                <button key={m} type="button" onClick={() => setF({ ...f, marks: m })} className={cx('h-10 flex-1 rounded-xl text-sm font-bold transition', f.marks === m ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600')}>{m}</button>
              ))}
            </div>
          </Field>
        </div>
        <Field label="Chapter">
          <Select value={chapterId} onChange={(e) => setF({ ...f, chapterId: e.target.value })}>
            {chapters.map((c) => <option key={c.id} value={c.id}>{c.no}. {c.name}</option>)}
          </Select>
        </Field>
        <Field label="Question">
          <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Type the question exactly as it appears…" />
        </Field>
        <div className="rounded-2xl bg-slate-50 p-3.5 ring-1 ring-slate-100">
          <div className="flex items-center justify-between">
            <span className="flex items-center gap-2 text-sm font-semibold"><Star className="size-4 text-amber-500" /> Important question</span>
            <button type="button" onClick={() => setF({ ...f, important: !f.important })} className={cx('relative h-6 w-11 rounded-full transition', f.important ? 'bg-amber-500' : 'bg-slate-300')}>
              <span className={cx('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform', f.important && 'translate-x-5')} />
            </button>
          </div>
          <p className="mt-3 mb-2 flex items-center gap-2 text-sm font-semibold"><Repeat className="size-4 text-violet-500" /> Asked in public exams</p>
          <div className="flex flex-wrap gap-1.5">
            {years.map((y) => {
              const on = f.repeatedYears.includes(y)
              return (
                <Chip key={y} active={on} onClick={() => setF({ ...f, repeatedYears: on ? f.repeatedYears.filter((x) => x !== y) : [...f.repeatedYears, y] })}>{y}</Chip>
              )
            })}
          </div>
        </div>
      </div>
    </Sheet>
  )
}

function McqForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const db = useDB()
  const ex = id ? db.mcqs.find((m) => m.id === id) : undefined
  const [f, setF] = useState({ subjectId: ex?.subjectId ?? db.subjects[0].id, chapterId: ex?.chapterId ?? '', text: ex?.text ?? '', options: ex?.options ?? ['', '', '', ''], answer: ex?.answer ?? 0 })
  const chapters = db.chapters.filter((c) => c.subjectId === f.subjectId)
  const chapterId = f.chapterId || chapters[0]?.id
  const valid = f.text.trim() && f.options.every((o) => o.trim())
  return (
    <Sheet open onClose={onClose} title={ex ? 'Edit MCQ' : 'Add MCQ'} sub="Tap the circle to mark the correct option" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button className="flex-1" disabled={!valid} onClick={() => { actions.saveMcq({ id: ex?.id, ...f, chapterId }); onClose() }}>Save MCQ</Button></>}>
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject">
            <Select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value, chapterId: '' })}>
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Chapter">
            <Select value={chapterId} onChange={(e) => setF({ ...f, chapterId: e.target.value })}>
              {chapters.map((c) => <option key={c.id} value={c.id}>{c.no}. {c.name}</option>)}
            </Select>
          </Field>
        </div>
        <Field label="Question"><Textarea value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} /></Field>
        <div className="space-y-2">
          {f.options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <button type="button" onClick={() => setF({ ...f, answer: i })} className={cx('grid size-8 shrink-0 place-items-center rounded-full border-2 text-xs font-bold', f.answer === i ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-200 text-slate-400')}>{'ABCD'[i]}</button>
              <Input value={o} placeholder={`Option ${'ABCD'[i]}`} onChange={(e) => setF({ ...f, options: f.options.map((x, k) => (k === i ? e.target.value : x)) })} />
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  )
}

function TestForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const db = useDB()
  const ex = id ? db.tests.find((t) => t.id === id) : undefined
  const [f, setF] = useState({ title: ex?.title ?? '', subjectId: ex?.subjectId ?? db.subjects[0].id, mcqIds: ex?.mcqIds ?? [], durationMin: ex?.durationMin ?? 10, published: ex?.published ?? true })
  const pool = db.mcqs.filter((m) => m.subjectId === f.subjectId)
  return (
    <Sheet open wide onClose={onClose} title={ex ? 'Edit MCQ test' : 'Create MCQ test'} sub={`${f.mcqIds.length} questions selected`} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button className="flex-1" disabled={!f.title.trim() || !f.mcqIds.length} onClick={() => { actions.saveTest({ id: ex?.id, ...f }); onClose() }}>{f.published ? 'Save & publish' : 'Save draft'}</Button></>}>
      <div className="space-y-4">
        <Field label="Test title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Ray Optics – 1 Mark Drill" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject">
            <Select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value, mcqIds: [] })}>
              {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
            </Select>
          </Field>
          <Field label="Duration (minutes)"><Input type="number" value={f.durationMin} onChange={(e) => setF({ ...f, durationMin: Number(e.target.value) })} /></Field>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-600">Pick questions from MCQ bank</p>
          <button className="text-xs font-semibold text-brand-600" onClick={() => setF({ ...f, mcqIds: f.mcqIds.length === pool.length ? [] : pool.map((m) => m.id) })}>{f.mcqIds.length === pool.length ? 'Clear' : 'Select all'}</button>
        </div>
        <div className="space-y-2">
          {pool.map((m) => (
            <div key={m.id} className="rounded-xl border border-slate-200 p-3">
              <Checkbox checked={f.mcqIds.includes(m.id)} onChange={(v) => setF({ ...f, mcqIds: v ? [...f.mcqIds, m.id] : f.mcqIds.filter((x) => x !== m.id) })} label={<span className="text-sm">{m.text}</span>} />
            </div>
          ))}
        </div>
        <Checkbox checked={f.published} onChange={(v) => setF({ ...f, published: v })} label="Publish to students immediately" />
      </div>
    </Sheet>
  )
}

function ExamForm({ id, onClose }: { id?: string; onClose: () => void }) {
  const db = useDB()
  const ex = id ? db.exams.find((e) => e.id === id) : undefined
  const [f, setF] = useState({ title: ex?.title ?? '', subjectId: ex?.subjectId ?? db.subjects[0].id, date: ex?.date ?? today(), maxMarks: ex?.maxMarks ?? 70, syllabus: ex?.syllabus ?? '' })
  const s = subjectOf(db, f.subjectId)
  return (
    <Sheet open onClose={onClose} title={ex ? 'Edit exam' : 'Create offline exam'} sub="Students write this exam physically at the centre" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button className="flex-1" disabled={!f.title.trim()} onClick={() => { actions.saveExam({ id: ex?.id, ...f }); onClose() }}>{ex ? 'Save' : 'Create exam'}</Button></>}>
      <div className="space-y-4">
        <Field label="Exam name"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} placeholder="e.g. Revision Test 2 – Physics" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Subject">
            <Select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value, maxMarks: subjectOf(db, e.target.value).theoryMarks })}>
              {db.subjects.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </Select>
          </Field>
          <Field label="Date"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        </div>
        <Field label="Maximum marks" hint={`Public exam theory for ${s.name}: ${s.theoryMarks} marks`}>
          <div className="flex gap-1.5">
            {[25, 50, 70, 90, 100].map((m) => (
              <button key={m} type="button" onClick={() => setF({ ...f, maxMarks: m })} className={cx('h-10 flex-1 rounded-xl text-sm font-bold transition', f.maxMarks === m ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600')}>{m}</button>
            ))}
          </div>
        </Field>
        <Field label="Syllabus / portions"><Textarea value={f.syllabus} onChange={(e) => setF({ ...f, syllabus: e.target.value })} placeholder="Units covered" className="min-h-20" /></Field>
      </div>
    </Sheet>
  )
}

function AnnouncementForm({ onClose }: { onClose: () => void }) {
  const db = useDB()
  const admin = useApp((s) => s.db.admins.find((a) => a.id === s.adminId))
  const [f, setF] = useState({ title: '', body: '', audience: 'all', pinned: false })
  return (
    <Sheet open onClose={onClose} title="New announcement" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button className="flex-1" disabled={!f.title.trim()} onClick={() => { actions.postAnnouncement({ ...f, by: admin?.name ?? 'Admin' }); onClose() }}>Post</Button></>}>
      <div className="space-y-4">
        <Field label="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Message"><Textarea value={f.body} onChange={(e) => setF({ ...f, body: e.target.value })} /></Field>
        <Field label="Send to">
          <Select value={f.audience} onChange={(e) => setF({ ...f, audience: e.target.value })}>
            <option value="all">All students</option>
            {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name} students</option>)}
          </Select>
        </Field>
        <Checkbox checked={f.pinned} onChange={(v) => setF({ ...f, pinned: v })} label="Pin to top" />
      </div>
    </Sheet>
  )
}

function EventForm({ date, onClose }: { date?: string; onClose: () => void }) {
  const [f, setF] = useState({ title: '', date: date ?? today(), type: 'other' as EventType })
  return (
    <Sheet open onClose={onClose} title="Add calendar event" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button className="flex-1" disabled={!f.title.trim()} onClick={() => { actions.addEvent(f); onClose() }}>Add event</Button></>}>
      <div className="space-y-4">
        <Field label="Title"><Input value={f.title} onChange={(e) => setF({ ...f, title: e.target.value })} /></Field>
        <Field label="Date"><Input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} /></Field>
        <Field label="Type">
          <div className="flex flex-wrap gap-2">
            {(Object.keys(EVENT_STYLE) as EventType[]).map((t) => (
              <Chip key={t} active={f.type === t} onClick={() => setF({ ...f, type: t })}><span className="size-2 rounded-full" style={{ background: EVENT_STYLE[t].dot }} />{EVENT_STYLE[t].label}</Chip>
            ))}
          </div>
        </Field>
      </div>
    </Sheet>
  )
}

function PaperForm({ onClose }: { onClose: () => void }) {
  const db = useDB()
  const [f, setF] = useState({ subjectId: db.subjects[0].id, year: 2026, session: 'March' as 'March' | 'June (Supplementary)' })
  const [file, setFile] = useState<File | null>(null)
  return (
    <Sheet open onClose={onClose} title="Upload question paper" sub="PDF only · stored in Supabase Storage in production" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button className="flex-1" disabled={!file} onClick={() => { actions.addPaper({ ...f, fileName: file!.name, sizeKb: Math.round(file!.size / 1024) }); onClose() }}>Upload</Button></>}>
      <div className="space-y-4">
        <Field label="Subject">
          <Select value={f.subjectId} onChange={(e) => setF({ ...f, subjectId: e.target.value })}>
            {db.subjects.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Year">
            <Select value={f.year} onChange={(e) => setF({ ...f, year: Number(e.target.value) })}>
              {[2026, 2025, 2024, 2023, 2022].map((y) => <option key={y}>{y}</option>)}
            </Select>
          </Field>
          <Field label="Session">
            <Select value={f.session} onChange={(e) => setF({ ...f, session: e.target.value as typeof f.session })}>
              <option>March</option>
              <option>June (Supplementary)</option>
            </Select>
          </Field>
        </div>
        <label className="flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50 px-4 py-8 text-center transition hover:border-brand-300 hover:bg-brand-50/40">
          <Upload className="mb-2 size-6 text-brand-500" />
          <span className="text-sm font-semibold">{file ? file.name : 'Choose PDF file'}</span>
          <span className="text-xs text-slate-500">{file ? `${Math.round(file.size / 1024)} KB` : 'Max 20 MB'}</span>
          <input type="file" accept="application/pdf" className="sr-only" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
        </label>
      </div>
    </Sheet>
  )
}

function StudentDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const db = useDB()
  const s = db.students.find((x) => x.id === id)
  if (!s) return null
  const att = studentAttendance(db, s.id)
  const due = studentFeesDue(db, s.id)
  const results = db.marks
    .filter((m) => m.studentId === s.id)
    .map((m) => ({ m, e: db.exams.find((e) => e.id === m.examId)! }))
    .filter((x) => x.e?.status === 'published')
    .sort((a, b) => b.e.date.localeCompare(a.e.date))
  const mcqs = db.attempts.filter((a) => a.studentId === s.id)
  return (
    <Sheet
      open
      onClose={onClose}
      title={s.name}
      sub={`${s.rollNo} · ${s.group}`}
      footer={
        <>
          <Button variant="danger" onClick={() => { actions.deleteStudent(s.id); onClose() }}>Remove</Button>
          <Button className="flex-1" variant="secondary" onClick={() => actions.openSheet({ kind: 'student', id: s.id })}>Edit details</Button>
        </>
      }
    >
      <div className="space-y-5">
        <div className="flex items-center gap-4">
          <Avatar name={s.name} size={60} />
          <div className="space-y-1 text-sm text-slate-600">
            <p className="flex items-center gap-2"><Phone className="size-3.5" /> +91 {s.phone || '—'}</p>
            <p className="flex items-center gap-2"><School className="size-3.5" /> {s.school || '—'}</p>
            <p className="text-xs text-slate-400">Joined {fmtDate(s.joined, true)} · login: {s.rollNo}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {s.subjectIds.map((sid) => { const x = subjectOf(db, sid); return <SubjectPill key={sid} name={x.name} color={x.color} /> })}
        </div>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-xl bg-slate-50 p-3 text-center"><CalendarCheck className="mx-auto mb-1 size-4 text-emerald-500" /><p className="font-extrabold">{att.total ? `${att.pct}%` : '—'}</p><p className="text-[10px] text-slate-500">Attendance</p></div>
          <div className="rounded-xl bg-slate-50 p-3 text-center"><Star className="mx-auto mb-1 size-4 text-brand-500" /><p className="font-extrabold">{studentOverall(db, s) || '—'}{studentOverall(db, s) ? '%' : ''}</p><p className="text-[10px] text-slate-500">Avg. exams</p></div>
          <div className="rounded-xl bg-slate-50 p-3 text-center"><IndianRupee className="mx-auto mb-1 size-4 text-amber-500" /><p className="font-extrabold">{due.length ? inr(due.reduce((a, f) => a + f.amount, 0)) : '₹0'}</p><p className="text-[10px] text-slate-500">Fees due</p></div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold text-slate-500 uppercase">Offline exams</p>
          {results.length === 0 && <p className="text-sm text-slate-400">No results yet.</p>}
          <div className="space-y-1.5">
            {results.map(({ m, e }) => (
              <div key={e.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                <span className="truncate">{e.title}</span>
                {m.marks === null ? <Badge tone="rose">Absent</Badge> : <b>{m.marks}/{e.maxMarks}</b>}
              </div>
            ))}
          </div>
        </div>
        <div>
          <p className="mb-2 text-xs font-bold text-slate-500 uppercase">MCQ tests</p>
          {mcqs.length === 0 && <p className="text-sm text-slate-400">No attempts yet.</p>}
          <div className="space-y-1.5">
            {mcqs.map((a) => (
              <div key={a.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-sm">
                <span className="truncate">{db.tests.find((t) => t.id === a.testId)?.title}</span>
                <b>{a.score}/{a.total}</b>
              </div>
            ))}
          </div>
        </div>
      </div>
    </Sheet>
  )
}
