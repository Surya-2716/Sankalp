import React, { createContext, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityItem,
  AnalyticsPeriod,
  AppNotification,
  AuthAccount,
  ChatMessage,
  FocusSession,
  NotificationSettings,
  Priority,
  Project,
  ProjectColor,
  ProjectIcon,
  SankalpState,
  SecuritySettings,
  Task,
  TelemetryStats,
  TextScaleMode,
  ThemeMode,
  TimerMode,
  TimerSettings,
} from '../types/sankalp';
import { addDays, formatDueDateLabel, getTodayISO, getWeekdayMonIndex, isOverdueDate, toISODate } from '../utils/dateUtils';
import { buildComponentGuideReply, parseTaskPrompt } from '../utils/taskPromptParser';
import {
  generateSalt,
  hashPassword,
  hashPin,
  isStandaloneApp,
  isValidEmail,
  sanitizeText,
  verifyPasswordHash,
  verifyPinHash,
} from '../utils/security';
import {
  dispatchImmediateDeviceNotification,
  getUnifiedNotificationPermission,
  requestUnifiedNotificationPermission,
  syncScheduledReminder,
  UnifiedNotificationPermission,
} from '../utils/notifications';
import { trackSilentEvent } from '../utils/analytics';

const STORAGE_KEY = 'sankalp_app_state_v2';
const WEB_SESSION_KEY = 'sankalp_web_session_auth';
const APP_SESSION_KEY = 'sankalp_app_session_auth';

const VALID_PRIORITIES = new Set<Priority>(['P1', 'P2', 'P3', 'P4']);
const VALID_COLORS = new Set<ProjectColor>(['purple', 'blue', 'green', 'orange']);
const VALID_ICONS = new Set<ProjectIcon>(['briefcase', 'graduation', 'home', 'trending', 'folder']);

function computeStreakDays(tasks: Task[], focusSessions: FocusSession[]): number {
  const activeDates = new Set<string>();
  tasks.forEach((t) => {
    if (t.completed && t.completedAt) {
      const d = new Date(t.completedAt);
      if (!Number.isNaN(d.getTime())) activeDates.add(toISODate(d));
    }
  });
  focusSessions.forEach((s) => {
    const d = new Date(s.completedAt);
    if (!Number.isNaN(d.getTime())) activeDates.add(toISODate(d));
  });

  const now = new Date();
  let cursor = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  if (!activeDates.has(toISODate(cursor))) {
    cursor = addDays(cursor, -1);
    if (!activeDates.has(toISODate(cursor))) return 0;
  }

  let streak = 0;
  while (activeDates.has(toISODate(cursor))) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
}

function createInitialState(): SankalpState {
  const now = new Date();
  const today = toISODate(now);
  const tomorrow = toISODate(addDays(now, 1));
  const yesterday = toISODate(addDays(now, -1));
  const dec14 = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-14`;
  const plus7 = toISODate(addDays(now, 7));
  const futureDate = dec14 > today ? dec14 : plus7;

  const projects: Project[] = [
    {
      id: 'proj-sankalp',
      name: 'Sankalp Web App',
      color: 'purple',
      icon: 'briefcase',
      description: 'Core frontend architecture, dashboard polish, and productivity engine',
      createdAt: addDays(now, -20).toISOString(),
    },
    {
      id: 'proj-study',
      name: 'Study & Exams',
      color: 'blue',
      icon: 'graduation',
      description: 'DSA practice, GATE 2027 preparation, and revision sprints',
      createdAt: addDays(now, -18).toISOString(),
    },
    {
      id: 'proj-personal',
      name: 'Personal Goals',
      color: 'green',
      icon: 'home',
      description: 'Daily habits, errands, wellness, and personal organization',
      createdAt: addDays(now, -15).toISOString(),
    },
    {
      id: 'proj-plan2027',
      name: 'Plan 2027',
      color: 'orange',
      icon: 'trending',
      description: 'Long-term roadmap, milestones, and weekly strategic planning',
      createdAt: addDays(now, -10).toISOString(),
    },
  ];

  // 12 tasks total: 7 completed, 4 pending, 1 overdue — all stats derived directly from these records
  const tasks: Task[] = [
    {
      id: 'task-1',
      title: 'Complete Project Report',
      notes: 'Finalize executive summary and metrics appendix before review.',
      completed: false,
      priority: 'P1',
      dueDate: today,
      projectId: 'proj-sankalp',
      labels: ['Work'],
      starred: false,
      inInbox: true,
      createdAt: addDays(now, -3).toISOString(),
    },
    {
      id: 'task-2',
      title: 'Study DSA Concepts',
      notes: 'Dynamic programming on trees and Dijkstra edge cases.',
      completed: false,
      priority: 'P2',
      dueDate: today,
      projectId: 'proj-study',
      labels: ['Study'],
      starred: false,
      inInbox: true,
      createdAt: new Date(now.getTime() - 15 * 60000).toISOString(),
    },
    {
      id: 'task-3',
      title: 'Buy Groceries',
      notes: 'Oats, almonds, coffee beans, fresh greens.',
      completed: false,
      priority: 'P3',
      dueDate: today,
      projectId: 'proj-personal',
      labels: ['Personal'],
      starred: false,
      inInbox: true,
      createdAt: addDays(now, -1).toISOString(),
    },
    {
      id: 'task-4',
      title: 'Plan Next Week',
      notes: 'Block deep-work sessions and prioritize GATE mock tests.',
      completed: false,
      priority: 'P4',
      dueDate: tomorrow,
      projectId: 'proj-plan2027',
      labels: ['Planning'],
      starred: true,
      inInbox: true,
      createdAt: addDays(now, -2).toISOString(),
    },
    {
      id: 'task-5',
      title: 'Prepare for GATE 2027',
      notes: 'Operating Systems memory management & paging problem set.',
      completed: false,
      priority: 'P1',
      dueDate: yesterday, // 1 overdue task so Overdue = 1 and Pending = 4 (Total active = 5)
      projectId: 'proj-study',
      labels: ['Study'],
      starred: false,
      inInbox: true,
      createdAt: addDays(now, -4).toISOString(),
    },
    // 7 completed tasks across projects and recent days
    {
      id: 'task-6',
      title: 'Design Dashboard Wireframes',
      completed: true,
      completedAt: new Date(now.getTime() - 2 * 60000).toISOString(),
      priority: 'P1',
      dueDate: today,
      projectId: 'proj-sankalp',
      labels: ['Work'],
      starred: true,
      inInbox: false,
      createdAt: addDays(now, -5).toISOString(),
    },
    {
      id: 'task-7',
      title: 'Implement Auth Flow',
      completed: true,
      completedAt: addDays(now, -1).toISOString(),
      priority: 'P2',
      dueDate: yesterday,
      projectId: 'proj-sankalp',
      labels: ['Work'],
      starred: false,
      inInbox: false,
      createdAt: addDays(now, -6).toISOString(),
    },
    {
      id: 'task-8',
      title: 'Refactor State Persistence',
      completed: true,
      completedAt: addDays(now, -2).toISOString(),
      priority: 'P2',
      dueDate: toISODate(addDays(now, -2)),
      projectId: 'proj-sankalp',
      labels: ['Work'],
      starred: false,
      inInbox: false,
      createdAt: addDays(now, -7).toISOString(),
    },
    {
      id: 'task-9',
      title: 'Solve 20 Graph Problems',
      completed: true,
      completedAt: addDays(now, -1).toISOString(),
      priority: 'P1',
      dueDate: yesterday,
      projectId: 'proj-study',
      labels: ['Study'],
      starred: true,
      inInbox: false,
      createdAt: addDays(now, -5).toISOString(),
    },
    {
      id: 'task-10',
      title: 'Revise DBMS Normalization',
      completed: true,
      completedAt: addDays(now, -3).toISOString(),
      priority: 'P2',
      dueDate: toISODate(addDays(now, -3)),
      projectId: 'proj-study',
      labels: ['Study'],
      starred: false,
      inInbox: false,
      createdAt: addDays(now, -6).toISOString(),
    },
    {
      id: 'task-11',
      title: 'Algorithms Mock Quiz #3',
      completed: true,
      completedAt: addDays(now, -4).toISOString(),
      priority: 'P2',
      dueDate: toISODate(addDays(now, -4)),
      projectId: 'proj-study',
      labels: ['Study'],
      starred: false,
      inInbox: false,
      createdAt: addDays(now, -8).toISOString(),
    },
    {
      id: 'task-12',
      title: 'Morning 5km Run & Stretch',
      completed: true,
      completedAt: addDays(now, -2).toISOString(),
      priority: 'P3',
      dueDate: futureDate,
      projectId: 'proj-personal',
      labels: ['Personal'],
      starred: false,
      inInbox: false,
      createdAt: addDays(now, -3).toISOString(),
    },
  ];

  const focusSessions: FocusSession[] = [
    { id: 'fs-1', mode: 'pomodoro', durationMinutes: 50, completedAt: addDays(now, -6).toISOString() },
    { id: 'fs-2', mode: 'pomodoro', durationMinutes: 75, completedAt: addDays(now, -5).toISOString() },
    { id: 'fs-3', mode: 'pomodoro', durationMinutes: 50, completedAt: addDays(now, -4).toISOString() },
    { id: 'fs-4', mode: 'pomodoro', durationMinutes: 100, completedAt: addDays(now, -3).toISOString() },
    { id: 'fs-5', mode: 'pomodoro', durationMinutes: 125, completedAt: addDays(now, -2).toISOString() },
    { id: 'fs-6', mode: 'pomodoro', durationMinutes: 75, completedAt: addDays(now, -1).toISOString() },
    { id: 'fs-7', mode: 'pomodoro', durationMinutes: 50, completedAt: now.toISOString() },
  ];

  const activities: ActivityItem[] = [
    {
      id: 'act-1',
      type: 'completed',
      title: 'Completed: Design Dashboard Wireframes',
      timestamp: new Date(now.getTime() - 2 * 60000).toISOString(),
    },
    {
      id: 'act-2',
      type: 'starred',
      title: 'Starred: Plan Next Week',
      timestamp: new Date(now.getTime() - 8 * 60000).toISOString(),
    },
    {
      id: 'act-3',
      type: 'added',
      title: 'Added: Study DSA Concepts',
      timestamp: new Date(now.getTime() - 15 * 60000).toISOString(),
    },
  ];

  const notifications: AppNotification[] = [
    {
      id: 'notif-1',
      title: 'High Priority Due Today',
      message: '"Complete Project Report" (P1) is scheduled for today.',
      time: '10m ago',
      read: false,
      type: 'task',
    },
    {
      id: 'notif-2',
      title: '5-Day Focus Streak!',
      message: 'You hit your daily focus target 5 days in a row. Keep going!',
      time: '1h ago',
      read: false,
      type: 'streak',
    },
    {
      id: 'notif-3',
      title: 'Overdue Task Reminder',
      message: '"Prepare for GATE 2027" needs attention.',
      time: '3h ago',
      read: false,
      type: 'task',
    },
  ];

  const chatHistory: ChatMessage[] = [
    {
      id: 'msg-1',
      role: 'assistant',
      content:
        'Hi! I am your Sankalp Assistant. I can:\n1) Explain what any section of the app represents\n2) Create tasks for you from text prompts (e.g. "Add task Revise OS tomorrow P1").',
      timestamp: now.toISOString(),
    },
  ];

  const notificationSettings: NotificationSettings = {
    notificationsEnabled: false,
    reminderTime: '08:00',
    remindOnUrgentTasks: true,
    soundAlert: true,
  };

  const securitySettings: SecuritySettings = {
    pinEnabled: false,
  };

  const telemetry: TelemetryStats = {
    totalAppOpens: 0,
    totalTasksCreated: tasks.length,
    remindersSent: 0,
    voiceCommandsUsed: 0,
    uniqueVisitors: 0,
    webVisits: 0,
    appVisits: 0,
    dailyVisits: {},
    recentVisits: [],
    gaMeasurementId: '',
    lastOpenedAt: now.toISOString(),
  };

  return {
    version: 2,
    theme: 'light',
    user: {
      name: '',
      plan: 'Pro User',
      streakDays: computeStreakDays(tasks, focusSessions),
      dailyGoalTasks: 4,
    },
    tasks,
    projects,
    labels: ['Work', 'Study', 'Personal', 'Planning'],
    focusSessions,
    activities,
    notifications,
    notificationSettings,
    securitySettings,
    telemetry,
    timerSettings: {
      pomodoroMinutes: 25,
      shortBreakMinutes: 5,
      longBreakMinutes: 15,
      soundEnabled: true,
      autoStartNext: false,
    },
    chatHistory,
  };
}

const VALID_TIMER_MODES = new Set<TimerMode>(['pomodoro', 'shortBreak', 'longBreak']);

function sanitizeTimerSettings(raw: unknown, defaults: TimerSettings): TimerSettings {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Partial<TimerSettings>;
  const clamp = (val: unknown, min: number, max: number, fb: number) => {
    const n = Number(val);
    return Number.isFinite(n) ? Math.min(max, Math.max(min, Math.round(n))) : fb;
  };
  return {
    pomodoroMinutes: clamp(obj.pomodoroMinutes, 5, 90, defaults.pomodoroMinutes),
    shortBreakMinutes: clamp(obj.shortBreakMinutes, 1, 30, defaults.shortBreakMinutes),
    longBreakMinutes: clamp(obj.longBreakMinutes, 5, 60, defaults.longBreakMinutes),
    soundEnabled: obj.soundEnabled !== undefined ? Boolean(obj.soundEnabled) : defaults.soundEnabled,
    autoStartNext: obj.autoStartNext !== undefined ? Boolean(obj.autoStartNext) : defaults.autoStartNext,
  };
}

function sanitizeFocusSessions(raw: unknown, fallback: FocusSession[]): FocusSession[] {
  if (!Array.isArray(raw)) return fallback;
  return raw
    .filter(
      (s): s is FocusSession =>
        Boolean(s) &&
        typeof s.durationMinutes === 'number' &&
        Number.isFinite(s.durationMinutes) &&
        s.durationMinutes > 0 &&
        typeof s.completedAt === 'string' &&
        !Number.isNaN(new Date(s.completedAt).getTime())
    )
    .slice(0, 1000)
    .map((s, idx) => ({
      id: typeof s.id === 'string' && s.id ? s.id : `fs-${idx}`,
      mode: VALID_TIMER_MODES.has(s.mode) ? s.mode : 'pomodoro',
      durationMinutes: Math.min(240, Math.max(1, Math.round(s.durationMinutes))),
      completedAt: s.completedAt,
      taskId: typeof s.taskId === 'string' ? s.taskId : undefined,
    }));
}

function loadInitialState(): SankalpState {
  const fallback = createInitialState();
  const todayIso = getTodayISO();
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SankalpState;
      if (parsed && Array.isArray(parsed.tasks) && Array.isArray(parsed.projects)) {
        const safeProjects: Project[] = parsed.projects.slice(0, 200).map((p, idx) => ({
          id: typeof p?.id === 'string' && p.id ? p.id : `proj-${idx}`,
          name: sanitizeText(p?.name, 60) || 'Project',
          color: VALID_COLORS.has(p?.color) ? p.color : 'purple',
          icon: VALID_ICONS.has(p?.icon) ? p.icon : 'folder',
          description: sanitizeText(p?.description, 240),
          createdAt: typeof p?.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
        }));
        const finalProjects = safeProjects.length > 0 ? safeProjects : fallback.projects;
        const projectIds = new Set(finalProjects.map((p) => p.id));
        const defaultProjId = finalProjects[0].id;

        const safeTasks: Task[] = parsed.tasks.slice(0, 2000).map((t, idx) => ({
          id: typeof t?.id === 'string' && t.id ? t.id : `task-${idx}`,
          title: sanitizeText(t?.title, 160) || 'Untitled Task',
          notes: sanitizeText(t?.notes, 600),
          completed: Boolean(t?.completed),
          completedAt: typeof t?.completedAt === 'string' ? t.completedAt : undefined,
          priority: VALID_PRIORITIES.has(t?.priority) ? t.priority : 'P2',
          dueDate:
            typeof t?.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)
              ? t.dueDate
              : todayIso,
          projectId:
            typeof t?.projectId === 'string' && projectIds.has(t.projectId)
              ? t.projectId
              : defaultProjId,
          labels: Array.isArray(t?.labels)
            ? t.labels.map((l) => sanitizeText(l, 28)).filter(Boolean)
            : ['Work'],
          starred: Boolean(t?.starred),
          inInbox: t?.inInbox !== undefined ? Boolean(t.inInbox) : true,
          createdAt: typeof t?.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
        }));

        const safeFocusSessions = sanitizeFocusSessions(parsed.focusSessions, fallback.focusSessions);

        const safeActivities: ActivityItem[] = Array.isArray(parsed.activities)
          ? parsed.activities
              .filter((a) => a && typeof a.title === 'string')
              .slice(0, 50)
              .map((a) => ({ ...a, title: sanitizeText(a.title, 160) }))
          : [];

        const safeNotifications: AppNotification[] = Array.isArray(parsed.notifications)
          ? parsed.notifications
              .filter((n) => n && typeof n.title === 'string')
              .slice(0, 30)
              .map((n) => ({
                ...n,
                title: sanitizeText(n.title, 120),
                message: sanitizeText(n.message, 300),
                read: Boolean(n.read),
              }))
          : [];

        const safeChatHistory: ChatMessage[] =
          Array.isArray(parsed.chatHistory) && parsed.chatHistory.length > 0
            ? parsed.chatHistory
                .filter((m) => m && typeof m.content === 'string')
                .slice(-100)
                .map((m) => ({ ...m, content: sanitizeText(m.content, 2000) }))
            : fallback.chatHistory;

        const rawNotif = {
          ...fallback.notificationSettings,
          ...(parsed.notificationSettings || {}),
        };

        const rawSec = parsed.securitySettings;
        const validPinEnabled = Boolean(
          rawSec?.pinEnabled &&
            typeof rawSec.pinHash === 'string' &&
            rawSec.pinHash &&
            typeof rawSec.pinSalt === 'string' &&
            rawSec.pinSalt
        );

        const safeDailyGoal =
          typeof parsed.user?.dailyGoalTasks === 'number' && Number.isFinite(parsed.user.dailyGoalTasks)
            ? Math.min(20, Math.max(1, Math.round(parsed.user.dailyGoalTasks)))
            : 4;

        return {
          ...fallback,
          ...parsed,
          theme: parsed.theme === 'dark' ? 'dark' : 'light',
          textScale:
            parsed.textScale === 'large' || parsed.textScale === 'xlarge'
              ? parsed.textScale
              : 'standard',
          tasks: safeTasks,
          projects: finalProjects,
          labels: Array.isArray(parsed.labels)
            ? parsed.labels.map((l) => sanitizeText(l, 28)).filter(Boolean)
            : fallback.labels,
          focusSessions: safeFocusSessions,
          activities: safeActivities,
          notifications: safeNotifications,
          chatHistory: safeChatHistory,
          user: {
            ...fallback.user,
            ...(parsed.user || {}),
            name: sanitizeText(parsed.user?.name, 40),
            dailyGoalTasks: safeDailyGoal,
            streakDays: computeStreakDays(safeTasks, safeFocusSessions),
          },
          notificationSettings: {
            notificationsEnabled: Boolean(rawNotif.notificationsEnabled),
            reminderTime:
              typeof rawNotif.reminderTime === 'string' &&
              /^([01]\d|2[0-3]):[0-5]\d$/.test(rawNotif.reminderTime)
                ? rawNotif.reminderTime
                : '08:00',
            remindOnUrgentTasks:
              rawNotif.remindOnUrgentTasks !== undefined ? Boolean(rawNotif.remindOnUrgentTasks) : true,
            soundAlert: rawNotif.soundAlert !== undefined ? Boolean(rawNotif.soundAlert) : true,
          },
          securitySettings: validPinEnabled
            ? { pinEnabled: true, pinHash: rawSec?.pinHash, pinSalt: rawSec?.pinSalt }
            : { pinEnabled: false },
          timerSettings: sanitizeTimerSettings(parsed.timerSettings, fallback.timerSettings),
          telemetry: {
            ...fallback.telemetry,
            ...(parsed.telemetry || {}),
            dailyVisits:
              parsed.telemetry?.dailyVisits && typeof parsed.telemetry.dailyVisits === 'object'
                ? parsed.telemetry.dailyVisits
                : {},
            recentVisits: Array.isArray(parsed.telemetry?.recentVisits)
              ? parsed.telemetry.recentVisits
              : [],
          },
        };
      }
    }
  } catch {
    // Fallback to clean initial state if localStorage is unavailable or corrupted
  }
  return fallback;
}

export interface ComputedStats {
  totalTasks: number;
  completedTasks: number;
  pendingTasks: number;
  overdueTasks: number;
  inboxCount: number;
  todayCount: number;
  productivityScore: number;
  focusedHoursLabel: string;
  avgPerDay: string;
  weeklyBars: number[]; // 7 values Mon..Sun
}

interface SankalpContextValue {
  state: SankalpState;
  stats: ComputedStats;
  isLoggedIn: boolean;
  isStandalone: boolean;
  completionBurstKey: number;
  getAnalyticsForPeriod: (period: AnalyticsPeriod) => {
    score: number;
    focusedHoursLabel: string;
    tasksDone: number;
    avgPerDay: string;
    weeklyBars: number[];
  };
  registerOrLogin: (input: {
    name?: string;
    email: string;
    password: string;
    pin?: string;
  }) => Promise<{ ok: boolean; error?: string; requireSignIn?: boolean }>;
  signOut: () => void;
  resetPasswordWithPin: (
    email: string,
    pin: string,
    newPassword: string
  ) => Promise<{ ok: boolean; error?: string }>;
  resetPinWithPassword: (
    email: string,
    password: string,
    newPin: string
  ) => Promise<{ ok: boolean; error?: string }>;
  updateTelemetryConfig: (gaMeasurementId: string) => void;
  recordVoiceUsage: () => void;
  addTask: (input: {
    title: string;
    priority?: Priority;
    dueDate?: string;
    projectId?: string;
    labels?: string[];
    notes?: string;
    inInbox?: boolean;
  }) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  toggleTaskComplete: (id: string) => void;
  toggleTaskStar: (id: string) => void;
  deleteTask: (id: string) => void;
  addProject: (input: { name: string; color: ProjectColor; icon: ProjectIcon; description?: string }) => Project;
  deleteProject: (id: string) => void;
  addFocusSession: (mode: TimerMode, durationMinutes: number, taskId?: string) => void;
  updateTimerSettings: (patch: Partial<TimerSettings>) => void;
  setTheme: (theme: ThemeMode) => void;
  toggleTheme: () => void;
  setTextScale: (scale: TextScaleMode) => void;
  markNotificationRead: (id: string) => void;
  markAllNotificationsRead: () => void;
  updateNotificationSettings: (patch: Partial<NotificationSettings>) => void;
  toggleNotificationsWithPermission: () => Promise<UnifiedNotificationPermission>;
  sendTestReminderNotification: () => void;
  setAppLockPin: (pin: string) => Promise<void>;
  disableAppLockPin: () => void;
  verifyAppLockPin: (pin: string) => Promise<boolean>;
  exportUserDataJSON: () => string;
  importUserDataJSON: (jsonString: string) => { ok: boolean; error?: string; importedTasks?: number };
  deleteAllUserData: () => void;
  updateUserProfile: (patch: Partial<SankalpState['user']>) => void;
  sendTutorMessage: (prompt: string) => void;
  clearTutorHistory: () => void;
}

const SankalpContext = createContext<SankalpContextValue | null>(null);

export const SankalpProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<SankalpState>(loadInitialState);
  const [completionBurstKey, setCompletionBurstKey] = useState(0);
  const [dayTick, setDayTick] = useState(() => getTodayISO());
  const standalone = isStandaloneApp();
  const hasTrackedMountRef = useRef(false);
  const lastSentMarkerRef = useRef('');
  const latestStateRef = useRef(state);
  latestStateRef.current = state;

  const [isLoggedIn, setIsLoggedIn] = useState<boolean>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? (JSON.parse(raw) as SankalpState) : null;
      if (!parsed?.authAccount) {
        return false;
      }
      return localStorage.getItem(APP_SESSION_KEY) === 'active';
    } catch {
      return false;
    }
  });

  // Track midnight rollover for stats & Today counts
  useEffect(() => {
    const syncDay = () => {
      const next = getTodayISO();
      setDayTick((prev) => (prev === next ? prev : next));
    };
    const id = window.setInterval(syncDay, 60_000);
    document.addEventListener('visibilitychange', syncDay);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', syncDay);
    };
  }, []);

  // Track app opens & anonymous session visitors once per mount/session (StrictMode-safe)
  useEffect(() => {
    if (hasTrackedMountRef.current) return;
    hasTrackedMountRef.current = true;

    const todayStr = getTodayISO();
    const sessionTrackedKey = 'sankalp_session_visit_tracked';
    const visitorIdKey = 'sankalp_visitor_uid';
    let isNewSession = true;
    let isNewVisitor = false;
    let visitorId = 'v-local';

    try {
      isNewSession = !sessionStorage.getItem(sessionTrackedKey);
      if (isNewSession) sessionStorage.setItem(sessionTrackedKey, '1');
      const existingVid = localStorage.getItem(visitorIdKey);
      if (!existingVid) {
        isNewVisitor = true;
        visitorId = `v-${Date.now().toString(36).slice(-4)}-${Math.random().toString(36).slice(2, 6)}`;
        localStorage.setItem(visitorIdKey, visitorId);
      } else {
        visitorId = existingVid;
      }
    } catch {
      // ignore storage errors
    }

    const screenLabel =
      typeof window !== 'undefined' ? `${window.innerWidth}×${window.innerHeight}` : 'unknown';
    const platformLabel = standalone ? ('App' as const) : ('Web' as const);

    setState((prev) => {
      const prevDaily = prev.telemetry?.dailyVisits || {};
      const prevRecent = prev.telemetry?.recentVisits || [];
      return {
        ...prev,
        telemetry: {
          ...prev.telemetry,
          totalAppOpens: (prev.telemetry?.totalAppOpens || 0) + 1,
          uniqueVisitors: (prev.telemetry?.uniqueVisitors || 0) + (isNewVisitor ? 1 : 0),
          webVisits:
            (prev.telemetry?.webVisits || 0) + (isNewSession && platformLabel === 'Web' ? 1 : 0),
          appVisits:
            (prev.telemetry?.appVisits || 0) + (isNewSession && platformLabel === 'App' ? 1 : 0),
          dailyVisits: isNewSession
            ? { ...prevDaily, [todayStr]: (prevDaily[todayStr] || 0) + 1 }
            : prevDaily,
          recentVisits: isNewSession
            ? [
                {
                  id: visitorId,
                  platform: platformLabel,
                  visitedAt: new Date().toISOString(),
                  screen: screenLabel,
                },
                ...prevRecent,
              ].slice(0, 25)
            : prevRecent,
          lastOpenedAt: new Date().toISOString(),
        },
      };
    });
  }, [standalone]);

  const fireDeviceNotification = (title: string, message: string) => {
    setState((prev) => ({
      ...prev,
      notifications: [
        {
          id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          message,
          time: 'just now',
          read: false,
          type: 'task' as const,
        },
        ...prev.notifications,
      ].slice(0, 20),
      telemetry: {
        ...prev.telemetry,
        remindersSent: (prev.telemetry?.remindersSent || 0) + 1,
      },
    }));

    void dispatchImmediateDeviceNotification(title, message);
  };

  // Keep native Android AlarmManager (@capacitor/local-notifications) & PWA Service Worker synced
  // so reminders trigger at reminderTime even when the app is closed.
  useEffect(() => {
    const uncompleted = state.tasks.filter((t) => !t.completed);
    const pendingSummary =
      uncompleted.length > 0
        ? `${uncompleted.length} pending task${uncompleted.length > 1 ? 's' : ''}: ${uncompleted
            .slice(0, 3)
            .map((t) => `${t.title} (${t.priority})`)
            .join(' • ')}`
        : '';
    let storedLastSent = lastSentMarkerRef.current;
    try {
      storedLastSent = localStorage.getItem('sankalp_last_scheduled_notif') || storedLastSent;
    } catch {
      // ignore storage error
    }
    void syncScheduledReminder({
      enabled: state.notificationSettings.notificationsEnabled,
      reminderTime: state.notificationSettings.reminderTime || '08:00',
      pendingSummary,
      lastSentKey: storedLastSent,
    });
  }, [
    state.notificationSettings.notificationsEnabled,
    state.notificationSettings.reminderTime,
    state.tasks,
    state.telemetry.remindersSent,
  ]);

  // Live direct app notification scheduler at user's custom reminderTime (HH:MM) with same-day catch-up
  useEffect(() => {
    const checkSchedule = () => {
      const current = latestStateRef.current;
      const { notificationsEnabled, reminderTime } = current.notificationSettings;
      if (!notificationsEnabled) return;

      const targetTime = reminderTime || '08:00';
      const now = new Date();
      const currentHHMM = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
      if (currentHHMM < targetTime) return;

      const dateKey = `${toISODate(now)} ${targetTime}`;
      const sentMarkerKey = 'sankalp_last_scheduled_notif';
      if (lastSentMarkerRef.current === dateKey) return;
      try {
        if (localStorage.getItem(sentMarkerKey) === dateKey) {
          lastSentMarkerRef.current = dateKey;
          return;
        }
        localStorage.setItem(sentMarkerKey, dateKey);
      } catch {
        // fallback to in-memory marker below
      }
      lastSentMarkerRef.current = dateKey;

      const uncompleted = current.tasks.filter((t) => !t.completed);
      if (uncompleted.length === 0) return;

      const topTitles = uncompleted
        .slice(0, 3)
        .map((t) => `${t.title} (${t.priority})`)
        .join(' • ');
      fireDeviceNotification(
        `SANKALP Task Reminder (${targetTime})`,
        `${uncompleted.length} task${uncompleted.length > 1 ? 's' : ''} still pending: ${topTitles}`
      );
    };

    checkSchedule();
    const interval = window.setInterval(checkSchedule, 15000);
    return () => window.clearInterval(interval);
  }, [
    state.notificationSettings.notificationsEnabled,
    state.notificationSettings.reminderTime,
  ]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-text-scale', state.textScale || 'standard');
  }, [state.theme, state.textScale]);

  const setTextScale = (textScale: TextScaleMode) => {
    setState((prev) => ({ ...prev, textScale }));
  };

  const pushActivity = (activities: ActivityItem[], item: Omit<ActivityItem, 'id' | 'timestamp'>): ActivityItem[] => {
    const next: ActivityItem = {
      id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      timestamp: new Date().toISOString(),
      ...item,
    };
    return [next, ...activities].slice(0, 50);
  };

  const addTask: SankalpContextValue['addTask'] = (input) => {
    const today = getTodayISO();
    const projectId = input.projectId || state.projects[0]?.id || 'proj-sankalp';
    const cleanTitle = sanitizeText(input.title, 160) || 'Untitled Task';
    const cleanNotes = input.notes ? sanitizeText(input.notes, 600) : '';
    const cleanLabels = (input.labels || ['Work']).map((l) => sanitizeText(l, 28)).filter(Boolean);
    const priority = input.priority || 'P2';
    const newTask: Task = {
      id: `task-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title: cleanTitle,
      notes: cleanNotes,
      completed: false,
      priority,
      dueDate: input.dueDate || today,
      projectId,
      labels: cleanLabels.length > 0 ? cleanLabels : ['Work'],
      starred: false,
      inInbox: input.inInbox ?? true,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      tasks: [newTask, ...prev.tasks],
      activities: pushActivity(prev.activities, {
        type: 'added',
        title: `Added: ${newTask.title}`,
      }),
      telemetry: {
        ...prev.telemetry,
        totalTasksCreated: (prev.telemetry?.totalTasksCreated || 0) + 1,
      },
    }));
    trackSilentEvent('task_created', { priority });

    if (
      priority === 'P1' &&
      state.notificationSettings.notificationsEnabled &&
      state.notificationSettings.remindOnUrgentTasks
    ) {
      fireDeviceNotification(
        'Urgent Task Reminder (P1)',
        `"${cleanTitle}" is due ${formatDueDateLabel(newTask.dueDate)} and not yet completed.`
      );
    }
    return newTask;
  };

  const updateTask: SankalpContextValue['updateTask'] = (id, patch) => {
    const existingBefore = latestStateRef.current.tasks.find((t) => t.id === id);
    const cleanPatch: Partial<Task> = { ...patch };
    if (patch.title !== undefined) {
      cleanPatch.title = sanitizeText(patch.title, 160) || existingBefore?.title || 'Untitled Task';
    }
    if (patch.notes !== undefined) {
      cleanPatch.notes = sanitizeText(patch.notes, 600);
    }
    if (patch.labels !== undefined) {
      const sanitizedLabels = patch.labels.map((l) => sanitizeText(l, 28)).filter(Boolean);
      cleanPatch.labels = sanitizedLabels.length > 0 ? sanitizedLabels : ['Work'];
    }
    if (patch.priority !== undefined && !VALID_PRIORITIES.has(patch.priority)) {
      cleanPatch.priority = existingBefore?.priority || 'P2';
    }
    if (patch.dueDate !== undefined && !/^\d{4}-\d{2}-\d{2}$/.test(patch.dueDate)) {
      cleanPatch.dueDate = existingBefore?.dueDate || getTodayISO();
    }

    const becameUrgent = existingBefore && existingBefore.priority !== 'P1' && cleanPatch.priority === 'P1';
    const urgentTitle = cleanPatch.title || existingBefore?.title || 'Task';

    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.map((t) => (t.id === id ? { ...t, ...cleanPatch } : t)),
    }));

    if (
      becameUrgent &&
      latestStateRef.current.notificationSettings.notificationsEnabled &&
      latestStateRef.current.notificationSettings.remindOnUrgentTasks
    ) {
      fireDeviceNotification(
        'Urgent Task Reminder (P1)',
        `"${urgentTitle}" is marked Urgent and needs to be completed.`
      );
    }
  };

  const toggleTaskComplete: SankalpContextValue['toggleTaskComplete'] = (id) => {
    const targetBefore = state.tasks.find((t) => t.id === id);
    if (targetBefore && !targetBefore.completed) {
      setCompletionBurstKey((k) => k + 1);
    }
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nextCompleted = !target.completed;
      const tasks = prev.tasks.map((t) =>
        t.id === id
          ? {
              ...t,
              completed: nextCompleted,
              completedAt: nextCompleted ? new Date().toISOString() : undefined,
            }
          : t
      );
      const activities = nextCompleted
        ? pushActivity(prev.activities, { type: 'completed', title: `Completed: ${target.title}` })
        : prev.activities;
      return {
        ...prev,
        tasks,
        activities,
        user: {
          ...prev.user,
          streakDays: computeStreakDays(tasks, prev.focusSessions),
        },
      };
    });
  };

  const toggleTaskStar: SankalpContextValue['toggleTaskStar'] = (id) => {
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === id);
      if (!target) return prev;
      const nextStarred = !target.starred;
      const tasks = prev.tasks.map((t) => (t.id === id ? { ...t, starred: nextStarred } : t));
      const activities = nextStarred
        ? pushActivity(prev.activities, { type: 'starred', title: `Starred: ${target.title}` })
        : prev.activities;
      return { ...prev, tasks, activities };
    });
  };

  const deleteTask: SankalpContextValue['deleteTask'] = (id) => {
    setState((prev) => ({
      ...prev,
      tasks: prev.tasks.filter((t) => t.id !== id),
    }));
  };

  const addProject: SankalpContextValue['addProject'] = (input) => {
    const newProject: Project = {
      id: `proj-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: sanitizeText(input.name, 60) || 'New Project',
      color: input.color,
      icon: input.icon,
      description: input.description ? sanitizeText(input.description, 240) : '',
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      projects: [...prev.projects, newProject],
      activities: pushActivity(prev.activities, {
        type: 'project',
        title: `Created project: ${newProject.name}`,
      }),
    }));
    return newProject;
  };

  const deleteProject: SankalpContextValue['deleteProject'] = (id) => {
    setState((prev) => {
      if (prev.projects.length <= 1) return prev;
      const fallbackId = prev.projects.find((p) => p.id !== id)?.id || 'proj-sankalp';
      return {
        ...prev,
        projects: prev.projects.filter((p) => p.id !== id),
        tasks: prev.tasks.map((t) => (t.projectId === id ? { ...t, projectId: fallbackId } : t)),
      };
    });
  };

  const addFocusSession: SankalpContextValue['addFocusSession'] = (mode, durationMinutes, taskId) => {
    const session: FocusSession = {
      id: `fs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      mode,
      durationMinutes,
      completedAt: new Date().toISOString(),
      taskId,
    };
    setState((prev) => {
      const nextSessions = [session, ...prev.focusSessions];
      return {
        ...prev,
        focusSessions: nextSessions,
        activities: pushActivity(prev.activities, {
          type: 'focus',
          title: `Focus session: ${durationMinutes}m (${mode === 'pomodoro' ? 'Pomodoro' : mode === 'shortBreak' ? 'Short Break' : 'Long Break'})`,
        }),
        user: {
          ...prev.user,
          streakDays: computeStreakDays(prev.tasks, nextSessions),
        },
      };
    });
  };

  const updateTimerSettings: SankalpContextValue['updateTimerSettings'] = (patch) => {
    setState((prev) => ({
      ...prev,
      timerSettings: { ...prev.timerSettings, ...patch },
    }));
  };

  const setTheme: SankalpContextValue['setTheme'] = (theme) => {
    setState((prev) => ({ ...prev, theme }));
  };

  const toggleTheme: SankalpContextValue['toggleTheme'] = () => {
    setState((prev) => ({ ...prev, theme: prev.theme === 'light' ? 'dark' : 'light' }));
  };

  const markNotificationRead: SankalpContextValue['markNotificationRead'] = (id) => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => (n.id === id ? { ...n, read: true } : n)),
    }));
  };

  const markAllNotificationsRead: SankalpContextValue['markAllNotificationsRead'] = () => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  };

  const updateNotificationSettings: SankalpContextValue['updateNotificationSettings'] = (patch) => {
    setState((prev) => {
      const nextTime =
        typeof patch.reminderTime === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(patch.reminderTime)
          ? patch.reminderTime
          : prev.notificationSettings.reminderTime || '08:00';
      return {
        ...prev,
        notificationSettings: {
          ...prev.notificationSettings,
          ...patch,
          reminderTime: nextTime,
        },
      };
    });
  };

  const toggleNotificationsWithPermission: SankalpContextValue['toggleNotificationsWithPermission'] = async () => {
    const nextEnabled = !latestStateRef.current.notificationSettings.notificationsEnabled;
    if (nextEnabled) {
      const perm = await requestUnifiedNotificationPermission();
      if (perm === 'granted') {
        const reminderTime = latestStateRef.current.notificationSettings.reminderTime || '08:00';
        updateNotificationSettings({ notificationsEnabled: true });
        fireDeviceNotification(
          'SANKALP Notifications Enabled',
          `You will receive task reminders at ${reminderTime} even when the app is closed.`
        );
      } else {
        updateNotificationSettings({ notificationsEnabled: false });
      }
      return perm;
    }
    updateNotificationSettings({ notificationsEnabled: false });
    return getUnifiedNotificationPermission();
  };

  const setAppLockPin = async (pin: string) => {
    const cleanPin = pin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) return;
    const salt = generateSalt();
    const pinHash = await hashPin(cleanPin, salt);
    setState((prev) => ({
      ...prev,
      securitySettings: { pinEnabled: true, pinHash, pinSalt: salt },
    }));
  };

  const disableAppLockPin = () => {
    setState((prev) => ({
      ...prev,
      securitySettings: { pinEnabled: false },
    }));
  };

  const verifyAppLockPin = async (pin: string): Promise<boolean> => {
    const { pinEnabled, pinHash, pinSalt } = state.securitySettings;
    if (!pinEnabled || !pinHash || !pinSalt) return true;
    return verifyPinHash(pin.replace(/\D/g, '').slice(0, 4), pinSalt, pinHash);
  };

  const persistSessionFlag = () => {
    try {
      localStorage.setItem(APP_SESSION_KEY, 'active');
    } catch {
      // Ignore storage error
    }
    setIsLoggedIn(true);
  };

  const registerOrLogin: SankalpContextValue['registerOrLogin'] = async (input) => {
    const cleanEmail = sanitizeText(input.email, 254).toLowerCase();
    if (!isValidEmail(cleanEmail)) {
      return { ok: false, error: 'Please enter a valid email address.' };
    }
    if (input.password.length < 4) {
      return { ok: false, error: 'Password must be at least 4 characters.' };
    }

    if (!state.authAccount) {
      const rawPin = (input.pin || '').trim();
      const cleanPin = rawPin.replace(/\D/g, '').slice(0, 4);
      if (rawPin.length > 0 && cleanPin.length !== 4) {
        return { ok: false, error: 'Optional App Lock PIN must be 4 digits (or leave it empty).' };
      }

      const salt = generateSalt();
      const passwordHash = await hashPassword(input.password, salt);
      const authAccount: AuthAccount = {
        email: cleanEmail,
        passwordHash,
        passwordSalt: salt,
        createdAt: new Date().toISOString(),
      };
      let nextSecurity = state.securitySettings;
      if (cleanPin.length === 4) {
        const pinSalt = generateSalt();
        const pinHash = await hashPin(cleanPin, pinSalt);
        nextSecurity = { pinEnabled: true, pinHash, pinSalt };
      }

      setState((prev) => ({
        ...prev,
        authAccount,
        user: {
          ...prev.user,
          name: input.name !== undefined ? sanitizeText(input.name, 40) : '',
        },
        notificationSettings: {
          ...prev.notificationSettings,
        },
        securitySettings: nextSecurity,
      }));
      // After registration, prompt user to Sign In once
      return { ok: true, requireSignIn: true };
    }

    if (state.authAccount.email !== cleanEmail) {
      return { ok: false, error: 'Email does not match the registered account.' };
    }
    const passwordOk = await verifyPasswordHash(
      input.password,
      state.authAccount.passwordSalt,
      state.authAccount.passwordHash
    );
    if (!passwordOk) {
      return { ok: false, error: 'Incorrect password. Please try again or use Forgot Password.' };
    }
    persistSessionFlag();
    return { ok: true, requireSignIn: false };
  };

  const resetPasswordWithPin: SankalpContextValue['resetPasswordWithPin'] = async (
    email,
    pin,
    newPassword
  ) => {
    const cleanEmail = sanitizeText(email, 254).toLowerCase();
    const registeredEmail = (state.authAccount?.email || '').toLowerCase();
    if (!isValidEmail(cleanEmail) || !registeredEmail || cleanEmail !== registeredEmail) {
      return { ok: false, error: 'Email does not match your registered account email.' };
    }
    const { pinEnabled, pinHash, pinSalt } = state.securitySettings;
    if (!pinEnabled || !pinHash || !pinSalt) {
      return {
        ok: false,
        error:
          'No App Lock PIN was set on this account. Use "Reset Local Workspace" below to start fresh safely.',
      };
    }
    const cleanPin = pin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4 || !(await verifyPinHash(cleanPin, pinSalt, pinHash))) {
      return { ok: false, error: 'Incorrect 4-digit App Lock PIN.' };
    }
    if (newPassword.length < 4) {
      return { ok: false, error: 'New password must be at least 4 characters.' };
    }
    const salt = generateSalt();
    const passwordHash = await hashPassword(newPassword, salt);
    setState((prev) => ({
      ...prev,
      authAccount: prev.authAccount
        ? { ...prev.authAccount, passwordHash, passwordSalt: salt }
        : undefined,
    }));
    return { ok: true };
  };

  const signOut = () => {
    try {
      sessionStorage.removeItem(WEB_SESSION_KEY);
      localStorage.removeItem(APP_SESSION_KEY);
    } catch {
      // Ignore
    }
    lastSentMarkerRef.current = '';
    setIsLoggedIn(false);
  };

  const resetPinWithPassword: SankalpContextValue['resetPinWithPassword'] = async (
    email,
    password,
    newPin
  ) => {
    const cleanEmail = sanitizeText(email, 254).toLowerCase();
    const registeredEmail = (state.authAccount?.email || '').toLowerCase();
    if (!isValidEmail(cleanEmail) || !registeredEmail || cleanEmail !== registeredEmail) {
      return { ok: false, error: 'Email does not match your registered email.' };
    }
    if (
      !state.authAccount ||
      !(await verifyPasswordHash(password, state.authAccount.passwordSalt, state.authAccount.passwordHash))
    ) {
      return { ok: false, error: 'Incorrect account password.' };
    }
    const cleanPin = newPin.replace(/\D/g, '').slice(0, 4);
    if (cleanPin.length !== 4) {
      return { ok: false, error: 'New PIN must be 4 digits.' };
    }
    const salt = generateSalt();
    const pinHash = await hashPin(cleanPin, salt);
    setState((prev) => ({
      ...prev,
      securitySettings: { pinEnabled: true, pinHash, pinSalt: salt },
    }));
    return { ok: true };
  };

  const updateTelemetryConfig = (gaMeasurementId: string) => {
    setState((prev) => ({
      ...prev,
      telemetry: {
        ...prev.telemetry,
        gaMeasurementId: sanitizeText(gaMeasurementId, 40),
      },
    }));
  };

  const recordVoiceUsage = () => {
    setState((prev) => ({
      ...prev,
      telemetry: {
        ...prev.telemetry,
        voiceCommandsUsed: (prev.telemetry?.voiceCommandsUsed || 0) + 1,
      },
    }));
  };

  const exportUserDataJSON = (): string => {
    const safeExport = {
      exportedAt: new Date().toISOString(),
      app: 'SANKALP',
      version: state.version,
      theme: state.theme,
      textScale: state.textScale || 'standard',
      user: state.user,
      tasks: state.tasks,
      projects: state.projects,
      labels: state.labels,
      focusSessions: state.focusSessions,
      activities: state.activities,
      timerSettings: state.timerSettings,
      notificationSettings: state.notificationSettings,
    };
    return JSON.stringify(safeExport, null, 2);
  };

  const importUserDataJSON: SankalpContextValue['importUserDataJSON'] = (jsonString) => {
    try {
      const parsed = JSON.parse(jsonString) as Partial<SankalpState> & { app?: string };
      if (!parsed || !Array.isArray(parsed.tasks) || !Array.isArray(parsed.projects)) {
        return { ok: false, error: 'Invalid SANKALP backup JSON format.' };
      }
      const todayIso = getTodayISO();
      const safeProjects: Project[] = parsed.projects.slice(0, 200).map((p, idx) => ({
        id: typeof p?.id === 'string' && p.id ? p.id : `proj-imp-${idx}`,
        name: sanitizeText(p?.name, 60) || 'Project',
        color: VALID_COLORS.has(p?.color) ? p.color : 'purple',
        icon: VALID_ICONS.has(p?.icon) ? p.icon : 'folder',
        description: sanitizeText(p?.description, 240),
        createdAt: typeof p?.createdAt === 'string' ? p.createdAt : new Date().toISOString(),
      }));
      const finalProjects = safeProjects.length > 0 ? safeProjects : state.projects;
      const projIds = new Set(finalProjects.map((p) => p.id));

      const safeTasks: Task[] = parsed.tasks.slice(0, 2000).map((t, idx) => ({
        id: typeof t?.id === 'string' && t.id ? t.id : `task-imp-${idx}`,
        title: sanitizeText(t?.title, 160) || 'Untitled Task',
        notes: sanitizeText(t?.notes, 600),
        completed: Boolean(t?.completed),
        completedAt: typeof t?.completedAt === 'string' ? t.completedAt : undefined,
        priority: VALID_PRIORITIES.has(t?.priority) ? t.priority : 'P2',
        dueDate:
          typeof t?.dueDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(t.dueDate)
            ? t.dueDate
            : todayIso,
        projectId:
          typeof t?.projectId === 'string' && projIds.has(t.projectId)
            ? t.projectId
            : finalProjects[0].id,
        labels: Array.isArray(t?.labels)
          ? t.labels.map((l) => sanitizeText(l, 28)).filter(Boolean)
          : ['Work'],
        starred: Boolean(t?.starred),
        inInbox: t?.inInbox !== undefined ? Boolean(t.inInbox) : true,
        createdAt: typeof t?.createdAt === 'string' ? t.createdAt : new Date().toISOString(),
      }));

      const safeFocus = sanitizeFocusSessions(parsed.focusSessions, state.focusSessions);

      setState((prev) => ({
        ...prev,
        theme: parsed.theme === 'dark' ? 'dark' : parsed.theme === 'light' ? 'light' : prev.theme,
        textScale:
          parsed.textScale === 'large' || parsed.textScale === 'xlarge' || parsed.textScale === 'standard'
            ? parsed.textScale
            : prev.textScale,
        projects: finalProjects,
        tasks: safeTasks,
        focusSessions: safeFocus,
        labels: Array.isArray(parsed.labels)
          ? parsed.labels.map((l) => sanitizeText(l, 28)).filter(Boolean)
          : prev.labels,
        timerSettings: parsed.timerSettings
          ? sanitizeTimerSettings(parsed.timerSettings, prev.timerSettings)
          : prev.timerSettings,
        user: {
          ...prev.user,
          dailyGoalTasks:
            typeof parsed.user?.dailyGoalTasks === 'number'
              ? Math.min(20, Math.max(1, Math.round(parsed.user.dailyGoalTasks)))
              : prev.user.dailyGoalTasks,
          streakDays: computeStreakDays(safeTasks, safeFocus),
        },
      }));
      return { ok: true, importedTasks: safeTasks.length };
    } catch {
      return { ok: false, error: 'Could not parse JSON backup file.' };
    }
  };

  const deleteAllUserData = () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(APP_SESSION_KEY);
      sessionStorage.removeItem(WEB_SESSION_KEY);
      localStorage.removeItem('sankalp_last_scheduled_notif');
      localStorage.removeItem('sankalp_visitor_uid');
      sessionStorage.removeItem('sankalp_session_visit_tracked');
      localStorage.removeItem('sankalp_auth_lockout_v1');
    } catch {
      // Ignore storage error
    }
    lastSentMarkerRef.current = '';
    setIsLoggedIn(false);
    const base = createInitialState();
    setState({
      ...base,
      authAccount: undefined,
      user: {
        name: '',
        plan: 'Pro User',
        streakDays: 0,
        dailyGoalTasks: 4,
      },
      tasks: [],
      focusSessions: [],
      activities: [],
      notifications: [],
      notificationSettings: {
        notificationsEnabled: false,
        reminderTime: '08:00',
        remindOnUrgentTasks: true,
        soundAlert: true,
      },
      securitySettings: { pinEnabled: false },
      telemetry: {
        totalAppOpens: 0,
        totalTasksCreated: 0,
        remindersSent: 0,
        voiceCommandsUsed: 0,
        uniqueVisitors: 0,
        webVisits: 0,
        appVisits: 0,
        dailyVisits: {},
        recentVisits: [],
        gaMeasurementId: '',
        lastOpenedAt: new Date().toISOString(),
      },
    });
  };

  const sendTestReminderNotification = () => {
    const uncompleted = state.tasks.filter((t) => !t.completed);
    const summary =
      uncompleted.length > 0
        ? `${uncompleted.length} pending task(s): "${uncompleted[0].title}" (${uncompleted[0].priority})`
        : 'All tasks completed! Great work.';
    fireDeviceNotification(
      `SANKALP Reminder (${state.notificationSettings.reminderTime || '08:00'})`,
      summary
    );
  };

  const updateUserProfile: SankalpContextValue['updateUserProfile'] = (patch) => {
    setState((prev) => ({
      ...prev,
      user: {
        ...prev.user,
        ...patch,
        name: patch.name !== undefined ? sanitizeText(patch.name, 40) : prev.user.name,
      },
    }));
  };

  const sendTutorMessage: SankalpContextValue['sendTutorMessage'] = (prompt) => {
    const trimmed = prompt.trim();
    if (!trimmed) return;

    const userMsg: ChatMessage = {
      id: `msg-${Date.now()}-u`,
      role: 'user',
      content: trimmed,
      timestamp: new Date().toISOString(),
    };

    const parsed = parseTaskPrompt(trimmed, state.projects);

    if (parsed.isTaskCommand) {
      const created = addTask({
        title: parsed.title,
        priority: parsed.priority,
        dueDate: parsed.dueDate,
        projectId: parsed.projectId,
        labels: [parsed.label],
      });
      const projName = state.projects.find((p) => p.id === created.projectId)?.name || 'Workspace';
      const assistantMsg: ChatMessage = {
        id: `msg-${Date.now() + 1}-a`,
        role: 'assistant',
        content: `Task created!\n• Title: ${created.title}\n• Priority: ${created.priority}\n• Due: ${formatDueDateLabel(created.dueDate)}\n• Project: ${projName} (${parsed.label})`,
        timestamp: new Date().toISOString(),
      };
      setState((prev) => ({
        ...prev,
        chatHistory: [...prev.chatHistory, userMsg, assistantMsg],
        telemetry: {
          ...prev.telemetry,
          voiceCommandsUsed: (prev.telemetry?.voiceCommandsUsed || 0) + 1,
        },
      }));
      return;
    }

    const guideReply = buildComponentGuideReply(trimmed);
    const assistantMsg: ChatMessage = {
      id: `msg-${Date.now() + 1}-a`,
      role: 'assistant',
      content: guideReply,
      timestamp: new Date().toISOString(),
    };

    setState((prev) => ({
      ...prev,
      chatHistory: [...prev.chatHistory, userMsg, assistantMsg],
      telemetry: {
        ...prev.telemetry,
        voiceCommandsUsed: (prev.telemetry?.voiceCommandsUsed || 0) + 1,
      },
    }));
  };

  const clearTutorHistory = () => {
    setState((prev) => ({
      ...prev,
      chatHistory: [
        {
          id: `msg-${Date.now()}`,
          role: 'assistant',
          content:
            'Chat cleared. Ask me what any component on SANKALP represents, or type a task command (e.g. "Add task Revise OS tomorrow P1").',
          timestamp: new Date().toISOString(),
        },
      ],
    }));
  };

  const getAnalyticsForPeriod = (period: AnalyticsPeriod) => {
    const nowDate = new Date();
    const now = nowDate.getTime();
    const mondayOffset = getWeekdayMonIndex(nowDate);
    const currentWeekStartMs = addDays(
      new Date(nowDate.getFullYear(), nowDate.getMonth(), nowDate.getDate()),
      -mondayOffset
    ).getTime();

    let cutoffMs = 0;
    let daysSpan = 7;
    if (period === 'week') {
      cutoffMs = now - 7 * 86400000;
      daysSpan = 7;
    } else if (period === 'month') {
      cutoffMs = now - 30 * 86400000;
      daysSpan = 30;
    } else {
      cutoffMs = 0;
      const timestamps = [
        ...state.tasks.map((t) => new Date(t.createdAt).getTime()),
        ...state.focusSessions.map((s) => new Date(s.completedAt).getTime()),
      ].filter((n) => Number.isFinite(n) && n > 0);
      const earliest = timestamps.length > 0 ? Math.min(...timestamps) : now;
      daysSpan = Math.max(1, Math.ceil((now - earliest) / 86400000));
    }

    const tasksInPeriod =
      period === 'all'
        ? state.tasks
        : state.tasks.filter(
            (t) =>
              new Date(t.createdAt).getTime() >= cutoffMs ||
              (t.completedAt && new Date(t.completedAt).getTime() >= cutoffMs)
          );
    const completedInPeriod = tasksInPeriod.filter(
      (t) =>
        t.completed &&
        (period === 'all' ||
          (t.completedAt
            ? new Date(t.completedAt).getTime() >= cutoffMs
            : new Date(t.createdAt).getTime() >= cutoffMs))
    );
    const sessionsInPeriod = state.focusSessions.filter(
      (s) => new Date(s.completedAt).getTime() >= cutoffMs
    );

    const totalMinutes = sessionsInPeriod.reduce((sum, s) => sum + s.durationMinutes, 0);
    const hours = totalMinutes / 60;
    const focusedHoursLabel = hours >= 10 ? `${Math.round(hours)}h` : `${hours.toFixed(1)}h`;

    const score =
      tasksInPeriod.length === 0
        ? 0
        : Math.min(100, Math.max(0, Math.round((completedInPeriod.length / tasksInPeriod.length) * 100)));

    const avgPerDay = (completedInPeriod.length / daysSpan).toFixed(1);

    // Weekly activity bars Mon..Sun; for 'week', restrict to current Monday-Sunday week to prevent two Mondays colliding
    const weeklyBars = [0, 0, 0, 0, 0, 0, 0];
    sessionsInPeriod.forEach((s) => {
      const ts = new Date(s.completedAt).getTime();
      if (period === 'week' && ts < currentWeekStartMs) return;
      const idx = getWeekdayMonIndex(new Date(ts));
      weeklyBars[idx] += Math.max(15, s.durationMinutes);
    });
    completedInPeriod.forEach((t) => {
      const refDate = t.completedAt ? new Date(t.completedAt) : new Date(t.createdAt);
      if (period === 'week' && refDate.getTime() < currentWeekStartMs) return;
      const idx = getWeekdayMonIndex(refDate);
      weeklyBars[idx] += 25;
    });

    return {
      score,
      focusedHoursLabel,
      tasksDone: completedInPeriod.length,
      avgPerDay,
      weeklyBars,
    };
  };

  const stats: ComputedStats = useMemo(() => {
    const today = dayTick;
    const totalTasks = state.tasks.length;
    const completedTasks = state.tasks.filter((t) => t.completed).length;
    const overdueTasks = state.tasks.filter((t) => isOverdueDate(t.dueDate, t.completed)).length;
    const pendingTasks = state.tasks.filter((t) => !t.completed && !isOverdueDate(t.dueDate, t.completed)).length;
    const inboxCount = state.tasks.filter((t) => !t.completed && t.inInbox).length;
    const todayCount = state.tasks.filter((t) => !t.completed && t.dueDate === today).length;
    const analytics = getAnalyticsForPeriod('month');

    return {
      totalTasks,
      completedTasks,
      pendingTasks,
      overdueTasks,
      inboxCount,
      todayCount,
      productivityScore: analytics.score,
      focusedHoursLabel: analytics.focusedHoursLabel,
      avgPerDay: analytics.avgPerDay,
      weeklyBars: analytics.weeklyBars,
    };
  }, [state.tasks, state.focusSessions, dayTick]);

  return (
    <SankalpContext.Provider
      value={{
        state,
        stats,
        isLoggedIn,
        isStandalone: standalone,
        completionBurstKey,
        getAnalyticsForPeriod,
        registerOrLogin,
        signOut,
        resetPasswordWithPin,
        resetPinWithPassword,
        updateTelemetryConfig,
        recordVoiceUsage,
        addTask,
        updateTask,
        toggleTaskComplete,
        toggleTaskStar,
        deleteTask,
        addProject,
        deleteProject,
        addFocusSession,
        updateTimerSettings,
        setTheme,
        toggleTheme,
        setTextScale,
        markNotificationRead,
        markAllNotificationsRead,
        updateNotificationSettings,
        toggleNotificationsWithPermission,
        sendTestReminderNotification,
        setAppLockPin,
        disableAppLockPin,
        verifyAppLockPin,
        exportUserDataJSON,
        importUserDataJSON,
        deleteAllUserData,
        updateUserProfile,
        sendTutorMessage,
        clearTutorHistory,
      }}
    >
      {children}
    </SankalpContext.Provider>
  );
};

export function useSankalpStore() {
  const ctx = useContext(SankalpContext);
  if (!ctx) {
    throw new Error('useSankalpStore must be used inside SankalpProvider');
  }
  return ctx;
}
