type Props = { size?: number; showName?: boolean; onDark?: boolean };

/**
 * ThiruDhayalTechSupport mark — teal code brackets with an orange lightning bolt,
 * redrawn as vector from the official logo (bg #161C2A, teal #169294, orange #F59328).
 */
export function CompanyMark({ size = 28 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="-48 -100 520 520" role="img" aria-label="ThiruDhayalTechSupport logo">
      <rect x="-48" y="-100" width="520" height="520" rx="118" fill="#161C2A" />
      <polyline points="148,32 40,130 148,228" fill="none" stroke="#169294" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
      <polyline points="282,32 390,130 282,228" fill="none" stroke="#169294" strokeWidth="44" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M232 18 H270 L226 120 L296 128 L166 306 L206 172 L158 166 Z" fill="#F59328" stroke="#F59328" strokeWidth="6" strokeLinejoin="round" />
    </svg>
  );
}

export function CompanyLogo({ size = 28, showName = true, onDark = false }: Props) {
  return (
    <span className="company-logo">
      <CompanyMark size={size} />
      {showName && (
        <span className={onDark ? 'company-name on-dark' : 'company-name'}>
          ThiruDhayal<span>TechSupport</span>
        </span>
      )}
    </span>
  );
}
