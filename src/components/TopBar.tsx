import React, { useEffect, useRef, useState } from 'react';
import {
  Bell,
  CalendarDays,
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sparkles,
  Sun,
} from 'lucide-react';
import { NavSection } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';

interface TopBarProps {
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onOpenCommandSearch: () => void;
  onOpenQuickAddTask: () => void;
  onOpenAiTutor: () => void;
  onOpenDigest: () => void;
  onNavigate: (section: NavSection) => void;
  onOpenMobileMenu: () => void;
}

export const TopBar: React.FC<TopBarProps> = ({
  searchQuery,
  onSearchChange,
  onOpenCommandSearch,
  onOpenQuickAddTask,
  onOpenAiTutor,
  onOpenDigest,
  onNavigate,
  onOpenMobileMenu,
}) => {
  const {
    state,
    setTheme,
    setTextScale,
    markNotificationRead,
    markAllNotificationsRead,
    toggleNotificationsWithPermission,
    signOut,
  } = useSankalpStore();
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const notifRef = useRef<HTMLDivElement>(null);
  const profileRef = useRef<HTMLDivElement>(null);

  const unreadCount = state.notifications.filter((n) => !n.read).length;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(e.target as Node)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="h-[60px] px-4 lg:px-6 flex items-center justify-between gap-3 shrink-0">
      {/* Left: Mobile hamburger + Global Search Pill */}
      <div className="flex items-center gap-2.5 flex-1 max-w-[440px]">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden w-9 h-9 rounded-full bg-white dark:bg-[#1B173B] shadow-xs border border-[#E6E8F6] dark:border-[#2E2957] flex items-center justify-center text-[#1B1740] dark:text-white"
          aria-label="Open menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-2.5 w-full h-[42px] px-4 rounded-full bg-white/95 dark:bg-[#191635] border border-white dark:border-[#2D2856] shadow-[0_2px_12px_rgba(27,23,64,0.05)] transition-all focus-within:ring-2 focus-within:ring-[#6D4AFF]/30">
          <Search className="w-[18px] h-[18px] text-[#2E2956] dark:text-[#B8B3DC] shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Filter tasks, or press Ctrl+K..."
            className="w-full bg-transparent text-[0.875rem] text-[#1B1740] dark:text-white placeholder-[#6D698D] dark:placeholder-[#9690BC] focus:outline-none"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              className="text-[11px] font-bold text-[#8A86AA] hover:text-[#1B1740] dark:hover:text-white px-1 cursor-pointer"
              title="Clear filter"
            >
              ✕
            </button>
          )}
          <button
            type="button"
            onClick={onOpenCommandSearch}
            title="Open Global Command Search (Ctrl+K)"
            className="hidden sm:inline-flex items-center text-[0.8125rem] font-medium text-[#7C789C] hover:text-[#6D4AFF] dark:text-[#9690BC] whitespace-nowrap shrink-0 cursor-pointer"
          >
            (Ctrl + K)
          </button>
        </div>
      </div>

      {/* Right: Controls Cluster */}
      <div className="flex items-center gap-2.5 shrink-0">
        {/* Theme Switcher + Quick Add Pill */}
        <div className="hidden sm:flex items-center gap-1 h-[36px] px-1.5 rounded-full bg-white dark:bg-[#191635] border border-[#E8EAF7] dark:border-[#2D2856] shadow-[0_2px_10px_rgba(27,23,64,0.04)]">
          <button
            type="button"
            onClick={() => setTheme('light')}
            title="Light Theme"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              state.theme === 'light'
                ? 'bg-[#FEF3C7] text-[#D97706] shadow-xs'
                : 'text-[#8C87B2] hover:text-white'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setTheme('dark')}
            title="Dark Theme"
            className={`w-7 h-7 rounded-full flex items-center justify-center transition-all cursor-pointer ${
              state.theme === 'dark'
                ? 'bg-[#312A63] text-[#C4B5FD] shadow-xs'
                : 'text-[#6D5DF6] hover:bg-[#F3F1FF]'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={onOpenQuickAddTask}
            title="Quick Add Task"
            className="w-6 h-6 rounded-full flex items-center justify-center text-[#9490B8] hover:text-[#6D4AFF] hover:bg-[#F3F1FF] dark:hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={() => setNotifOpen((v) => !v)}
            className="relative w-9 h-9 rounded-full bg-white dark:bg-[#191635] border border-[#E8EAF7] dark:border-[#2D2856] shadow-[0_2px_10px_rgba(27,23,64,0.05)] flex items-center justify-center text-[#1B1740] dark:text-white hover:border-[#6D4AFF]/40 transition-colors cursor-pointer"
            aria-label="Notifications"
          >
            <Bell className="w-[16px] h-[16px]" />
            {unreadCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#EF4444] text-white text-[9.5px] font-bold flex items-center justify-center ring-2 ring-white dark:ring-[#191635] tabular-nums">
                {unreadCount}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#2F2A59] shadow-xl z-40 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#F0F1FA] dark:border-[#2A2550]">
                <span className="text-[13px] font-bold text-[#1B1740] dark:text-white">
                  Notifications
                </span>
                {unreadCount > 0 && (
                  <button
                    type="button"
                    onClick={markAllNotificationsRead}
                    className="text-[11px] font-semibold text-[#6D4AFF] hover:underline cursor-pointer"
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-60 overflow-y-auto divide-y divide-[#F3F4FB] dark:divide-[#27224B]">
                {state.notifications.length === 0 ? (
                  <div className="px-4 py-5 text-center text-xs text-[#8A86AA]">
                    No notifications yet.
                  </div>
                ) : (
                  state.notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => markNotificationRead(n.id)}
                      className={`w-full text-left px-4 py-2.5 hover:bg-[#F7F8FD] dark:hover:bg-white/[0.04] transition-colors cursor-pointer ${
                        !n.read ? 'bg-[#F6F4FF]/70 dark:bg-[#231D4B]/50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[12px] font-semibold text-[#1B1740] dark:text-white">
                          {n.title}
                        </span>
                        <span className="text-[10px] text-[#8A86AA] shrink-0">{n.time}</span>
                      </div>
                      <p className="text-[11px] text-[#5B577D] dark:text-[#B8B3DC] mt-0.5 leading-snug">
                        {n.message}
                      </p>
                    </button>
                  ))
                )}
              </div>
              <div className="px-4 py-2.5 bg-[#F8F9FE] dark:bg-[#14112B] border-t border-[#F0F1FA] dark:border-[#2A2550] flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-[#4B4670] dark:text-[#C5C1E3]">
                  <Bell className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  <span>Task Reminders</span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => void toggleNotificationsWithPermission()}
                    className={`px-2 py-0.5 rounded-full text-[10px] font-bold cursor-pointer transition-colors ${
                      state.notificationSettings.notificationsEnabled
                        ? 'bg-[#DCFCE7] text-[#15803D]'
                        : 'bg-[#E2E8F0] text-[#475569] dark:bg-[#2B2552] dark:text-[#9D98C5]'
                    }`}
                  >
                    {state.notificationSettings.notificationsEnabled ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setNotifOpen(false);
                      onNavigate('settings');
                    }}
                    className="text-[10.5px] font-semibold text-[#6D4AFF] hover:underline cursor-pointer"
                  >
                    Set Time
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* AI Tutor Button */}
        <button
          type="button"
          onClick={onOpenAiTutor}
          className="h-[40px] px-4 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white text-[0.875rem] font-semibold shadow-[0_4px_14px_rgba(109,74,255,0.35)] hover:shadow-[0_6px_18px_rgba(109,74,255,0.48)] transition-all flex items-center gap-1.5 cursor-pointer"
        >
          <span>AI Tutor</span>
          <Sparkles className="w-4 h-4 text-amber-200" />
        </button>

        {/* Digest Button */}
        <button
          type="button"
          onClick={onOpenDigest}
          className="hidden md:flex h-[40px] px-4 rounded-full bg-white dark:bg-[#191635] border border-[#E8EAF7] dark:border-[#2D2856] shadow-[0_2px_10px_rgba(27,23,64,0.04)] text-[#1B1740] dark:text-white text-[0.875rem] font-medium hover:border-[#6D4AFF]/40 transition-colors items-center gap-1.5 cursor-pointer"
        >
          <CalendarDays className="w-3.5 h-3.5 text-[#5B4CE6]" />
          <span>Digest</span>
        </button>

        {/* User Avatar + Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setProfileOpen((v) => !v)}
            className="flex items-center gap-1.5 pl-1 pr-2 py-0.5 rounded-full hover:bg-white/70 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="User Profile Menu"
          >
            <div className="w-8 h-8 rounded-full bg-[#242048] dark:bg-[#6D4AFF] text-white text-xs font-bold flex items-center justify-center shadow-xs">
              {state.user.name.trim() ? state.user.name.trim().charAt(0).toUpperCase() : 'U'}
            </div>
            <ChevronDown className="w-3.5 h-3.5 text-[#4B4670] dark:text-[#C5C1E3]" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-60 rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#2F2A59] shadow-xl py-2 z-40 text-[0.8125rem]">
              <div className="px-4 py-2 border-b border-[#F0F1FA] dark:border-[#2A2550]">
                <div className="font-bold text-[#1B1740] dark:text-white">
                  {state.user.name.trim() || 'Guest User'}
                </div>
                <div className="text-[0.75rem] text-[#7D789E] dark:text-[#9D98C5]">
                  {state.user.plan} • {state.user.streakDays}-day streak
                </div>
              </div>
              <div className="px-4 py-2 border-b border-[#F0F1FA] dark:border-[#2A2550]">
                <div className="text-[0.72rem] font-semibold text-[#7D789E] dark:text-[#9D98C5] mb-1.5">
                  Text Size (Eye Comfort)
                </div>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { key: 'standard', label: 'A' },
                      { key: 'large', label: 'A+' },
                      { key: 'xlarge', label: 'A++' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTextScale(opt.key)}
                      className={`py-1 rounded-lg font-bold text-xs cursor-pointer ${
                        (state.textScale || 'standard') === opt.key
                          ? 'bg-[#6D4AFF] text-white'
                          : 'bg-[#F4F5FC] dark:bg-[#231E48] text-[#4B4670] dark:text-[#C5C1E3]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('analytics');
                }}
                className="w-full text-left px-4 py-2 text-[#2A2650] dark:text-[#E5E2FA] hover:bg-[#F5F6FC] dark:hover:bg-white/5 cursor-pointer"
              >
                View Analytics
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  onNavigate('settings');
                }}
                className="w-full text-left px-4 py-2 text-[#2A2650] dark:text-[#E5E2FA] hover:bg-[#F5F6FC] dark:hover:bg-white/5 cursor-pointer"
              >
                Account &amp; Settings
              </button>
              <button
                type="button"
                onClick={() => {
                  setTheme(state.theme === 'light' ? 'dark' : 'light');
                  setProfileOpen(false);
                }}
                className="w-full text-left px-4 py-2 text-[#6D4AFF] font-medium hover:bg-[#F5F6FC] dark:hover:bg-white/5 cursor-pointer"
              >
                Switch to {state.theme === 'light' ? 'Dark' : 'Light'} Mode
              </button>
              <button
                type="button"
                onClick={() => {
                  setProfileOpen(false);
                  signOut();
                }}
                className="w-full flex items-center gap-1.5 text-left px-4 py-2 text-[#EF4444] font-semibold hover:bg-[#FEE2E2]/40 dark:hover:bg-white/5 cursor-pointer border-t border-[#F0F1FA] dark:border-[#2A2550]"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
