import { useId } from 'react';

interface AppLogoProps {
  className?: string;
}

/**
 * Minimalist Apple HIG satin-titanium geometric suitcase app icon for Don't Trip.
 * Matches the transparent iOS 18+ adaptive Home Screen icon and adapts its squircle tile
 * cleanly between Apple Light and Dark appearances via prefers-color-scheme.
 */
export function AppLogo({ className = 'h-6 w-6' }: AppLogoProps) {
  const uid = useId();
  const safeId = uid.replace(/[^a-zA-Z0-9_-]/g, '');
  const bgL = `${safeId}-bgl`;
  const bgD = `${safeId}-bgd`;
  const shellId = `${safeId}-sh`;
  const handleId = `${safeId}-hd`;
  const glossId = `${safeId}-gl`;
  const clipId = `${safeId}-clip`;
  const lightCls = `dt-l-${safeId}`;
  const darkCls = `dt-d-${safeId}`;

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
        <linearGradient id={shellId} x1="0.12" y1="0" x2="0.88" y2="1">
          <stop offset="0%" stopColor="#A6AEBE" />
          <stop offset="40%" stopColor="#757E90" />
          <stop offset="100%" stopColor="#353C4A" />
        </linearGradient>
        <linearGradient id={handleId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9AA2B2" />
          <stop offset="100%" stopColor="#464E5E" />
        </linearGradient>
        <linearGradient id={glossId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.62" />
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

      {/* Adaptive Light / Dark Apple Squircle Tile */}
      <rect
        className={lightCls}
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="8.5"
        fill={`url(#${bgL})`}
        stroke="rgba(0,0,0,0.09)"
        strokeWidth="0.75"
      />
      <rect
        className={darkCls}
        x="0.75"
        y="0.75"
        width="34.5"
        height="34.5"
        rx="8.5"
        fill={`url(#${bgD})`}
        stroke="rgba(255,255,255,0.16)"
        strokeWidth="0.75"
      />

      {/* Minimal Sculpted Satin-Titanium Suitcase */}
      <path
        d="M13.8 12.2V9.5C13.8 8 15 6.8 16.5 6.8H19.5C21 6.8 22.2 8 22.2 9.5V12.2"
        stroke={`url(#${handleId})`}
        strokeWidth="1.9"
        strokeLinecap="round"
      />
      <rect x="7.6" y="11.8" width="20.8" height="16" rx="3.8" fill={`url(#${shellId})`} />
      <g clipPath={`url(#${clipId})`}>
        <ellipse cx="18" cy="10.8" rx="13.8" ry="7.4" fill={`url(#${glossId})`} />
        <rect x="13.1" y="14.8" width="1.1" height="10" rx="0.55" fill="#1E2430" fillOpacity="0.34" />
        <rect x="21.8" y="14.8" width="1.1" height="10" rx="0.55" fill="#1E2430" fillOpacity="0.34" />
      </g>
      <rect
        x="7.8"
        y="12"
        width="20.4"
        height="15.6"
        rx="3.6"
        stroke="#FFFFFF"
        strokeOpacity="0.62"
        strokeWidth="0.5"
      />
    </svg>
  );
}
