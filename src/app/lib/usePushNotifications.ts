import { useEffect, useCallback } from "react";

export function usePushNotifications() {
  const register = useCallback(async () => {
    if (!("serviceWorker" in navigator) || !("Notification" in window)) return;

    try {
      // Verify sw.js is actually served as JS before registering
      const res = await fetch("/sw.js", { method: "HEAD" });
      const ct = res.headers.get("content-type") || "";
      if (!ct.includes("javascript") && !ct.includes("application/x-javascript")) {
        // sw.js isn't served with the correct MIME type (e.g. sandbox / CDN env) — skip silently
        return;
      }

      const registration = await navigator.serviceWorker.register("/sw.js");
      console.log("[Push] Service worker registered:", registration.scope);

      const permission = await Notification.requestPermission();
      if (permission !== "granted") return;

      console.log("[Push] Notifications enabled ✓");
    } catch {
      // Silently ignore — service workers are blocked in sandboxed environments
    }
  }, []);

  useEffect(() => {
    register();
  }, [register]);

  const sendLocalNotification = useCallback(
    (title: string, body: string, url = "/notifications") => {
      if (!("serviceWorker" in navigator)) return;
      if (Notification.permission === "granted") {
        navigator.serviceWorker.ready
          .then((reg) => {
            reg.showNotification(title, {
              body,
              icon: "/favicon.ico",
              data: { url },
              vibrate: [200, 100, 200],
            });
          })
          .catch(() => {
            // Silently ignore if SW isn't available
          });
      }
    },
    [],
  );

  return { sendLocalNotification };
}