import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';

const DAILY_REMINDER_ID = 1001;
const INSTANT_ALERT_BASE_ID = 2000;
let reminderSyncSeq = 0;

export type UnifiedNotificationPermission = NotificationPermission | 'unsupported' | 'insecure';

export async function requestUnifiedNotificationPermission(): Promise<UnifiedNotificationPermission> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.requestPermissions();
      return res.display === 'granted' ? 'granted' : 'denied';
    } catch {
      return 'denied';
    }
  }

  if (typeof window !== 'undefined' && !window.isSecureContext) return 'insecure';
  if (typeof Notification === 'undefined') return 'unsupported';
  if (Notification.permission === 'granted') return 'granted';
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export async function getUnifiedNotificationPermission(): Promise<UnifiedNotificationPermission> {
  if (Capacitor.isNativePlatform()) {
    try {
      const res = await LocalNotifications.checkPermissions();
      if (res.display === 'granted') return 'granted';
      if (res.display === 'denied') return 'denied';
      return 'default';
    } catch {
      return 'default';
    }
  }
  if (typeof window !== 'undefined' && !window.isSecureContext) return 'insecure';
  if (typeof Notification === 'undefined') return 'unsupported';
  return Notification.permission;
}

/**
 * Schedules a recurring daily reminder at the user's exact HH:MM.
 * On Android (Play Store / Capacitor), this registers a native AlarmManager notification
 * with allowWhileIdle: true so it triggers even when the app is completely closed.
 */
export async function syncScheduledReminder(params: {
  enabled: boolean;
  reminderTime: string;
  pendingSummary: string;
  lastSentKey?: string;
}): Promise<void> {
  const seq = ++reminderSyncSeq;
  const [hhStr, mmStr] = (params.reminderTime || '08:00').split(':');
  const rawHour = Number(hhStr);
  const rawMinute = Number(mmStr);
  const hour = Number.isFinite(rawHour) ? Math.min(23, Math.max(0, rawHour)) : 8;
  const minute = Number.isFinite(rawMinute) ? Math.min(59, Math.max(0, rawMinute)) : 0;

  // 1. Native Android / iOS Capacitor LocalNotifications (fires even when app is closed)
  if (Capacitor.isNativePlatform()) {
    try {
      await LocalNotifications.cancel({ notifications: [{ id: DAILY_REMINDER_ID }] });
      if (seq !== reminderSyncSeq) return;
      if (params.enabled && params.pendingSummary) {
        const perm = await LocalNotifications.checkPermissions();
        if (seq !== reminderSyncSeq) return;
        if (perm.display === 'granted') {
          await LocalNotifications.schedule({
            notifications: [
              {
                id: DAILY_REMINDER_ID,
                title: `SANKALP Task Reminder (${params.reminderTime})`,
                body: params.pendingSummary,
                schedule: {
                  on: { hour, minute },
                  repeats: true,
                  allowWhileIdle: true,
                },
              },
            ],
          });
        }
      }
    } catch {
      // Ignore native scheduling errors if permission not yet granted
    }
    return;
  }

  // 2. Web / PWA Service Worker background sync
  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (seq !== reminderSyncSeq) return;
      reg.active?.postMessage({
        type: 'SYNC_REMINDER_CONFIG',
        enabled: params.enabled,
        reminderTime: params.reminderTime,
        pendingSummary: params.pendingSummary,
        lastSentKey: params.lastSentKey || '',
      });

      const periodicReg = reg as ServiceWorkerRegistration & {
        periodicSync?: { register: (tag: string, opts: { minInterval: number }) => Promise<void> };
      };
      if (params.enabled && periodicReg.periodicSync) {
        await periodicReg.periodicSync
          .register('sankalp-reminder-sync', { minInterval: 15 * 60 * 1000 })
          .catch(() => undefined);
      }
    } catch {
      // Ignore SW errors on non-HTTPS dev origins
    }
  }
}

export async function dispatchImmediateDeviceNotification(
  title: string,
  body: string
): Promise<void> {
  if (Capacitor.isNativePlatform()) {
    try {
      const perm = await LocalNotifications.checkPermissions();
      if (perm.display === 'granted') {
        await LocalNotifications.schedule({
          notifications: [
            {
              id: INSTANT_ALERT_BASE_ID + (Date.now() % 100000),
              title,
              body,
              schedule: { at: new Date(Date.now() + 250) },
            },
          ],
        });
      }
    } catch {
      // Ignore
    }
    return;
  }

  if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
    if ('serviceWorker' in navigator) {
      try {
        const reg = await navigator.serviceWorker.ready;
        await reg.showNotification(title, {
          body,
          icon: '/icon-192.png',
          badge: '/icon-192.png',
          tag: 'sankalp-task-reminder',
          renotify: true,
        } as NotificationOptions);
        return;
      } catch {
        // Fallback to window Notification below
      }
    }
    try {
      new Notification(title, { body, icon: '/icon-192.png' });
    } catch {
      // Ignore
    }
  }
}
