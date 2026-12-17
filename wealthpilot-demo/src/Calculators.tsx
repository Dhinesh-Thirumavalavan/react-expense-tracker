import { useMemo, useState } from 'react';
import { formatShort } from './calc';
import { END_AGE, goalPlan, retirementPlan, sipReality, type Band } from './sim';

type CalcTab = 'sip' | 'goal' | 'retire';

const CALC_TABS: { id: CalcTab; label: string }[] = [
  { id: 'sip', label: 'SIP reality check' },
  { id: 'goal', label: 'Goal success chance' },
  { id: 'retire', label: 'Will my money last?' },
];

const pct = (x: number) => `${Math.round(x * 100)}%`;

export function Calculators() {
  const [tab, setTab] = useState<CalcTab>('sip');
  return (
    <section className="stack-lg">
      <div className="stack-sm">
        <span className="eyebrow">Reality calculators</span>
        <h1 className="h1">Not the fake “12% every year” answer.</h1>
        <p className="muted max">
          Normal calculators assume markets rise the same amount every year and ignore fees, tax, inflation and panic.
          Ours runs <strong className="ink">1,000 possible market futures</strong> and shows the real range of results.
        </p>
      </div>
      <div className="tabs" role="tablist" aria-label="Calculators">
        {CALC_TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'sip' && <SipReality />}
      {tab === 'goal' && <GoalSuccess />}
      {tab === 'retire' && <Retirement />}
      <p className="tiny">
        Assumptions are editable and illustrative: equity return 12% a year with 17% volatility (how bumpy markets are), debt 7%.
        Tax uses a simplified long-term capital-gains rule (₹1.25 lakh exempt, 12.5% above) on a single final withdrawal — booking gains every year (using each year’s ₹1.25 lakh limit) could lower tax further. Past
        patterns do not guarantee future results. Educational tool, not investment advice.
      </p>
    </section>
  );
}

/* ---------------- SIP reality check ---------------- */

function SipReality() {
  const [monthly, setMonthly] = useState(10000);
  const [years, setYears] = useState(20);
  const [stepUp, setStepUp] = useState(0);
  const [expense, setExpense] = useState(1.0);
  const [inflation, setInflation] = useState(6);
  const [ret, setRet] = useState(12);
  const [vol, setVol] = useState(17);

  const r = useMemo(
    () => sipReality({ monthly, years, stepUpPct: stepUp, lumpsum: 0, expensePct: expense, inflationPct: inflation }, { returnPct: ret, volPct: vol }),
    [monthly, years, stepUp, expense, inflation, ret, vol],
  );

  const steps = [
    { label: 'What normal calculators show', note: `fixed ${ret}% a year, no costs`, value: r.headline, tone: 'neutral' },
    { label: 'After fund fees', note: `${expense.toFixed(1)}% a year, typical future`, value: r.afterFees, tone: 'neutral' },
    { label: 'After capital-gains tax', note: 'on withdrawal', value: r.afterTax, tone: 'neutral' },
    { label: 'In today’s money', note: `after ${inflation}% inflation`, value: r.real, tone: 'good' },
  ];

  return (
    <div className="calc-grid">
      <div className="card stack-md calc-inputs">
        <Slider id="sip-m" label="Monthly SIP" value={monthly} min={1000} max={200000} step={1000} onChange={setMonthly} format={(v) => formatShort(v)} />
        <Slider id="sip-y" label="Years" value={years} min={3} max={40} step={1} onChange={setYears} format={(v) => `${v} yrs`} />
        <Slider id="sip-s" label="Increase SIP every year" value={stepUp} min={0} max={20} step={1} onChange={setStepUp} format={(v) => `${v}%`} />
        <Slider id="sip-e" label="Fund expense ratio" value={expense} min={0.1} max={2.5} step={0.1} onChange={setExpense} format={(v) => `${v.toFixed(1)}%`} />
        <details className="adv">
          <summary>Market assumptions</summary>
          <div className="stack-md">
            <Slider id="sip-r" label="Typical yearly return" value={ret} min={6} max={16} step={0.5} onChange={setRet} format={(v) => `${v}%`} />
            <Slider id="sip-v" label="Volatility (bumpiness)" value={vol} min={0} max={30} step={1} onChange={setVol} format={(v) => `${v}%`} />
            <Slider id="sip-i" label="Inflation" value={inflation} min={2} max={10} step={0.5} onChange={setInflation} format={(v) => `${v}%`} />
          </div>
        </details>
      </div>

      <div className="stack-md">
        <div className="card stack-md" data-tour="calc-sip">
          <h2 className="h3">From the brochure number to the real number</h2>
          <ol className="waterfall">
            {steps.map((s) => (
              <li key={s.label}>
                <div className="wf-top">
                  <span><strong>{s.label}</strong> <span className="muted small">· {s.note}</span></span>
                  <strong className={s.tone === 'good' ? 'good-text' : ''}>{formatShort(s.value)}</strong>
                </div>
                <div className="bar tall"><div className={s.tone === 'good' ? 'bar-fill good' : 'bar-fill neutral'} style={{ width: `${Math.min(100, (s.value / r.headline) * 100)}%` }} /></div>
              </li>
            ))}
          </ol>
          <p className="small muted">You put in <strong className="ink">{formatShort(r.invested)}</strong> over the years — worth <strong className="ink">{formatShort(r.investedReal)}</strong> in today’s money. You get back about <strong className="ink">{formatShort(r.real)}</strong> in today’s money: <strong className="good-text">{(r.real / r.investedReal).toFixed(1)}×</strong> your real money.</p>
        </div>

        <div className="card stack-md" data-tour="calc-range">
          <h2 className="h3">But markets don’t move in a straight line</h2>
          <div className="range3">
            <RangeBox label="Bad case (1 in 10)" value={r.p10} tone="warn" />
            <RangeBox label="Typical" value={r.p50} tone="ink" />
            <RangeBox label="Good case (1 in 10)" value={r.p90} tone="good" />
          </div>
          <FanChart band={r.band} startLabel="Today" endLabel={`Year ${years}`} caption="Value if withdrawn that year, after tax, in today’s money — across 1,000 possible futures (shaded: middle 80%)." />
          <p className="small muted">Chance of ending with less buying power than you put in (both in today’s money): <strong className="ink">{pct(r.chanceBelowInvested)}</strong>.</p>
        </div>

        <div className="callout warn-callout">
          <div>
            <strong>The cost of panic</strong>
            <p>If you stop this SIP for a year whenever the market falls 20% — and leave that money in a savings account — your typical result drops from {formatShort(r.p50)} to <strong>{formatShort(r.panicP50)}</strong>. Trying to “wait it out” costs about <strong>{formatShort(Math.max(0, r.p50 - r.panicP50))}</strong> in today’s money.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Goal success chance ---------------- */

function GoalSuccess() {
  const [cost, setCost] = useState(2500000);
  const [years, setYears] = useState(12);
  const [goalInfl, setGoalInfl] = useState(10);
  const [saved, setSaved] = useState(200000);
  const [monthly, setMonthly] = useState(15000);
  const [stepUp, setStepUp] = useState(10);

  const g = useMemo(
    () => goalPlan({ costToday: cost, years, goalInflationPct: goalInfl, saved, monthly, stepUpPct: stepUp, expensePct: 0.5 }, { returnPct: 12, volPct: 17 }),
    [cost, years, goalInfl, saved, monthly, stepUp],
  );
  const tone = g.chance >= 0.8 ? 'good' : g.chance >= 0.5 ? 'mid' : 'warn';

  return (
    <div className="calc-grid">
      <div className="card stack-md calc-inputs">
        <Slider id="g-c" label="Goal cost today (e.g. college)" value={cost} min={100000} max={20000000} step={100000} onChange={setCost} format={formatShort} />
        <Slider id="g-y" label="Years until the goal" value={years} min={1} max={30} step={1} onChange={setYears} format={(v) => `${v} yrs`} />
        <Slider id="g-i" label="Goal inflation (education ≈ 10%)" value={goalInfl} min={3} max={14} step={0.5} onChange={setGoalInfl} format={(v) => `${v}%`} />
        <Slider id="g-s" label="Already saved for it" value={saved} min={0} max={10000000} step={50000} onChange={setSaved} format={formatShort} />
        <Slider id="g-m" label="Monthly SIP now" value={monthly} min={0} max={200000} step={1000} onChange={setMonthly} format={formatShort} />
        <Slider id="g-u" label="Increase SIP every year" value={stepUp} min={0} max={20} step={1} onChange={setStepUp} format={(v) => `${v}%`} />
      </div>
      <div className="stack-md">
        <div className="card goal-result" data-tour="calc-goal">
          <div className={`chance ${tone}`}>
            <span className="chance-num">{pct(g.chance)}</span>
            <span className="small">chance of reaching your goal</span>
          </div>
          <div className="stack-sm">
            <p>Your goal will cost about <strong>{formatShort(g.target)}</strong> in {years} years (not {formatShort(cost)} — prices rise).</p>
            <p className="muted small">Checked across 500 possible market futures, after fees and tax.</p>
          </div>
        </div>
        <div className="tiles two">
          <div className="card tile">
            <span className="tiny">Starting SIP for a 50% chance</span>
            <span className="tile-value">{formatShort(g.sipFor50)}/mo</span>
            <p className="muted small">Like a coin toss — what most calculators quietly give you.</p>
          </div>
          <div className="card tile">
            <span className="tiny">Starting SIP for a 90% chance</span>
            <span className="tile-value good-text">{formatShort(g.sipFor90)}/mo</span>
            <p className="muted small">With {stepUp}% increase each year. This is the safer plan.</p>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- Retirement ---------------- */

function Retirement() {
  const [age, setAge] = useState(60);
  const [corpus, setCorpus] = useState(30000000);
  const [expense, setExpense] = useState(100000);
  const [equity, setEquity] = useState(40);
  const [inflation, setInflation] = useState(6);

  const r = useMemo(
    () => retirementPlan({ age, corpus, monthlyExpense: expense, inflationPct: inflation, equityPct: equity, expensePct: 0.5 }),
    [age, corpus, expense, equity, inflation],
  );
  const runOut = (a: number) => (Number.isFinite(a) ? `age ${Math.floor(a)}` : `beyond ${END_AGE}`);

  return (
    <div className="calc-grid">
      <div className="card stack-md calc-inputs">
        <Slider id="r-a" label="Your age at retirement" value={age} min={40} max={75} step={1} onChange={setAge} format={(v) => `${v}`} />
        <Slider id="r-c" label="Retirement savings" value={corpus} min={1000000} max={150000000} step={500000} onChange={setCorpus} format={formatShort} />
        <Slider id="r-e" label="Monthly expenses (today’s money)" value={expense} min={10000} max={500000} step={5000} onChange={setExpense} format={formatShort} />
        <Slider id="r-q" label="Share in equity" value={equity} min={0} max={100} step={5} onChange={setEquity} format={(v) => `${v}%`} />
        <Slider id="r-i" label="Inflation" value={inflation} min={3} max={10} step={0.5} onChange={setInflation} format={(v) => `${v}%`} />
      </div>
      <div className="stack-md">
        <div className="tiles two" data-tour="calc-retire">
          <div className="card tile">
            <span className="tiny">Chance money lasts to age 85</span>
            <span className={r.lastsTo85 >= 0.8 ? 'tile-value good-text' : 'tile-value warn-text'}>{pct(r.lastsTo85)}</span>
          </div>
          <div className="card tile">
            <span className="tiny">Chance money lasts to age 95</span>
            <span className={r.lastsTo95 >= 0.8 ? 'tile-value good-text' : 'tile-value warn-text'}>{pct(r.lastsTo95)}</span>
          </div>
        </div>
        <div className="card stack-md">
          <p>Typical case: money runs out at <strong>{runOut(r.medianRunOutAge)}</strong>. Bad case (1 in 10): <strong className="warn-text">{runOut(r.badCaseRunOutAge)}</strong>.</p>
          <FanChart band={r.band} startLabel={`Age ${age}`} endLabel={`Age ${END_AGE}`} caption="Savings left, in today’s money (shaded: middle 80% of futures)." />
          <p className="muted small">Mix used: {equity}% equity / {100 - equity}% debt → typical return {r.market.returnPct.toFixed(1)}%, volatility {r.market.volPct.toFixed(1)}%.</p>
        </div>
      </div>
    </div>
  );
}

/* ---------------- building blocks ---------------- */

function Slider(props: { id: string; label: string; value: number; min: number; max: number; step: number; onChange: (v: number) => void; format: (v: number) => string }) {
  return (
    <div className="slider">
      <div className="slider-head">
        <label htmlFor={props.id}>{props.label}</label>
        <output htmlFor={props.id}>{props.format(props.value)}</output>
      </div>
      <input id={props.id} type="range" min={props.min} max={props.max} step={props.step} value={props.value} onChange={(e) => props.onChange(Number(e.target.value))} />
    </div>
  );
}

function RangeBox({ label, value, tone }: { label: string; value: number; tone: 'warn' | 'ink' | 'good' }) {
  return (
    <div className={`range-box ${tone}`}>
      <span className="tiny">{label}</span>
      <strong>{formatShort(value)}</strong>
    </div>
  );
}

function FanChart({ band, startLabel, endLabel, caption }: { band: Band; startLabel: string; endLabel: string; caption: string }) {
  const W = 600;
  const H = 220;
  const pad = { l: 8, r: 8, t: 12, b: 8 };
  const n = band.p50.length;
  const max = Math.max(1, ...band.p90) * 1.05;
  const x = (i: number) => pad.l + (i / Math.max(1, n - 1)) * (W - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v / max) * (H - pad.t - pad.b);
  const line = (arr: number[]) => arr.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
  const area = `${line(band.p90)}${band.p10.map((_, i) => `L${x(n - 1 - i).toFixed(1)},${y(band.p10[n - 1 - i]).toFixed(1)}`).join('')}Z`;
  return (
    <figure className="fan">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${caption} Typical ending value ${formatShort(band.p50[n - 1])}.`}>
        {[0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1={pad.l} x2={W - pad.r} y1={pad.t + f * (H - pad.t - pad.b)} y2={pad.t + f * (H - pad.t - pad.b)} stroke="#E3E8EF" />
        ))}
        <path d={area} fill="#0F766E" opacity="0.14" />
        <path d={line(band.p10)} fill="none" stroke="#B45309" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={line(band.p90)} fill="none" stroke="#0F766E" strokeWidth="1.5" strokeDasharray="4 4" />
        <path d={line(band.p50)} fill="none" stroke="#0B2545" strokeWidth="3" />
      </svg>
      <div className="fan-axis"><span>{startLabel}</span><span>Typical at the end: <strong>{formatShort(band.p50[n - 1])}</strong></span><span>{endLabel}</span></div>
      <figcaption className="tiny">
        <span className="legend"><span className="key key-mid" /> Typical <span className="key key-good" /> Good case <span className="key key-bad" /> Bad case</span>
        <span>{caption}</span>
      </figcaption>
    </figure>
  );
}
