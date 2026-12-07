import React, { useEffect, useState } from 'react';
import { CalendarDays } from 'lucide-react';
import { useSankalpStore } from '../store/useSankalpStore';
import { formatWelcomeDate, getGreeting } from '../utils/dateUtils';

export const WelcomeBanner: React.FC = () => {
  const { state } = useSankalpStore();
  const [now, setNow] = useState<Date>(() => new Date());

  // Keep greeting (Morning/Afternoon/Evening) and calendar date synced automatically with system clock
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNow(new Date());
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const greeting = getGreeting(now);
  const dateLabel = formatWelcomeDate(now);
  const userName = state.user.name.trim();
  const headingText = userName ? `${greeting}, ${userName}!` : `${greeting}!`;

  return (
    <section
      className="relative rounded-[20px] overflow-hidden min-h-[146px] flex items-center justify-between px-6 py-4 shadow-[0_6px_24px_rgba(39,33,89,0.07)] border border-white/80 dark:border-[#2E2957]"
      aria-label="Welcome Header"
    >
      {/* Scenic Mountain Sunrise Background */}
      <img
        src="/welcome-banner.jpg"
        alt="Scenic mountain sunrise landscape"
        className="absolute inset-0 w-full h-full object-cover object-[center_45%] select-none pointer-events-none"
      />

      {/* Soft atmospheric readability gradient matching reference */}
      <div
        className="absolute inset-0 pointer-events-none dark:hidden"
        style={{
          background:
            'linear-gradient(90deg, rgba(242,244,254,0.92) 0%, rgba(242,244,254,0.78) 32%, rgba(242,244,254,0.18) 62%, rgba(255,255,255,0.06) 100%)',
        }}
      />
      <div
        className="hidden dark:block absolute inset-0 pointer-events-none"
        style={{
          background:
            'linear-gradient(90deg, rgba(19,16,43,0.9) 0%, rgba(24,20,56,0.75) 38%, rgba(24,20,56,0.35) 75%, rgba(24,20,56,0.45) 100%)',
        }}
      />

      {/* Left Welcome Copy */}
      <div className="relative z-10 flex flex-col items-start max-w-[65%]">
        <h1 className="text-[1.55rem] sm:text-[1.8rem] font-extrabold tracking-[-0.02em] text-[#1B1740] dark:text-white leading-tight">
          {headingText} <span aria-hidden="true">👋</span>
        </h1>
        <p className="text-[0.875rem] sm:text-[0.95rem] font-medium text-[#46416A] dark:text-[#D1CDF0] mt-1">
          Dream bigger. Plan better. Achieve more.
        </p>

        <div className="mt-3.5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/90 dark:bg-[#1E1A40]/90 backdrop-blur-xs shadow-[0_2px_10px_rgba(27,23,64,0.08)] border border-white/90 dark:border-[#3A336E]">
          <CalendarDays className="w-4 h-4 text-[#6D4AFF] shrink-0" />
          <span className="text-[0.8125rem] font-semibold text-[#231F49] dark:text-[#EFEDFF]">
            {dateLabel}
          </span>
        </div>
      </div>

      {/* Right Motivational Quote positioned over sky */}
      <div className="relative z-10 hidden md:flex flex-col items-end justify-start self-start pt-1 pr-1 max-w-[240px] text-center">
        <p className="text-[0.8125rem] italic font-medium leading-snug text-[#29254D] dark:text-[#EAE7FF] drop-shadow-[0_1px_2px_rgba(255,255,255,0.8)] dark:drop-shadow-none">
          &ldquo;Small steps every day
          <br />
          lead to big achievements.&rdquo;
        </p>
      </div>
    </section>
  );
};
