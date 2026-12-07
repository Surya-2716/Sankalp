import React, { useState } from 'react';
import {
  BarChart3,
  Bell,
  CalendarClock,
  CalendarDays,
  CalendarCheck2,
  ChevronDown,
  FolderKanban,
  Home,
  Inbox,
  LogOut,
  Settings,
  Sparkles,
  Target,
  Trophy,
  X,
} from 'lucide-react';
import { NavSection } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';
import { SankalpLogo } from './SankalpLogo';

interface SidebarProps {
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onRequestRevertInfo: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activeSection,
  onSelectSection,
  mobileOpen,
  onCloseMobile,
  onRequestRevertInfo,
}) => {
  const { state, stats, toggleNotificationsWithPermission, signOut } = useSankalpStore();
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const navItems: Array<{
    id: NavSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    badge?: number;
  }> = [
    { id: 'dashboard', label: 'Dashboard', icon: Home },
    { id: 'inbox', label: 'Inbox', icon: Inbox, badge: stats.inboxCount },
    { id: 'today', label: 'Today', icon: CalendarCheck2, badge: stats.todayCount },
    { id: 'upcoming', label: 'Upcoming', icon: CalendarClock },
    { id: 'calendar', label: 'Calendar', icon: CalendarDays },
    { id: 'projects', label: 'Projects', icon: FolderKanban },
    { id: 'analytics', label: 'Analytics', icon: BarChart3 },
    { id: 'focus', label: 'Focus', icon: Target },
    { id: 'ai-tutor', label: 'AI Tutor', icon: Sparkles },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  const handleNavClick = (id: NavSection) => {
    onSelectSection(id);
    onCloseMobile();
  };

  const sidebarContent = (
    <aside
      className="relative flex flex-col justify-between w-[224px] xl:w-[242px] h-full shrink-0 text-white select-none overflow-y-auto overflow-x-hidden"
      style={{
        background: 'linear-gradient(180deg, #171431 0%, #1B173D 52%, #13102B 100%)',
      }}
    >
      {/* Subtle decorative glowing purple wave at the bottom matching reference */}
      <svg
        viewBox="0 0 220 180"
        className="pointer-events-none absolute bottom-0 left-0 w-full opacity-55"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="sidebarWaveGrad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#6D4AFF" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#3B2490" stopOpacity="0.1" />
          </linearGradient>
        </defs>
        <path
          d="M0,120 C55,85 115,155 220,95 L220,180 L0,180 Z"
          fill="url(#sidebarWaveGrad)"
        />
        <path
          d="M0,145 C75,110 140,170 220,125 L220,180 L0,180 Z"
          fill="#5B3DF5"
          fillOpacity="0.22"
        />
      </svg>

      {/* Top Section: Branding + Nav */}
      <div className="relative z-10 flex flex-col px-3.5 pt-4">
        {/* SANKALP Branding */}
        <div className="flex items-center justify-between px-1.5 mb-5">
          <button
            type="button"
            onClick={() => handleNavClick('dashboard')}
            className="flex items-center gap-2.5 text-left cursor-pointer group"
          >
            <div className="w-9 h-9 rounded-xl bg-white/95 flex items-center justify-center shadow-[0_6px_16px_rgba(37,99,235,0.35)] shrink-0 p-0.5">
              <SankalpLogo className="w-8 h-8" />
            </div>
            <div>
              <div className="text-[1.125rem] font-extrabold tracking-[0.06em] leading-tight text-white">
                SANKALP
              </div>
              <div className="text-[0.72rem] font-medium text-[#9D98C5] tracking-wide">
                Plan • Focus • Achieve
              </div>
            </div>
          </button>

          <button
            type="button"
            onClick={onCloseMobile}
            className="lg:hidden p-1 rounded-lg text-white/70 hover:text-white hover:bg-white/10"
            aria-label="Close navigation"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Links */}
        <nav className="flex flex-col gap-1" aria-label="Main Navigation">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={`group flex items-center justify-between w-full px-3 py-2.5 rounded-xl text-[0.875rem] transition-all duration-150 cursor-pointer ${
                  isActive
                    ? 'bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white font-semibold shadow-[0_6px_18px_rgba(109,74,255,0.42)]'
                    : 'text-[#C6C2DF] hover:text-white hover:bg-white/[0.07] font-medium'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`w-[18px] h-[18px] shrink-0 ${
                      isActive ? 'text-white' : 'text-[#A29DC8] group-hover:text-white'
                    }`}
                  />
                  <span>{item.label}</span>
                </span>
                {typeof item.badge === 'number' && (
                  <span
                    className={`min-w-[24px] h-[20px] px-1.5 rounded-full text-[0.75rem] font-semibold flex items-center justify-center tabular-nums ${
                      isActive
                        ? 'bg-white/20 text-white'
                        : 'bg-[#2C2754] text-[#E1DDF7]'
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {/* Bottom Section: Motivational Card + User Profile */}
      <div className="relative z-10 px-3.5 pb-3.5 pt-2 flex flex-col gap-3">
        {/* Stay Focused Card */}
        <div
          className="rounded-2xl px-3 py-3 text-center border border-[#3B3373]/60"
          style={{
            background: 'linear-gradient(180deg, rgba(39,33,79,0.92) 0%, rgba(28,23,61,0.94) 100%)',
            boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.06)',
          }}
        >
          <div className="w-7 h-7 mx-auto mb-1.5 rounded-full bg-amber-400/15 flex items-center justify-center">
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-[0.875rem] font-bold text-white leading-tight">Stay Focused!</div>
          <div className="text-[0.75rem] text-[#B8B3DC] mt-0.5">
            You&apos;re on a {state.user.streakDays}-day streak 🔥
          </div>
        </div>

        {/* User Profile Row */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setProfileMenuOpen((v) => !v)}
            className="w-full flex items-center justify-between px-1.5 py-1.5 rounded-xl hover:bg-white/[0.06] transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#7C5CFC] to-[#5B3DF5] flex items-center justify-center text-xs font-bold text-white shrink-0 shadow-md">
                {state.user.name.trim() ? state.user.name.trim().charAt(0).toUpperCase() : 'S'}
              </div>
              <div className="text-left min-w-0">
                <div className="text-[0.875rem] font-semibold text-white truncate leading-tight">
                  {state.user.name.trim() || 'Guest User'}
                </div>
                <div className="text-[0.75rem] text-[#A29DC8] truncate">{state.user.plan}</div>
              </div>
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#A29DC8] shrink-0" />
          </button>

          {profileMenuOpen && (
            <div className="absolute bottom-full left-0 right-0 mb-2 rounded-xl bg-[#241F4D] border border-[#3E3578] shadow-xl py-1.5 text-xs z-30">
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  handleNavClick('settings');
                }}
                className="w-full text-left px-3 py-1.5 text-white/90 hover:bg-white/10 cursor-pointer"
              >
                Profile &amp; Preferences
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  onRequestRevertInfo();
                }}
                className="w-full text-left px-3 py-1.5 text-amber-300 hover:bg-white/10 cursor-pointer"
              >
                Version 1 Backup Info
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileMenuOpen(false);
                  signOut();
                }}
                className="w-full flex items-center gap-1.5 text-left px-3 py-1.5 text-rose-300 hover:bg-white/10 cursor-pointer border-t border-white/10 mt-1 pt-1.5"
              >
                <LogOut className="w-3 h-3" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>

        {/* Direct App Task Notifications Toggle (after profile) */}
        <div
          className="flex items-center justify-between px-2.5 py-2 rounded-xl bg-white/[0.06] border border-white/10"
          title="Enable app reminder notifications for uncompleted tasks"
        >
          <div className="flex items-center gap-2 min-w-0">
            <Bell className="w-4 h-4 text-[#A78BFA] shrink-0" />
            <span className="text-[0.8125rem] font-medium text-[#D6D2F0] truncate">
              Reminders
            </span>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={state.notificationSettings.notificationsEnabled}
            aria-label="Toggle App Task Reminders"
            onClick={() => void toggleNotificationsWithPermission()}
            className={`relative inline-flex h-[18px] w-[34px] items-center rounded-full transition-colors cursor-pointer shrink-0 ${
              state.notificationSettings.notificationsEnabled
                ? 'bg-[#6D4AFF]'
                : 'bg-[#363063]'
            }`}
          >
            <span
              className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                state.notificationSettings.notificationsEnabled
                  ? 'translate-x-[17px]'
                  : 'translate-x-[2px]'
              }`}
            />
          </button>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <div className="hidden lg:block h-full">{sidebarContent}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
};
