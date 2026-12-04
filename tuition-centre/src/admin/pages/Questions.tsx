import { useMemo, useState } from 'react'
import { Library, Pencil, Plus, Repeat, Search, Star, Trash } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { chapterOf, subjectOf } from '../../lib/selectors'
import { cx } from '../../lib/utils'
import { Badge, Button, Card, Chip, Empty, Input, Select, SubjectPill } from '../../ui/kit'
import { PageHeader } from '../common'

export function Questions() {
  const db = useDB()
  const fresh = useApp((s) => s.fresh)
  const [sub, setSub] = useState('all')
  const [ch, setCh] = useState('all')
  const [marks, setMarks] = useState<number | 0>(0)
  const [tag, setTag] = useState<'all' | 'imp' | 'rep'>('all')
  const [q, setQ] = useState('')

  const list = useMemo(
    () =>
      db.questions.filter(
        (x) =>
          (sub === 'all' || x.subjectId === sub) &&
          (ch === 'all' || x.chapterId === ch) &&
          (!marks || x.marks === marks) &&
          (tag === 'all' || (tag === 'imp' ? x.important : x.repeatedYears.length > 0)) &&
          x.text.toLowerCase().includes(q.toLowerCase()),
      ),
    [db.questions, sub, ch, marks, tag, q],
  )
  const chapters = db.chapters.filter((c) => c.subjectId === sub)

  return (
    <div>
      <PageHeader
        title="Question bank"
        sub={`${db.questions.length} questions · ${db.questions.filter((x) => x.important).length} important · ${db.questions.filter((x) => x.repeatedYears.length).length} repeated in public exams`}
        actions={
          <Button data-tour="add-question" icon={<Plus className="size-4" />} onClick={() => actions.openSheet({ kind: 'question', prefill: sub !== 'all' ? { subjectId: sub, chapterId: ch !== 'all' ? ch : undefined } : undefined })}>
            Add question
          </Button>
        }
      />

      <Card className="mb-4 space-y-3 p-3.5">
        <div className="grid gap-2.5 @3xl:grid-cols-[1fr_200px_260px]">
          <div className="relative">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
            <Input placeholder="Search questions" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
          </div>
          <Select value={sub} onChange={(e) => { setSub(e.target.value); setCh('all') }}>
            <option value="all">All subjects</option>
            {db.subjects.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </Select>
          <Select value={ch} onChange={(e) => setCh(e.target.value)} disabled={sub === 'all'}>
            <option value="all">All chapters</option>
            {chapters.map((c) => (
              <option key={c.id} value={c.id}>{c.no}. {c.name}</option>
            ))}
          </Select>
        </div>
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {[0, 2, 3, 5].map((m) => (
            <Chip key={m} active={marks === m} onClick={() => setMarks(m)}>
              {m ? `${m} mark${m > 1 ? 's' : ''}` : 'All marks'}
            </Chip>
          ))}
          <span className="mx-1 w-px shrink-0 bg-slate-200" />
          <Chip active={tag === 'imp'} onClick={() => setTag(tag === 'imp' ? 'all' : 'imp')}>
            <Star className="size-3.5" /> Important
          </Chip>
          <Chip active={tag === 'rep'} onClick={() => setTag(tag === 'rep' ? 'all' : 'rep')}>
            <Repeat className="size-3.5" /> Repeated
          </Chip>
        </div>
      </Card>

      {list.length === 0 ? (
        <Card>
          <Empty icon={<Library className="size-6" />} title="No questions match" sub="Change filters or add a new question to this chapter." />
        </Card>
      ) : (
        <div className="space-y-2.5">
          {list.map((x) => {
            const s = subjectOf(db, x.subjectId)
            const c = chapterOf(db, x.chapterId)
            return (
              <Card key={x.id} data-tour={`question-${x.id}`} className={cx('group p-4', fresh.includes(x.id) && 'fresh')}>
                <div className="flex gap-3">
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl text-sm font-extrabold" style={{ background: s.color + '15', color: s.color }}>
                    {x.marks}M
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] leading-relaxed font-medium text-slate-900">{x.text}</p>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <SubjectPill name={s.name} color={s.color} />
                      <span className="text-[11px] text-slate-500">Ch {c?.no} · {c?.name}</span>
                      {x.important && <Badge tone="amber" icon={<Star className="size-3 fill-current" />}>Important</Badge>}
                      {x.repeatedYears.length > 0 && <Badge tone="violet" icon={<Repeat className="size-3" />}>Repeated · {x.repeatedYears.join(', ')}</Badge>}
                      {fresh.includes(x.id) && <Badge tone="brand">New</Badge>}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-col gap-1 @2xl:flex-row @2xl:opacity-0 @2xl:transition @2xl:group-hover:opacity-100">
                    <button title="Toggle important" onClick={() => actions.toggleImportant(x.id)} className={cx('rounded-lg p-1.5 hover:bg-amber-50', x.important ? 'text-amber-500' : 'text-slate-400')}>
                      <Star className={cx('size-4', x.important && 'fill-current')} />
                    </button>
                    <button title="Edit" onClick={() => actions.openSheet({ kind: 'question', id: x.id })} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                      <Pencil className="size-4" />
                    </button>
                    <button title="Delete" onClick={() => actions.deleteQuestion(x.id)} className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600">
                      <Trash className="size-4" />
                    </button>
                  </div>
                </div>
              </Card>
            )
          })}
        </div>
      )}
    </div>
  )
}
