import { useState } from 'react';
import { call, DONATION_TYPES, ID_TYPES, MODES, today, type Donor, type Receipt, type Settings } from './lib';
import { ReceiptDialog, ReceiptPaper } from './ReceiptView';
import { Alert, Field, Select, useAction, useLoad } from './ui';

const blank = (s: Settings) => ({
  donorId: 0, date: today(), name: '', phone: '', email: '', address: '', idType: '', idNumber: '', kind: 'money' as 'money' | 'goods',
  amount: '', items: '', mode: 'Cash', reference: '', purpose: s.purposes[0], donationType: DONATION_TYPES[0], note: '',
});

export function NewReceipt({ s }: { s: Settings }) {
  const [f, setF] = useState(() => blank(s));
  const [searching, setSearching] = useState<'name' | 'phone' | null>(null);
  const [done, setDone] = useState<Receipt | null>(null);
  const { error, busy, run, clear } = useAction();
  const set = (k: keyof typeof f) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  const query = searching ? f[searching].trim() : '';
  const { data: found } = useLoad(async () => (query.length > 1 ? call('listDonors', { q: query, limit: 6 }) : []), [query]);

  const pick = (d: Donor) => {
    setF((p) => ({ ...p, donorId: d.id, name: d.name, phone: d.phone, email: d.email, address: d.address, idType: d.id_type, idNumber: d.id_number }));
    setSearching(null);
  };
  // Typing a different name means a different person, so never overwrite the donor picked before.
  const typeName = (name: string) => { setF((p) => ({ ...p, name, donorId: 0 })); setSearching('name'); };
  const typePhone = (phone: string) => { setF((p) => ({ ...p, phone })); setSearching(f.donorId ? null : 'phone'); };

  const goods = f.kind === 'goods';
  const amount = Number(f.amount.replace(/,/g, '')) || 0;
  // Shown beside the form while typing. The real receipt always comes from the saved record.
  const preview: Receipt = {
    ...f, id: 0, fy: '', number: '', donor_id: 0, id_type: f.idType, id_number: f.idNumber, donation_type: f.donationType,
    amount: Math.round(Math.min(amount, 9999999999) * 100), reference: goods || f.mode === 'Cash' ? '' : f.reference, cancelled_at: null, cancel_reason: null,
  };
  const warnings = goods ? [] : [
    f.mode === 'Cash' && amount > 2000 && 'Cash above ₹2,000 does not qualify for the donor’s tax deduction. UPI, bank transfer or cheque does.',
    f.mode === 'Cash' && amount >= 200000 && 'Cash of ₹2 lakh or more from one person can bring a penalty. Please ask your auditor before accepting it.',
    !!s.approvalNo && !f.idNumber && 'If the donor wants a tax certificate, take their PAN or Aadhaar number.',
  ].filter(Boolean) as string[];

  return (
    <>
      <h1>New receipt</h1>
      <div className="compose">
      <form className="card" onInput={clear} onSubmit={(e) => { e.preventDefault(); void run(async () => { setDone(await call('addReceipt', f)); setF(blank(s)); setSearching(null); }); }}>
        <div className="toggle" role="group" aria-label="Donation kind">
          <button type="button" aria-pressed={!goods} onClick={() => set('kind')('money')}>Money</button>
          <button type="button" aria-pressed={goods} onClick={() => set('kind')('goods')}>Goods (rice, clothes…)</button>
        </div>
        <h2>Donor {f.donorId > 0 && <em className="tag">Saved donor</em>}</h2>
        <div className="grid">
          <Field label="Name *"><input autoFocus value={f.name} onChange={(e) => typeName(e.target.value)} autoComplete="off" /></Field>
          <Field label="Phone"><input value={f.phone} onChange={(e) => typePhone(e.target.value)} autoComplete="off" inputMode="tel" /></Field>
          <Field label="Email"><input value={f.email} onChange={(e) => set('email')(e.target.value)} /></Field>
          {!!found?.length && (
            <div className="suggest wide"><span>Already saved. Click to use:</span>
              {found.map((d) => <button type="button" key={d.id} onClick={() => pick(d)}><b>{d.name}</b> {d.phone} <small>{d.address}</small></button>)}
            </div>
          )}
          <Field label="Address" wide><input value={f.address} onChange={(e) => set('address')(e.target.value)} /></Field>
          <Field label="ID type"><Select value={f.idType} onChange={(v) => setF((p) => ({ ...p, idType: v, idNumber: v ? p.idNumber : '' }))} options={ID_TYPES} blank="None" /></Field>
          <Field label="ID number"><input value={f.idNumber} disabled={!f.idType} onChange={(e) => set('idNumber')(e.target.value)} /></Field>
        </div>
        <h2>Donation</h2>
        <div className="grid">
          <Field label="Date *"><input type="date" max={today()} value={f.date} onChange={(e) => set('date')(e.target.value)} /></Field>
          {goods && <Field label="Items received *" wide><input value={f.items} onChange={(e) => set('items')(e.target.value)} placeholder="25 kg rice, 10 sarees" /></Field>}
          <Field label={goods ? 'Approx. value ₹ (optional)' : 'Amount ₹ *'}><input className="amount" inputMode="decimal" value={f.amount} onChange={(e) => set('amount')(e.target.value)} autoComplete="off" /></Field>
          {!goods && <Field label="Paid by"><Select value={f.mode} onChange={set('mode')} options={MODES} /></Field>}
          {!goods && f.mode !== 'Cash' && <Field label={['Cheque', 'DD'].includes(f.mode) ? `${f.mode} number *` : 'Reference number'}><input value={f.reference} onChange={(e) => set('reference')(e.target.value)} /></Field>}
          <Field label="Purpose"><Select value={f.purpose} onChange={set('purpose')} options={s.purposes} /></Field>
          <Field label="Donation type"><Select value={f.donationType} onChange={set('donationType')} options={DONATION_TYPES} /></Field>
          <Field label="Note" wide><input value={f.note} onChange={(e) => set('note')(e.target.value)} /></Field>
        </div>
        {warnings.map((w) => <p className="hint" key={w}>{w}</p>)}
        <Alert text={error} />
        <div className="actions"><button type="button" className="ghost" onClick={() => { setF(blank(s)); setSearching(null); }}>Clear</button><button disabled={busy}>Save receipt</button></div>
      </form>
      <aside aria-label="Receipt preview"><h2>Preview</h2><div className="preview"><ReceiptPaper s={s} r={preview} /></div></aside>
      </div>
      {done && <ReceiptDialog s={s} r={done} onClose={() => setDone(null)} />}
    </>
  );
}
