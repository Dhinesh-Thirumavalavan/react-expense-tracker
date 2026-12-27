import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/noto-sans-tamil/400.css';
import '@fontsource/noto-sans-tamil/700.css';
import './styles.css';
import { call } from './lib';
import { NewReceipt } from './NewReceipt';
import { Donors, Expenses, Home, Receipts, Reports } from './Pages';
import { SettingsPage } from './SettingsPage';
import { Alert, useLoad } from './ui';

const NAV = [
  ['home', 'Home', 'முகப்பு'], ['new', 'New receipt', 'புதிய ரசீது'], ['receipts', 'Receipts', 'ரசீதுகள்'], ['donors', 'Donors', 'நன்கொடையாளர்கள்'],
  ['expenses', 'Expenses', 'செலவுகள்'], ['reports', 'Reports', 'அறிக்கைகள்'], ['settings', 'Settings', 'அமைப்புகள்'],
] as const;

function App() {
  const [page, setPage] = useState<(typeof NAV)[number][0]>('home');
  const { data: s, error, reload } = useLoad(() => call('getSettings'), []);
  if (!s) return <Alert text={error} />;
  if (!s.setupDone) return <main className="first"><SettingsPage s={s} first onSaved={reload} /></main>;
  return (
    <div className="app">
      <nav className="no-print" aria-label="Main">
        <div className="brand">{s.logo && <img src={s.logo} alt="" />}<b>{s.nameTamil || s.name}</b></div>
        {NAV.map(([id, en, ta]) => <button type="button" key={id} aria-current={page === id ? 'page' : undefined} onClick={() => setPage(id)}>{en}<small>{ta}</small></button>)}
        <p>Works offline. Data stays on this computer.</p>
      </nav>
      <main>
        {page === 'home' && <Home s={s} go={setPage} />}
        {page === 'new' && <NewReceipt s={s} />}
        {page === 'receipts' && <Receipts s={s} />}
        {page === 'donors' && <Donors s={s} />}
        {page === 'expenses' && <Expenses s={s} />}
        {page === 'reports' && <Reports s={s} />}
        {page === 'settings' && <SettingsPage s={s} onSaved={reload} />}
      </main>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
