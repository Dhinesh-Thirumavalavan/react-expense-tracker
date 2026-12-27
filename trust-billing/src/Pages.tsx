import { useState } from 'react';
import { call, fyName, fyRange, fyStartYear, MODES, money, monthStart, showDate, today, type Donor, type Expense, type Group, type Receipt, type Settings } from './lib';
import { AuditReport, CashBank } from './AuditPage';
import { ReceiptDialog } from './ReceiptView';
import { Alert, CancelDialog, Dialog, Field, Select, useAction, useLoad } from './ui';

const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => <div className="stat"><span>{label}</span><strong>{value}</strong>{sub && <small>{sub}</small>}</div>;
const count = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;

function ReceiptTable({ rows, onOpen }: { rows: Receipt[]; onOpen: (r: Receipt) => void }) {
  if (!rows.length) return <p className="empty">No receipts here yet.</p>;
  return (
    <table>
      <thead><tr><th>Receipt</th><th>Date</th><th>Donor</th><th>Purpose</th><th>Mode</th><th className="num">Amount</th></tr></thead>
      <tbody>{rows.map((r) => (
        <tr key={r.id} className={r.cancelled_at ? 'off' : ''}>
          <td><button type="button" className="link" onClick={() => onOpen(r)}>{r.number}</button></td><td>{showDate(r.date)}</td><td>{r.name}<small>{r.phone}</small></td>
          <td>{r.purpose}</td><td>{r.mode}</td><td className="num">{r.cancelled_at ? 'Cancelled' : r.kind === 'goods' ? r.items : money(r.amount)}</td>
        </tr>))}
      </tbody>
    </table>
  );
}

function Bars({ title, rows }: { title: string; rows: Group[] }) {
  const max = Math.max(1, ...rows.map((r) => r.total));
  return (
    <section className="card"><h2>{title}</h2>
      {rows.length ? rows.map((r) => <div className="bar" key={r.label}><span>{r.label}</span><b>{money(r.total)}</b><i style={{ width: `${(r.total / max) * 100}%` }} /></div>) : <p className="empty">Nothing in this period.</p>}
    </section>
  );
}

function MonthChart({ rows, startYear }: { rows: { month: string; total: number; count: number }[]; startYear: number }) {
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = `${startYear + (i > 8 ? 1 : 0)}-${String(((i + 3) % 12) + 1).padStart(2, '0')}`;
    const found = rows.find((r) => r.month === month);
    return { month, name: new Date(`${month}-15`).toLocaleString('en-IN', { month: 'short' }), total: found?.total ?? 0, count: found?.count ?? 0 };
  });
  const max = Math.max(...months.map((m) => m.total));
  return (
    <section className="card">
      <h2>Donations by month, {fyName(startYear)}</h2>
      {max === 0 ? <p className="empty">The chart fills in after the first receipt.</p> : <>
        <div className="months">{months.map((m) => (
          <div className="month" key={m.month} tabIndex={0} aria-label={`${m.name}: ${money(m.total)}, ${count(m.count, 'receipt')}`}>
            <div className="plot">{m.total === max && <b>{money(m.total)}</b>}<i style={{ height: `${(m.total / max) * 100}%` }} /></div>
            <small>{m.name}</small><span className="tip" aria-hidden="true"><b>{money(m.total)}</b>{count(m.count, 'receipt')}</span>
          </div>))}
        </div>
        <details><summary>Show as table</summary>
          <table><thead><tr><th>Month</th><th className="num">Receipts</th><th className="num">Donations</th></tr></thead>
            <tbody>{months.filter((m) => m.count).map((m) => <tr key={m.month}><td>{m.name} {m.month.slice(0, 4)}</td><td className="num">{m.count}</td><td className="num">{money(m.total)}</td></tr>)}</tbody></table>
        </details></>}
    </section>
  );
}

export function Home({ s }: { s: Settings }) {
  const [open, setOpen] = useState<Receipt | null>(null);
  const y = fyStartYear();
  const { data, error, reload } = useLoad(async () => {
    const [day, month, year, recent, months] = await Promise.all([call('summary', { from: today(), to: today() }), call('summary', { from: monthStart(), to: today() }), call('summary', fyRange(y)), call('listReceipts', { from: monthStart() }), call('monthly', fyName(y))]);
    return { day, month, year, recent: recent.slice(0, 6), months };
  }, []);
  return (
    <>
      <h1>Home</h1>
      <Alert text={error} />
      {data && <>
        <div className="stats">
          <Stat label="Donations today" value={money(data.day.donations.total)} sub={count(data.day.donations.count, 'receipt')} />
          <Stat label="Donations this month" value={money(data.month.donations.total)} sub={count(data.month.donations.count, 'receipt')} />
          <Stat label={`Donations ${fyName(y)}`} value={money(data.year.donations.total)} sub={`${count(data.year.goods.count, 'goods receipt')} also received`} />
          <Stat label={`Expenses ${fyName(y)}`} value={money(data.year.expenses.total)} sub={`Donations less expenses: ${money(data.year.donations.total - data.year.expenses.total)}`} />
        </div>
        <div className="two uneven"><MonthChart rows={data.months} startYear={y} /><Bars title={`Donations by purpose, ${fyName(y)}`} rows={data.year.byPurpose} /></div>
        <section className="card"><h2>This month’s latest receipts</h2><ReceiptTable rows={data.recent} onOpen={setOpen} /></section>
      </>}
      {open && <ReceiptDialog s={s} r={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}

function useFilters() {
  const [f, setF] = useState({ q: '', ...fyRange(fyStartYear()) });
  const bar = (placeholder: string) => (
    <div className="filters">
      <input type="search" aria-label="Search" placeholder={placeholder} value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
      <Field label="From"><input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
      <Field label="To"><input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} /></Field>
    </div>
  );
  return { f, bar };
}

export function Receipts({ s }: { s: Settings }) {
  const { f, bar } = useFilters();
  const [open, setOpen] = useState<Receipt | null>(null);
  const { data, error, reload } = useLoad(() => call('listReceipts', f), [f]);
  return (
    <>
      <h1>Receipts</h1>{bar('Search name, phone or receipt number')}<Alert text={error} />
      <section className="card">{data && <ReceiptTable rows={data} onOpen={setOpen} />}</section>
      {open && <ReceiptDialog s={s} r={open} onClose={() => setOpen(null)} onChanged={reload} />}
    </>
  );
}

export function Donors({ s }: { s: Settings }) {
  const [q, setQ] = useState('');
  const [donor, setDonor] = useState<Donor | null>(null);
  const [open, setOpen] = useState<Receipt | null>(null);
  const { data, error, reload } = useLoad(() => call('listDonors', { q }), [q]);
  const history = useLoad(async () => (donor ? call('listReceipts', { donorId: donor.id }) : []), [donor]);
  return (
    <>
      <h1>Donors</h1>
      <div className="filters"><input type="search" aria-label="Search" placeholder="Search name or phone" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      <Alert text={error} />
      <section className="card">
        {data?.length === 0 && <p className="empty">Donors appear here after their first receipt.</p>}
        {!!data?.length && <table>
          <thead><tr><th>Name</th><th>Phone</th><th>Address</th><th>Last gift</th><th className="num">Receipts</th><th className="num">Money given</th></tr></thead>
          <tbody>{data.map((d) => <tr key={d.id}><td><button type="button" className="link" onClick={() => setDonor(d)}>{d.name}</button></td><td>{d.phone}</td><td>{d.address}</td><td>{d.last_date && showDate(d.last_date)}</td><td className="num">{d.receipts}</td><td className="num">{money(d.total)}</td></tr>)}</tbody>
        </table>}
      </section>
      {donor && <Dialog title={donor.name} onClose={() => setDonor(null)} wide><div className="no-print"><p>{[donor.phone, donor.email, donor.address].filter(Boolean).join(' · ')}</p>{history.data && <ReceiptTable rows={history.data} onOpen={setOpen} />}</div></Dialog>}
      {open && <ReceiptDialog s={s} r={open} onClose={() => setOpen(null)} onChanged={() => { reload(); history.reload(); }} />}
    </>
  );
}

export function Expenses({ s }: { s: Settings }) {
  const empty = { date: today(), paidTo: '', category: s.expenseCategories[0], amount: '', mode: 'Cash', reference: '', note: '' };
  const [e, setE] = useState(empty);
  const [cancelling, setCancelling] = useState<Expense | null>(null);
  const { f, bar } = useFilters();
  const { data, error, reload } = useLoad(() => call('listExpenses', f), [f]);
  const save = useAction();
  const set = (k: keyof typeof e) => (v: string) => setE((p) => ({ ...p, [k]: v }));
  return (
    <>
      <h1>Expenses</h1>
      <form className="card" onSubmit={(ev) => { ev.preventDefault(); void save.run(async () => { await call('addExpense', e); setE(empty); reload(); }); }}>
        <div className="grid">
          <Field label="Date *"><input type="date" max={today()} value={e.date} onChange={(x) => set('date')(x.target.value)} /></Field>
          <Field label="Paid to *"><input value={e.paidTo} onChange={(x) => set('paidTo')(x.target.value)} /></Field>
          <Field label="Amount ₹ *"><input className="amount" inputMode="decimal" value={e.amount} onChange={(x) => set('amount')(x.target.value)} /></Field>
          <Field label="Category"><Select value={e.category} onChange={set('category')} options={s.expenseCategories} /></Field>
          <Field label="Paid by"><Select value={e.mode} onChange={set('mode')} options={MODES} /></Field>
          <Field label="Bill / reference number"><input value={e.reference} onChange={(x) => set('reference')(x.target.value)} /></Field>
          <Field label="Note" wide><input value={e.note} onChange={(x) => set('note')(x.target.value)} /></Field>
        </div>
        <Alert text={save.error} />
        <div className="actions"><button disabled={save.busy}>Save expense</button></div>
      </form>
      {bar('Search paid to, category or voucher number')}<Alert text={error} />
      <section className="card">
        {data?.length === 0 && <p className="empty">No expenses in this period.</p>}
        {!!data?.length && <table>
          <thead><tr><th>Voucher</th><th>Date</th><th>Paid to</th><th>Category</th><th>Mode</th><th className="num">Amount</th><th /></tr></thead>
          <tbody>{data.map((x) => <tr key={x.id} className={x.cancelled_at ? 'off' : ''}><td>{x.number}</td><td>{showDate(x.date)}</td><td>{x.paid_to}<small>{x.cancelled_at ? `Cancelled: ${x.cancel_reason}` : [x.reference, x.note].filter(Boolean).join(' · ')}</small></td><td>{x.category}</td><td>{x.mode}</td><td className="num">{money(x.amount)}</td>
            <td className="num">{!x.cancelled_at && <button type="button" className="link" onClick={() => setCancelling(x)}>Cancel</button>}</td></tr>)}</tbody>
        </table>}
      </section>
      {cancelling && <CancelDialog number={cancelling.number} onClose={() => setCancelling(null)} onConfirm={async (reason) => { await call('cancel', { table: 'expenses', id: cancelling.id, reason }); setCancelling(null); reload(); }} />}
    </>
  );
}

export function Reports({ s }: { s: Settings }) {
  const [tab, setTab] = useState<'summary' | 'audit' | 'bank'>('summary');
  return (
    <>
      <h1 className="no-print">Reports</h1>
      <div className="toggle no-print" role="group" aria-label="Report">
        {([['summary', 'Summary'], ['audit', 'Audit report'], ['bank', 'Cash & bank']] as const).map(([id, label]) => <button type="button" key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}
      </div>
      {tab === 'summary' && <SummaryReport s={s} />}
      {tab === 'audit' && <AuditReport s={s} />}
      {tab === 'bank' && <CashBank />}
    </>
  );
}

function SummaryReport({ s }: { s: Settings }) {
  const now = fyStartYear();
  const [range, setRange] = useState({ from: monthStart(), to: today() });
  const [fy, setFy] = useState(fyName(now));
  const [saved, setSaved] = useState('');
  const { data, error } = useLoad(() => call('summary', range), [range]);
  const act = useAction();
  const exportCsv = (f: Parameters<typeof call<'exportCsv'>>[1]) => void act.run(async () => setSaved((await call('exportCsv', f)) ?? ''));
  return (
    <>
      <div className="filters no-print">
        <Field label="From"><input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} /></Field>
        <Field label="To"><input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} /></Field>
        <button type="button" className="ghost" onClick={() => setRange({ from: monthStart(), to: today() })}>This month</button>
        <button type="button" className="ghost" onClick={() => setRange(fyRange(now))}>This year</button>
        <button type="button" className="ghost" onClick={() => setRange(fyRange(now - 1))}>Last year</button>
      </div>
      <Alert text={error || act.error} />
      {saved && <p role="status" className="no-print">Saved to {saved}</p>}
      {data && <div className="report">
        <div className="print-only report-head">{s.logo && <img src={s.logo} alt="" />}<div><h1>{s.name}</h1><p>Income and expense summary, {showDate(range.from)} to {showDate(range.to)}</p></div></div>
        <div className="stats">
          <Stat label="Donations" value={money(data.donations.total)} sub={count(data.donations.count, 'receipt')} />
          <Stat label="Expenses" value={money(data.expenses.total)} sub={count(data.expenses.count, 'voucher')} />
          <Stat label="Donations less expenses" value={money(data.donations.total - data.expenses.total)} />
          <Stat label="Goods received" value={count(data.goods.count, 'receipt')} sub={`Approx. value ${money(data.goods.total)}, not counted as money`} />
        </div>
        <div className="two"><Bars title="Donations by purpose" rows={data.byPurpose} /><Bars title="Expenses by category" rows={data.byCategory} /></div>
        <Bars title="Donations by payment mode" rows={data.byMode} />
      </div>}
      <section className="card no-print">
        <h2>Print or export this period</h2>
        <div className="actions left">
          <button type="button" className="secondary" disabled={act.busy} onClick={() => void act.run(() => call('print'))}>Print summary</button>
          <button type="button" className="secondary" disabled={act.busy} onClick={() => void act.run(async () => setSaved((await call('pdf', `Summary ${range.from} to ${range.to}`)) ?? ''))}>Summary PDF</button>
          <button type="button" className="secondary" disabled={act.busy} onClick={() => exportCsv({ type: 'receipts', ...range })}>Receipts to Excel</button>
          <button type="button" className="secondary" disabled={act.busy} onClick={() => exportCsv({ type: 'expenses', ...range })}>Expenses to Excel</button>
        </div>
      </section>
      <section className="card no-print">
        <h2>Yearly donor list for the auditor</h2>
        <p>Totals each donor’s gifts for the yearly donation statement (Form 113, earlier Form 10BD) and marks missing IDs. It is a working sheet, not the file to upload to the tax portal.</p>
        <div className="actions left"><Field label="Financial year"><Select value={fy} onChange={setFy} options={[now, now - 1, now - 2, now - 3].map(fyName)} /></Field>
          <button type="button" className="secondary" disabled={act.busy} onClick={() => exportCsv({ type: 'donorStatement', fy })}>Donor list to Excel</button></div>
      </section>
    </>
  );
}
