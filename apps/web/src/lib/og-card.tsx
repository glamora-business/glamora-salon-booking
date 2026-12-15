import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

type CardProps = {
  title: string;
  subtitle?: string;
  badge?: string;
  /** Cover photo; only JPEG/PNG can be drawn by the image renderer, anything else falls back to the brand gradient. */
  coverDataUrl?: string | null;
  rating?: number | null;
  reviews?: number;
  footer?: string;
};

/** Fetches a remote image and returns it as a data URL when the renderer can draw it (JPEG or PNG), otherwise null. */
export async function loadCover(url: string | null | undefined): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(4000) });
    const type = res.headers.get("content-type") ?? "";
    if (!res.ok || !/image\/(jpeg|png)/.test(type)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 4_000_000) return null;
    return `data:${type};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  }
}

/** One branded layout for the home page and every salon so shared links look consistent. */
export function renderCard({ title, subtitle, badge, coverDataUrl, rating, reviews, footer }: CardProps) {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "linear-gradient(135deg, #5b1f4a 0%, #9d2f6b 55%, #d4568e 100%)", color: "white", fontFamily: "sans-serif" }}>
        {coverDataUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={coverDataUrl} alt="" width={520} height={630} style={{ width: 520, height: 630, objectFit: "cover" }} />
        )}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", flex: 1, padding: 56 }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 34, fontWeight: 700, letterSpacing: -0.5 }}>
            <div style={{ display: "flex", width: 14, height: 14, borderRadius: 7, background: "#ffd6ea", marginRight: 14 }} />
            Glamora
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            {badge && <div style={{ display: "flex", fontSize: 28, opacity: 0.85, marginBottom: 14 }}>{badge}</div>}
            <div style={{ display: "flex", fontSize: coverDataUrl ? 58 : 76, fontWeight: 800, lineHeight: 1.08, letterSpacing: -1.5 }}>{title.length > 60 ? `${title.slice(0, 57)}…` : title}</div>
            {subtitle && <div style={{ display: "flex", fontSize: 30, opacity: 0.9, marginTop: 18 }}>{subtitle}</div>}
          </div>
          <div style={{ display: "flex", alignItems: "center", fontSize: 30 }}>
            {rating != null && (
              <div style={{ display: "flex", alignItems: "center", background: "rgba(255,255,255,0.18)", borderRadius: 999, padding: "10px 22px", marginRight: 20 }}>
                <svg width="30" height="30" viewBox="0 0 24 24" style={{ marginRight: 10 }}><path fill="#ffd166" d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.9L12 17.8 5.8 21.1 7 14.2 2 9.3l6.9-1z" /></svg>
                {rating.toFixed(1)}
                {reviews ? <span style={{ opacity: 0.75, marginLeft: 10 }}>({reviews})</span> : null}
              </div>
            )}
            {footer && <div style={{ display: "flex", opacity: 0.9 }}>{footer}</div>}
          </div>
        </div>
      </div>
    ),
    OG_SIZE,
  );
}
