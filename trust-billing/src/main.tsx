import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/700.css';
import './styles.css';
import { version } from '../package.json';
import { Company } from './Company';
import { call, showDate, today, type Settings } from './lib';
import { NewReceipt } from './NewReceipt';
import { Donors, Expenses, Home, Receipts, Reports } from './Pages';
import { SettingsPage } from './SettingsPage';
import { Alert, Dialog, useLoad } from './ui';

type Page = 'home' | 'new' | 'receipts' | 'donors' | 'expenses' | 'reports' | 'settings';
const NAV: [Page, string, string, string][] = [
  ['home', 'Home', 'முகப்பு', 'M3 11l9-8 9 8M5 9.5V21h14V9.5M10 21v-6h4v6'],
  ['receipts', 'Receipts', 'ரசீதுகள்', 'M5 3v18l2.3-1.6L9.700 21l2.300-1.600L14.300 21l2.400-1.600L19 21V3zM9 8h6M9 12h6'],
  ['donors', 'Donors', 'நன்கொடையாளர்', 'M12 20s-8-4.800-8-10.500A4.300 4.300 0 0 1 12 7a4.300 4.300 0 0 1 8 2.500C20 15.200 12 20 12 20z'],
  ['expenses', 'Expenses', 'செலவுகள்', 'M3 7h16v13H3zM3 7l12-4v4M19 11.500h2v4h-5v-4z'],
  ['reports', 'Reports', 'அறிக்கைகள்', 'M4 3v18h17M9 17v-5M13.500 17V7M18 17v-8'],
  ['settings', 'Settings', 'அமைப்புகள்', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'],
];
const Icon = ({ d }: { d: string }) => <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>;

function BackupNote({ last }: { last: string }) {
  const days = last ? Math.round((Date.parse(today()) - Date.parse(last)) / 86400000) : Infinity;
  const text = last ? `Last saved backup: ${showDate(last)}` : 'No backup saved yet';
  return days > 7 ? <b>{text}</b> : <span>{text}</span>;
}

const Splash = ({ s }: { s: Settings }) => (
  <div className="splash">{s.logo && <img src={s.logo} alt="" />}<h1>{s.nameTamil || s.name}</h1>{s.nameTamil && <p>{s.name}</p>}<Company /></div>
);

function App() {
  const [page, setPage] = useState<Page>('home');
  const [about, setAbout] = useState(false);
  const [starting, setStarting] = useState(true);
  const { data: s, error, reload } = useLoad(() => call('getSettings'), []);
  const loaded = !!s;
  useEffect(() => {
    if (!loaded) return;
    const t = setTimeout(() => setStarting(false), 900);
    return () => clearTimeout(t);
  }, [loaded]);

  if (!s) return <Alert text={error} />;
  if (starting) return <Splash s={s} />;
  if (!s.setupDone) return <main className="first"><SettingsPage s={s} first onSaved={reload} /></main>;
  return (
    <div className="app">
      <div className="strip no-print"><span>{[s.phone, s.email].filter(Boolean).join('  |  ')}</span><span>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span><BackupNote last={s.lastBackup} /></div>
      <header className="top no-print">
        <div className="brand">{s.logo && <img src={s.logo} alt="" />}<div><b>{s.nameTamil || s.name}</b>{s.nameTamil && <small>{s.name}</small>}</div></div>
        <nav aria-label="Main">
          {NAV.map(([id, en, ta, icon]) => <button type="button" key={id} aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}><Icon d={icon} /><span>{en}<small>{ta}</small></span></button>)}
          <button type="button" className="new" aria-current={page === 'new' ? 'page' : undefined} onClick={() => setPage('new')}><Icon d="M12 4v16M4 12h16" />New receipt</button>
        </nav>
      </header>
      <main key={page}>{/* the key starts each page at the top */}
        {page === 'home' && <Home s={s} />}
        {page === 'new' && <NewReceipt s={s} />}
        {page === 'receipts' && <Receipts s={s} />}
        {page === 'donors' && <Donors s={s} />}
        {page === 'expenses' && <Expenses s={s} />}
        {page === 'reports' && <Reports s={s} />}
        {page === 'settings' && <SettingsPage s={s} onSaved={reload} />}
      </main>
      <footer className="credit no-print">Software by <Company size={18} /><button type="button" className="link" onClick={() => setAbout(true)}>About</button></footer>
      {about && <Dialog title="About" onClose={() => setAbout(false)}>
        <div className="about"><Company size={44} /><p>Nanmai Billing, made for {s.name}.<br />Version {version}</p><p>Works without internet. All data stays on this computer.</p></div>
      </Dialog>}
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
