export function toISODate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDays(base: Date, days: number): Date {
  const d = new Date(base);
  d.setDate(d.getDate() + days);
  return d;
}

export function getTodayISO(): string {
  return toISODate(new Date());
}

export function formatDueDateLabel(isoDate: string): string {
  const today = new Date();
  const todayStr = toISODate(today);
  const tomorrowStr = toISODate(addDays(today, 1));
  const yesterdayStr = toISODate(addDays(today, -1));

  if (isoDate === todayStr) return 'Today';
  if (isoDate === tomorrowStr) return 'Tomorrow';
  if (isoDate === yesterdayStr) return 'Yesterday';

  const [y, m, d] = isoDate.split('-').map(Number);
  const parsed = new Date(y, (m || 1) - 1, d || 1);
  return parsed.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isOverdueDate(isoDate: string, completed: boolean): boolean {
  if (completed) return false;
  return isoDate < getTodayISO();
}

export function formatRelativeTime(isoTimestamp: string): string {
  const diffMs = Date.now() - new Date(isoTimestamp).getTime();
  const diffMin = Math.max(0, Math.floor(diffMs / 60000));
  if (diffMin < 1) return 'just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  return `${diffDays}d ago`;
}

export function getGreeting(date = new Date()): string {
  const hour = date.getHours();
  if (hour < 12) return 'Good Morning';
  if (hour < 17) return 'Good Afternoon';
  return 'Good Evening';
}

export function formatWelcomeDate(date = new Date()): string {
  const shortPart = date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const fullWeekday = date.toLocaleDateString('en-US', { weekday: 'long' });
  return `${shortPart} • ${fullWeekday}`;
}

export function getWeekdayMonIndex(date: Date): number {
  // Returns 0 for Mon .. 6 for Sun
  return (date.getDay() + 6) % 7;
}
