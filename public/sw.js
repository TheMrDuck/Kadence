const CACHE_NAME = 'cadence-v4';
const STATIC_ASSETS = [
    '/manifest.json',
    '/icon-192.png',
    '/icon-512.png',
];

let reminderInterval = null;

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('Caching static assets, version:', CACHE_NAME);
            return cache.addAll(STATIC_ASSETS);
        })
    );
    self.skipWaiting();
});

self.addEventListener('activate', (event) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        })
    );
    self.clients.claim();
});

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') return;

    if (!request.url.startsWith('http://') && !request.url.startsWith('https://')) {
        return;
    }

    // API requests: network only, offline fallback
    if (request.url.includes('/api/')) {
        event.respondWith(
            fetch(request, { redirect: 'follow' }).catch(() => {
                return new Response(
                    JSON.stringify({ success: false, error: 'Offline' }),
                    { headers: { 'Content-Type': 'application/json' } }
                );
            })
        );
        return;
    }

    // Navigation requests: network-first with retry, then cache fallback
    if (request.mode === 'navigate') {
        event.respondWith(
            fetch(request, { redirect: 'follow' }).catch(() => {
                // Retry once after 1.5s (handles WiFi reconnect after sleep)
                return new Promise((resolve) => {
                    setTimeout(() => {
                        fetch(request, { redirect: 'follow' })
                            .then(resolve)
                            .catch(() => resolve(null))
                    }, 1500)
                }).then((response) => {
                    if (response && response.ok) return response;
                    // Fall back to cached page
                    return caches.match(request).then((cached) => {
                        if (cached) return cached;
                        return caches.match('/').then((cachedRoot) => {
                            if (cachedRoot) return cachedRoot;
                            return new Response(
                                '<!DOCTYPE html><html><head><title>Offline</title></head><body><h1>You are offline</h1><p>Please check your connection and try again.</p></body></html>',
                                { headers: { 'Content-Type': 'text/html' }, status: 503 }
                            );
                        });
                    });
                })
            })
        );
        return;
    }

    // Static assets (JS/CSS chunks, fonts, images): cache-first
    event.respondWith(
        caches.match(request).then((response) => {
            if (response) {
                return response;
            }
            return fetch(request, { redirect: 'follow' }).then((response) => {
                if (response.status === 200) {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(request, responseClone);
                    });
                }
                return response;
            }).catch(() => {
                return new Response('', { status: 404 });
            });
        })
    );
});

self.addEventListener('message', (event) => {
    if (event.ports && event.ports[0]) {
        event.ports[0].start();
    }
    
    if (event.data.type === 'SCHEDULE_REMINDER') {
        scheduleDailyReminder(event.data.time);
    } else if (event.data.type === 'CANCEL_REMINDER') {
        cancelReminder();
    } else if (event.data.type === 'SHOW_NOTIFICATION') {
        showLocalNotification(event.data.title, event.data.body, event.data.url);
    }
});

function scheduleDailyReminder(timeString) {
    cancelReminder();

    const checkAndNotify = () => {
        const now = new Date();
        const [hours, minutes] = timeString.split(':').map(Number);
        const reminderTime = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes, 0);

        if (Math.abs(now.getTime() - reminderTime.getTime()) < 60000) {
            showLocalNotification(
                'Daily Planning Reminder',
                'Time to review your goals and plan your day!',
                '/'
            );
        }
    };

    reminderInterval = setInterval(checkAndNotify, 60000);
    checkAndNotify();
}

function cancelReminder() {
    if (reminderInterval) {
        clearInterval(reminderInterval);
        reminderInterval = null;
    }
}

function showLocalNotification(title, body, url = '/') {
    self.registration.showNotification(title, {
        body,
        icon: '/icon-192.png',
        badge: '/icon-192.png',
        vibrate: [100, 50, 100],
        data: { url },
        actions: [
            { action: 'open', title: 'Open App' },
            { action: 'dismiss', title: 'Dismiss' },
        ],
    });
}

self.addEventListener('push', (event) => {
    if (!event.data) return;
    const data = event.data.json();
    showLocalNotification(data.title, data.body, data.url);
});

self.addEventListener('notificationclick', (event) => {
    event.notification.close();
    if (event.action === 'dismiss') return;
    const url = event.notification.data?.url || '/';
    event.waitUntil(
        self.clients.matchAll({ type: 'window' }).then((clients) => {
            for (const client of clients) {
                if (client.url.includes(url) && 'focus' in client) {
                    return client.focus();
                }
            }
            return self.clients.openWindow(url);
        })
    );
});
