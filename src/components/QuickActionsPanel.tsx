import React from 'react';
import { CalendarDays, Folder, Play, Plus, Zap } from 'lucide-react';

interface QuickActionsPanelProps {
  onAddTask: () => void;
  onNewProject: () => void;
  onOpenCalendar: () => void;
  onStartFocus: () => void;
}

export const QuickActionsPanel: React.FC<QuickActionsPanelProps> = ({
  onAddTask,
  onNewProject,
  onOpenCalendar,
  onStartFocus,
}) => {
  const actions = [
    {
      label: 'Add Task',
      icon: Plus,
      onClick: onAddTask,
    },
    {
      label: 'New Project',
      icon: Folder,
      onClick: onNewProject,
    },
    {
      label: 'Open Calendar',
      icon: CalendarDays,
      onClick: onOpenCalendar,
    },
    {
      label: 'Start Focus',
      icon: Play,
      onClick: onStartFocus,
    },
  ];

  return (
    <section
      className="flex flex-col justify-between rounded-[20px] bg-white dark:bg-[#191635] p-4 shadow-[0_4px_20px_rgba(27,23,64,0.05)] border border-[#E8EAF7] dark:border-[#2E2957] h-full"
      aria-label="Quick Actions"
    >
      <div className="flex items-center gap-2 mb-3">
        <Zap className="w-[18px] h-[18px] text-[#312B63] dark:text-[#A78BFA]" />
        <h2 className="text-[1rem] font-bold text-[#1B1740] dark:text-white tracking-tight">
          Quick Actions
        </h2>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {actions.map((action) => {
          const Icon = action.icon;
          return (
            <button
              key={action.label}
              type="button"
              onClick={action.onClick}
              className="group flex flex-col items-center justify-center gap-2 rounded-[14px] bg-[#F5F6FC] hover:bg-[#ECEFFE] dark:bg-[#221D45] dark:hover:bg-[#2B2457] py-3.5 px-2 transition-all hover:-translate-y-0.5 cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl bg-white dark:bg-[#191635] shadow-[0_2px_8px_rgba(109,74,255,0.12)] flex items-center justify-center text-[#6D4AFF] group-hover:scale-105 transition-transform">
                <Icon
                  className={`w-[19px] h-[19px] ${
                    action.label === 'Start Focus' || action.label === 'New Project'
                      ? 'fill-[#6D4AFF]/90'
                      : 'stroke-[2.5]'
                  }`}
                />
              </div>
              <span className="text-[0.8125rem] font-semibold text-[#1E1B4B] dark:text-[#ECEAFF] text-center leading-tight">
                {action.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
