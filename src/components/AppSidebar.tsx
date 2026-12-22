import {
  BatteryCharging,
  Calculator,
  ChevronLeft,
  ChevronRight,
  Info,
  LayoutDashboard,
  SlidersHorizontal,
  Sparkles,
  SunMedium,
  X,
} from 'lucide-react';
import { NavSectionId } from '../types/solar';

interface AppSidebarProps {
  activeSection: NavSectionId;
  onSelectSection: (section: NavSectionId) => void;
  collapsed: boolean;
  onToggleCollapse: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLoadDemo: () => void;
  onScrollToHero: () => void;
}

export const SIDEBAR_NAV_ITEMS: {
  id: NavSectionId;
  label: string;
  icon: typeof LayoutDashboard;
}[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'solar-analysis', label: 'Solar Analysis', icon: SunMedium },
  { id: 'cost-estimator', label: 'Cost Estimator', icon: Calculator },
  { id: 'backup-advisor', label: 'Backup Advisor', icon: BatteryCharging },
  { id: 'recommendations', label: 'Recommendations', icon: SlidersHorizontal },
  { id: 'about', label: 'About', icon: Info },
];

function SunRooftopLogo() {
  return (
    <svg
      width="26"
      height="26"
      viewBox="0 0 28 28"
      fill="none"
      aria-hidden="true"
      className="shrink-0"
    >
      <circle cx="14" cy="9.5" r="4.5" fill="#FBBF24" />
      <path
        d="M14 2V4M20.5 5.2L19.1 6.6M7.5 5.2L8.9 6.6"
        stroke="#FBBF24"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="M4 19L14 12.5L24 19"
        stroke="#38BDF8"
        strokeWidth="2.1"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M7 18.5V24H21V18.5"
        stroke="#94A3B8"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="11.5" y="19" width="5" height="5" rx="0.8" fill="#10B981" />
    </svg>
  );
}

export function AppSidebar({
  activeSection,
  onSelectSection,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
  onLoadDemo,
  onScrollToHero,
}: AppSidebarProps) {
  const navContent = (isMobile: boolean) => (
    <div className="flex flex-col h-full justify-between p-3.5">
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-2 px-1.5 pt-1">
          <button
            type="button"
            onClick={onScrollToHero}
            className="flex items-center gap-2.5 text-left min-w-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-amber-400 rounded-lg"
          >
            <SunRooftopLogo />
            {(!collapsed || isMobile) && (
              <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
                Solar Sync
              </span>
            )}
          </button>

          {isMobile ? (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Close navigation menu"
              className="p-2 text-slate-400 hover:text-white rounded-lg hover:bg-white/5"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          ) : (
            <button
              type="button"
              onClick={onToggleCollapse}
              aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
              className="p-1.5 text-slate-400 hover:text-white rounded-lg hover:bg-white/5 shrink-0 cursor-pointer"
            >
              {collapsed ? (
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronLeft className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          )}
        </div>

        <nav aria-label="Dashboard sections" className="space-y-1">
          {SIDEBAR_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  if (isMobile) onCloseMobile();
                }}
                aria-current={active ? 'page' : undefined}
                title={collapsed && !isMobile ? item.label : undefined}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-amber-500/15 text-amber-300 border border-amber-400/30'
                    : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-amber-400' : 'text-slate-400'
                  }`}
                  aria-hidden="true"
                />
                {(!collapsed || isMobile) && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>
      </div>

      <div className="pt-4 border-t border-white/10 space-y-2">
        <button
          type="button"
          onClick={() => {
            onLoadDemo();
            if (isMobile) onCloseMobile();
          }}
          className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-emerald-300 bg-emerald-500/10 border border-emerald-400/30 hover:bg-emerald-500/20 transition-colors cursor-pointer whitespace-nowrap"
          title="Load Demo Household"
        >
          <Sparkles className="w-4 h-4 shrink-0 text-emerald-400" aria-hidden="true" />
          {(!collapsed || isMobile) && <span>Load Demo Household</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside
        className={`no-print hidden lg:flex flex-col shrink-0 bg-[#091023] border-r border-white/10 transition-all duration-200 ${
          collapsed ? 'w-[76px]' : 'w-[252px]'
        }`}
      >
        {navContent(false)}
      </aside>

      {mobileOpen && (
        <div className="no-print fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/70"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[264px] max-w-[85vw] bg-[#091023] border-r border-white/15 h-full">
            {navContent(true)}
          </aside>
        </div>
      )}
    </>
  );
}
