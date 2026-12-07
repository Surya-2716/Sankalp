const CACHE_NAME = 'sankalp-cache-v4';
const SW_STATE_CACHE = 'sankalp-sw-state-v1';
const SW_CONFIG_URL = '/__sankalp_sw_reminder_config.json';
const CORE_ASSETS = [
  '/',
  '/index.html',
  '/manifest.webmanifest',
  '/sankalp-icon.svg',
  '/icon-192.png',
  '/icon-512.png',
  '/welcome-banner.jpg',
];

let swReminderConfig = {
  enabled: false,
  reminderTime: '08:00',
  pendingSummary: '',
  lastSentKey: '',
};
let swStateQueue = Promise.resolve();

function serializeStateOp(fn) {
  const next = swStateQueue.then(fn, fn);
  swStateQueue = next.catch(() => undefined);
  return next;
}

async function persistSwConfig(config) {
  swReminderConfig = { ...swReminderConfig, ...config };
  try {
    const cache = await caches.open(SW_STATE_CACHE);
    await cache.put(
      SW_CONFIG_URL,
      new Response(JSON.stringify(swReminderConfig), {
        headers: { 'Content-Type': 'application/json' },
      })
    );
  } catch {
    // Ignore storage errors
  }
}

async function loadSwConfig() {
  try {
    const cache = await caches.open(SW_STATE_CACHE);
    const match = await cache.match(SW_CONFIG_URL);
    if (match) {
      const parsed = await match.json();
      if (parsed && typeof parsed === 'object') {
        swReminderConfig = { ...swReminderConfig, ...parsed };
      }
    }
  } catch {
    // Ignore parse/storage errors
  }
  return swReminderConfig;
}

function getLocalISODate(now) {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(CORE_ASSETS)).catch(() => undefined)
  );
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys
          .filter((k) => k !== CACHE_NAME && k !== SW_STATE_CACHE)
          .map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SYNC_REMINDER_CONFIG') {
    event.waitUntil(
      serializeStateOp(async () => {
        const current = await loadSwConfig();
        const nextLastSent =
          data.lastSentKey && data.lastSentKey > (current.lastSentKey || '')
            ? data.lastSentKey
            : current.lastSentKey || '';
        await persistSwConfig({
          ...current,
          enabled: Boolean(data.enabled),
          reminderTime: data.reminderTime || '08:00',
          pendingSummary: data.pendingSummary || '',
          lastSentKey: nextLastSent,
        });
      })
    );
  }
  if (data.type === 'SHOW_NOTIFICATION_NOW' && data.title) {
    event.waitUntil(
      self.registration.showNotification(data.title, {
        body: data.body || '',
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        tag: 'sankalp-task-reminder',
        renotify: true,
      })
    );
  }
});

// Background Periodic Sync (Chrome/Edge installed PWAs)
self.addEventListener('periodicsync', (event) => {
  if (event.tag === 'sankalp-reminder-sync') {
    event.waitUntil(
      serializeStateOp(async () => {
        const cfg = await loadSwConfig();
        if (!cfg.enabled || !cfg.pendingSummary) return;
        const now = new Date();
        const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
        const todayKey = `${getLocalISODate(now)} ${cfg.reminderTime}`;
        if (hhmm >= cfg.reminderTime && cfg.lastSentKey !== todayKey) {
          await persistSwConfig({ ...cfg, lastSentKey: todayKey });
          await self.registration.showNotification(`SANKALP Task Reminder (${cfg.reminderTime})`, {
            body: cfg.pendingSummary,
            icon: '/icon-192.png',
            badge: '/icon-192.png',
            tag: 'sankalp-task-reminder',
            renotify: true,
          });
        }
      })
    );
  }
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if ('focus' in client) return client.focus();
      }
      if (self.clients.openWindow) return self.clients.openWindow('/');
      return undefined;
    })
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  event.respondWith(
    fetch(event.request)
      .then((res) => {
        if (res && res.status === 200 && res.type === 'basic') {
          const clone = res.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(event.request, clone));
        }
        return res;
      })
      .catch(async () => {
        const cached = await caches.match(event.request);
        if (cached) return cached;
        if (event.request.mode === 'navigate') {
          const shell = await caches.match('/index.html');
          if (shell) return shell;
        }
        return Response.error();
      })
  );
});
