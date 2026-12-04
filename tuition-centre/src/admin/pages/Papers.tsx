import { useState } from 'react'
import { Download, Eye, FileText, Trash, Upload } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { subjectOf } from '../../lib/selectors'
import { cx } from '../../lib/utils'
import { Badge, Button, Card, Chip, Sheet } from '../../ui/kit'
import { PageHeader } from '../common'
import type { Paper } from '../../lib/types'

export function Papers() {
  const db = useDB()
  const fresh = useApp((s) => s.fresh)
  const [sub, setSub] = useState('all')
  const [view, setView] = useState<Paper | null>(null)
  const years = [...new Set(db.papers.map((p) => p.year))].sort((a, b) => b - a)

  return (
    <div>
      <PageHeader title="Previous public exam papers" sub="PDF archive students can browse year-wise" actions={<Button icon={<Upload className="size-4" />} onClick={() => actions.openSheet({ kind: 'paper' })}>Upload PDF</Button>} />
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 @3xl:mx-0 @3xl:px-0">
        <Chip active={sub === 'all'} onClick={() => setSub('all')}>All subjects</Chip>
        {db.subjects.map((s) => (
          <Chip key={s.id} active={sub === s.id} onClick={() => setSub(s.id)}>{s.name}</Chip>
        ))}
      </div>
      <div className="space-y-7">
        {years.map((y) => {
          const ps = db.papers.filter((p) => p.year === y && (sub === 'all' || p.subjectId === sub))
          if (!ps.length) return null
          return (
            <section key={y}>
              <div className="mb-3 flex items-center gap-3">
                <h3 className="text-lg font-extrabold">{y}</h3>
                <Badge tone="slate">{ps.length} papers</Badge>
                <div className="h-px flex-1 bg-slate-200" />
              </div>
              <div className="grid gap-3 @2xl:grid-cols-2 @5xl:grid-cols-3">
                {ps.map((p) => {
                  const s = subjectOf(db, p.subjectId)
                  return (
                    <Card key={p.id} className={cx('flex items-center gap-3 p-3.5', fresh.includes(p.id) && 'fresh')}>
                      <span className="relative grid h-14 w-11 shrink-0 place-items-center rounded-lg bg-rose-50 text-rose-500 ring-1 ring-rose-100">
                        <FileText className="size-5" />
                        <span className="absolute bottom-1 text-[8px] font-extrabold">PDF</span>
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold" style={{ color: s.color }}>{s.name}</p>
                        <p className="text-xs text-slate-600">{p.session} {p.year}</p>
                        <p className="text-[11px] text-slate-400">{(p.sizeKb / 1024).toFixed(1)} MB</p>
                      </div>
                      <div className="flex gap-1">
                        <button onClick={() => setView(p)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-100" title="Preview"><Eye className="size-4" /></button>
                        <button onClick={() => actions.deletePaper(p.id)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Remove"><Trash className="size-4" /></button>
                      </div>
                    </Card>
                  )
                })}
              </div>
            </section>
          )
        })}
      </div>
      <PaperPreview paper={view} onClose={() => setView(null)} />
    </div>
  )
}

export function PaperPreview({ paper, onClose }: { paper: Paper | null; onClose: () => void }) {
  const db = useDB()
  if (!paper) return null
  const s = subjectOf(db, paper.subjectId)
  return (
    <Sheet open onClose={onClose} title={`${s.name} · ${paper.session} ${paper.year}`} sub={paper.fileName} wide footer={<Button className="flex-1" variant="secondary" icon={<Download className="size-4" />} onClick={onClose}>Download PDF</Button>}>
      <div className="rounded-2xl bg-slate-100 p-4">
        <div className="mx-auto aspect-[1/1.41] max-w-sm rounded-md bg-white p-6 shadow-md">
          <div className="mx-auto mb-4 h-3 w-2/3 rounded bg-slate-200" />
          <div className="mx-auto mb-6 h-2 w-1/2 rounded bg-slate-100" />
          {Array.from({ length: 14 }).map((_, i) => (
            <div key={i} className="mb-2.5 flex gap-2">
              <div className="h-2 w-4 rounded bg-slate-200" />
              <div className="h-2 rounded bg-slate-100" style={{ width: `${55 + ((i * 37) % 40)}%` }} />
            </div>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-slate-500">PDF preview placeholder · in production the file streams from Supabase Storage</p>
      </div>
    </Sheet>
  )
}
