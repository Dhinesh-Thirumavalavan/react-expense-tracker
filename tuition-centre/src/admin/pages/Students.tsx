import { useMemo, useState } from 'react'
import { ChevronRight, Phone, Search, UserPlus, Users } from 'lucide-react'
import { actions, useApp, useDB } from '../../lib/store'
import { studentAttendance, studentFeesDue, studentOverall, subjectOf } from '../../lib/selectors'
import { cx } from '../../lib/utils'
import { Avatar, Badge, Button, Card, Chip, Empty, Input, SubjectPill } from '../../ui/kit'
import { PageHeader } from '../common'

export function Students() {
  const db = useDB()
  const fresh = useApp((s) => s.fresh)
  const [q, setQ] = useState('')
  const [sub, setSub] = useState('all')
  const list = useMemo(
    () =>
      db.students
        .filter((s) => (sub === 'all' || s.subjectIds.includes(sub)) && (s.name + s.rollNo + s.school).toLowerCase().includes(q.toLowerCase()))
        .sort((a, b) => (fresh.includes(b.id) ? 1 : 0) - (fresh.includes(a.id) ? 1 : 0)),
    [db.students, q, sub, fresh],
  )

  return (
    <div>
      <PageHeader
        title="Students"
        sub={`${db.students.length} enrolled · each student sees only their enrolled subjects`}
        actions={
          <Button data-tour="add-student" icon={<UserPlus className="size-4" />} onClick={() => actions.openSheet({ kind: 'student' })}>
            Add student
          </Button>
        }
      />
      <div className="mb-4 flex flex-col gap-3 @3xl:flex-row @3xl:items-center">
        <div className="relative @3xl:w-72">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-slate-400" />
          <Input placeholder="Search name, roll no, school" value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
        </div>
        <div className="no-scrollbar -mx-4 flex gap-2 overflow-x-auto px-4 @3xl:mx-0 @3xl:px-0">
          <Chip active={sub === 'all'} onClick={() => setSub('all')}>All</Chip>
          {db.subjects.map((s) => (
            <Chip key={s.id} active={sub === s.id} onClick={() => setSub(s.id)}>
              <span className="size-1.5 rounded-full" style={{ background: s.color }} />
              {s.name}
            </Chip>
          ))}
        </div>
      </div>

      {list.length === 0 ? (
        <Card>
          <Empty icon={<Users className="size-6" />} title="No students found" sub="Try a different search or subject filter." />
        </Card>
      ) : (
        <>
          {/* Table (wide) */}
          <Card className="hidden overflow-hidden @4xl:block">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-[11px] font-bold tracking-wide text-slate-500 uppercase">
                <tr>
                  <th className="px-5 py-3">Student</th>
                  <th className="px-3 py-3">Subjects</th>
                  <th className="px-3 py-3">Attendance</th>
                  <th className="px-3 py-3">Avg. score</th>
                  <th className="px-3 py-3">Fees</th>
                  <th className="px-3 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {list.map((s) => {
                  const att = studentAttendance(db, s.id)
                  const due = studentFeesDue(db, s.id)
                  const ov = studentOverall(db, s)
                  return (
                    <tr key={s.id} data-tour={`student-row-${s.id}`} className={cx('cursor-pointer transition hover:bg-slate-50/80', fresh.includes(s.id) && 'fresh')} onClick={() => actions.openSheet({ kind: 'studentDetail', id: s.id })}>
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-3">
                          <Avatar name={s.name} />
                          <div>
                            <p className="font-semibold text-slate-900">
                              {s.name} {fresh.includes(s.id) && <Badge tone="brand">New</Badge>}
                            </p>
                            <p className="text-xs text-slate-500">
                              {s.rollNo} · {s.school}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <div className="flex max-w-64 flex-wrap gap-1">
                          {s.subjectIds.map((id) => {
                            const sb = subjectOf(db, id)
                            return <SubjectPill key={id} name={sb.short} color={sb.color} />
                          })}
                        </div>
                      </td>
                      <td className="px-3 py-3">
                        <span className={cx('font-semibold', att.total === 0 ? 'text-slate-400' : att.pct >= 85 ? 'text-emerald-600' : att.pct >= 70 ? 'text-amber-600' : 'text-rose-600')}>{att.total ? `${att.pct}%` : '—'}</span>
                      </td>
                      <td className="px-3 py-3 font-semibold">{ov ? `${ov}%` : <span className="text-slate-400">—</span>}</td>
                      <td className="px-3 py-3">{due.length ? <Badge tone="rose">{due.length} due</Badge> : <Badge tone="green">Paid</Badge>}</td>
                      <td className="px-3 py-3 text-right">
                        <ChevronRight className="ml-auto size-4 text-slate-300" />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </Card>
          {/* Cards (narrow) */}
          <div className="space-y-2.5 @4xl:hidden">
            {list.map((s) => {
              const due = studentFeesDue(db, s.id)
              return (
                <Card key={s.id} data-tour={`student-row-${s.id}`} className={cx('flex items-center gap-3 p-3.5', fresh.includes(s.id) && 'fresh')} onClick={() => actions.openSheet({ kind: 'studentDetail', id: s.id })}>
                  <Avatar name={s.name} size={42} />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-semibold">
                      {s.name} {fresh.includes(s.id) && <Badge tone="brand">New</Badge>}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      {s.rollNo} · {s.subjectIds.map((id) => subjectOf(db, id).short).join(' · ')}
                    </p>
                  </div>
                  {due.length ? <Badge tone="rose">Fee due</Badge> : <Phone className="size-4 text-slate-300" />}
                </Card>
              )
            })}
          </div>
        </>
      )}
    </div>
  )
}
