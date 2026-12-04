import { useEffect, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { cx } from '../lib/utils'

/** Inner size of an element (clientWidth/Height minus padding) */
function innerSize(el: HTMLElement) {
  const cs = getComputedStyle(el)
  return {
    w: el.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight),
    h: el.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom),
  }
}

function Clock() {
  const [t, setT] = useState(() => new Date())
  useEffect(() => {
    const i = window.setInterval(() => setT(new Date()), 15000)
    return () => window.clearInterval(i)
  }, [])
  return <>{t.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: false })}</>
}

/** iPhone-style frame (390×844 logical). Scales down to fit its parent's height. */
export function PhoneFrame({ children, className, dark }: { children: ReactNode; className?: string; dark?: boolean }) {
  const outer = useRef<HTMLDivElement>(null)
  const [scale, setScale] = useState(1)
  useLayoutEffect(() => {
    const el = outer.current?.parentElement
    if (!el) return
    const fit = () => {
      const { w, h } = innerSize(el)
      const s = Math.min(1, (h - 4) / 868, (w - 4) / 414)
      setScale(Math.max(0.4, s))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={outer} className={cx('shrink-0', className)} style={{ width: 414 * scale, height: 868 * scale }}>
      <div className="origin-top-left" style={{ width: 414, height: 868, transform: `scale(${scale})` }}>
        <div className="relative h-full w-full rounded-[56px] bg-slate-900 p-3 shadow-[0_40px_80px_-30px_rgba(15,23,42,.6),inset_0_0_0_2px_#334155]">
          <div className="relative h-full w-full overflow-hidden rounded-[44px] bg-white">
            <div className={cx('absolute inset-x-0 top-0 z-50 flex h-11 items-center justify-between px-8 text-[13px] font-semibold', dark ? 'text-white' : 'text-slate-900')}>
              <Clock />
              <span className="flex items-center gap-1">
                <svg width="17" height="11" viewBox="0 0 17 11" fill="currentColor"><rect x="0" y="7" width="3" height="4" rx="1" /><rect x="4.5" y="5" width="3" height="6" rx="1" /><rect x="9" y="2.5" width="3" height="8.5" rx="1" /><rect x="13.5" y="0" width="3" height="11" rx="1" /></svg>
                <svg width="24" height="11" viewBox="0 0 24 11" fill="none"><rect x=".5" y=".5" width="20" height="10" rx="3" stroke="currentColor" opacity=".4" /><rect x="2" y="2" width="15" height="7" rx="1.6" fill="currentColor" /><rect x="21.5" y="3.5" width="1.5" height="4" rx=".75" fill="currentColor" opacity=".4" /></svg>
              </span>
            </div>
            <div className="absolute top-2.5 left-1/2 z-50 h-[30px] w-[110px] -translate-x-1/2 rounded-full bg-slate-950" />
            <div className="h-full w-full">{children}</div>
            <div className="pointer-events-none absolute bottom-2 left-1/2 z-50 h-1 w-32 -translate-x-1/2 rounded-full bg-slate-900/80" />
          </div>
        </div>
      </div>
    </div>
  )
}

/** Desktop browser window that renders a fixed 1280×800 page scaled to fit its parent. */
export function BrowserFrame({ children, url, className }: { children: ReactNode; url: string; className?: string }) {
  const outer = useRef<HTMLDivElement>(null)
  const W = 1280
  const H = 800
  const [scale, setScale] = useState(0.7)
  useLayoutEffect(() => {
    const el = outer.current?.parentElement
    if (!el) return
    const fit = () => {
      const { w, h } = innerSize(el)
      setScale(Math.min(1, (w - 4) / W, (h - 4) / (H + 40)))
    }
    fit()
    const ro = new ResizeObserver(fit)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])
  return (
    <div ref={outer} className={cx('shrink-0', className)} style={{ width: W * scale, height: (H + 40) * scale }}>
      <div className="origin-top-left overflow-hidden rounded-2xl bg-white shadow-[0_40px_80px_-30px_rgba(15,23,42,.5)] ring-1 ring-slate-900/10" style={{ width: W, height: H + 40, transform: `scale(${scale})` }}>
        <div className="flex h-10 items-center gap-3 border-b border-slate-200 bg-slate-100 px-4">
          <div className="flex gap-1.5">
            <span className="size-3 rounded-full bg-[#ff5f57]" />
            <span className="size-3 rounded-full bg-[#febc2e]" />
            <span className="size-3 rounded-full bg-[#28c840]" />
          </div>
          <div className="mx-auto flex h-6 w-[420px] items-center justify-center gap-1.5 rounded-md bg-white text-xs text-slate-500 ring-1 ring-slate-200">
            <Lock className="size-3" />
            {url}
          </div>
          <div className="w-12" />
        </div>
        <div style={{ height: H }}>{children}</div>
      </div>
    </div>
  )
}
