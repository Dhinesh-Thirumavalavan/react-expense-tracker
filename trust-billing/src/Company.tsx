/** ThiruDhayalTechSupport mark, the same vector as in wealthpilot-demo. */
export function Company({ size = 20 }: { size?: number }) {
  return (
    <span className="company">
      <svg width={size} height={size} viewBox="-48 -100 520 520" aria-hidden="true">
        <rect x="-48" y="-100" width="520" height="520" rx="118" fill="#161C2A" />
        <polyline points="148,32 40,130 148,228" fill="none" stroke="#169294" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
        <polyline points="282,32 390,130 282,228" fill="none" stroke="#169294" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M232 18 H270 L226 120 L296 128 L166 306 L206 172 L158 166 Z" fill="#F59328" stroke="#F59328" strokeWidth="6" strokeLinejoin="round" />
      </svg>
      <span>ThiruDhayal<span>TechSupport</span></span>
    </span>
  );
}
