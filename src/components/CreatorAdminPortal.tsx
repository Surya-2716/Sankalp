import React, { useEffect, useMemo, useState } from 'react';
import { BarChart3, ExternalLink, Globe, Lock, ShieldCheck, Users, X } from 'lucide-react';
import { useSankalpStore } from '../store/useSankalpStore';
import {
  generateSalt,
  hashPassword,
  readLockoutState,
  sanitizeApiBaseUrl,
  sha256Hex,
  verifyPasswordHash,
  writeLockoutState,
} from '../utils/security';
import { addDays, formatRelativeTime, toISODate } from '../utils/dateUtils';

const CREATOR_HASH_KEY = 'sankalp_creator_admin_hash';
const CREATOR_SALT_KEY = 'sankalp_creator_admin_salt';
const CREATOR_LOCKOUT_KEY = 'sankalp_creator_lockout_v1';

interface CreatorAdminPortalProps {
  open: boolean;
  onClose: () => void;
}

interface RemoteAdminStats {
  totalVisitors?: number;
  activeUsersToday?: number;
  registeredUsers?: number;
  webUsers?: number;
  appUsers?: number;
}

/**
 * Hidden Creator/Owner-Only Visitors, Users & Analytics Portal.
 * Never rendered in normal navigation; opens only via Ctrl+Shift+A or ?creator=admin after app unlock.
 */
export const CreatorAdminPortal: React.FC<CreatorAdminPortalProps> = ({ open, onClose }) => {
  const { state, isStandalone } = useSankalpStore();
  const envHash = (import.meta.env.VITE_CREATOR_ADMIN_HASH || '').trim().toLowerCase();
  const remoteEndpoint = useMemo(
    () => sanitizeApiBaseUrl(import.meta.env.VITE_ADMIN_TELEMETRY_ENDPOINT || ''),
    []
  );

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' ||
      window.location.hostname === '127.0.0.1' ||
      window.location.hostname.startsWith('192.168.') ||
      window.location.hostname.startsWith('10.'));

  const [storedHash, setStoredHash] = useState<string>(() => {
    if (envHash) return envHash;
    try {
      return localStorage.getItem(CREATOR_HASH_KEY) || '';
    } catch {
      return '';
    }
  });
  const [storedSalt, setStoredSalt] = useState<string>(() => {
    try {
      return localStorage.getItem(CREATOR_SALT_KEY) || '';
    } catch {
      return '';
    }
  });

  const [unlocked, setUnlocked] = useState(false);
  const [passInput, setPassInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [remoteStats, setRemoteStats] = useState<RemoteAdminStats | null>(null);
  const [lockout, setLockout] = useState(() => readLockoutState(CREATOR_LOCKOUT_KEY));
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  // Always re-lock and clear input when portal closes (including via Escape)
  useEffect(() => {
    if (!open) {
      setUnlocked(false);
      setPassInput('');
      setError(null);
    }
  }, [open]);

  // Persistent cooldown countdown
  useEffect(() => {
    if (!lockout.cooldownUntil) {
      setSecondsRemaining(0);
      return;
    }
    const tick = () => {
      const rem = Math.max(0, Math.ceil((lockout.cooldownUntil - Date.now()) / 1000));
      setSecondsRemaining(rem);
      if (rem === 0) {
        const cleared = { failedAttempts: 0, cooldownUntil: 0 };
        setLockout(cleared);
        writeLockoutState(CREATOR_LOCKOUT_KEY, cleared);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockout.cooldownUntil]);

  useEffect(() => {
    if (!unlocked || !remoteEndpoint) return;
    const controller = new AbortController();
    fetch(remoteEndpoint, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d && typeof d === 'object') setRemoteStats(d as RemoteAdminStats);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [unlocked, remoteEndpoint]);

  const last7Days = useMemo(() => {
    const today = new Date();
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDays(today, -(6 - i));
      const iso = toISODate(d);
      return {
        iso,
        label: d.toLocaleDateString('en-US', { weekday: 'short' }),
        count: state.telemetry.dailyVisits?.[iso] || 0,
      };
    });
  }, [state.telemetry.dailyVisits]);

  if (!open) return null;

  const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
  const isFirstCreatorSetup = !storedHash;
  const blockUnconfiguredProdSetup = import.meta.env.PROD && !envHash && (!isLocalHost || isStandalone);
  const maxDayVisits = Math.max(1, ...last7Days.map((d) => d.count));
  const todayIso = toISODate(new Date());
  const todayVisits = state.telemetry.dailyVisits?.[todayIso] || 0;
  const webVisits =
    state.telemetry.webVisits ??
    (state.telemetry.recentVisits || []).filter((v) => v.platform === 'Web').length;
  const appVisits =
    state.telemetry.appVisits ??
    (state.telemetry.recentVisits || []).filter((v) => v.platform === 'App').length;

  const recordCreatorFailure = () => {
    const nextAttempts = lockout.failedAttempts + 1;
    if (nextAttempts >= 5) {
      const next = { failedAttempts: nextAttempts, cooldownUntil: Date.now() + 30_000 };
      setLockout(next);
      writeLockoutState(CREATOR_LOCKOUT_KEY, next);
      setError('Too many failed passcode attempts. Locked for 30 seconds.');
    } else {
      const next = { failedAttempts: nextAttempts, cooldownUntil: 0 };
      setLockout(next);
      writeLockoutState(CREATOR_LOCKOUT_KEY, next);
      setError(`Invalid creator passcode (${5 - nextAttempts} attempt${5 - nextAttempts === 1 ? '' : 's'} left).`);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secondsRemaining > 0 || blockUnconfiguredProdSetup) return;
    setError(null);
    if (passInput.length < 8) {
      setError('Creator passcode must be at least 8 characters.');
      return;
    }

    if (isFirstCreatorSetup) {
      const salt = generateSalt();
      const saltedHash = await hashPassword(passInput, salt);
      try {
        localStorage.setItem(CREATOR_SALT_KEY, salt);
        localStorage.setItem(CREATOR_HASH_KEY, saltedHash);
      } catch {
        // ignore
      }
      setStoredSalt(salt);
      setStoredHash(saltedHash);
      setUnlocked(true);
      setPassInput('');
      return;
    }

    let valid = false;
    if (storedSalt && storedHash.startsWith('v2:')) {
      valid = await verifyPasswordHash(passInput, storedSalt, storedHash);
    } else {
      const legacyDomainHash = (await sha256Hex(`sankalp:creator:${passInput}`)).toLowerCase();
      const legacyRawHash = (await sha256Hex(passInput)).toLowerCase();
      valid = legacyDomainHash === storedHash || legacyRawHash === storedHash;
    }

    if (!valid) {
      recordCreatorFailure();
      setPassInput('');
      return;
    }

    const cleared = { failedAttempts: 0, cooldownUntil: 0 };
    setLockout(cleared);
    writeLockoutState(CREATOR_LOCKOUT_KEY, cleared);
    setUnlocked(true);
    setPassInput('');
  };

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="w-full max-w-2xl rounded-2xl bg-[#171431] text-white border border-[#3B3373] p-6 shadow-2xl">
        <div className="flex items-center justify-between pb-3 border-b border-white/10">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-[#A78BFA]" />
            <h2 className="text-base font-bold">
              SANKALP Creator &amp; Admin Console (Owner Only)
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              setUnlocked(false);
              setPassInput('');
              onClose();
            }}
            className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {blockUnconfiguredProdSetup ? (
          <div className="mt-4 space-y-2 text-xs text-[#C5C1E3]">
            <p className="text-amber-300 font-semibold">
              Public production builds require <code>VITE_CREATOR_ADMIN_HASH</code> to be set at build time.
            </p>
            <p>
              Set <code>VITE_CREATOR_ADMIN_HASH</code> in your <code>.env</code> file before publishing so public users cannot initialize a local creator passcode.
            </p>
          </div>
        ) : !unlocked ? (
          <form onSubmit={handleSubmit} className="mt-4 space-y-3 text-sm">
            <div className="flex items-center gap-1.5 font-semibold text-[#C5C1E3]">
              <Lock className="w-4 h-4 text-[#A78BFA]" />
              <span>
                {isFirstCreatorSetup
                  ? 'Set Your Private Creator Passcode (min 8 chars)'
                  : 'Enter Creator Admin Passcode'}
              </span>
            </div>
            <input
              autoFocus
              type="password"
              value={passInput}
              onChange={(e) => setPassInput(e.target.value)}
              placeholder="Creator passcode (min 8 chars)"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#231E48] border border-[#3E3578] text-white focus:outline-none focus:ring-2 focus:ring-[#6D4AFF]"
            />
            {error && <p className="text-xs text-rose-400 font-semibold">{error}</p>}
            <button
              type="submit"
              disabled={secondsRemaining > 0}
              className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] font-semibold disabled:opacity-50 cursor-pointer"
            >
              {secondsRemaining > 0
                ? `Locked (${secondsRemaining}s)`
                : isFirstCreatorSetup
                ? 'Save Creator Passcode & Open'
                : 'Unlock Creator Console'}
            </button>
          </form>
        ) : (
          <div className="mt-4 space-y-4 text-xs max-h-[75vh] overflow-y-auto pr-1">
            {/* Visitors & Active Users Overview (Admin Only) */}
            <div className="rounded-xl bg-[#201B44] p-4 border border-white/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-sm flex items-center gap-1.5 text-white">
                  <Users className="w-4 h-4 text-[#A78BFA]" />
                  <span>Visitors &amp; Active Users</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-[#6D4AFF]/25 text-[#C4B5FD] text-[11px] font-semibold">
                  {remoteStats ? 'Global Backend Synced' : 'Device + Global Dashboards'}
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-xl bg-[#171431] p-3 border border-white/5">
                  <div className="text-xl font-extrabold text-[#A78BFA]">
                    {remoteStats?.totalVisitors ?? state.telemetry.uniqueVisitors ?? 0}
                  </div>
                  <div className="text-[#C5C1E3]">Unique Visitors</div>
                </div>
                <div className="rounded-xl bg-[#171431] p-3 border border-white/5">
                  <div className="text-xl font-extrabold text-emerald-400">
                    {remoteStats?.activeUsersToday ?? todayVisits}
                  </div>
                  <div className="text-[#C5C1E3]">Visits Today</div>
                </div>
                <div className="rounded-xl bg-[#171431] p-3 border border-white/5">
                  <div className="text-xl font-extrabold text-sky-400">
                    {remoteStats?.webUsers ?? webVisits} / {remoteStats?.appUsers ?? appVisits}
                  </div>
                  <div className="text-[#C5C1E3]">Web / App Visits</div>
                </div>
                <div className="rounded-xl bg-[#171431] p-3 border border-white/5">
                  <div className="text-xl font-extrabold text-amber-400">
                    {remoteStats?.registeredUsers ?? (state.authAccount ? 1 : 0)}
                  </div>
                  <div className="text-[#C5C1E3]">Registered Users</div>
                </div>
              </div>

              {/* 7-Day Visitor Trend */}
              <div>
                <div className="text-[11px] font-semibold text-[#B8B3DC] mb-2">
                  7-Day Visitor Sessions
                </div>
                <div className="h-16 flex items-end gap-2">
                  {last7Days.map((day) => {
                    const pct = day.count === 0 ? 10 : Math.max(20, Math.round((day.count / maxDayVisits) * 100));
                    return (
                      <div key={day.iso} className="flex-1 flex flex-col items-center gap-1 h-full justify-end">
                        <span className="text-[10px] font-bold text-[#C4B5FD]">{day.count}</span>
                        <div
                          className="w-full max-w-[24px] rounded-t-md bg-gradient-to-t from-[#6D4AFF] to-[#A78BFA]"
                          style={{ height: `${pct}%` }}
                        />
                        <span className="text-[10px] text-[#9D98C5]">{day.label}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Recent Visitor Sessions */}
              <div>
                <div className="text-[11px] font-semibold text-[#B8B3DC] mb-1.5 flex items-center gap-1">
                  <Globe className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>Recent Visitor Log (Anonymous IDs)</span>
                </div>
                <div className="max-h-28 overflow-y-auto space-y-1">
                  {(state.telemetry.recentVisits || []).length === 0 ? (
                    <div className="text-[#9D98C5] py-1">No sessions logged yet.</div>
                  ) : (
                    (state.telemetry.recentVisits || []).slice(0, 8).map((v, i) => (
                      <div
                        key={`${v.id}-${i}`}
                        className="flex items-center justify-between px-2.5 py-1.5 rounded-lg bg-[#171431] text-[11px]"
                      >
                        <span className="font-mono text-[#C4B5FD]">{v.id}</span>
                        <span className="px-2 py-0.5 rounded-full bg-white/10 font-semibold">
                          {v.platform} • {v.screen}
                        </span>
                        <span className="text-[#9D98C5]">{formatRelativeTime(v.visitedAt)}</span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>

            {/* Product Usage Metrics */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-xl bg-[#231E48] p-3">
                <div className="text-lg font-extrabold text-[#A78BFA]">
                  {state.telemetry.totalAppOpens}
                </div>
                <div className="text-[#C5C1E3]">Total App Opens</div>
              </div>
              <div className="rounded-xl bg-[#231E48] p-3">
                <div className="text-lg font-extrabold text-emerald-400">
                  {state.telemetry.totalTasksCreated}
                </div>
                <div className="text-[#C5C1E3]">Tasks Created</div>
              </div>
              <div className="rounded-xl bg-[#231E48] p-3">
                <div className="text-lg font-extrabold text-amber-400">
                  {state.telemetry.remindersSent}
                </div>
                <div className="text-[#C5C1E3]">Reminders Fired</div>
              </div>
              <div className="rounded-xl bg-[#231E48] p-3">
                <div className="text-lg font-extrabold text-sky-400">
                  {state.telemetry.voiceCommandsUsed}
                </div>
                <div className="text-[#C5C1E3]">AI Tutor Prompts</div>
              </div>
            </div>

            {/* Global Multi-User Analytics Dashboards */}
            <div className="rounded-xl bg-[#231E48] p-4 space-y-2 border border-white/10">
              <div className="flex items-center justify-between">
                <span className="font-bold flex items-center gap-1.5">
                  <BarChart3 className="w-4 h-4 text-[#A78BFA]" />
                  <span>Global Multi-Device Dashboards</span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                    gaId ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'
                  }`}
                >
                  {gaId ? `GA4 Active (${gaId})` : 'Set VITE_GA_MEASUREMENT_ID'}
                </span>
              </div>
              <p className="text-[#C5C1E3] leading-relaxed">
                Current Mode: <strong>{isStandalone ? 'Installed App' : 'Web Browser'}</strong>.
                Only you can open this console (<code>Ctrl+Shift+A</code>). For worldwide multi-user
                traffic across all phones &amp; browsers, open your private dashboards:
              </p>
              <div className="flex flex-wrap gap-3 pt-1">
                <a
                  href="https://analytics.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#A78BFA] font-semibold hover:underline"
                >
                  <span>Google Analytics 4 (Web Visitors)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://play.google.com/console/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#A78BFA] font-semibold hover:underline"
                >
                  <span>Google Play Console (App Installs)</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
                <a
                  href="https://console.firebase.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-[#A78BFA] font-semibold hover:underline"
                >
                  <span>Firebase Analytics</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
