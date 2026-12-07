# SANKALP — Legal, Privacy & Security Architecture

## 1. Google Play Console Legal & Policy Requirements
- **Public Privacy Policy URL**: Hosted directly at `/privacy-policy.html` (source: `public/privacy-policy.html`).
- **Terms of Service URL**: Hosted at `/terms-of-service.html` (source: `public/terms-of-service.html`).
- **In-App Legal & Consent Access**:
  - Bottom compact copyright & legal bar in `src/components/LegalModals.tsx` (`© 2026 SANKALP • Privacy • Terms • Security`).
  - Full data export (`JSON`) and full data deletion (`Erase All Local Data`) in **Settings → Security & Data Controls** (satisfies Google Play Data Deletion & GDPR/DPDP user control rules).
- **Google Play Data Safety Form Mapping**:
  - *Tasks / Projects / Focus Logs*: Stored locally on-device by default (unless you attach a cloud backend).
  - *Email Address*: Optional, collected only if the user enables Email Reminders; user can toggle OFF or clear anytime.
  - *Audio / Microphone*: Used transiently via OS/browser speech recognition strictly when tapped; not recorded or stored.
  - *Third-party advertising / tracking*: None (`0` ad SDKs).

## 2. Application & Infrastructure Security Controls Implemented
1. **Input Sanitization & Bounds (`src/utils/security.ts`)**:
   - Strips control characters and `<` / `>` angle brackets (`sanitizeText`) on task titles, notes, project names, labels, and user display names.
   - Validates notification email addresses (`isValidEmail`) before saving.
2. **Cryptographic App Lock PIN (`src/utils/security.ts`, `src/components/SecurityLockModal.tsx`)**:
   - Optional 4-digit App Lock PIN hashed using Web Crypto `SHA-256` with a random 16-byte salt (`generateSalt()` + `hashPin()`). No plaintext PIN is stored.
3. **HTTP Security Headers (`public/_headers`, `vercel.json`)**:
   - `Content-Security-Policy` (`default-src 'self'`, `object-src 'none'`, `frame-ancestors 'none'`).
   - `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: microphone=(self), camera=(), geolocation=()`, `Strict-Transport-Security`.
4. **Error Handling (`src/components/ErrorBoundary.tsx`)**:
   - React Error Boundary prevents unhandled UI exceptions from exposing raw stack traces.
5. **Android / Capacitor Hardening (`capacitor.config.json`)**:
   - `androidScheme: "https"`, `allowMixedContent: false`, `webContentsDebuggingEnabled: false` for release builds.

## 3. Additional Checklist Before Publishing to Play Store
- Enable **Play App Signing** in Google Play Console.
- Enable **R8 / ProGuard** (`minifyEnabled true`, `shrinkResources true`) in `android/app/build.gradle`.
- Set `android:allowBackup="false"` in `AndroidManifest.xml` so sensitive local task/PIN data is not copied to unencrypted cloud backups.
- Never place email-provider API keys (SendGrid/Resend/SMTP) in frontend code; dispatch reminder emails strictly from a backend/cloud function authenticated via HTTPS + rate limiting.
