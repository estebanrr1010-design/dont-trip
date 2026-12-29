import { ChevronDown, Plus, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import { SUITCASE_FINISHES, SUITCASE_SIZES } from '../../engine/suitcaseConfig';
import { AppLogo } from './AppLogo';
import type { Trip } from '../../types';

interface TopBarProps {
  activeTrip: Trip | null;
  soundEnabled: boolean;
  tripMenuOpen: boolean;
  customizeOpen: boolean;
  onToggleTripMenu: () => void;
  onToggleCustomize: () => void;
  onToggleSound: () => void;
  onOpenNewTrip: () => void;
}

export function TopBar({
  activeTrip,
  soundEnabled,
  tripMenuOpen,
  customizeOpen,
  onToggleTripMenu,
  onToggleCustomize,
  onToggleSound,
  onOpenNewTrip,
}: TopBarProps) {
  const finish = activeTrip ? SUITCASE_FINISHES[activeTrip.suitcaseColor] : SUITCASE_FINISHES.titanium;
  const size = activeTrip ? SUITCASE_SIZES[activeTrip.suitcaseSize] : SUITCASE_SIZES['carry-on'];

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-40 safe-top safe-x">
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-2">
        {/* Left: Floating Liquid Glass brand & trip selector pill */}
        <button
          type="button"
          onClick={onToggleTripMenu}
          aria-expanded={tripMenuOpen}
          aria-label="Switch or manage trips"
          className="liquid-glass pointer-events-auto group flex min-h-[44px] items-center gap-2.5 rounded-full py-1.5 pl-2.5 pr-3.5 text-left transition-all duration-200 hover:bg-white/88 active:scale-[0.98]"
        >
          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1D1D1F]/[0.055] text-[#1D1D1F]">
            <AppLogo className="h-5 w-5" />
          </span>
          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="max-w-[138px] truncate text-[13.5px] font-semibold tracking-[-0.015em] text-[#1D1D1F] sm:max-w-[220px]">
                {activeTrip?.name ?? "Don't Trip"}
              </span>
              <ChevronDown
                className={[
                  'h-3.5 w-3.5 shrink-0 text-[#6E6E73] transition-transform duration-200',
                  tripMenuOpen ? 'rotate-180' : '',
                ].join(' ')}
              />
            </div>
            <div className="flex items-center gap-1.5 whitespace-nowrap text-[11px] font-medium text-[#6E6E73]">
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-full ring-1 ring-black/20"
                style={{ backgroundColor: finish.swatch }}
              />
              <span className="hidden sm:inline">{finish.name}</span>
              <span className="inline sm:hidden">{finish.name.split(' ')[1] ?? finish.name}</span>
              <span aria-hidden="true" className="opacity-40">
                ·
              </span>
              <span>{size.name}</span>
            </div>
          </div>
        </button>

        {/* Right: Minimal frosted utility control capsule with Apple HIG 36–44px touch targets */}
        <div className="liquid-glass pointer-events-auto flex items-center gap-0.5 rounded-full p-1">
          <button
            type="button"
            onClick={onToggleCustomize}
            aria-label="Customize suitcase style"
            title="Suitcase finish & size"
            className={[
              'flex h-9 w-9 items-center justify-center rounded-full transition-all duration-150 active:scale-95',
              customizeOpen
                ? 'bg-[#1D1D1F] text-white'
                : 'text-[#1D1D1F]/80 hover:bg-black/[0.05] hover:text-[#1D1D1F]',
            ].join(' ')}
          >
            <SlidersHorizontal className="h-[16px] w-[16px]" strokeWidth={1.9} />
          </button>

          <button
            type="button"
            onClick={onToggleSound}
            aria-label={soundEnabled ? 'Mute sound effects' : 'Enable sound effects'}
            title={soundEnabled ? 'Sound on' : 'Sound muted'}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[#1D1D1F]/80 transition-all duration-150 hover:bg-black/[0.05] hover:text-[#1D1D1F] active:scale-95"
          >
            {soundEnabled ? (
              <Volume2 className="h-[16px] w-[16px]" strokeWidth={1.9} />
            ) : (
              <VolumeX className="h-[16px] w-[16px] text-[#8E8E93]" strokeWidth={1.9} />
            )}
          </button>

          <div className="mx-0.5 h-4 w-px bg-black/[0.08]" aria-hidden="true" />

          {/* Clean circular icon button on mobile, labeled pill on sm+ */}
          <button
            type="button"
            onClick={onOpenNewTrip}
            aria-label="Create new trip"
            className="flex h-9 w-9 items-center justify-center gap-1 rounded-full bg-[#1D1D1F] text-[12.5px] font-medium tracking-[-0.01em] text-white transition-all duration-150 hover:bg-[#323236] active:scale-[0.97] sm:w-auto sm:px-3.5"
          >
            <Plus className="h-4 w-4" strokeWidth={2.2} />
            <span className="hidden sm:inline">New Trip</span>
          </button>
        </div>
      </div>
    </header>
  );
}
