# SANKALP Security Policy & Owner Integrity Guide

## 1. Anti-Tampering & Owner-Only Code Modification
- **Source & Artifact Integrity:** Only the repository owner should hold write/deploy access to the Git repository, hosting provider (Vercel/Netlify/Render), and Google Play Console signing keys.
- **Play App Signing & Release Builds:** Always sign Android `.aab` releases using Google Play App Signing + your private upload keystore, and enable R8 code shrinking/obfuscation (`minifyEnabled true`, `shrinkResources true`) in `android/app/build.gradle`.
- **Subresource & Script Control:** Never load untrusted third-party scripts; `Content-Security-Policy` restricts `script-src` to `'self'` and `object-src` to `'none'`.

## 2. Implemented Client & Server Defenses
1. **Input & State Sanitization (`src/utils/security.ts`, `src/store/useSankalpStore.tsx`):**
   - `sanitizeText` strips control characters and `<` / `>` brackets across all user inputs and on every `localStorage` load.
   - `sanitizeApiBaseUrl` blocks `javascript:`, `data:`, `file:`, and unencrypted remote HTTP URLs.
2. **Salted SHA-256 Passwords, PINs & Brute-Force Lockout (`src/components/AuthAndPinGate.tsx`):**
   - Passwords and optional 4-digit App Lock PINs are hashed with Web Crypto `SHA-256` and per-credential random 16-byte salts.
   - 5 failed login or PIN attempts trigger a 30-second security cooldown.
3. **Hardened Mail & Telemetry Server (`server/email-server.mjs`, `api/send-reminder.js`):**
   - IP sliding-window rate limiting (`429 Too Many Requests`).
   - Strict CORS origin allowlist (`ALLOWED_ORIGINS` + local dev origins only).
   - `SANKALP_ADMIN_SECRET` timing-safe header check / localhost-only guard on `/api/configure-mail` and `/api/telemetry` so external attackers cannot alter your mail provider or read user counts.
   - `CRLF` header-injection stripping on email recipients and subjects.
   - Security response headers (`X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Cache-Control: no-store`).
4. **Production Security Headers (`public/_headers`, `vercel.json`):**
   - Strict CSP, HSTS, `X-Frame-Options: DENY`, `Referrer-Policy`, and `Permissions-Policy`.

## 3. Recommended Production Environment Variables
- `RESEND_API_KEY` or `BREVO_API_KEY` or `SMTP_USER` + `SMTP_PASS`
- `FROM_EMAIL`
- `SANKALP_ADMIN_SECRET` (strong random 32+ char secret to guard `/api/configure-mail` and `/api/telemetry` in production)
- `ALLOWED_ORIGINS` (comma-separated production origins, e.g., `https://sankalp.yourdomain.com,capacitor://localhost`)
