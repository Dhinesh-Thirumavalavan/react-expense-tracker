import { useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, ArrowRight, Check, GraduationCap, Monitor, MousePointerClick, Pause, Play, RotateCcw, Smartphone, X } from 'lucide-react'
import { actions, useApp } from '../lib/store'
import { cx } from '../lib/utils'
import { AdminApp } from '../admin/AdminApp'
import { StudentApp } from '../student/StudentApp'
import { BrowserFrame, PhoneFrame } from '../frames/Frames'
import { CHAPTERS, STEPS, resetDemoFlags } from './steps'

function useMedia(q: string) {
  const [m, setM] = useState(() => window.matchMedia(q).matches)
  useEffect(() => {
    const mq = window.matchMedia(q)
    const f = () => setM(mq.matches)
    mq.addEventListener('change', f)
    return () => mq.removeEventListener('change', f)
  }, [q])
  return m
}

/** Pulsing ring that follows a [data-tour] element, wherever it is rendered. */
function Spotlight({ target }: { target?: string }) {
  const [rect, setRect] = useState<DOMRect | null>(null)
  const last = useRef('')
  useEffect(() => {
    if (!target) {
      setRect(null)
      return
    }
    let raf = 0
    let scrolled = false
    const started = performance.now()
    const tick = () => {
      const el = document.querySelector(`[data-tour="${target}"]`) as HTMLElement | null
      if (el) {
        // scroll into view inside the app's own scroller (never the page)
        if (!scrolled && performance.now() - started > 250) {
          scrolled = true
          const sc = el.closest('[data-scroll]') as HTMLElement | null
          if (sc) {
            const er = el.getBoundingClientRect()
            const sr = sc.getBoundingClientRect()
            if (er.top < sr.top + 40 || er.bottom > sr.bottom - 90) {
              const scale = sr.height / sc.clientHeight || 1
              sc.scrollTo({ top: sc.scrollTop + (er.top - sr.top - sr.height / 2 + er.height / 2) / scale, behavior: 'smooth' })
            }
          }
        }
        const r = el.getBoundingClientRect()
        const key = `${Math.round(r.x)},${Math.round(r.y)},${Math.round(r.width)},${Math.round(r.height)}`
        if (key !== last.current) {
          last.current = key
          setRect(r.width && r.height ? r : null)
        }
      } else if (last.current) {
        last.current = ''
        setRect(null)
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target])
  if (!rect) return null
  const pad = 6
  return (
    <div className="pointer-events-none fixed inset-0 z-[60]">
      <div className="tour-ring absolute rounded-2xl transition-all duration-300 ease-out" style={{ left: rect.left - pad, top: rect.top - pad, width: rect.width + pad * 2, height: rect.height + pad * 2 }} />
      <div className="absolute" style={{ left: rect.left + rect.width / 2, top: rect.top + rect.height / 2 }}>
        <span className="tap-ripple absolute -top-4 -left-4 size-8 rounded-full bg-amber-300/70" />
      </div>
    </div>
  )
}

export function DemoStage({ onExit }: { onExit: (to?: string) => void }) {
  const wide = useMedia('(min-width: 1024px)')
  const [i, setI] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)
  useApp((s) => s) // re-render on any change so done() is fresh
  const step = STEPS[i]
  const isDone = step.done?.() ?? false
  const last = i === STEPS.length - 1

  // fresh data on start
  useEffect(() => {
    actions.reset()
    resetDemoFlags()
    STEPS[0].enter?.()
  }, [])

  const goTo = useCallback((n: number) => {
    const k = Math.max(0, Math.min(STEPS.length - 1, n))
    setI(k)
    window.setTimeout(() => STEPS[k].enter?.(), 0)
  }, [])

  const next = useCallback(() => {
    if (busy) return
    if (step.waits && !step.done?.()) return
    if (step.act && !step.done?.()) {
      setBusy(true)
      step.act()
      window.setTimeout(() => {
        setBusy(false)
        goTo(i + 1)
      }, 900)
      return
    }
    goTo(i + 1)
  }, [busy, step, i, goTo])

  // user performed the step themselves → advance
  const wasDone = useRef(isDone)
  useEffect(() => {
    wasDone.current = step.done?.() ?? false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [i])
  useEffect(() => {
    if (!busy && step.done && isDone && !wasDone.current) {
      wasDone.current = true
      const t = window.setTimeout(() => goTo(i + 1), step.waits ? 600 : 1000)
      return () => window.clearTimeout(t)
    }
  }, [isDone, busy, step, i, goTo])

  // autoplay
  useEffect(() => {
    if (!playing || last || step.waits || busy) return
    const t = window.setTimeout(next, step.dwell ?? (step.act ? 3200 : 4500))
    return () => window.clearTimeout(t)
  }, [playing, i, last, step, busy, next])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).closest('input,textarea,select')) return
      if (e.key === 'ArrowRight') next()
      if (e.key === 'ArrowLeft') goTo(i - 1)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [next, goTo, i])

  const target = step.target?.()
  const nextLabel = last ? 'Finish' : step.waits && !isDone ? 'Working…' : step.act && !isDone ? step.actLabel ?? 'Do it' : 'Next'

  const device =
    step.device === 'admin' ? (
      wide ? (
        <BrowserFrame url="admin.vetri-tuition.app">
          <AdminApp />
        </BrowserFrame>
      ) : (
        <PhoneFrame>
          <AdminApp mobileFrame />
        </PhoneFrame>
      )
    ) : (
      <PhoneFrame>
        <StudentApp framed />
      </PhoneFrame>
    )

  const controls = (
    <div className="flex items-center gap-2">
      <button onClick={() => goTo(i - 1)} disabled={i === 0} className="grid size-11 place-items-center rounded-2xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 disabled:opacity-40" title="Back (←)">
        <ArrowLeft className="size-5" />
      </button>
      <button onClick={() => setPlaying((p) => !p)} className={cx('grid size-11 place-items-center rounded-2xl transition', playing ? 'bg-amber-100 text-amber-700' : 'bg-slate-100 text-slate-700 hover:bg-slate-200')} title={playing ? 'Pause autoplay' : 'Autoplay'}>
        {playing ? <Pause className="size-5" /> : <Play className="size-5" />}
      </button>
      {last ? (
        <button onClick={() => onExit('student')} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-600 text-sm font-bold text-white shadow-lg shadow-brand-600/30">
          Explore freely <ArrowRight className="size-4" />
        </button>
      ) : (
        <button data-demo-next onClick={next} disabled={busy || (step.waits && !isDone)} className="flex h-11 flex-1 items-center justify-center gap-2 rounded-2xl bg-brand-600 text-sm font-bold text-white shadow-lg shadow-brand-600/30 transition hover:bg-brand-700 disabled:opacity-60">
          {nextLabel} <ArrowRight className="size-4" />
        </button>
      )}
    </div>
  )

  const progress = ((i + 1) / STEPS.length) * 100

  return (
    <div className="fixed inset-0 flex bg-slate-100">
      {/* Coach panel (desktop) */}
      {wide && (
        <aside className="relative z-[70] flex w-[380px] shrink-0 flex-col border-r border-slate-200 bg-white">
          <div className="flex items-center justify-between px-6 pt-5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-9 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-white"><GraduationCap className="size-5" /></span>
              <div className="leading-tight">
                <p className="text-sm font-extrabold">Guided demo</p>
                <p className="text-[11px] text-slate-500">Step {i + 1} of {STEPS.length}</p>
              </div>
            </div>
            <button onClick={() => onExit()} className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700" title="Exit demo"><X className="size-5" /></button>
          </div>
          <div className="mx-6 mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-brand-500 to-violet-500 transition-all duration-500" style={{ width: `${progress}%` }} />
          </div>

          <div className="scroll-thin flex-1 overflow-y-auto px-6 py-5">
            <div className="space-y-1">
              {CHAPTERS.map((c, ci) => {
                const first = STEPS.findIndex((s) => s.chapter === ci)
                const state = step.chapter > ci ? 'done' : step.chapter === ci ? 'active' : 'todo'
                return (
                  <div key={ci}>
                    <button onClick={() => goTo(first)} className={cx('flex w-full items-center gap-3 rounded-2xl px-3 py-2.5 text-left transition', state === 'active' ? 'bg-brand-50' : 'hover:bg-slate-50')}>
                      <span className={cx('grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold', state === 'done' ? 'bg-emerald-500 text-white' : state === 'active' ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-400')}>
                        {state === 'done' ? <Check className="size-4" /> : ci + 1}
                      </span>
                      <div className="min-w-0">
                        <p className={cx('text-sm font-bold', state === 'todo' && 'text-slate-400')}>{c.title}</p>
                        <p className="truncate text-[11px] text-slate-400">{c.sub}</p>
                      </div>
                      {STEPS.filter((s) => s.chapter === ci)[0].device === 'admin' ? <Monitor className="ml-auto size-4 shrink-0 text-slate-300" /> : <Smartphone className="ml-auto size-4 shrink-0 text-slate-300" />}
                    </button>
                    {state === 'active' && (
                      <div key={i} className="mt-2 mb-3 animate-fade-up rounded-2xl border border-brand-100 bg-white p-4 shadow-md shadow-brand-100">
                        <p className="text-[11px] font-bold tracking-wide text-brand-600 uppercase">{step.device === 'admin' ? 'Admin web' : 'Student app'}</p>
                        <p className="mt-1 text-lg leading-snug font-extrabold">{step.title}</p>
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{step.body}</p>
                        {target && !isDone && step.act && (
                          <p className="mt-3 flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-[11px] font-semibold text-amber-800"><MousePointerClick className="size-4" /> Click the highlighted element yourself, or press “{nextLabel}”.</p>
                        )}
                      </div>
                    )}
                  </div>
                )
              })}
            </div>
          </div>
          <div className="space-y-3 border-t border-slate-100 p-5">
            {controls}
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>← → keys work too</span>
              <button onClick={() => { actions.reset(); resetDemoFlags(); setPlaying(false); goTo(0) }} className="flex items-center gap-1 font-semibold hover:text-slate-700"><RotateCcw className="size-3" /> Restart</button>
            </div>
          </div>
        </aside>
      )}

      {/* Stage */}
      <main className="relative flex min-w-0 flex-1 flex-col">
        <div className="bg-grid absolute inset-0 opacity-70" />
        <div className="relative z-10 flex items-center justify-center gap-2 pt-4">
          {(['admin', 'student'] as const).map((d) => (
            <span key={d} className={cx('flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-bold transition', step.device === d ? 'bg-slate-900 text-white shadow-lg' : 'bg-white/70 text-slate-400')}>
              {d === 'admin' ? <Monitor className="size-3.5" /> : <Smartphone className="size-3.5" />}
              {d === 'admin' ? (wide ? 'Admin · web' : 'Admin · mobile') : 'Student · mobile app'}
            </span>
          ))}
          {!wide && (
            <button onClick={() => onExit()} className="absolute right-3 rounded-full bg-white/80 p-1.5 text-slate-500"><X className="size-4" /></button>
          )}
        </div>
        <div key={step.device} className={cx('relative flex min-h-0 flex-1 animate-pop items-center justify-center', wide ? 'p-6' : 'px-2 pt-2 pb-[236px]')}>
          {device}
        </div>

        {/* Coach card (mobile) */}
        {!wide && (
          <div className="absolute inset-x-2 bottom-2 z-[70] rounded-3xl bg-white p-4 shadow-[0_-10px_40px_-10px_rgba(15,23,42,.35)]">
            <div className="mb-2 flex items-center gap-2">
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} /></div>
              <span className="text-[10px] font-bold text-slate-400">{i + 1}/{STEPS.length}</span>
            </div>
            <p className="text-[10px] font-bold tracking-wide text-brand-600 uppercase">{CHAPTERS[step.chapter].title}</p>
            <p key={i} className="animate-fade-up font-extrabold">{step.title}</p>
            <p className="mt-0.5 line-clamp-2 text-xs text-slate-600">{step.body}</p>
            <div className="mt-3">{controls}</div>
          </div>
        )}
      </main>
      <Spotlight target={isDone && !step.waits ? undefined : target} />
    </div>
  )
}
