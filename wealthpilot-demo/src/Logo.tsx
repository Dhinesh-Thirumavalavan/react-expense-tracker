type Props = { size?: number; showWordmark?: boolean; light?: boolean };

/** WealthPilot brand mark: a rising path that turns into a "go" arrow — growth with direction. */
export function Logo({ size = 36, showWordmark = true, light = false }: Props) {
  return (
    <span className="logo">
      <svg width={size} height={size} viewBox="0 0 40 40" role="img" aria-label="WealthPilot logo">
        <rect width="40" height="40" rx="11" fill={light ? '#FFFFFF' : '#0B2545'} />
        <path d="M9 27l7-7 5 4 9.5-10" fill="none" stroke={light ? '#0F766E' : '#5EEAD4'} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M24.5 13.5h6.5v6.5" fill="none" stroke={light ? '#0F766E' : '#5EEAD4'} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      {showWordmark && (
        <span className="logo-word">
          Wealth<span>Pilot</span>
        </span>
      )}
    </span>
  );
}
