const CACHE_NAME = 'kadence-v5';
const STATIC_ASSETS = [
    '/manifest.json',
    '/icon-192.png',
    '/icon-512.png',
];

let reminderInterval = null;

self.addEventListener('install', (event) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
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

async function fetchWithRetry(request, maxRetries, delays) {
    const isSameOrigin = request.url.startsWith(self.location.origin)
    const fetchOptions = { redirect: 'follow' }
    if (isSameOrigin) {
        fetchOptions.credentials = 'include'
        fetchOptions.signal = AbortSignal.timeout(5000)
    }
    for (let i = 0; i <= maxRetries; i++) {
        try {
            const response = await fetch(request, fetchOptions);
            if (response.ok) return response;
        } catch (e) {
            if (i < maxRetries) {
                await new Promise(r => setTimeout(r, delays[i]));
            }
        }
    }
    return null;
}

function getOfflinePage() {
    return new Response(
        `<!DOCTYPE html><html><head><title>Offline</title></head><body style="font-family:system-ui;display:flex;align-items:center;justify-content:center;min-height:100vh;margin:0;background:#0d0d0c;color:#e8e6e3">
<div style="text-align:center;padding:2rem">
<h1 style="font-size:1.5rem;margin-bottom:0.5rem">You are offline</h1>
<p style="opacity:0.6;font-size:0.875rem" id="status">Checking connection...</p>
<script>
let attempts = 0;
function check() {
    attempts++;
    document.getElementById('status').textContent = 'Attempt ' + attempts + '...';
    fetch('/api/health', { cache: 'no-store' }).then(function(r) {
        if (r.ok) { window.location.reload(); }
    }).catch(function() {
        setTimeout(check, 2000);
    });
}
if (navigator.onLine) { check(); } else {
    window.addEventListener('online', function() { check(); });
    document.getElementById('status').textContent = 'Waiting for connection...';
}
</script>
</div></body></html>`,
        { headers: { 'Content-Type': 'text/html' }, status: 503 }
    );
}

self.addEventListener('fetch', (event) => {
    const request = event.request;

    if (request.method !== 'GET') return;

    if (!request.url.startsWith('http://') && !request.url.startsWith('https://')) {
        return;
    }

    // API requests: network only, offline fallback
    if (request.url.includes('/api/')) {
        const apiOpts = { redirect: 'follow' }
        if (request.url.startsWith(self.location.origin)) {
            apiOpts.credentials = 'include'
        }
        event.respondWith(
            fetch(request, apiOpts).catch(() => {
                return new Response(
                    JSON.stringify({ success: false, error: 'Offline' }),
                    { headers: { 'Content-Type': 'application/json' } }
                );
            })
        );
        return;
    }

    // Navigation requests: network-first with 3 retries, then offline page with auto-recovery
    if (request.mode === 'navigate') {
        event.respondWith(
            fetchWithRetry(request, 3, [500, 1000, 2000]).then((response) => {
                if (response) return response;
                // All retries failed — serve offline page with inline recovery script
                return getOfflinePage();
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
            const assetOpts = { redirect: 'follow' }
            if (request.url.startsWith(self.location.origin)) {
                assetOpts.credentials = 'include'
            }
            return fetch(request, assetOpts).then((response) => {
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
