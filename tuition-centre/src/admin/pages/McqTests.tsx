import { useState } from 'react'
import { Clock, ListChecks, Pencil, Plus, Users } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { chapterOf, subjectOf, testStats } from '../../lib/selectors'
import { cx, fmtDate } from '../../lib/utils'
import { Badge, Button, Card, Chip, Segmented, SubjectPill, Toggle } from '../../ui/kit'
import { PageHeader } from '../common'

export function McqTests() {
  const db = useDB()
  const fresh = useApp((s) => s.fresh)
  const [tab, setTab] = useState<'tests' | 'bank'>('tests')
  const [sub, setSub] = useState('all')

  return (
    <div>
      <PageHeader
        title="MCQ tests"
        sub="1-mark practice tests · answered in the app and evaluated automatically"
        actions={
          <>
            <Segmented value={tab} onChange={setTab} options={[{ value: 'tests', label: 'Tests' }, { value: 'bank', label: `MCQ bank (${db.mcqs.length})` }]} />
            <Button icon={<Plus className="size-4" />} onClick={() => actions.openSheet(tab === 'tests' ? { kind: 'test' } : { kind: 'mcq' })}>
              {tab === 'tests' ? 'Create test' : 'Add MCQ'}
            </Button>
          </>
        }
      />

      {tab === 'tests' ? (
        <div className="grid gap-3 @3xl:grid-cols-2">
          {db.tests.map((t) => {
            const s = subjectOf(db, t.subjectId)
            const st = testStats(db, t.id)
            return (
              <Card key={t.id} data-tour={`test-${t.id}`} className={cx('p-4', fresh.includes(t.id) && 'fresh')}>
                <div className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl" style={{ background: s.color + '15', color: s.color }}>
                    <ListChecks className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-bold text-slate-900">{t.title}</p>
                    <div className="mt-1 flex flex-wrap items-center gap-1.5">
                      <SubjectPill name={s.name} color={s.color} />
                      <span className="text-[11px] text-slate-500">Created {fmtDate(t.createdAt)}</span>
                    </div>
                  </div>
                  <div className="flex flex-col items-end gap-1" data-tour={`test-publish-${t.id}`}>
                    <Toggle on={t.published} onChange={(v) => actions.setPublished(t.id, v)} label="Published" />
                    <span className={cx('text-[10px] font-bold', t.published ? 'text-emerald-600' : 'text-slate-400')}>{t.published ? 'LIVE' : 'DRAFT'}</span>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-center">
                  <div>
                    <p className="text-sm font-extrabold">{t.mcqIds.length}</p>
                    <p className="text-[10px] font-medium text-slate-500">Questions</p>
                  </div>
                  <div>
                    <p className="flex items-center justify-center gap-1 text-sm font-extrabold"><Clock className="size-3.5 text-slate-400" />{t.durationMin}m</p>
                    <p className="text-[10px] font-medium text-slate-500">Duration</p>
                  </div>
                  <div>
                    <p className="flex items-center justify-center gap-1 text-sm font-extrabold"><Users className="size-3.5 text-slate-400" />{st.attempts}</p>
                    <p className="text-[10px] font-medium text-slate-500">{st.attempts ? `Avg ${st.avgPct}%` : 'Attempts'}</p>
                  </div>
                </div>
                <div className="mt-3 flex justify-end">
                  <button onClick={() => actions.openSheet({ kind: 'test', id: t.id })} className="flex items-center gap-1 text-xs font-semibold text-slate-500 hover:text-brand-600">
                    <Pencil className="size-3.5" /> Edit questions
                  </button>
                </div>
              </Card>
            )
          })}
        </div>
      ) : (
        <>
          <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 @3xl:mx-0 @3xl:px-0">
            <Chip active={sub === 'all'} onClick={() => setSub('all')}>All</Chip>
            {db.subjects.map((s) => (
              <Chip key={s.id} active={sub === s.id} onClick={() => setSub(s.id)}>{s.name}</Chip>
            ))}
          </div>
          <div className="space-y-2.5">
            {db.mcqs.filter((m) => sub === 'all' || m.subjectId === sub).map((m, i) => {
              const s = subjectOf(db, m.subjectId)
              return (
                <Card key={m.id} className={cx('p-4', fresh.includes(m.id) && 'fresh')}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm font-semibold"><span className="mr-1 text-slate-400">{i + 1}.</span>{m.text}</p>
                    <button onClick={() => actions.openSheet({ kind: 'mcq', id: m.id })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><Pencil className="size-4" /></button>
                  </div>
                  <div className="mt-2.5 grid gap-1.5 @2xl:grid-cols-2">
                    {m.options.map((o, k) => (
                      <div key={k} className={cx('flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs', k === m.answer ? 'bg-emerald-50 font-semibold text-emerald-700 ring-1 ring-emerald-200' : 'bg-slate-50 text-slate-600')}>
                        <span className="font-bold">{'ABCD'[k]}.</span> {o}
                      </div>
                    ))}
                  </div>
                  <div className="mt-2 flex items-center gap-1.5">
                    <SubjectPill name={s.short} color={s.color} />
                    <span className="text-[11px] text-slate-500">{chapterOf(db, m.chapterId)?.name}</span>
                    <Badge tone="slate" className="ml-auto">{db.tests.filter((t) => t.mcqIds.includes(m.id)).length} tests</Badge>
                  </div>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
