/** Green check that draws itself. Pure CSS (see globals.css), so it works in server components and respects reduced motion. */
export function ConfirmBadge() {
  return (
    <span className="confirm-badge relative grid h-12 w-12 shrink-0 place-items-center" aria-hidden>
      <span className="confirm-pulse absolute inset-0 rounded-full bg-green-400/50" />
      <svg viewBox="0 0 48 48" className="relative h-12 w-12" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="24" cy="24" r="22" className="fill-green-100" />
        <circle cx="24" cy="24" r="21" pathLength="100" className="confirm-ring stroke-green-600" strokeWidth="2.5" />
        <path d="M14 25l7 7 13-15" pathLength="100" className="confirm-tick stroke-green-700" strokeWidth="3.5" />
      </svg>
    </span>
  );
}
