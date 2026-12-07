import React, { useEffect, useState } from 'react';
import { KeyRound, Lock, LogIn, Mail, RotateCcw, ShieldCheck, UserPlus } from 'lucide-react';
import { useSankalpStore } from '../store/useSankalpStore';
import { SankalpLogo } from './SankalpLogo';
import {
  isCryptoSubtleAvailable,
  readLockoutState,
  writeLockoutState,
} from '../utils/security';

const AUTH_LOCKOUT_KEY = 'sankalp_auth_lockout_v1';

interface AuthAndPinGateProps {
  pinLocked: boolean;
  onUnlockPin: () => void;
}

export const AuthAndPinGate: React.FC<AuthAndPinGateProps> = ({
  pinLocked,
  onUnlockPin,
}) => {
  const {
    state,
    isLoggedIn,
    registerOrLogin,
    resetPasswordWithPin,
    verifyAppLockPin,
    resetPinWithPassword,
    deleteAllUserData,
    signOut,
  } = useSankalpStore();

  const isFirstSetup = !state.authAccount;
  const hasCryptoSubtle = isCryptoSubtleAvailable();

  const [name, setName] = useState(state.user.name || '');
  const [email, setEmail] = useState(state.authAccount?.email || '');
  const [password, setPassword] = useState('');
  const [setupPin, setSetupPin] = useState('');

  // Forgot Password state on Sign In screen (requires registered email + 4-digit PIN, or workspace reset)
  const [forgotPasswordMode, setForgotPasswordMode] = useState(false);
  const [resetPwEmail, setResetPwEmail] = useState('');
  const [resetPwPin, setResetPwPin] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmWorkspaceReset, setConfirmWorkspaceReset] = useState(false);

  // PIN Lock & Forgot PIN state (requires registered email + current account password)
  const [pinInput, setPinInput] = useState('');
  const [forgotPinMode, setForgotPinMode] = useState(false);
  const [resetPinEmail, setResetPinEmail] = useState('');
  const [resetPinPassword, setResetPinPassword] = useState('');
  const [newPin, setNewPin] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [lockout, setLockout] = useState(() => readLockoutState(AUTH_LOCKOUT_KEY));
  const [secondsRemaining, setSecondsRemaining] = useState(0);

  const needsLogin = !isLoggedIn;
  const needsPin = isLoggedIn && state.securitySettings.pinEnabled && pinLocked;

  // Reset transient form state when login or lock screen transitions (keep infoMsg on signup/reset feedback)
  useEffect(() => {
    setPassword('');
    setSetupPin('');
    setPinInput('');
    setForgotPasswordMode(false);
    setForgotPinMode(false);
    setResetPwPin('');
    setNewPassword('');
    setResetPinPassword('');
    setNewPin('');
    setConfirmWorkspaceReset(false);
    setError(null);
    setInfoMsg(null);
  }, [isLoggedIn, pinLocked]);

  useEffect(() => {
    if (!state.authAccount) {
      setName('');
      setEmail('');
    } else {
      setEmail(state.authAccount.email);
    }
  }, [state.authAccount]);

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
        writeLockoutState(AUTH_LOCKOUT_KEY, cleared);
      }
    };
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lockout.cooldownUntil]);

  const recordFailure = (msg: string) => {
    const nextAttempts = lockout.failedAttempts + 1;
    if (nextAttempts >= 5) {
      const next = { failedAttempts: nextAttempts, cooldownUntil: Date.now() + 30_000 };
      setLockout(next);
      writeLockoutState(AUTH_LOCKOUT_KEY, next);
      setError('Too many failed attempts. Locked for 30 seconds for security.');
    } else {
      const next = { failedAttempts: nextAttempts, cooldownUntil: 0 };
      setLockout(next);
      writeLockoutState(AUTH_LOCKOUT_KEY, next);
      setError(`${msg} (${5 - nextAttempts} attempt${5 - nextAttempts === 1 ? '' : 's'} left)`);
    }
  };

  const clearFailureLockout = () => {
    const cleared = { failedAttempts: 0, cooldownUntil: 0 };
    setLockout(cleared);
    writeLockoutState(AUTH_LOCKOUT_KEY, cleared);
  };

  if (!needsLogin && !needsPin) return null;

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secondsRemaining > 0) return;
    setError(null);
    setInfoMsg(null);
    if (isFirstSetup && setupPin.length > 0 && setupPin.length !== 4) {
      setError('Enter a full 4-digit PIN or leave the PIN field empty.');
      return;
    }
    const res = await registerOrLogin({
      name: isFirstSetup ? name : undefined,
      email,
      password,
      pin: isFirstSetup ? setupPin : undefined,
    });
    if (!res.ok) {
      recordFailure(res.error || 'Authentication failed.');
      return;
    }
    clearFailureLockout();
    setPassword('');
    if (res.requireSignIn) {
      setInfoMsg('Account registered! Please sign in once to open SANKALP.');
      return;
    }
    onUnlockPin();
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secondsRemaining > 0) return;
    setError(null);
    setInfoMsg(null);
    const res = await resetPasswordWithPin(resetPwEmail, resetPwPin, newPassword);
    if (!res.ok) {
      recordFailure(res.error || 'Could not reset password.');
      return;
    }
    clearFailureLockout();
    setForgotPasswordMode(false);
    setEmail(resetPwEmail);
    setResetPwEmail('');
    setResetPwPin('');
    setNewPassword('');
    setPassword('');
    setInfoMsg('Password reset! Sign in with your new password.');
  };

  const handlePinUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secondsRemaining > 0) return;
    setError(null);
    const ok = await verifyAppLockPin(pinInput);
    if (!ok) {
      recordFailure('Incorrect PIN.');
      setPinInput('');
      return;
    }
    clearFailureLockout();
    setPinInput('');
    setInfoMsg(null);
    onUnlockPin();
  };

  const handleResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (secondsRemaining > 0) return;
    setError(null);
    setInfoMsg(null);
    const res = await resetPinWithPassword(resetPinEmail, resetPinPassword, newPin);
    if (!res.ok) {
      recordFailure(res.error || 'Could not reset PIN.');
      return;
    }
    clearFailureLockout();
    setInfoMsg('PIN updated! Enter your new 4-digit PIN to unlock.');
    setForgotPinMode(false);
    setResetPinEmail('');
    setResetPinPassword('');
    setNewPin('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#14112B]/92 backdrop-blur-md p-4 overflow-y-auto">
      <div className="w-full max-w-sm rounded-3xl bg-white dark:bg-[#191635] border border-[#E6E8F6] dark:border-[#342E66] p-6 shadow-2xl">
        {/* Branding */}
        <div className="flex flex-col items-center text-center mb-5">
          <div className="w-12 h-12 rounded-2xl bg-[#F4F5FC] dark:bg-[#231E48] flex items-center justify-center shadow-xs mb-2.5">
            <SankalpLogo className="w-9 h-9" />
          </div>
          <h1 className="text-xl font-extrabold tracking-wide text-[#1B1740] dark:text-white">
            SANKALP
          </h1>
          <p className="text-xs text-[#64748B] dark:text-[#A8A3CE]">
            Plan • Focus • Achieve
          </p>
        </div>

        {/* Step 1: Registration (new user) OR Sign In (once, or after Sign Out) */}
        {needsLogin && !forgotPasswordMode && (
          <form onSubmit={handleAuthSubmit} className="space-y-3.5 text-[0.8125rem]">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1B1740] dark:text-white mb-1">
              {isFirstSetup ? (
                <>
                  <UserPlus className="w-4 h-4 text-[#6D4AFF]" />
                  <span>Register Your Sankalp Account</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-[#6D4AFF]" />
                  <span>Sign In to SANKALP</span>
                </>
              )}
            </div>

            {infoMsg && (
              <div className="px-3 py-2 rounded-xl bg-[#DCFCE7] text-[#15803D] text-[11px] font-semibold">
                {infoMsg}
              </div>
            )}

            {isFirstSetup && (
              <label className="block">
                <span className="font-semibold text-[#4B4670] dark:text-[#C5C1E3]">
                  Your Name (optional — leave blank if you prefer)
                </span>
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Enter your name (or leave blank)"
                  className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
                />
              </label>
            )}

            <label className="block">
              <span className="font-semibold text-[#4B4670] dark:text-[#C5C1E3]">Email</span>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
              />
            </label>

            <label className="block">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-[#4B4670] dark:text-[#C5C1E3]">Password</span>
                {!isFirstSetup && (
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setInfoMsg(null);
                      setResetPwEmail(email);
                      setConfirmWorkspaceReset(false);
                      setForgotPasswordMode(true);
                    }}
                    className="text-[11px] font-semibold text-[#6D4AFF] hover:underline cursor-pointer"
                  >
                    Forgot Password?
                  </button>
                )}
              </div>
              <input
                type="password"
                required
                minLength={4}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password (min 4 chars)"
                className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
              />
            </label>

            {isFirstSetup && (
              <label className="block">
                <span className="font-semibold text-[#4B4670] dark:text-[#C5C1E3]">
                  4-Digit App Lock PIN (asked whenever you open SANKALP)
                </span>
                <input
                  type="password"
                  inputMode="numeric"
                  maxLength={4}
                  value={setupPin}
                  onChange={(e) => setSetupPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                  placeholder="Optional 4 digits (e.g. 1234)"
                  className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white tracking-widest"
                />
              </label>
            )}

            {error && <p className="text-[11px] font-semibold text-[#EF4444]">{error}</p>}

            <button
              type="submit"
              disabled={secondsRemaining > 0}
              className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white font-semibold shadow-md disabled:opacity-50 cursor-pointer"
            >
              {secondsRemaining > 0
                ? `Locked (${secondsRemaining}s)`
                : isFirstSetup
                ? 'Create Account (Sign Up)'
                : 'Sign In'}
            </button>
          </form>
        )}

        {/* Verified Password Recovery Flow (PIN verification or safe local workspace reset) */}
        {needsLogin && forgotPasswordMode && (
          <form onSubmit={handleResetPassword} className="space-y-3 text-xs">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1B1740] dark:text-white">
              <KeyRound className="w-4 h-4 text-[#6D4AFF]" />
              <span>Recover / Reset Password</span>
            </div>

            {state.securitySettings.pinEnabled ? (
              <>
                <p className="text-[11px] text-[#64748B] dark:text-[#A8A3CE]">
                  Verify your registered email and your 4-digit App Lock PIN to set a new password.
                </p>

                <label className="block">
                  <span className="font-semibold flex items-center gap-1">
                    <Mail className="w-3 h-3 text-[#6D4AFF]" />
                    <span>Registered Email</span>
                  </span>
                  <input
                    type="email"
                    required
                    value={resetPwEmail}
                    onChange={(e) => setResetPwEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold">Current 4-Digit App Lock PIN</span>
                  <input
                    type="password"
                    inputMode="numeric"
                    required
                    maxLength={4}
                    value={resetPwPin}
                    onChange={(e) => setResetPwPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="••••"
                    className="mt-1 w-full text-center tracking-[0.4em] font-bold px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
                  />
                </label>

                <label className="block">
                  <span className="font-semibold">New Password (min 4 characters)</span>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                    className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
                  />
                </label>

                {error && <p className="text-[11px] font-semibold text-[#EF4444]">{error}</p>}

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setForgotPasswordMode(false);
                    }}
                    className="flex-1 py-2 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] font-semibold cursor-pointer"
                  >
                    Back to Sign In
                  </button>
                  <button
                    type="submit"
                    disabled={secondsRemaining > 0 || resetPwPin.length !== 4}
                    className="flex-1 py-2 rounded-full bg-[#6D4AFF] text-white font-semibold disabled:opacity-50 cursor-pointer"
                  >
                    {secondsRemaining > 0 ? `Wait (${secondsRemaining}s)` : 'Save Password'}
                  </button>
                </div>
              </>
            ) : (
              <div className="space-y-3">
                <p className="text-[11px] text-[#64748B] dark:text-[#A8A3CE]">
                  No App Lock PIN was set on this offline workspace, so password recovery cannot
                  verify ownership without erasing locked local data.
                </p>
                {!confirmWorkspaceReset ? (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setForgotPasswordMode(false);
                      }}
                      className="flex-1 py-2 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] font-semibold cursor-pointer"
                    >
                      Back to Sign In
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmWorkspaceReset(true)}
                      className="flex-1 py-2 rounded-full bg-[#FEE2E2] text-[#DC2626] font-semibold cursor-pointer"
                    >
                      Reset Workspace
                    </button>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-[#FEE2E2] dark:bg-[#3B1728] text-[#B91C1C] dark:text-[#FCA5A5] space-y-2">
                    <div className="font-semibold">
                      Erase all local tasks &amp; credentials and create a new account?
                    </div>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          clearFailureLockout();
                          deleteAllUserData();
                        }}
                        className="flex-1 py-1.5 rounded-full bg-[#DC2626] text-white font-semibold cursor-pointer flex items-center justify-center gap-1"
                      >
                        <RotateCcw className="w-3 h-3" />
                        <span>Confirm Reset</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmWorkspaceReset(false)}
                        className="flex-1 py-1.5 rounded-full bg-white dark:bg-[#231E48] text-[#1B1740] dark:text-white font-semibold cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </form>
        )}

        {/* Step 2: App Lock PIN Prompt whenever opening app/website */}
        {needsPin && !forgotPinMode && (
          <form onSubmit={handlePinUnlock} className="space-y-3.5 text-[0.8125rem] text-center">
            <div className="flex items-center justify-center gap-1.5 text-sm font-bold text-[#1B1740] dark:text-white">
              <Lock className="w-4 h-4 text-[#6D4AFF]" />
              <span>Enter App Lock PIN</span>
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#A8A3CE]">
              {state.user.name.trim()
                ? `Welcome back, ${state.user.name.trim()}. Enter your 4-digit PIN to open SANKALP.`
                : 'Welcome back. Enter your 4-digit PIN to open SANKALP.'}
            </p>

            <input
              autoFocus
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={pinInput}
              onChange={(e) => {
                setError(null);
                setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
              }}
              placeholder="••••"
              className="w-full text-center tracking-[0.5em] text-lg font-extrabold px-4 py-2.5 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48] text-[#1B1740] dark:text-white"
            />

            {infoMsg && <p className="text-[11px] font-semibold text-[#16A34A]">{infoMsg}</p>}
            {error && <p className="text-[11px] font-semibold text-[#EF4444]">{error}</p>}

            <button
              type="submit"
              disabled={pinInput.length !== 4 || secondsRemaining > 0}
              className="w-full py-2.5 rounded-full bg-gradient-to-r from-[#6D4AFF] to-[#8B5CF6] text-white font-semibold disabled:opacity-50 cursor-pointer"
            >
              {secondsRemaining > 0 ? `Locked (${secondsRemaining}s)` : 'Unlock SANKALP'}
            </button>

            <div className="flex items-center justify-between pt-1 text-[11px]">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setInfoMsg(null);
                  setResetPinEmail(state.authAccount?.email || '');
                  setForgotPinMode(true);
                }}
                className="text-[#6D4AFF] font-semibold hover:underline cursor-pointer"
              >
                Forgot PIN? Verify Password
              </button>
              <button
                type="button"
                onClick={signOut}
                className="text-[#64748B] hover:text-[#EF4444] cursor-pointer"
              >
                Sign Out
              </button>
            </div>
          </form>
        )}

        {/* Forgot PIN Flow (requires registered email + account password) */}
        {needsPin && forgotPinMode && (
          <form onSubmit={handleResetPin} className="space-y-3 text-xs">
            <div className="flex items-center gap-1.5 text-sm font-bold text-[#1B1740] dark:text-white">
              <KeyRound className="w-4 h-4 text-[#6D4AFF]" />
              <span>Change / Reset App PIN</span>
            </div>
            <p className="text-[11px] text-[#64748B] dark:text-[#A8A3CE]">
              Verify your registered email and account password to set a new 4-digit PIN.
            </p>

            <label className="block">
              <span className="font-semibold flex items-center gap-1">
                <Mail className="w-3 h-3 text-[#6D4AFF]" />
                <span>Registered Email</span>
              </span>
              <input
                type="email"
                required
                value={resetPinEmail}
                onChange={(e) => setResetPinEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
              />
            </label>

            <label className="block">
              <span className="font-semibold">Account Password</span>
              <input
                type="password"
                required
                minLength={4}
                value={resetPinPassword}
                onChange={(e) => setResetPinPassword(e.target.value)}
                placeholder="Enter your account password"
                className="mt-1 w-full px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
              />
            </label>

            <label className="block">
              <span className="font-semibold">New 4-Digit PIN</span>
              <input
                type="password"
                inputMode="numeric"
                required
                maxLength={4}
                value={newPin}
                onChange={(e) => setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="••••"
                className="mt-1 w-full text-center tracking-[0.4em] font-bold px-3.5 py-2 rounded-xl border border-[#DCE0F2] dark:border-[#363066] bg-[#F8F9FE] dark:bg-[#231E48]"
              />
            </label>

            {error && <p className="text-[11px] font-semibold text-[#EF4444]">{error}</p>}

            <div className="flex items-center gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setForgotPinMode(false);
                }}
                className="flex-1 py-2 rounded-full bg-[#F4F5FC] dark:bg-[#231E48] font-semibold cursor-pointer"
              >
                Back
              </button>
              <button
                type="submit"
                disabled={newPin.length !== 4 || secondsRemaining > 0}
                className="flex-1 py-2 rounded-full bg-[#6D4AFF] text-white font-semibold disabled:opacity-50 cursor-pointer"
              >
                {secondsRemaining > 0 ? `Wait (${secondsRemaining}s)` : 'Save New PIN'}
              </button>
            </div>
          </form>
        )}

        <div className="mt-4 pt-3 border-t border-[#F0F1FA] dark:border-[#2A2550] flex items-center justify-center gap-1.5 text-[10px] text-[#8A86AA]">
          <ShieldCheck className="w-3.5 h-3.5 text-[#10B981]" />
          <span>
            {hasCryptoSubtle
              ? 'Salted PBKDF2 / SHA-256 Protected • Local Privacy'
              : 'Local Hash (Use HTTPS or Installed App for SHA-256)'}
          </span>
        </div>
      </div>
    </div>
  );
};
