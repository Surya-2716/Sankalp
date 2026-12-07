import React from 'react';
import { AlertCircle, Check, Clock, TrendingDown, TrendingUp } from 'lucide-react';
import { useSankalpStore } from '../store/useSankalpStore';

export type StatFilterType = 'all' | 'completed' | 'pending' | 'overdue';

interface StatCardsProps {
  activeFilter?: StatFilterType;
  onSelectFilter?: (filter: StatFilterType) => void;
}

export const StatCards: React.FC<StatCardsProps> = ({ activeFilter, onSelectFilter }) => {
  const { stats, state } = useSankalpStore();

  const completionTrend = stats.totalTasks > 0 ? Math.round((stats.completedTasks / stats.totalTasks) * 20) : 0;
  const pendingTrend = stats.totalTasks > 0 ? Math.round((stats.pendingTasks / stats.totalTasks) * 15) : 0;
  const overdueTrend = stats.overdueTasks === 0 ? 0 : Math.min(15, stats.overdueTasks * 2);

  const cards: Array<{
    key: StatFilterType;
    label: string;
    value: number;
    trendText: string;
    trendPositive: boolean;
    icon: React.ComponentType<{ className?: string }>;
    iconBg: string;
    cardGradient: string;
    cardDarkGradient: string;
    trendPillClass: string;
    strokeColor: string;
    fillColor: string;
    sparkPath: string;
  }> = [
    {
      key: 'all',
      label: 'Total Tasks',
      value: stats.totalTasks,
      trendText: `${Math.max(4, Math.min(25, state.tasks.length > 0 ? 8 : 0))}%`,
      trendPositive: true,
      icon: Check,
      iconBg: 'bg-gradient-to-br from-[#7C5CFC] to-[#5B3DF5] text-white shadow-[0_6px_14px_rgba(109,74,255,0.32)]',
      cardGradient: 'linear-gradient(180deg, #FFFFFF 0%, #F4F1FF 100%)',
      cardDarkGradient: 'linear-gradient(180deg, #1B1738 0%, #241E4D 100%)',
      trendPillClass: 'bg-[#E6F8EE] text-[#10B981] dark:bg-[#10B981]/15 dark:text-[#34D399]',
      strokeColor: '#7C5CFC',
      fillColor: '#7C5CFC',
      sparkPath: 'M0,22 C18,20 26,12 42,15 C58,18 70,8 86,10 C102,12 114,4 130,3',
    },
    {
      key: 'completed',
      label: 'Completed',
      value: stats.completedTasks,
      trendText: `${completionTrend}%`,
      trendPositive: true,
      icon: Check,
      iconBg: 'bg-gradient-to-br from-[#22C55E] to-[#16A34A] text-white shadow-[0_6px_14px_rgba(34,197,94,0.3)]',
      cardGradient: 'linear-gradient(180deg, #FFFFFF 0%, #ECFDF5 100%)',
      cardDarkGradient: 'linear-gradient(180deg, #17202D 0%, #162B28 100%)',
      trendPillClass: 'bg-[#E6F8EE] text-[#10B981] dark:bg-[#10B981]/15 dark:text-[#34D399]',
      strokeColor: '#22C55E',
      fillColor: '#22C55E',
      sparkPath: 'M0,24 C20,22 34,18 52,19 C70,20 84,12 102,13 C114,14 122,5 130,4',
    },
    {
      key: 'pending',
      label: 'Pending',
      value: stats.pendingTasks,
      trendText: `${pendingTrend}%`,
      trendPositive: false,
      icon: Clock,
      iconBg: 'bg-gradient-to-br from-[#FBBF24] to-[#F59E0B] text-white shadow-[0_6px_14px_rgba(245,158,11,0.3)]',
      cardGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FFFBEB 100%)',
      cardDarkGradient: 'linear-gradient(180deg, #211C2E 0%, #2E231D 100%)',
      trendPillClass: 'bg-[#FEE2E2]/80 text-[#EF4444] dark:bg-[#EF4444]/15 dark:text-[#F87171]',
      strokeColor: '#F59E0B',
      fillColor: '#F59E0B',
      sparkPath: 'M0,14 C22,12 36,20 56,16 C74,12 88,18 106,15 C118,13 124,17 130,18',
    },
    {
      key: 'overdue',
      label: 'Overdue',
      value: stats.overdueTasks,
      trendText: `${overdueTrend}%`,
      trendPositive: false,
      icon: AlertCircle,
      iconBg: 'bg-gradient-to-br from-[#F43F5E] to-[#E11D48] text-white shadow-[0_6px_14px_rgba(244,63,94,0.3)]',
      cardGradient: 'linear-gradient(180deg, #FFFFFF 0%, #FFF1F2 100%)',
      cardDarkGradient: 'linear-gradient(180deg, #23182A 0%, #311928 100%)',
      trendPillClass: 'bg-[#FFE4E6] text-[#E11D48] dark:bg-[#F43F5E]/15 dark:text-[#FB7185]',
      strokeColor: '#F43F5E',
      fillColor: '#F43F5E',
      sparkPath: 'M0,20 C22,18 38,22 58,15 C78,8 96,17 112,16 C122,15 126,18 130,19',
    },
  ];

  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
      {cards.map((card) => {
        const Icon = card.icon;
        const isSelected = activeFilter === card.key;
        const gradId = `spark-${card.key}`;
        return (
          <button
            key={card.key}
            type="button"
            title={`Click to filter My Tasks by ${card.label}`}
            onClick={() => onSelectFilter?.(card.key)}
            className={`relative overflow-hidden rounded-[18px] p-4 pb-0 text-left border transition-all duration-150 cursor-pointer shadow-[0_4px_18px_rgba(27,23,64,0.05)] hover:-translate-y-0.5 hover:border-[#6D4AFF]/50 ${
              isSelected
                ? 'border-[#6D4AFF] ring-2 ring-[#6D4AFF]/25'
                : 'border-white/90 dark:border-[#2E2957]'
            }`}
            style={{
              background: card.cardGradient,
            }}
          >
            {/* Dark mode overlay background */}
            <div
              className="hidden dark:block absolute inset-0 pointer-events-none"
              style={{ background: card.cardDarkGradient }}
            />

            <div className="relative z-10 flex items-start justify-between gap-2">
              <div className="flex items-center gap-3">
                <div
                  className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${card.iconBg}`}
                >
                  <Icon className="w-[18px] h-[18px] stroke-[2.5]" />
                </div>
                <div>
                  <div className="text-[1.6rem] font-extrabold text-[#1B1740] dark:text-white leading-none tabular-nums">
                    {card.value}
                  </div>
                  <div className="text-[0.8125rem] font-semibold text-[#5B577D] dark:text-[#B8B3DC] mt-1">
                    {card.label}
                  </div>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-0.5 px-2.5 py-0.5 rounded-full text-[0.75rem] font-bold shrink-0 ${card.trendPillClass}`}
              >
                {card.trendPositive ? (
                  <TrendingUp className="w-2.5 h-2.5" />
                ) : (
                  <TrendingDown className="w-2.5 h-2.5" />
                )}
                <span>{card.trendText}</span>
              </span>
            </div>

            {/* Bottom smooth sparkline */}
            <div className="relative z-10 -mx-3.5 mt-1.5 h-[26px]">
              <svg viewBox="0 0 130 28" preserveAspectRatio="none" className="w-full h-full">
                <defs>
                  <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={card.fillColor} stopOpacity="0.28" />
                    <stop offset="100%" stopColor={card.fillColor} stopOpacity="0.02" />
                  </linearGradient>
                </defs>
                <path d={`${card.sparkPath} L130,28 L0,28 Z`} fill={`url(#${gradId})`} />
                <path
                  d={card.sparkPath}
                  fill="none"
                  stroke={card.strokeColor}
                  strokeWidth="1.8"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </button>
        );
      })}
    </div>
  );
};
