# SANKALP — Web, PWA & Google Play Store Deployment Guide

SANKALP is configured to run as:
1. **Web Application & Installable PWA** (`public/manifest.webmanifest`, `public/sw.js`, `public/sankalp-icon.svg`).
2. **Android / Google Play Store App** via **Capacitor** (`capacitor.config.json`) or **Trusted Web Activity (TWA)**.

---

## Option A: Deploy to Google Play Store with Capacitor (Recommended)

1. Install Capacitor packages and add the Android native project:
   ```bash
   npm install @capacitor/core @capacitor/cli @capacitor/android
   npm run build
   npx cap add android
   ```
2. Set the app launcher icon using `public/sankalp-logo-original.jpg` (or generate adaptive icons in Android Studio: **Right-click `app/res` → New → Image Asset → Launcher Icons** using `public/sankalp-logo-original.jpg`).
3. Sync web assets whenever you update the React app:
   ```bash
   npm run cap:sync
   npm run cap:open
   ```
4. In **Android Studio**:
   - Select **Build → Generate Signed Bundle / APK → Android App Bundle (`.aab`)**.
   - Create/use your upload keystore, build the release `.aab`, and upload it to **Google Play Console** (`appId: com.sankalp.planner`).

---

## Option B: Deploy as a Trusted Web Activity (TWA) from your Hosted Web App

1. Host the `dist/` build on HTTPS (e.g., Vercel, Netlify, Firebase Hosting, or Cloudflare Pages).
2. Verify `/manifest.webmanifest` and `/sw.js` are served over HTTPS.
3. Package the Play Store `.aab` using Bubblewrap:
   ```bash
   npm i -g @bubblewrap/cli
   bubblewrap init --manifest=https://your-sankalp-domain.com/manifest.webmanifest
   bubblewrap build
   ```
4. Upload the generated `app-release-bundle.aab` to Google Play Console.

---

## Email Reminder Backend Integration Note

The frontend stores your email reminder preference (`ON`/`OFF`), email address, and reminder timing (`daily-digest`, `due-soon`, `overdue-only`) under `notificationSettings` in `localStorage`. Connect a scheduled serverless function (e.g., Firebase Cloud Functions / Resend / SendGrid / Supabase Cron) to read user reminder settings and send scheduled emails when `emailRemindersEnabled` is `true`.
