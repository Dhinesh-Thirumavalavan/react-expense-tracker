import { ArrowRight, CircleCheck, CirclePlay, GraduationCap, Monitor, RotateCcw, Smartphone, TriangleAlert } from 'lucide-react'
import { actions, toast } from './lib/store'
import { CHAPTERS } from './demo/steps'

const ADMIN_FEATURES = [
  'Dashboard & student management',
  'Subjects, chapters & academic years',
  'Question bank with Important / Repeated tags',
  'Previous public exam papers (PDF archive)',
  'MCQ test management',
  'Offline exam creation & marks entry',
  'Results & performance analytics',
  'Attendance, fees & announcements',
  'Exam calendar',
]
const STUDENT_FEATURES = [
  'Student dashboard & My Subjects',
  'Chapter-wise question browsing',
  'Important & Repeated questions',
  'MCQ practice tests (auto-evaluated)',
  'My Results & practice progress',
  'Announcements',
]

export function Launcher({ go }: { go: (r: string) => void }) {
  return (
    <div className="min-h-full overflow-y-auto bg-white">
      <div className="relative overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 text-white">
        <div className="bg-grid absolute inset-0 opacity-20" />
        <div className="absolute -top-32 -right-24 size-[28rem] rounded-full bg-violet-400/30 blur-3xl" />
        <div className="absolute -bottom-40 -left-20 size-96 rounded-full bg-sky-400/20 blur-3xl" />
        <div className="relative mx-auto max-w-6xl px-5 pt-8 pb-16 sm:px-8 sm:pt-12 sm:pb-24">
          <div className="flex items-center gap-2.5">
            <span className="grid size-10 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur"><GraduationCap className="size-5" /></span>
            <span className="font-extrabold tracking-tight">Vetri Tuition Centre</span>
            <span className="ml-1 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-bold ring-1 ring-white/20">Prototype demo</span>
          </div>
          <h1 className="mt-10 max-w-3xl text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-6xl">
            +2 TN State Board tuition centre, <span className="bg-gradient-to-r from-amber-200 to-pink-200 bg-clip-text text-transparent">run from one app.</span>
          </h1>
          <p className="mt-5 max-w-2xl text-base text-brand-100 sm:text-lg">An admin console for both brothers on web and mobile, plus a student app for practising Important and Repeated questions, taking MCQ tests and checking results.</p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <button onClick={() => go('demo')} className="group flex items-center justify-center gap-3 rounded-2xl bg-white px-6 py-4 text-base font-extrabold text-brand-700 shadow-2xl shadow-brand-900/40 transition hover:scale-[1.02]">
              <CirclePlay className="size-6" /> Play guided demo
              <span className="rounded-full bg-brand-50 px-2 py-0.5 text-xs font-bold text-brand-600">~3 min</span>
            </button>
            <button onClick={() => { actions.reset(); toast('Sample data reset') }} className="flex items-center justify-center gap-2 rounded-2xl px-5 py-4 text-sm font-bold text-white ring-1 ring-white/30 transition hover:bg-white/10">
              <RotateCcw className="size-4" /> Reset sample data
            </button>
          </div>
          <div className="mt-10 flex flex-wrap gap-2">
            {CHAPTERS.map((c, i) => (
              <span key={i} className="flex items-center gap-2 rounded-full bg-white/10 py-1.5 pr-3.5 pl-1.5 text-xs font-semibold ring-1 ring-white/15 backdrop-blur">
                <span className="grid size-5 place-items-center rounded-full bg-white text-[10px] font-extrabold text-brand-700">{i + 1}</span>
                {c.title}
                {i < CHAPTERS.length - 1 && <ArrowRight className="size-3 opacity-60" />}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mx-auto -mt-10 max-w-6xl px-5 sm:px-8">
        <div className="grid gap-4 md:grid-cols-3">
          {[
            { r: 'admin', icon: Monitor, title: 'Admin · Web', sub: 'Full console with sidebar navigation for the desk computer.', c: '#6366f1' },
            { r: 'admin-mobile', icon: Smartphone, title: 'Admin · Mobile', sub: 'The same console, adapted for phones: bottom tabs and slide-up sheets.', c: '#8b5cf6' },
            { r: 'student', icon: Smartphone, title: 'Student · Mobile app', sub: 'Installable app for practice, MCQ tests and results.', c: '#ec4899' },
          ].map((x) => (
            <button key={x.r} onClick={() => go(x.r)} className="group relative overflow-hidden rounded-3xl border border-slate-200 bg-white p-6 text-left shadow-xl shadow-slate-900/5 transition hover:-translate-y-1 hover:shadow-2xl">
              <span className="grid size-12 place-items-center rounded-2xl" style={{ background: x.c + '15', color: x.c }}><x.icon className="size-6" /></span>
              <p className="mt-4 text-lg font-extrabold">{x.title}</p>
              <p className="mt-1 text-sm text-slate-500">{x.sub}</p>
              <span className="mt-4 inline-flex items-center gap-1 text-sm font-bold" style={{ color: x.c }}>Open <ArrowRight className="size-4 transition group-hover:translate-x-1" /></span>
            </button>
          ))}
        </div>

        <div className="mt-14 grid gap-8 md:grid-cols-2">
          <div>
            <p className="text-xs font-bold tracking-widest text-brand-600 uppercase">Admin features</p>
            <ul className="mt-4 space-y-2.5">
              {ADMIN_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-sm font-medium text-slate-700"><CircleCheck className="size-4.5 shrink-0 text-emerald-500" />{f}</li>
              ))}
            </ul>
          </div>
          <div>
            <p className="text-xs font-bold tracking-widest text-pink-600 uppercase">Student features</p>
            <ul className="mt-4 space-y-2.5">
              {STUDENT_FEATURES.map((f) => (
                <li key={f} className="flex items-center gap-2.5 text-sm font-medium text-slate-700"><CircleCheck className="size-4.5 shrink-0 text-emerald-500" />{f}</li>
              ))}
            </ul>
            <div className="mt-6 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600 ring-1 ring-slate-100">
              <p className="font-bold text-slate-800">Practice rule</p>
              Students read questions on screen and write answers in their notebooks. MCQs are answered in the app and auto-evaluated. There is no answer display, no answer upload and no online descriptive evaluation.
            </div>
          </div>
        </div>

        <div className="mt-12 mb-14 grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
            <p className="flex items-center gap-2 font-bold text-amber-900"><TriangleAlert className="size-4" /> First validation step</p>
            <p className="mt-1.5 text-sm text-amber-900/80">Question patterns (e.g. 70-mark: 15×1, 6 of 9 ×2, 6 of 9 ×3, 5×5; Maths 90-mark) are configurable and must be checked against the actual 2024, 2025 and 2026 TN +2 papers before the question bank and exam modules are finalised. All names, questions, tags and marks here are sample data.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 p-5">
            <p className="font-bold">How this prototype runs</p>
            <p className="mt-1.5 text-sm text-slate-600">React + TypeScript frontend, responsive on web and mobile and installable as a PWA. For now the data lives in this browser so the demo works offline. Production: Supabase (PostgreSQL + Auth + Storage) hosted on Vercel.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
