import { useId } from 'react';

interface AppLogoProps {
  className?: string;
}

/**
 * Miniature 3D glossy iOS Liquid Glass suitcase app mark for Don't Trip,
 * matching the adaptive Light/Dark 3D glossy PWA app icons.
 */
export function AppLogo({ className = 'h-6 w-6' }: AppLogoProps) {
  const uid = useId();
  const bgId = `${uid}-bg`;
  const caseId = `${uid}-case`;
  const glossId = `${uid}-gloss`;
  const clipId = `${uid}-clip`;

  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="100%" stopColor="#DDE3F0" />
        </linearGradient>
        <linearGradient id={caseId} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0%" stopColor="#4B91FF" />
          <stop offset="50%" stopColor="#2563EB" />
          <stop offset="100%" stopColor="#143280" />
        </linearGradient>
        <linearGradient id={glossId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.6" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
        <clipPath id={clipId}>
          <rect x="8.5" y="10.8" width="19" height="17.2" rx="4" />
        </clipPath>
      </defs>

      {/* Glossy iOS Squircle Backdrop */}
      <rect
        x="1"
        y="1"
        width="34"
        height="34"
        rx="8.5"
        fill={`url(#${bgId})`}
        stroke="rgba(0,0,0,0.08)"
        strokeWidth="0.75"
      />
      {/* Metallic Handle */}
      <path
        d="M14 11V8.4C14 7.1 15 6.2 16.3 6.2H19.7C21 6.2 22 7.1 22 8.4V11"
        stroke="#64748B"
        strokeWidth="2.1"
        strokeLinecap="round"
      />
      {/* Wheel nubs */}
      <rect x="11.2" y="27.2" width="2.8" height="2.4" rx="1.1" fill="#1E293B" />
      <rect x="22" y="27.2" width="2.8" height="2.4" rx="1.1" fill="#1E293B" />
      {/* 3D Sculpted Cobalt Suitcase */}
      <rect x="8.5" y="10.8" width="19" height="17.2" rx="4" fill={`url(#${caseId})`} />
      <g clipPath={`url(#${clipId})`}>
        <ellipse cx="18" cy="10.2" rx="13" ry="8" fill={`url(#${glossId})`} />
        <rect x="12.4" y="13.6" width="1.6" height="11.6" rx="0.8" fill="#FFFFFF" fillOpacity="0.34" />
        <rect x="17.2" y="13.6" width="1.6" height="11.6" rx="0.8" fill="#FFFFFF" fillOpacity="0.34" />
        <rect x="22" y="13.6" width="1.6" height="11.6" rx="0.8" fill="#FFFFFF" fillOpacity="0.34" />
        <rect x="24.5" y="17.8" width="2.2" height="3.2" rx="0.6" fill="#EF4444" />
      </g>
      <rect
        x="8.7"
        y="11"
        width="18.6"
        height="16.8"
        rx="3.8"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="0.6"
      />
    </svg>
  );
}
