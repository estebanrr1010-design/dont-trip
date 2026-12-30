import { useId } from 'react';

interface AppLogoProps {
  className?: string;
}

/**
 * Minimalist Apple HIG geometric suitcase app icon for Don't Trip.
 * Automatically adapts between Apple Light (ceramic white + sculpted Space-Black anodized shell)
 * and Apple Dark (obsidian glass + luminous satin titanium-silver shell) via prefers-color-scheme.
 */
export function AppLogo({ className = 'h-6 w-6' }: AppLogoProps) {
  const uid = useId();
  const bgL = `${uid}-bgl`;
  const bgD = `${uid}-bgd`;
  const caseL = `${uid}-cl`;
  const caseD = `${uid}-cd`;
  const glossL = `${uid}-gl`;
  const glossD = `${uid}-gd`;
  const clipId = `${uid}-clip`;
  const lightCls = `dt-l-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const darkCls = `dt-d-${uid.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgL} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#EAEDF3" />
        </linearGradient>
        <linearGradient id={bgD} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#2A2C35" />
          <stop offset="100%" stopColor="#121318" />
        </linearGradient>
        <linearGradient id={caseL} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#3B3E47" />
          <stop offset="45%" stopColor="#22242B" />
          <stop offset="100%" stopColor="#111216" />
        </linearGradient>
        <linearGradient id={caseD} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="50%" stopColor="#E6E9F0" />
          <stop offset="100%" stopColor="#C4CAD6" />
        </linearGradient>
        <linearGradient id={glossL} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.3" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <linearGradient id={glossD} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.65" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="7.6" y="11.8" width="20.8" height="16" rx="3.8" />
        </clipPath>
      </defs>

      <style>{`
        .${lightCls} { opacity: 1; }
        .${darkCls} { opacity: 0; }
        @media (prefers-color-scheme: dark) {
          .${lightCls} { opacity: 0; }
          .${darkCls} { opacity: 1; }
        }
      `}</style>

      {/* Light Theme Tile */}
      <g className={lightCls}>
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="8.5"
          fill={`url(#${bgL})`}
          stroke="rgba(0,0,0,0.09)"
          strokeWidth="0.75"
        />
        <path
          d="M13.8 12.2V9.5C13.8 8 15 6.8 16.5 6.8H19.5C21 6.8 22.2 8 22.2 9.5V12.2"
          stroke="#252830"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect x="7.6" y="11.8" width="20.8" height="16" rx="3.8" fill={`url(#${caseL})`} />
        <g clipPath={`url(#${clipId})`}>
          <ellipse cx="18" cy="10.8" rx="13.8" ry="7.4" fill={`url(#${glossL})`} />
          <rect x="13.1" y="14.8" width="1.1" height="10" rx="0.55" fill="#000000" fillOpacity="0.32" />
          <rect x="21.8" y="14.8" width="1.1" height="10" rx="0.55" fill="#000000" fillOpacity="0.32" />
        </g>
        <rect
          x="7.8"
          y="12"
          width="20.4"
          height="15.6"
          rx="3.6"
          stroke="#FFFFFF"
          strokeOpacity="0.2"
          strokeWidth="0.5"
        />
      </g>

      {/* Dark Theme Tile */}
      <g className={darkCls}>
        <rect
          x="0.75"
          y="0.75"
          width="34.5"
          height="34.5"
          rx="8.5"
          fill={`url(#${bgD})`}
          stroke="rgba(255,255,255,0.16)"
          strokeWidth="0.75"
        />
        <path
          d="M13.8 12.2V9.5C13.8 8 15 6.8 16.5 6.8H19.5C21 6.8 22.2 8 22.2 9.5V12.2"
          stroke="#E4E7EF"
          strokeWidth="1.8"
          strokeLinecap="round"
        />
        <rect x="7.6" y="11.8" width="20.8" height="16" rx="3.8" fill={`url(#${caseD})`} />
        <g clipPath={`url(#${clipId})`}>
          <ellipse cx="18" cy="10.8" rx="13.8" ry="7.4" fill={`url(#${glossD})`} />
          <rect x="13.1" y="14.8" width="1.1" height="10" rx="0.55" fill="#475569" fillOpacity="0.28" />
          <rect x="21.8" y="14.8" width="1.1" height="10" rx="0.55" fill="#475569" fillOpacity="0.28" />
        </g>
        <rect
          x="7.8"
          y="12"
          width="20.4"
          height="15.6"
          rx="3.6"
          stroke="#FFFFFF"
          strokeOpacity="0.7"
          strokeWidth="0.5"
        />
      </g>
    </svg>
  );
}
