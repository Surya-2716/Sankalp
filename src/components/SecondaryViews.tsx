import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bot,
  Check,
  Download,
  FolderPlus,
  Lock,
  Plus,
  Send,
  ShieldCheck,
  Sparkles,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { NavSection, Priority } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';
import {
  getUnifiedNotificationPermission,
  requestUnifiedNotificationPermission,
  UnifiedNotificationPermission,
} from '../utils/notifications';
import { formatDueDateLabel, getTodayISO, isOverdueDate } from '../utils/dateUtils';
import { CalendarPanel } from './CalendarPanel';
import { FocusTimerPanel } from './FocusTimerPanel';
import { ProductivityOverviewPanel } from './ProductivityOverviewPanel';
import { StatCards } from './StatCards';

interface SecondaryViewProps {
  section: Exclude<NavSection, 'dashboard'>;
  selectedProjectId: string | null;
  onBackToDashboard: () => void;
  onOpenNewTask: () => void;
  onOpenNewProject: () => void;
  onLockApp: () => void;
}

export const SecondaryViews: React.FC<SecondaryViewProps> = ({
  section,
  selectedProjectId,
  onBackToDashboard,
  onOpenNewTask,
  onOpenNewProject,
  onLockApp,
}) => {
  const {
    state,
    toggleTaskComplete,
    toggleTaskStar,
    deleteTask,
    deleteProject,
    sendTutorMessage,
    clearTutorHistory,
    addTask,
    updateUserProfile,
    updateNotificationSettings,
    toggleNotificationsWithPermission,
    sendTestReminderNotification,
    setAppLockPin,
    disableAppLockPin,
    exportUserDataJSON,
    importUserDataJSON,
    deleteAllUserData,
    setTheme,
    setTextScale,
  } = useSankalpStore();

  const [chatInput, setChatInput] = useState('');
  const [activeProjFilter, setActiveProjFilter] = useState<string | null>(selectedProjectId);
  const [nameInput, setNameInput] = useState(state.user.name);
  const [goalDraft, setGoalDraft] = useState(String(state.user.dailyGoalTasks));
  const [timeSavedNotice, setTimeSavedNotice] = useState(false);
  const [permBlockedNotice, setPermBlockedNotice] = useState<string | null>(null);
  const [testNotifStatus, setTestNotifStatus] = useState<string | null>(null);
  const [permState, setPermState] = useState<UnifiedNotificationPermission>('default');
  const [savedNotice, setSavedNotice] = useState(false);
  const [importStatus, setImportStatus] = useState<string | null>(null);
  const [newPin, setNewPin] = useState('');
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    setNameInput(state.user.name);
    setGoalDraft(String(state.user.dailyGoalTasks));
  }, [state.user.name, state.user.dailyGoalTasks]);

  useEffect(() => {
    setActiveProjFilter(selectedProjectId);
  }, [selectedProjectId, section]);

  useEffect(() => {
    if (activeProjFilter && !state.projects.some((p) => p.id === activeProjFilter)) {
      setActiveProjFilter(null);
    }
  }, [activeProjFilter, state.projects]);

  useEffect(() => {
    if (section === 'settings') {
      void getUnifiedNotificationPermission().then(setPermState);
    }
  }, [section, state.notificationSettings.notificationsEnabled]);

  const today = getTodayISO();

  const taskListForSection = useMemo(() => {
    if (section === 'inbox') return state.tasks.filter((t) => t.inInbox);
    if (section === 'today') return state.tasks.filter((t) => t.dueDate === today);
    if (section === 'upcoming') return state.tasks.filter((t) => !t.completed && t.dueDate >= today);
    if (section === 'projects' && activeProjFilter) {
      return state.tasks.filter((t) => t.projectId === activeProjFilter);
    }
    return state.tasks;
  }, [section, state.tasks, today, activeProjFilter]);

  const sectionTitles: Record<Exclude<NavSection, 'dashboard'>, string> = {
    inbox: 'Inbox',
    today: 'Today',
    upcoming: 'Upcoming Tasks',
    calendar: 'Calendar & Schedule',
    projects: 'Projects Workspace',
    analytics: 'Productivity Analytics',
    focus: 'Focus Timer & Sessions',
    'ai-tutor': 'Sankalp AI Tutor',
    settings: 'Settings & Preferences',
  };

  return (
    <div className="space-y-4 pb-20">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white dark:bg-[#191635] px-5 py-3.5 border border-[#E8EAF7] dark:border-[#2E2957] shadow-xs">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBackToDashboard}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] text-xs font-semibold text-[#1B1740] dark:text-white hover:bg-[#E7E9FA] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Dashboard</span>
          </button>
          <h1 className="text-lg font-extrabold text-[#1B1740] dark:text-white">
            {sectionTitles[section]}
          </h1>
        </div>

        {(section === 'inbox' || section === 'today' || section === 'upcoming') && (
          <button
            type="button"
            onClick={onOpenNewTask}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Task</span>
          </button>
        )}

        {section === 'projects' && (
          <button
            type="button"
            onClick={onOpenNewProject}
            className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white text-xs font-semibold shadow-sm cursor-pointer"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>New Project</span>
          </button>
        )}
      </div>

      {/* Inbox / Today / Upcoming */}
      {(section === 'inbox' || section === 'today' || section === 'upcoming') && (
        <div className="rounded-2xl bg-white dark:bg-[#191635] p-5 border border-[#E8EAF7] dark:border-[#2E2957] shadow-xs space-y-2">
          {taskListForSection.length === 0 ? (
            <div className="py-10 text-center text-sm text-[#8A86AA]">
              No tasks in {sectionTitles[section]}.
            </div>
          ) : (
            taskListForSection.map((t) => {
              const proj = state.projects.find((p) => p.id === t.projectId);
              const overdue = isOverdueDate(t.dueDate, t.completed);
              return (
                <div
                  key={t.id}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5 rounded-xl bg-[#F8F9FE] dark:bg-[#221D45] border border-[#ECEEF9] dark:border-[#302A5C]"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleTaskComplete(t.id)}
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center cursor-pointer ${
                        t.completed
                          ? 'bg-[#22C55E] border-[#22C55E] text-white'
                          : 'border-[#CBD5E1] dark:border-[#4B447E]'
                      }`}
                    >
                      {t.completed && <Check className="w-3 h-3 stroke-[3]" />}
                    </button>
                    <div className="min-w-0">
                      <div
                        className={`text-sm font-semibold truncate ${
                          t.completed
                            ? 'line-through text-[#94A3B8]'
                            : 'text-[#1B1740] dark:text-white'
                        }`}
                      >
                        {t.title}
                      </div>
                      <div className="text-[11px] text-[#64748B] dark:text-[#A8A3CE]">
                        {proj?.name || 'General'} •{' '}
                        <span className={overdue ? 'text-[#EF4444] font-semibold' : ''}>
                          {formatDueDateLabel(t.dueDate)}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="px-2 py-0.5 rounded-md bg-[#EDE9FE] text-[#6D4AFF] text-[11px] font-bold">
                      {t.priority}
                    </span>
                    <button
                      type="button"
                      onClick={() => toggleTaskStar(t.id)}
                      className="p-1 text-[#94A3B8] hover:text-amber-500 cursor-pointer"
                    >
                      <Star className={`w-4 h-4 ${t.starred ? 'fill-amber-400 text-amber-400' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => deleteTask(t.id)}
                      className="p-1 text-[#94A3B8] hover:text-[#EF4444] cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>
      )}

      {/* Calendar View */}
      {section === 'calendar' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CalendarPanel />
          <div className="rounded-2xl bg-white dark:bg-[#191635] p-5 border border-[#E8EAF7] dark:border-[#2E2957]">
            <h2 className="text-sm font-bold mb-3 text-[#1B1740] dark:text-white">
              Scheduled Tasks
            </h2>
            <div className="space-y-2 max-h-80 overflow-y-auto">
              {state.tasks.map((t) => (
                <div
                  key={t.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F8FD] dark:bg-[#221D45] text-xs"
                >
                  <span className={t.completed ? 'line-through text-[#94A3B8]' : 'font-medium'}>
                    {t.title}
                  </span>
                  <span className="text-[#6D4AFF] font-semibold">
                    {formatDueDateLabel(t.dueDate)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Projects View */}
      {section === 'projects' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            {state.projects.map((p) => {
              const projTasks = state.tasks.filter((t) => t.projectId === p.id);
              const done = projTasks.filter((t) => t.completed).length;
              const pct = projTasks.length ? Math.round((done / projTasks.length) * 100) : 0;
              const isSelected = activeProjFilter === p.id;
              return (
                <div
                  key={p.id}
                  onClick={() => setActiveProjFilter(isSelected ? null : p.id)}
                  className={`rounded-2xl p-4 bg-white dark:bg-[#191635] border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-[#6D4AFF] ring-2 ring-[#6D4AFF]/20'
                      : 'border-[#E8EAF7] dark:border-[#2E2957]'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <div className="font-bold text-sm text-[#1B1740] dark:text-white">{p.name}</div>
                    {state.projects.length > 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteProject(p.id);
                        }}
                        className="p-1 text-[#94A3B8] hover:text-[#EF4444] cursor-pointer"
                        title="Delete project"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-[#64748B] dark:text-[#A8A3CE] mt-1 line-clamp-2">
                    {p.description || 'Active Sankalp project'}
                  </p>
                  <div className="mt-3 flex items-center justify-between text-xs font-bold">
                    <span>
                      {done}/{projTasks.length} tasks
                    </span>
                    <span className="text-[#6D4AFF]">{pct}%</span>
                  </div>
                  <div className="mt-1.5 h-1.5 rounded-full bg-[#ECEEF9] dark:bg-[#2A2550] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#6D4AFF]"
                      style={{ width: `${Math.max(4, pct)}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <div className="rounded-2xl bg-white dark:bg-[#191635] p-5 border border-[#E8EAF7] dark:border-[#2E2957]">
            <h2 className="text-sm font-bold mb-3 text-[#1B1740] dark:text-white">
              {activeProjFilter
                ? `Tasks in ${state.projects.find((p) => p.id === activeProjFilter)?.name}`
                : 'All Project Tasks'}
            </h2>
            <div className="space-y-2">
              {taskListForSection.map((t) => (
                <div
                  key={t.id}
                  onClick={() => toggleTaskComplete(t.id)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F8FD] dark:bg-[#221D45] text-xs cursor-pointer"
                >
                  <span className={t.completed ? 'line-through text-[#94A3B8]' : 'font-medium'}>
                    {t.title}
                  </span>
                  <span className="text-[#6D4AFF] font-bold">{t.priority}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Analytics View */}
      {section === 'analytics' && (
        <div className="space-y-4">
          <StatCards />
          <ProductivityOverviewPanel />
        </div>
      )}

      {/* Focus View */}
      {section === 'focus' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <FocusTimerPanel />
          <div className="rounded-2xl bg-white dark:bg-[#191635] p-5 border border-[#E8EAF7] dark:border-[#2E2957]">
            <h2 className="text-sm font-bold mb-3 text-[#1B1740] dark:text-white">
              Completed Focus Sessions ({state.focusSessions.length})
            </h2>
            <div className="space-y-2 max-h-72 overflow-y-auto text-xs">
              {state.focusSessions.map((fs) => (
                <div
                  key={fs.id}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F8FD] dark:bg-[#221D45]"
                >
                  <span className="font-semibold capitalize">{fs.mode}</span>
                  <span className="text-[#6D4AFF] font-bold">{fs.durationMinutes} min</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Full AI Tutor View */}
      {section === 'ai-tutor' && (
        <div className="rounded-2xl bg-white dark:bg-[#191635] border border-[#E8EAF7] dark:border-[#2E2957] overflow-hidden">
          <div className="px-5 py-3 bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bot className="w-5 h-5" />
              <div>
                <div className="font-bold text-sm">Sankalp AI Guide &amp; Task Creator</div>
                <div className="text-[10.5px] text-white/80">
                  Explains every Sankalp component &amp; creates tasks from text prompts
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={clearTutorHistory}
              className="px-3 py-1 rounded-full bg-white/15 hover:bg-white/25 text-xs font-semibold cursor-pointer"
            >
              Clear Chat
            </button>
          </div>
          <div className="px-5 py-2.5 flex flex-wrap gap-1.5 bg-[#F4F5FC] dark:bg-[#1E1A3E] border-b border-[#E8EAF7] dark:border-[#2E2957]">
            {[
              'Explain Dashboard',
              'What is My Tasks?',
              'What is Focus Timer?',
              'Explain Reminders',
              'Create task Review OS notes tomorrow P1 in Study',
            ].map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => sendTutorMessage(chip)}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white dark:bg-[#272152] text-[#6D4AFF] dark:text-[#C4B5FD] text-[11px] font-semibold border border-[#E3E5F6] dark:border-[#39316E] hover:border-[#6D4AFF] cursor-pointer"
              >
                <Sparkles className="w-3 h-3" />
                <span>{chip}</span>
              </button>
            ))}
          </div>
          <div className="p-5 space-y-3 max-h-[340px] overflow-y-auto bg-[#F8F9FE] dark:bg-[#14112B]">
            {state.chatHistory.map((msg) => (
              <div
                key={msg.id}
                className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-xs whitespace-pre-line leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[#6D4AFF] text-white'
                      : 'bg-white dark:bg-[#221D45] border border-[#E8EAF7] dark:border-[#322C60]'
                  }`}
                >
                  {msg.content}
                </div>
                {msg.suggestedTasks && (
                  <div className="mt-2 flex flex-wrap gap-2">
                    {msg.suggestedTasks.map((st, idx) => (
                      <button
                        key={idx}
                        type="button"
                        onClick={() =>
                          addTask({
                            title: st.title,
                            priority: st.priority as Priority,
                            projectId: st.projectId,
                            dueDate: today,
                            labels: ['Study'],
                          })
                        }
                        className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#EDE9FE] text-[#5B3DF5] text-xs font-semibold cursor-pointer"
                      >
                        <Sparkles className="w-3 h-3" />
                        <span>Add &ldquo;{st.title}&rdquo;</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!chatInput.trim()) return;
              sendTutorMessage(chatInput);
              setChatInput('');
            }}
            className="flex items-center gap-2 p-3 border-t border-[#ECEEF9] dark:border-[#2A2550]"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask what any component does, or type a task prompt..."
              className="flex-1 px-4 py-2 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] text-xs focus:outline-none"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#6D4AFF] text-white text-xs font-semibold flex items-center gap-1 cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Send</span>
            </button>
          </form>
        </div>
      )}

      {/* Settings View */}
      {section === 'settings' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 text-[0.875rem]">
          {/* Profile, Display Size & Theme Card */}
          <div className="rounded-2xl bg-white dark:bg-[#191635] p-5 border border-[#E8EAF7] dark:border-[#2E2957] space-y-4">
            <h2 className="text-base font-bold text-[#1B1740] dark:text-white">
              Profile, Display Size &amp; Theme
            </h2>
            <div className="space-y-3">
              <label className="block">
                <span className="font-semibold">Display Name (optional)</span>
                <input
                  type="text"
                  value={nameInput}
                  onChange={(e) => setNameInput(e.target.value)}
                  placeholder="Leave blank if you prefer not to set a name"
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
                />
              </label>
              <label className="block">
                <span className="font-semibold">Daily Task Goal (1–20)</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={goalDraft}
                  onChange={(e) => setGoalDraft(e.target.value)}
                  onBlur={() => {
                    const n = Number(goalDraft);
                    const clamped = Number.isFinite(n) && goalDraft.trim() !== ''
                      ? Math.min(20, Math.max(1, Math.round(n)))
                      : state.user.dailyGoalTasks;
                    setGoalDraft(String(clamped));
                  }}
                  className="mt-1 w-full px-3.5 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
                />
              </label>
              <div>
                <span className="font-semibold block mb-1.5">
                  Text &amp; Interface Size (Eye Comfort)
                </span>
                <div className="grid grid-cols-3 gap-2">
                  {(
                    [
                      { key: 'standard', label: 'Standard' },
                      { key: 'large', label: 'Large' },
                      { key: 'xlarge', label: 'Extra Large' },
                    ] as const
                  ).map((opt) => (
                    <button
                      key={opt.key}
                      type="button"
                      onClick={() => setTextScale(opt.key)}
                      className={`py-2 px-3 rounded-xl font-semibold cursor-pointer transition-colors ${
                        (state.textScale || 'standard') === opt.key
                          ? 'bg-[#6D4AFF] text-white'
                          : 'bg-[#F4F5FC] dark:bg-[#231E48] text-[#1B1740] dark:text-white'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTheme('light')}
                  className={`px-4 py-2 rounded-full font-semibold cursor-pointer ${
                    state.theme === 'light'
                      ? 'bg-[#6D4AFF] text-white'
                      : 'bg-[#F4F5FC] dark:bg-[#231E48]'
                  }`}
                >
                  Light Mode
                </button>
                <button
                  type="button"
                  onClick={() => setTheme('dark')}
                  className={`px-4 py-2 rounded-full font-semibold cursor-pointer ${
                    state.theme === 'dark'
                      ? 'bg-[#6D4AFF] text-white'
                      : 'bg-[#F4F5FC] dark:bg-[#231E48]'
                  }`}
                >
                  Dark Mode
                </button>
              </div>
              <button
                type="button"
                onClick={() => {
                  const parsedGoal = Number(goalDraft);
                  const clampedGoal =
                    Number.isFinite(parsedGoal) && goalDraft.trim() !== ''
                      ? Math.min(20, Math.max(1, Math.round(parsedGoal)))
                      : state.user.dailyGoalTasks;
                  setGoalDraft(String(clampedGoal));
                  updateUserProfile({
                    name: nameInput.trim(),
                    dailyGoalTasks: clampedGoal,
                  });
                  setSavedNotice(true);
                  setTimeout(() => setSavedNotice(false), 2000);
                }}
                className="px-5 py-2.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white font-semibold cursor-pointer"
              >
                {savedNotice ? 'Saved!' : 'Save Profile Settings'}
              </button>
            </div>
          </div>

          {/* Direct App Task Reminders & Custom Time Settings Card */}
          <div className="rounded-2xl bg-white dark:bg-[#191635] p-5 border border-[#E8EAF7] dark:border-[#2E2957] space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="w-5 h-5 text-[#6D4AFF]" />
                <h2 className="text-base font-bold text-[#1B1740] dark:text-white">
                  Task Reminders &amp; Notifications
                </h2>
              </div>
              <button
                type="button"
                onClick={async () => {
                  setPermBlockedNotice(null);
                  const res = await toggleNotificationsWithPermission();
                  setPermState(res);
                  if (res === 'denied') {
                    setPermBlockedNotice(
                      'Blocked in Chrome settings. Click the Tune/Lock icon next to the address bar → Notifications → Allow, then reload.'
                    );
                  } else if (res === 'insecure') {
                    setPermBlockedNotice(
                      'Browser popups require HTTPS, localhost, or the Android app (blocked on plain http:// IP URLs).'
                    );
                  }
                }}
                className={`px-3.5 py-1 rounded-full text-xs font-bold cursor-pointer transition-colors ${
                  state.notificationSettings.notificationsEnabled
                    ? 'bg-[#DCFCE7] text-[#15803D]'
                    : 'bg-[#E2E8F0] text-[#475569] dark:bg-[#2B2552] dark:text-[#9D98C5]'
                }`}
              >
                {state.notificationSettings.notificationsEnabled ? 'Reminders ON' : 'Reminders OFF'}
              </button>
            </div>

            <p className="text-[#5B577D] dark:text-[#B8B3DC] leading-relaxed">
              Get direct notifications from SANKALP at your chosen time whenever tasks are not yet
              done, or right away for Urgent (P1) tasks.
            </p>

            {/* Browser / Device Permission Status */}
            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[#F4F5FC] dark:bg-[#221D45] border border-[#E2E4F5] dark:border-[#342E66]">
              <span className="text-[0.8125rem] font-semibold text-[#1B1740] dark:text-white">
                Device Notification Permission:
              </span>
              {permState === 'granted' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#DCFCE7] text-[#15803D] text-xs font-bold">
                  Allowed ✓
                </span>
              ) : permState === 'denied' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FEE2E2] text-[#DC2626] text-xs font-bold">
                  Blocked in Browser Settings
                </span>
              ) : permState === 'insecure' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#FEF3C7] text-[#B45309] text-xs font-bold">
                  HTTPS / Android App Needed
                </span>
              ) : permState === 'unsupported' ? (
                <span className="px-2.5 py-0.5 rounded-full bg-[#E2E8F0] text-[#475569] text-xs font-bold">
                  In-App Bell Only
                </span>
              ) : (
                <button
                  type="button"
                  onClick={async () => {
                    const res = await requestUnifiedNotificationPermission();
                    setPermState(res);
                    if (res === 'granted' && !state.notificationSettings.notificationsEnabled) {
                      updateNotificationSettings({ notificationsEnabled: true });
                    }
                  }}
                  className="px-3 py-1 rounded-full bg-[#6D4AFF] text-white text-xs font-semibold cursor-pointer"
                >
                  Allow Notifications
                </button>
              )}
            </div>

            <div className="space-y-3">
              <div>
                <span className="font-semibold block">Set Your Own Reminder Time (Hour : Min)</span>
                {(() => {
                  const [hhStr, mmStr] = (state.notificationSettings.reminderTime || '08:00').split(':');
                  const h24 = Number(hhStr) || 0;
                  const ampm = h24 >= 12 ? 'PM' : 'AM';
                  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
                  const updateTime12 = (nextH12: number, nextMM: string, nextAmPm: string) => {
                    let outH = nextH12 % 12;
                    if (nextAmPm === 'PM') outH += 12;
                    const formatted = `${String(outH).padStart(2, '0')}:${nextMM}`;
                    updateNotificationSettings({ reminderTime: formatted });
                  };
                  return (
                    <div className="mt-1.5 flex items-center gap-2">
                      <select
                        aria-label="Reminder Hour"
                        value={h12}
                        onChange={(e) => updateTime12(Number(e.target.value), mmStr || '00', ampm)}
                        className="flex-1 px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] font-semibold"
                      >
                        {Array.from({ length: 12 }, (_, i) => i + 1).map((hr) => (
                          <option key={hr} value={hr}>
                            {String(hr).padStart(2, '0')}
                          </option>
                        ))}
                      </select>
                      <span className="font-bold">:</span>
                      <select
                        aria-label="Reminder Minute"
                        value={mmStr || '00'}
                        onChange={(e) => updateTime12(h12, e.target.value, ampm)}
                        className="flex-1 px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] font-semibold"
                      >
                        {Array.from({ length: 60 }, (_, i) => String(i).padStart(2, '0')).map((min) => (
                          <option key={min} value={min}>
                            {min}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="AM or PM"
                        value={ampm}
                        onChange={(e) => updateTime12(h12, mmStr || '00', e.target.value)}
                        className="px-3 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] font-semibold"
                      >
                        <option value="AM">AM</option>
                        <option value="PM">PM</option>
                      </select>
                    </div>
                  );
                })()}
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-xs text-[#64748B] dark:text-[#A8A3CE]">Quick set:</span>
                {[
                  { label: '8:00 AM', val: '08:00' },
                  { label: '1:00 PM', val: '13:00' },
                  { label: '7:00 PM', val: '19:00' },
                  { label: '9:30 PM', val: '21:30' },
                ].map((preset) => (
                  <button
                    key={preset.val}
                    type="button"
                    onClick={() => updateNotificationSettings({ reminderTime: preset.val })}
                    className={`px-3 py-1 rounded-full text-xs font-semibold cursor-pointer ${
                      state.notificationSettings.reminderTime === preset.val
                        ? 'bg-[#6D4AFF] text-white'
                        : 'bg-[#F4F5FC] dark:bg-[#231E48] text-[#4B4670] dark:text-[#C5C1E3]'
                    }`}
                  >
                    {preset.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    const nextMin = new Date(Date.now() + 60000);
                    const hhmm = `${String(nextMin.getHours()).padStart(2, '0')}:${String(nextMin.getMinutes()).padStart(2, '0')}`;
                    updateNotificationSettings({ reminderTime: hhmm });
                  }}
                  className="px-3 py-1 rounded-full text-xs font-semibold bg-[#EDE9FE] text-[#6D4AFF] cursor-pointer"
                >
                  Next Minute (Test)
                </button>
              </div>

              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="font-semibold">
                  Remind immediately for Urgent (P1) pending tasks
                </span>
                <input
                  type="checkbox"
                  checked={state.notificationSettings.remindOnUrgentTasks}
                  onChange={(e) =>
                    updateNotificationSettings({ remindOnUrgentTasks: e.target.checked })
                  }
                  className="accent-[#6D4AFF] w-4 h-4"
                />
              </label>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={async () => {
                    setPermBlockedNotice(null);
                    const res = await requestUnifiedNotificationPermission();
                    setPermState(res);
                    if (res === 'granted') {
                      updateNotificationSettings({ notificationsEnabled: true });
                      setTimeSavedNotice(true);
                      setTimeout(() => setTimeSavedNotice(false), 2500);
                    } else {
                      updateNotificationSettings({ notificationsEnabled: false });
                      setPermBlockedNotice(
                        res === 'denied'
                          ? 'Blocked in browser settings: click the Tune/Lock icon in the address bar → Notifications → Allow, then reload.'
                          : res === 'insecure'
                          ? 'Plain http:// IP links cannot show OS popups. Open on localhost, HTTPS, or the Android Play Store app.'
                          : 'Device notifications are unavailable on this browser (in-app Bell alerts still work).'
                      );
                    }
                  }}
                  className="px-4 py-2 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white font-semibold cursor-pointer"
                >
                  {timeSavedNotice
                    ? `Scheduled for ${state.notificationSettings.reminderTime || '08:00'}!`
                    : 'Save Reminder Time'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    sendTestReminderNotification();
                    setTestNotifStatus(
                      permState === 'granted'
                        ? 'Test notification sent! Check your device & top Bell icon.'
                        : 'Added to top Bell! Allow Notifications (or use HTTPS / Android app) for device popups.'
                    );
                    setTimeout(() => setTestNotifStatus(null), 3500);
                  }}
                  className="px-4 py-2 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] hover:bg-[#E7E9FA] text-[#6D4AFF] dark:text-[#C4B5FD] font-semibold cursor-pointer"
                >
                  Send Test Notification Now
                </button>
              </div>
              {testNotifStatus && (
                <p className="text-xs font-semibold text-[#6D4AFF]">{testNotifStatus}</p>
              )}
              {permBlockedNotice && (
                <p className="text-xs font-semibold text-[#EF4444]">{permBlockedNotice}</p>
              )}
            </div>
          </div>

          {/* Security & Play Store Data Controls Card */}
          <div className="lg:col-span-2 rounded-2xl bg-white dark:bg-[#191635] p-5 border border-[#E8EAF7] dark:border-[#2E2957] space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[#6D4AFF]" />
                <h2 className="text-sm font-bold text-[#1B1740] dark:text-white">
                  Security, App Lock &amp; Data Controls
                </h2>
              </div>
              {state.securitySettings.pinEnabled && (
                <button
                  type="button"
                  onClick={onLockApp}
                  className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#EDE9FE] text-[#6D4AFF] font-semibold cursor-pointer"
                >
                  <Lock className="w-3 h-3" />
                  <span>Lock Now</span>
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* App Lock PIN */}
              <div className="rounded-xl bg-[#F8F9FE] dark:bg-[#221D45] p-3.5 border border-[#ECEEF9] dark:border-[#302A5C] space-y-2.5">
                <div className="font-bold text-[#1B1740] dark:text-white flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#6D4AFF]" />
                  <span>4-Digit App Lock PIN (SHA-256)</span>
                </div>
                <p className="text-[11px] text-[#5B577D] dark:text-[#B8B3DC]">
                  Protect local tasks with a salted SHA-256 PIN hash stored only on this device.
                </p>
                {state.securitySettings.pinEnabled ? (
                  <button
                    type="button"
                    onClick={disableAppLockPin}
                    className="px-3 py-1.5 rounded-full bg-[#FEE2E2] text-[#DC2626] font-semibold cursor-pointer"
                  >
                    Disable App Lock PIN
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <input
                      type="password"
                      inputMode="numeric"
                      maxLength={4}
                      value={newPin}
                      onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="4-digit PIN"
                      className="w-28 px-3 py-1.5 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-white dark:bg-[#191635] text-center font-bold tracking-widest"
                    />
                    <button
                      type="button"
                      disabled={newPin.length !== 4}
                      onClick={async () => {
                        await setAppLockPin(newPin);
                        setNewPin('');
                      }}
                      className="px-3.5 py-1.5 rounded-full bg-[#6D4AFF] text-white font-semibold disabled:opacity-50 cursor-pointer"
                    >
                      Enable PIN
                    </button>
                  </div>
                )}
              </div>

              {/* Data Portability & Deletion (GDPR / Play Store Data Safety) */}
              <div className="rounded-xl bg-[#F8F9FE] dark:bg-[#221D45] p-3.5 border border-[#ECEEF9] dark:border-[#302A5C] space-y-2.5">
                <div className="font-bold text-[#1B1740] dark:text-white">
                  Data Export &amp; Deletion Rights
                </div>
                <p className="text-[11px] text-[#5B577D] dark:text-[#B8B3DC]">
                  Download your full workspace backup or permanently erase all local data.
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const json = exportUserDataJSON();
                      const fileName = `sankalp-backup-${new Date().toISOString().slice(0, 10)}.json`;
                      const blob = new Blob([json], { type: 'application/json' });
                      try {
                        const file = new File([blob], fileName, { type: 'application/json' });
                        const navShare = navigator as Navigator & {
                          canShare?: (d: ShareData) => boolean;
                          share?: (d: ShareData) => Promise<void>;
                        };
                        if (navShare.canShare?.({ files: [file] }) && navShare.share) {
                          await navShare.share({ files: [file], title: 'SANKALP Backup' });
                          return;
                        }
                      } catch {
                        // Fall back to anchor download
                      }
                      const url = URL.createObjectURL(blob);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = fileName;
                      document.body.appendChild(a);
                      a.click();
                      a.remove();
                      window.setTimeout(() => URL.revokeObjectURL(url), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#191635] border border-[#DCE0F2] dark:border-[#363066] text-[#1B1740] dark:text-white font-semibold cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5 text-[#6D4AFF]" />
                    <span>Export JSON</span>
                  </button>

                  <label className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white dark:bg-[#191635] border border-[#DCE0F2] dark:border-[#363066] text-[#1B1740] dark:text-white font-semibold cursor-pointer">
                    <Upload className="w-3.5 h-3.5 text-[#6D4AFF]" />
                    <span>Import JSON</span>
                    <input
                      type="file"
                      accept="application/json,.json"
                      className="hidden"
                      onChange={async (e) => {
                        const file = e.target.files?.[0];
                        e.target.value = '';
                        if (!file) return;
                        const text = await file.text();
                        const res = importUserDataJSON(text);
                        setImportStatus(
                          res.ok
                            ? `Restored ${res.importedTasks ?? 0} tasks from backup!`
                            : res.error || 'Import failed.'
                        );
                        setTimeout(() => setImportStatus(null), 3500);
                      }}
                    />
                  </label>

                  {!confirmDelete ? (
                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#FEE2E2] text-[#DC2626] font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Erase All Data</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          deleteAllUserData();
                          setConfirmDelete(false);
                        }}
                        className="px-3 py-1.5 rounded-full bg-[#DC2626] text-white font-semibold cursor-pointer"
                      >
                        Confirm Erase
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="px-2.5 py-1.5 rounded-full bg-[#E2E8F0] text-[#334155] font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  )}
                </div>
                {importStatus && (
                  <p className="text-[11px] font-semibold text-[#6D4AFF]">{importStatus}</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
