type Props = { size?: number; showName?: boolean; onDark?: boolean };

/** ThiruDhayalTechSupport mark: "TD" monogram in a rounded badge with a support spark. */
export function CompanyLogo({ size = 28, showName = true, onDark = false }: Props) {
  return (
    <span className="company-logo">
      <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="ThiruDhayalTechSupport logo">
        <rect x="1" y="1" width="38" height="38" rx="10" fill={onDark ? '#FFFFFF' : '#1E293B'} />
        <text x="20" y="26.5" textAnchor="middle" fontFamily="Inter, system-ui, sans-serif" fontSize="17" fontWeight="800" letterSpacing="-0.5" fill={onDark ? '#1E293B' : '#FFFFFF'}>TD</text>
        <circle cx="32" cy="8" r="4.5" fill="#F59E0B" stroke={onDark ? '#FFFFFF' : '#1E293B'} strokeWidth="2" />
      </svg>
      {showName && (
        <span className="company-name">
          ThiruDhayal<span>TechSupport</span>
        </span>
      )}
    </span>
  );
}
