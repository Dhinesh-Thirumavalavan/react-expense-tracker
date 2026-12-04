import { createContext, useContext, useState, type ReactNode } from 'react'
import { BookOpen, ChartColumn, ChevronLeft, GraduationCap, House, ListChecks, ShieldCheck, UserRound } from 'lucide-react'
import { actions, useApp, useDB } from '../lib/store'
import { subjectOf } from '../lib/selectors'
import { cx } from '../lib/utils'
import { Avatar, PortalCtx } from '../ui/kit'
import { Home } from './pages/Home'
import { ChapterView, SubjectList, SubjectView } from './pages/Practice'
import { AttemptResult, TakeTest, TestList } from './pages/Tests'
import { MyResults } from './pages/Results'
import { AnnouncementsView, PapersView, Profile } from './pages/Profile'

/** true when rendered inside the phone mock (adds status-bar space) */
export const FramedCtx = createContext(false)

export function StudentApp({ framed }: { framed?: boolean }) {
  const sid = useApp((s) => s.studentId)
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  return (
    <FramedCtx.Provider value={!!framed}>
      <div ref={setHost} className="@container relative h-full w-full overflow-hidden bg-slate-50">
        <PortalCtx.Provider value={host}>{sid ? <Shell /> : <StudentLogin />}</PortalCtx.Provider>
      </div>
    </FramedCtx.Provider>
  )
}

const TABS = [
  { id: 'home', label: 'Home', icon: House, match: ['home', 'announcements'] },
  { id: 'subjects', label: 'Practice', icon: BookOpen, match: ['subjects', 'subject', 'chapter', 'papers'] },
  { id: 'tests', label: 'MCQ Tests', icon: ListChecks, match: ['tests', 'result'] },
  { id: 'results', label: 'Results', icon: ChartColumn, match: ['results'] },
  { id: 'profile', label: 'Profile', icon: UserRound, match: ['profile'] },
]

function Shell() {
  const nav = useApp((s) => s.studentNav)
  if (nav.page === 'test') return <TakeTest testId={nav.params.id} autoplay={nav.params.autoplay === '1'} />
  const pages: Record<string, ReactNode> = {
    home: <Home />,
    subjects: <SubjectList />,
    subject: <SubjectView sid={nav.params.sid} />,
    chapter: <ChapterView cid={nav.params.cid} cat={nav.params.cat} marks={nav.params.marks} />,
    tests: <TestList />,
    result: <AttemptResult id={nav.params.id} />,
    results: <MyResults />,
    profile: <Profile />,
    announcements: <AnnouncementsView />,
    papers: <PapersView sid={nav.params.sid} />,
  }
  return (
    <div className="flex h-full flex-col">
      <div key={nav.page + JSON.stringify(nav.params)} data-scroll="student" className="no-scrollbar flex-1 overflow-y-auto pb-28 animate-fade-up">
        {pages[nav.page] ?? <Home />}
      </div>
      <TabBar page={nav.page} />
    </div>
  )
}

function TabBar({ page }: { page: string }) {
  const framed = useContext(FramedCtx)
  return (
    <nav className={cx('absolute inset-x-3 z-30 grid grid-cols-5 rounded-3xl border border-white/60 bg-white/90 p-1.5 shadow-[0_10px_30px_-10px_rgba(15,23,42,.25)] backdrop-blur-xl', framed ? 'bottom-6' : 'bottom-3')}>
      {TABS.map((t) => {
        const active = t.match.includes(page)
        return (
          <button key={t.id} data-tour={`stu-tab-${t.id}`} onClick={() => actions.studentGo(t.id)} className={cx('flex flex-col items-center gap-0.5 rounded-2xl py-1.5 text-[10px] font-bold transition', active ? 'bg-brand-600 text-white shadow-md shadow-brand-600/30' : 'text-slate-400 hover:text-slate-600')}>
            <t.icon className="size-[19px]" />
            {t.label}
          </button>
        )
      })}
    </nav>
  )
}

/** Sticky top header used by student pages */
export function TopBar({ title, sub, back, right, tone = 'light' }: { title: ReactNode; sub?: ReactNode; back?: () => void; right?: ReactNode; tone?: 'light' | 'clear' }) {
  const framed = useContext(FramedCtx)
  return (
    <div className={cx('sticky top-0 z-20 px-4 pb-3', framed ? 'pt-12' : 'pt-[max(12px,env(safe-area-inset-top))]', tone === 'light' && 'border-b border-slate-200/60 bg-slate-50/90 backdrop-blur-xl')}>
      <div className="flex items-center gap-2">
        {back && (
          <button onClick={back} className="-ml-1 grid size-9 place-items-center rounded-full bg-white text-slate-700 shadow-sm ring-1 ring-slate-200 active:scale-95">
            <ChevronLeft className="size-5" />
          </button>
        )}
        <div className="min-w-0 flex-1">
          <p className="truncate text-lg font-extrabold tracking-tight">{title}</p>
          {sub && <p className="truncate text-xs text-slate-500">{sub}</p>}
        </div>
        {right}
      </div>
    </div>
  )
}

function StudentLogin() {
  const db = useDB()
  const framed = useContext(FramedCtx)
  const [roll, setRoll] = useState('')
  const match = db.students.find((s) => s.rollNo.toLowerCase() === roll.trim().toLowerCase())
  return (
    <div className="no-scrollbar flex h-full flex-col overflow-y-auto">
      <div className={cx('relative shrink-0 overflow-hidden bg-gradient-to-br from-brand-600 via-brand-600 to-violet-600 px-6 pb-14 text-white', framed ? 'pt-16' : 'pt-10')}>
        <div className="absolute -top-10 -right-10 size-48 rounded-full bg-white/10 blur-2xl" />
        <span className="grid size-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25 backdrop-blur"><GraduationCap className="size-6" /></span>
        <h1 className="mt-5 text-[26px] leading-tight font-extrabold tracking-tight">{db.centreName}</h1>
        <p className="mt-1 text-sm text-brand-100">Your +2 public exam practice partner</p>
      </div>
      <div className="relative -mt-8 flex-1 rounded-t-[28px] bg-slate-50 px-5 pt-6 pb-10">
        <p className="text-sm font-bold">Sign in with your roll number</p>
        <div className="mt-2 flex gap-2">
          <input value={roll} onChange={(e) => setRoll(e.target.value)} placeholder="e.g. VT26001" className="h-12 flex-1 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold tracking-wide uppercase outline-none focus:border-brand-400 focus:ring-4 focus:ring-brand-100" />
          <button disabled={!match} onClick={() => match && actions.studentLogin(match.id)} className="h-12 rounded-2xl bg-brand-600 px-5 text-sm font-bold text-white disabled:opacity-40">Go</button>
        </div>
        <p className="mt-6 mb-2 text-xs font-bold tracking-wide text-slate-400 uppercase">Demo accounts · tap to sign in</p>
        <div className="space-y-2">
          {[db.students[0], ...db.students.slice(1).slice(-5).reverse()].filter(Boolean).map((s) => (
            <button key={s.id} data-tour={`stu-login-${s.id}`} onClick={() => actions.studentLogin(s.id)} className="flex w-full items-center gap-3 rounded-2xl bg-white p-3 text-left shadow-soft ring-1 ring-slate-200/70 active:scale-[0.99]">
              <Avatar name={s.name} size={40} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold">{s.name}</p>
                <p className="truncate text-[11px] text-slate-500">{s.rollNo} · {s.subjectIds.map((x) => subjectOf(db, x).short).join(' · ')}</p>
              </div>
              <ChevronLeft className="size-4 rotate-180 text-slate-300" />
            </button>
          ))}
        </div>
        <p className="mt-6 flex items-center justify-center gap-1.5 text-[11px] text-slate-400"><ShieldCheck className="size-3.5" /> Prototype sign-in · Supabase Auth in production</p>
      </div>
    </div>
  )
}
