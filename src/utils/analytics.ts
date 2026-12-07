/**
 * Silent enterprise telemetry integration (Google Analytics 4).
 * Configured via VITE_GA_MEASUREMENT_ID at build/deploy time.
 * Completely invisible in the user-facing SANKALP interface.
 */

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let initialized = false;

export function initSilentAnalytics(): void {
  if (initialized || typeof window === 'undefined') return;
  const gaId = (import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();
  if (!gaId || !/^G-[A-Z0-9]+$/i.test(gaId)) return;

  initialized = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag(...args: unknown[]) {
    window.dataLayer?.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', gaId, { anonymize_ip: true });

  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`;
  document.head.appendChild(script);
}

export function trackSilentEvent(name: string, params?: Record<string, string | number | boolean>): void {
  if (typeof window === 'undefined' || typeof window.gtag !== 'function') return;
  window.gtag('event', name, params || {});
}
