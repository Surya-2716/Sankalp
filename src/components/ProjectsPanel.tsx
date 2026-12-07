import React from 'react';
import {
  ArrowRight,
  Briefcase,
  Folder,
  FolderKanban,
  GraduationCap,
  Home,
  TrendingUp,
} from 'lucide-react';
import { Project, ProjectColor, ProjectIcon } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';

interface ProjectsPanelProps {
  onViewAll: () => void;
  onSelectProject: (projectId: string) => void;
}

const COLOR_STYLES: Record<
  ProjectColor,
  { cardBg: string; darkBg: string; iconColor: string; barColor: string }
> = {
  purple: {
    cardBg: 'bg-[#EEF0FF]',
    darkBg: 'dark:bg-[#231E4D]',
    iconColor: 'text-[#6D4AFF]',
    barColor: 'bg-[#6D4AFF]',
  },
  blue: {
    cardBg: 'bg-[#EAF4FF]',
    darkBg: 'dark:bg-[#192948]',
    iconColor: 'text-[#3B82F6]',
    barColor: 'bg-[#3B82F6]',
  },
  green: {
    cardBg: 'bg-[#EAFBF2]',
    darkBg: 'dark:bg-[#152E28]',
    iconColor: 'text-[#22C55E]',
    barColor: 'bg-[#22C55E]',
  },
  orange: {
    cardBg: 'bg-[#FFF4EA]',
    darkBg: 'dark:bg-[#31231B]',
    iconColor: 'text-[#F59E0B]',
    barColor: 'bg-[#F59E0B]',
  },
};

function renderProjectIcon(icon: ProjectIcon, className: string) {
  if (icon === 'briefcase') return <Briefcase className={className} />;
  if (icon === 'graduation') return <GraduationCap className={className} />;
  if (icon === 'home') return <Home className={className} />;
  if (icon === 'trending') return <TrendingUp className={className} />;
  return <Folder className={className} />;
}

export const ProjectsPanel: React.FC<ProjectsPanelProps> = ({
  onViewAll,
  onSelectProject,
}) => {
  const { state } = useSankalpStore();

  const computeProjectPct = (proj: Project): number => {
    const projectTasks = state.tasks.filter((t) => t.projectId === proj.id);
    if (projectTasks.length === 0) return 0;
    const done = projectTasks.filter((t) => t.completed).length;
    return Math.round((done / projectTasks.length) * 100);
  };

  const visibleProjects = state.projects.slice(0, 4);

  return (
    <section
      className="flex flex-col justify-between rounded-[20px] bg-white dark:bg-[#191635] p-4 shadow-[0_4px_20px_rgba(27,23,64,0.05)] border border-[#E8EAF7] dark:border-[#2E2957] h-full"
      aria-label="Projects"
    >
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <FolderKanban className="w-[18px] h-[18px] text-[#312B63] dark:text-[#A78BFA]" />
          <h2 className="text-[1rem] font-bold text-[#1B1740] dark:text-white tracking-tight">
            Projects
          </h2>
        </div>

        <button
          type="button"
          onClick={onViewAll}
          className="inline-flex items-center gap-1 text-[0.8125rem] font-semibold text-[#5B4CE6] dark:text-[#A78BFA] hover:underline cursor-pointer"
        >
          <span>View All</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {visibleProjects.map((proj) => {
          const pct = computeProjectPct(proj);
          const style = COLOR_STYLES[proj.color] || COLOR_STYLES.purple;

          return (
            <button
              key={proj.id}
              type="button"
              onClick={() => onSelectProject(proj.id)}
              className={`group flex flex-col justify-between text-left rounded-[14px] p-3 transition-all hover:-translate-y-0.5 cursor-pointer ${style.cardBg} ${style.darkBg}`}
            >
              <div>
                <div className="mb-2">
                  {renderProjectIcon(proj.icon, `w-[18px] h-[18px] ${style.iconColor}`)}
                </div>
                <div className="text-[0.84rem] font-semibold text-[#1E1B4B] dark:text-white leading-snug truncate">
                  {proj.name}
                </div>
              </div>

              <div className="mt-2.5">
                <div className="text-[1.125rem] font-extrabold text-[#1B1740] dark:text-white tabular-nums leading-tight">
                  {pct}%
                </div>
                <div className="mt-1.5 h-[6px] w-full rounded-full bg-white/80 dark:bg-black/25 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${style.barColor}`}
                    style={{ width: `${Math.max(4, pct)}%` }}
                  />
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
