"use client";

import { useEffect } from "react";

/**
 * Registers the offline service worker in production only, so local development is never cached.
 * Also asks the browser to look for a newer worker whenever the tab becomes visible again.
 */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (
      process.env.NODE_ENV !== "production" ||
      !("serviceWorker" in navigator)
    )
      return;
    let registration: ServiceWorkerRegistration | undefined;
    const check = () => {
      if (document.visibilityState === "visible")
        registration?.update().catch(() => {});
    };
    navigator.serviceWorker
      .register("/sw.js", { updateViaCache: "none" })
      .then((reg) => {
        registration = reg;
      })
      .catch(() => {
        // Not fatal: the site works the same without the service worker.
      });
    document.addEventListener("visibilitychange", check);
    return () => document.removeEventListener("visibilitychange", check);
  }, []);
  return null;
}
