export type Priority = 'P1' | 'P2' | 'P3' | 'P4';

export type NavSection =
  | 'dashboard'
  | 'inbox'
  | 'today'
  | 'upcoming'
  | 'calendar'
  | 'projects'
  | 'analytics'
  | 'focus'
  | 'ai-tutor'
  | 'settings';

export type TaskViewMode = 'list' | 'board' | 'calendar';
export type CalendarViewMode = 'month' | 'week' | 'day';
export type TimerMode = 'pomodoro' | 'shortBreak' | 'longBreak';
export type AnalyticsPeriod = 'week' | 'month' | 'all';
export type ThemeMode = 'light' | 'dark';
export type TextScaleMode = 'standard' | 'large' | 'xlarge';

export interface Task {
  id: string;
  title: string;
  notes?: string;
  completed: boolean;
  completedAt?: string;
  priority: Priority;
  dueDate: string; // YYYY-MM-DD
  projectId: string;
  labels: string[];
  starred: boolean;
  inInbox?: boolean;
  createdAt: string;
}

export type ProjectColor = 'purple' | 'blue' | 'green' | 'orange';
export type ProjectIcon = 'briefcase' | 'graduation' | 'home' | 'trending' | 'folder';

export interface Project {
  id: string;
  name: string;
  color: ProjectColor;
  icon: ProjectIcon;
  description?: string;
  createdAt: string;
}

export interface FocusSession {
  id: string;
  mode: TimerMode;
  durationMinutes: number;
  completedAt: string;
  taskId?: string;
}

export interface ActivityItem {
  id: string;
  type: 'completed' | 'starred' | 'added' | 'focus' | 'project';
  title: string;
  timestamp: string;
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  read: boolean;
  type: 'task' | 'focus' | 'streak';
}

export interface TimerSettings {
  pomodoroMinutes: number;
  shortBreakMinutes: number;
  longBreakMinutes: number;
  soundEnabled: boolean;
  autoStartNext: boolean;
}

export interface NotificationSettings {
  notificationsEnabled: boolean;
  reminderTime: string; // HH:MM (24-hour format)
  remindOnUrgentTasks: boolean;
  soundAlert: boolean;
}

export interface SecuritySettings {
  pinEnabled: boolean;
  pinHash?: string;
  pinSalt?: string;
}

export interface AuthAccount {
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
}

export interface VisitorLogEntry {
  id: string;
  platform: 'Web' | 'App';
  visitedAt: string;
  screen: string;
}

export interface TelemetryStats {
  totalAppOpens: number;
  totalTasksCreated: number;
  remindersSent: number;
  voiceCommandsUsed: number;
  uniqueVisitors: number;
  webVisits?: number;
  appVisits?: number;
  dailyVisits: Record<string, number>; // YYYY-MM-DD -> visit count
  recentVisits: VisitorLogEntry[];
  gaMeasurementId: string;
  lastOpenedAt: string;
}

export interface UserProfile {
  name: string;
  plan: string;
  streakDays: number;
  dailyGoalTasks: number;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  suggestedTasks?: Array<{ title: string; priority: Priority; projectId: string }>;
}

export interface SankalpState {
  version: number;
  theme: ThemeMode;
  textScale?: TextScaleMode;
  user: UserProfile;
  authAccount?: AuthAccount;
  tasks: Task[];
  projects: Project[];
  labels: string[];
  focusSessions: FocusSession[];
  activities: ActivityItem[];
  notifications: AppNotification[];
  notificationSettings: NotificationSettings;
  securitySettings: SecuritySettings;
  telemetry: TelemetryStats;
  timerSettings: TimerSettings;
  chatHistory: ChatMessage[];
}
