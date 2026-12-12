"use client";

/** Last-resort screen if the root layout itself fails. Self-contained: no providers, no shared components. */
export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, fontFamily: "system-ui, sans-serif", background: "#faf8f6", color: "#252126" }}>
        <main style={{ minHeight: "100vh", display: "grid", placeItems: "center", padding: 24, textAlign: "center" }}>
          <div style={{ maxWidth: 420 }}>
            <h1 style={{ fontSize: 28, margin: "0 0 12px" }}>Something went wrong</h1>
            <p style={{ margin: "0 0 24px", color: "#5b5360", lineHeight: 1.6 }}>
              Sorry about that. Please try again. If it keeps happening, contact support.
            </p>
            <button
              type="button"
              onClick={reset}
              style={{ background: "#b04ab5", color: "#fff", border: 0, borderRadius: 999, padding: "12px 24px", fontSize: 16, fontWeight: 600, cursor: "pointer" }}
            >
              Try again
            </button>
            {error.digest && <p style={{ marginTop: 24, fontSize: 12, color: "#8a8190" }}>Reference: {error.digest}</p>}
          </div>
        </main>
      </body>
    </html>
  );
}
