import { actions, getState, setState } from '../lib/store'
import { DEMO_EXAM_ID, DEMO_TEST_ID } from '../lib/seed'
import { marksBus } from '../admin/pages/Exams'

export type Device = 'admin' | 'student'

export interface Step {
  chapter: number
  device: Device
  title: string
  body: string
  /** data-tour value to spotlight */
  target?: () => string | undefined
  /** sets the scene when the step becomes active */
  enter?: () => void
  /** what "Do it for me" performs */
  act?: () => void
  actLabel?: string
  /** true once the step's goal is reached (user did it, or act ran) */
  done?: () => boolean
  /** step completes by itself (no act) — Next is disabled until done() */
  waits?: boolean
  dwell?: number
}

export const CHAPTERS = [
  { title: 'Admin sets up', sub: 'Login · student · question · MCQ test' },
  { title: 'Student practises', sub: 'Subject → chapter → category → marks' },
  { title: 'Student takes MCQ test', sub: 'Answered in app, auto-evaluated' },
  { title: 'Admin records offline marks', sub: 'Exam written at the centre' },
  { title: 'Student views results', sub: 'Marks, rank & progress' },
]

const KAVYA = 'Kavya R'
const NEW_Q = 'Derive an expression for the electric potential at a point due to an electric dipole.'
const s = () => getState()
export const kavyaId = () => s().db.students.find((x) => x.name === KAVYA)?.id
const newQId = () => s().db.questions.find((q) => q.text === NEW_Q)?.id
const click = (tour: string) => (document.querySelector(`[data-tour="${tour}"]`) as HTMLElement | null)?.click()

function ensureKavya() {
  if (!kavyaId()) actions.saveStudent({ name: KAVYA, phone: '98765 43210', school: "St. Mary's Girls Hr. Sec. School", group: 'Bio-Maths', subjectIds: ['phy', 'che', 'mat', 'bio'], yearId: 'ay-2026', monthlyFee: 3000 })
  return kavyaId()!
}
function ensureQuestion() {
  if (!newQId()) actions.saveQuestion({ subjectId: 'phy', chapterId: 'phy-1', marks: 5, text: NEW_Q, important: true, repeatedYears: ['Mar 2025', 'Mar 2026'] })
}
function ensureAdmin() {
  if (!s().adminId) actions.adminLogin('adm-1')
}
function ensureStudent() {
  const id = ensureKavya()
  if (s().studentId !== id) actions.studentLogin(id)
}

export const STEPS: Step[] = [
  // ---------------- Chapter 0: Admin sets up
  {
    chapter: 0,
    device: 'admin',
    title: 'Welcome to the guided demo',
    body: 'This walkthrough plays the full prototype workflow: admin adds a student and a question, the student practises, takes an MCQ test, the admin records offline exam marks and the student views results. Press Next, or click the highlighted element yourself.',
    enter: () => {
      actions.adminLogout()
      actions.studentLogout()
    },
    dwell: 5200,
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Admin signs in',
    body: 'Both brothers have the same full admin permissions. Each signs in with their own account. Here we sign in as Ramesh Sir.',
    target: () => 'admin-login-0',
    enter: () => actions.adminLogout(),
    act: () => actions.adminLogin('adm-1'),
    actLabel: 'Sign in',
    done: () => !!s().adminId,
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Admin dashboard',
    body: 'Students, attendance, fee collection and average exam scores at a glance. Pending marks entry, upcoming exams and recent MCQ attempts show up here too.',
    target: () => 'dash-stats',
    enter: () => {
      ensureAdmin()
      actions.adminGo('dashboard')
    },
    dwell: 5200,
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Add a new student',
    body: 'Open Students → Add student. A student login is created automatically.',
    target: () => 'add-student',
    enter: () => {
      ensureAdmin()
      actions.openSheet(null)
      actions.adminGo('students')
    },
    act: () => actions.openSheet({ kind: 'student', prefill: { name: KAVYA, phone: '98765 43210', school: "St. Mary's Girls Hr. Sec. School", group: 'Bio-Maths', subjectIds: ['phy', 'che', 'mat', 'bio'] } }),
    actLabel: 'Open form',
    done: () => s().adminSheet?.kind === 'student',
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Enrol Kavya in her subjects',
    body: 'Name, mobile, school, group and enrolled subjects. Kavya will see only Physics, Chemistry, Maths and Biology in her app.',
    target: () => 'student-save',
    enter: () => {
      ensureAdmin()
      if (!kavyaId() && s().adminSheet?.kind !== 'student')
        actions.openSheet({ kind: 'student', prefill: { name: KAVYA, phone: '98765 43210', school: "St. Mary's Girls Hr. Sec. School", group: 'Bio-Maths', subjectIds: ['phy', 'che', 'mat', 'bio'] } })
    },
    act: () => {
      if (s().adminSheet?.kind === 'student') click('student-save')
      ensureKavya()
    },
    actLabel: 'Save student',
    done: () => !!kavyaId(),
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Student added',
    body: 'Kavya now appears in the list with her roll number, which is also her login. Attendance, fees and results all link to this record.',
    target: () => `student-row-${kavyaId()}`,
    enter: () => {
      ensureAdmin()
      ensureKavya()
      actions.openSheet(null)
      actions.adminGo('students')
    },
    dwell: 4200,
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Add a question to the bank',
    body: 'Questions are organised by subject → chapter → marks. Admins tag them Important and mark the public exam years they were Repeated in.',
    target: () => 'add-question',
    enter: () => {
      ensureAdmin()
      actions.openSheet(null)
      actions.adminGo('questions')
    },
    act: () => actions.openSheet({ kind: 'question', prefill: { subjectId: 'phy', chapterId: 'phy-1', marks: 5, text: NEW_Q, important: true, repeatedYears: ['Mar 2025', 'Mar 2026'] } }),
    actLabel: 'Open form',
    done: () => s().adminSheet?.kind === 'question',
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Tag it Important and Repeated',
    body: 'Physics · Electrostatics · 5 marks. Marked Important and Repeated (Mar 2025, Mar 2026). Students see only the question, never an answer.',
    target: () => 'question-save',
    enter: () => {
      ensureAdmin()
      if (!newQId() && s().adminSheet?.kind !== 'question')
        actions.openSheet({ kind: 'question', prefill: { subjectId: 'phy', chapterId: 'phy-1', marks: 5, text: NEW_Q, important: true, repeatedYears: ['Mar 2025', 'Mar 2026'] } })
    },
    act: () => {
      if (s().adminSheet?.kind === 'question') click('question-save')
      ensureQuestion()
    },
    actLabel: 'Add to bank',
    done: () => !!newQId(),
    dwell: 4800,
  },
  {
    chapter: 0,
    device: 'admin',
    title: 'Publish an MCQ test',
    body: '“Electrostatics – Quick Test” is still a draft. Switch it on and enrolled Physics students can attempt it right away.',
    target: () => `test-publish-${DEMO_TEST_ID}`,
    enter: () => {
      ensureAdmin()
      ensureQuestion()
      actions.openSheet(null)
      actions.adminGo('mcq')
    },
    act: () => actions.setPublished(DEMO_TEST_ID, true),
    actLabel: 'Publish',
    done: () => !!s().db.tests.find((t) => t.id === DEMO_TEST_ID)?.published,
  },
  // ---------------- Chapter 1: Student practises
  {
    chapter: 1,
    device: 'student',
    title: 'Kavya opens the student app',
    body: 'The student app runs on her phone as an installable app (PWA). She signs in with her roll number. Here we tap her demo account.',
    target: () => `stu-login-${kavyaId()}`,
    enter: () => {
      ensureKavya()
      actions.studentLogout()
    },
    act: () => ensureStudent(),
    actLabel: 'Sign in',
    done: () => !!kavyaId() && s().studentId === kavyaId(),
  },
  {
    chapter: 1,
    device: 'student',
    title: 'Student home',
    body: 'A countdown to the public exam, practice progress, her enrolled subjects only, the new MCQ test, upcoming exams and announcements.',
    target: () => 'stu-qa-practice',
    enter: () => {
      ensureStudent()
      actions.studentGo('home')
    },
    dwell: 5200,
  },
  {
    chapter: 1,
    device: 'student',
    title: 'Pick a subject',
    body: 'Practice starts with a subject. Each ring shows how many questions she has practised.',
    target: () => 'stu-subject-phy',
    enter: () => {
      ensureStudent()
      actions.studentGo('subjects')
    },
    act: () => actions.studentGo('subject', { sid: 'phy' }),
    actLabel: 'Open Physics',
    done: () => s().studentNav.page === 'subject',
  },
  {
    chapter: 1,
    device: 'student',
    title: 'Then a chapter',
    body: 'Chapters show question counts with Important ★ and Repeated ↻ indicators.',
    target: () => 'stu-chapter-phy-1',
    enter: () => {
      ensureStudent()
      actions.studentGo('subject', { sid: 'phy' })
    },
    act: () => actions.studentGo('chapter', { cid: 'phy-1' }),
    actLabel: 'Open Electrostatics',
    done: () => s().studentNav.page === 'chapter',
  },
  {
    chapter: 1,
    device: 'student',
    title: 'Choose a question category',
    body: 'All, Important or Repeated questions. Let’s focus on Important ones.',
    target: () => 'stu-cat-imp',
    enter: () => {
      ensureStudent()
      actions.studentGo('chapter', { cid: 'phy-1' })
    },
    act: () => actions.studentGo('chapter', { cid: 'phy-1', cat: 'imp', marks: '0' }),
    actLabel: 'Important',
    done: () => s().studentNav.params.cat === 'imp',
  },
  {
    chapter: 1,
    device: 'student',
    title: 'Filter by marks',
    body: 'Filter by 2, 3 or 5 marks. 1-mark questions are practised as MCQs.',
    target: () => 'stu-marks-5',
    enter: () => {
      ensureStudent()
      actions.studentGo('chapter', { cid: 'phy-1', cat: 'imp', marks: '0' })
    },
    act: () => actions.studentGo('chapter', { cid: 'phy-1', cat: 'imp', marks: '5' }),
    actLabel: '5 marks',
    done: () => s().studentNav.params.marks === '5',
  },
  {
    chapter: 1,
    device: 'student',
    title: 'The admin’s new question is already here',
    body: 'Kavya reads it, writes the answer in her notebook, then taps “Mark as practised” to track progress. There is no answer display or upload.',
    target: () => `stu-done-${newQId()}`,
    enter: () => {
      ensureStudent()
      ensureQuestion()
      actions.studentGo('chapter', { cid: 'phy-1', cat: 'imp', marks: '5' })
    },
    act: () => {
      const id = newQId()
      const sid = kavyaId()
      if (id && sid && !s().db.practice.some((p) => p.studentId === sid && p.questionId === id)) actions.togglePractised(sid, id)
    },
    actLabel: 'Mark practised',
    done: () => s().db.practice.some((p) => p.studentId === kavyaId() && p.questionId === newQId()),
  },
  // ---------------- Chapter 2: MCQ test
  {
    chapter: 2,
    device: 'student',
    title: 'Start the MCQ test',
    body: 'The test the admin just published is waiting under MCQ Tests.',
    target: () => `stu-start-${DEMO_TEST_ID}`,
    enter: () => {
      ensureStudent()
      actions.setPublished(DEMO_TEST_ID, true)
      setState(() => ({ toasts: [] }))
      actions.studentGo('tests')
    },
    act: () => actions.studentGo('test', { id: DEMO_TEST_ID, autoplay: '1' }),
    actLabel: 'Start test',
    done: () => s().studentNav.page === 'test' || s().studentNav.page === 'result',
  },
  {
    chapter: 2,
    device: 'student',
    title: 'Answering in the app',
    body: 'A timer, a progress bar and large tap-friendly options. In this demo the answers fill in automatically (with one deliberate mistake), then the test is submitted.',
    enter: () => {
      ensureStudent()
      if (s().studentNav.page !== 'test' && s().studentNav.page !== 'result') actions.studentGo('test', { id: DEMO_TEST_ID, autoplay: '1' })
    },
    waits: true,
    done: () => s().studentNav.page === 'result',
  },
  {
    chapter: 2,
    device: 'student',
    title: 'Instant, automatic evaluation',
    body: 'The score, correct/wrong counts and a review of every MCQ are shown immediately. The admin also sees this attempt on their dashboard.',
    target: () => 'stu-score',
    dwell: 5200,
  },
  // ---------------- Chapter 3: Offline exam marks
  {
    chapter: 3,
    device: 'admin',
    title: 'Offline exam written at the centre',
    body: '“Revision Test 1 – Physics” was created earlier and written on paper yesterday. It is now waiting for marks entry.',
    target: () => `exam-${DEMO_EXAM_ID}`,
    enter: () => {
      ensureAdmin()
      actions.openSheet(null)
      actions.adminGo('exams')
    },
    act: () => actions.adminGo('exams', { id: DEMO_EXAM_ID }),
    actLabel: 'Open marks entry',
    done: () => s().adminNav.params.id === DEMO_EXAM_ID,
  },
  {
    chapter: 3,
    device: 'admin',
    title: 'Enter marks for each student',
    body: 'Type marks out of 70 and tap the icon to mark a student absent. Invalid entries are flagged. Kavya scored 61.',
    target: () => `marks-row-${kavyaId()}`,
    enter: () => {
      ensureAdmin()
      actions.adminGo('exams', { id: DEMO_EXAM_ID })
    },
    act: () => {
      const vals: Record<string, string> = {}
      const preset = [52, 'AB', 44, 58, 39, 47, 63, 55, 41, 66, 49, 57]
      s().db.students.filter((x) => x.subjectIds.includes('phy')).forEach((st, i) => {
        vals[st.id] = st.id === kavyaId() ? '61' : String(preset[i % preset.length])
      })
      marksBus.fill?.(vals)
      filled = true
    },
    actLabel: 'Fill marks',
    done: () => filled,
  },
  {
    chapter: 3,
    device: 'admin',
    title: 'Publish results',
    body: 'One tap publishes the results to every student’s app along with ranks and the class average.',
    target: () => 'publish-results',
    act: () => {
      click('publish-results')
    },
    actLabel: 'Publish',
    done: () => s().db.exams.find((e) => e.id === DEMO_EXAM_ID)?.status === 'published',
  },
  {
    chapter: 3,
    device: 'admin',
    title: 'Results & analytics',
    body: 'Class average, highest score, pass rate, score distribution, trend across tests and a rank list, all calculated automatically.',
    enter: () => {
      ensureAdmin()
      if (s().adminNav.page !== 'results') actions.adminGo('results', { exam: DEMO_EXAM_ID })
    },
    dwell: 5600,
  },
  // ---------------- Chapter 4: Student views results
  {
    chapter: 4,
    device: 'student',
    title: 'Kavya sees her result',
    body: '61/70 (87%), her rank, the class average marker and the highest score. Her MCQ score and practice progress are on the other tabs.',
    target: () => `stu-result-${DEMO_EXAM_ID}`,
    enter: () => {
      ensureStudent()
      actions.studentGo('results')
    },
    dwell: 6000,
  },
  {
    chapter: 4,
    device: 'student',
    title: 'Demo complete 🎉',
    body: 'That’s the full workflow, end to end. Now explore freely: the Admin web console, the Admin on mobile and the Student app all share this same live data.',
    enter: () => ensureStudent(),
  },
]

let filled = false
export function resetDemoFlags() {
  filled = false
}
