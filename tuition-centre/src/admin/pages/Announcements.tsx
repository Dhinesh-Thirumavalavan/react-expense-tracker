import { Megaphone, Pin, Plus, Trash } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { subjectOf } from '../../lib/selectors'
import { cx, fmtRelative } from '../../lib/utils'
import { Badge, Button, Card, SubjectPill } from '../../ui/kit'
import { PageHeader } from '../common'

export function Announcements() {
  const db = useDB()
  const fresh = useApp((s) => s.fresh)
  const list = [...db.announcements].sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.at.localeCompare(a.at))
  return (
    <div>
      <PageHeader title="Announcements" sub="Shown on every student's home screen" actions={<Button icon={<Plus className="size-4" />} onClick={() => actions.openSheet({ kind: 'announcement' })}>New announcement</Button>} />
      <div className="grid gap-3 @3xl:grid-cols-2">
        {list.map((a) => {
          const s = a.audience !== 'all' ? subjectOf(db, a.audience) : null
          return (
            <Card key={a.id} className={cx('p-4', a.pinned && 'ring-2 ring-amber-200', fresh.includes(a.id) && 'fresh')}>
              <div className="flex items-start gap-3">
                <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600"><Megaphone className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {a.pinned && <Badge tone="amber" icon={<Pin className="size-3" />}>Pinned</Badge>}
                    {s ? <SubjectPill name={s.name} color={s.color} /> : <Badge tone="brand">All students</Badge>}
                  </div>
                  <p className="mt-1.5 font-bold">{a.title}</p>
                  <p className="mt-1 text-sm text-slate-600">{a.body}</p>
                  <p className="mt-2 text-[11px] text-slate-400">{a.by} · {fmtRelative(a.at)}</p>
                </div>
                <div className="flex flex-col gap-1">
                  <button onClick={() => actions.togglePin(a.id)} className={cx('rounded-lg p-1.5 hover:bg-amber-50', a.pinned ? 'text-amber-500' : 'text-slate-400')} title="Pin"><Pin className="size-4" /></button>
                  <button onClick={() => actions.deleteAnnouncement(a.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash className="size-4" /></button>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
