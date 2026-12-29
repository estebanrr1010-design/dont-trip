import type { AssetCategory } from '../../types';

interface ItemThumbnailProps {
  category: AssetCategory;
  selected?: boolean;
}

/**
 * Colorful, studio-lit miniature product picture thumbnails shown next to every item
 * on the Setup item picker screen so users visually recognize each item at a glance.
 */
export function ItemThumbnail({ category, selected = false }: ItemThumbnailProps) {
  const bg = selected ? 'bg-white/15 ring-1 ring-white/20' : 'bg-[#F3F4F8] ring-1 ring-black/[0.05]';

  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${bg}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 40 40" className="h-8 w-8" fill="none" xmlns="http://www.w3.org/2000/svg">
        {renderCategoryArtwork(category)}
      </svg>
    </span>
  );
}

function renderCategoryArtwork(category: AssetCategory) {
  switch (category) {
    case 'passport':
      return (
        <>
          <rect x="10" y="6" width="20" height="28" rx="3.2" fill="#1E3A8A" />
          <rect x="10" y="6" width="3.5" height="28" rx="1.5" fill="#172554" />
          <rect x="15" y="10.5" width="11" height="2" rx="1" fill="#FACC15" />
          <circle cx="20.5" cy="20" r="5" stroke="#FACC15" strokeWidth="1.5" />
          <ellipse cx="20.5" cy="20" rx="2.4" ry="5" stroke="#FACC15" strokeWidth="1.1" />
          <line x1="15.5" y1="20" x2="25.5" y2="20" stroke="#FACC15" strokeWidth="1.1" />
          <rect x="17" y="28" width="7" height="3.2" rx="0.8" stroke="#FACC15" strokeWidth="1.1" />
        </>
      );
    case 'wallet':
      return (
        <>
          <rect x="8" y="11" width="22" height="16" rx="3" fill="#0EA5E9" />
          <rect x="7" y="14" width="25" height="17" rx="3.5" fill="#9A5B32" />
          <rect x="7" y="14" width="25" height="17" rx="3.5" stroke="#6B3B1E" strokeWidth="1.2" />
          <rect x="23" y="19.5" width="10" height="6" rx="2" fill="#7C4524" />
          <circle cx="26.5" cy="22.5" r="1.5" fill="#FACC15" />
        </>
      );
    case 'keys':
      return (
        <>
          <circle cx="14" cy="14" r="5.5" stroke="#D97706" strokeWidth="2.4" />
          <rect x="18" y="12.5" width="14" height="3" rx="1.5" fill="#94A3B8" />
          <rect x="25" y="15.5" width="2.5" height="4" rx="0.8" fill="#94A3B8" />
          <rect x="29" y="15.5" width="2.5" height="3" rx="0.8" fill="#94A3B8" />
          <rect x="9" y="20" width="9" height="13" rx="4.5" fill="#EF4444" />
          <circle cx="13.5" cy="24" r="1.6" fill="#FEE2E2" />
        </>
      );
    case 'pillow':
      return (
        <>
          <path
            d="M11 28C8.5 24 8.5 14 14 10.5C17.5 8.2 22.5 8.2 26 10.5C31.5 14 31.5 24 29 28C27.2 31 23 30.5 23 27.5C23 24 24.5 17 20 17C15.5 17 17 24 17 27.5C17 30.5 12.8 31 11 28Z"
            fill="#E05D44"
          />
          <path
            d="M13.5 12.5C16.8 10.5 23.2 10.5 26.5 12.5"
            stroke="#FDBA74"
            strokeWidth="2"
            strokeLinecap="round"
            opacity="0.7"
          />
        </>
      );
    case 'headphones':
      return (
        <>
          <path
            d="M9 22V19C9 12.9 13.9 8 20 8C26.1 8 31 12.9 31 19V22"
            stroke="#2563EB"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <rect x="6.5" y="19.5" width="6.5" height="12.5" rx="3.2" fill="#1D4ED8" />
          <rect x="11.5" y="21" width="2.5" height="9.5" rx="1.2" fill="#1E293B" />
          <rect x="27" y="19.5" width="6.5" height="12.5" rx="3.2" fill="#1D4ED8" />
          <rect x="26" y="21" width="2.5" height="9.5" rx="1.2" fill="#1E293B" />
        </>
      );
    case 'camera':
      return (
        <>
          <rect x="6" y="12" width="28" height="20" rx="4" fill="#1F2937" />
          <path d="M6 16C6 13.8 7.8 12 10 12H30C32.2 12 34 13.8 34 16V17.5H6V16Z" fill="#E2E8F0" />
          <rect x="25" y="9" width="5" height="3" rx="1.2" fill="#CBD5E1" />
          <circle cx="29.5" cy="20" r="1.8" fill="#EF4444" />
          <circle cx="19" cy="23" r="6.8" fill="#CBD5E1" />
          <circle cx="19" cy="23" r="4.8" fill="#0F172A" />
          <circle cx="19" cy="23" r="2.6" fill="#0D9488" />
          <circle cx="17.5" cy="21.5" r="1.1" fill="#A7F3D0" />
        </>
      );
    case 'laptop':
      return (
        <>
          <rect x="8" y="9" width="24" height="16.5" rx="2.4" fill="#334155" />
          <rect x="10" y="11" width="20" height="12.5" rx="1" fill="#38BDF8" />
          <path d="M10 19L16 14L22 18L26 15L30 19V23.5H10V19Z" fill="#0284C7" opacity="0.65" />
          <path d="M5 27C5 26 5.8 25.5 7 25.5H33C34.2 25.5 35 26 35 27V28.5C35 29.6 34.1 30.5 33 30.5H7C5.9 30.5 5 29.6 5 28.5V27Z" fill="#CBD5E1" />
          <rect x="16.5" y="26.3" width="7" height="1.4" rx="0.7" fill="#94A3B8" />
        </>
      );
    case 'tablet':
      return (
        <>
          <rect x="9.5" y="6" width="21" height="28" rx="3.2" fill="#312E81" />
          <rect x="11.5" y="8.5" width="17" height="22" rx="1.5" fill="#F8FAFC" />
          <rect x="13.5" y="11" width="13" height="6" rx="1.2" fill="#6366F1" />
          <rect x="13.5" y="19.5" width="10" height="1.8" rx="0.9" fill="#CBD5E1" />
          <rect x="13.5" y="23" width="13" height="1.8" rx="0.9" fill="#CBD5E1" />
          <rect x="13.5" y="26.5" width="8" height="1.8" rx="0.9" fill="#CBD5E1" />
        </>
      );
    case 'charger':
      return (
        <>
          <rect x="7" y="13" width="13" height="13" rx="3" fill="#CBD5E1" />
          <rect x="4" y="16" width="3.5" height="2" rx="0.6" fill="#64748B" />
          <rect x="4" y="21" width="3.5" height="2" rx="0.6" fill="#64748B" />
          <circle cx="27" cy="20" r="6.5" stroke="#F97316" strokeWidth="3.2" />
          <rect x="19" y="18" width="4" height="4" rx="1" fill="#475569" />
          <rect x="31.5" y="17.5" width="3.5" height="5" rx="1.2" fill="#475569" />
        </>
      );
    case 'powerbank':
      return (
        <>
          <rect x="10" y="7" width="20" height="26" rx="4" fill="#0D9488" />
          <rect x="13" y="11" width="14" height="5" rx="1.8" fill="#134E4A" />
          <circle cx="16.5" cy="13.5" r="1.2" fill="#5EEAD4" />
          <circle cx="20" cy="13.5" r="1.2" fill="#5EEAD4" />
          <circle cx="23.5" cy="13.5" r="1.2" fill="#5EEAD4" />
          <path d="M21 19L17 24H20.5L19 29L23.5 23.5H20L21 19Z" fill="#FEF08A" />
        </>
      );
    case 'apparel':
      return (
        <>
          <rect x="8" y="13" width="24" height="19" rx="3.5" fill="#E2D7C5" />
          <rect x="9" y="10" width="22" height="18" rx="3.5" fill="#3B82F6" />
          <path d="M14.5 10L20 15.5L25.5 10" fill="#1D4ED8" />
          <path d="M14.5 10L18 16L20 13.5L22 16L25.5 10" stroke="#DBEAFE" strokeWidth="1.4" strokeLinejoin="round" />
          <circle cx="20" cy="19.5" r="1.2" fill="#FFFFFF" />
          <circle cx="20" cy="24" r="1.2" fill="#FFFFFF" />
        </>
      );
    case 'hoodie':
      return (
        <>
          <path d="M12 13L7 19L10.5 22L12.5 19.5V31H27.5V19.5L29.5 22L33 19L28 13H12Z" fill="#059669" />
          <path d="M14.5 13C14.5 9.5 17 7.5 20 7.5C23 7.5 25.5 9.5 25.5 13" stroke="#047857" strokeWidth="3.5" strokeLinecap="round" />
          <line x1="18" y1="14" x2="18" y2="20" stroke="#D1FAE5" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="22" y1="14" x2="22" y2="20" stroke="#D1FAE5" strokeWidth="1.5" strokeLinecap="round" />
          <rect x="15" y="23.5" width="10" height="5" rx="2" fill="#047857" />
        </>
      );
    case 'jeans':
      return (
        <>
          <path d="M11 8H29L30 32H22.5L20 19L17.5 32H10L11 8Z" fill="#1D4ED8" />
          <rect x="11" y="8" width="18" height="3.8" rx="1" fill="#1E3A8A" />
          <circle cx="20" cy="10" r="1.1" fill="#F59E0B" />
          <path d="M12 15.5C14.5 15.5 16 14 16 12" stroke="#F59E0B" strokeWidth="1.2" />
          <path d="M28 15.5C25.5 15.5 24 14 24 12" stroke="#F59E0B" strokeWidth="1.2" />
        </>
      );
    case 'tshirt':
      return (
        <>
          <path d="M13 10L6.5 15L9.5 20L12.5 18V31H27.5V18L30.5 20L33.5 15L27 10H23.5C23 12.2 21.7 13.5 20 13.5C18.3 13.5 17 12.2 16.5 10H13Z" fill="#F97316" />
          <rect x="14.5" y="19" width="11" height="2.4" rx="1.2" fill="#FED7AA" />
        </>
      );
    case 'jacket':
      return (
        <>
          <path d="M12 10L7 16L10 21L12.5 19V31H27.5V19L30 21L33 16L28 10H12Z" fill="#334155" />
          <line x1="20" y1="10" x2="20" y2="31" stroke="#FACC15" strokeWidth="1.8" />
          <line x1="12.5" y1="17" x2="27.5" y2="17" stroke="#475569" strokeWidth="1.5" />
          <line x1="12.5" y1="23" x2="27.5" y2="23" stroke="#475569" strokeWidth="1.5" />
        </>
      );
    case 'swimwear':
      return (
        <>
          <path d="M9 12H31L32.5 29H22.5L20 22.5L17.5 29H7.5L9 12Z" fill="#06B6D4" />
          <rect x="9" y="12" width="22" height="3.5" rx="1.2" fill="#0E7490" />
          <rect x="8.5" y="19.5" width="23" height="2.6" fill="#F43F5E" />
          <path d="M18 15L16.5 19M22 15L23.5 19" stroke="#FEF08A" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
    case 'socks':
      return (
        <>
          <path d="M13 8H21V21L27 25C29.2 26.5 28.5 30 25.8 30.8C23.5 31.5 18 29.5 15 26.5C13.5 25 13 23 13 20.5V8Z" fill="#7C3AED" />
          <rect x="13" y="11" width="8" height="2.2" fill="#FDE047" />
          <rect x="13" y="15" width="8" height="2.2" fill="#FB7185" />
          <path d="M24 23.5L27 25C29.2 26.5 28.5 30 25.8 30.8L22.5 29.5" fill="#FDE047" />
        </>
      );
    case 'hat':
      return (
        <>
          <path d="M9 23C9 15.5 13.8 11 20 11C26.2 11 31 15.5 31 23H9Z" fill="#2563EB" />
          <path d="M8 23H33.5C35 23 35.5 25.5 32.5 26.8C29 28.2 13 27.5 8 25.5V23Z" fill="#1E3A8A" />
          <circle cx="20" cy="10.5" r="2" fill="#F59E0B" />
          <path d="M16 17.5H24" stroke="#93C5FD" strokeWidth="1.8" strokeLinecap="round" />
        </>
      );
    case 'shoes':
      return (
        <>
          <path d="M7 24C7 20 9.5 15 13.5 15C16 15 17.5 17.5 21 18.5C25.5 19.5 32 20 33 24.5V27.5H7V24Z" fill="#F1EFEA" stroke="#CBD5E1" strokeWidth="1" />
          <path d="M7 27H33.5V29.5C33.5 30.3 32.8 31 32 31H8.5C7.7 31 7 30.3 7 29.5V27Z" fill="#B48454" />
          <path d="M7 18.5H12V25H7V18.5Z" fill="#DC2626" />
          <path d="M15 21.5L23 23.5" stroke="#0F766E" strokeWidth="2.8" strokeLinecap="round" />
        </>
      );
    case 'sandals':
      return (
        <>
          <rect x="8" y="24" width="24" height="5.5" rx="2.7" fill="#C49A6C" />
          <path d="M12 24C12 18.5 17 16 21 16C25 16 28 19 28 24" stroke="#78350F" strokeWidth="4.2" strokeLinecap="round" />
          <rect x="18" y="14" width="4.5" height="4" rx="1" fill="#F59E0B" />
        </>
      );
    case 'sunglasses':
      return (
        <>
          <rect x="6" y="14.5" width="12.5" height="10.5" rx="3.5" fill="#78350F" />
          <rect x="21.5" y="14.5" width="12.5" height="10.5" rx="3.5" fill="#78350F" />
          <rect x="7.8" y="16.2" width="9" height="7.2" rx="2.2" fill="#0F766E" />
          <rect x="23.2" y="16.2" width="9" height="7.2" rx="2.2" fill="#0F766E" />
          <line x1="18" y1="18" x2="22" y2="18" stroke="#78350F" strokeWidth="2.4" />
          <line x1="9.5" y1="18" x2="12.5" y2="18" stroke="#99F6E4" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="25" y1="18" x2="28" y2="18" stroke="#99F6E4" strokeWidth="1.3" strokeLinecap="round" />
        </>
      );
    case 'watch':
      return (
        <>
          <rect x="16" y="5.5" width="8" height="29" rx="2.5" fill="#78350F" />
          <circle cx="20" cy="20" r="8.5" fill="#CBD5E1" />
          <circle cx="20" cy="20" r="6.6" fill="#1E3A8A" />
          <line x1="20" y1="20" x2="16.8" y2="17" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="20" y1="20" x2="23.5" y2="17" stroke="#FFFFFF" strokeWidth="1.3" strokeLinecap="round" />
          <line x1="20" y1="20" x2="21.5" y2="24.5" stroke="#FB7185" strokeWidth="1.1" strokeLinecap="round" />
        </>
      );
    case 'umbrella':
      return (
        <>
          <path d="M7 21C7 13.5 12.8 8 20 8C27.2 8 33 13.5 33 21H7Z" fill="#EAB308" />
          <path d="M14.5 21C14.5 13.5 17 8 20 8C23 8 25.5 13.5 25.5 21H14.5Z" fill="#F97316" />
          <path d="M20 21V29C20 31.2 18.2 32.5 16.5 32.5C15 32.5 14 31.5 14 30" stroke="#78350F" strokeWidth="2.4" strokeLinecap="round" />
        </>
      );
    case 'toiletries':
      return (
        <>
          <rect x="7" y="13" width="26" height="17" rx="5" fill="#A1623B" />
          <rect x="10" y="11" width="20" height="3.5" rx="1.5" fill="#451A03" />
          <rect x="25" y="10" width="4.5" height="2.6" rx="1" fill="#FACC15" />
          <circle cx="34.5" cy="21.5" r="2.5" stroke="#A1623B" strokeWidth="2" />
        </>
      );
    case 'sunscreen':
      return (
        <>
          <rect x="15.5" y="6.5" width="9" height="4.5" rx="1.5" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" />
          <rect x="11.5" y="10.5" width="17" height="23" rx="4.5" fill="#FB923C" />
          <circle cx="20" cy="20.5" r="4.2" fill="#FEF08A" />
          <rect x="15" y="27.5" width="10" height="2.4" rx="1.2" fill="#FFFFFF" opacity="0.85" />
        </>
      );
    case 'bottle':
      return (
        <>
          <path d="M16.5 7.5C16.5 5.8 18 5 20 5C22 5 23.5 5.8 23.5 7.5" stroke="#334155" strokeWidth="2" strokeLinecap="round" />
          <rect x="16" y="7.5" width="8" height="4" rx="1.4" fill="#1E293B" />
          <path d="M14 15L16.5 11.5H23.5L26 15V31C26 32.7 24.7 34 23 34H17C15.3 34 14 32.7 14 31V15Z" fill="#0EA5E9" />
          <rect x="14" y="15" width="12" height="3.5" fill="#E2E8F0" />
        </>
      );
    case 'book':
      return (
        <>
          <rect x="11" y="7" width="19" height="26" rx="2.5" fill="#FEF3C7" />
          <rect x="9.5" y="6.5" width="18" height="27" rx="2.6" fill="#15803D" />
          <rect x="22.5" y="6.5" width="2.4" height="27" fill="#1E293B" />
          <path d="M15 33.5V36.5L17 35L19 36.5V33.5" fill="#FACC15" />
        </>
      );
    case 'meds':
      return (
        <>
          <rect x="7" y="10" width="26" height="20" rx="4.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1.5" />
          <rect x="17.8" y="14.2" width="4.4" height="11.6" rx="1.2" fill="#EF4444" />
          <rect x="14.2" y="17.8" width="11.6" height="4.4" rx="1.2" fill="#EF4444" />
        </>
      );
    case 'token':
    default:
      return (
        <>
          <rect x="9" y="12" width="23" height="16" rx="4" fill="#6366F1" />
          <circle cx="14" cy="20" r="2.2" fill="#FFFFFF" />
          <rect x="18.5" y="16" width="10" height="8" rx="1.6" fill="#EEF2FF" />
          <line x1="20.5" y1="18.8" x2="26.5" y2="18.8" stroke="#818CF8" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="20.5" y1="21.5" x2="25" y2="21.5" stroke="#818CF8" strokeWidth="1.4" strokeLinecap="round" />
        </>
      );
  }
}
