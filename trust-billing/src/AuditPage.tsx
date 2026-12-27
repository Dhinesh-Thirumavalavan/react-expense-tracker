import { useState } from 'react';
import { auditWorkbook } from './excel';
import { call, fyName, fyStartYear, money, showDate, today, type AuditTable, type Cell, type CashbookEntry, type Settings } from './lib';
import { Alert, CancelDialog, Field, Select, useAction, useLoad } from './ui';

const years = () => [0, 1, 2, 3, 4].map((n) => fyName(fyStartYear() - n));
const show = (v: Cell, type: string) => (v === null || v === '' ? '' : type === 'money' ? money(v as number) : type === 'date' ? showDate(v as string) : v);

function Register({ t }: { t: AuditTable }) {
  const num = (type: string) => (type === 'money' || type === 'int' ? 'num' : '');
  return (
    <section>
      <h2>{t.title}</h2>
      {t.note && <p><small>{t.note}</small></p>}
      {t.rows.length ? <div className="scroll"><table>
        <thead><tr>{t.columns.map(([label, type]) => <th key={label} className={num(type)}>{label}</th>)}</tr></thead>
        <tbody>{t.rows.map((r, i) => <tr key={i}>{r.map((v, j) => <td key={j} className={num(t.columns[j][1])}>{show(v, t.columns[j][1])}</td>)}</tr>)}</tbody>
        {t.total && <tfoot><tr>{t.total.map((v, j) => <td key={j} className={num(t.columns[j][1])}>{v === 'Total' ? v : show(v, t.columns[j][1])}</td>)}</tr></tfoot>}
      </table></div> : <p className="empty">None in this year.</p>}
    </section>
  );
}

const Side = ({ title, rows, total }: { title: string; rows: [string, number][]; total: number }) => (
  <div><h3>{title}</h3>{rows.map(([label, amount]) => <p key={label}><span>{label}</span><b>{money(amount)}</b></p>)}<p className="sum"><span>Total</span><b>{money(total)}</b></p></div>
);

export function AuditReport({ s }: { s: Settings }) {
  const [fy, setFy] = useState(fyName(fyStartYear()));
  const [saved, setSaved] = useState('');
  const { data: a, error } = useLoad(() => call('audit', fy), [fy]);
  const act = useAction();
  const save = (fn: () => Promise<string | null>) => void act.run(async () => setSaved((await fn()) ?? ''));
  const open = a?.checks.filter((c) => !c.ok).length ?? 0;
  return (
    <>
      <div className="filters no-print">
        <Field label="Financial year"><Select value={fy} onChange={(v) => { setFy(v); setSaved(''); }} options={years()} /></Field>
        <button type="button" disabled={!a || act.busy} onClick={() => save(() => call('pdf', `Audit report ${fy}`))}>Save PDF for auditor</button>
        <button type="button" className="secondary" disabled={!a || act.busy} onClick={() => save(async () => call('saveExcel', { name: `Audit report ${fy}`, bytes: await auditWorkbook(s, a!) }))}>Save Excel for auditor</button>
        <button type="button" className="ghost" disabled={!a || act.busy} onClick={() => void act.run(() => call('print'))}>Print</button>
      </div>
      <Alert text={error || act.error} />
      {saved && <p role="status" className="no-print">Saved to {saved}</p>}
      {a && <>
        <section className="card no-print">
          <h2>{open ? `${open} ${open === 1 ? 'point' : 'points'} to look at before you submit` : 'Ready. Nothing needs attention'}</h2>
          <ul className="checks">{[...a.checks].sort((x, y) => Number(x.ok) - Number(y.ok)).map((c) => <li key={c.title}><b className={c.ok ? 'mark' : 'mark bad'}>{c.ok ? 'OK' : 'Check'}</b><div><strong>{c.title}</strong><p>{c.detail}</p></div></li>)}</ul>
        </section>
        <article className="audit">
          <section className="cover">
            {s.logo && <img src={s.logo} alt="" />}
            <h1>{s.name}</h1>
            <p>{s.address}</p>
            <p>{[s.regNo && `Reg. No: ${s.regNo}`, s.pan && `PAN: ${s.pan}`, s.approvalNo && `80G approval: ${s.approvalNo}`].filter(Boolean).join('  |  ')}</p>
            <h2>Books of account, {fy}</h2>
            <p>{showDate(a.from)} to {showDate(a.to)}{!a.complete && ' (year not finished)'}. Prepared on {showDate(today())}. For the auditor’s examination.</p>
            <p>Contents: receipts and payments account, {a.tables.map((t) => t.title.toLowerCase()).join(', ')}.</p>
          </section>
          <section>
            <h2>Receipts and payments account</h2>
            <div className="account"><Side title="Receipts" rows={a.receipts} total={a.total} /><Side title="Payments" rows={a.payments} total={a.total} /></div>
            <p style={{ marginTop: 14 }}>Bank balance as per passbook: ____________________ &nbsp; Difference, if any: ____________________</p>
            <div className="signs"><span>Prepared by</span><span>Trustee / Treasurer</span><span>Auditor</span></div>
          </section>
          {a.tables.map((t) => <Register key={t.key} t={t} />)}
        </article>
      </>}
    </>
  );
}

const KINDS = ['Cash deposited in bank', 'Cash withdrawn from bank', 'Bank interest', 'Other income'];

export function CashBank() {
  const [fy, setFy] = useState(fyName(fyStartYear()));
  const blank = { date: today(), kind: KINDS[0], account: 'bank', amount: '', reference: '', note: '' };
  const [f, setF] = useState(blank);
  const [opening, setOpening] = useState<{ cash: string; bank: string } | null>(null);
  const [cancelling, setCancelling] = useState<CashbookEntry | null>(null);
  const { data, error, reload } = useLoad(async () => {
    const [open, rows, audit] = await Promise.all([call('openingOf', fy), call('listCashbook', fy), call('audit', fy)]);
    return { open, rows, closing: audit.payments.slice(-2) };
  }, [fy]);
  const add = useAction();
  const start = useAction();
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const o = opening ?? { cash: String((data?.open.cash ?? 0) / 100), bank: String((data?.open.bank ?? 0) / 100) };
  return (
    <>
      <div className="filters"><Field label="Financial year"><Select value={fy} onChange={(v) => { setFy(v); setOpening(null); }} options={years()} /></Field></div>
      <Alert text={error} />
      {data && <div className="stats">
        <div className="stat"><span>Cash in hand</span><strong>{money(data.closing[0][1])}</strong><small>Count the cash box. It should match.</small></div>
        <div className="stat"><span>Bank balance</span><strong>{money(data.closing[1][1])}</strong><small>It should match the passbook.</small></div>
      </div>}
      <form className="card" onSubmit={(e) => { e.preventDefault(); void start.run(async () => { await call('saveOpening', { fy, ...o }); setOpening(null); reload(); }); }}>
        <h2>Opening balance on 1 April {fy.slice(0, 4)}</h2>
        <p>{data?.open.typed ? 'Entered for this year.' : data?.open.known ? 'Carried forward from the earlier year. Change it only if it is wrong.' : 'Not entered yet. Type the cash in hand and the passbook balance on that day.'}</p>
        <div className="grid">
          <Field label="Cash in hand ₹"><input inputMode="decimal" value={o.cash} onChange={(e) => setOpening({ ...o, cash: e.target.value })} /></Field>
          <Field label="Bank balance ₹"><input inputMode="decimal" value={o.bank} onChange={(e) => setOpening({ ...o, bank: e.target.value })} /></Field>
        </div>
        <Alert text={start.error} />
        <div className="actions"><button className="secondary" disabled={start.busy || !data}>Save opening balance</button></div>
      </form>
      <form className="card" onSubmit={(e) => { e.preventDefault(); void add.run(async () => { await call('addCashbook', f); setF(blank); reload(); }); }}>
        <h2>Add a cash or bank entry</h2>
        <p>Use this for bank deposits, withdrawals and interest. Enter donations as receipts, and bank charges as expenses.</p>
        <div className="grid">
          <Field label="Date *"><input type="date" max={today()} value={f.date} onChange={(e) => set('date')(e.target.value)} /></Field>
          <Field label="Entry type"><Select value={f.kind} onChange={set('kind')} options={KINDS} /></Field>
          {f.kind === 'Other income' && <Field label="Received in"><Select value={f.account} onChange={set('account')} options={['bank', 'cash']} /></Field>}
          <Field label="Amount ₹ *"><input className="amount" inputMode="decimal" value={f.amount} onChange={(e) => set('amount')(e.target.value)} /></Field>
          <Field label="Slip / reference number"><input value={f.reference} onChange={(e) => set('reference')(e.target.value)} /></Field>
          <Field label="Note"><input value={f.note} onChange={(e) => set('note')(e.target.value)} /></Field>
        </div>
        <Alert text={add.error} />
        <div className="actions"><button disabled={add.busy}>Save entry</button></div>
      </form>
      <section className="card">
        {!data?.rows.length ? <p className="empty">No cash or bank entries in this year.</p> : <table>
          <thead><tr><th>Number</th><th>Date</th><th>Entry</th><th>Details</th><th className="num">Amount</th><th /></tr></thead>
          <tbody>{data.rows.map((x) => <tr key={x.id} className={x.cancelled_at ? 'off' : ''}><td>{x.number}</td><td>{showDate(x.date)}</td><td>{x.kind}</td><td>{x.cancelled_at ? `Cancelled: ${x.cancel_reason}` : [x.reference, x.note].filter(Boolean).join(' · ')}</td><td className="num">{money(x.amount)}</td>
            <td className="num">{!x.cancelled_at && <button type="button" className="link" onClick={() => setCancelling(x)}>Cancel</button>}</td></tr>)}</tbody>
        </table>}
      </section>
      {cancelling && <CancelDialog number={cancelling.number} onClose={() => setCancelling(null)} onConfirm={async (reason) => { await call('cancel', { table: 'cashbook', id: cancelling.id, reason }); setCancelling(null); reload(); }} />}
    </>
  );
}
