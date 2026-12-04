import { useEffect, useState } from 'react'
import { ArrowLeft, CirclePlay, Download, Monitor, Smartphone } from 'lucide-react'
import { Launcher } from './Launcher'
import { DemoStage } from './demo/DemoStage'
import { AdminApp } from './admin/AdminApp'
import { StudentApp } from './student/StudentApp'
import { PhoneFrame } from './frames/Frames'
import { Toasts } from './ui/kit'
import { cx } from './lib/utils'

const routeOf = () => window.location.hash.replace(/^#\/?/, '') || ''

function useIsPhone() {
  const q = '(max-width: 640px)'
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const f = () => setM(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [])
  return m
}

export default function App() {
  const [route, setRoute] = useState(routeOf)
  const phone = useIsPhone()
  useEffect(() => {
    const f = () => setRoute(routeOf())
    window.addEventListener('hashchange', f)
    return () => window.removeEventListener('hashchange', f)
  }, [])
  const go = (r: string) => {
    window.location.hash = r ? r : ''
  }

  let view
  if (route === 'demo') view = <DemoStage onExit={(to) => go(to ?? '')} />
  else if (route === 'admin')
    view = (
      <div className="fixed inset-0 flex flex-col">
        <TopStrip go={go} current="admin" />
        <div className="min-h-0 flex-1"><AdminApp /></div>
      </div>
    )
  else if (route === 'admin-mobile' || route === 'student') {
    const app = route === 'student' ? <StudentApp framed={!phone} /> : <AdminApp mobileFrame={!phone} />
    view = phone ? (
      <div className="fixed inset-0 flex flex-col">
        <TopStrip go={go} current={route} compact />
        <div className="min-h-0 flex-1">{app}</div>
      </div>
    ) : (
      <div className="fixed inset-0 flex flex-col bg-slate-100">
        <TopStrip go={go} current={route} />
        <div className="bg-grid relative flex min-h-0 flex-1 items-center justify-center gap-12 p-6">
          <PhoneFrame>{app}</PhoneFrame>
          <div className="hidden max-w-xs lg:block">
            <p className="text-xs font-bold tracking-widest text-brand-600 uppercase">{route === 'student' ? 'Student app' : 'Admin on mobile'}</p>
            <h2 className="mt-2 text-3xl font-extrabold tracking-tight">{route === 'student' ? 'Practise anywhere. Exam-ready every day.' : 'Run the centre from your phone.'}</h2>
            <p className="mt-3 text-sm text-slate-600">{route === 'student' ? 'Students sign in with their roll number and see only their enrolled subjects. Open this page on a phone and “Add to Home Screen” to install it like an app.' : 'Same console, same data, built for one-handed use: bottom tabs, a slide-out menu and slide-up forms. Marks entry, attendance and fees work on the move.'}</p>
            <div className="mt-5 flex flex-col gap-2">
              <button onClick={() => go('demo')} className="flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-bold text-white shadow-lg shadow-brand-600/30"><CirclePlay className="size-4" /> Play guided demo</button>
              {route === 'student' && <p className="flex items-center gap-2 text-xs text-slate-500"><Download className="size-3.5" /> Installable PWA · works on Android & iPhone</p>}
            </div>
          </div>
        </div>
      </div>
    )
  } else view = <Launcher go={go} />

  return (
    <>
      {view}
      <Toasts />
    </>
  )
}

function TopStrip({ go, current, compact }: { go: (r: string) => void; current: string; compact?: boolean }) {
  const items = [
    { r: 'admin', label: 'Admin web', icon: Monitor },
    { r: 'admin-mobile', label: 'Admin mobile', icon: Smartphone },
    { r: 'student', label: 'Student app', icon: Smartphone },
  ]
  return (
    <div className={cx('z-50 flex shrink-0 items-center gap-2 bg-slate-950 px-3 text-white', compact ? 'h-9' : 'h-11')}>
      <button onClick={() => go('')} className="flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-slate-300 hover:bg-white/10 hover:text-white">
        <ArrowLeft className="size-3.5" /> {compact ? 'Demo' : 'Demo home'}
      </button>
      <div className="mx-auto flex gap-1">
        {items.map((it) => (
          <button key={it.r} onClick={() => go(it.r)} className={cx('flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition', current === it.r ? 'bg-white text-slate-900' : 'text-slate-400 hover:text-white')}>
            {!compact && <it.icon className="size-3.5" />}
            {it.label}
          </button>
        ))}
      </div>
      {!compact && (
        <button onClick={() => go('demo')} className="flex items-center gap-1.5 rounded-lg bg-brand-600 px-2.5 py-1 text-xs font-bold hover:bg-brand-500">
          <CirclePlay className="size-3.5" /> Guided demo
        </button>
      )}
    </div>
  )
}
