// Smart City Platform - Service Worker
// Provides offline functionality and caching

const CACHE_NAME = 'smart-city-platform-v1.0.0';
const STATIC_ASSETS = [
    './index.html',
    './styles.css',
    './script.js',
    './realtime-script.js',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css'
];

// Install event - cache static assets
self.addEventListener('install', event => {
    console.log('[ServiceWorker] Install event');
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('[ServiceWorker] Caching static assets');
                return cache.addAll(STATIC_ASSETS);
            })
            .catch(error => {
                console.error('[ServiceWorker] Error caching assets:', error);
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', event => {
    console.log('[ServiceWorker] Activate event');
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheName !== CACHE_NAME) {
                        console.log('[ServiceWorker] Deleting old cache:', cacheName);
                        return caches.delete(cacheName);
                    }
                })
            );
        })
    );
});

// Fetch event - serve cached content when offline
self.addEventListener('fetch', event => {
    // Skip cross-origin requests
    if (!event.request.url.startsWith(self.location.origin)) {
        return;
    }

    // Skip WebSocket and SSE requests
    if (event.request.url.includes('/ws') || event.request.url.includes('/api/events')) {
        return;
    }

    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // Return cached version if available
                if (response) {
                    console.log('[ServiceWorker] Serving from cache:', event.request.url);
                    return response;
                }

                // For API requests, try network first, then show offline message
                if (event.request.url.includes('/api/')) {
                    return fetch(event.request).catch(() => {
                        return new Response(JSON.stringify({
                            error: 'Offline',
                            message: 'Real-time features unavailable offline'
                        }), {
                            headers: { 'Content-Type': 'application/json' }
                        });
                    });
                }

                // For other requests, try network then cache
                return fetch(event.request).then(response => {
                    // Cache successful responses
                    if (response.status === 200) {
                        const responseClone = response.clone();
                        caches.open(CACHE_NAME).then(cache => {
                            cache.put(event.request, responseClone);
                        });
                    }
                    return response;
                }).catch(() => {
                    // Show offline page for navigation requests
                    if (event.request.mode === 'navigate') {
                        return caches.match('./index.html');
                    }
                    return new Response('Offline', { status: 503 });
                });
            })
    );
});

// Background sync for queued issue reports
self.addEventListener('sync', event => {
    if (event.tag === 'background-sync-reports') {
        console.log('[ServiceWorker] Background sync triggered');
        event.waitUntil(syncQueuedReports());
    }
});

// Function to sync queued reports when online
async function syncQueuedReports() {
    try {
        // Get queued reports from IndexedDB or localStorage
        const queuedReports = JSON.parse(localStorage.getItem('queuedReports') || '[]');

        for (const report of queuedReports) {
            try {
                await fetch('/api/issues', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(report)
                });

                // Remove from queue after successful sync
                const index = queuedReports.indexOf(report);
                if (index > -1) {
                    queuedReports.splice(index, 1);
                }
            } catch (error) {
                console.error('[ServiceWorker] Error syncing report:', error);
            }
        }

        // Update localStorage
        localStorage.setItem('queuedReports', JSON.stringify(queuedReports));

    } catch (error) {
        console.error('[ServiceWorker] Error in background sync:', error);
    }
}

// Push notification event
self.addEventListener('push', event => {
    console.log('[ServiceWorker] Push message received');

    let notificationData = {
        title: 'Smart City Platform',
        body: 'You have a new notification',
        icon: './icon-192x192.png',
        badge: './icon-96x96.png'
    };

    if (event.data) {
        try {
            notificationData = event.data.json();
        } catch (error) {
            console.error('[ServiceWorker] Error parsing push data:', error);
        }
    }

    event.waitUntil(
        self.registration.showNotification(notificationData.title, {
            body: notificationData.body,
            icon: notificationData.icon,
            badge: notificationData.badge,
            data: notificationData.data,
            actions: [
                {
                    action: 'view',
                    title: 'View',
                    icon: './icon-view.png'
                },
                {
                    action: 'dismiss',
                    title: 'Dismiss',
                    icon: './icon-dismiss.png'
                }
            ]
        })
    );
});

// Notification click event
self.addEventListener('notificationclick', event => {
    console.log('[ServiceWorker] Notification clicked');

    event.notification.close();

    if (event.action === 'view') {
        // Open the app
        event.waitUntil(
            clients.openWindow('./')
        );
    }
    // 'dismiss' action or default click just closes the notification
});

console.log('[ServiceWorker] Service Worker loaded');