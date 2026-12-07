import React, { useEffect, useRef, useState } from 'react';
import { Coffee, Leaf, Pause, Play, RotateCcw, Settings, Target, X } from 'lucide-react';
import { TimerMode } from '../types/sankalp';
import { useSankalpStore } from '../store/useSankalpStore';

interface FocusTimerPanelProps {
  externalTriggerStart?: number;
}

export const FocusTimerPanel: React.FC<FocusTimerPanelProps> = ({ externalTriggerStart }) => {
  const { state, addFocusSession, updateTimerSettings } = useSankalpStore();
  const { timerSettings } = state;

  const [mode, setMode] = useState<TimerMode>('pomodoro');
  const [isRunning, setIsRunning] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  const getDurationSeconds = (m: TimerMode, settings = timerSettings) => {
    if (m === 'pomodoro') return settings.pomodoroMinutes * 60;
    if (m === 'shortBreak') return settings.shortBreakMinutes * 60;
    return settings.longBreakMinutes * 60;
  };

  const [secondsLeft, setSecondsLeft] = useState(() => getDurationSeconds('pomodoro'));
  const [sessionTotalSeconds, setSessionTotalSeconds] = useState(() => getDurationSeconds('pomodoro'));

  // Settings modal editable drafts (allows clearing & typing freely before clamping on blur/save)
  const [pomoDraft, setPomoDraft] = useState(String(timerSettings.pomodoroMinutes));
  const [shortDraft, setShortDraft] = useState(String(timerSettings.shortBreakMinutes));
  const [longDraft, setLongDraft] = useState(String(timerSettings.longBreakMinutes));

  const endTimeRef = useRef<number | null>(null);
  const hasCompletedCycleRef = useRef(false);
  const prevDurationRef = useRef(getDurationSeconds('pomodoro'));

  const prevTriggerRef = useRef(externalTriggerStart || 0);
  useEffect(() => {
    if (externalTriggerStart && externalTriggerStart !== prevTriggerRef.current) {
      prevTriggerRef.current = externalTriggerStart;
      const dur = getDurationSeconds('pomodoro');
      prevDurationRef.current = dur;
      hasCompletedCycleRef.current = false;
      endTimeRef.current = Date.now() + dur * 1000;
      setMode('pomodoro');
      setSessionTotalSeconds(dur);
      setSecondsLeft(dur);
      setIsRunning(true);
    }
  }, [externalTriggerStart, timerSettings]);

  // Sync remaining time when settings change ONLY if user hasn't paused mid-session
  useEffect(() => {
    const dur = getDurationSeconds(mode);
    const wasAtFullDuration = secondsLeft === prevDurationRef.current;
    prevDurationRef.current = dur;
    if (!isRunning && wasAtFullDuration) {
      setSessionTotalSeconds(dur);
      setSecondsLeft(dur);
    }
  }, [
    timerSettings.pomodoroMinutes,
    timerSettings.shortBreakMinutes,
    timerSettings.longBreakMinutes,
    mode,
    isRunning,
  ]);

  const openSettingsModal = () => {
    setPomoDraft(String(timerSettings.pomodoroMinutes));
    setShortDraft(String(timerSettings.shortBreakMinutes));
    setLongDraft(String(timerSettings.longBreakMinutes));
    setSettingsOpen(true);
  };

  const commitDraftNumber = (
    draft: string,
    min: number,
    max: number,
    fallback: number,
    key: 'pomodoroMinutes' | 'shortBreakMinutes' | 'longBreakMinutes',
    setDraft: (v: string) => void
  ) => {
    const parsed = Number(draft);
    const clamped = Number.isFinite(parsed) && draft.trim() !== ''
      ? Math.min(max, Math.max(min, Math.round(parsed)))
      : fallback;
    setDraft(String(clamped));
    updateTimerSettings({ [key]: clamped });
  };

  const playCompletionChime = () => {
    if (!timerSettings.soundEnabled) return;
    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      const ctx = new AudioCtx();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(587.33, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(880, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.6);
      window.setTimeout(() => {
        void ctx.close().catch(() => undefined);
      }, 900);
    } catch {
      // Ignore Web Audio errors if blocked by autoplay policy
    }
  };

  // Wall-clock accurate countdown (resistant to tab sleep & StrictMode double-invocations)
  useEffect(() => {
    if (!isRunning) {
      endTimeRef.current = null;
      return;
    }

    hasCompletedCycleRef.current = false;
    if (!endTimeRef.current) {
      endTimeRef.current = Date.now() + secondsLeft * 1000;
    }

    const tick = () => {
      if (!endTimeRef.current) return;
      const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining <= 0 && !hasCompletedCycleRef.current) {
        hasCompletedCycleRef.current = true;
        endTimeRef.current = null;
        const minutes = Math.max(1, Math.round(sessionTotalSeconds / 60));
        addFocusSession(mode, minutes);
        playCompletionChime();

        if (timerSettings.autoStartNext) {
          const nextMode: TimerMode = mode === 'pomodoro' ? 'shortBreak' : 'pomodoro';
          const nextDur = getDurationSeconds(nextMode);
          prevDurationRef.current = nextDur;
          hasCompletedCycleRef.current = false;
          endTimeRef.current = Date.now() + nextDur * 1000;
          setMode(nextMode);
          setSessionTotalSeconds(nextDur);
          setSecondsLeft(nextDur);
        } else {
          setIsRunning(false);
          const resetDur = getDurationSeconds(mode);
          prevDurationRef.current = resetDur;
          setSessionTotalSeconds(resetDur);
          setSecondsLeft(resetDur);
        }
      }
    };

    const interval = window.setInterval(tick, 250);
    return () => window.clearInterval(interval);
  }, [isRunning, mode, sessionTotalSeconds, timerSettings.autoStartNext, timerSettings]);

  const handleToggleRun = () => {
    if (isRunning) {
      if (endTimeRef.current) {
        const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
        setSecondsLeft(remaining);
      }
      endTimeRef.current = null;
      setIsRunning(false);
    } else {
      hasCompletedCycleRef.current = false;
      endTimeRef.current = Date.now() + secondsLeft * 1000;
      setIsRunning(true);
    }
  };

  const handleModeSwitch = (nextMode: TimerMode) => {
    const dur = getDurationSeconds(nextMode);
    endTimeRef.current = null;
    prevDurationRef.current = dur;
    setIsRunning(false);
    setMode(nextMode);
    setSessionTotalSeconds(dur);
    setSecondsLeft(dur);
  };

  const handleReset = () => {
    const dur = getDurationSeconds(mode);
    endTimeRef.current = null;
    prevDurationRef.current = dur;
    setIsRunning(false);
    setSessionTotalSeconds(dur);
    setSecondsLeft(dur);
  };

  const adjustMinutes = (deltaSeconds: number) => {
    if (isRunning) return;
    const next = Math.min(90 * 60, Math.max(60, secondsLeft + deltaSeconds));
    const wasAtStart = secondsLeft === sessionTotalSeconds;
    setSecondsLeft(next);
    if (wasAtStart || next > sessionTotalSeconds) {
      setSessionTotalSeconds(next);
      prevDurationRef.current = next;
    }
  };

  const mins = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const secs = String(secondsLeft % 60).padStart(2, '0');
  const progressRatio =
    sessionTotalSeconds > 0
      ? Math.min(1, Math.max(0, (sessionTotalSeconds - secondsLeft) / sessionTotalSeconds))
      : 0;
  // Show a subtle arc at rest and real progress once started
  const displayProgress = secondsLeft === sessionTotalSeconds && !isRunning ? 0.26 : progressRatio;

  const radius = 48;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - displayProgress);

  const modeLabel =
    mode === 'pomodoro' ? 'Focus Time' : mode === 'shortBreak' ? 'Short Break' : 'Long Break';

  return (
    <section
      className="relative rounded-[20px] p-4 text-white overflow-hidden flex flex-col justify-between h-full min-h-[250px] shadow-[0_10px_28px_rgba(33,21,82,0.28)]"
      style={{
        background: 'linear-gradient(155deg, #2E1D70 0%, #211554 55%, #160E3A 100%)',
      }}
      aria-label="Focus Timer"
    >
      {/* Subtle botanical leaf silhouettes */}
      <svg
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -bottom-2 -left-3 w-24 h-24 text-[#5B45B8]/25"
        aria-hidden="true"
      >
        <path d="M20,110 C25,75 50,45 90,30 C75,65 55,95 20,110 Z" fill="currentColor" />
        <path d="M5,85 C20,60 40,48 65,45 C48,68 30,85 5,85 Z" fill="currentColor" opacity="0.7" />
      </svg>
      <svg
        viewBox="0 0 120 120"
        className="pointer-events-none absolute -bottom-2 -right-3 w-24 h-24 text-[#5B45B8]/25 scale-x-[-1]"
        aria-hidden="true"
      >
        <path d="M20,110 C25,75 50,45 90,30 C75,65 55,95 20,110 Z" fill="currentColor" />
        <path d="M5,85 C20,60 40,48 65,45 C48,68 30,85 5,85 Z" fill="currentColor" opacity="0.7" />
      </svg>

      {/* Top Header */}
      <div className="relative z-10 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[#EC4899] to-[#8B5CF6] flex items-center justify-center shadow-sm">
            <Target className="w-3.5 h-3.5 text-white" />
          </div>
          <h2 className="text-[1rem] font-bold tracking-tight text-white">Focus Timer</h2>
        </div>

        <div className="flex items-center gap-1">
          {(isRunning || secondsLeft !== sessionTotalSeconds) && (
            <button
              type="button"
              onClick={handleReset}
              title="Reset Timer"
              className="p-1.5 rounded-lg text-white/70 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          )}
          <button
            type="button"
            onClick={openSettingsModal}
            title="Timer Settings"
            className="p-1.5 rounded-lg text-white/75 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Center Circular Ring */}
      <div className="relative z-10 flex flex-col items-center my-2">
        <div className="relative w-[130px] h-[130px] flex items-center justify-center">
          <svg className="w-full h-full -rotate-90" viewBox="0 0 112 112">
            <defs>
              <linearGradient id="focusRingGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#9D7CFF" />
                <stop offset="50%" stopColor="#7C5CFC" />
                <stop offset="100%" stopColor="#60A5FA" />
              </linearGradient>
            </defs>
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="rgba(18, 12, 46, 0.45)"
              stroke="#3D2E7E"
              strokeWidth="7"
            />
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="url(#focusRingGrad)"
              strokeWidth="7"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeDashoffset}
              className="transition-all duration-500"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-[1.75rem] font-extrabold tracking-tight tabular-nums leading-none">
              {mins}:{secs}
            </span>
            <span className="text-[0.8125rem] font-medium text-[#C3BDE8] mt-1">{modeLabel}</span>
          </div>
        </div>

        {/* Quick -1m / Start / +1m Controls */}
        <div className="mt-3 flex items-center gap-2">
          {!isRunning && (
            <button
              type="button"
              onClick={() => adjustMinutes(-60)}
              title="Decrease 1 minute"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
            >
              -1
            </button>
          )}
          <button
            type="button"
            onClick={handleToggleRun}
            className="h-[38px] px-6 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] hover:from-[#7A59FF] hover:to-[#966BFF] text-white text-[0.875rem] font-semibold shadow-[0_6px_18px_rgba(109,74,255,0.48)] flex items-center justify-center gap-1.5 transition-all cursor-pointer active:scale-[0.98]"
          >
            {isRunning ? (
              <>
                <Pause className="w-4 h-4 fill-current" />
                <span>Pause Focus</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 fill-current" />
                <span>Start Focus</span>
              </>
            )}
          </button>
          {!isRunning && (
            <button
              type="button"
              onClick={() => adjustMinutes(60)}
              title="Increase 1 minute"
              className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 text-xs font-bold cursor-pointer"
            >
              +1
            </button>
          )}
        </div>
      </div>

      {/* Bottom Mode Switcher */}
      <div className="relative z-10 grid grid-cols-3 gap-1.5 pt-1">
        <button
          type="button"
          onClick={() => handleModeSwitch('pomodoro')}
          className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-full text-[0.75rem] font-medium transition-all cursor-pointer whitespace-nowrap ${
            mode === 'pomodoro'
              ? 'bg-white/16 text-white border border-white/20 shadow-xs'
              : 'text-[#BDB7E0] hover:text-white hover:bg-white/8'
          }`}
        >
          <span aria-hidden="true">🍅</span>
          <span>Pomodoro</span>
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch('shortBreak')}
          className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-full text-[0.75rem] font-medium transition-all cursor-pointer whitespace-nowrap ${
            mode === 'shortBreak'
              ? 'bg-white/16 text-white border border-white/20 shadow-xs'
              : 'text-[#BDB7E0] hover:text-white hover:bg-white/8'
          }`}
        >
          <Coffee className="w-3.5 h-3.5 text-amber-300 shrink-0" />
          <span>Short Break</span>
        </button>
        <button
          type="button"
          onClick={() => handleModeSwitch('longBreak')}
          className={`flex items-center justify-center gap-1 py-2 px-1.5 rounded-full text-[0.75rem] font-medium transition-all cursor-pointer whitespace-nowrap ${
            mode === 'longBreak'
              ? 'bg-white/16 text-white border border-white/20 shadow-xs'
              : 'text-[#BDB7E0] hover:text-white hover:bg-white/8'
          }`}
        >
          <Leaf className="w-3 h-3 text-emerald-300 shrink-0" />
          <span>Long Break</span>
        </button>
      </div>

      {/* Timer Settings Modal Overlay */}
      {settingsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="w-full max-w-sm rounded-2xl bg-white dark:bg-[#191635] text-[#1B1740] dark:text-white p-5 shadow-2xl border border-[#E6E8F6] dark:border-[#322C62]">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-sm font-bold">Focus Timer Settings</h3>
              <button
                type="button"
                onClick={() => setSettingsOpen(false)}
                className="p-1 rounded-lg hover:bg-[#F3F4FB] dark:hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="space-y-3 text-xs">
              <label className="flex items-center justify-between gap-3">
                <span className="font-medium">Pomodoro (5–90 min)</span>
                <input
                  type="number"
                  min={5}
                  max={90}
                  value={pomoDraft}
                  onChange={(e) => setPomoDraft(e.target.value)}
                  onBlur={() =>
                    commitDraftNumber(
                      pomoDraft,
                      5,
                      90,
                      timerSettings.pomodoroMinutes,
                      'pomodoroMinutes',
                      setPomoDraft
                    )
                  }
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-right font-semibold"
                />
              </label>
              <label className="flex items-center justify-between gap-3">
                <span className="font-medium">Short Break (1–30 min)</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={shortDraft}
                  onChange={(e) => setShortDraft(e.target.value)}
                  onBlur={() =>
                    commitDraftNumber(
                      shortDraft,
                      1,
                      30,
                      timerSettings.shortBreakMinutes,
                      'shortBreakMinutes',
                      setShortDraft
                    )
                  }
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-right font-semibold"
                />
              </label>
              <label className="flex items-center justify-between gap-3">
                <span className="font-medium">Long Break (5–60 min)</span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={longDraft}
                  onChange={(e) => setLongDraft(e.target.value)}
                  onBlur={() =>
                    commitDraftNumber(
                      longDraft,
                      5,
                      60,
                      timerSettings.longBreakMinutes,
                      'longBreakMinutes',
                      setLongDraft
                    )
                  }
                  className="w-20 px-2.5 py-1.5 rounded-lg border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-right font-semibold"
                />
              </label>
              <label className="flex items-center justify-between pt-1 cursor-pointer">
                <span className="font-medium">Completion sound chime</span>
                <input
                  type="checkbox"
                  checked={timerSettings.soundEnabled}
                  onChange={(e) => updateTimerSettings({ soundEnabled: e.target.checked })}
                  className="accent-[#6D4AFF] w-4 h-4"
                />
              </label>
              <label className="flex items-center justify-between cursor-pointer">
                <span className="font-medium">Auto-start next session</span>
                <input
                  type="checkbox"
                  checked={timerSettings.autoStartNext}
                  onChange={(e) => updateTimerSettings({ autoStartNext: e.target.checked })}
                  className="accent-[#6D4AFF] w-4 h-4"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end">
              <button
                type="button"
                onClick={() => {
                  commitDraftNumber(
                    pomoDraft,
                    5,
                    90,
                    timerSettings.pomodoroMinutes,
                    'pomodoroMinutes',
                    setPomoDraft
                  );
                  commitDraftNumber(
                    shortDraft,
                    1,
                    30,
                    timerSettings.shortBreakMinutes,
                    'shortBreakMinutes',
                    setShortDraft
                  );
                  commitDraftNumber(
                    longDraft,
                    5,
                    60,
                    timerSettings.longBreakMinutes,
                    'longBreakMinutes',
                    setLongDraft
                  );
                  setSettingsOpen(false);
                }}
                className="px-4 py-1.5 rounded-full bg-[#6D4AFF] text-white text-xs font-semibold cursor-pointer"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
