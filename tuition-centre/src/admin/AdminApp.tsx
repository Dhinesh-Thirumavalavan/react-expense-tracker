import { useState, type ReactNode } from 'react'
import {
  Bell, CalendarCheck, CalendarDays, ChartColumn, ClipboardPen, FileText, GraduationCap, House, IndianRupee, Layers, LayoutDashboard,
  Library, ListChecks, LogOut, Megaphone, Menu, Search, ShieldCheck, Users, X,
} from 'lucide-react'
import { actions, useApp } from '../lib/store'
import { cx } from '../lib/utils'
import { Avatar, PortalCtx } from '../ui/kit'
import { AdminSheets } from './AdminSheets'
import { Dashboard } from './pages/Dashboard'
import { Students } from './pages/Students'
import { Academics } from './pages/Academics'
import { Questions } from './pages/Questions'
import { Papers } from './pages/Papers'
import { McqTests } from './pages/McqTests'
import { Exams } from './pages/Exams'
import { Results } from './pages/Results'
import { Attendance } from './pages/Attendance'
import { Fees } from './pages/Fees'
import { Announcements } from './pages/Announcements'
import { CalendarPage } from './pages/Calendar'

export const ADMIN_NAV: { id: string; label: string; icon: typeof House; group: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, group: 'Overview' },
  { id: 'students', label: 'Students', icon: Users, group: 'Overview' },
  { id: 'academics', label: 'Subjects & Years', icon: Layers, group: 'Academics' },
  { id: 'questions', label: 'Question Bank', icon: Library, group: 'Academics' },
  { id: 'papers', label: 'Previous Papers', icon: FileText, group: 'Academics' },
  { id: 'mcq', label: 'MCQ Tests', icon: ListChecks, group: 'Exams' },
  { id: 'exams', label: 'Offline Exams', icon: ClipboardPen, group: 'Exams' },
  { id: 'results', label: 'Results & Analytics', icon: ChartColumn, group: 'Exams' },
  { id: 'calendar', label: 'Exam Calendar', icon: CalendarDays, group: 'Exams' },
  { id: 'attendance', label: 'Attendance', icon: CalendarCheck, group: 'Centre' },
  { id: 'fees', label: 'Fees', icon: IndianRupee, group: 'Centre' },
  { id: 'announcements', label: 'Announcements', icon: Megaphone, group: 'Centre' },
]

const PAGES: Record<string, () => ReactNode> = {
  dashboard: Dashboard,
  students: Students,
  academics: Academics,
  questions: Questions,
  papers: Papers,
  mcq: McqTests,
  exams: Exams,
  results: Results,
  attendance: Attendance,
  fees: Fees,
  announcements: Announcements,
  calendar: CalendarPage,
}

export function AdminApp({ mobileFrame }: { mobileFrame?: boolean }) {
  const adminId = useApp((s) => s.adminId)
  const [host, setHost] = useState<HTMLDivElement | null>(null)
  return (
    <div ref={setHost} className="@container relative h-full w-full overflow-hidden bg-slate-50">
      <PortalCtx.Provider value={host}>{adminId ? <Shell mobileFrame={mobileFrame} /> : <AdminLogin mobileFrame={mobileFrame} />}</PortalCtx.Provider>
    </div>
  )
}

function Brand({ light }: { light?: boolean }) {
  const name = useApp((s) => s.db.centreName)
  return (
    <div className="flex items-center gap-2.5">
      <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-md shadow-brand-500/30">
        <GraduationCap className="size-5" />
      </span>
      <div className="leading-tight">
        <p className={cx('text-[15px] font-extrabold tracking-tight', light ? 'text-white' : 'text-slate-900')}>{name}</p>
        <p className={cx('text-[11px] font-medium', light ? 'text-brand-200' : 'text-slate-500')}>Admin console · +2 TN Board</p>
      </div>
    </div>
  )
}

function AdminLogin({ mobileFrame }: { mobileFrame?: boolean }) {
  const admins = useApp((s) => s.db.admins)
  return (
    <div className={cx('flex h-full', mobileFrame && 'pt-11')}>
      <div className="relative hidden flex-1 overflow-hidden bg-gradient-to-br from-brand-700 via-brand-600 to-violet-700 p-12 text-white @4xl:flex @4xl:flex-col">
        <div className="absolute -top-24 -right-24 size-96 rounded-full bg-white/10 blur-3xl" />
        <div className="absolute bottom-0 left-0 size-72 rounded-full bg-violet-400/20 blur-3xl" />
        <Brand light />
        <div className="relative mt-auto max-w-md">
          <h1 className="text-4xl leading-tight font-extrabold tracking-tight">Run your tuition centre. Lift every +2 score.</h1>
          <p className="mt-4 text-brand-100">Students, question bank, MCQ tests, offline exam marks, attendance and fees — in one place for both of you.</p>
          <div className="mt-8 grid grid-cols-3 gap-3 text-center">
            {[['12', 'Students'], ['5', 'Subjects'], ['3 yrs', 'Past papers']].map(([a, b]) => (
              <div key={b} className="rounded-2xl bg-white/10 p-3 backdrop-blur">
                <p className="text-xl font-extrabold">{a}</p>
                <p className="text-xs text-brand-100">{b}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center p-6 @4xl:max-w-xl">
        <div className="w-full max-w-sm animate-fade-up">
          <div className="@4xl:hidden">
            <Brand />
          </div>
          <h2 className="mt-8 text-2xl font-extrabold tracking-tight">Welcome back</h2>
          <p className="mt-1 text-sm text-slate-500">Both admins have full access. Choose your account to continue.</p>
          <div className="mt-6 space-y-3">
            {admins.map((a, i) => (
              <button
                key={a.id}
                data-tour={`admin-login-${i}`}
                onClick={() => actions.adminLogin(a.id)}
                className="group flex w-full items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3.5 text-left shadow-soft transition hover:border-brand-300 hover:shadow-md"
              >
                <Avatar name={a.name} size={44} />
                <div className="flex-1">
                  <p className="font-bold text-slate-900">{a.name}</p>
                  <p className="text-xs text-slate-500">+91 {a.phone} · OTP login</p>
                </div>
                <span className="rounded-lg bg-brand-50 px-2.5 py-1 text-xs font-bold text-brand-700 transition group-hover:bg-brand-600 group-hover:text-white">Sign in</span>
              </button>
            ))}
          </div>
          <p className="mt-6 flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="size-3.5" /> Prototype: sign-in is simulated. Production uses Supabase Auth.
          </p>
        </div>
      </div>
    </div>
  )
}

function NavList({ onPick }: { onPick?: () => void }) {
  const page = useApp((s) => s.adminNav.page)
  const groups = [...new Set(ADMIN_NAV.map((n) => n.group))]
  return (
    <nav className="space-y-5">
      {groups.map((g) => (
        <div key={g}>
          <p className="mb-1.5 px-3 text-[10px] font-bold tracking-wider text-slate-400 uppercase">{g}</p>
          <div className="space-y-0.5">
            {ADMIN_NAV.filter((n) => n.group === g).map((n) => {
              const active = page === n.id
              return (
                <button
                  key={n.id}
                  data-tour={`nav-${n.id}`}
                  onClick={() => {
                    actions.adminGo(n.id)
                    onPick?.()
                  }}
                  className={cx(
                    'flex w-full items-center gap-3 rounded-xl px-3 py-2 text-[13px] font-semibold transition',
                    active ? 'bg-brand-600 text-white shadow-md shadow-brand-600/25' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                  )}
                >
                  <n.icon className="size-[18px]" />
                  {n.label}
                </button>
              )
            })}
          </div>
        </div>
      ))}
    </nav>
  )
}

function Shell({ mobileFrame }: { mobileFrame?: boolean }) {
  const nav = useApp((s) => s.adminNav)
  const drawer = useApp((s) => s.adminDrawer)
  const admin = useApp((s) => s.db.admins.find((a) => a.id === s.adminId))
  const Page = PAGES[nav.page] ?? Dashboard
  const current = ADMIN_NAV.find((n) => n.id === nav.page)
  const bottom = [
    { id: 'dashboard', label: 'Home', icon: House },
    { id: 'students', label: 'Students', icon: Users },
    { id: 'questions', label: 'Questions', icon: Library },
    { id: 'exams', label: 'Exams', icon: ClipboardPen },
  ]
  return (
    <div className="flex h-full">
      {/* Sidebar (wide) */}
      <aside className="hidden w-64 shrink-0 flex-col border-r border-slate-200/70 bg-white @4xl:flex">
        <div className="px-5 pt-5 pb-4">
          <Brand />
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
          <NavList />
        </div>
        <div className="m-3 flex items-center gap-3 rounded-2xl bg-slate-50 p-3">
          <Avatar name={admin?.name ?? 'Admin'} size={36} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold">{admin?.name}</p>
            <p className="text-[11px] text-slate-500">Admin · full access</p>
          </div>
          <button onClick={actions.adminLogout} className="rounded-lg p-1.5 text-slate-400 hover:bg-white hover:text-rose-500" title="Sign out">
            <LogOut className="size-4" />
          </button>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top bar */}
        <header className={cx('z-20 flex shrink-0 items-center gap-3 border-b border-slate-200/70 bg-white/85 px-4 backdrop-blur @4xl:h-16 @4xl:px-8', mobileFrame ? 'h-[100px] pt-11' : 'h-14')}>
          <button data-tour="admin-menu" className="-ml-1 rounded-xl p-2 text-slate-600 hover:bg-slate-100 @4xl:hidden" onClick={() => actions.setDrawer(true)}>
            <Menu className="size-5" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-bold @4xl:text-sm @4xl:font-medium @4xl:text-slate-400">
              <span className="hidden @4xl:inline">Admin / </span>
              <span className="@4xl:text-slate-700">{current?.label ?? 'Dashboard'}</span>
            </p>
          </div>
          <div className="hidden h-10 w-72 items-center gap-2 rounded-xl bg-slate-100 px-3 text-sm text-slate-400 @5xl:flex">
            <Search className="size-4" /> Search students, questions…
            <kbd className="ml-auto rounded bg-white px-1.5 text-[10px] font-semibold text-slate-400 ring-1 ring-slate-200">⌘K</kbd>
          </div>
          <button className="relative rounded-xl p-2 text-slate-500 hover:bg-slate-100" onClick={() => actions.adminGo('announcements')}>
            <Bell className="size-5" />
            <span className="absolute top-1.5 right-1.5 size-2 rounded-full bg-rose-500 ring-2 ring-white" />
          </button>
          <span className="@4xl:hidden">
            <Avatar name={admin?.name ?? 'A'} size={32} />
          </span>
        </header>

        <main key={nav.page + JSON.stringify(nav.params)} data-scroll="admin" className="scroll-thin flex-1 overflow-y-auto px-4 pt-4 pb-28 @4xl:px-8 @4xl:pt-6 @4xl:pb-10">
          <div className="mx-auto max-w-6xl animate-fade-up">
            <Page />
          </div>
        </main>

        {/* Bottom tabs (narrow) */}
        <nav className={cx('absolute inset-x-0 bottom-0 z-30 grid grid-cols-5 border-t border-slate-200 bg-white/95 px-2 pt-1.5 backdrop-blur @4xl:hidden', mobileFrame ? 'pb-6' : 'pb-2')}>
          {bottom.map((b) => {
            const active = nav.page === b.id
            return (
              <button key={b.id} data-tour={`tab-${b.id}`} onClick={() => actions.adminGo(b.id)} className={cx('flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold', active ? 'text-brand-600' : 'text-slate-400')}>
                <b.icon className={cx('size-5', active && 'stroke-[2.4]')} />
                {b.label}
              </button>
            )
          })}
          <button data-tour="tab-more" onClick={() => actions.setDrawer(true)} className={cx('flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[10px] font-semibold', !bottom.some((b) => b.id === nav.page) ? 'text-brand-600' : 'text-slate-400')}>
            <Menu className="size-5" />
            More
          </button>
        </nav>
      </div>

      {/* Drawer (narrow) */}
      {drawer && (
        <div className="absolute inset-0 z-40 @4xl:hidden">
          <div className="absolute inset-0 bg-slate-950/40" onClick={() => actions.setDrawer(false)} />
          <div className={cx('absolute inset-y-0 left-0 flex w-[82%] max-w-80 flex-col bg-white shadow-lift animate-[fade-up_.25s_ease-out_both]', mobileFrame && 'pt-11')}>
            <div className="flex items-center justify-between px-5 pt-5 pb-4">
              <Brand />
              <button onClick={() => actions.setDrawer(false)} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="size-5" />
              </button>
            </div>
            <div className="scroll-thin flex-1 overflow-y-auto px-3 pb-4">
              <NavList onPick={() => actions.setDrawer(false)} />
            </div>
            <button onClick={actions.adminLogout} className="m-3 flex items-center justify-center gap-2 rounded-xl bg-slate-100 py-2.5 text-sm font-semibold text-slate-600">
              <LogOut className="size-4" /> Sign out
            </button>
          </div>
        </div>
      )}
      <AdminSheets />
    </div>
  )
}
