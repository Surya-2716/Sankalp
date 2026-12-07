/**
 * Client-side security utilities:
 * - Strict input sanitization & bounds enforcement
 * - Safe URL validation (HTTPS or local dev only; blocks javascript:/data:)
 * - Email validation
 * - Web Crypto PBKDF2 / SHA-256 salted hashing & persistent brute-force lockout helpers
 */

const CONTROL_CHARS_RE = /[\u0000-\u001F\u007F]/g;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function sanitizeText(value: unknown, maxLength = 240): string {
  if (typeof value !== 'string') return '';
  return value.replace(CONTROL_CHARS_RE, ' ').trim().slice(0, maxLength);
}

export function isValidEmail(email: string): boolean {
  const trimmed = email.trim();
  return trimmed.length <= 254 && EMAIL_RE.test(trimmed);
}

export function isCryptoSubtleAvailable(): boolean {
  return typeof crypto !== 'undefined' && Boolean(crypto.subtle);
}

/**
 * Only allows safe HTTPS URLs or local development HTTP URLs (localhost/127.0.0.1/private LAN).
 * Rejects javascript:, data:, file:, vbscript:, or arbitrary unencrypted HTTP origins.
 */
export function sanitizeApiBaseUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== 'string') return '';
  const trimmed = rawUrl.trim().slice(0, 500);
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:') {
      return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`;
    }
    if (
      parsed.protocol === 'http:' &&
      (parsed.hostname === 'localhost' ||
        parsed.hostname === '127.0.0.1' ||
        parsed.hostname.startsWith('10.') ||
        parsed.hostname.startsWith('192.168.'))
    ) {
      return `${parsed.origin}${parsed.pathname === '/' ? '' : parsed.pathname}`;
    }
  } catch {
    return '';
  }
  return '';
}

export async function sha256Hex(input: string): Promise<string> {
  if (isCryptoSubtleAvailable()) {
    const data = new TextEncoder().encode(input);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    return Array.from(new Uint8Array(hashBuffer))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16).padStart(8, '0');
}

async function pbkdf2Hex(secret: string, salt: string, iterations: number): Promise<string | null> {
  if (!isCryptoSubtleAvailable() || typeof crypto.subtle.importKey !== 'function') {
    return null;
  }
  try {
    const enc = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      enc.encode(secret),
      { name: 'PBKDF2' },
      false,
      ['deriveBits']
    );
    const bits = await crypto.subtle.deriveBits(
      {
        name: 'PBKDF2',
        salt: enc.encode(salt),
        iterations,
        hash: 'SHA-256',
      },
      keyMaterial,
      256
    );
    return Array.from(new Uint8Array(bits))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  } catch {
    return null;
  }
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const stretched = await pbkdf2Hex(pin, `sankalp:pin:${salt}`, 15000);
  if (stretched) return `v2:${stretched}`;
  return sha256Hex(`sankalp:pin:${salt}:${pin}`);
}

export async function verifyPinHash(pin: string, salt: string, expectedHash: string): Promise<boolean> {
  if (!expectedHash) return false;
  if (expectedHash.startsWith('v2:')) {
    const stretched = await pbkdf2Hex(pin, `sankalp:pin:${salt}`, 15000);
    return stretched ? `v2:${stretched}` === expectedHash : false;
  }
  return (await sha256Hex(`sankalp:pin:${salt}:${pin}`)) === expectedHash;
}

export async function hashPassword(password: string, salt: string): Promise<string> {
  const stretched = await pbkdf2Hex(password, `sankalp:pw:${salt}`, 25000);
  if (stretched) return `v2:${stretched}`;
  return sha256Hex(`sankalp:pw:${salt}:${password}`);
}

export async function verifyPasswordHash(
  password: string,
  salt: string,
  expectedHash: string
): Promise<boolean> {
  if (!expectedHash) return false;
  if (expectedHash.startsWith('v2:')) {
    const stretched = await pbkdf2Hex(password, `sankalp:pw:${salt}`, 25000);
    return stretched ? `v2:${stretched}` === expectedHash : false;
  }
  return (await sha256Hex(`sankalp:pw:${salt}:${password}`)) === expectedHash;
}

export function generateSalt(): string {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes)
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

export interface LockoutRecord {
  failedAttempts: number;
  cooldownUntil: number;
}

export function readLockoutState(storageKey: string): LockoutRecord {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { failedAttempts: 0, cooldownUntil: 0 };
    const parsed = JSON.parse(raw) as Partial<LockoutRecord>;
    const rawCooldown = Number(parsed.cooldownUntil);
    const rawAttempts = Number(parsed.failedAttempts);
    const cooldownUntil = Number.isFinite(rawCooldown) && rawCooldown > 0 ? rawCooldown : 0;
    const failedAttempts = Number.isFinite(rawAttempts) && rawAttempts > 0 ? rawAttempts : 0;
    if (cooldownUntil > 0 && cooldownUntil <= Date.now()) {
      localStorage.removeItem(storageKey);
      return { failedAttempts: 0, cooldownUntil: 0 };
    }
    return { failedAttempts, cooldownUntil };
  } catch {
    return { failedAttempts: 0, cooldownUntil: 0 };
  }
}

export function writeLockoutState(storageKey: string, record: LockoutRecord): void {
  try {
    if (record.failedAttempts === 0 && record.cooldownUntil === 0) {
      localStorage.removeItem(storageKey);
    } else {
      localStorage.setItem(storageKey, JSON.stringify(record));
    }
  } catch {
    // ignore storage quota errors
  }
}

/**
 * Detects whether SANKALP is running as an installed Mobile/Desktop App (PWA standalone or Capacitor Android)
 * versus a standard browser website tab.
 */
export function isStandaloneApp(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  if (cap?.isNativePlatform?.()) return true;
  if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) return true;
  if ((navigator as unknown as { standalone?: boolean }).standalone === true) return true;
  return false;
}
