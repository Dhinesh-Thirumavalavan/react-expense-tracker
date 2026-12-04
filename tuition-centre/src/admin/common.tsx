import type { ReactNode } from 'react'

/** Shared page header for admin pages */
export function PageHeader({ title, sub, actions }: { title: string; sub?: string; actions?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-col gap-3 @2xl:flex-row @2xl:items-end @2xl:justify-between">
      <div>
        <h1 className="text-xl font-extrabold tracking-tight text-slate-900 @4xl:text-2xl">{title}</h1>
        {sub && <p className="mt-0.5 text-sm text-slate-500">{sub}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  )
}
