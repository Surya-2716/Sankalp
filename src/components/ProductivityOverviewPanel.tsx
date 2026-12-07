import React, { useState } from 'react';
import { BarChart3, ChevronDown } from 'lucide-react';
import { AnalyticsPeriod } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export const ProductivityOverviewPanel: React.FC = () => {
  const { getAnalyticsForPeriod } = useSankalpStore();
  const [period, setPeriod] = useState<AnalyticsPeriod>('month');
  const [hoveredBar, setHoveredBar] = useState<number | null>(null);

  const analytics = getAnalyticsForPeriod(period);
  const maxBar = Math.max(1, ...analytics.weeklyBars);

  const radius = 37;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - analytics.score / 100);

  return (
    <section
      className="flex flex-col justify-between rounded-[20px] bg-white dark:bg-[#191635] p-4 shadow-[0_4px_20px_rgba(27,23,64,0.05)] border border-[#E8EAF7] dark:border-[#2E2957] h-full min-h-[310px]"
      aria-label="Productivity Overview"
    >
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5 min-w-0">
          <BarChart3 className="w-[18px] h-[18px] text-[#312B63] dark:text-[#A78BFA] shrink-0" />
          <h2 className="text-[1rem] font-bold text-[#1B1740] dark:text-white tracking-tight truncate">
            Productivity Overview
          </h2>
        </div>

        <div className="relative shrink-0">
          <select
            value={period}
            onChange={(e) => setPeriod(e.target.value as AnalyticsPeriod)}
            aria-label="Select analytics period"
            className="appearance-none bg-[#F4F5FC] dark:bg-[#231E48] text-[#1B1740] dark:text-white text-[0.78rem] font-semibold rounded-full pl-3 pr-7 py-1.5 cursor-pointer focus:outline-none"
          >
            <option value="week">This Week</option>
            <option value="month">This Month</option>
            <option value="all">All Time</option>
          </select>
          <ChevronDown className="w-3 h-3 text-[#5B577D] dark:text-[#B8B3DC] pointer-events-none absolute right-2 top-1/2 -translate-y-1/2" />
        </div>
      </div>

      {/* Middle: Donut Score + 3 Metrics */}
      <div className="flex items-center justify-between gap-3 my-2">
        {/* Circular Donut */}
        <div className="relative w-[100px] h-[100px] shrink-0 flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 92 92">
            <defs>
              <linearGradient id="scoreRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#10B981" />
                <stop offset="100%" stopColor="#34D399" />
              </linearGradient>
            </defs>
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke="currentColor"
              className="text-[#E6E8F5] dark:text-[#2D2757]"
              strokeWidth="9"
            />
            <circle
              cx="46"
              cy="46"
              r={radius}
              fill="none"
              stroke="url(#scoreRingGrad)"
              strokeWidth="9"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-[1.35rem] font-extrabold text-[#1B1740] dark:text-white leading-none tabular-nums">
              {analytics.score}%
            </span>
            <span className="text-[0.62rem] font-medium text-[#64748B] dark:text-[#A29DC8] leading-tight mt-0.5">
              Productivity
              <br />
              Score
            </span>
          </div>
        </div>

        {/* Right Metric List */}
        <div className="flex-1 space-y-2.5 text-[0.84rem]">
          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[#4B4670] dark:text-[#C5C1E3] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#6D4AFF] shrink-0" />
              <span>Focused</span>
            </span>
            <span className="font-bold text-[#1B1740] dark:text-white tabular-nums">
              {analytics.focusedHoursLabel}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[#4B4670] dark:text-[#C5C1E3] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#10B981] shrink-0" />
              <span>Tasks Done</span>
            </span>
            <span className="font-bold text-[#1B1740] dark:text-white tabular-nums">
              {analytics.tasksDone}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-1.5 text-[#4B4670] dark:text-[#C5C1E3] font-medium">
              <span className="w-2 h-2 rounded-full bg-[#F59E0B] shrink-0" />
              <span>Avg. per Day</span>
            </span>
            <span className="font-bold text-[#1B1740] dark:text-white tabular-nums">
              {analytics.avgPerDay}
            </span>
          </div>
        </div>
      </div>

      {/* Bottom 7-Day Bar Chart */}
      <div className="pt-1">
        <div className="h-[74px] flex items-end justify-between gap-2 px-1">
          {analytics.weeklyBars.map((val, idx) => {
            const pct = val === 0 ? 8 : Math.max(18, Math.round((val / maxBar) * 100));
            return (
              <div
                key={DAY_LABELS[idx]}
                onMouseEnter={() => setHoveredBar(idx)}
                onMouseLeave={() => setHoveredBar(null)}
                className="relative flex-1 flex flex-col items-center justify-end h-full"
              >
                {hoveredBar === idx && (
                  <div className="absolute -top-5 px-1.5 py-0.5 rounded bg-[#1B1740] text-white text-[9px] font-semibold whitespace-nowrap z-10">
                    {val} pts
                  </div>
                )}
                <div
                  className="w-full max-w-[16px] rounded-t-md transition-all duration-300"
                  style={{
                    height: `${pct}%`,
                    background: 'linear-gradient(180deg, #6D4AFF 0%, #9F85FF 100%)',
                  }}
                />
              </div>
            );
          })}
        </div>
        <div className="flex items-center justify-between gap-2 px-1 mt-1.5">
          {DAY_LABELS.map((day) => (
            <span
              key={day}
              className="flex-1 text-center text-[0.75rem] font-medium text-[#64748B] dark:text-[#9A95C0]"
            >
              {day}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
};
