import { Priority, Project } from '../types/sankalp';
import { addDays, getTodayISO, toISODate } from './dateUtils';

export interface ParsedTaskIntent {
  isTaskCommand: boolean;
  title: string;
  priority: Priority;
  dueDate: string;
  projectId: string;
  label: string;
}

const MONTH_INDEX: Record<string, number> = {
  jan: 0, january: 0,
  feb: 1, february: 1,
  mar: 2, march: 2,
  apr: 3, april: 3,
  may: 4,
  jun: 5, june: 5,
  jul: 6, july: 6,
  aug: 7, august: 7,
  sep: 8, sept: 8, september: 8,
  oct: 9, october: 9,
  nov: 10, november: 10,
  dec: 11, december: 11,
};

const APP_EXPLANATION_TRIGGERS = [
  'explain',
  'what is',
  'what does',
  'how to',
  'how do',
  'guide',
  'tour',
  'component',
  'dashboard',
  'sidebar',
  'timer',
  'pomodoro',
  'calendar',
  'stats',
  'statistics',
  'productivity',
  'overview',
  'projects',
  'quick actions',
  'recent activity',
  'my tasks',
  'notification',
  'digest',
  'search',
  'help',
];

const QUESTION_PREFIX_RE = /^(what|how|where|why|explain|tell me|show me|guide|tour|help)\b|\?$/i;
const LEADING_TASK_VERB_RE =
  /^(please\s+)?(add|create|make|new|schedule|set|put|remind me|todo|task|i need to|need to|have to|finish|complete|study|buy|prepare|revise|call|write|submit|read|fix|build|review)\b/i;

const TASK_CREATION_TRIGGERS = [
  LEADING_TASK_VERB_RE,
  /\b(add a task|create a task|new task|create task|add task|remind me|today|tomorrow|yesterday|next week|p1|p2|p3|p4|urgent|priority)\b/i,
];

export function parseTaskPrompt(rawInput: string, projects: Project[]): ParsedTaskIntent {
  const input = rawInput.trim();
  const lower = input.toLowerCase();

  const startsWithTaskVerb = LEADING_TASK_VERB_RE.test(lower);
  const hasExplicitTaskMeta = /\b(today|tomorrow|yesterday|next week|p1|p2|p3|p4|priority\s*[1-4])\b/i.test(lower);
  const isQuestion = QUESTION_PREFIX_RE.test(lower);
  const matchesGuideKeyword = APP_EXPLANATION_TRIGGERS.some((kw) => lower.includes(kw));

  const looksLikeExplanation =
    (isQuestion && !/^(add|create|make|new|schedule|remind me)\b/i.test(lower)) ||
    (matchesGuideKeyword && !startsWithTaskVerb && !hasExplicitTaskMeta);

  const explicitlyCreatesTask =
    TASK_CREATION_TRIGGERS.some((re) => re.test(lower)) ||
    (!looksLikeExplanation && input.split(/\s+/).length >= 2);

  if (looksLikeExplanation || !explicitlyCreatesTask) {
    return {
      isTaskCommand: false,
      title: '',
      priority: 'P2',
      dueDate: getTodayISO(),
      projectId: projects[0]?.id || 'proj-sankalp',
      label: 'Work',
    };
  }

  // Priority detection
  let priority: Priority = 'P2';
  if (/\b(p1|priority\s*1|urgent|critical|high\s*priority)\b/i.test(lower)) priority = 'P1';
  else if (/\b(p2|priority\s*2|high)\b/i.test(lower)) priority = 'P2';
  else if (/\b(p3|priority\s*3|medium|normal)\b/i.test(lower)) priority = 'P3';
  else if (/\b(p4|priority\s*4|low\s*priority|low)\b/i.test(lower)) priority = 'P4';

  // Due date detection (validates calendar bounds & rolls past month/day in same year to next year)
  const now = new Date();
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let dueDate = getTodayISO();
  let matchedMonthDay = false;

  if (/\btomorrow\b/i.test(lower)) {
    dueDate = toISODate(addDays(now, 1));
  } else if (/\bnext week\b/i.test(lower)) {
    dueDate = toISODate(addDays(now, 7));
  } else if (/\byesterday\b/i.test(lower)) {
    dueDate = toISODate(addDays(now, -1));
  } else {
    const monthDayMatch = lower.match(
      /\b(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+(\d{1,2})\b/i
    );
    if (monthDayMatch) {
      const mIdx = MONTH_INDEX[monthDayMatch[1].toLowerCase()];
      const day = Number(monthDayMatch[2]);
      if (day >= 1 && day <= 31) {
        let target = new Date(now.getFullYear(), mIdx, day);
        // Reject impossible dates like Feb 30 or Apr 31
        if (target.getMonth() === mIdx && target.getDate() === day) {
          if (target < todayMidnight) {
            const nextYearTarget = new Date(now.getFullYear() + 1, mIdx, day);
            if (nextYearTarget.getMonth() === mIdx && nextYearTarget.getDate() === day) {
              target = nextYearTarget;
            }
          }
          dueDate = toISODate(target);
          matchedMonthDay = true;
        }
      }
    }
  }

  // Project & label matching
  let projectId = projects[0]?.id || 'proj-sankalp';
  let label = 'Work';
  for (const p of projects) {
    if (lower.includes(p.name.toLowerCase())) {
      projectId = p.id;
    }
  }
  if (/\b(study|exam|gate|dsa|notes|learn|homework|assignment)\b/i.test(lower)) {
    projectId = projects.find((p) => p.name.toLowerCase().includes('study'))?.id || projectId;
    label = 'Study';
  } else if (/\b(personal|grocery|groceries|gym|run|health|home|buy)\b/i.test(lower)) {
    projectId = projects.find((p) => p.name.toLowerCase().includes('personal'))?.id || projectId;
    label = 'Personal';
  } else if (/\b(plan|planning|roadmap|2027|weekly|review)\b/i.test(lower)) {
    projectId = projects.find((p) => p.name.toLowerCase().includes('plan'))?.id || projectId;
    label = 'Planning';
  }

  // Clean title extraction
  let title = input
    .replace(/^(please\s+)?(add|create|make|new|schedule|set|put)\s+(a\s+)?(new\s+)?(task|todo|reminder)?\s*(to|for|called|named)?\s*/i, '')
    .replace(/^(remind\s+me\s+to|remind\s+me)\s*/i, '')
    .replace(/\b(with\s+)?(p1|p2|p3|p4|priority\s*[1-4]|urgent|critical|high\s*priority|medium\s*priority|low\s*priority)\b/gi, '')
    .replace(/\b(on\s+)?(today|tomorrow|yesterday|next week)\b/gi, '')
    .replace(/\b(in|under|to)\s+(work|study|personal|planning|inbox)\s*(project|list)?\b/gi, '')
    .replace(/\s{2,}/g, ' ')
    .trim();

  if (matchedMonthDay) {
    title = title
      .replace(/\b(on\s+)?(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|sept|september|oct|october|nov|november|dec|december)\s+\d{1,2}\b/gi, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
  }

  if (!title) {
    title = input;
  } else {
    title = title.charAt(0).toUpperCase() + title.slice(1);
  }

  return {
    isTaskCommand: true,
    title,
    priority,
    dueDate,
    projectId,
    label,
  };
}

export function buildComponentGuideReply(rawInput: string): string {
  const lower = rawInput.toLowerCase();

  if (lower.includes('sidebar') || lower.includes('navigation')) {
    return 'Left Sidebar: Displays the SANKALP lotus logo, 10 workspace views (Dashboard, Inbox & Today with live task counts, Upcoming, Calendar, Projects, Analytics, Focus, AI Tutor, Settings), your streak card, and your user profile menu.';
  }
  if (lower.includes('stat') || lower.includes('total tasks') || lower.includes('overdue')) {
    return 'Productivity Statistics (4 Cards): Shows live Total Tasks (purple), Completed (green), Pending (orange), and Overdue (red). Clicking any card filters the My Tasks list right below it.';
  }
  if (lower.includes('my tasks') || lower.includes('board') || lower.includes('priority')) {
    return 'My Tasks Panel: Manage tasks in List, Board, or Calendar views. Each row shows a priority color strip (P1 Urgent to P4 Low), completion checkbox, clickable title to edit, priority pill, due date, category, and star button. Use the bottom bar to quick-add tasks.';
  }
  if (lower.includes('focus') || lower.includes('timer') || lower.includes('pomodoro')) {
    return 'Focus Timer Panel: A Pomodoro timer (25m Focus, 5m Short Break, 15m Long Break) with wall-clock precision and auto-start next option. Customize durations and sound alerts via the top-right gear icon.';
  }
  if (lower.includes('calendar')) {
    return 'Calendar Panel: Switch between Month, Week, and Day views. Colored dots mark dates with scheduled tasks, and clicking any date highlights it in purple and displays its tasks.';
  }
  if (lower.includes('productivity') || lower.includes('overview') || lower.includes('chart')) {
    return 'Productivity Overview: Displays your live Productivity Score ring, total Focused time, Tasks Done, Avg. per Day, and a 7-day (Mon–Sun) bar chart filterable by This Week, This Month, or All Time.';
  }
  if (lower.includes('project')) {
    return 'Projects Section: Tracks completion progress across your active projects (such as Sankalp Web App, Study & Exams, Personal Goals, Plan 2027). Click any card or View All to manage tasks inside that project.';
  }
  if (lower.includes('quick action')) {
    return 'Quick Actions: Four 1-click shortcuts to Add Task, create a New Project, Open Calendar, or immediately Start Focus on the Pomodoro timer.';
  }
  if (lower.includes('recent activity')) {
    return 'Recent Activity: Real-time log of your completed, starred, newly added tasks, focus sessions, and created projects with relative timestamps.';
  }
  if (lower.includes('notification') || lower.includes('remind')) {
    return 'Task Reminders & Notifications: Click the Bell icon, the Sidebar Reminders toggle, or open Settings to grant notification permission and set your own custom reminder time for uncompleted tasks.';
  }
  if (lower.includes('top') || lower.includes('search') || lower.includes('digest') || lower.includes('theme')) {
    return 'Top Bar: Includes inline task filtering + Global Command Search (Ctrl + K), Light/Dark theme switch, quick-add (+), Notifications bell with Reminders toggle, AI Tutor button, Daily Digest summary, and Profile menu.';
  }

  return [
    'Welcome to SANKALP! Here is what each section represents:',
    '• Left Sidebar: Switch between Dashboard, Inbox, Today, Upcoming, Calendar, Projects, Analytics, Focus, AI Tutor, and Settings.',
    '• Top Bar: Inline Search & Global Search (Ctrl+K), Light/Dark mode, Notifications (with direct Reminders toggle), AI Tutor, and Daily Digest.',
    '• 4 Stat Cards: Live Total, Completed, Pending, and Overdue counts (click to filter My Tasks).',
    '• My Tasks & Calendar: Create, star, prioritize (P1–P4), and schedule tasks across List/Board/Calendar.',
    '• Focus Timer & Productivity Overview: Run Pomodoro sessions and track your score & weekly bars.',
    '• Projects, Quick Actions & Recent Activity: Track project completion, launch shortcuts, and see live logs.',
    '',
    'Tip: Try typing "Add task Revise DSA tomorrow P1" to create a task right away!',
  ].join('\n');
}
