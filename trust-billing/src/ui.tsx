import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';

export function Field({ label, children, wide, hint }: { label: string; children: ReactNode; wide?: boolean; hint?: string }) {
  return <label className={wide ? 'field wide' : 'field'}><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>;
}

export function Select({ value, onChange, options, blank }: { value: string; onChange: (v: string) => void; options: string[]; blank?: string }) {
  return <select value={value} onChange={(e) => onChange(e.target.value)}>{options.map((o) => <option key={o} value={o}>{o || blank}</option>)}</select>;
}

export function Dialog({ title, onClose, children, wide }: { title: string; onClose: () => void; children: ReactNode; wide?: boolean }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { ref.current?.showModal(); }, []);
  return (
    <dialog ref={ref} className={wide ? 'wide' : ''} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }}>
      <header className="no-print"><h2>{title}</h2><button type="button" className="ghost" onClick={onClose}>Close</button></header>
      {children}
    </dialog>
  );
}

export function CancelDialog({ number, onClose, onConfirm }: { number: string; onClose: () => void; onConfirm: (reason: string) => Promise<void> }) {
  const [reason, setReason] = useState('');
  const { error, busy, run } = useAction();
  return (
    <Dialog title={`Cancel ${number}`} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); void run(() => onConfirm(reason)); }}>
        <p>The entry stays in the records marked as cancelled, and is left out of all totals. This cannot be undone.</p>
        <Field label="Reason"><input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} /></Field>
        <Alert text={error} />
        <div className="actions"><button className="danger" disabled={busy}>Cancel this entry</button></div>
      </form>
    </Dialog>
  );
}

export const Alert = ({ text }: { text: string }) => (text ? <p className="alert" role="alert">{text}</p> : null);

/** Runs one action at a time, so a double click cannot save twice. */
export function useAction() {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const active = useRef(false);
  const run = useCallback(async (fn: () => Promise<unknown>) => {
    if (active.current) return;
    active.current = true; setBusy(true); setError('');
    try { await fn(); } catch (e) { setError((e as Error).message); } finally { active.current = false; setBusy(false); }
  }, []);
  return { error, busy, run, clear: () => setError('') };
}

/** Loads data and ignores answers that arrive after a newer request. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[]) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [tick, setTick] = useState(0);
  useEffect(() => {
    let live = true;
    load().then((d) => { if (live) { setData(d); setError(''); } }, (e: Error) => { if (live) setError(e.message); });
    return () => { live = false; };
  }, [...deps, tick]);
  return { data, error, reload: () => setTick((t) => t + 1) };
}
