import { useSyncExternalStore } from 'react'
import type { Announcement, CalendarEvent, Chapter, DB, Marks, Mcq, McqAttempt, McqTest, OfflineExam, Question, Student } from './types'
import { buildSeed, SEED_VERSION } from './seed'
import { today, uid } from './utils'

export interface Nav {
  page: string
  params: Record<string, string>
}

export type AdminSheet =
  | { kind: 'student'; id?: string; prefill?: Partial<Student> }
  | { kind: 'question'; id?: string; prefill?: Partial<Question> }
  | { kind: 'mcq'; id?: string }
  | { kind: 'test'; id?: string }
  | { kind: 'exam'; id?: string }
  | { kind: 'announcement' }
  | { kind: 'event'; date?: string }
  | { kind: 'paper' }
  | { kind: 'studentDetail'; id: string }

export interface AppState {
  db: DB
  adminId: string | null
  studentId: string | null
  adminNav: Nav
  studentNav: Nav
  adminSheet: AdminSheet | null
  adminDrawer: boolean
  /** ids briefly highlighted after create (for the demo "new" glow) */
  fresh: string[]
  toasts: { id: string; text: string; tone: 'ok' | 'info' }[]
}

const KEY = 'vetri-tc-prototype'

function load(): AppState {
  const base: AppState = {
    db: buildSeed(),
    adminId: null,
    studentId: null,
    adminNav: { page: 'dashboard', params: {} },
    studentNav: { page: 'home', params: {} },
    adminSheet: null,
    adminDrawer: false,
    fresh: [],
    toasts: [],
  }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const saved = JSON.parse(raw) as Partial<AppState>
      if (saved.db?.version === SEED_VERSION) {
        return { ...base, db: saved.db, adminId: saved.adminId ?? null, studentId: saved.studentId ?? null }
      }
    }
  } catch {
    /* storage unavailable – fall back to memory */
  }
  return base
}

let state: AppState = load()
const listeners = new Set<() => void>()
let saveTimer: number | undefined

function persist() {
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ db: state.db, adminId: state.adminId, studentId: state.studentId }))
    } catch {
      /* ignore */
    }
  }, 250)
}

export const getState = () => state
export function setState(fn: (s: AppState) => Partial<AppState>) {
  state = { ...state, ...fn(state) }
  persist()
  listeners.forEach((l) => l())
}
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function useApp<T>(sel: (s: AppState) => T): T {
  return useSyncExternalStore(subscribe, () => sel(state), () => sel(state))
}
export const useDB = () => useApp((s) => s.db)

const db = (fn: (d: DB) => Partial<DB>) => setState((s) => ({ db: { ...s.db, ...fn(s.db) } }))

function markFresh(id: string) {
  setState((s) => ({ fresh: [...s.fresh, id] }))
  window.setTimeout(() => setState((s) => ({ fresh: s.fresh.filter((x) => x !== id) })), 6000)
}

export function toast(text: string, tone: 'ok' | 'info' = 'ok') {
  const id = uid('t')
  setState((s) => ({ toasts: [...s.toasts, { id, text, tone }] }))
  window.setTimeout(() => setState((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2800)
}

export const actions = {
  reset() {
    try {
      localStorage.removeItem(KEY)
    } catch {
      /* ignore */
    }
    state = { ...load(), db: buildSeed() }
    listeners.forEach((l) => l())
  },
  // ---------- sessions & navigation
  adminLogin(id: string) {
    setState(() => ({ adminId: id, adminNav: { page: 'dashboard', params: {} } }))
  },
  adminLogout() {
    setState(() => ({ adminId: null, adminSheet: null }))
  },
  studentLogin(id: string) {
    setState(() => ({ studentId: id, studentNav: { page: 'home', params: {} } }))
  },
  studentLogout() {
    setState(() => ({ studentId: null }))
  },
  adminGo(page: string, params: Record<string, string> = {}) {
    setState(() => ({ adminNav: { page, params }, adminDrawer: false }))
  },
  studentGo(page: string, params: Record<string, string> = {}) {
    setState(() => ({ studentNav: { page, params } }))
  },
  openSheet(sheet: AdminSheet | null) {
    setState(() => ({ adminSheet: sheet }))
  },
  setDrawer(open: boolean) {
    setState(() => ({ adminDrawer: open }))
  },
  // ---------- students
  saveStudent(st: Omit<Student, 'id' | 'rollNo' | 'joined'> & { id?: string }) {
    if (st.id) {
      db((d) => ({ students: d.students.map((x) => (x.id === st.id ? { ...x, ...st } : x)) }))
      toast('Student updated')
      return st.id
    }
    const id = uid('stu')
    db((d) => {
      const n = d.students.length + 1
      const rollNo = `VT26${String(n).padStart(3, '0')}`
      const month = today().slice(0, 7)
      return {
        students: [...d.students, { ...st, id, rollNo, joined: today() }],
        fees: [...d.fees, { id: uid('fee'), studentId: id, month, amount: st.monthlyFee, paidOn: null }],
      }
    })
    markFresh(id)
    toast(`${st.name} added · login created`)
    return id
  },
  deleteStudent(id: string) {
    db((d) => ({ students: d.students.filter((s) => s.id !== id) }))
    toast('Student removed', 'info')
  },
  // ---------- academics
  addChapter(subjectId: string, name: string) {
    db((d) => {
      const no = d.chapters.filter((c) => c.subjectId === subjectId).length + 1
      const ch: Chapter = { id: uid('ch'), subjectId, no, name }
      return { chapters: [...d.chapters, ch] }
    })
    toast('Chapter added')
  },
  addSubject(name: string, theoryMarks: number) {
    const id = uid('sub')
    db((d) => ({
      subjects: [
        ...d.subjects,
        { id, name, short: name.slice(0, 3).toUpperCase(), color: '#8b5cf6', theoryMarks, pattern: d.subjects[0].pattern },
      ],
    }))
    toast('Subject added')
  },
  addYear(label: string, publicExam: string) {
    db((d) => ({ years: [...d.years, { id: uid('ay'), label, publicExam, active: false }] }))
    toast('Academic year added')
  },
  activateYear(id: string) {
    db((d) => ({ years: d.years.map((y) => ({ ...y, active: y.id === id })) }))
    toast('Active academic year changed')
  },
  // ---------- question bank
  saveQuestion(q: Omit<Question, 'id' | 'createdAt'> & { id?: string }) {
    if (q.id) {
      db((d) => ({ questions: d.questions.map((x) => (x.id === q.id ? { ...x, ...q } : x)) }))
      toast('Question updated')
      return q.id
    }
    const id = uid('q')
    db((d) => ({ questions: [{ ...q, id, createdAt: today() }, ...d.questions] }))
    markFresh(id)
    toast('Question added to bank')
    return id
  },
  toggleImportant(id: string) {
    db((d) => ({ questions: d.questions.map((q) => (q.id === id ? { ...q, important: !q.important } : q)) }))
  },
  deleteQuestion(id: string) {
    db((d) => ({ questions: d.questions.filter((q) => q.id !== id) }))
    toast('Question deleted', 'info')
  },
  // ---------- MCQ
  saveMcq(m: Omit<Mcq, 'id'> & { id?: string }) {
    if (m.id) {
      db((d) => ({ mcqs: d.mcqs.map((x) => (x.id === m.id ? { ...x, ...m } : x)) }))
      toast('MCQ updated')
      return
    }
    const id = uid('m')
    db((d) => ({ mcqs: [...d.mcqs, { ...m, id }] }))
    markFresh(id)
    toast('MCQ added')
  },
  saveTest(t: Omit<McqTest, 'id' | 'createdAt'> & { id?: string }) {
    if (t.id) {
      db((d) => ({ tests: d.tests.map((x) => (x.id === t.id ? { ...x, ...t } : x)) }))
      toast('Test updated')
      return
    }
    const id = uid('test')
    db((d) => ({ tests: [{ ...t, id, createdAt: today() }, ...d.tests] }))
    markFresh(id)
    toast(t.published ? 'Test published to students' : 'Test saved as draft')
  },
  setPublished(id: string, published: boolean) {
    db((d) => ({ tests: d.tests.map((t) => (t.id === id ? { ...t, published } : t)) }))
    toast(published ? 'Published · students can attempt now' : 'Moved to drafts', published ? 'ok' : 'info')
  },
  submitAttempt(a: Omit<McqAttempt, 'id' | 'at'>) {
    const id = uid('att')
    db((d) => ({ attempts: [...d.attempts, { ...a, id, at: new Date().toISOString() }] }))
    return id
  },
  // ---------- offline exams
  saveExam(e: Omit<OfflineExam, 'id' | 'status'> & { id?: string }) {
    if (e.id) {
      db((d) => ({
        exams: d.exams.map((x) => (x.id === e.id ? { ...x, ...e } : x)),
        events: d.events.map((ev) => (ev.id === `ev-${e.id}` ? { ...ev, title: e.title, date: e.date } : ev)),
      }))
      toast('Exam updated')
      return e.id
    }
    const id = uid('exam')
    db((d) => ({
      exams: [{ ...e, id, status: e.date <= today() ? 'marks-entry' : 'scheduled' }, ...d.exams],
      events: [...d.events, { id: `ev-${id}`, title: e.title, date: e.date, type: 'offline', subjectId: e.subjectId }],
    }))
    markFresh(id)
    toast('Exam created · added to calendar')
    return id
  },
  saveMarks(examId: string, entries: { studentId: string; marks: number | null }[], publish: boolean) {
    db((d) => ({
      marks: [...d.marks.filter((m) => m.examId !== examId), ...entries.map((e) => ({ ...e, examId }))],
      exams: d.exams.map((x) =>
        x.id === examId ? { ...x, status: publish ? 'published' : x.status === 'scheduled' ? 'marks-entry' : x.status } : x,
      ),
    }))
    toast(publish ? 'Results published · students notified' : 'Marks saved as draft', publish ? 'ok' : 'info')
  },
  // ---------- papers
  addPaper(p: { subjectId: string; year: number; session: 'March' | 'June (Supplementary)'; fileName: string; sizeKb: number }) {
    const id = uid('pp')
    db((d) => ({ papers: [...d.papers, { ...p, id }] }))
    markFresh(id)
    toast('Question paper uploaded')
  },
  deletePaper(id: string) {
    db((d) => ({ papers: d.papers.filter((p) => p.id !== id) }))
    toast('Paper removed', 'info')
  },
  // ---------- attendance & fees
  setAttendance(date: string, present: string[]) {
    db((d) => {
      const others = d.attendance.filter((a) => a.date !== date)
      return { attendance: [...others, { date, present, marked: true }].sort((a, b) => a.date.localeCompare(b.date)) }
    })
    toast('Attendance saved')
  },
  markFeePaid(id: string, paid: boolean) {
    db((d) => ({ fees: d.fees.map((f) => (f.id === id ? { ...f, paidOn: paid ? today() : null } : f)) }))
    toast(paid ? 'Payment recorded' : 'Marked as due', paid ? 'ok' : 'info')
  },
  generateFees(month: string) {
    db((d) => {
      const have = new Set(d.fees.filter((f) => f.month === month).map((f) => f.studentId))
      const add = d.students.filter((s) => !have.has(s.id)).map((s) => ({ id: uid('fee'), studentId: s.id, month, amount: s.monthlyFee, paidOn: null }))
      return { fees: [...d.fees, ...add] }
    })
    toast('Fee records generated')
  },
  // ---------- announcements & calendar
  postAnnouncement(a: Omit<Announcement, 'id' | 'at'>) {
    const id = uid('an')
    db((d) => ({ announcements: [{ ...a, id, at: new Date().toISOString() }, ...d.announcements] }))
    markFresh(id)
    toast('Announcement posted')
  },
  togglePin(id: string) {
    db((d) => ({ announcements: d.announcements.map((a) => (a.id === id ? { ...a, pinned: !a.pinned } : a)) }))
  },
  deleteAnnouncement(id: string) {
    db((d) => ({ announcements: d.announcements.filter((a) => a.id !== id) }))
    toast('Announcement deleted', 'info')
  },
  addEvent(e: Omit<CalendarEvent, 'id'>) {
    db((d) => ({ events: [...d.events, { ...e, id: uid('ev') }] }))
    toast('Event added to calendar')
  },
  // ---------- practice
  togglePractised(studentId: string, questionId: string) {
    db((d) => {
      const has = d.practice.some((p) => p.studentId === studentId && p.questionId === questionId)
      return {
        practice: has
          ? d.practice.filter((p) => !(p.studentId === studentId && p.questionId === questionId))
          : [...d.practice, { studentId, questionId, at: new Date().toISOString() }],
      }
    })
  },
}

export type { Marks }
