const DAY_MS = 24 * 60 * 60 * 1000;

/** True when the install prompt may be shown: never dismissed, or dismissed more than `quietDays` ago. */
export function installPromptDue(dismissedAt: number | null, now: number, quietDays = 30): boolean {
  if (dismissedAt == null || !Number.isFinite(dismissedAt)) return true;
  return now - dismissedAt >= quietDays * DAY_MS;
}

/** iPhone, iPad and iPadOS desktop-mode Safari cannot show an install prompt; they need manual instructions. */
export function isIosSafari(userAgent: string, maxTouchPoints = 0): boolean {
  const ios = /iPhone|iPad|iPod/.test(userAgent) || (/Macintosh/.test(userAgent) && maxTouchPoints > 1);
  const safari = /Safari/.test(userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(userAgent);
  return ios && safari;
}
