import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Logo } from './Logo';
import { CompanyLogo } from './CompanyLogo';
import { Calculators } from './Calculators';
import { Stocks } from './Stocks';
import { CasGuide } from './CasGuide';
import { ASSUMED_RETURN, HEALTH_SCORE, funds, overlaps, tax } from './data';
import { formatINR, formatShort, projection, totalCommission, totalValue, yearlyCommission } from './calc';
import { tourSteps, type Screen, type StockTab, type Tab } from './tour';

const TABS: { id: Tab; label: string }[] = [
  { id: 'fees', label: 'Hidden fees' },
  { id: 'overlap', label: 'Overlap' },
  { id: 'tax', label: 'Tax savings' },
  { id: 'family', label: 'Family safety' },
  { id: 'journal', label: 'Decision journal' },
];

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export default function App() {
  const [screen, setScreen] = useState<Screen>('home');
  const [tab, setTab] = useState<Tab>('fees');
  const [stockTab, setStockTab] = useState<StockTab>('index');
  const [years, setYears] = useState(20);
  const [tourStep, setTourStep] = useState<number | null>(null);
  const [panic, setPanic] = useState(false);
  const [kept, setKept] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  const touring = tourStep !== null;

  const goto = useCallback((s: Screen) => {
    window.clearTimeout(timer.current);
    setScreen(s);
  }, []);

  // Auto-advance from "analyzing" to the report — but not during the guided tour,
  // where the tour itself controls the pace.
  useEffect(() => {
    if (screen === 'analyzing' && !touring) {
      timer.current = window.setTimeout(() => setScreen('report'), 2400);
    }
    return () => window.clearTimeout(timer.current);
  }, [screen, touring]);

  // Scroll to top on screen change (outside the tour, which scrolls to its own target).
  useEffect(() => {
    if (!touring) window.scrollTo({ top: 0 });
  }, [screen, touring]);

  // Apply the current tour step: switch screen/tab, then highlight and scroll to its target.
  useEffect(() => {
    if (tourStep === null) return;
    const step = tourSteps[tourStep];
    setScreen(step.screen);
    if (step.tab) setTab(step.tab);
    if (step.stockTab) setStockTab(step.stockTab);
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        document.querySelectorAll('.tour-focus').forEach((el) => el.classList.remove('tour-focus'));
        const el = document.querySelector<HTMLElement>(`[data-tour="${step.target}"]`);
        if (!el) return;
        el.classList.add('tour-focus');
        const headerH = document.querySelector('header')?.getBoundingClientRect().height ?? 64;
        const top = el.getBoundingClientRect().top + window.scrollY - headerH - 16;
        window.scrollTo({ top: Math.max(0, top), behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
      }),
    );
    return () => cancelAnimationFrame(raf);
  }, [tourStep]);

  const endTour = () => {
    document.querySelectorAll('.tour-focus').forEach((el) => el.classList.remove('tour-focus'));
    setTourStep(null);
  };

  const startTour = () => {
    resetState();
    setTourStep(0);
  };

  const resetState = () => {
    setTab('fees');
    setStockTab('index');
    setYears(20);
    setPanic(false);
    setKept(false);
    setMapReady(false);
  };

  const restart = () => {
    endTour();
    resetState();
    goto('home');
  };

  const commission = totalCommission(funds);
  const total = totalValue(funds);
  const proj = projection(funds, ASSUMED_RETURN, years);
  const regularCount = funds.filter((f) => f.plan === 'Regular').length;
  const noNominee = funds.filter((f) => !f.nominee);
  const noNomineeValue = noNominee.reduce((s, f) => s + f.value, 0);
  const fundHouses = new Set(funds.map((f) => f.amc)).size;
  const taxFree = tax.exemptionLimit - tax.usedThisFy;
  const taxQualifying = tax.qualifying.reduce((s, q) => s + q.gain, 0);
  const bookable = Math.min(taxFree, taxQualifying);
  const taxAvoided = Math.round((bookable * tax.ltcgRatePct) / 100);

  const openTab = (t: Tab) => {
    setTab(t);
    requestAnimationFrame(() =>
      document.getElementById('details')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' }),
    );
  };

  return (
    <div className={touring ? 'app touring' : 'app'}>
      <header className="topbar">
        <div className="container topbar-inner">
          <button className="brand" onClick={restart} aria-label="WealthPilot home">
            <Logo size={34} />
            <span className="brand-tag">Portfolio Doctor</span>
          </button>
          <span className="header-credit" aria-label="By ThiruDhayalTechSupport">
            <span className="tiny">by</span> <CompanyLogo size={22} />
          </span>
          <div className="topbar-actions">
            <span className="pill pill-demo">Demo · sample data</span>
            <button className={screen === 'stocks' ? 'btn btn-outline btn-sm nav-calc active' : 'btn btn-outline btn-sm nav-calc'} onClick={() => { endTour(); goto('stocks'); }} aria-label="My stocks">
              <StocksIcon /> <span>Stocks</span>
            </button>
            <button className={screen === 'calc' ? 'btn btn-outline btn-sm nav-calc active' : 'btn btn-outline btn-sm nav-calc'} onClick={() => { endTour(); goto('calc'); }} aria-label="Reality calculators">
              <CalcIcon /> <span>Calculators</span>
            </button>
            {!touring && (
              <button className="btn btn-primary btn-sm tour-btn" onClick={startTour} aria-label="Play guided demo">
                <PlayIcon /> <span>Guided demo</span>
              </button>
            )}
            <button className="btn btn-ghost btn-sm icon-only" onClick={restart} aria-label="Restart demo" title="Restart demo">
              <RestartIcon />
            </button>
          </div>
        </div>
      </header>

      <main className="container main">
        {screen === 'home' && (
          <section className="stack-xl">
            <div className="hero" data-tour="hero">
              <span className="eyebrow">Free portfolio health check · India</span>
              <h1>Find the mistakes in your portfolio that quietly cost you money.</h1>
              <p className="lead">
                Upload one mutual fund statement. In 30 seconds see hidden fees, duplicate funds, tax you can save and
                family-safety gaps — in plain words.
              </p>
              <div className="cta-row">
                <button className="btn btn-primary btn-lg" onClick={startTour}>
                  <PlayIcon /> Play guided demo
                </button>
                <button className="btn btn-outline btn-lg" onClick={() => goto('upload')}>
                  Try it myself
                </button>
              </div>
              <ul className="trust">
                <li><ShieldIcon /> Statement read on your device</li>
                <li><LockIcon /> No passwords, no broker login</li>
                <li><CheckIcon /> No buy/sell tips</li>
              </ul>
              <div className="credit">
                <CompanyLogo size={56} showName={false} />
                <div>
                  <span className="tiny">A product concept by</span>
                  <strong>ThiruDhayal<span className="cl-accent">TechSupport</span></strong>
                  <span className="credit-tag">We code, you deliver</span>
                  <span className="credit-by">Prepared by <b>Dhinesh</b></span>
                </div>
              </div>
            </div>

            <div className="stats" data-tour="stats">
              <Stat value="102.5%" label="SIPs stopped vs started" note="More SIPs ended than began in Nov 2026, the second month in a row (AMFI data)." />
              <Stat value="0.5–1% / yr" label="Hidden cost of regular plans" note="Most retail money still sits in regular plans that pay commission every year." />
              <Stat value="₹3,811 Cr" label="Unclaimed mutual fund money" note="As of March 2026. Missing nominees are a major cause (SEBI)." />
            </div>

            <div className="calc-promo">
              <div className="stack-sm">
                <span className="eyebrow">Reality calculators</span>
                <h2 className="h2">Normal calculators say “₹1 crore”. We show what you will really get.</h2>
                <p className="muted">SIP, goal and retirement calculators that include fees, tax, inflation and 1,000 possible market futures — and the cost of panic-selling.</p>
              </div>
              <button className="btn btn-primary btn-lg" onClick={() => goto('calc')}><CalcIcon /> Open calculators</button>
            </div>

            <div className="calc-promo stocks-promo">
              <div className="stack-sm">
                <span className="eyebrow">For stock investors</span>
                <h2 className="h2">Are your stock picks beating a simple index fund?</h2>
                <p className="muted">Your real return vs the Nifty 50, your true exposure (direct + hidden inside your funds), your buying and selling habits, and company health in plain words.</p>
              </div>
              <button className="btn btn-primary btn-lg" onClick={() => goto('stocks')}><StocksIcon /> Check my stocks</button>
            </div>

            <div className="stack-md">
              <h2 className="h2">How it works</h2>
              <ol className="steps">
                <li><span className="step-num">1</span><div><strong>Get your free CAS</strong><p>From CAMS, KFintech or MF Central — one PDF with every fund you own.</p></div></li>
                <li><span className="step-num">2</span><div><strong>We read it on your phone</strong><p>Nothing is uploaded to our servers. PAN and folios are masked.</p></div></li>
                <li><span className="step-num">3</span><div><strong>Get your health report</strong><p>Every problem shows its rupee impact and the exact step to fix it.</p></div></li>
              </ol>
            </div>
          </section>
        )}

        {screen === 'upload' && (
          <section className="narrow stack-lg">
            <div className="stack-sm">
              <span className="eyebrow">Step 1 of 3</span>
              <h1 className="h1">Upload your mutual fund statement</h1>
              <p className="muted">Detailed CAS PDF from CAMS, KFintech or MF Central.</p>
            </div>
            <CasGuide />
            <label className="dropzone" htmlFor="cas" data-tour="dropzone">
              <UploadIcon />
              <strong>Tap to choose your CAS PDF</strong>
              <span className="muted small">Demo: any file loads the sample portfolio. Nothing is uploaded.</span>
              <input id="cas" type="file" accept="application/pdf,.pdf" className="sr-only" onChange={() => goto('analyzing')} />
            </label>
            <div className="divider"><span>or</span></div>
            <button className="btn btn-primary btn-lg btn-block" onClick={() => goto('analyzing')}>
              Use the sample statement
            </button>
            <div className="note">
              <LockIcon />
              <span>We never ask for your broker, bank or email password — only the PDF’s own password, which stays on this device. The PDF is read here and then discarded.</span>
            </div>
          </section>
        )}

        {screen === 'analyzing' && (
          <section className="narrow">
            <div className="card analyzing" data-tour="checks">
              <div className="analyzing-head">
                <span className="spinner" aria-hidden="true" />
                <div>
                  <span className="eyebrow">Step 2 of 3</span>
                  <h1 className="h2">Checking your portfolio…</h1>
                </div>
              </div>
              <ul className="checklist">
                <li><CheckIcon /> Read {funds.length} funds across {fundHouses} fund houses</li>
                <li><CheckIcon /> Matched the latest NAV for every scheme</li>
                <li><CheckIcon /> Compared regular vs direct plan costs</li>
                <li><CheckIcon /> Checked overlap with monthly fund disclosures</li>
                <li><CheckIcon /> Looked for tax-free gains and missing nominees</li>
              </ul>
              {!touring && (
                <button className="btn btn-outline" onClick={() => goto('report')}>Skip to report</button>
              )}
            </div>
          </section>
        )}

        {screen === 'calc' && <Calculators />}
        {screen === 'stocks' && <Stocks tab={stockTab} setTab={setStockTab} />}

        {screen === 'report' && (
          <section className="stack-lg">
            <div className="card summary" data-tour="score">
              <ScoreRing score={HEALTH_SCORE} />
              <div className="summary-text">
                <span className="eyebrow">Step 3 of 3 · Your health report</span>
                <h1 className="h1">Your {formatShort(total)} portfolio needs attention</h1>
                <p className="muted">
                  4 fixable problems found. Fixing hidden fees alone could keep about{' '}
                  <strong className="ink">{formatShort(proj.lost)}</strong> more in your pocket over {years} years.
                </p>
                <p className="tiny">Sample investor · statement dated 30 Nov 2026 · NAV as of 16 Dec 2026</p>
              </div>
            </div>

            <div className="findings" data-tour="findings">
              <Finding tone="warn" kicker="Hidden fees" value={`${formatINR(commission)} / yr`} note={`${regularCount} of ${funds.length} funds are regular plans`} onClick={() => openTab('fees')} />
              <Finding tone="warn" kicker="Duplicate funds" value={`${overlaps[0].pct}% overlap`} note="3 funds hold mostly the same stocks" onClick={() => openTab('overlap')} />
              <Finding tone="good" kicker="Tax you can save" value={`${formatINR(bookable)} tax-free`} note="Book gains before 31 March" onClick={() => openTab('tax')} />
              <Finding tone="warn" kicker="Family safety" value={`${noNominee.length} folios`} note="no nominee on record" onClick={() => openTab('family')} />
            </div>

            <div id="details" className="tabs" role="tablist" aria-label="Report details">
              {TABS.map((t) => (
                <button key={t.id} role="tab" aria-selected={tab === t.id} className={tab === t.id ? 'tab active' : 'tab'} onClick={() => setTab(t.id)}>
                  {t.label}
                </button>
              ))}
            </div>

            <div className="panel" data-tour="panel" role="tabpanel">
              {tab === 'fees' && (
                <div className="stack-md">
                  <PanelHead title={`You pay ${formatINR(commission)} a year in commission`} text="Regular and direct plans hold exactly the same stocks. The regular plan charges more every year to pay a distributor — for as long as you stay invested." />

                  <div className="card slider-card">
                    <label htmlFor="yrs" className="slider-label">
                      If you stay invested for <strong>{years} years</strong> <span className="muted">(assumed {Math.round(ASSUMED_RETURN * 100)}% a year)</span>
                    </label>
                    <input id="yrs" type="range" min={5} max={30} value={years} onChange={(e) => setYears(Number(e.target.value))} />
                    <div className="compare">
                      <CompareBar label="Same funds, direct plans" value={proj.direct} max={proj.direct} tone="good" />
                      <CompareBar label="Staying in regular plans" value={proj.regular} max={proj.direct} tone="neutral" />
                    </div>
                    <div className="lost">
                      <span>Money lost to fees</span>
                      <strong>{formatShort(proj.lost)}</strong>
                    </div>
                  </div>

                  <div className="table-wrap desktop-only">
                    <table className="table">
                      <thead>
                        <tr><th scope="col">Fund (sample)</th><th scope="col">Plan</th><th scope="col" className="num">Value</th><th scope="col" className="num">Extra cost</th><th scope="col" className="num">Commission / yr</th></tr>
                      </thead>
                      <tbody>
                        {funds.map((f) => (
                          <tr key={f.name}>
                            <th scope="row">{f.name} <span className="muted">· {f.amc}</span></th>
                            <td><PlanBadge plan={f.plan} /></td>
                            <td className="num">{formatINR(f.value)}</td>
                            <td className="num">{f.extraCostPct ? `${f.extraCostPct.toFixed(2)}%` : '—'}</td>
                            <td className={f.extraCostPct ? 'num warn-text strong' : 'num'}>{formatINR(yearlyCommission(f))}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr><th scope="row">Total</th><td></td><td className="num strong">{formatINR(total)}</td><td></td><td className="num warn-text strong">{formatINR(commission)}</td></tr>
                      </tfoot>
                    </table>
                  </div>

                  <ul className="fund-list mobile-only">
                    {funds.map((f) => (
                      <li key={f.name}>
                        <div>
                          <strong>{f.name}</strong>
                          <span className="muted small">{f.amc} · {formatINR(f.value)}</span>
                        </div>
                        <div className="fund-right">
                          <PlanBadge plan={f.plan} />
                          <span className={f.extraCostPct ? 'warn-text strong small' : 'small muted'}>{formatINR(yearlyCommission(f))}/yr</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                  <div className="note-list">
                    <strong>Before switching, the real app checks for you:</strong>
                    <ul>
                      <li>A switch is a sale + new purchase, so <b>capital-gains tax</b> may apply and the 12-month holding clock restarts.</li>
                      <li><b>ELSS</b> units still in their 3-year lock-in cannot be switched.</li>
                      <li>Exit load: AMFI has reportedly asked fund houses not to charge it on regular→direct switches — confirmed per fund before you act.</li>
                      <li>Since 1 Nov 2026 direct plans are the default on fund-house apps, but <b>existing regular units do not convert automatically</b>.</li>
                      <li>If your distributor gives you real advice, the commission may be worth it — that is your choice.</li>
                    </ul>
                  </div>
                </div>
              )}

              {tab === 'overlap' && (
                <div className="stack-md">
                  <PanelHead title="9 funds, but far fewer real choices" text="Overlap is the share of money two funds put into the same stocks, from each fund's latest monthly portfolio disclosure." />
                  <div className="card stack-md">
                    {overlaps.map((o) => (
                      <div key={o.a + o.b} className="overlap-row">
                        <div className="overlap-top">
                          <span>{o.a} <span className="muted">↔</span> {o.b}</span>
                          <strong>{o.pct}%</strong>
                        </div>
                        <div className="bar"><div className={o.pct >= 60 ? 'bar-fill warn' : o.pct >= 40 ? 'bar-fill mid' : 'bar-fill good'} style={{ width: `${o.pct}%` }} /></div>
                      </div>
                    ))}
                  </div>
                  <div className="tiles">
                    <Tile label="Top 10 stocks" value="41% of equity" note="Mostly the same large banks and IT names, held through 6 funds." />
                    <Tile label="Largest sector" value="Financials 33%" note="One sector drives a third of the equity money." />
                    <div className="tile tile-info"><strong>What this means</strong><p>Funds B, C and D behave almost alike. Fewer funds can make the portfolio simpler without changing its risk much.</p></div>
                  </div>
                </div>
              )}

              {tab === 'tax' && (
                <div className="stack-md">
                  <PanelHead title={`Book ${formatINR(bookable)} of gains this year — tax-free`} text="Long-term gains on equity funds are tax-free up to a yearly limit. Unused limit does not carry forward, so booking gains and reinvesting raises your cost price for free." />
                  <div className="tiles four">
                    <Tile label="Yearly tax-free limit" value={formatINR(tax.exemptionLimit)} />
                    <Tile label="Already used this year" value={formatINR(tax.usedThisFy)} note="Includes gains from shares sold — the limit is shared." />
                    <Tile label="Can still book tax-free" value={formatINR(bookable)} tone="good" />
                    <Tile label={`Future tax avoided (${tax.ltcgRatePct}%)`} value={`≈ ${formatINR(taxAvoided)}`} tone="good" />
                  </div>
                  <div className="card stack-sm">
                    <strong>Units that qualify (held over 12 months, no exit load)</strong>
                    <ul className="plain">
                      {tax.qualifying.map((q) => (
                        <li key={q.fund}>{q.fund} — {q.units} units · gain {formatINR(q.gain)}</li>
                      ))}
                    </ul>
                    <p className="warn-text small strong">ELSS Tax Saver (H): each SIP instalment has its own 3-year lock-in, so recent units are excluded.</p>
                    <p className="small muted">Units are redeemed oldest-first (FIFO), so only units held over 12 months are sold. Units bought in the last 12 months would be short-term and are left alone.</p>
                    <p className="tiny">Deadline: 31 March 2027. Applies to equity-oriented funds only (debt funds get no such exemption). Based on Income-tax Act 2025, Section 198 (earlier Sec. 112A) as reported; the live product will cite the official rule.</p>
                  </div>
                </div>
              )}

              {tab === 'family' && (
                <div className="stack-md">
                  <PanelHead title="If something happened to you, could your family find this money?" />
                  <ul className="card checks">
                    <li><span className="dot warn">!</span><div><strong>No nominee on record in {noNominee.length} older folios — {formatINR(noNomineeValue)}</strong><p>{noNominee.map((f) => f.name).join(', ')}. These were opened before Sep 2026, so they are not frozen — but if something happens to you, your family faces a slow legal claim process. Add a nominee (or formally opt out) on MF Central in about 5 minutes.</p></div></li>
                    <li><span className="dot warn">!</span><div><strong>Different email on 1 folio</strong><p>Multi Cap Fund (A) uses an older email than your other folios — you may miss statements and alerts.</p></div></li>
                    <li><span className="dot good"><CheckIcon /></span><div><strong>KYC is valid on all folios</strong><p>No action needed.</p></div></li>
                  </ul>
                  <p className="tiny">How we check: single-holder folios as shown in your CAS. Joint folios (nominee optional) and units held in a demat account (nominee is set on the demat account) are flagged separately. Recent nominee changes can take time to appear in the CAS, so confirm on MF Central.</p>
                  <div className="callout">
                    <div>
                      <strong>Family Money Map</strong>
                      <p>One page listing every fund house, folio and nominee — and what your family should do, step by step.</p>
                    </div>
                    <button className="btn btn-primary" onClick={() => setMapReady(true)} disabled={mapReady}>
                      {mapReady ? 'Map ready ✓' : 'Create my Family Money Map'}
                    </button>
                  </div>
                </div>
              )}

              {tab === 'journal' && (
                <div className="stack-md">
                  <PanelHead title="Decision journal" text="Write down why you invest. When markets fall, WealthPilot shows you your own reasons before you act." />
                  <div className="tiles two">
                    <div className="card stack-sm">
                      <span className="tiny">Small Cap Fund (F) · SIP ₹5,000 · written 4 Jan 2025</span>
                      <strong>Why I invest</strong>
                      <p className="quote">“For my daughter’s college in 2038. I expect two or three falls of 20% or more before then.”</p>
                      <strong>I’ll review only if</strong>
                      <p className="quote">“It trails its category for 3 years in a row.”</p>
                    </div>
                    <div className="card stack-sm">
                      <span className="tiny">Your track record</span>
                      <div className="big-num">{kept ? '5 of 6' : '4 of 5'}</div>
                      <p className="muted">times you stuck to your plan during a market fall.</p>
                    </div>
                  </div>
                  {!panic && !kept && (
                    <button className="btn btn-warn btn-lg" onClick={() => setPanic(true)}>
                      Market fell 12% — should I stop my SIP?
                    </button>
                  )}
                  {panic && (
                    <div className="card panic stack-sm">
                      <strong className="h3">Before you decide, here is what you wrote:</strong>
                      <p className="quote">“For my daughter’s college in 2038. I expect two or three falls of 20% or more before then.”</p>
                      <p>Your review rule: trails its category 3 years in a row. <strong>Current status: trailed 0 of the last 3 years.</strong></p>
                      <div className="cta-row">
                        <button className="btn btn-primary" onClick={() => { setPanic(false); setKept(true); }}>Keep my SIP running</button>
                        <button className="btn btn-outline" onClick={() => setPanic(false)}>I still want to review it</button>
                      </div>
                    </div>
                  )}
                  {kept && (
                    <div className="callout good"><CheckIcon /><span>Logged. Your SIP keeps running — we’ll remind you of this moment at the next fall.</span></div>
                  )}
                </div>
              )}
            </div>
          </section>
        )}

        <footer className="footer">
          <div className="footer-brand">
            <CompanyLogo size={30} />
            <span className="small">Prepared by <b>Dhinesh</b> · © 2026 ThiruDhayalTechSupport · <i>We code, you deliver</i></span>
          </div>
          <p>WealthPilot Portfolio Doctor — prototype with sample data. WealthPilot states facts about your own portfolio; it does not recommend buying or selling any security. Not investment, tax or legal advice.</p>
        </footer>
      </main>

      {touring && tourStep !== null && (
        <TourCard
          step={tourStep}
          total={tourSteps.length}
          title={tourSteps[tourStep].title}
          body={tourSteps[tourStep].body}
          onBack={() => setTourStep(Math.max(0, tourStep - 1))}
          onNext={() => (tourStep < tourSteps.length - 1 ? setTourStep(tourStep + 1) : endTour())}
          onRestart={() => { resetState(); setTourStep(0); }}
          onClose={endTour}
        />
      )}
    </div>
  );
}

/* ---------- small components ---------- */

function TourCard(props: {
  step: number; total: number; title: string; body: string;
  onBack: () => void; onNext: () => void; onRestart: () => void; onClose: () => void;
}) {
  const last = props.step === props.total - 1;
  const nextRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { nextRef.current?.focus({ preventScroll: true }); }, [props.step]);
  return (
    <aside className="tour" role="dialog" aria-live="polite" aria-label="Guided demo">
      <div className="tour-top">
        <span className="tour-count">Step {props.step + 1} of {props.total}</span>
        <button className="tour-x" onClick={props.onClose} aria-label="Exit guided demo"><CloseIcon /></button>
      </div>
      <div className="tour-progress" aria-hidden="true"><div style={{ width: `${((props.step + 1) / props.total) * 100}%` }} /></div>
      <h2>{props.title}</h2>
      <p>{props.body}</p>
      {(props.step === 0 || last) && (
        <div className="tour-credit">
          <CompanyLogo size={26} onDark showName={false} />
          <span>Prepared by <b>Dhinesh</b> · ThiruDhayalTechSupport</span>
        </div>
      )}
      <div className="tour-actions">
        {last ? (
          <button className="btn btn-outline" onClick={props.onRestart}>Watch again</button>
        ) : (
          <button className="btn btn-outline" onClick={props.onBack} disabled={props.step === 0}>Back</button>
        )}
        <button ref={nextRef} className="btn btn-primary" onClick={props.onNext}>
          {last ? 'Explore freely' : 'Next →'}
        </button>
      </div>
    </aside>
  );
}

function Stat({ value, label, note }: { value: string; label: string; note: string }) {
  return (
    <div className="card stat">
      <div className="stat-value">{value}</div>
      <strong>{label}</strong>
      <p className="muted small">{note}</p>
    </div>
  );
}

function Finding({ tone, kicker, value, note, onClick }: { tone: 'warn' | 'good'; kicker: string; value: string; note: string; onClick: () => void }) {
  return (
    <button className={`card finding ${tone}`} onClick={onClick}>
      <span className="finding-kicker">{kicker}</span>
      <span className="finding-value">{value}</span>
      <span className="muted small">{note}</span>
      <span className="finding-link">View details →</span>
    </button>
  );
}

function PanelHead({ title, text }: { title: string; text?: string }) {
  return (
    <div className="stack-sm">
      <h2 className="h2">{title}</h2>
      {text && <p className="muted max">{text}</p>}
    </div>
  );
}

function Tile({ label, value, note, tone }: { label: string; value: string; note?: string; tone?: 'good' }) {
  return (
    <div className="card tile">
      <span className="tiny">{label}</span>
      <span className={tone === 'good' ? 'tile-value good-text' : 'tile-value'}>{value}</span>
      {note && <p className="muted small">{note}</p>}
    </div>
  );
}

function PlanBadge({ plan }: { plan: 'Regular' | 'Direct' }) {
  return <span className={plan === 'Direct' ? 'badge good' : 'badge warn'}>{plan}</span>;
}

function CompareBar({ label, value, max, tone }: { label: string; value: number; max: number; tone: 'good' | 'neutral' }) {
  return (
    <div className="cbar">
      <div className="cbar-top"><span>{label}</span><strong>{formatShort(value)}</strong></div>
      <div className="bar tall"><div className={tone === 'good' ? 'bar-fill good' : 'bar-fill neutral'} style={{ width: `${(value / max) * 100}%` }} /></div>
    </div>
  );
}

function ScoreRing({ score }: { score: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <svg className="ring" width="140" height="140" viewBox="0 0 132 132" role="img" aria-label={`Portfolio health score ${score} out of 100`}>
      <circle cx="66" cy="66" r={r} fill="none" stroke="#E5EAF0" strokeWidth="12" />
      <circle cx="66" cy="66" r={r} fill="none" stroke="#B45309" strokeWidth="12" strokeLinecap="round" strokeDasharray={`${(score / 100) * c} ${c}`} transform="rotate(-90 66 66)" />
      <text x="66" y="68" textAnchor="middle" fontSize="38" fontWeight="800" fill="#0B2545">{score}</text>
      <text x="66" y="90" textAnchor="middle" fontSize="12" fill="#52607A">out of 100</text>
    </svg>
  );
}

/* ---------- icons (inline stroke SVG) ---------- */
const I = (d: ReactNode, size = 18) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{d}</svg>
);
const PlayIcon = () => I(<path d="M7 4.5v15l12-7.5z" fill="currentColor" stroke="none" />, 16);
const RestartIcon = () => I(<><path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" /></>);
const CheckIcon = () => I(<path d="M5 12.5l4.5 4.5L19 7.5" />, 16);
const LockIcon = () => I(<><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>, 16);
const ShieldIcon = () => I(<path d="M12 3l8 3v6c0 4.5-3.4 8.3-8 9-4.6-.7-8-4.5-8-9V6z" />, 16);
const CalcIcon = () => I(<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h2M14 11h2M8 15h2M14 15h2" /></>, 16);
const StocksIcon = () => I(<><path d="M4 4v16h16" /><path d="M8 15l4-4 3 3 5-6" /></>, 16);
const CloseIcon = () => I(<path d="M6 6l12 12M18 6L6 18" />);
const UploadIcon = () => I(<><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" /></>, 40);
