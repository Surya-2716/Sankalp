import React, { useState } from 'react';
import { ArrowRight, Check, FolderPlus, History, Plus, Star, Target } from 'lucide-react';
import { ActivityItem } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';
import { formatRelativeTime } from '../utils/dateUtils';

export const RecentActivityPanel: React.FC = () => {
  const { state } = useSankalpStore();
  const [expanded, setExpanded] = useState(false);

  const visibleActivities = expanded ? state.activities.slice(0, 12) : state.activities.slice(0, 3);

  const renderBadge = (type: ActivityItem['type']) => {
    if (type === 'completed') {
      return (
        <span className="w-5 h-5 rounded-full bg-[#DCFCE7] text-[#16A34A] dark:bg-[#22C55E]/20 dark:text-[#4ADE80] flex items-center justify-center shrink-0">
          <Check className="w-3 h-3 stroke-[3]" />
        </span>
      );
    }
    if (type === 'starred') {
      return (
        <span className="w-5 h-5 rounded-full bg-[#FEF3C7] text-[#F59E0B] dark:bg-[#F59E0B]/20 dark:text-[#FBBF24] flex items-center justify-center shrink-0">
          <Star className="w-3 h-3 fill-current" />
        </span>
      );
    }
    if (type === 'focus') {
      return (
        <span className="w-5 h-5 rounded-full bg-[#EDE9FE] text-[#7C3AED] dark:bg-[#7C3AED]/25 dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
          <Target className="w-3 h-3" />
        </span>
      );
    }
    if (type === 'project') {
      return (
        <span className="w-5 h-5 rounded-full bg-[#DBEAFE] text-[#2563EB] dark:bg-[#3B82F6]/20 dark:text-[#93C5FD] flex items-center justify-center shrink-0">
          <FolderPlus className="w-3 h-3" />
        </span>
      );
    }
    return (
      <span className="w-5 h-5 rounded-full bg-[#EDE9FE] text-[#6D4AFF] dark:bg-[#6D4AFF]/25 dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
        <Plus className="w-3 h-3 stroke-[2.8]" />
      </span>
    );
  };

  return (
    <section
      className="flex flex-col justify-between rounded-[20px] bg-white dark:bg-[#191635] p-4 shadow-[0_4px_20px_rgba(27,23,64,0.05)] border border-[#E8EAF7] dark:border-[#2E2957] h-full"
      aria-label="Recent Activity"
    >
      <div className="flex items-center justify-between mb-2.5">
        <div className="flex items-center gap-1.5">
          <History className="w-[18px] h-[18px] text-[#312B63] dark:text-[#A78BFA]" />
          <h2 className="text-[1rem] font-bold text-[#1B1740] dark:text-white tracking-tight">
            Recent Activity
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-[#5B4CE6] dark:text-[#A78BFA] hover:underline cursor-pointer"
        >
          <span>{expanded ? 'Show Less' : 'View All'}</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className={`space-y-3 ${expanded ? 'max-h-[160px] overflow-y-auto pr-1' : ''}`}>
        {visibleActivities.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-2 text-[0.8125rem]">
            <div className="flex items-center gap-2 min-w-0">
              {renderBadge(item.type)}
              <span className="text-[#1E1B4B] dark:text-[#ECEAFF] font-medium truncate">
                {item.title}
              </span>
            </div>
            <span className="text-[0.75rem] text-[#8A86AA] shrink-0 tabular-nums">
              {formatRelativeTime(item.timestamp)}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
};
