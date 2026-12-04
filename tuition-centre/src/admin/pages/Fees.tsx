import { useMemo, useState } from 'react'
import { BellRing, CircleCheck, IndianRupee, Wallet } from 'lucide-react'
import { actions, toast, useDB } from '../../lib/store'
import { studentOf } from '../../lib/selectors'
import { cx, fmtDate, fmtMonth, inr, pct, today } from '../../lib/utils'
import { Avatar, Badge, Button, Card, Chip, Segmented, Stat } from '../../ui/kit'
import { Donut } from '../../ui/charts'
import { PageHeader } from '../common'

export function Fees() {
  const db = useDB()
  const months = useMemo(() => [...new Set(db.fees.map((f) => f.month))].sort().reverse(), [db.fees])
  const [month, setMonth] = useState(months[0] ?? today().slice(0, 7))
  const [f, setF] = useState<'all' | 'due' | 'paid'>('all')
  const rows = db.fees.filter((x) => x.month === month)
  const collected = rows.filter((r) => r.paidOn).reduce((a, r) => a + r.amount, 0)
  const total = rows.reduce((a, r) => a + r.amount, 0)
  const list = rows.filter((r) => (f === 'all' ? true : f === 'due' ? !r.paidOn : !!r.paidOn))

  return (
    <div>
      <PageHeader title="Fees" sub="Monthly fee tracking · UPI / cash recorded manually" actions={<Button variant="secondary" onClick={() => actions.generateFees(today().slice(0, 7))}>Generate this month</Button>} />
      <div className="no-scrollbar -mx-4 mb-4 flex gap-2 overflow-x-auto px-4 @3xl:mx-0 @3xl:px-0">
        {months.map((m) => (
          <Chip key={m} active={m === month} onClick={() => setMonth(m)}>{fmtMonth(m)}</Chip>
        ))}
      </div>
      <div className="mb-5 grid gap-3 @3xl:grid-cols-[1fr_1fr_1.2fr]">
        <Stat label="Collected" value={inr(collected)} sub={`${rows.filter((r) => r.paidOn).length} payments`} icon={<Wallet className="size-4" />} tone="#10b981" />
        <Stat label="Pending" value={inr(total - collected)} sub={`${rows.filter((r) => !r.paidOn).length} students`} icon={<IndianRupee className="size-4" />} tone="#f43f5e" />
        <Card className="flex items-center gap-4 p-4">
          <Donut parts={[{ value: collected, color: '#10b981' }, { value: total - collected, color: '#fda4af' }]} size={76} stroke={11}>
            <span className="text-sm font-extrabold">{pct(collected, total)}%</span>
          </Donut>
          <div>
            <p className="text-sm font-bold">{fmtMonth(month)} collection</p>
            <p className="text-xs text-slate-500">{inr(collected)} of {inr(total)}</p>
          </div>
        </Card>
      </div>
      <Segmented className="mb-3" value={f} onChange={setF} options={[{ value: 'all', label: 'All' }, { value: 'due', label: 'Due' }, { value: 'paid', label: 'Paid' }]} />
      <Card className="divide-y divide-slate-100">
        {list.map((r) => {
          const s = studentOf(db, r.studentId)
          if (!s) return null
          return (
            <div key={r.id} className="flex items-center gap-3 px-4 py-3">
              <Avatar name={s.name} size={36} />
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold">{s.name}</p>
                <p className="text-xs text-slate-500">{inr(r.amount)} · {s.subjectIds.length} subjects{r.paidOn && ` · paid ${fmtDate(r.paidOn)}`}</p>
              </div>
              {r.paidOn ? (
                <button onClick={() => actions.markFeePaid(r.id, false)} title="Undo"><Badge tone="green" icon={<CircleCheck className="size-3" />}>Paid</Badge></button>
              ) : (
                <div className="flex items-center gap-1.5">
                  <button onClick={() => toast(`Reminder sent to ${s.name.split(' ')[0]}`, 'info')} className="hidden rounded-lg p-2 text-slate-400 hover:bg-slate-100 @2xl:block" title="Send reminder"><BellRing className="size-4" /></button>
                  <Button size="sm" onClick={() => actions.markFeePaid(r.id, true)} className={cx()}>Mark paid</Button>
                </div>
              )}
            </div>
          )
        })}
      </Card>
    </div>
  )
}
