import { useState } from 'react';
import { LayoutDashboard, MapPin, Menu, Sparkles, User } from 'lucide-react';
import { LOCATION_PRESETS } from '../engine/solarCatalog';
import { EvaluationMode, NavSectionId } from '../types/solar';

interface AppHeaderProps {
  locationId: string;
  pinCode: string;
  evaluationMode: EvaluationMode;
  activeSection: NavSectionId;
  onSelectLocation: (locationId: string) => void;
  onOpenMobileNav: () => void;
  onReturnDashboard: () => void;
  onLoadDemo: () => void;
}

export function AppHeader({
  locationId,
  pinCode,
  evaluationMode,
  activeSection,
  onSelectLocation,
  onOpenMobileNav,
  onReturnDashboard,
  onLoadDemo,
}: AppHeaderProps) {
  const [profileOpen, setProfileOpen] = useState(false);

  return (
    <header className="no-print sticky top-0 z-30 bg-[#080f21]/95 border-b border-white/10 px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
      <div className="flex items-center gap-2.5 flex-1 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileNav}
          aria-label="Open navigation menu"
          className="lg:hidden p-2 text-slate-300 hover:text-white rounded-lg border border-white/10 hover:bg-white/5 shrink-0"
        >
          <Menu className="w-5 h-5" aria-hidden="true" />
        </button>

        <div className="flex items-center gap-2 flex-1 min-w-0">
          <MapPin className="w-4 h-4 text-amber-400 shrink-0 hidden sm:block" aria-hidden="true" />
          <label htmlFor="header-location-select" className="sr-only">
            Select solar region
          </label>
          <select
            id="header-location-select"
            value={locationId}
            onChange={(e) => onSelectLocation(e.target.value)}
            className="h-9 px-2.5 text-xs sm:text-sm bg-[#0e1730] border border-white/15 rounded-lg text-slate-100 focus:border-amber-400 focus:outline-none w-full max-w-[140px] sm:max-w-[260px] truncate"
          >
            {LOCATION_PRESETS.map((loc) => (
              <option key={loc.id} value={loc.id}>
                {loc.name}, {loc.regionLabel}
              </option>
            ))}
          </select>
          {pinCode && (
            <span className="hidden xl:inline text-xs font-mono text-slate-400 tabular-nums shrink-0">
              PIN {pinCode}
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2.5 shrink-0">
        {evaluationMode === 'demo' && (
          <span className="hidden sm:inline-flex items-center gap-1.5 text-xs font-mono text-emerald-300 px-2.5 py-1 rounded-md bg-emerald-500/10 border border-emerald-400/25 whitespace-nowrap">
            DEMO MODE
          </span>
        )}

        {activeSection !== 'dashboard' && (
          <button
            type="button"
            onClick={onReturnDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-200 bg-white/5 border border-white/15 rounded-lg hover:bg-white/10 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LayoutDashboard className="w-3.5 h-3.5 text-sky-400" aria-hidden="true" />
            <span className="hidden sm:inline">Dashboard</span>
          </button>
        )}

        <button
          type="button"
          onClick={onLoadDemo}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-950 bg-amber-400 rounded-lg hover:bg-amber-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Demo</span>
        </button>

        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            aria-label="Household session info"
            aria-expanded={profileOpen}
            className="w-9 h-9 rounded-lg bg-[#0e1730] border border-white/15 flex items-center justify-center text-slate-300 hover:text-white hover:border-amber-400/40 transition-colors cursor-pointer"
          >
            <User className="w-4 h-4" aria-hidden="true" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-72 rounded-xl bg-[#0c1428] border border-white/15 p-4 shadow-2xl z-40 text-xs space-y-2">
              <p className="font-semibold text-white">Local Session Privacy</p>
              <p className="text-slate-300 leading-relaxed">
                Your household electricity figures stay inside your browser&apos;s local storage.
                No personal contact details or cloud accounts are collected.
              </p>
              <p className="text-slate-400 font-mono">
                Status:{' '}
                {evaluationMode === 'demo'
                  ? 'Demo Household Active'
                  : evaluationMode === 'user'
                  ? 'Submitted Household Active'
                  : 'Awaiting Household Input'}
              </p>
              <button
                type="button"
                onClick={() => setProfileOpen(false)}
                className="w-full py-1.5 rounded-lg bg-white/10 text-white hover:bg-white/15 font-medium"
              >
                Close
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
