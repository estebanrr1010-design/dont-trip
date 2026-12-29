interface AppLogoProps {
  className?: string;
}

/**
 * Minimalist geometric suitcase app mark for Don't Trip.
 * Matches public/icon.svg cleanly for UI chrome and PWA icons.
 */
export function AppLogo({ className = 'h-6 w-6' }: AppLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {/* Single subtle arched handle */}
      <path
        d="M12.5 8.5V6.6C12.5 5.72 13.22 5 14.1 5H17.9C18.78 5 19.5 5.72 19.5 6.6V8.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Subtle wheel nubs */}
      <rect x="10.2" y="25.6" width="2.1" height="2" rx="0.9" fill="currentColor" fillOpacity="0.65" />
      <rect x="19.7" y="25.6" width="2.1" height="2" rx="0.9" fill="currentColor" fillOpacity="0.65" />
      {/* Sleek rounded suitcase body */}
      <rect x="7.5" y="8.2" width="17" height="17.8" rx="4" fill="currentColor" />
      {/* Three delicate vertical polycarbonate ribs */}
      <rect x="11.5" y="11.2" width="1.15" height="11.8" rx="0.575" fill="#FFFFFF" fillOpacity="0.28" />
      <rect x="15.425" y="11.2" width="1.15" height="11.8" rx="0.575" fill="#FFFFFF" fillOpacity="0.28" />
      <rect x="19.35" y="11.2" width="1.15" height="11.8" rx="0.575" fill="#FFFFFF" fillOpacity="0.28" />
    </svg>
  );
}
