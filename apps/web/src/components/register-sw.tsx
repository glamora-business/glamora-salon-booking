"use client";

import { useEffect } from "react";

/** Registers the offline service worker in production only, so local development is never cached. */
export function RegisterServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // Not fatal: the site works the same without the service worker.
      });
    }
  }, []);
  return null;
}
