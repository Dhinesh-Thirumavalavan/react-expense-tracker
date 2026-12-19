import { useState } from 'react';

type Source = 'cams' | 'mfc';

const ExternalLink = ({ href, children }: { href: string; children: string }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" className="ext-link">
    {children} <span aria-hidden="true">↗</span>
  </a>
);

/** First-time help: where to get the free CAS PDF, step by step. */
export function CasGuide() {
  const [open, setOpen] = useState(false);
  const [source, setSource] = useState<Source>('cams');
  return (
    <div className="cas-guide card" data-tour="cas-guide">
      <button className="cas-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span className="cas-q" aria-hidden="true">?</span>
        <span className="cas-toggle-text">
          <strong>First time? Get your CAS PDF free in 5 minutes</strong>
          <span className="muted small">Step-by-step, with the official links</span>
        </span>
        <span className={open ? 'chev open' : 'chev'} aria-hidden="true">▾</span>
      </button>

      {open && (
        <div className="stack-md cas-body">
          <p className="muted small">
            A CAS (Consolidated Account Statement) lists <strong className="ink">all your mutual funds from every fund house</strong> in one PDF. It is free and
            comes from the official registrars, not from us.
          </p>

          <div className="tabs" role="tablist" aria-label="Where to get it">
            <button role="tab" aria-selected={source === 'cams'} className={source === 'cams' ? 'tab active' : 'tab'} onClick={() => setSource('cams')}>
              A · Email (CAMS)
            </button>
            <button role="tab" aria-selected={source === 'mfc'} className={source === 'mfc' ? 'tab active' : 'tab'} onClick={() => setSource('mfc')}>
              B · Mobile OTP (MF Central)
            </button>
          </div>

          {source === 'cams' ? (
            <ol className="cas-steps">
              <li>Open <ExternalLink href="https://www.camsonline.com/">camsonline.com</ExternalLink> and go to the investor statements section. Choose the <strong>Consolidated Account Statement (CAS)</strong> option that covers <strong>CAMS + KFintech</strong>, so every fund house is included.</li>
              <li>Statement type: <strong>Detailed</strong>. Period: <strong>Specific period</strong>, from the earliest date allowed until today. Folios with zero balance: <strong>include them</strong>.</li>
              <li>Enter your <strong>PAN</strong> and the <strong>email ID registered with your mutual funds</strong>.</li>
              <li>Create a <strong>PDF password</strong>. This only locks the file — do not use your email password. Note it down.</li>
              <li>The PDF arrives by email, usually within an hour. Check the Spam / Promotions folder too.</li>
              <li>Come back here and upload it. You will type the PDF password on your phone; it never leaves your device.</li>
            </ol>
          ) : (
            <ol className="cas-steps">
              <li>Open <ExternalLink href="https://www.mfcentral.com/">mfcentral.com</ExternalLink> (run by CAMS and KFintech together) and log in with your <strong>PAN</strong> and the <strong>OTP sent to your registered mobile</strong>.</li>
              <li>Find the <strong>CAS / Statement</strong> option in the menu.</li>
              <li>Choose a <strong>detailed</strong> statement and the full period.</li>
              <li>Download the PDF, or receive it by email — the site shows which. Note the password it tells you to use.</li>
              <li>Come back here and upload it.</li>
            </ol>
          )}

          <div className="note-list">
            <strong>Stuck?</strong>
            <ul>
              <li><strong>No email came?</strong> Your email may not be registered with your funds. Use option B with your mobile, or update your email on MF Central first.</li>
              <li><strong>PDF won’t open?</strong> Use the password you created in step 4 (option A) or the one shown on the site (option B).</li>
              <li><strong>Got only one fund house?</strong> You picked a single-registrar statement. Request the CAMS + KFintech CAS again.</li>
              <li><strong>Also have shares?</strong> If you have a demat account, NSDL or CDSL already emails you a CAS for your shares — search your inbox for “CAS”. The full app will read that too.</li>
            </ul>
          </div>
          <p className="tiny">Menu names on these sites change from time to time; look for “Consolidated Account Statement” or “CAS”. Also available on <ExternalLink href="https://mfs.kfintech.com/">mfs.kfintech.com</ExternalLink>.</p>
        </div>
      )}
    </div>
  );
}
