import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calendar,
  Check,
  CheckSquare,
  Folder,
  Plus,
  SlidersHorizontal,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { Priority, Task, TaskViewMode } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';
import { formatDueDateLabel, getTodayISO, isOverdueDate } from '../utils/dateUtils';
import { StatFilterType } from './StatCards';

interface MyTasksPanelProps {
  searchQuery?: string;
  statFilter?: StatFilterType;
  onClearStatFilter?: () => void;
  onViewAll: () => void;
}

const PRIORITY_STYLES: Record<
  Priority,
  { bar: string; badge: string; label: string }
> = {
  P1: {
    bar: 'bg-[#EF4444]',
    badge: 'bg-[#FEE2E2] text-[#EF4444] dark:bg-[#EF4444]/20 dark:text-[#FCA5A5]',
    label: 'P1',
  },
  P2: {
    bar: 'bg-[#F59E0B]',
    badge: 'bg-[#FFEDD5] text-[#F97316] dark:bg-[#F59E0B]/20 dark:text-[#FCD34D]',
    label: 'P2',
  },
  P3: {
    bar: 'bg-[#3B82F6]',
    badge: 'bg-[#DBEAFE] text-[#3B82F6] dark:bg-[#3B82F6]/20 dark:text-[#93C5FD]',
    label: 'P3',
  },
  P4: {
    bar: 'bg-[#8B5CF6]',
    badge: 'bg-[#EDE9FE] text-[#7C3AED] dark:bg-[#8B5CF6]/20 dark:text-[#C4B5FD]',
    label: 'P4',
  },
};

const PRIORITY_CYCLE: Priority[] = ['P1', 'P2', 'P3', 'P4'];

export const MyTasksPanel: React.FC<MyTasksPanelProps> = ({
  searchQuery = '',
  statFilter = 'all',
  onClearStatFilter,
  onViewAll,
}) => {
  const { state, addTask, updateTask, toggleTaskComplete, toggleTaskStar, deleteTask } =
    useSankalpStore();

  const [viewMode, setViewMode] = useState<TaskViewMode>('list');
  const [quickTitle, setQuickTitle] = useState('');
  const [quickPriority, setQuickPriority] = useState<Priority>('P2');
  const [filterOpen, setFilterOpen] = useState(false);
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'ALL'>('ALL');
  const [showCompleted, setShowCompleted] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);

  const projectMap = useMemo(() => {
    const map = new Map<string, string>();
    state.projects.forEach((p) => map.set(p.id, p.name));
    return map;
  }, [state.projects]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return state.tasks.filter((task) => {
      if (statFilter === 'completed' && !task.completed) return false;
      if (statFilter === 'pending' && (task.completed || isOverdueDate(task.dueDate, task.completed)))
        return false;
      if (statFilter === 'overdue' && !isOverdueDate(task.dueDate, task.completed)) return false;
      if (statFilter === 'all' && !showCompleted && task.completed) return false;

      if (priorityFilter !== 'ALL' && task.priority !== priorityFilter) return false;

      if (q) {
        const projName = (projectMap.get(task.projectId) || '').toLowerCase();
        const labelStr = task.labels.join(' ').toLowerCase();
        return (
          task.title.toLowerCase().includes(q) ||
          projName.includes(q) ||
          labelStr.includes(q)
        );
      }
      return true;
    });
  }, [state.tasks, searchQuery, statFilter, showCompleted, priorityFilter, projectMap]);

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = quickTitle.trim();
    if (!trimmed) return;
    if (statFilter === 'completed' || statFilter === 'overdue') {
      onClearStatFilter?.();
    }
    addTask({
      title: trimmed,
      priority: quickPriority,
      dueDate: getTodayISO(),
      projectId: state.projects[0]?.id,
      labels: ['Work'],
    });
    setQuickTitle('');
  };

  const cyclePriority = (task: Task) => {
    const idx = PRIORITY_CYCLE.indexOf(task.priority);
    const next = PRIORITY_CYCLE[(idx + 1) % PRIORITY_CYCLE.length];
    updateTask(task.id, { priority: next });
  };

  const groupedByDate = useMemo(() => {
    const groups: Record<string, Task[]> = {};
    filteredTasks.forEach((t) => {
      const label = formatDueDateLabel(t.dueDate);
      if (!groups[label]) groups[label] = [];
      groups[label].push(t);
    });
    return Object.entries(groups);
  }, [filteredTasks]);

  return (
    <section
      className="relative flex flex-col justify-between rounded-[20px] bg-white dark:bg-[#191635] p-4 shadow-[0_4px_20px_rgba(27,23,64,0.05)] border border-[#E8EAF7] dark:border-[#2E2957] h-full min-h-[310px]"
      aria-label="My Tasks"
    >
      {/* Panel Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#F1F2FA] dark:border-[#2A2550]">
          <div className="flex items-center gap-2">
            <CheckSquare className="w-[18px] h-[18px] text-[#312B63] dark:text-[#A78BFA]" />
            <h2 className="text-[1rem] font-bold text-[#1B1740] dark:text-white tracking-tight">
              My Tasks
            </h2>
            {statFilter !== 'all' && (
              <button
                type="button"
                onClick={onClearStatFilter}
                className="text-[0.75rem] font-semibold px-2.5 py-0.5 rounded-full bg-[#EDE9FE] text-[#6D4AFF] hover:bg-[#DDD6FE] cursor-pointer"
              >
                {statFilter} ×
              </button>
            )}
          </div>

          <div className="flex items-center gap-2.5">
            {/* List / Board / Calendar Switcher */}
            <div className="flex items-center bg-[#F4F5FC] dark:bg-[#231E48] p-0.5 rounded-full text-[0.78rem] font-medium">
              {(['list', 'board', 'calendar'] as TaskViewMode[]).map((tab) => (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setViewMode(tab)}
                  className={`px-3 py-1 rounded-full capitalize transition-all cursor-pointer ${
                    viewMode === tab
                      ? 'bg-[#6D4AFF] text-white font-semibold shadow-xs'
                      : 'text-[#5B577D] dark:text-[#BDB7E0] hover:text-[#1B1740] dark:hover:text-white'
                  }`}
                >
                  {tab}
                </button>
              ))}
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
        </div>

        {/* Body */}
        {viewMode === 'list' && (
          <div className="divide-y divide-[#F3F4FB] dark:divide-[#27224B] max-h-[245px] overflow-y-auto pr-0.5 mt-1">
            {filteredTasks.length === 0 ? (
              <div className="py-10 text-center text-sm text-[#8A86AA]">
                No matching tasks. Add a task below!
              </div>
            ) : (
              filteredTasks.map((task) => {
                const pStyle = PRIORITY_STYLES[task.priority];
                const overdue = isOverdueDate(task.dueDate, task.completed);
                const projectTag =
                  task.labels[0] || projectMap.get(task.projectId) || 'Work';

                return (
                  <div
                    key={task.id}
                    className="group flex items-center justify-between gap-2 py-2.5 px-1.5 rounded-xl hover:bg-[#F8F9FE] dark:hover:bg-white/[0.04] transition-colors"
                  >
                    <div className="flex items-center gap-3 min-w-0 flex-1">
                      {/* Colored vertical priority strip */}
                      <span
                        className={`w-[3.5px] h-6 rounded-full shrink-0 ${pStyle.bar}`}
                        aria-hidden="true"
                      />

                      {/* Checkbox */}
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(task.id)}
                        aria-label={`Mark "${task.title}" as ${task.completed ? 'incomplete' : 'complete'}`}
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                          task.completed
                            ? 'bg-[#22C55E] border-[#22C55E] text-white'
                            : 'border-[#CBD5E1] dark:border-[#4B447E] hover:border-[#6D4AFF]'
                        }`}
                      >
                        {task.completed && <Check className="w-3 h-3 stroke-[3]" />}
                      </button>

                      {/* Task Title (click to edit) */}
                      <button
                        type="button"
                        onClick={() => setEditingTask(task)}
                        title="Click to edit task details"
                        className={`text-left text-[0.875rem] font-medium truncate cursor-pointer hover:text-[#6D4AFF] ${
                          task.completed
                            ? 'line-through text-[#94A3B8]'
                            : 'text-[#1E1B4B] dark:text-[#F1EFFF]'
                        }`}
                      >
                        {task.title}
                      </button>
                    </div>

                    {/* Right Metadata Columns */}
                    <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
                      <button
                        type="button"
                        onClick={() => cyclePriority(task)}
                        title="Click to cycle priority"
                        className={`px-2 py-0.5 rounded-md text-[0.75rem] font-bold cursor-pointer ${pStyle.badge}`}
                      >
                        {pStyle.label}
                      </button>

                      <span
                        className={`hidden sm:inline-flex items-center gap-1 text-[0.8125rem] min-w-[72px] ${
                          overdue
                            ? 'text-[#EF4444] font-semibold'
                            : 'text-[#64748B] dark:text-[#A8A3CE]'
                        }`}
                      >
                        <Calendar className="w-3.5 h-3.5 opacity-75 shrink-0" />
                        <span>{formatDueDateLabel(task.dueDate)}</span>
                      </span>

                      <span className="hidden md:inline-flex items-center gap-1 text-[0.8125rem] text-[#64748B] dark:text-[#A8A3CE] min-w-[72px]">
                        <Folder className="w-3.5 h-3.5 text-[#8B5CF6]/70 shrink-0" />
                        <span className="truncate max-w-[68px]">{projectTag}</span>
                      </span>

                      <button
                        type="button"
                        onClick={() => toggleTaskStar(task.id)}
                        aria-label="Toggle star"
                        className="p-1 text-[#94A3B8] hover:text-amber-500 transition-colors cursor-pointer"
                      >
                        <Star
                          className={`w-4 h-4 ${
                            task.starred ? 'fill-amber-400 text-amber-400' : ''
                          }`}
                        />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {viewMode === 'board' && (
          <div className="grid grid-cols-3 gap-2 mt-2.5 max-h-[190px] overflow-y-auto">
            {[
              {
                title: 'Urgent (P1)',
                items: filteredTasks.filter((t) => !t.completed && t.priority === 'P1'),
                accent: 'text-[#EF4444]',
              },
              {
                title: 'Active',
                items: filteredTasks.filter((t) => !t.completed && t.priority !== 'P1'),
                accent: 'text-[#6D4AFF]',
              },
              {
                title: 'Done',
                items: state.tasks.filter((t) => t.completed).slice(0, 4),
                accent: 'text-[#10B981]',
              },
            ].map((col) => (
              <div
                key={col.title}
                className="rounded-xl bg-[#F7F8FD] dark:bg-[#221D45] p-2 border border-[#ECEEF9] dark:border-[#302A5C]"
              >
                <div className={`text-[10.5px] font-bold mb-1.5 ${col.accent}`}>
                  {col.title} ({col.items.length})
                </div>
                <div className="space-y-1.5">
                  {col.items.slice(0, 3).map((t) => (
                    <div
                      key={t.id}
                      onClick={() => setEditingTask(t)}
                      className="p-1.5 rounded-lg bg-white dark:bg-[#191635] text-[11px] font-medium text-[#1B1740] dark:text-white shadow-2xs cursor-pointer truncate border border-[#ECEEF8] dark:border-[#2F295A]"
                    >
                      {t.title}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {viewMode === 'calendar' && (
          <div className="mt-2 max-h-[190px] overflow-y-auto space-y-2 pr-1">
            {groupedByDate.map(([dateLabel, items]) => (
              <div key={dateLabel}>
                <div className="text-[10.5px] font-bold text-[#6D4AFF] uppercase tracking-wider mb-1">
                  {dateLabel}
                </div>
                <div className="space-y-1">
                  {items.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#F7F8FD] dark:bg-[#221D45] text-[12px]"
                    >
                      <button
                        type="button"
                        onClick={() => toggleTaskComplete(t.id)}
                        className="flex items-center gap-2 text-left truncate cursor-pointer"
                      >
                        <span
                          className={`w-2 h-2 rounded-full ${PRIORITY_STYLES[t.priority].bar}`}
                        />
                        <span className="truncate">{t.title}</span>
                      </button>
                      <span className="text-[10.5px] text-[#7D789E]">{t.priority}</span>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Bottom Quick-Add Bar */}
      <div className="relative mt-3">
        <form
          onSubmit={handleQuickAdd}
          className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-[#F4F3FF] dark:bg-[#221D45] border border-[#EAE6FF] dark:border-[#342D66]"
        >
          <div className="flex items-center gap-2.5 flex-1 min-w-0">
            <button
              type="submit"
              aria-label="Add task"
              className="w-6 h-6 rounded-full bg-[#6D4AFF] hover:bg-[#5B3DF5] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
            </button>
            <input
              type="text"
              value={quickTitle}
              onChange={(e) => setQuickTitle(e.target.value)}
              placeholder="Add a new task..."
              className="w-full bg-transparent text-[0.875rem] text-[#1B1740] dark:text-white placeholder-[#6E6991] dark:placeholder-[#9D98C5] focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {quickTitle.trim().length > 0 && (
              <select
                value={quickPriority}
                onChange={(e) => setQuickPriority(e.target.value as Priority)}
                className="text-[10.5px] font-bold bg-white dark:bg-[#191635] text-[#6D4AFF] rounded-md px-1.5 py-0.5 border border-[#DDD8FF] dark:border-[#3B3373]"
              >
                <option value="P1">P1</option>
                <option value="P2">P2</option>
                <option value="P3">P3</option>
                <option value="P4">P4</option>
              </select>
            )}
            <button
              type="button"
              onClick={() => setFilterOpen((v) => !v)}
              title="Filter tasks"
              className={`p-1 rounded-lg transition-colors cursor-pointer ${
                filterOpen || priorityFilter !== 'ALL' || showCompleted
                  ? 'bg-[#6D4AFF]/15 text-[#6D4AFF]'
                  : 'text-[#6E6991] hover:text-[#1B1740] dark:text-[#A8A3CE]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
            </button>
          </div>
        </form>

        {filterOpen && (
          <div className="absolute bottom-full right-0 mb-2 w-56 rounded-xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] shadow-xl p-3 z-30 text-xs">
            <div className="font-bold mb-2 text-[#1B1740] dark:text-white">Filter Tasks</div>
            <div className="flex flex-wrap gap-1 mb-2.5">
              {(['ALL', 'P1', 'P2', 'P3', 'P4'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setPriorityFilter(p)}
                  className={`px-2 py-0.5 rounded-md font-semibold cursor-pointer ${
                    priorityFilter === p
                      ? 'bg-[#6D4AFF] text-white'
                      : 'bg-[#F3F4FB] dark:bg-[#26214D] text-[#5B577D] dark:text-[#C5C1E3]'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
            <label className="flex items-center gap-2 cursor-pointer text-[#4B4670] dark:text-[#C5C1E3]">
              <input
                type="checkbox"
                checked={showCompleted}
                onChange={(e) => setShowCompleted(e.target.checked)}
                className="accent-[#6D4AFF]"
              />
              <span>Show completed tasks</span>
            </label>
          </div>
        )}
      </div>

      {/* Edit Task Modal */}
      {editingTask && (
        <TaskEditModal
          task={editingTask}
          projects={state.projects}
          onClose={() => setEditingTask(null)}
          onSave={(patch) => {
            updateTask(editingTask.id, patch);
            setEditingTask(null);
          }}
          onDelete={() => {
            deleteTask(editingTask.id);
            setEditingTask(null);
          }}
        />
      )}
    </section>
  );
};

interface TaskEditModalProps {
  task: Task;
  projects: Array<{ id: string; name: string }>;
  onClose: () => void;
  onSave: (patch: Partial<Task>) => void;
  onDelete: () => void;
}

export const TaskEditModal: React.FC<TaskEditModalProps> = ({
  task,
  projects,
  onClose,
  onSave,
  onDelete,
}) => {
  const [title, setTitle] = useState(task.title);
  const [priority, setPriority] = useState<Priority>(task.priority);
  const [dueDate, setDueDate] = useState(task.dueDate);
  const [projectId, setProjectId] = useState(task.projectId);
  const [label, setLabel] = useState(task.labels[0] || 'Work');
  const [notes, setNotes] = useState(task.notes || '');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-bold text-[#1B1740] dark:text-white">Edit Task</h3>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <div>
            <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
              Task Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
              >
                <option value="P1">P1 — Urgent</option>
                <option value="P2">P2 — High</option>
                <option value="P3">P3 — Medium</option>
                <option value="P4">P4 — Low</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
                Due Date
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
                Project
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
                Category Tag
              </label>
              <input
                type="text"
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
              />
            </div>
          </div>

          <div>
            <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
              Notes
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white resize-none"
            />
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <button
            type="button"
            onClick={onDelete}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-semibold text-[#EF4444] hover:bg-[#FEE2E2]/60 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Delete</span>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#5B577D] hover:bg-[#F3F4FB] dark:text-[#C5C1E3] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() =>
                onSave({
                  title: title.trim() || task.title,
                  priority,
                  dueDate,
                  projectId,
                  labels: [label.trim() || 'Work'],
                  notes,
                })
              }
              className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white text-xs font-semibold shadow-sm cursor-pointer"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
