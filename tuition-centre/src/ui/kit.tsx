import { createContext, useContext, useEffect, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { createPortal } from 'react-dom'
import { CircleCheck, Info, X } from 'lucide-react'
import { cx, colorFor, initials } from '../lib/utils'
import { useApp } from '../lib/store'

/* ---------------- Buttons ---------------- */
type BtnVariant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'soft' | 'dark'
const btnStyles: Record<BtnVariant, string> = {
  primary: 'bg-brand-600 text-white shadow-sm shadow-brand-600/30 hover:bg-brand-700 active:bg-brand-800',
  secondary: 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50 hover:ring-slate-300',
  ghost: 'text-slate-600 hover:bg-slate-100',
  danger: 'bg-rose-50 text-rose-600 hover:bg-rose-100',
  soft: 'bg-brand-50 text-brand-700 hover:bg-brand-100',
  dark: 'bg-slate-900 text-white hover:bg-slate-800',
}
export function Button({
  variant = 'primary',
  size = 'md',
  icon,
  className,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: 'sm' | 'md' | 'lg'; icon?: ReactNode }) {
  return (
    <button
      {...rest}
      className={cx(
        'inline-flex items-center justify-center gap-2 rounded-xl font-semibold transition-all duration-150 select-none disabled:opacity-50 active:scale-[0.98]',
        size === 'sm' && 'h-8 px-3 text-xs',
        size === 'md' && 'h-10 px-4 text-sm',
        size === 'lg' && 'h-12 px-5 text-[15px]',
        btnStyles[variant],
        className,
      )}
    >
      {icon}
      {children}
    </button>
  )
}

export function IconButton({ className, children, ...rest }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button {...rest} className={cx('grid size-9 place-items-center rounded-xl text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 active:scale-95', className)}>
      {children}
    </button>
  )
}

/* ---------------- Surfaces ---------------- */
export function Card({ className, children, ...rest }: { className?: string; children: ReactNode } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={cx('rounded-2xl border border-slate-200/70 bg-white shadow-soft', className)}>
      {children}
    </div>
  )
}

export function SectionTitle({ title, action, sub }: { title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-end justify-between gap-3">
      <div>
        <h3 className="text-[15px] font-bold text-slate-900">{title}</h3>
        {sub && <p className="text-xs text-slate-500">{sub}</p>}
      </div>
      {action}
    </div>
  )
}

type Tone = 'slate' | 'brand' | 'green' | 'amber' | 'rose' | 'sky' | 'violet'
const toneStyles: Record<Tone, string> = {
  slate: 'bg-slate-100 text-slate-600',
  brand: 'bg-brand-50 text-brand-700',
  green: 'bg-emerald-50 text-emerald-700',
  amber: 'bg-amber-50 text-amber-700',
  rose: 'bg-rose-50 text-rose-700',
  sky: 'bg-sky-50 text-sky-700',
  violet: 'bg-violet-50 text-violet-700',
}
export function Badge({ tone = 'slate', children, className, icon }: { tone?: Tone; children: ReactNode; className?: string; icon?: ReactNode }) {
  return (
    <span className={cx('inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap', toneStyles[tone], className)}>
      {icon}
      {children}
    </span>
  )
}

export function SubjectPill({ name, color, className }: { name: string; color: string; className?: string }) {
  return (
    <span className={cx('inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold', className)} style={{ background: color + '18', color }}>
      <span className="size-1.5 rounded-full" style={{ background: color }} />
      {name}
    </span>
  )
}

export function Avatar({ name, size = 36, className }: { name: string; size?: number; className?: string }) {
  const c = colorFor(name)
  return (
    <span
      className={cx('inline-grid shrink-0 place-items-center rounded-full font-bold', className)}
      style={{ width: size, height: size, fontSize: size * 0.36, background: c + '1f', color: c }}
    >
      {initials(name)}
    </span>
  )
}

/* ---------------- Form controls ---------------- */
const fieldBase =
  'w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-400 focus:ring-4 focus:ring-brand-100'
export const Input = ({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) => <input {...p} className={cx(fieldBase, 'h-10', className)} />
export const Textarea = ({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) => <textarea {...p} className={cx(fieldBase, 'min-h-24 py-2.5', className)} />
export const Select = ({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) => (
  <select {...p} className={cx(fieldBase, 'h-10 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A//www.w3.org/2000/svg%27%20width%3D%2716%27%20height%3D%2716%27%20fill%3D%27none%27%20stroke%3D%27%2394a3b8%27%20stroke-width%3D%272%27%3E%3Cpath%20d%3D%27m4%206%204%204%204-4%27/%3E%3C/svg%3E")] bg-[position:right_10px_center] bg-no-repeat pr-8', className)}>
    {children}
  </select>
)
export function Field({ label, hint, children, className }: { label: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      <span className="mb-1.5 block text-xs font-semibold text-slate-600">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-[11px] text-slate-400">{hint}</span>}
    </label>
  )
}

export function Segmented<T extends string>({ value, onChange, options, className, size = 'md' }: { value: T; onChange: (v: T) => void; options: { value: T; label: ReactNode }[]; className?: string; size?: 'sm' | 'md' }) {
  return (
    <div className={cx('inline-flex rounded-xl bg-slate-100 p-1', className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cx(
            'flex-1 rounded-lg font-semibold whitespace-nowrap transition-all',
            size === 'md' ? 'px-3 py-1.5 text-xs' : 'px-2.5 py-1 text-[11px]',
            value === o.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500 hover:text-slate-700',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

export function Chip({ active, onClick, children, className, ...rest }: { active?: boolean; onClick?: () => void; children: ReactNode; className?: string } & Omit<React.HTMLAttributes<HTMLButtonElement>, 'onClick'>) {
  return (
    <button
      type="button"
      {...rest}
      onClick={onClick}
      className={cx(
        'inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-semibold whitespace-nowrap transition',
        active ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:ring-slate-300',
        className,
      )}
    >
      {children}
    </button>
  )
}

export function Toggle({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label?: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} className={cx('relative h-6 w-11 shrink-0 rounded-full transition-colors', on ? 'bg-emerald-500' : 'bg-slate-300')}>
      <span className={cx('absolute top-0.5 left-0.5 size-5 rounded-full bg-white shadow transition-transform', on && 'translate-x-5')} />
    </button>
  )
}

export function Checkbox({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 text-sm text-slate-700">
      <span className={cx('grid size-5 place-items-center rounded-md border transition', checked ? 'border-brand-600 bg-brand-600 text-white' : 'border-slate-300 bg-white')}>
        {checked && (
          <svg viewBox="0 0 16 16" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={2.5}>
            <path d="m3.5 8.5 3 3 6-7" />
          </svg>
        )}
      </span>
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      {label}
    </label>
  )
}

export function Empty({ icon, title, sub, action }: { icon: ReactNode; title: string; sub?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
      <div className="mb-3 grid size-12 place-items-center rounded-2xl bg-slate-100 text-slate-400">{icon}</div>
      <p className="font-semibold text-slate-800">{title}</p>
      {sub && <p className="mt-1 max-w-xs text-sm text-slate-500">{sub}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  )
}

/* ---------------- Progress ---------------- */
export function Ring({ value, size = 56, stroke = 6, color = '#6366f1', track = '#eef2ff', children }: { value: number; size?: number; stroke?: number; color?: string; track?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2
  const c = 2 * Math.PI * r
  return (
    <div className="relative inline-grid place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - Math.min(100, Math.max(0, value)) / 100)} style={{ transition: 'stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)' }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  )
}

export function Bar({ value, color = '#6366f1', className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cx('h-1.5 w-full overflow-hidden rounded-full bg-slate-100', className)}>
      <div className="h-full rounded-full transition-all duration-700" style={{ width: `${Math.min(100, Math.max(0, value))}%`, background: color }} />
    </div>
  )
}

/* ---------------- Portal-based sheet (stays inside its device frame) ---------------- */
export const PortalCtx = createContext<HTMLElement | null>(null)

export function Sheet({ open, onClose, title, sub, children, footer, wide }: { open: boolean; onClose: () => void; title: string; sub?: string; children: ReactNode; footer?: ReactNode; wide?: boolean }) {
  const host = useContext(PortalCtx)
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [open, onClose])
  if (!open || !host) return null
  return createPortal(
    <div className="absolute inset-0 z-40 flex items-end justify-center @3xl:items-stretch @3xl:justify-end">
      <div className="absolute inset-0 bg-slate-950/45 animate-[fade-up_.2s_ease-out_both]" onClick={onClose} />
      <div
        className={cx(
          'relative flex max-h-[92%] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-lift animate-sheet @3xl:max-h-none @3xl:rounded-none @3xl:rounded-l-3xl',
          wide ? '@3xl:w-[620px]' : '@3xl:w-[460px]',
        )}
      >
        <div className="mx-auto mt-2 h-1 w-10 rounded-full bg-slate-200 @3xl:hidden" />
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 pt-3 pb-4 @3xl:pt-5">
          <div>
            <h2 className="text-lg font-bold text-slate-900">{title}</h2>
            {sub && <p className="text-xs text-slate-500">{sub}</p>}
          </div>
          <IconButton onClick={onClose} aria-label="Close">
            <X className="size-5" />
          </IconButton>
        </div>
        <div className="scroll-thin flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && <div className="flex gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3">{footer}</div>}
      </div>
    </div>,
    host,
  )
}

export function Toasts() {
  const toasts = useApp((s) => s.toasts)
  return (
    <div className="pointer-events-none fixed inset-x-0 top-14 z-[100] flex flex-col items-center gap-2">
      {toasts.map((t) => (
        <div key={t.id} className="flex items-center gap-2 rounded-2xl bg-slate-900/95 px-4 py-2.5 text-sm font-medium text-white shadow-lift animate-pop">
          {t.tone === 'ok' ? <CircleCheck className="size-4 text-emerald-400" /> : <Info className="size-4 text-sky-300" />}
          {t.text}
        </div>
      ))}
    </div>
  )
}

export function Stat({ label, value, sub, icon, tone = '#6366f1', ...rest }: { label: string; value: ReactNode; sub?: ReactNode; icon: ReactNode; tone?: string } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <Card className="p-4" {...rest}>
      <div className="flex items-start justify-between">
        <p className="text-xs font-semibold text-slate-500">{label}</p>
        <span className="grid size-8 place-items-center rounded-xl" style={{ background: tone + '18', color: tone }}>
          {icon}
        </span>
      </div>
      <p className="mt-2 text-2xl font-extrabold tracking-tight text-slate-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
    </Card>
  )
}
