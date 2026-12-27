import { useState } from 'react';
import { call, type Settings } from './lib';
import { Alert, Field, useAction } from './ui';

/** Shrinks any picture to a small PNG so it prints well and keeps the data file small. */
async function readLogo(file: File) {
  const url = await new Promise<string>((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result as string); r.onerror = rej; r.readAsDataURL(file); });
  const img = new Image();
  img.src = url;
  try { await img.decode(); } catch { throw new Error('This picture could not be opened. Try a PNG or JPG file.'); }
  const scale = Math.min(1, 400 / Math.max(img.width, img.height));
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(img.width * scale)); c.height = Math.max(1, Math.round(img.height * scale));
  c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/png');
}

export function SettingsPage({ s, onSaved, first }: { s: Settings; onSaved: (s: Settings) => void; first?: boolean }) {
  const [f, setF] = useState({ ...s, purposes: s.purposes.join('\n'), expenseCategories: s.expenseCategories.join('\n') });
  const [msg, setMsg] = useState('');
  const save = useAction();
  const data = useAction();
  const text = (k: 'name' | 'nameTamil' | 'address' | 'phone' | 'email' | 'regNo' | 'pan' | 'approvalNo' | 'approvalFrom' | 'approvalTo' | 'receiptPrefix', type = 'text') => (
    <input type={type} value={f[k]} onChange={(e) => setF((p) => ({ ...p, [k]: e.target.value }))} />
  );
  return (
    <>
      <h1>{first ? 'Welcome. Check your trust details' : 'Settings'}</h1>
      {first && <p>These print on every receipt. They were filled in from your website, so please correct anything that is wrong. You can change them later.</p>}
      <form className="card" onSubmit={(e) => { e.preventDefault(); setMsg(''); void save.run(async () => { onSaved(await call('saveSettings', { ...f, purposes: f.purposes.split('\n'), expenseCategories: f.expenseCategories.split('\n') })); setMsg('Settings saved.'); }); }}>
        <h2>Trust details</h2>
        <div className="grid">
          <Field label="Trust name (as registered) *" wide>{text('name')}</Field>
          <Field label="Name in Tamil" wide>{text('nameTamil')}</Field>
          <Field label="Address *" wide>{text('address')}</Field>
          <Field label="Phone">{text('phone')}</Field><Field label="Email">{text('email')}</Field><Field label="Registration number">{text('regNo')}</Field>
          <Field label="Trust PAN">{text('pan')}</Field>
          <Field label="Receipt number starts with *" hint={`Example: ${f.receiptPrefix || 'TNS'}/2026-27/0001`}>{text('receiptPrefix')}</Field>
          <div className="field"><span>Logo</span><div className="logo-pick">{f.logo && <img src={f.logo} alt="Trust logo" />}
            <input type="file" aria-label="Logo" accept="image/*" onChange={(e) => { const file = e.target.files?.[0]; if (file) void save.run(async () => { const logo = await readLogo(file); setF((p) => ({ ...p, logo })); }); }} />
            {f.logo && <button type="button" className="link" onClick={() => setF((p) => ({ ...p, logo: '' }))}>Remove</button>}</div></div>
        </div>
        <h2>Donor tax benefit (80G approval)</h2>
        <p>Leave blank if the trust has no 80G approval. Receipts then say nothing about tax.</p>
        <div className="grid"><Field label="Approval number">{text('approvalNo')}</Field><Field label="Valid from">{text('approvalFrom', 'date')}</Field><Field label="Valid to">{text('approvalTo', 'date')}</Field></div>
        <h2>Lists</h2>
        <div className="two">
          <Field label="Donation purposes, one per line"><textarea rows={8} value={f.purposes} onChange={(e) => setF((p) => ({ ...p, purposes: e.target.value }))} /></Field>
          <Field label="Expense categories, one per line"><textarea rows={8} value={f.expenseCategories} onChange={(e) => setF((p) => ({ ...p, expenseCategories: e.target.value }))} /></Field>
        </div>
        <Alert text={save.error} />{msg && <p role="status">{msg}</p>}
        <div className="actions"><button disabled={save.busy}>{first ? 'Save and start' : 'Save settings'}</button></div>
      </form>
      <section className="card">
        <h2>{first ? 'Moving from another computer?' : 'Backup'}</h2>
        {!first && <p>A copy is saved on this computer every day the software is opened. If the computer breaks, those copies go with it, so save a backup to a pen drive every week. Backups hold donor details, so keep the pen drive safe.</p>}
        <Alert text={data.error} />
        <div className="actions left">
          {!first && <button type="button" disabled={data.busy} onClick={() => void data.run(async () => { const p = await call('backup'); if (p) { setMsg(`Backup saved to ${p}`); onSaved(s); } })}>Save backup</button>}
          <button type="button" className="secondary" disabled={data.busy} onClick={() => void data.run(() => call('restore'))}>Restore a backup</button>
          {!first && <button type="button" className="ghost" onClick={() => void data.run(() => call('openBackups'))}>Open daily copies</button>}
        </div>
      </section>
    </>
  );
}
