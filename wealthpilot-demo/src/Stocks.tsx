import { useMemo, useState } from 'react';
import { formatINR, formatShort } from './calc';
import type { StockTab } from './tour';
import { behaviour, fundamentalsInWords, holdings, signalSummary, trades, trueExposure, versusIndex, type Signal } from './stocks';


const TABS: { id: StockTab; label: string }[] = [
  { id: 'index', label: 'vs Index fund' },
  { id: 'exposure', label: 'True exposure' },
  { id: 'habits', label: 'My habits' },
  { id: 'health', label: 'Company health' },
];

const pct1 = (x: number) => `${x >= 0 ? '' : '−'}${Math.abs(x * 100).toFixed(1)}%`;

export function Stocks({ tab, setTab }: { tab: StockTab; setTab: (t: StockTab) => void }) {
  return (
    <section className="stack-lg">
      <div className="stack-sm">
        <span className="eyebrow">For stock investors</span>
        <h1 className="h1">Facts about your own stocks — in plain words.</h1>
        <p className="muted max">
          Built from your broker’s trade history and demat statement. No tips, no buy/sell calls — just the truth about your own
          money. <span className="ink">Sample portfolio: 6 stocks held, 2 sold.</span>
        </p>
      </div>
      <div className="tabs" role="tablist" aria-label="Stock analysis">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'index' && <VsIndex />}
      {tab === 'exposure' && <Exposure />}
      {tab === 'habits' && <Habits />}
      {tab === 'health' && <Health />}
      <p className="tiny">
        Sample data: fictional companies, prices and index values. Dividends, brokerage and taxes are left out of this demo; the real app
        includes them and adjusts for splits and bonus shares. Not investment advice.
      </p>
    </section>
  );
}

/* ---------------- 1. vs index ---------------- */

function VsIndex() {
  const v = useMemo(() => versusIndex(), []);
  const received = trades.filter((t) => t.side === 'SELL').reduce((s, t) => s + t.qty * t.price, 0);
  const behind = v.difference < 0;
  const max = Math.max(v.stockFinal, v.indexFinal);
  return (
    <div className="stack-md" data-tour="stk-index">
      <div className="duel">
        <div className="card duel-card">
          <span className="tiny">Your stock picks</span>
          <span className={v.stockXirr >= v.indexXirr ? 'duel-num good-text' : 'duel-num warn-text'}>{pct1(v.stockXirr)} <small>a year</small></span>
          <div className="bar tall"><div className="bar-fill neutral" style={{ width: `${(v.stockFinal / max) * 100}%` }} /></div>
          <span className="small muted">Worth today: <strong className="ink">{formatShort(v.stockFinal)}</strong></span>
        </div>
        <span className="vs" aria-hidden="true">vs</span>
        <div className="card duel-card">
          <span className="tiny">Same money in a Nifty 50 index fund</span>
          <span className="duel-num good-text">{pct1(v.indexXirr)} <small>a year</small></span>
          <div className="bar tall"><div className="bar-fill good" style={{ width: `${(v.indexFinal / max) * 100}%` }} /></div>
          <span className="small muted">Would be worth: <strong className="ink">{formatShort(v.indexFinal)}</strong></span>
        </div>
      </div>
      <div className={behind ? 'callout warn-callout' : 'callout'}>
        <div>
          <strong>{behind ? `Your picks are ${formatShort(-v.difference)} behind a simple index fund.` : `Your picks beat a simple index fund by ${formatShort(v.difference)}.`}</strong>
          <p>
            We copied every buy and sell you made — same dates, same rupees — into a Nifty 50 index fund. You paid in {formatShort(v.totalPaidIn)} over {trades.filter((t) => t.side === 'BUY').length} buys and got back {formatShort(received)} from sales.
          </p>
        </div>
      </div>
      <div className="card stack-sm">
        <strong>Why this matters</strong>
        <p className="muted small">Picking stocks takes time and effort. This check shows whether that effort is paying off compared with the easiest option. Many investors run it once a year to decide how much of their money to manage themselves.</p>
      </div>
    </div>
  );
}

/* ---------------- 2. true exposure ---------------- */

function Exposure() {
  const e = useMemo(() => trueExposure(), []);
  const top = e.rows[0];
  const max = top.total;
  return (
    <div className="stack-md" data-tour="stk-exposure">
      <div className="callout warn-callout">
        <div>
          <strong>{top.name} is {(top.share * 100).toFixed(1)}% of everything you own.</strong>
          <p>{formatShort(top.direct)} you hold directly + <strong>{formatShort(top.viaFunds)} hidden inside {top.fundCount} of your mutual funds</strong>. If this one company has a bad year, it hits you twice.</p>
        </div>
      </div>
      <div className="card stack-md">
        <div className="legend"><span className="legend-item"><span className="key key-mid" /> Held directly</span><span className="legend-item"><span className="key key-good" /> Inside your mutual funds</span></div>
        {e.rows.slice(0, 6).map((r) => (
          <div key={r.code} className="exp-row">
            <div className="overlap-top">
              <span><strong>{r.name}</strong> <span className="muted small">· {r.fundCount ? `in ${r.fundCount} fund${r.fundCount > 1 ? 's' : ''}` : 'direct only'}</span></span>
              <strong className={r.share >= 0.1 ? 'warn-text' : ''}>{(r.share * 100).toFixed(1)}%</strong>
            </div>
            <div className="stack-bar" role="img" aria-label={`${r.name}: ${formatShort(r.direct)} direct, ${formatShort(r.viaFunds)} through funds`}>
              <div className="seg direct" style={{ width: `${(r.direct / max) * 100}%` }} />
              <div className="seg funds" style={{ width: `${(r.viaFunds / max) * 100}%` }} />
            </div>
            <span className="tiny">{formatShort(r.direct)} direct + {formatShort(r.viaFunds)} via funds = {formatShort(r.total)}</span>
          </div>
        ))}
      </div>
      <p className="tiny">Your total wealth here: {formatShort(e.wealth)} ({formatShort(e.stockTotal)} in stocks + {formatShort(e.fundTotal)} in mutual funds). Fund holdings come from each fund’s latest monthly disclosure. Many investors keep any single company under 10% of their wealth — highlighted in orange.</p>
    </div>
  );
}

/* ---------------- 3. habits ---------------- */

function Habits() {
  const b = useMemo(() => behaviour(), []);
  return (
    <div className="tiles two" data-tour="stk-habits">
      <div className="card habit">
        <span className="habit-kicker warn-text">Pattern 1</span>
        <strong className="h3">You sell winners fast and hold losers long</strong>
        <div className="habit-compare">
          <div><span className="habit-num good-text">{Math.round(b.winnerHoldMonths)} mo</span><span className="tiny">winners kept</span></div>
          <div><span className="habit-num warn-text">{Math.round(b.loserHoldMonths)} mo</span><span className="tiny">losers kept</span></div>
        </div>
        <p className="muted small">Taking profits early feels good and selling at a loss feels bad — so most people do the opposite of “let winners run”. You still hold {b.openLosers} stocks below your buying price.</p>
      </div>
      <div className="card habit">
        <span className="habit-kicker warn-text">Pattern 2</span>
        <strong className="h3">You often buy right after a big jump</strong>
        <div className="habit-compare">
          <div><span className="habit-num warn-text">{b.chasedCount} of {b.buyCount}</span><span className="tiny">buys came after the price rose 15%+ in a month</span></div>
        </div>
        <p className="muted small">{b.chasedNames.join(', ')}. Buying after excitement often means paying a higher price.</p>
      </div>
      {b.bestMissed && (
        <div className="card habit">
          <span className="habit-kicker">Pattern 3</span>
          <strong className="h3">Selling early had a cost</strong>
          <div className="habit-compare">
            <div><span className="habit-num">{formatShort(b.bestMissed.missed)}</span><span className="tiny">more if you had held {b.bestMissed.name}</span></div>
          </div>
          <p className="muted small">Sold at {formatINR(b.bestMissed.sellPrice)} after {Math.round(b.bestMissed.heldDays / 30.44)} months. Hindsight is easy — but seeing the pattern helps you decide next time.</p>
        </div>
      )}
      <div className="card habit tile-info">
        <strong className="h3">Connect this to your Decision journal</strong>
        <p>Before your next buy or sell, write one line: “Why now?” WealthPilot shows it back to you when the price moves 20% — so you act on your plan, not your mood.</p>
      </div>
    </div>
  );
}

/* ---------------- 4. company health ---------------- */

const SIGNAL_LABEL: Record<Signal, string> = { good: 'Strong', watch: 'Watch', weak: 'Weak', na: 'Skipped' };

function Health() {
  const hs = useMemo(() => holdings(), []);
  const [code, setCode] = useState(hs[0].stock.code);
  const h = hs.find((x) => x.stock.code === code)!;
  const rows = fundamentalsInWords(h.stock);
  const sum = signalSummary(rows);
  const gain = h.value - h.invested;
  return (
    <div className="stack-md" data-tour="stk-health">
      <div className="chips" role="tablist" aria-label="Your stocks">
        {hs.map((x) => (
          <button key={x.stock.code} role="tab" aria-selected={x.stock.code === code} className={x.stock.code === code ? 'chip active' : 'chip'} onClick={() => setCode(x.stock.code)}>
            {x.stock.name}
          </button>
        ))}
      </div>
      <div className="card stack-md">
        <div className="health-head">
          <div>
            <h2 className="h2">{h.stock.name}</h2>
            <span className="muted small">{h.stock.f.sector} · you own {h.qty} shares worth {formatShort(h.value)} ({gain >= 0 ? '+' : '−'}{formatShort(Math.abs(gain))})</span>
          </div>
          <div className="sig-summary" aria-label="Signal summary">
            <span className="sig good">{sum.good} strong</span>
            <span className="sig watch">{sum.watch} to watch</span>
            <span className="sig weak">{sum.weak} weak</span>
          </div>
        </div>
        <ul className="health-list">
          {rows.map((r) => (
            <li key={r.label}>
              <span className={`sig ${r.signal}`}>{SIGNAL_LABEL[r.signal]}</span>
              <div>
                <div className="health-top"><strong>{r.label}</strong><span className="muted small">{r.value}</span></div>
                <p>{r.plain}</p>
                <span className="tiny">Rule used: {r.rule}</span>
              </div>
            </li>
          ))}
        </ul>
      </div>
      <p className="tiny">These are facts measured against common rules of thumb — not a rating or a recommendation to buy, hold or sell. The real app uses a licensed data provider (sites like Screener show similar numbers but offer no official data feed).</p>
    </div>
  );
}
