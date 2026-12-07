import React, { useMemo, useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { CalendarViewMode } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';
import { getTodayISO, toISODate } from '../utils/dateUtils';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];

export const CalendarPanel: React.FC = () => {
  const { state, toggleTaskComplete } = useSankalpStore();
  const todayISO = getTodayISO();

  const [selectedDate, setSelectedDate] = useState<string>(todayISO);
  const [viewMonth, setViewMonth] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  });
  const [calMode, setCalMode] = useState<CalendarViewMode>('month');
  const [monthPickerOpen, setMonthPickerOpen] = useState(false);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, typeof state.tasks>();
    state.tasks.forEach((t) => {
      const list = map.get(t.dueDate) || [];
      list.push(t);
      map.set(t.dueDate, list);
    });
    return map;
  }, [state.tasks]);

  const calendarCells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstDayOfWeek = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const prevMonthDays = new Date(year, month, 0).getDate();

    const cells: Array<{
      dateISO: string;
      dayNum: number;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      const d = prevMonthDays - i;
      const dateObj = new Date(year, month - 1, d);
      cells.push({
        dateISO: toISODate(dateObj),
        dayNum: d,
        inCurrentMonth: false,
      });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const dateObj = new Date(year, month, d);
      cells.push({
        dateISO: toISODate(dateObj),
        dayNum: d,
        inCurrentMonth: true,
      });
    }

    const totalNeeded = cells.length <= 35 ? 35 : 42;
    let nextDay = 1;
    while (cells.length < totalNeeded) {
      const dateObj = new Date(year, month + 1, nextDay);
      cells.push({
        dateISO: toISODate(dateObj),
        dayNum: nextDay,
        inCurrentMonth: false,
      });
      nextDay++;
    }

    return cells;
  }, [viewMonth]);

  const shiftMonth = (delta: number) => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  const monthTitle = `${MONTHS[viewMonth.getMonth()]} ${viewMonth.getFullYear()}`;
  const selectedDayTasks = tasksByDate.get(selectedDate) || [];

  const weekDaysForSelected = useMemo(() => {
    const [y, m, d] = selectedDate.split('-').map(Number);
    const base = new Date(y, (m || 1) - 1, d || 1);
    const startOffset = base.getDay();
    return Array.from({ length: 7 }, (_, i) => {
      const cell = new Date(base);
      cell.setDate(base.getDate() - startOffset + i);
      return {
        dateISO: toISODate(cell),
        dayNum: cell.getDate(),
        weekday: WEEKDAYS[i],
      };
    });
  }, [selectedDate]);

  const getDotColor = (priority: string) => {
    if (priority === 'P1') return 'bg-[#F59E0B]';
    if (priority === 'P2') return 'bg-[#22C55E]';
    if (priority === 'P3') return 'bg-[#3B82F6]';
    return 'bg-[#8B5CF6]';
  };

  return (
    <section
      className="flex flex-col justify-between rounded-[20px] bg-white dark:bg-[#191635] p-4 shadow-[0_4px_20px_rgba(27,23,64,0.05)] border border-[#E8EAF7] dark:border-[#2E2957] h-full min-h-[310px]"
      aria-label="Calendar"
    >
      {/* Top Header */}
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
          <div className="flex items-center gap-2">
            <CalendarDays className="w-[18px] h-[18px] text-[#312B63] dark:text-[#A78BFA]" />
            <h2 className="text-[1rem] font-bold text-[#1B1740] dark:text-white tracking-tight">
              Calendar
            </h2>
          </div>

          {/* Month Navigation + Selector */}
          <div className="relative flex items-center gap-1">
            <button
              type="button"
              onClick={() => shiftMonth(-1)}
              aria-label="Previous month"
              className="p-1.5 rounded-md text-[#5B577D] hover:bg-[#F3F4FB] dark:text-[#BDB7E0] dark:hover:bg-white/10 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setMonthPickerOpen((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F5F6FC] dark:bg-[#231E48] text-[0.8125rem] font-semibold text-[#1B1740] dark:text-white cursor-pointer"
            >
              <span>{monthTitle}</span>
              <ChevronDown className="w-3.5 h-3.5 opacity-70" />
            </button>
            <button
              type="button"
              onClick={() => shiftMonth(1)}
              aria-label="Next month"
              className="p-1.5 rounded-md text-[#5B577D] hover:bg-[#F3F4FB] dark:text-[#BDB7E0] dark:hover:bg-white/10 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            {monthPickerOpen && (
              <div className="absolute top-full left-0 mt-1 w-48 rounded-xl bg-white dark:bg-[#1E1A40] border border-[#E6E8F6] dark:border-[#342E66] shadow-xl p-2 z-30 grid grid-cols-3 gap-1">
                {MONTHS.map((mName, idx) => (
                  <button
                    key={mName}
                    type="button"
                    onClick={() => {
                      setViewMonth(new Date(viewMonth.getFullYear(), idx, 1));
                      setMonthPickerOpen(false);
                    }}
                    className={`py-1 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      idx === viewMonth.getMonth()
                        ? 'bg-[#6D4AFF] text-white'
                        : 'hover:bg-[#F3F4FB] dark:hover:bg-white/10 text-[#1B1740] dark:text-white'
                    }`}
                  >
                    {mName}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Month / Week / Day Tabs */}
          <div className="flex items-center bg-[#F4F5FC] dark:bg-[#231E48] p-0.5 rounded-full text-[0.75rem] font-medium">
            {(['month', 'week', 'day'] as CalendarViewMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setCalMode(mode)}
                className={`px-2.5 py-0.5 rounded-full capitalize transition-all cursor-pointer ${
                  calMode === mode
                    ? 'bg-[#6D4AFF] text-white font-semibold shadow-xs'
                    : 'text-[#5B577D] dark:text-[#BDB7E0] hover:text-[#1B1740]'
                }`}
              >
                {mode}
              </button>
            ))}
          </div>
        </div>

        {/* Month Grid */}
        {calMode === 'month' && (
          <div className="mt-1">
            <div className="grid grid-cols-7 text-center mb-2">
              {WEEKDAYS.map((wd) => (
                <div
                  key={wd}
                  className="text-[0.8125rem] font-semibold text-[#64748B] dark:text-[#9A95C0]"
                >
                  {wd}
                </div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-y-1 text-center">
              {calendarCells.map((cell) => {
                const isSelected = cell.dateISO === selectedDate;
                const isToday = cell.dateISO === todayISO;
                const dayTasks = tasksByDate.get(cell.dateISO) || [];

                return (
                  <button
                    key={cell.dateISO}
                    type="button"
                    onClick={() => setSelectedDate(cell.dateISO)}
                    className="relative flex flex-col items-center justify-center h-[34px] rounded-xl transition-all cursor-pointer group"
                  >
                    <span
                      className={`w-[30px] h-[30px] rounded-full flex items-center justify-center text-[0.84rem] tabular-nums transition-all ${
                        isSelected
                          ? 'bg-gradient-to-br from-[#7C5CFC] to-[#5B3DF5] text-white font-bold shadow-[0_4px_12px_rgba(109,74,255,0.45)]'
                          : isToday
                          ? 'bg-[#EDE9FE] dark:bg-[#312A63] text-[#6D4AFF] dark:text-[#C4B5FD] font-bold'
                          : cell.inCurrentMonth
                          ? 'text-[#1E1B4B] dark:text-[#ECEAFF] font-semibold group-hover:bg-[#F3F4FC] dark:group-hover:bg-white/10'
                          : 'text-[#B5B9C9] dark:text-[#55507A] font-medium'
                      }`}
                    >
                      {cell.dayNum}
                    </span>

                    {/* Colored event dots */}
                    {dayTasks.length > 0 && (
                      <span className="flex items-center gap-0.5 mt-0.5 h-1">
                        {dayTasks.slice(0, 3).map((t) => (
                          <span
                            key={t.id}
                            className={`w-1 h-1 rounded-full ${getDotColor(t.priority)}`}
                          />
                        ))}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Week Mode */}
        {calMode === 'week' && (
          <div className="mt-2 space-y-1.5 max-h-[210px] overflow-y-auto">
            {weekDaysForSelected.map((wd) => {
              const items = tasksByDate.get(wd.dateISO) || [];
              const isSelected = wd.dateISO === selectedDate;
              return (
                <button
                  key={wd.dateISO}
                  type="button"
                  onClick={() => setSelectedDate(wd.dateISO)}
                  className={`w-full flex items-center justify-between px-2.5 py-1.5 rounded-xl text-left text-xs transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#EDE9FE] dark:bg-[#2F2764] text-[#4C1D95] dark:text-white'
                      : 'bg-[#F7F8FD] dark:bg-[#221D45] text-[#1B1740] dark:text-[#E5E2FA]'
                  }`}
                >
                  <span className="font-semibold">
                    {wd.weekday} {wd.dayNum}
                  </span>
                  <span className="text-[11px] text-[#6E6991] dark:text-[#A8A3CE]">
                    {items.length > 0 ? `${items.length} task${items.length > 1 ? 's' : ''}` : 'No tasks'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Day Mode */}
        {calMode === 'day' && (
          <div className="mt-2 space-y-2 max-h-[210px] overflow-y-auto">
            <div className="text-[11.5px] font-bold text-[#6D4AFF]">{selectedDate}</div>
            {selectedDayTasks.length === 0 ? (
              <div className="py-8 text-center text-xs text-[#8A86AA]">
                No tasks scheduled for {selectedDate}.
              </div>
            ) : (
              selectedDayTasks.map((t) => (
                <div
                  key={t.id}
                  onClick={() => toggleTaskComplete(t.id)}
                  className="flex items-center justify-between px-3 py-2 rounded-xl bg-[#F7F8FD] dark:bg-[#221D45] text-xs cursor-pointer"
                >
                  <span className={t.completed ? 'line-through text-[#94A3B8]' : 'font-medium'}>
                    {t.title}
                  </span>
                  <span className="text-[10.5px] font-bold text-[#6D4AFF]">{t.priority}</span>
                </div>
              ))
            )}
          </div>
        )}
      </div>

      {/* Subtle footer indicator for selected date */}
      {calMode === 'month' && (
        <div className="mt-2 pt-2 border-t border-[#F1F2FA] dark:border-[#2A2550] flex items-center justify-between text-[0.78rem] text-[#5B577D] dark:text-[#B8B3DC]">
          <span className="truncate">
            <strong className="text-[#6D4AFF]">{selectedDate}:</strong>{' '}
            {selectedDayTasks.length > 0
              ? `${selectedDayTasks[0].title}${selectedDayTasks.length > 1 ? ` +${selectedDayTasks.length - 1} more` : ''}`
              : 'No tasks scheduled'}
          </span>
        </div>
      )}
    </section>
  );
};
