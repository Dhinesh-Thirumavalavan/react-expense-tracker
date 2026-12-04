import type { DB, Student } from './types'
import { avg, pct, today } from './utils'

export const subjectOf = (db: DB, id: string) => db.subjects.find((s) => s.id === id)!
export const chapterOf = (db: DB, id: string) => db.chapters.find((c) => c.id === id)
export const studentOf = (db: DB, id: string) => db.students.find((s) => s.id === id)
export const activeYear = (db: DB) => db.years.find((y) => y.active) ?? db.years[db.years.length - 1]

export function examStats(db: DB, examId: string) {
  const exam = db.exams.find((e) => e.id === examId)!
  const entries = db.marks.filter((m) => m.examId === examId)
  const present = entries.filter((e) => e.marks !== null) as { studentId: string; marks: number }[]
  const vals = present.map((e) => e.marks)
  const sorted = [...present].sort((a, b) => b.marks - a.marks)
  return {
    exam,
    entries,
    present,
    sorted,
    avg: avg(vals),
    avgPct: pct(avg(vals), exam.maxMarks),
    high: vals.length ? Math.max(...vals) : 0,
    low: vals.length ? Math.min(...vals) : 0,
    passPct: pct(vals.filter((v) => v / exam.maxMarks >= 0.35).length, vals.length),
    absent: entries.length - present.length,
    rankOf: (sid: string) => sorted.findIndex((e) => e.studentId === sid) + 1,
  }
}

export function testStats(db: DB, testId: string) {
  const atts = db.attempts.filter((a) => a.testId === testId)
  return {
    attempts: atts.length,
    avgPct: Math.round(avg(atts.map((a) => (a.score / a.total) * 100))),
  }
}

/** Latest attempt per test for a student */
export function bestAttempt(db: DB, studentId: string, testId: string) {
  return db.attempts
    .filter((a) => a.studentId === studentId && a.testId === testId)
    .sort((a, b) => b.score - a.score || b.at.localeCompare(a.at))[0]
}

export function studentAttendance(db: DB, sid: string) {
  const days = db.attendance.filter((a) => a.marked)
  const p = days.filter((d) => d.present.includes(sid)).length
  return { present: p, total: days.length, pct: pct(p, days.length) }
}

export function studentFeesDue(db: DB, sid: string) {
  return db.fees.filter((f) => f.studentId === sid && !f.paidOn)
}

export function studentOverall(db: DB, s: Student) {
  const ms = db.marks.filter((m) => m.studentId === s.id && m.marks !== null)
  const vals = ms.map((m) => {
    const e = db.exams.find((x) => x.id === m.examId)
    return e && e.status === 'published' ? (m.marks! / e.maxMarks) * 100 : null
  }).filter((v): v is number => v !== null)
  return Math.round(avg(vals))
}

/** MCQ accuracy per chapter across all attempts (for weak chapter analysis) */
export function chapterAccuracy(db: DB, subjectId?: string, studentId?: string) {
  const acc: Record<string, { right: number; total: number }> = {}
  for (const a of db.attempts) {
    if (studentId && a.studentId !== studentId) continue
    const test = db.tests.find((t) => t.id === a.testId)
    if (!test || (subjectId && test.subjectId !== subjectId)) continue
    test.mcqIds.forEach((mid, i) => {
      const m = db.mcqs.find((x) => x.id === mid)
      if (!m) return
      acc[m.chapterId] ??= { right: 0, total: 0 }
      acc[m.chapterId].total++
      if (a.answers[i] === m.answer) acc[m.chapterId].right++
    })
  }
  return Object.entries(acc)
    .map(([chapterId, v]) => ({ chapterId, pct: pct(v.right, v.total), total: v.total }))
    .sort((a, b) => a.pct - b.pct)
}

export function upcomingEvents(db: DB, n = 5, subjectIds?: string[]) {
  const t = today()
  return db.events
    .filter((e) => e.date >= t && (!subjectIds || !e.subjectId || subjectIds.includes(e.subjectId)))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, n)
}
