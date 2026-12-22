/**
 * NAJA's own mark: an eight-pointed geometric star (two squares, one turned 45°)
 * with the letter ن inside. Drawn here, not traced from anyone else's logo.
 */
export function Logo({ size = 36, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 48 48"
      role="img"
      aria-label="نَجا"
      className={className}
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0" y="0" width="48" height="48" rx="12" fill="currentColor" opacity="0.12" />
      <rect x="9.5" y="9.5" width="29" height="29" rx="4" stroke="currentColor" strokeWidth="1.6" opacity="0.55" />
      <rect
        x="9.5"
        y="9.5"
        width="29"
        height="29"
        rx="4"
        stroke="currentColor"
        strokeWidth="1.6"
        opacity="0.55"
        transform="rotate(45 24 24)"
      />
      <path
        d="M18.4 30.5c0 1.9 1.5 3.2 3.6 3.2h8.2"
        stroke="currentColor"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="21.2" cy="20.4" r="1.7" fill="currentColor" />
    </svg>
  );
}
