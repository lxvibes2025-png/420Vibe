// 420 Vibes Service Worker — Push Notifications

const CACHE_NAME = "420vibes-v1";
const ASSETS = ["/", "/index.html"];

// Install
self.addEventListener("install", (event) => {
  console.log("[SW] Installing...");
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => cache.addAll(ASSETS)),
  );
  self.skipWaiting();
});

// Activate
self.addEventListener("activate", (event) => {
  console.log("[SW] Activating...");
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k)),
      ),
    ),
  );
  self.clients.claim();
});

// Push notifications
self.addEventListener("push", (event) => {
  const data = event.data?.json() ?? {};
  const title = data.title || "420 Vibes 🌿";
  const options = {
    body: data.body || "Du hast eine neue Benachrichtigung!",
    icon: data.icon || "/icon.png",
    badge: "/badge.png",
    vibrate: [200, 100, 200],
    data: { url: data.url || "/" },
    actions: [
      { action: "open", title: "Ansehen" },
      { action: "dismiss", title: "Schließen" },
    ],
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

// Notification click
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  if (event.action === "dismiss") return;
  const url = event.notification.data?.url || "/";
  event.waitUntil(
    clients.matchAll({ type: "window" }).then((windowClients) => {
      const client = windowClients.find((c) => c.url === url && "focus" in c);
      if (client) return client.focus();
      return clients.openWindow(url);
    }),
  );
});

// Background sync (for offline message queuing)
self.addEventListener("sync", (event) => {
  if (event.tag === "sync-messages") {
    console.log("[SW] Syncing messages...");
  }
});
