import React, { useEffect, useMemo, useState } from 'react';
import {
  CalendarDays,
  Check,
  FolderPlus,
  History,
  Plus,
  Search,
  Sparkles,
  Target,
  X,
} from 'lucide-react';
import { NavSection, Priority, ProjectColor, ProjectIcon } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';
import { formatDueDateLabel, getTodayISO } from '../utils/dateUtils';

/* ---------------- Global Command Search (Ctrl + K) ---------------- */
const SEARCHABLE_SECTIONS: Array<{ id: NavSection; label: string; keywords: string }> = [
  { id: 'dashboard', label: 'Dashboard', keywords: 'home main overview' },
  { id: 'inbox', label: 'Inbox', keywords: 'inbox triage tasks' },
  { id: 'today', label: 'Today', keywords: 'today daily due' },
  { id: 'upcoming', label: 'Upcoming', keywords: 'upcoming future schedule' },
  { id: 'calendar', label: 'Calendar', keywords: 'calendar month week day dates' },
  { id: 'projects', label: 'Projects', keywords: 'projects folders workspace' },
  { id: 'analytics', label: 'Analytics', keywords: 'analytics charts score overview' },
  { id: 'focus', label: 'Focus Timer', keywords: 'focus pomodoro break timer' },
  { id: 'ai-tutor', label: 'AI Tutor', keywords: 'ai tutor assistant guide prompt' },
  { id: 'settings', label: 'Settings', keywords: 'settings profile theme pin notifications export' },
];

export const CommandSearchModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onNavigate: (section: NavSection, projectId?: string) => void;
}> = ({ open, onClose, onNavigate }) => {
  const { state, toggleTaskComplete } = useSankalpStore();
  const [query, setQuery] = useState('');

  useEffect(() => {
    if (open) setQuery('');
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const sections = SEARCHABLE_SECTIONS.filter(
      (s) => !q || s.label.toLowerCase().includes(q) || s.keywords.includes(q)
    );
    const tasks = state.tasks.filter(
      (t) =>
        !q ||
        t.title.toLowerCase().includes(q) ||
        t.labels.some((l) => l.toLowerCase().includes(q))
    );
    const projects = state.projects.filter((p) => !q || p.name.toLowerCase().includes(q));
    return {
      sections: sections.slice(0, 5),
      tasks: tasks.slice(0, 6),
      projects: projects.slice(0, 4),
    };
  }, [query, state.tasks, state.projects]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-20 bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] shadow-2xl overflow-hidden">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[#F0F1FA] dark:border-[#2A2550]">
          <Search className="w-4 h-4 text-[#6D4AFF]" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search tasks, projects, or jump to a section..."
            className="flex-1 bg-transparent text-sm text-[#1B1740] dark:text-white focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            className="px-2 py-0.5 rounded-md bg-[#F4F5FC] dark:bg-[#231E48] text-[10.5px] font-semibold text-[#64748B] cursor-pointer"
          >
            ESC
          </button>
        </div>

        <div className="max-h-80 overflow-y-auto p-3 space-y-3 text-xs">
          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8A86AA] px-2 mb-1">
              Tasks ({results.tasks.length})
            </div>
            {results.tasks.length === 0 ? (
              <div className="px-2 py-2 text-[#8A86AA]">No matching tasks.</div>
            ) : (
              results.tasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => toggleTaskComplete(t.id)}
                  className="flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F5F6FC] dark:hover:bg-white/5 cursor-pointer"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className={`w-4 h-4 rounded-full border flex items-center justify-center ${
                        t.completed
                          ? 'bg-[#22C55E] border-[#22C55E] text-white'
                          : 'border-[#CBD5E1]'
                      }`}
                    >
                      {t.completed && <Check className="w-2.5 h-2.5" />}
                    </span>
                    <span className={t.completed ? 'line-through text-[#94A3B8]' : 'font-medium'}>
                      {t.title}
                    </span>
                  </div>
                  <span className="text-[10.5px] text-[#6D4AFF] font-semibold">
                    {formatDueDateLabel(t.dueDate)}
                  </span>
                </div>
              ))
            )}
          </div>

          <div>
            <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8A86AA] px-2 mb-1">
              Projects ({results.projects.length})
            </div>
            {results.projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onNavigate('projects', p.id);
                  onClose();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl hover:bg-[#F5F6FC] dark:hover:bg-white/5 text-left cursor-pointer"
              >
                <span className="font-medium text-[#1B1740] dark:text-white">{p.name}</span>
                <span className="text-[10.5px] text-[#8A86AA]">Open Project →</span>
              </button>
            ))}
          </div>

          {results.sections.length > 0 && (
            <div>
              <div className="text-[10.5px] font-bold uppercase tracking-wider text-[#8A86AA] px-2 mb-1">
                Sections ({results.sections.length})
              </div>
              <div className="flex flex-wrap gap-1.5 px-1">
                {results.sections.map((sec) => (
                  <button
                    key={sec.id}
                    type="button"
                    onClick={() => {
                      onNavigate(sec.id);
                      onClose();
                    }}
                    className="px-3 py-1.5 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] hover:bg-[#6D4AFF] hover:text-white text-[#1B1740] dark:text-white font-semibold transition-colors cursor-pointer"
                  >
                    {sec.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

/* ---------------- New Task Modal ---------------- */
export const NewTaskModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { state, addTask } = useSankalpStore();
  const [title, setTitle] = useState('');
  const [priority, setPriority] = useState<Priority>('P2');
  const [dueDate, setDueDate] = useState(getTodayISO());
  const [projectId, setProjectId] = useState(state.projects[0]?.id || 'proj-sankalp');
  const [label, setLabel] = useState('Work');

  useEffect(() => {
    if (open) {
      setTitle('');
      setPriority('P2');
      setDueDate(getTodayISO());
      setProjectId((prev) =>
        state.projects.some((p) => p.id === prev) ? prev : state.projects[0]?.id || 'proj-sankalp'
      );
      setLabel(state.labels[0] || 'Work');
    }
  }, [open, state.projects, state.labels]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const validProjectId = state.projects.some((p) => p.id === projectId)
      ? projectId
      : state.projects[0]?.id || 'proj-sankalp';
    addTask({ title, priority, dueDate, projectId: validProjectId, labels: [label] });
    setTitle('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#6D4AFF]" />
            <h3 className="text-sm font-bold text-[#1B1740] dark:text-white">Add New Task</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <input
            autoFocus
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g., Revise Graph Algorithms"
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]/30"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
                Priority
              </label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as Priority)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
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
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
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
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
              >
                {state.projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1 text-[#4B4670] dark:text-[#C5C1E3]">
                Label
              </label>
              <select
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
              >
                {state.labels.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#5B577D] dark:text-[#C5C1E3] hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            Create Task
          </button>
        </div>
      </form>
    </div>
  );
};

/* ---------------- New Project Modal ---------------- */
export const NewProjectModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { addProject } = useSankalpStore();
  const [name, setName] = useState('');
  const [color, setColor] = useState<ProjectColor>('purple');
  const [icon, setIcon] = useState<ProjectIcon>('briefcase');
  const [description, setDescription] = useState('');

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    addProject({ name, color, icon, description });
    setName('');
    setDescription('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <FolderPlus className="w-4 h-4 text-[#6D4AFF]" />
            <h3 className="text-sm font-bold text-[#1B1740] dark:text-white">Create New Project</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs">
          <input
            autoFocus
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Project name (e.g., System Design Mastery)"
            className="w-full px-3 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-semibold mb-1">Color Theme</label>
              <select
                value={color}
                onChange={(e) => setColor(e.target.value as ProjectColor)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
              >
                <option value="purple">Purple</option>
                <option value="blue">Blue</option>
                <option value="green">Green</option>
                <option value="orange">Orange</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Icon</label>
              <select
                value={icon}
                onChange={(e) => setIcon(e.target.value as ProjectIcon)}
                className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
              >
                <option value="briefcase">Work / App</option>
                <option value="graduation">Study / Exam</option>
                <option value="home">Personal</option>
                <option value="trending">Roadmap / Growth</option>
                <option value="folder">General</option>
              </select>
            </div>
          </div>

          <textarea
            rows={2}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Short description..."
            className="w-full px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] resize-none"
          />
        </div>

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#5B577D] dark:text-[#C5C1E3] hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-1.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            Create Project
          </button>
        </div>
      </form>
    </div>
  );
};

/* ---------------- Daily Digest Modal ---------------- */
export const DigestModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  const { state, stats } = useSankalpStore();
  if (!open) return null;

  const today = getTodayISO();
  const dueToday = state.tasks.filter((t) => !t.completed && t.dueDate === today);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#6D4AFF]" />
            <h3 className="text-sm font-bold text-[#1B1740] dark:text-white">
              Daily Digest{state.user.name.trim() ? ` — ${state.user.name.trim()}` : ''}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4 text-center">
          <div className="rounded-xl bg-[#F4F1FF] dark:bg-[#231E4D] p-2.5">
            <div className="text-lg font-extrabold text-[#6D4AFF]">{dueToday.length}</div>
            <div className="text-[10.5px] font-medium text-[#5B577D] dark:text-[#C5C1E3]">
              Due Today
            </div>
          </div>
          <div className="rounded-xl bg-[#ECFDF5] dark:bg-[#162B28] p-2.5">
            <div className="text-lg font-extrabold text-[#16A34A]">{stats.completedTasks}</div>
            <div className="text-[10.5px] font-medium text-[#5B577D] dark:text-[#C5C1E3]">
              Completed
            </div>
          </div>
          <div className="rounded-xl bg-[#FFFBEB] dark:bg-[#2E231D] p-2.5">
            <div className="text-lg font-extrabold text-[#D97706]">{state.user.streakDays}d</div>
            <div className="text-[10.5px] font-medium text-[#5B577D] dark:text-[#C5C1E3]">
              Streak 🔥
            </div>
          </div>
        </div>

        <div className="text-xs font-semibold text-[#1B1740] dark:text-white mb-2 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5 text-[#6D4AFF]" />
          <span>Today&apos;s Focus Priorities</span>
        </div>

        <div className="space-y-1.5 max-h-44 overflow-y-auto text-xs">
          {dueToday.length === 0 ? (
            <div className="p-3 rounded-xl bg-[#F7F8FD] dark:bg-[#221D45] text-[#64748B]">
              No pending tasks due today. Great job staying ahead!
            </div>
          ) : (
            dueToday.map((t) => (
              <div
                key={t.id}
                className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F8FD] dark:bg-[#221D45]"
              >
                <span className="font-medium truncate">{t.title}</span>
                <span className="text-[10.5px] font-bold text-[#6D4AFF]">{t.priority}</span>
              </div>
            ))
          )}
        </div>

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#6D4AFF] text-white text-xs font-semibold cursor-pointer"
          >
            Got it
          </button>
        </div>
      </div>
    </div>
  );
};

/* ---------------- Version 1 Backup Info Modal ---------------- */
export const RevertInfoModal: React.FC<{ open: boolean; onClose: () => void }> = ({
  open,
  onClose,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] p-5 shadow-2xl text-xs">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-[#6D4AFF]" />
            <h3 className="text-sm font-bold text-[#1B1740] dark:text-white">
              Version Control &amp; Rollback
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <p className="text-[#4B4670] dark:text-[#C5C1E3] leading-relaxed">
          Version 1 baseline is preserved at <code>versions/v1/App.tsx</code>. All tasks,
          projects, focus sessions, and settings are stored independently in browser storage so
          reverting never deletes user records.
        </p>
        <div className="mt-3 p-2.5 rounded-xl bg-[#F4F5FC] dark:bg-[#231E48] font-mono text-[11px] text-[#1B1740] dark:text-[#E5E2FA]">
          npm run revert:v1
        </div>
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-full bg-[#6D4AFF] text-white font-semibold cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};

export { Target };
