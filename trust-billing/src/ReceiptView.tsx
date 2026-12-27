import { useState } from 'react';
import { amountInWords, call, money, showDate, taxNote, type Receipt, type Settings } from './lib';
import { Alert, CancelDialog, Dialog, useAction } from './ui';

const Row = ({ en, ta, children }: { en: string; ta: string; children: React.ReactNode }) => (
  <div className="r-row"><dt>{ta}<small>{en}</small></dt><dd>{children}</dd></div>
);

export function ReceiptPaper({ s, r }: { s: Settings; r: Receipt }) {
  const goods = r.kind === 'goods';
  const tax = taxNote(s, r);
  return (
    <article className="paper">
      {r.cancelled_at && <div className="stamp">CANCELLED</div>}
      <header>
        {s.logo && <img src={s.logo} alt="" />}
        <div>
          {s.nameTamil && <h1 className="ta">{s.nameTamil}</h1>}
          <h1>{s.name}</h1>
          <p>{s.address}</p>
          <p>{[s.phone && `Phone: ${s.phone}`, s.email].filter(Boolean).join('  |  ')}</p>
          <p>{[s.regNo && `Reg. No: ${s.regNo}`, s.pan && `PAN: ${s.pan}`].filter(Boolean).join('  |  ')}</p>
        </div>
      </header>
      <div className="r-bar"><span>எண் / No. <b>{r.number || 'New'}</b></span><strong>{goods ? 'பொருள் நன்கொடை ரசீது / Goods Receipt' : 'நன்கொடை ரசீது / Donation Receipt'}</strong><span>தேதி / Date <b>{r.date && showDate(r.date)}</b></span></div>
      <dl>
        <Row en="Received from" ta="பெயர்"><b>{r.name || '\u2026'}</b></Row>
        {(r.address || r.phone) && <Row en="Address" ta="முகவரி">{[r.address, r.phone && `Ph: ${r.phone}`].filter(Boolean).join(' · ')}</Row>}
        {r.id_number && <Row en="Donor ID" ta="அடையாள எண்">{r.id_type}: {r.id_type === 'Aadhaar' ? `XXXX XXXX ${r.id_number.slice(-4)}` : r.id_number}</Row>}
        {goods ? <Row en="Items received" ta="பொருட்கள்">{r.items}</Row> : <Row en="Amount in words" ta="தொகை">{amountInWords(r.amount)}</Row>}
        {!goods && <Row en="Paid by" ta="செலுத்திய முறை">{r.mode}{r.reference && `, Ref: ${r.reference}`}</Row>}
        <Row en="Purpose" ta="நோக்கம்">{r.purpose}{r.donation_type !== 'Voluntary contribution' && ` (${r.donation_type})`}</Row>
        {r.note && <Row en="Note" ta="குறிப்பு">{r.note}</Row>}
      </dl>
      <footer>
        {goods ? <div className="r-amount small">{r.amount ? `Approx. value ${money(r.amount)}` : 'Received with thanks'}</div> : <div className="r-amount">{money(r.amount)}</div>}
        <p className="thanks">நன்றி!<small>Thank you for your kindness</small></p>
        <div className="sign">Authorised signatory</div>
      </footer>
      {tax && <p className="tax">{tax}</p>}
    </article>
  );
}

export function ReceiptDialog({ s, r, onClose, onChanged }: { s: Settings; r: Receipt; onClose: () => void; onChanged?: () => void }) {
  const { error, busy, run } = useAction();
  const [cancelling, setCancelling] = useState(false);
  const [saved, setSaved] = useState('');
  return (
    <Dialog title={`Receipt ${r.number}`} onClose={onClose} wide>
      <ReceiptPaper s={s} r={r} />
      <div className="no-print">
        {r.cancelled_at && <p>Cancelled: {r.cancel_reason}</p>}
        <Alert text={error} />
        {saved && <p role="status">Saved to {saved}</p>}
        <div className="actions">
          {!r.cancelled_at && onChanged && <button type="button" className="ghost danger-text" onClick={() => setCancelling(true)}>Cancel receipt</button>}
          <button type="button" className="secondary" disabled={busy} onClick={() => void run(async () => setSaved((await call('pdf', `Receipt ${r.number}`)) ?? ''))}>Save PDF</button>
          <button type="button" autoFocus disabled={busy} onClick={() => void run(() => call('print'))}>Print</button>
        </div>
      </div>
      {cancelling && <CancelDialog number={r.number} onClose={() => setCancelling(false)} onConfirm={async (reason) => { await call('cancel', { table: 'receipts', id: r.id, reason }); onChanged?.(); onClose(); }} />}
    </Dialog>
  );
}
