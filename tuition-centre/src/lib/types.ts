export type ID = string

export type Marks = 1 | 2 | 3 | 5

export interface PatternPart {
  part: string
  marks: Marks
  asked: number
  answer: number
}

export interface Subject {
  id: ID
  name: string
  short: string
  color: string // hex
  theoryMarks: number
  pattern: PatternPart[]
}

export interface Chapter {
  id: ID
  subjectId: ID
  no: number
  name: string
}

export interface AcademicYear {
  id: ID
  label: string
  publicExam: string // yyyy-mm-dd (tentative)
  active: boolean
}

export interface Student {
  id: ID
  name: string
  rollNo: string
  phone: string
  school: string
  group: string
  subjectIds: ID[]
  yearId: ID
  joined: string
  monthlyFee: number
}

export interface Question {
  id: ID
  subjectId: ID
  chapterId: ID
  marks: Marks
  text: string
  important: boolean
  repeatedYears: string[] // e.g. ["Mar 2024", "Mar 2025"]
  createdAt: string
}

export interface Mcq {
  id: ID
  subjectId: ID
  chapterId: ID
  text: string
  options: string[]
  answer: number
}

export interface McqTest {
  id: ID
  title: string
  subjectId: ID
  mcqIds: ID[]
  durationMin: number
  published: boolean
  createdAt: string
}

export interface McqAttempt {
  id: ID
  testId: ID
  studentId: ID
  answers: (number | null)[]
  score: number
  total: number
  timeSec: number
  at: string
}

export type ExamStatus = 'scheduled' | 'marks-entry' | 'published'

export interface OfflineExam {
  id: ID
  title: string
  subjectId: ID
  date: string
  maxMarks: number
  syllabus: string
  status: ExamStatus
}

export interface MarkEntry {
  examId: ID
  studentId: ID
  marks: number | null // null = absent
}

export interface Paper {
  id: ID
  subjectId: ID
  year: number
  session: 'March' | 'June (Supplementary)'
  fileName: string
  sizeKb: number
}

export interface AttendanceDay {
  date: string
  present: ID[] // student ids present
  marked: boolean
}

export interface FeeRecord {
  id: ID
  studentId: ID
  month: string // yyyy-mm
  amount: number
  paidOn: string | null
}

export interface Announcement {
  id: ID
  title: string
  body: string
  audience: 'all' | ID
  pinned: boolean
  at: string
  by: string
}

export type EventType = 'public' | 'offline' | 'mcq' | 'holiday' | 'other'

export interface CalendarEvent {
  id: ID
  title: string
  date: string
  type: EventType
  subjectId?: ID
}

export interface Practice {
  studentId: ID
  questionId: ID
  at: string
}

export interface DB {
  version: number
  centreName: string
  admins: { id: ID; name: string; phone: string }[]
  subjects: Subject[]
  chapters: Chapter[]
  years: AcademicYear[]
  students: Student[]
  questions: Question[]
  mcqs: Mcq[]
  tests: McqTest[]
  attempts: McqAttempt[]
  exams: OfflineExam[]
  marks: MarkEntry[]
  papers: Paper[]
  attendance: AttendanceDay[]
  fees: FeeRecord[]
  announcements: Announcement[]
  events: CalendarEvent[]
  practice: Practice[]
}
